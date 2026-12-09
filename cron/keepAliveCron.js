import cron from 'node-cron';
import axios from 'axios';

export const startKeepAliveCron = () => {
    // Skip in development — no point pinging Render from localhost
    if (process.env.NODE_ENV !== 'production') {
        console.log('[Keep-Alive] Skipped (dev mode).');
        return;
    }

    // '*/10 * * * *' runs every 10 minutes
    cron.schedule('*/10 * * * *', async () => {
        console.log(`[Keep-Alive] Pinged at: ${new Date().toISOString()}`);
        try {
            // RENDER_EXTERNAL_URL is set automatically by Render; KEEP_ALIVE_URL overrides it.
            const API_URL = process.env.KEEP_ALIVE_URL || process.env.RENDER_EXTERNAL_URL;
            if (!API_URL) return;
            // 5s timeout prevents a slow Render cold-start from blocking the event loop
            await axios.get(`${API_URL}/api/health`, { timeout: 5000 });
        } catch (err) {
            console.error('[Keep-Alive] Self-ping failed:', err.message);
        }
    });
};

