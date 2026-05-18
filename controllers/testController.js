import ScheduledTest from '../models/ScheduledTest.js';
import Resume from '../models/Resume.js';
import { getQuestionsForTest } from '../services/mcqService.js';

export const scheduleTest = async (req, res) => {
    try {
        const { skills, testDate } = req.body;

        const existingTest = await ScheduledTest.findOne({ user: req.user._id, status: 'pending' });
        if (existingTest) {
            return res.status(400).json({ message: "You already have an active test scheduled." });
        }

        const newTest = new ScheduledTest({
            user: req.user._id,
            skills,
            testDate
        });

        await newTest.save();
        res.status(201).json(newTest);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const startTest = async (req, res) => {
    try {
        const test = await ScheduledTest.findById(req.params.id);
        if (!test) return res.status(404).json({ message: "Test not found" });
        if (test.user.toString() !== req.user._id.toString()) return res.status(401).json({ message: "Unauthorized" });

        // If questions already generated, return them (minus answers)
        if (test.questions && test.questions.length > 0) {
            const populatedTest = await test.populate('questions');
            const safeQuestions = populatedTest.questions.map(q => {
                const { correctAnswer, explanation, ...rest } = q.toObject();
                return rest;
            });
            return res.json({ questions: safeQuestions });
        }

        // Get difficulty based on ATS score
        const resume = await Resume.findOne({ user: req.user._id }).sort({ createdAt: -1 });
        let difficulty = 'mid';
        const score = resume?.marketAnalysis?.atsScore || 50;
        if (score < 40) difficulty = 'junior';
        else if (score > 80) difficulty = 'senior';

        const questions = await getQuestionsForTest(test.skills, resume?.targetRole || 'Software Engineer', difficulty);
        
        test.questions = questions.map(q => q._id);
        await test.save();

        const safeQuestions = questions.map(q => {
            const { correctAnswer, explanation, ...rest } = q.toObject();
            return rest;
        });

        res.json({ questions: safeQuestions });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const submitTest = async (req, res) => {
    try {
        const { answers } = req.body; // Array of { questionId, selectedOption }
        const test = await ScheduledTest.findOne({ _id: req.params.id, user: req.user._id }).populate('questions');
        
        if (!test) return res.status(404).json({ message: "Test not found or unauthorized" });
        if (test.status !== 'pending') return res.status(400).json({ message: "Test already submitted" });

        let correctCount = 0;
        const userAnswers = test.questions.map(q => {
            const userAnswer = answers.find(a => a.questionId === q._id.toString());
            const isCorrect = userAnswer?.selectedOption === q.correctAnswer;
            if (isCorrect) correctCount++;
            
            return {
                questionId: q._id,
                selectedOption: userAnswer?.selectedOption,
                isCorrect
            };
        });

        const scorePercentage = Math.round((correctCount / test.questions.length) * 100);
        test.score = scorePercentage;
        test.status = scorePercentage >= 70 ? 'completed' : 'failed';
        test.userAnswers = userAnswers;
        
        await test.save();

        res.json({
            score: scorePercentage,
            status: test.status,
            correctCount,
            totalCount: test.questions.length,
            details: test.questions.map((q, idx) => ({
                question: q.question,
                correctAnswer: q.correctAnswer,
                selectedOption: userAnswers[idx].selectedOption,
                explanation: q.explanation,
                isCorrect: userAnswers[idx].isCorrect
            }))
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const getActiveTest = async (req, res) => {
    try {
        const activeTest = await ScheduledTest.findOne({ user: req.user._id, status: 'pending' });
        res.json(activeTest);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const clearTest = async (req, res) => {
    try {
        await ScheduledTest.deleteMany({ user: req.user._id, status: 'pending' });
        res.json({ message: "Scheduled test cleared." });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const getUserTests = async (req, res) => {
    try {
        const tests = await ScheduledTest.find({
            user: req.user._id,
            status: { $in: ['completed', 'failed'] }
        }).sort({ createdAt: -1 });

        const result = tests.map(t => ({
            _id: t._id,
            score: t.score,
            status: t.status,
            skills: t.skills,
            totalCount: t.questions.length,
            correctCount: t.userAnswers.filter(a => a.isCorrect).length,
            testDate: t.createdAt,
        }));

        res.json(result);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const getTestResult = async (req, res) => {
    try {
        const test = await ScheduledTest.findById(req.params.id).populate('questions');
        if (!test) return res.status(404).json({ message: 'Test not found' });
        if (test.user.toString() !== req.user._id.toString()) return res.status(401).json({ message: 'Unauthorized' });

        res.json({
            score: test.score,
            status: test.status,
            correctCount: test.userAnswers.filter(a => a.isCorrect).length,
            totalCount: test.questions.length,
            skills: test.skills,
            testDate: test.createdAt,
            details: test.questions.map((q, idx) => {
                const ua = test.userAnswers[idx];
                return {
                    question: q.question,
                    options: q.options,
                    correctAnswer: q.correctAnswer,
                    selectedOption: ua?.selectedOption ?? null,
                    explanation: q.explanation,
                    isCorrect: ua?.isCorrect ?? false,
                    skill: q.skill,
                };
            })
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
