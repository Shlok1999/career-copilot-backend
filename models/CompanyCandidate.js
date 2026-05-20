import mongoose from 'mongoose';

const companyCandidateSchema = new mongoose.Schema({
    job: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'CompanyJob',
        required: true
    },
    name: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        trim: true,
        lowercase: true
    },
    resume: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Resume',
        default: null
    },
    mcqScore: {
        type: Number,
        default: null
    },
    interviewSession: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'InterviewSession',
        default: null
    },
    status: {
        type: String,
        default: 'applied',
        enum: ['applied', 'screened', 'shortlisted', 'rejected']
    }
}, { timestamps: true });

const CompanyCandidate = mongoose.model('CompanyCandidate', companyCandidateSchema);
export default CompanyCandidate;
