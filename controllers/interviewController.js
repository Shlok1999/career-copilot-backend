import * as interviewService from '../services/interviewService.js';
import InterviewSession from '../models/InterviewSession.js';

export const startInterview = async (req, res) => {
    try {
        const userId = req.user._id; // set by authMiddleware
        const sessionData = await interviewService.startSession(userId);
        res.status(201).json(sessionData);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const submitTurn = async (req, res) => {
    try {
        const userId = req.user._id;
        const { sessionId, answer } = req.body;

        if (!sessionId || typeof answer !== 'string') {
            return res.status(400).json({ message: 'sessionId and answer string are required.' });
        }

        const result = await interviewService.handleTurn(sessionId, answer, userId);
        res.json(result);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const concludeInterview = async (req, res) => {
    try {
        const userId = req.user._id;
        const { sessionId } = req.body;

        if (!sessionId) {
            return res.status(400).json({ message: 'sessionId is required.' });
        }

        const result = await interviewService.concludeSession(sessionId, userId);
        res.json(result);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const getSessionDetails = async (req, res) => {
    try {
        const { id } = req.params;
        const session = await InterviewSession.findById(id);
        if (!session) {
            return res.status(404).json({ message: 'Session not found.' });
        }
        res.json(session);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const getInterviewHistory = async (req, res) => {
    try {
        const userId = req.user._id;
        const history = await InterviewSession.find({ user: userId }).sort({ createdAt: -1 });
        res.json(history);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const logViolation = async (req, res) => {
    try {
        const { sessionId } = req.body;
        if (!sessionId) {
            return res.status(400).json({ message: 'sessionId is required.' });
        }

        const session = await InterviewSession.findById(sessionId);
        if (!session) {
            return res.status(404).json({ message: 'Session not found.' });
        }

        session.proctoringViolations += 1;
        await session.save();

        res.json({ violations: session.proctoringViolations });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
