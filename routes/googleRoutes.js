import express from 'express';
import { getAuthUrl, handleCallback } from '../controllers/googleController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.get('/auth-url', protect, getAuthUrl);
router.post('/callback', protect, handleCallback);

export default router;
