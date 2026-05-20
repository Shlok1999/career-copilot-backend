import mongoose from 'mongoose';

const resumeSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    targetRole: { type: String, required: true },
    atsScore: { type: Number },
    priorityGaps: [{ type: String }],
    strongAreas: [{ type: String }],
    skillComparison: [{
        skill: { type: String },
        present: { type: Boolean }
    }],
    rawText: { type: String },
    analysis: { type: Object },
    marketAnalysis: { type: Object },
    basicChecks: {
        hasGithub: Boolean,
        hasPortfolio: Boolean,
        hasProjects: Boolean,
        hasExperience: Boolean
    }
}, { timestamps: true });

const Resume = mongoose.model('Resume', resumeSchema);
export default Resume;
