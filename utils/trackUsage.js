import TokenUsage from '../models/TokenUsage.js';

/**
 * Track token usage from a Gemini API response.
 * Call this after every genAI.models.generateContent() call.
 *
 * @param {object} response  - The raw response object from Gemini
 * @param {string} operation - One of: 'resume_analysis' | 'mcq_generation' | 'interview_turn' | 'interview_feedback' | 'market_analysis' | 'other'
 * @param {string|null} userId - The user who triggered the call (can be null for system/cron jobs)
 * @param {object} metadata  - Optional extra context (resumeId, sessionId, etc.)
 */
export const trackUsage = async (response, operation, userId = null, metadata = {}, model = 'gemini-2.5-flash') => {
    try {
        const usageMeta = response?.usageMetadata || {};

        const promptTokens     = usageMeta.promptTokenCount     ?? 0;
        const completionTokens = usageMeta.candidatesTokenCount ?? 0;
        const totalTokens      = usageMeta.totalTokenCount      ?? (promptTokens + completionTokens);

        // Fire-and-forget — never block the main call
        await TokenUsage.create({
            user: userId || null,
            operation,
            promptTokens,
            completionTokens,
            totalTokens,
            model,
            metadata
        });
    } catch (err) {
        // Silently swallow — tracking must never crash the main flow
        console.warn('[TokenUsage] Failed to log usage:', err.message);
    }
};

/**
 * Get aggregate stats for the admin panel.
 * Returns total cost, total tokens, and breakdown by operation.
 */
export const getUsageStats = async () => {
    const [totals, byOperation, byUser, recent, byUserOperation] = await Promise.all([
        // Overall totals
        TokenUsage.aggregate([{
            $group: {
                _id: null,
                totalTokens: { $sum: '$totalTokens' },
                totalCostINR: { $sum: '$costINR' },
                totalCalls: { $sum: 1 }
            }
        }]),

        // Breakdown by operation type
        TokenUsage.aggregate([{
            $group: {
                _id: '$operation',
                tokens: { $sum: '$totalTokens' },
                costINR: { $sum: '$costINR' },
                calls: { $sum: 1 }
            }
        }, { $sort: { costINR: -1 } }]),

        // Top users by cost
        TokenUsage.aggregate([
            { $match: { user: { $ne: null } } },
            {
                $group: {
                    _id: '$user',
                    tokens: { $sum: '$totalTokens' },
                    costINR: { $sum: '$costINR' },
                    calls: { $sum: 1 }
                }
            },
            { $sort: { costINR: -1 } },
            { $limit: 20 },
            { $lookup: { from: 'users', localField: '_id', foreignField: '_id', as: 'user' } },
            { $unwind: { path: '$user', preserveNullAndEmptyArrays: true } },
            {
                $project: {
                    name: '$user.name',
                    email: '$user.email',
                    tokens: 1, costINR: 1, calls: 1
                }
            }
        ]),

        // Last 50 individual calls
        TokenUsage.find()
            .sort({ createdAt: -1 })
            .limit(50)
            .populate('user', 'name email'),

        // Detailed operation breakdown per user
        TokenUsage.aggregate([
            { $match: { user: { $ne: null } } },
            {
                $group: {
                    _id: { user: '$user', operation: '$operation' },
                    tokens: { $sum: '$totalTokens' },
                    costINR: { $sum: '$costINR' },
                    calls: { $sum: 1 }
                }
            }
        ])
    ]);

    return {
        totals: totals[0] || { totalTokens: 0, totalCostINR: 0, totalCalls: 0 },
        byOperation,
        byUser,
        recent,
        byUserOperation
    };

};
