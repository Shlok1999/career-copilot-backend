import mongoose from 'mongoose';

const companyScreeningRecordSchema = new mongoose.Schema({
    // Company reference
    company: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Company',
        required: true
    },
    companyName: {
        type: String,
        required: true,
        trim: true
    },
    // Job reference
    job: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'CompanyJob',
        required: true
    },
    jobTitle: {
        type: String,
        required: true,
        trim: true
    },
    // Candidate reference (SlashCareers user — optional if user doesn't have a linked account)
    candidate: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    candidateName: {
        type: String,
        required: true,
        trim: true
    },
    candidateEmail: {
        type: String,
        required: true,
        trim: true,
        lowercase: true
    },
    // Resume link (only set if candidate is a SlashCareers user)
    resume: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Resume',
        default: null
    },
    // Overall ATS score (0-100)
    atsScore: {
        type: Number,
        default: null
    },
    // Full AI analysis object — stores skillComparison, strongAreas, priorityGaps,
    // summary, and any sub-scores (skillScore, experienceScore, projectScore, confidenceScore)
    analysisData: {
        type: Object,
        default: null
    },
    // Shortlisting status
    isShortlisted: {
        type: Boolean,
        default: false
    },
    status: {
        type: String,
        enum: ['screened', 'shortlisted', 'rejected', 'pending_review'],
        default: 'screened'
    },
    // Screening URL identifier for traceability
    screeningUrlId: {
        type: String,
        required: true
    },
    // Live AI Voice Interview fields
    interviewStatus: {
        type: String,
        enum: ['none', 'ongoing', 'completed'],
        default: 'none'
    },
    interviewScore: {
        type: Number,
        default: null
    },
    interviewMessages: [{
        role: { type: String, enum: ['interviewer', 'candidate'] },
        text: { type: String },
        timestamp: { type: Date, default: Date.now }
    }],
    interviewFeedback: {
        type: Object,
        default: null
    },
    proctoringViolations: {
        type: Number,
        default: 0
    },
    proctoringViolationLog: [{
        violationType: { type: String, required: true },
        confidence: { type: Number },
        timestamp: { type: Date, default: Date.now }
    }],
    behavioralReport: {
        type: String,
        default: null
    }
}, { timestamps: true });

const CompanyScreeningRecord = mongoose.model('CompanyScreeningRecord', companyScreeningRecordSchema);
export default CompanyScreeningRecord;
