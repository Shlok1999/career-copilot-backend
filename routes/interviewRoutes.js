import express from 'express';
import { 
    startInterview, 
    submitTurn, 
    concludeInterview, 
    getSessionDetails, 
    getInterviewHistory, 
    logViolation 
} from '../controllers/interviewController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.post('/start', protect, startInterview);
router.post('/turn', protect, submitTurn);
router.post('/conclude', protect, concludeInterview);
router.get('/history', protect, getInterviewHistory);
router.get('/session/:id', protect, getSessionDetails);
router.post('/violation', protect, logViolation);

export default router;
