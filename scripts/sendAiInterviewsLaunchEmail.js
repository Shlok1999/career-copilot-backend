import mongoose from 'mongoose';
import dotenv from 'dotenv';
import connectDB from '../config/db.js';
import User from '../models/User.js';
import Resume from '../models/Resume.js';
import { sendAiInterviewsLaunchEmail } from '../services/emailService.js';

dotenv.config();

// Helper to delay between sends
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const runCampaign = async () => {
    // Parse arguments
    const args = process.argv.slice(2);
    const isDryRun = args.includes('--dry-run');
    
    let testEmail = null;
    const testIndex = args.indexOf('--test');
    if (testIndex !== -1 && args[testIndex + 1]) {
        testEmail = args[testIndex + 1];
    }

    try {
        console.log('🔄 Connecting to MongoDB...');
        await connectDB();
        console.log('✅ Connected.');

        let users = [];

        if (testEmail) {
            console.log(`🧪 Running in test mode for target email: ${testEmail}`);
            // Check if user exists in DB
            const user = await User.findOne({ email: testEmail });
            if (user) {
                console.log(`👤 Found user in DB: ${user.name}`);
                users = [user];
            } else {
                console.log(`⚠️ Email ${testEmail} not found in database. Using mock user details.`);
                users = [{
                    _id: new mongoose.Types.ObjectId(),
                    name: 'Beta Tester',
                    email: testEmail
                }];
            }
        } else {
            console.log('🔍 Fetching all users from database...');
            users = await User.find({});
            console.log(`📈 Found ${users.length} total users.`);
        }

        if (users.length === 0) {
            console.log('❌ No users to process.');
            process.exit(0);
        }

        let successCount = 0;
        let failCount = 0;
        let skipCount = 0;

        for (let i = 0; i < users.length; i++) {
            const user = users[i];
            console.log(`\n-----------------------------------------`);
            console.log(`[${i + 1}/${users.length}] Processing: ${user.name} <${user.email}>`);

            // Find their latest resume
            let profileData = {};
            try {
                const latestResume = await Resume.findOne({ user: user._id }).sort({ createdAt: -1 });
                if (latestResume) {
                    profileData = {
                        targetRole: latestResume.targetRole,
                        atsScore: latestResume.atsScore,
                        priorityGaps: latestResume.priorityGaps || []
                    };
                    console.log(`📄 Found resume. Target Role: ${profileData.targetRole}, ATS: ${profileData.atsScore}`);
                } else {
                    console.log(`📄 No resume found for this user.`);
                }
            } catch (err) {
                console.error(`⚠️ Error fetching resume for user ${user.email}:`, err.message);
                // Continue with empty profile
            }

            // Fallback for test user if no resume was found in DB
            if (testEmail && !profileData.targetRole) {
                profileData = {
                    targetRole: 'AI Fullstack Developer',
                    atsScore: 82,
                    priorityGaps: ['TypeScript', 'System Design', 'Microservices']
                };
                console.log('🧪 Using mock resume profile for test mode.');
            }

            if (isDryRun) {
                console.log(`[DRY-RUN] Would send launch email to ${user.email} with profile:`, JSON.stringify(profileData));
                successCount++;
            } else {
                try {
                    await sendAiInterviewsLaunchEmail(user.email, user.name, profileData);
                    successCount++;
                    
                    // Throttle to avoid SMTP limits/greylisting
                    if (users.length > 1) {
                        console.log('⏳ Waiting 1 second before next email...');
                        await delay(1000);
                    }
                } catch (sendErr) {
                    console.error(`❌ Failed to send email to ${user.email}:`, sendErr.message);
                    failCount++;
                }
            }
        }

        console.log(`\n=========================================`);
        console.log(`📊 CAMPAIGN COMPLETE`);
        console.log(`✅ Sent: ${successCount}`);
        console.log(`❌ Failed: ${failCount}`);
        console.log(`=========================================`);

        process.exit(0);
    } catch (error) {
        console.error('Fatal execution error:', error);
        process.exit(1);
    }
};

runCampaign();
