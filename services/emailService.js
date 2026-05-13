import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
dotenv.config();

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER || '09shlok1999ae1@gmail.com',
        pass: process.env.EMAIL_PASS // User needs to provide App Password
    }
});

export const sendWelcomeEmail = async (email, name) => {
    const mailOptions = {
        from: '"Playtree AI" <09shlok1999ae1@gmail.com>',
        to: email,
        subject: 'Welcome to Playtree AI - Your Career Copilot!',
        html: `
            <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; borderRadius: 10px;">
                <h2 style="color: #ea580c;">Welcome to Playtree, ${name}!</h2>
                <p>We are thrilled to have you on board. Your journey to a better career starts here.</p>
                <p>With Playtree, you can:</p>
                <ul>
                    <li>Get professional ATS analysis for your resumes.</li>
                    <li>Unlock custom roadmaps for your target roles.</li>
                    <li>Prepare for high-impact roles with our weekend assessments.</li>
                </ul>
                <p>Ready to start? Upload your resume to the dashboard and let AI do the rest.</p>
                <br>
                <p>Best Regards,<br>The Playtree Team</p>
            </div>
        `
    };

    try {
        await transporter.sendMail(mailOptions);
        console.log(`Welcome email sent to ${email}`);
    } catch (error) {
        console.error("Error sending welcome email:", error);
    }
};

export const sendAnalysisReadyEmail = async (email, name, role, score) => {
    const mailOptions = {
        from: '"Playtree AI" <09shlok1999ae1@gmail.com>',
        to: email,
        subject: `Your Resume Analysis for ${role} is Ready!`,
        html: `
            <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; borderRadius: 10px;">
                <h2 style="color: #ea580c;">Great news, ${name}!</h2>
                <p>Your resume analysis for the <strong>${role}</strong> track is now complete.</p>
                <div style="background: #f8fafc; padding: 20px; border-radius: 12px; text-align: center; margin: 20px 0;">
                    <p style="margin: 0; color: #64748b;">Market Match Score</p>
                    <h1 style="margin: 5px 0; color: ${score >= 75 ? '#10b981' : score >= 50 ? '#f59e0b' : '#ef4444'}; font-size: 48px;">${score}/100</h1>
                </div>
                <p>Your detailed executive summary and skill gap analysis are waiting for you in the dashboard.</p>
                <p><strong>Next Steps:</strong> Head over to the Roadmap tab to select your priority skills for this weekend's assessment.</p>
                <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/dashboard" style="display: inline-block; background: #ea580c; color: #fff; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: 600; margin-top: 20px;">Review Analysis Now</a>
                <br><br>
                <p>Best Regards,<br>The Playtree Team</p>
            </div>
        `
    };

    try {
        await transporter.sendMail(mailOptions);
        console.log(`Analysis ready email sent to ${email}`);
    } catch (error) {
        console.error("Error sending analysis email:", error);
    }
};

export const sendPasswordResetEmail = async (email, resetUrl) => {
    const mailOptions = {
        from: '"Playtree AI" <09shlok1999ae1@gmail.com>',
        to: email,
        subject: 'Password Reset Request - Playtree AI',
        html: `
            <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; borderRadius: 10px;">
                <h2 style="color: #ea580c;">Password Reset Request</h2>
                <p>You are receiving this email because you (or someone else) have requested the reset of the password for your account.</p>
                <p>Please click on the button below to reset your password. This link will expire in 10 minutes.</p>
                <a href="${resetUrl}" style="display: inline-block; background: #ea580c; color: #fff; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: 600; margin: 20px 0;">Reset Password</a>
                <p>If you did not request this, please ignore this email and your password will remain unchanged.</p>
                <br>
                <p>Best Regards,<br>The Playtree Team</p>
            </div>
        `
    };

    try {
        await transporter.sendMail(mailOptions);
        console.log(`Password reset email sent to ${email}`);
    } catch (error) {
        console.error("Error sending password reset email:", error);
    }
};
