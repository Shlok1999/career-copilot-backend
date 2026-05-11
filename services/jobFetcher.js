import axios from 'axios';
import JobPosting from '../models/JobPosting.js';

export const fetchJobsForRole = async (targetRole) => {
    try {
        console.log(`Fetching jobs for role: ${targetRole.name}`);
        // We use keywords from the role name or slug
        // Using just 'remoteok' api without specific tags gets the latest jobs, 
        // but we can pass a tag like 'react' or 'developer'. 
        // For broad matching, we can pass part of the role name.
        const tag = targetRole.slug.split('-')[0]; // simple tag extraction
        const url = `https://remoteok.com/api?tags=${tag}`;
        
        const response = await axios.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            }
        });
        
        if (!Array.isArray(response.data) || response.data.length === 0) {
            console.log(`No jobs found for ${targetRole.name}`);
            return 0;
        }

        const jobs = response.data.slice(1); // First item in remoteok API is legal info

        let newJobsCount = 0;

        for (const job of jobs) {
            if (!job.position || !job.company) continue;

            // Check if job exists
            const existingJob = await JobPosting.findOne({
                title: job.position,
                company: job.company,
                source: 'RemoteOK'
            });

            if (!existingJob) {
                await JobPosting.create({
                    role: targetRole._id,
                    title: job.position,
                    company: job.company,
                    description: job.description || '',
                    source: 'RemoteOK',
                    location: job.location || '',
                    extracted_skills: [] // to be populated later
                });
                newJobsCount++;
            }
        }

        console.log(`Successfully fetched and saved ${newJobsCount} new jobs for ${targetRole.name} from RemoteOK.`);
        return newJobsCount;
    } catch (error) {
        console.error(`Error fetching jobs for ${targetRole.name}:`, error.message);
        return 0;
    }
};
