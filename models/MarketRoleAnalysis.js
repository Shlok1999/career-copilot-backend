import mongoose from 'mongoose';

const marketRoleAnalysisSchema = new mongoose.Schema({
    role: { type: mongoose.Schema.Types.ObjectId, ref: 'TargetRole', required: true, unique: true },
    top_skills: [{
        name: { type: String },
        frequency: { type: Number }
    }],
    tools: [{
        name: { type: String },
        frequency: { type: Number }
    }],
    experience_levels: [{
        level: { type: String },
        frequency: { type: Number }
    }],
    jobs_analyzed: { type: Number, default: 0 },
    updated_at: { type: Date, default: Date.now }
}, { timestamps: true });

const MarketRoleAnalysis = mongoose.model('MarketRoleAnalysis', marketRoleAnalysisSchema);
export default MarketRoleAnalysis;
