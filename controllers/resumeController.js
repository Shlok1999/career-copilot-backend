import Resume from '../models/Resume.js';
import { extractTextFromPDF } from '../services/pdfService.js';
import { analyzeResume } from '../ai/gemini.js';

export const uploadAndAnalyze = async (req, res) => {
    try {
        const { targetRole } = req.body;

        if (!req.file) {
            return res.status(400).json({ message: 'No resume file uploaded' });
        }
        if (!targetRole) {
            return res.status(400).json({ message: 'Target role is required' });
        }

        // Tier Limit Check
        const existingCount = await Resume.countDocuments({ user: req.user._id });
        if (!req.user.isPro && existingCount >= 3) {
            return res.status(403).json({ message: 'Free tier limit reached. You can only create 3 active career tracks on the free plan.', code: 'LIMIT_FREE' });
        }

        // 1. Extract text from PDF buffer
        const rawText = await extractTextFromPDF(req.file.buffer);

        // 2. Call Gemini for analysis
        const analysis = await analyzeResume(rawText, targetRole, req.user.isPro);

        // 3. Save to MongoDB
        const resume = await Resume.create({
            user: req.user._id,
            targetRole,
            rawText,
            atsScore: analysis.atsScore,
            priorityGaps: analysis.priorityGaps,
            strongAreas: analysis.strongAreas,
            skillComparison: analysis.skillComparison,
            analysis
        });

        res.status(201).json(resume);
    } catch (error) {
        console.error("Resume Upload Error:", error);
        res.status(500).json({ message: error.message });
    }
};

export const getUserResumes = async (req, res) => {
    try {
        const resumes = await Resume.find({ user: req.user._id }).sort({ createdAt: -1 });
        res.json(resumes);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
