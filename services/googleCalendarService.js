import { google } from 'googleapis';
import User from '../models/User.js';

export const createCalendarEvent = async (userId, testDetails) => {
    const user = await User.findById(userId);
    if (!user || !user.googleTokens) return null;

    const oauth2Client = new google.auth.OAuth2(
        process.env.GOOGLE_CLIENT_ID,
        process.env.GOOGLE_CLIENT_SECRET,
        `${process.env.FRONTEND_URL}/dashboard/settings`
    );

    oauth2Client.setCredentials(user.googleTokens);

    // Refresh token if expired
    oauth2Client.on('tokens', async (tokens) => {
        if (tokens.refresh_token) {
            await User.findByIdAndUpdate(userId, { 'googleTokens.refresh_token': tokens.refresh_token });
        }
        await User.findByIdAndUpdate(userId, { 
            'googleTokens.access_token': tokens.access_token,
            'googleTokens.expiry_date': tokens.expiry_date
        });
    });

    const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

    const event = {
        summary: `SlashCareers Assessment: ${testDetails.skills.join(', ')}`,
        description: `Your scheduled weekend assessment for ${testDetails.skills.join(', ')}. Focus on these areas!`,
        start: {
            dateTime: new Date(testDetails.testDate).toISOString(),
            timeZone: 'Asia/Kolkata',
        },
        end: {
            dateTime: new Date(new Date(testDetails.testDate).getTime() + 2 * 60 * 60 * 1000).toISOString(), // 2 hours later
            timeZone: 'Asia/Kolkata',
        },
        reminders: {
            useDefault: false,
            overrides: [
                { method: 'email', minutes: 24 * 60 },
                { method: 'popup', minutes: 30 },
            ],
        },
    };

    try {
        const response = await calendar.events.insert({
            calendarId: 'primary',
            resource: event,
        });
        return response.data;
    } catch (error) {
        console.error("Failed to create calendar event:", error);
        return null;
    }
};
