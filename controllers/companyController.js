import Company from '../models/Company.js';
import CompanyJob from '../models/CompanyJob.js';
import CompanyCandidate from '../models/CompanyCandidate.js';
import CompanyScreeningRecord from '../models/CompanyScreeningRecord.js';
import Resume from '../models/Resume.js';
import { sendScreeningNextRoundEmail, sendFinalRoundEmail } from '../services/emailService.js';
import {
    startScreeningSession,
    handleScreeningTurn,
    concludeScreeningSession
} from '../services/interviewService.js';
import { extractTextFromPDF } from '../services/pdfService.js';
import { analyzeResumeForScreening } from '../ai/gemini.js';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';

// Generate JWT token
const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET || 'fallback_secret', {
        expiresIn: '30d'
    });
};

export const loginCompany = async (req, res) => {
    try {
        const { usernameOrEmail, password } = req.body;

        if (!usernameOrEmail || !password) {
            return res.status(400).json({ message: 'Username/Email and Password are required.' });
        }

        const queryValue = String(usernameOrEmail).trim().toLowerCase();

        // Support login via either username or work email
        const company = await Company.findOne({
            $or: [
                { username: queryValue },
                { workEmail: queryValue }
            ]
        });

        if (company && (await company.matchPassword(password))) {
            res.json({
                _id: company._id,
                companyName: company.companyName,
                workEmail: company.workEmail,
                username: company.username,
                token: generateToken(company._id)
            });
        } else {
            res.status(401).json({ message: 'Invalid username/email or password.' });
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const createJob = async (req, res) => {
    try {
        const { title, description, requiredSkills } = req.body;

        if (!title || !description) {
            return res.status(400).json({ message: 'Job title and description are required.' });
        }

        // Process requiredSkills: can be an array or a comma-separated string
        let skillsArray = [];
        if (Array.isArray(requiredSkills)) {
            skillsArray = requiredSkills.map(s => String(s).trim());
        } else if (requiredSkills) {
            skillsArray = String(requiredSkills).split(',').map(s => s.trim()).filter(Boolean);
        }

        // Generate a clean random screening URL identifier
        const screeningUrlId = crypto.randomUUID();

        const newJob = new CompanyJob({
            company: req.company._id,
            title: String(title).trim(),
            description: String(description).trim(),
            requiredSkills: skillsArray,
            screeningUrlId
        });

        await newJob.save();
        res.status(201).json({ success: true, message: 'Job Description saved successfully!', job: newJob });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const getJobs = async (req, res) => {
    try {
        const jobs = await CompanyJob.find({ company: req.company._id }).sort({ createdAt: -1 });
        res.json(jobs);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Fetch screening records from CompanyScreeningRecord (contains full AI analysis)
// Used by the recruiter dashboard — replaces the old CompanyCandidate-based endpoint
export const getScreeningRecords = async (req, res) => {
    try {
        const records = await CompanyScreeningRecord.find({ company: req.company._id })
            .sort({ createdAt: -1 });
        res.json(records);
    } catch (error) {
        console.error('getScreeningRecords error:', error);
        res.status(500).json({ message: error.message });
    }
};

// Public endpoint to retrieve job details for the custom candidate screening page
export const getJobDetailsByScreeningId = async (req, res) => {
    try {
        const { screeningUrlId } = req.params;
        const job = await CompanyJob.findOne({ screeningUrlId }).populate('company', 'companyName location');

        if (!job) {
            return res.status(404).json({ message: 'Screening pipeline not found or has been deactivated.' });
        }

        res.json(job);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Public endpoint: any external candidate can apply (no auth required)
// Accepts multipart/form-data: name, email, resume (PDF file)
export const publicScreeningApply = async (req, res) => {
    try {
        const { screeningUrlId } = req.params;
        const { name, email } = req.body;

        // --- Input Validation ---
        if (!name || !String(name).trim()) {
            return res.status(400).json({ message: 'Full name is required.' });
        }
        if (!email || !String(email).trim()) {
            return res.status(400).json({ message: 'Email address is required.' });
        }
        if (!req.file) {
            return res.status(400).json({ message: 'Resume PDF file is required.' });
        }

        const candidateName = String(name).trim();
        const candidateEmail = String(email).trim().toLowerCase();

        // --- Fetch Job & Company ---
        const job = await CompanyJob.findOne({ screeningUrlId }).populate('company');
        if (!job) {
            return res.status(404).json({ message: 'Screening pipeline not found or has been deactivated.' });
        }

        // --- Run AI Resume Analysis (richer recruiter analysis) ---
        let atsScore = null;
        let analysisData = null;
        try {
            const rawText = await extractTextFromPDF(req.file.buffer);
            if (!rawText || rawText.trim().length < 50) {
                return res.status(400).json({
                    message: 'Could not extract text from the uploaded PDF. Please ensure it is a text-based PDF, not a scanned image.'
                });
            }
            analysisData = await analyzeResumeForScreening(rawText, job.title);
            atsScore = analysisData?.atsScore || null;
        } catch (aiErr) {
            console.error('AI resume analysis error during public screening:', aiErr);
            // Non-fatal — save submission without scores
        }

        const isShortlisted = atsScore !== null && atsScore > 70;

        // --- Save to CompanyScreeningRecord (primary recruiter data source) ---
        let record = null;
        try {
            record = await CompanyScreeningRecord.create({
                company: job.company._id,
                companyName: job.company.companyName,
                job: job._id,
                jobTitle: job.title,
                candidate: null,
                candidateName,
                candidateEmail,
                resume: null,
                atsScore,
                analysisData,       // full AI breakdown for recruiter dashboard
                isShortlisted,
                status: isShortlisted ? 'shortlisted' : 'screened',
                screeningUrlId
            });
        } catch (recordErr) {
            console.error('Error saving CompanyScreeningRecord:', recordErr);
            // Non-fatal — proceed with response
        }

        // --- Send Shortlisting Email (only if score > 70) ---
        if (isShortlisted && record) {
            try {
                const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
                const interviewUrl = `${frontendUrl}/careers/${screeningUrlId}?recordId=${record._id}`;
                await sendScreeningNextRoundEmail(
                    candidateEmail,
                    candidateName,
                    job.title,
                    job.company.companyName,
                    interviewUrl
                );
            } catch (emailErr) {
                console.error('Error sending shortlisting email:', emailErr);
                // Non-fatal
            }
        }

        return res.status(201).json({
            success: true,
            message: 'Application submitted successfully!',
            isShortlisted,
            atsScore,
            recordId: record ? record._id : null
        });
    } catch (error) {
        console.error('publicScreeningApply error:', error);
        return res.status(500).json({ message: 'An unexpected error occurred. Please try again.' });
    }
};

export const startPublicScreeningInterview = async (req, res) => {
    try {
        const { recordId } = req.body;
        if (!recordId) {
            return res.status(400).json({ message: 'recordId is required.' });
        }
        const sessionData = await startScreeningSession(recordId);
        res.status(201).json(sessionData);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const submitPublicScreeningInterviewTurn = async (req, res) => {
    try {
        const { recordId, answer } = req.body;
        if (!recordId || typeof answer !== 'string') {
            return res.status(400).json({ message: 'recordId and answer string are required.' });
        }
        const result = await handleScreeningTurn(recordId, answer);
        res.json(result);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const concludePublicScreeningInterview = async (req, res) => {
    try {
        const { recordId } = req.body;
        if (!recordId) {
            return res.status(400).json({ message: 'recordId is required.' });
        }
        const result = await concludeScreeningSession(recordId);
        res.json(result);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const logPublicScreeningInterviewViolation = async (req, res) => {
    try {
        const { recordId, violationType = 'unknown', confidence } = req.body;
        if (!recordId) {
            return res.status(400).json({ message: 'recordId is required.' });
        }

        const record = await CompanyScreeningRecord.findById(recordId);
        if (!record) {
            return res.status(404).json({ message: 'Screening record not found.' });
        }

        // Add detailed textual log
        record.proctoringViolationLog.push({
            violationType,
            confidence: confidence || null
        });

        // Increment basic counter
        record.proctoringViolations += 1;
        await record.save();

        res.json({ violations: record.proctoringViolations });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const getPublicScreeningRecordStatus = async (req, res) => {
    try {
        const { recordId } = req.params;
        const record = await CompanyScreeningRecord.findById(recordId);
        if (!record) {
            return res.status(404).json({ message: 'Screening record not found.' });
        }
        res.json({
            success: true,
            candidateName: record.candidateName,
            candidateEmail: record.candidateEmail,
            isShortlisted: record.isShortlisted,
            interviewStatus: record.interviewStatus,
            interviewScore: record.interviewScore,
            interviewFeedback: record.interviewFeedback
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const callCandidateToFinalRound = async (req, res) => {
    try {
        const { recordId } = req.body;
        if (!recordId) {
            return res.status(400).json({ message: 'recordId is required.' });
        }

        const record = await CompanyScreeningRecord.findById(recordId);
        if (!record) {
            return res.status(404).json({ message: 'Screening record not found.' });
        }

        // Update record status to shortlisted
        record.status = 'shortlisted';
        record.isShortlisted = true;
        await record.save();

        // Send selection notification email (live interview will be scheduled externally)
        await sendFinalRoundEmail(
            record.candidateEmail,
            record.candidateName,
            record.jobTitle,
            record.companyName
        );

        res.json({
            success: true,
            message: 'Candidate called to final live round and invitation email dispatched successfully!',
            status: record.status,
            isShortlisted: record.isShortlisted
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
