import express from 'express';
import { scheduleTest, getActiveTest, clearTest, startTest, submitTest, getTestResult, getUserTests } from '../controllers/testController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.post('/schedule', protect, scheduleTest);
router.get('/active', protect, getActiveTest);
router.get('/history', protect, getUserTests);
router.delete('/clear', protect, clearTest);
router.get('/:id/start', protect, startTest);
router.post('/:id/submit', protect, submitTest);
router.get('/:id/result', protect, getTestResult);

export default router;
