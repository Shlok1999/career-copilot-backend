import User from '../models/User.js';
import ScheduledTest from '../models/ScheduledTest.js';
import Resume from '../models/Resume.js';
import jwt from 'jsonwebtoken';
import { getUsageStats } from '../utils/trackUsage.js';
import { sendCustomDraftEmail } from '../services/emailService.js';

export const adminLogin = async (req, res) => {
    const { username, password } = req.body;
    const adminUser = process.env.ADMIN_USERNAME;
    const adminPass = process.env.ADMIN_PASSWORD;

    if (!adminUser || !adminPass) {
        return res.status(503).json({ message: 'Admin login is not configured' });
    }

    if (username === adminUser && password === adminPass) {
        const token = jwt.sign({ isAdmin: true }, process.env.JWT_SECRET, { expiresIn: '1d' });
        res.json({ token });
    } else {
        res.status(401).json({ message: 'Invalid credentials' });
    }
};

export const getAllUsers = async (req, res) => {
    try {
        const users = await User.find().select('-password');
        res.json(users);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const getAllScheduledTests = async (req, res) => {
    try {
        const tests = await ScheduledTest.find().populate('user', 'name email');
        res.json(tests);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const getUserResumes = async (req, res) => {
    try {
        const resumes = await Resume.find().populate('user', 'name email');
        res.json(resumes);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const getAICosts = async (req, res) => {
    try {
        const stats = await getUsageStats();
        res.json(stats);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const sendAdminEmailDraft = async (req, res) => {
    const { subject, body, recipientType, selectedIds } = req.body;

    if (!subject || !body || !recipientType) {
        return res.status(400).json({ message: 'Subject, body, and recipientType are required.' });
    }

    try {
        let query = {};
        if (recipientType === 'selected') {
            if (!selectedIds || !Array.isArray(selectedIds) || selectedIds.length === 0) {
                return res.status(400).json({ message: 'No selected user IDs provided.' });
            }
            query = { _id: { $in: selectedIds } };
        }

        const users = await User.find(query);
        if (users.length === 0) {
            return res.status(404).json({ message: 'No users found matching recipient criteria.' });
        }

        console.log(`[Admin Email] Dispatching to ${users.length} users...`);
        let successCount = 0;
        let failCount = 0;

        for (const user of users) {
            let profileData = {};
            try {
                const latestResume = await Resume.findOne({ user: user._id }).sort({ createdAt: -1 });
                if (latestResume) {
                    profileData = {
                        targetRole: latestResume.targetRole,
                        atsScore: latestResume.atsScore,
                        priorityGaps: latestResume.priorityGaps || []
                    };
                }
            } catch (resumeErr) {
                console.error(`Error fetching resume for ${user.email}:`, resumeErr.message);
            }

            try {
                await sendCustomDraftEmail(user.email, user.name, subject, body, profileData);
                successCount++;
            } catch (sendErr) {
                console.error(`Failed sending admin custom email to ${user.email}:`, sendErr.message);
                failCount++;
            }

            if (users.length > 1) {
                await new Promise((resolve) => setTimeout(resolve, 500));
            }
        }

        res.json({
            message: `Email dispatch completed. Sent: ${successCount}, Failed: ${failCount}`,
            sent: successCount,
            failed: failCount
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
