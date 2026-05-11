import JobPosting from '../models/JobPosting.js';
import MarketRoleAnalysis from '../models/MarketRoleAnalysis.js';
import TargetRole from '../models/TargetRole.js';

export const analyzeMarketTrends = async () => {
    try {
        console.log('Starting Market Trend Analysis...');
        const roles = await TargetRole.find();

        for (const role of roles) {
            const jobs = await JobPosting.find({ role: role._id });
            if (jobs.length === 0) continue;

            const skillCounts = {};
            let analyzedCount = 0;

            for (const job of jobs) {
                if (!job.extracted_skills || job.extracted_skills.length === 0) continue;
                
                analyzedCount++;
                for (const skill of job.extracted_skills) {
                    if (skillCounts[skill]) {
                        skillCounts[skill]++;
                    } else {
                        skillCounts[skill] = 1;
                    }
                }
            }

            if (analyzedCount === 0) continue;

            // Convert to array, calculate percentage, and sort
            const topSkills = Object.keys(skillCounts)
                .map(name => ({
                    name,
                    frequency: Math.round((skillCounts[name] / analyzedCount) * 100)
                }))
                .sort((a, b) => b.frequency - a.frequency)
                .slice(0, 50); // Keep top 50 skills

            // We can add logic for 'tools' and 'experience_levels' later based on dictionaries
            
            // Update or create market analysis
            await MarketRoleAnalysis.findOneAndUpdate(
                { role: role._id },
                {
                    role: role._id,
                    top_skills: topSkills,
                    jobs_analyzed: analyzedCount,
                    updated_at: new Date()
                },
                { upsert: true, new: true }
            );

            console.log(`Analyzed ${analyzedCount} jobs for role ${role.name}`);
        }
        console.log('Market Trend Analysis Complete.');
    } catch (error) {
        console.error('Error analyzing market trends:', error.message);
    }
};
