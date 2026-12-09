import dns from 'dns';
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

// Force DNS resolution to prefer IPv4 first.
// This prevents ENETUNREACH errors in environments (like many cloud/production servers)
// where IPv6 is unresolved or has no public routing.
if (dns && dns.setDefaultResultOrder) {
    dns.setDefaultResultOrder('ipv4first');
}
import rateLimit from 'express-rate-limit';
import connectDB from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import resumeRoutes from './routes/resumeRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import roleRoutes from './routes/roleRoutes.js';
import testRoutes from './routes/testRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import interviewRoutes from './routes/interviewRoutes.js';
import companyLeadRoutes from './routes/companyLeadRoutes.js';
import companyRoutes from './routes/companyRoutes.js';


dotenv.config();

// Connect to MongoDB
connectDB();

import { startMarketDataCron } from './cron/marketDataCron.js';
import { startKeepAliveCron } from './cron/keepAliveCron.js';
startMarketDataCron();
startKeepAliveCron();

const app = express();

// Middleware
// Allowed origins: local dev, FRONTEND_URL, plus any comma-separated CORS_ORIGINS.
const allowedOrigins = [
    "http://localhost:5173",
    "http://localhost:5174",
    process.env.FRONTEND_URL,
    ...(process.env.CORS_ORIGINS || "").split(","),
].map((o) => o?.trim()).filter(Boolean);
app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

// Rate Limiting for Resume Uploads
const resumeUploadLimiter = rateLimit({
    windowMs: 5 * 60 * 1000, // 5 minutes
    limit: 3, // Limit each IP to 3 requests per windowMs
    message: { message: "You can only upload a resume once every 15 minutes. Please try again later." },
    standardHeaders: 'draft-7', // draft-6: `RateLimit-*` headers; draft-7: combined `RateLimit` header
    legacyHeaders: false, // Disable the `X-RateLimit-*` headers
});

// Rate Limiting for Login
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    limit: 5, // Limit each IP to 5 requests per windowMs
    message: { message: "Too many login attempts from this IP. Please try again after 15 minutes." },
    standardHeaders: 'draft-7',
    legacyHeaders: false,
});

// Rate Limiting for Signup
const signupLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    limit: 3, // Limit each IP to 3 requests per windowMs
    message: { message: "Too many signup attempts from this IP. Please try again after an hour." },
    standardHeaders: 'draft-7',
    legacyHeaders: false,
});

// Routes
app.use('/api/auth/login', loginLimiter);
app.use('/api/auth/register', signupLimiter);
app.use('/api/auth', authRoutes);
app.use('/api/resume/upload', resumeUploadLimiter);
app.use('/api/resume', resumeRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/roles', roleRoutes);
app.use('/api/tests', testRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/interview', interviewRoutes);
app.use('/api/leads', companyLeadRoutes);
app.use('/api/companies', companyRoutes);


// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', message: 'SlashCareers MVC Backend is running.' });
});

// Error Handling Middleware
app.use((err, req, res, next) => {
    const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
    res.status(statusCode);
    res.json({
        message: err.message,
        stack: process.env.NODE_ENV === 'production' ? null : err.stack,
    });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`🚀 Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});
