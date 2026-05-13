import express from 'express';
import { scheduleTest, getActiveTest, clearTest } from '../controllers/testController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.post('/schedule', protect, scheduleTest);
router.get('/active', protect, getActiveTest);
router.delete('/clear', protect, clearTest);

export default router;
