import Company from '../models/Company.js';
import CompanyJob from '../models/CompanyJob.js';
import CompanyCandidate from '../models/CompanyCandidate.js';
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

export const getCandidates = async (req, res) => {
    try {
        // 1. Find all job IDs belonging to the logged-in company
        const jobs = await CompanyJob.find({ company: req.company._id });
        const jobIds = jobs.map(j => j._id);

        // 2. Fetch all candidates matching those job IDs and populate details
        const candidates = await CompanyCandidate.find({ job: { $in: jobIds } })
            .populate('job', 'title')
            .populate('resume')
            .populate('interviewSession')
            .sort({ createdAt: -1 });

        res.json(candidates);
    } catch (error) {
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

// Public endpoint to register a candidate application via screening URL
export const submitCandidateApplication = async (req, res) => {
    try {
        const { screeningUrlId } = req.params;
        const { name, email, resumeId, mcqScore, interviewSessionId } = req.body;

        if (!name || !email) {
            return res.status(400).json({ message: 'Candidate Name and Email are required.' });
        }

        const job = await CompanyJob.findOne({ screeningUrlId });
        if (!job) {
            return res.status(404).json({ message: 'Screening pipeline not found.' });
        }

        const newApplication = new CompanyCandidate({
            job: job._id,
            name: String(name).trim(),
            email: String(email).trim().toLowerCase(),
            resume: resumeId || null,
            mcqScore: mcqScore !== undefined ? Number(mcqScore) : null,
            interviewSession: interviewSessionId || null,
            status: 'applied'
        });

        await newApplication.save();
        res.status(201).json({ success: true, message: 'Application submitted successfully!', application: newApplication });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
