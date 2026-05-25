import Company from '../models/Company.js';
import CompanyJob from '../models/CompanyJob.js';
import CompanyCandidate from '../models/CompanyCandidate.js';
import CompanyScreeningRecord from '../models/CompanyScreeningRecord.js';
import Resume from '../models/Resume.js';
import { sendScreeningNextRoundEmail } from '../services/emailService.js';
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
        try {
            await CompanyScreeningRecord.create({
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
        if (isShortlisted) {
            try {
                await sendScreeningNextRoundEmail(
                    candidateEmail,
                    candidateName,
                    job.title,
                    job.company.companyName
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
            atsScore
        });
    } catch (error) {
        console.error('publicScreeningApply error:', error);
        return res.status(500).json({ message: 'An unexpected error occurred. Please try again.' });
    }
};
