import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema({
    skill: { type: String, required: true },
    role: { type: String },
    difficulty: { type: String, enum: ['junior', 'mid', 'senior'], default: 'mid' },
    question: { type: String, required: true },
    options: [{ type: String, required: true }],
    correctAnswer: { type: Number, required: true }, // Index of options array
    explanation: { type: String }
}, { timestamps: true });

// Index for efficient caching/lookup
questionSchema.index({ skill: 1, role: 1, difficulty: 1 });

const Question = mongoose.model('Question', questionSchema);
export default Question;
