import ScheduledTest from '../models/ScheduledTest.js';

export const scheduleTest = async (req, res) => {
    try {
        const { skills, testDate } = req.body;

        // Check for existing active test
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
