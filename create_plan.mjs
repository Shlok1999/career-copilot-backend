import Razorpay from 'razorpay';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const rzp = new Razorpay({
    key_id: 'rzp_live_Sm3WrloDwRzmM8',
    key_secret: 'AIs31hPXYf6mCGBb80Kh54zO'
});

async function createPlan() {
    try {
        console.log("Creating Razorpay Plan...");
        const plan = await rzp.plans.create({
            period: "monthly",
            interval: 1,
            item: {
                name: "Playtree Pro Monthly",
                amount: 249 * 100,
                currency: "INR",
                description: "Monthly Pro Subscription"
            }
        });

        console.log("Created Plan:", plan.id);
        
        const envPath = path.join(__dirname, '.env');
        fs.appendFileSync(envPath, `\nRZP_PLAN_ID=${plan.id}\n`);
        console.log("Successfully added RZP_PLAN_ID to .env!");

    } catch (err) {
        console.error("Error creating plan:", err);
    }
}

createPlan();
