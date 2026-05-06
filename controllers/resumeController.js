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

        // 1. Extract text from PDF buffer
        const rawText = await extractTextFromPDF(req.file.buffer);

        // 2. Call Gemini for analysis
        const analysis = await analyzeResume(rawText, targetRole);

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
