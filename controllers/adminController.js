import User from '../models/User.js';
import ScheduledTest from '../models/ScheduledTest.js';
import Resume from '../models/Resume.js';
import jwt from 'jsonwebtoken';
import { getUsageStats } from '../utils/trackUsage.js';

export const adminLogin = async (req, res) => {
    const { username, password } = req.body;
    const adminUser = process.env.ADMIN_USERNAME || 'shlok1999';
    const adminPass = process.env.ADMIN_PASSWORD || 'Ktjp02@pe1';
    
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
