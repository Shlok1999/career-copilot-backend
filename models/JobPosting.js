import mongoose from 'mongoose';

const jobPostingSchema = new mongoose.Schema({
    role: { type: mongoose.Schema.Types.ObjectId, ref: 'TargetRole', required: true },
    title: { type: String, required: true },
    company: { type: String, required: true },
    description: { type: String, required: true },
    source: { type: String, required: true },
    location: { type: String },
    extracted_skills: [{ type: String }],
    fetched_at: { type: Date, default: Date.now }
}, { timestamps: true });

// Ensure we don't save duplicates from the same source
jobPostingSchema.index({ title: 1, company: 1, source: 1 }, { unique: true });

const JobPosting = mongoose.model('JobPosting', jobPostingSchema);
export default JobPosting;
