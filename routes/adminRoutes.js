import express from 'express';
import { 
    adminLogin, 
    getAllUsers, 
    getAllScheduledTests, 
    getUserResumes, 
    getAICosts,
    sendAdminEmailDraft
} from '../controllers/adminController.js';
import { adminProtect } from '../middleware/adminMiddleware.js';

const router = express.Router();

router.post('/login', adminLogin);
router.get('/users', adminProtect, getAllUsers);
router.get('/tests', adminProtect, getAllScheduledTests);
router.get('/resumes', adminProtect, getUserResumes);
router.get('/costs', adminProtect, getAICosts);
router.post('/send-email', adminProtect, sendAdminEmailDraft);

export default router;
