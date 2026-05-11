import Resume from '../models/Resume.js';
import { extractTextFromPDF } from '../services/pdfService.js';
import { analyzeResume } from '../ai/gemini.js';
import { compareResumeWithMarket } from '../services/resumeMarketComparison.js';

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

        // 2. Basic Checks
        const textLower = rawText.toLowerCase();
        const basicChecks = {
            hasGithub: /github\.com/i.test(textLower),
            hasPortfolio: /portfolio|personal website/i.test(textLower) || /linkedin\.com/i.test(textLower),
            hasProjects: /projects/i.test(textLower),
            hasExperience: /experience|employment|work history/i.test(textLower)
        };

        // 3. Call Gemini for basic extraction
        const analysis = await analyzeResume(rawText, targetRole, req.user.isPro);

        // 4. Save to MongoDB initially
        let resume = await Resume.create({
            user: req.user._id,
            targetRole,
            rawText,
            atsScore: analysis.atsScore,
            priorityGaps: analysis.priorityGaps,
            strongAreas: analysis.strongAreas,
            skillComparison: analysis.skillComparison,
            analysis,
            basicChecks
        });

        // 5. Run detailed Market Analysis instantly
        try {
            const marketAnalysisResult = await compareResumeWithMarket(resume, targetRole);
            resume.marketAnalysis = marketAnalysisResult;
            await resume.save();
        } catch (marketError) {
            console.error("Market Fit Analysis Error during upload:", marketError);
        }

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

export const analyzeMarketFit = async (req, res) => {
    try {
        const { resumeId, targetRole } = req.body;

        if (!resumeId || !targetRole) {
            return res.status(400).json({ message: 'resumeId and targetRole are required' });
        }

        // Verify the resume belongs to the user
        const resume = await Resume.findOne({ _id: resumeId, user: req.user._id });
        if (!resume) {
            return res.status(404).json({ message: 'Resume not found' });
        }

        const marketAnalysisResult = await compareResumeWithMarket(resume, targetRole);

        resume.marketAnalysis = marketAnalysisResult;
        await resume.save();

        res.json(marketAnalysisResult);
    } catch (error) {
        console.error("Market Fit Analysis Error:", error);
        res.status(500).json({ message: error.message });
    }
};
