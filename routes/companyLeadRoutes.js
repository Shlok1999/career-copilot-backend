import express from 'express';
import { createLead, getLeads, approveLead } from '../controllers/companyLeadController.js';
import { adminProtect } from '../middleware/adminMiddleware.js';

const router = express.Router();

// Public endpoint to register interest
router.post('/', createLead);

// Protected admin endpoint to inspect submissions
router.get('/', adminProtect, getLeads);

// Protected admin endpoint to approve leads & generate accounts
router.post('/:id/approve', adminProtect, approveLead);

export default router;
