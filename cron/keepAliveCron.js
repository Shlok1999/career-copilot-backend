import cron from 'node-cron';
import axios from 'axios';

export const startKeepAliveCron = () => {
    // '*/10 * * * *' runs every 10 minutes
    cron.schedule('*/10 * * * *', async () => {
        console.log(`[Keep-Alive] Pinged at: ${new Date().toISOString()}`);

        try {
            // Ping its own health endpoint to keep it awake on Render
            const API_URL = 'https://career-copilot-backend-t2bp.onrender.com';
            await axios.get(`${API_URL}/api/health`);
        } catch (err) {
            console.error('[Keep-Alive] Self-ping failed:', err.message);
        }
    });
};
