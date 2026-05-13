import mongoose from 'mongoose';

const scheduledTestSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    skills: [{ type: String, required: true }],
    testDate: { type: Date, required: true },
    status: { type: String, enum: ['pending', 'completed', 'failed'], default: 'pending' },
    score: { type: Number, default: 0 }
}, { timestamps: true });

const ScheduledTest = mongoose.model('ScheduledTest', scheduledTestSchema);
export default ScheduledTest;
