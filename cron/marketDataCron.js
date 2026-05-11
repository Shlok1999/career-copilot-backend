import cron from 'node-cron';
import TargetRole from '../models/TargetRole.js';
import JobPosting from '../models/JobPosting.js';
import { fetchJobsForRole } from '../services/jobFetcher.js';
import { extractSkillsFromDescription } from '../services/skillExtractor.js';
import { analyzeMarketTrends } from '../services/marketAnalyzer.js';

export const startMarketDataCron = () => {
    // Run every 24 hours at midnight
    cron.schedule('0 0 * * *', async () => {
        console.log('Starting daily market data refresh...');
        try {
            // 1. Fetch new jobs for all target roles
            const roles = await TargetRole.find();
            for (const role of roles) {
                await fetchJobsForRole(role);
            }

            // 2. Extract skills for jobs that don't have them yet
            const unparsedJobs = await JobPosting.find({ extracted_skills: { $size: 0 } });
            console.log(`Extracting skills for ${unparsedJobs.length} new jobs...`);
            for (const job of unparsedJobs) {
                const skills = await extractSkillsFromDescription(job.description);
                job.extracted_skills = skills;
                await job.save();
            }

            // 3. Aggregate trends
            await analyzeMarketTrends();
            console.log('Daily market data refresh completed successfully.');
        } catch (error) {
            console.error('Error during market data cron job:', error);
        }
    });

    console.log('Market data cron job scheduled (runs at midnight).');
};
