import express from 'express';
import {
    loginCompany,
    createJob,
    getJobs,
    getScreeningRecords,
    getJobDetailsByScreeningId,
    publicScreeningApply
} from '../controllers/companyController.js';
import { companyProtect } from '../middleware/companyProtect.js';
import upload from '../middleware/upload.js';

const router = express.Router();

// Employer authentication
router.post('/login', loginCompany);

// Employer job postings & candidates (session protected)
router.post('/jobs', companyProtect, createJob);
router.get('/jobs', companyProtect, getJobs);

// Recruiter candidates view — reads from CompanyScreeningRecord (has full AI analysis)
router.get('/candidates', companyProtect, getScreeningRecords);

// Public candidate screening pipelines — NO AUTH REQUIRED
// Any external candidate can hit these URLs with their name, email, and PDF resume
router.get('/screen/:screeningUrlId', getJobDetailsByScreeningId);
router.post('/screen/:screeningUrlId', upload.single('resume'), publicScreeningApply);
router.get('/careers/:screeningUrlId', getJobDetailsByScreeningId);
router.post('/careers/:screeningUrlId', upload.single('resume'), publicScreeningApply);

export default router;
