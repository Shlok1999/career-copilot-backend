import express from 'express';
import {
    loginCompany,
    createJob,
    getJobs,
    getCandidates,
    getJobDetailsByScreeningId,
    submitCandidateApplication
} from '../controllers/companyController.js';
import { companyProtect } from '../middleware/companyProtect.js';

const router = express.Router();

// Employer authentications
router.post('/login', loginCompany);

// Employer job postings & candidates (session protected)
router.post('/jobs', companyProtect, createJob);
router.get('/jobs', companyProtect, getJobs);
router.get('/candidates', companyProtect, getCandidates);

// Public custom job screening pipelines
router.get('/screen/:screeningUrlId', getJobDetailsByScreeningId);
router.post('/screen/:screeningUrlId', submitCandidateApplication);

export default router;
