import mongoose from 'mongoose';

const interviewSessionSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    resume: { type: mongoose.Schema.Types.ObjectId, ref: 'Resume', required: true },
    targetRole: { type: String, required: true },
    status: {
        type: String,
        enum: ['ongoing', 'completed', 'timeout', 'aborted'],
        default: 'ongoing'
    },
    interviewType: {
        type: String,
        enum: ['skill', 'role', 'personal'],
        required: true,
        default: 'personal'
    },
    messages: [{
        role: { type: String, enum: ['interviewer', 'candidate'], required: true },
        text: { type: String, required: true },
        timestamp: { type: Date, default: Date.now }
    }],
    proctoringViolations: { type: Number, default: 0 },
    startedAt: { type: Date, default: Date.now },
    endedAt: { type: Date },
    durationSeconds: { type: Number, default: 0 },
    feedback: {
        score: { type: Number },
        summary: { type: String },
        strengths: [{ type: String }],
        weaknesses: [{ type: String }],
        questionBreakdown: [{
            question: { type: String },
            answer: { type: String },
            score: { type: Number },
            feedback: { type: String }
        }]
    }
}, { timestamps: true });

const InterviewSession = mongoose.model('InterviewSession', interviewSessionSchema);
export default InterviewSession;
