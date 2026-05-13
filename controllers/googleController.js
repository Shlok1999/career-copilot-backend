import { google } from 'googleapis';
import User from '../models/User.js';

const getOAuth2Client = () => {
    return new google.auth.OAuth2(
        process.env.GOOGLE_CLIENT_ID,
        process.env.GOOGLE_CLIENT_SECRET,
        `${process.env.FRONTEND_URL}/dashboard/settings`
    );
};

export const getAuthUrl = (req, res) => {
    const oauth2Client = getOAuth2Client();
    const scopes = [
        'https://www.googleapis.com/auth/calendar.events'
    ];

    const url = oauth2Client.generateAuthUrl({
        access_type: 'offline',
        scope: scopes,
        prompt: 'consent',
        state: req.user._id.toString()
    });

    res.json({ url });
};

export const handleCallback = async (req, res) => {
    const { code, state } = req.body; // state is userId
    const oauth2Client = getOAuth2Client();
    try {
        const { tokens } = await oauth2Client.getToken(code);
        await User.findByIdAndUpdate(state, { googleTokens: tokens });
        res.json({ success: true });
    } catch (error) {
        console.error("Google Auth Error:", error);
        res.status(500).json({ message: "Failed to authenticate with Google" });
    }
};
