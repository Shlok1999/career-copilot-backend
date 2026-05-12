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
    marketAnalysis: {
        atsScore: Number,
        executiveSummary: String,
        marketComparisonOverview: String,
        strongestAreas: [String],
        weakEvidenceAreas: [String],
        seniorityGaps: [String],
        missingHighImpactSkills: [String],
        rolePositioning: String,
        prioritizedRecommendations: [String],
        suggestedProjects: [String],
        learningRoadmap: [String],
        finalHiringReadinessSummary: String,
        resumeEnhancements: [{
            section: String,
            suggestion: String
        }],
        recreatedResume: {
            summary: String,
            experience: [{
                role: String,
                company: String,
                duration: String,
                bullets: [String]
            }],
            skills: [String]
        }
    },
    basicChecks: {
        hasGithub: Boolean,
        hasPortfolio: Boolean,
        hasProjects: Boolean,
        hasExperience: Boolean
    }
}, { timestamps: true });

const Resume = mongoose.model('Resume', resumeSchema);
export default Resume;
