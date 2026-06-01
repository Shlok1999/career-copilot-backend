import * as interviewService from '../services/interviewService.js';
import InterviewSession from '../models/InterviewSession.js';

export const startInterview = async (req, res) => {
    try {
        const userId = req.user._id; // set by authMiddleware
        const interviewType = req.body.interviewType || 'personal';

        if (!['skill', 'role', 'personal'].includes(interviewType)) {
            return res.status(400).json({ message: 'Invalid interviewType.' });
        }

        // 3-day cooldown check for this specific interviewType (bypassed in development mode for seamless testing)
        const isDev = process.env.NODE_ENV !== 'production';
        if (!isDev) {
            const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
            const existingSession = await InterviewSession.findOne({
                user: userId,
                interviewType,
                status: 'completed',
                createdAt: { $gte: threeDaysAgo }
            });

            if (existingSession) {
                const nextAvailable = new Date(existingSession.createdAt.getTime() + 3 * 24 * 60 * 60 * 1000);
                const diffMs = nextAvailable.getTime() - Date.now();
                const diffHours = Math.ceil(diffMs / (60 * 60 * 1000));
                return res.status(403).json({
                    message: `You have already completed a ${interviewType} interview in the last 3 days. Next slot available in ${diffHours} hours.`
                });
            }
        }

        const sessionData = await interviewService.startSession(userId, interviewType);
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
        const session = await InterviewSession.findOne({ _id: id, user: req.user._id });
        if (!session) {
            return res.status(404).json({ message: 'Session not found or unauthorized.' });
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
        const { sessionId, violationType, confidence } = req.body;
        if (!sessionId) {
            return res.status(400).json({ message: 'sessionId is required.' });
        }

        const validTypes = ['tab_switch', 'phone_detected', 'multiple_persons', 'audio_anomaly'];
        const type = validTypes.includes(violationType) ? violationType : 'tab_switch';

        const session = await InterviewSession.findOne({ _id: sessionId, user: req.user._id });
        if (!session) {
            return res.status(404).json({ message: 'Session not found or unauthorized.' });
        }

        session.proctoringViolations += 1;
        session.proctoringViolationLog.push({
            violationType: type,
            timestamp: new Date(),
            confidence: confidence || null
        });
        await session.save();

        res.json({ violations: session.proctoringViolations });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
