import Razorpay from 'razorpay';
import crypto from 'crypto';
import User from '../models/User.js';
import dotenv from 'dotenv';
dotenv.config();

const razorpay = new Razorpay({
    key_id: process.env.RZP_API_KEY,
    key_secret: process.env.RZP_KEY_SECRET
});

export const createOrder = async (req, res) => {
    try {
        const { amount } = req.body; // Amount in INR
        const validAmounts = [49, 99, 149, 299];
        const finalAmount = validAmounts.includes(Number(amount)) ? Number(amount) : 49;

        const options = {
            amount: finalAmount * 100, // in paise
            currency: "INR",
            receipt: `rcpt_${Date.now().toString(36)}`,
        };

        const order = await razorpay.orders.create(options);
        res.json(order);
    } catch (error) {
        console.error("Razorpay Create Order Error:", error);
        res.status(500).json({ message: "Failed to create payment order" });
    }
};

export const verifyPayment = async (req, res) => {
    try {
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature, plan } = req.body;

        const body = razorpay_order_id + "|" + razorpay_payment_id;
        const expectedSignature = crypto
            .createHmac("sha256", process.env.RZP_KEY_SECRET)
            .update(body.toString())
            .digest("hex");

        if (expectedSignature === razorpay_signature) {
            // Payment verified, upgrade user
            const user = await User.findById(req.user._id);
            if (user) {
                user.isPro = true;
                if (plan === 'full_access') {
                    user.proPlan = 'full_access';
                    const expiresAt = new Date();
                    expiresAt.setMonth(expiresAt.getMonth() + 1);
                    user.proExpiresAt = expiresAt;
                } else {
                    user.proPlan = plan === 'premium' ? 'premium' : 'basic';
                }
                user.isOnWaitlist = true;
                await user.save();
            }

            res.json({ success: true, message: "Payment verified successfully. Account upgraded!", isPro: true, proPlan: user.proPlan, proExpiresAt: user?.proExpiresAt });
        } else {
            res.status(400).json({ message: "Invalid payment signature" });
        }
    } catch (error) {
        console.error("Razorpay Verify Error:", error);
        res.status(500).json({ message: "Failed to verify payment" });
    }
};
