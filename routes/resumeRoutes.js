import express from 'express';
import { uploadAndAnalyze, getUserResumes } from '../controllers/resumeController.js';
import { protect } from '../middleware/auth.js';
import upload from '../middleware/upload.js';

const router = express.Router();

// Route for uploading a resume PDF and getting analysis
router.post('/upload', protect, upload.single('resume'), uploadAndAnalyze);

// Route for getting a user's past resumes
router.get('/', protect, getUserResumes);

export default router;
