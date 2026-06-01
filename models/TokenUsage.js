import mongoose from 'mongoose';

// Gemini Flash pricing (as of 2025):
// Input:  $0.075 / 1M tokens  = ₹0.00627 / 1K tokens
// Output: $0.30  / 1M tokens  = ₹0.02508 / 1K tokens
// Using 1 USD ≈ 83.5 INR

const tokenUsageSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    operation: {
        type: String,
        required: true,
        enum: ['resume_analysis', 'screening_analysis', 'mcq_generation', 'interview_turn', 'interview_feedback', 'screening_interview_turn', 'screening_interview_feedback', 'market_analysis', 'other']
    },
    model: { type: String, default: 'gemini-2.5-flash' },
    promptTokens: { type: Number, default: 0 },
    completionTokens: { type: Number, default: 0 },
    totalTokens: { type: Number, default: 0 },
    // Cost in INR (paisa = ₹0.01, stored as float)
    costINR: { type: Number, default: 0 },
    // Extra context
    metadata: { type: Object, default: {} }
}, { timestamps: true });

// Auto-calculate cost before saving
tokenUsageSchema.pre('save', function (next) {
    const USD_TO_INR = 83.5;

    // Dynamically set prices based on model type (Pro vs Flash)
    let inputPricePer1M = 0.075;   // default Flash
    let outputPricePer1M = 0.30;   // default Flash

    if (this.model && this.model.toLowerCase().includes('pro')) {
        inputPricePer1M = 1.25;    // Pro model rates
        outputPricePer1M = 5.00;   // Pro model rates
    }

    const inputCostUSD = (this.promptTokens / 1_000_000) * inputPricePer1M;
    const outputCostUSD = (this.completionTokens / 1_000_000) * outputPricePer1M;
    this.costINR = parseFloat(((inputCostUSD + outputCostUSD) * USD_TO_INR).toFixed(4));
    next();
});

const TokenUsage = mongoose.model('TokenUsage', tokenUsageSchema);
export default TokenUsage;
