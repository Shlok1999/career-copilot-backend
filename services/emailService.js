import dns from 'dns';
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import axios from 'axios';

// Force DNS resolution to prefer IPv4 first.
// This prevents ENETUNREACH errors in environments (like many cloud/production servers)
// where IPv6 is unresolved or has no public routing.
if (dns && dns.setDefaultResultOrder) {
    dns.setDefaultResultOrder('ipv4first');
}

dotenv.config();

// Optional: address that receives a copy (CC) of campaign emails and replies by default.
const ADMIN_EMAIL = process.env.ADMIN_EMAIL;

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS // User needs to provide App Password
    }
});

/**
 * Returns a from address formatted with the displayName.
 * Uses process.env.EMAIL_FROM if set, otherwise EMAIL_USER.
 */
const getFromAddress = (displayName) => {
    const emailFrom = process.env.EMAIL_FROM || process.env.EMAIL_USER;

    // If EMAIL_FROM already contains displayName/brackets, just return it
    if (emailFrom.includes('<')) {
        return emailFrom;
    }
    return `"${displayName}" <${emailFrom}>`;
};

/**
 * Helper to dispatch emails via Resend HTTP API, SendGrid HTTP API, or fallback to Nodemailer SMTP.
 */
const sendMailHelper = async (options) => {
    const replyToAddress = options.replyTo || process.env.EMAIL_REPLY_TO || ADMIN_EMAIL;

    if (process.env.RESEND_API_KEY) {
        try {
            let fromAddress = options.from;
            // Resend only allows sending from verified domains or onboarding@resend.dev (for testing/unverified setups)
            if (fromAddress.includes('@gmail.com')) {
                const match = fromAddress.match(/"?([^"<]+)"?\s*<([^>]+)>/);
                const displayName = match ? match[1].trim() : 'SlashCareers AI';
                fromAddress = `"${displayName}" <onboarding@resend.dev>`;
            }

            const payload = {
                from: fromAddress,
                to: Array.isArray(options.to) ? options.to : [options.to],
                subject: options.subject,
                html: options.html,
                reply_to: replyToAddress
            };
            if (options.cc) {
                payload.cc = Array.isArray(options.cc) ? options.cc : [options.cc];
            }
            const response = await axios.post(
                'https://api.resend.com/emails',
                payload,
                {
                    headers: {
                        'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
                        'Content-Type': 'application/json'
                    }
                }
            );
            console.log(`Email successfully sent via Resend to ${options.to}`);
            return response.data;
        } catch (error) {
            console.error("Error sending email via Resend API:", error.response?.data || error.message);
            console.log("Attempting SMTP fallback...");
        }
    }

    if (process.env.SENDGRID_API_KEY) {
        try {
            let fromEmail = process.env.EMAIL_FROM || process.env.EMAIL_USER;
            let fromName = 'SlashCareers AI';
            const match = options.from.match(/"?([^"<]+)"?\s*<([^>]+)>/);
            if (match) {
                fromName = match[1].trim();
                fromEmail = match[2].trim();
            } else if (process.env.EMAIL_FROM) {
                fromEmail = process.env.EMAIL_FROM;
            }

            const personalization = { to: [{ email: options.to }] };
            if (options.cc) {
                const ccArray = Array.isArray(options.cc) ? options.cc : [options.cc];
                personalization.cc = ccArray.map(emailStr => ({ email: emailStr.trim() }));
            }

            const payload = {
                personalizations: [personalization],
                from: { email: fromEmail, name: fromName },
                subject: options.subject,
                content: [{ type: 'text/html', value: options.html }]
            };
            if (replyToAddress) {
                payload.reply_to = { email: replyToAddress };
            }

            const response = await axios.post(
                'https://api.sendgrid.com/v3/mail/send',
                payload,
                {
                    headers: {
                        'Authorization': `Bearer ${process.env.SENDGRID_API_KEY}`,
                        'Content-Type': 'application/json'
                    }
                }
            );
            console.log(`Email successfully sent via SendGrid to ${options.to}`);
            return response.data;
        } catch (error) {
            console.error("Error sending email via SendGrid API:", error.response?.data || error.message);
            console.log("Attempting SMTP fallback...");
        }
    }

    // Default: Fallback to standard SMTP
    const smtpOptions = { ...options, replyTo: replyToAddress };
    return await transporter.sendMail(smtpOptions);
};

export const sendWelcomeEmail = async (email, name) => {
    const mailOptions = {
        from: getFromAddress('SlashCareers AI'),
        to: email,
        subject: 'Welcome to SlashCareers AI - Your Career Copilot!',
        html: `
            <div style="font-family: Arial, sans-serif; color: #333; line-height: 1.6; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; borderRadius: 10px;">
                <h2 style="color: #ea580c;">Welcome to SlashCareers, ${name}!</h2>
                <p>We are thrilled to have you on board. Your journey to a better career starts here.</p>
                <p>With SlashCareers, you can:</p>
                <ul>
                    <li>Get professional ATS analysis for your resumes.</li>
                    <li>Unlock custom roadmaps for your target roles.</li>
                    <li>Prepare for high-impact roles with our weekend assessments.</li>
                </ul>
                <p>Ready to start? Upload your resume to the dashboard and let AI do the rest.</p>
                <br>
                <p>Best Regards,<br>The SlashCareers Team</p>
            </div>
        `
    };

    try {
        await sendMailHelper(mailOptions);
        console.log(`Welcome email sent to ${email}`);
    } catch (error) {
        console.error("Error sending welcome email:", error);
    }
};

export const sendAnalysisReadyEmail = async (email, name, role, score) => {
    const mailOptions = {
        from: getFromAddress('SlashCareers AI'),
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
                <p>Best Regards,<br>The SlashCareers Team</p>
            </div>
        `
    };

    try {
        await sendMailHelper(mailOptions);
        console.log(`Analysis ready email sent to ${email}`);
    } catch (error) {
        console.error("Error sending analysis email:", error);
    }
};

export const sendPasswordResetEmail = async (email, resetUrl) => {
    const mailOptions = {
        from: getFromAddress('SlashCareers AI'),
        to: email,
        subject: 'Password Reset Request - SlashCareers AI',
        html: `
            <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; borderRadius: 10px;">
                <h2 style="color: #ea580c;">Password Reset Request</h2>
                <p>You are receiving this email because you (or someone else) have requested the reset of the password for your account.</p>
                <p>Please click on the button below to reset your password. This link will expire in 10 minutes.</p>
                <a href="${resetUrl}" style="display: inline-block; background: #ea580c; color: #fff; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: 600; margin: 20px 0;">Reset Password</a>
                <p>If you did not request this, please ignore this email and your password will remain unchanged.</p>
                <br>
                <p>Best Regards,<br>The SlashCareers Team</p>
            </div>
        `
    };

    try {
        await sendMailHelper(mailOptions);
        console.log(`Password reset email sent to ${email}`);
    } catch (error) {
        console.error("Error sending password reset email:", error);
    }
};

export const sendCompanyApprovalEmail = async (email, companyName, username, password) => {
    const mailOptions = {
        from: getFromAddress('SlashCareers for Enterprise'),
        to: email,
        subject: `Your SlashCareers Enterprise Account has been Approved!`,
        html: `
            <div style="font-family: Arial, sans-serif; color: #1e1e10; line-height: 1.6; max-width: 600px; margin: 0 auto; border: 1px solid #e0d9cf; border-radius: 12px; padding: 32px;">
                <h2 style="color: #bf4624; margin-top: 0;">Welcome aboard, ${companyName}!</h2>
                <p>Your request for corporate access to SlashCareers Enterprise has been approved.</p>
                <p>You can now log in to your custom corporate portal to create screening pipelines, add job descriptions, and view automated candidate assessment results.</p>
                
                <div style="background: #fdfaf4; padding: 20px; border: 1px solid #e0d9cf; border-radius: 12px; margin: 20px 0;">
                    <h3 style="margin-top: 0; color: #bf4624;">Your Login Credentials</h3>
                    <p style="margin: 8px 0;"><strong>Username:</strong> <code style="background: #eee; padding: 2px 6px; borderRadius: 4px;">${username}</code></p>
                    <p style="margin: 8px 0;"><strong>Password:</strong> <code style="background: #eee; padding: 2px 6px; borderRadius: 4px;">${password}</code></p>
                </div>
                
                <p>To access your dashboard, click the button below to log in:</p>
                <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/business/login" style="display: inline-block; background: #bf4624; color: #fff; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: 600; margin-top: 20px; text-align: center;">Access Employer Dashboard</a>
                <br><br>
                <p>Best Regards,<br>The SlashCareers Enterprise Team</p>
            </div>
        `
    };

    try {
        await sendMailHelper(mailOptions);
        console.log(`Company approval credentials email sent to ${email}`);
    } catch (error) {
        console.error("Error sending company approval credentials email:", error);
    }
};

export const sendScreeningNextRoundEmail = async (email, candidateName, jobTitle, companyName, interviewUrl) => {
    const mailOptions = {
        from: getFromAddress('SlashCareers for Enterprise'),
        to: email,
        subject: `Your application has been selected for the next round!`,
        html: `
            <div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 32px; border: 1px solid #e0d9cf; border-radius: 16px; background: #fcfaf7;">
                <div style="text-align: center; margin-bottom: 28px;">
                    <div style="display: inline-block; background: #dcfce7; padding: 16px; border-radius: 50%; margin-bottom: 16px; width: 44px; height: 44px; text-align: center; line-height: 44px;">
                        <span style="font-size: 28px;">✅</span>
                    </div>
                    <h2 style="color: #166534; margin: 0; font-size: 24px; font-weight: 800;">Congratulations, ${candidateName}!</h2>
                </div>
                <p style="font-size: 15px; color: #4a4947; line-height: 1.6; margin-bottom: 24px;">Your application for <strong>${jobTitle}</strong> at <strong>${companyName}</strong> has successfully passed the resume screening phase.</p>
                
                <div style="background: #fff; padding: 24px; border: 1px solid #e0d9cf; border-radius: 12px; margin: 24px 0; box-shadow: 0 4px 12px rgba(0,0,0,0.02);">
                    <p style="margin: 0 0 12px 0; font-size: 16px; font-weight: 700; color: #bf4624;">
                        🎙️ Live AI Voice Screening Interview
                    </p>
                    <p style="margin: 0 0 20px 0; color: #6b6a67; font-size: 14px; line-height: 1.5;">
                        You are invited to complete a short, dynamic <strong>5-minute AI-powered voice screening interview</strong> to complete your application. This evaluates technical depth and core competencies for the role.
                    </p>
                    <div style="text-align: center;">
                        <a href="${interviewUrl}" style="display: inline-block; background: #bf4624; color: #fff; padding: 14px 28px; text-decoration: none; border-radius: 10px; font-weight: 700; font-size: 15px; box-shadow: 0 4px 12px rgba(191,70,36,0.25);">
                             Start AI Voice Interview Now
                        </a>
                    </div>
                </div>

                <p style="color: #8c8b88; font-size: 13px; line-height: 1.5; margin-top: 24px;">
                    <em>Note: Please ensure you are in a quiet room with a functioning microphone before clicking the link. You can use standard desktop or mobile browsers.</em>
                </p>
                <hr style="border: 0; border-top: 1px solid #e0d9cf; margin: 28px 0;" />
                <p style="margin: 0; color: #6b6a67; font-size: 14px;">Best of luck,<br><strong style="color: #bf4624;">The SlashCareers Enterprise Team</strong></p>
            </div>
        `
    };

    try {
        await sendMailHelper(mailOptions);
        console.log(`Screening next round email sent to ${email}`);
    } catch (error) {
        console.error("Error sending screening next round email:", error);
    }
};

export const sendFinalRoundEmail = async (email, candidateName, jobTitle, companyName) => {
    const mailOptions = {
        from: getFromAddress('SlashCareers for Enterprise'),
        to: email,
        subject: `🎉 Congratulations! You have been selected for the Final Interview Round at ${companyName}!`,
        html: `
            <div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 32px; border: 1px solid #e0d9cf; border-radius: 16px; background: #fcfaf7;">
                <div style="text-align: center; margin-bottom: 28px;">
                    <div style="display: inline-block; background: #f3e8ff; padding: 16px; border-radius: 50%; margin-bottom: 16px; width: 44px; height: 44px; text-align: center; line-height: 44px;">
                        <span style="font-size: 28px;">🎉</span>
                    </div>
                    <h2 style="color: #6b21a8; margin: 0; font-size: 24px; font-weight: 800;">Congratulations, ${candidateName}!</h2>
                </div>
                <p style="font-size: 15px; color: #4a4947; line-height: 1.6; margin-bottom: 24px;">
                    We are thrilled to inform you that the hiring team at <strong>${companyName}</strong> has evaluated your AI Voice Screening Interview for the <strong>${jobTitle}</strong> position, and you have been successfully selected to advance to the <strong>Final Live Interview Round</strong>!
                </p>

                <div style="background: #fff; padding: 24px; border: 1px solid #e0d9cf; border-radius: 12px; margin: 24px 0; box-shadow: 0 4px 12px rgba(0,0,0,0.02);">
                    <p style="margin: 0 0 12px 0; font-size: 16px; font-weight: 700; color: #8b5cf6;">
                        📅 What Happens Next?
                    </p>
                    <p style="margin: 0; color: #6b6a67; font-size: 14px; line-height: 1.6;">
                        The hiring team at <strong>${companyName}</strong> will be reaching out to you directly to schedule your live interview. Please keep an eye on your inbox and ensure your contact details are up to date.
                    </p>
                    <ul style="margin: 16px 0 0 0; padding-left: 20px; color: #4a4947; font-size: 14px; line-height: 1.8;">
                        <li>Expect to hear from the team within the next <strong>2–3 business days</strong>.</li>
                        <li>The interview will be conducted via a video or in-person format — details will be provided by the recruiter.</li>
                        <li>Please ensure you have a stable internet connection and a quiet environment ready.</li>
                    </ul>
                </div>

                <p style="color: #8c8b88; font-size: 13px; line-height: 1.5; margin-top: 24px;">
                    <em>If you have any questions in the meantime, feel free to reply to this email and our team will assist you.</em>
                </p>
                <hr style="border: 0; border-top: 1px solid #e0d9cf; margin: 28px 0;" />
                <p style="margin: 0; color: #6b6a67; font-size: 14px;">Warm regards,<br><strong style="color: #bf4624;">The SlashCareers Enterprise Team</strong></p>
            </div>
        `
    };

    try {
        await sendMailHelper(mailOptions);
        console.log(`Final round selection email sent to ${email}`);
    } catch (error) {
        console.error("Error sending final round selection email:", error);
    }
};

export const sendAiInterviewsLaunchEmail = async (email, name, profileData = {}) => {
    const hasProfile = profileData && profileData.targetRole;

    let profileBlock = '';
    if (hasProfile) {
        const atsBlock = profileData.atsScore ? `
            <tr>
                <td style="padding: 6px 0; color: #6b6a67;"><strong>Resume Match Score:</strong></td>
                <td style="padding: 6px 0; color: #1e1e10;">
                    <span style="background: ${profileData.atsScore >= 75 ? '#dcfce7; color: #166534' : profileData.atsScore >= 50 ? '#fef3c7; color: #b45309' : '#fee2e2; color: #991b1b'}; padding: 2px 8px; border-radius: 9999px; font-weight: 600;">
                        ${profileData.atsScore}/100
                    </span>
                </td>
            </tr>
        ` : '';

        const gapsBlock = profileData.priorityGaps && profileData.priorityGaps.length > 0 ? `
            <tr>
                <td style="padding: 6px 0; color: #6b6a67; vertical-align: top;"><strong>Focus Areas to Practice:</strong></td>
                <td style="padding: 6px 0; color: #1e1e10;">
                    ${profileData.priorityGaps.map(gap => `<code style="background: #eee; padding: 2px 6px; border-radius: 4px; font-size: 12px; margin-right: 4px; display: inline-block; margin-bottom: 4px;">${gap}</code>`).join('')}
                </td>
            </tr>
        ` : '';

        profileBlock = `
            <div style="background: #fdfaf4; padding: 24px; border: 1px solid #e0d9cf; border-radius: 12px; margin: 24px 0;">
                <h3 style="margin-top: 0; color: #bf4624; font-size: 16px; font-weight: 700;">🎯 Personalized Preparation Roadmap</h3>
                <p style="margin: 8px 0; font-size: 14px;">We've analyzed your profile to customize your practice:</p>
                <table style="width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 14px;">
                    <tr>
                        <td style="padding: 6px 0; color: #6b6a67; width: 40%;"><strong>Target Role:</strong></td>
                        <td style="padding: 6px 0; color: #1e1e10;"><strong>${profileData.targetRole}</strong></td>
                    </tr>
                    ${atsBlock}
                    ${gapsBlock}
                </table>
                <p style="margin: 16px 0 0 0; font-size: 14px; color: #4a4947; line-height: 1.5;">
                    Our AI will ask you target questions on these subjects and help you stand out to recruiters!
                </p>
            </div>
        `;
    } else {
        profileBlock = `
            <div style="background: #fdfaf4; padding: 24px; border: 1px solid #e0d9cf; border-radius: 12px; margin: 24px 0; text-align: center;">
                <h3 style="margin-top: 0; color: #bf4624; font-size: 16px; font-weight: 700;">🚀 Unlock Custom Mock Interviews</h3>
                <p style="margin: 8px 0; font-size: 14px; color: #6b6a67; line-height: 1.5;">
                    Simply upload your latest resume on the dashboard. Our AI parser will instantly read your skillset and calibrate realistic mock interviews specifically targeting your dream job!
                </p>
            </div>
        `;
    }

    const mailOptions = {
        from: getFromAddress('SlashCareers AI'),
        to: email,
        ...(ADMIN_EMAIL && { cc: ADMIN_EMAIL }),
        subject: hasProfile
            ? `Practice Mock Interviews for ${profileData.targetRole} with AI!`
            : `Introducing Live AI Mock Interviews on SlashCareers!`,
        html: `
            <div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; color: #1e1e10; line-height: 1.6; max-width: 600px; margin: 0 auto; border: 1px solid #e0d9cf; border-radius: 16px; padding: 32px; background: #fffcf8; box-shadow: 0 8px 30px rgba(0,0,0,0.02);">
                <div style="text-align: center; margin-bottom: 28px;">
                    <span style="font-size: 40px;">🎙️</span>
                    <h2 style="color: #bf4624; margin: 8px 0 0 0; font-size: 24px; font-weight: 800;">Live AI Mock Interviews</h2>
                    <p style="color: #6b6a67; font-size: 14px; margin: 4px 0 0 0;">Practice. Analyze. Excel.</p>
                </div>
                
                <p style="font-size: 15px; color: #1e1e10;">Hi ${name},</p>
                
                <p style="font-size: 15px; color: #4a4947; line-height: 1.6;">
                    We are thrilled to introduce our brand new <strong>Live AI Mock Interview Room</strong> on SlashCareers! 🚀
                </p>
                
                <p style="font-size: 15px; color: #4a4947; line-height: 1.6;">
                    You can now practice realistic, voice-based interviews in real time with our AI Assessor. Get instant audio-proctoring alerts, and receive a comprehensive, structured performance report complete with score, executive summary, key strengths, weaknesses, and a detailed question-by-question breakdown.
                </p>

                ${profileBlock}

                <h3 style="color: #1e1e10; font-size: 16px; margin-top: 24px; font-weight: 700;">Practice Modes Available:</h3>
                <ul style="margin: 12px 0; padding-left: 20px; color: #4a4947; font-size: 14px; line-height: 1.8;">
                    <li><strong>Personal & Behavioral:</strong> Star-method behavioral questions covering your projects, conflicts, and accomplishments.</li>
                    <li><strong>Skill-Focused:</strong> Deep dives into core technologies and tools listed in your profile.</li>
                    <li><strong>Role Alignment:</strong> Scenario and system-design level queries calibrated for your target seniority.</li>
                </ul>

                <div style="text-align: center; margin: 32px 0 24px 0;">
                    <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/dashboard" style="display: inline-block; background: #bf4624; color: #fff; padding: 14px 28px; text-decoration: none; border-radius: 10px; font-weight: 700; font-size: 15px; box-shadow: 0 4px 12px rgba(191,70,36,0.25);">
                         Practice Mock Interview Now
                    </a>
                </div>

                <hr style="border: 0; border-top: 1px solid #e0d9cf; margin: 28px 0;" />
                <p style="margin: 0; color: #6b6a67; font-size: 14px;">Best regards,<br><strong style="color: #bf4624;">The SlashCareers Team</strong></p>
            </div>
        `
    };

    try {
        await sendMailHelper(mailOptions);
        console.log(`AI Interviews Launch email sent to ${email} ${ADMIN_EMAIL ? `(CC'd ${ADMIN_EMAIL})` : ''}`);
    } catch (error) {
        console.error(`Error sending launch email to ${email}:`, error);
        throw error;
    }
};

export const sendCustomDraftEmail = async (email, name, subject, bodyHtml, profileData = {}) => {
    const targetRole = profileData.targetRole || 'Dream Role';
    const atsScore = profileData.atsScore !== undefined ? `${profileData.atsScore}/100` : 'N/A';
    const priorityGaps = (profileData.priorityGaps && profileData.priorityGaps.length > 0)
        ? profileData.priorityGaps.join(', ')
        : 'None';

    const parsedSubject = subject
        .replace(/\{\{name\}\}/g, name)
        .replace(/\{\{targetRole\}\}/g, targetRole)
        .replace(/\{\{atsScore\}\}/g, atsScore)
        .replace(/\{\{priorityGaps\}\}/g, priorityGaps);

    const parsedBody = bodyHtml
        .replace(/\{\{name\}\}/g, name)
        .replace(/\{\{targetRole\}\}/g, targetRole)
        .replace(/\{\{atsScore\}\}/g, atsScore)
        .replace(/\{\{priorityGaps\}\}/g, priorityGaps);

    const mailOptions = {
        from: getFromAddress('SlashCareers AI'),
        to: email,
        ...(ADMIN_EMAIL && { cc: ADMIN_EMAIL }),
        subject: parsedSubject,
        html: `
            <div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; color: #1e1e10; line-height: 1.6; max-width: 600px; margin: 0 auto; border: 1px solid #e0d9cf; border-radius: 16px; padding: 32px; background: #fffcf8; box-shadow: 0 8px 30px rgba(0,0,0,0.02);">
                ${parsedBody}
                <hr style="border: 0; border-top: 1px solid #e0d9cf; margin: 28px 0;" />
                <p style="margin: 0; color: #6b6a67; font-size: 14px;">Best regards,<br><strong style="color: #bf4624;">The SlashCareers Team</strong></p>
            </div>
        `
    };

    try {
        await sendMailHelper(mailOptions);
        console.log(`Custom draft email sent to ${email} ${ADMIN_EMAIL ? `(CC'd ${ADMIN_EMAIL})` : ''}`);
    } catch (error) {
        console.error(`Error sending custom draft email to ${email}:`, error);
        throw error;
    }
};

export const sendFirstResumeFreeEmail = async (email, name) => {
    const mailOptions = {
        from: getFromAddress('SlashCareers AI'),
        to: email,
        subject: '🚀 Big News: Your First Resume Analysis is Now 100% Free!',
        html: `
            <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 32px; border: 1px solid #e2e8f0; border-radius: 16px; background: #ffffff; box-shadow: 0 4px 20px rgba(0,0,0,0.02);">
                <div style="text-align: center; margin-bottom: 24px;">
                    <span style="font-size: 48px;">🚀</span>
                </div>
                <h2 style="color: #ea580c; text-align: center; font-size: 24px; font-weight: 800; margin-bottom: 16px;">Your First Resume Analysis is Now 100% Free!</h2>
                <p style="font-size: 16px; color: #334155; line-height: 1.6; margin-bottom: 20px;">
                    Hi ${name},
                </p>
                <p style="font-size: 15px; color: #475569; line-height: 1.6; margin-bottom: 20px;">
                    Great news! We have unlocked our premium <strong>Detailed Market Analysis Report</strong> for your very first uploaded resume—completely free. 
                </p>
                <p style="font-size: 15px; color: #475569; line-height: 1.6; margin-bottom: 20px;">
                    You will now get instant access to:
                </p>
                <ul style="font-size: 14px; color: #334155; line-height: 1.8; margin-bottom: 24px; padding-left: 20px;">
                    <li><strong>Detailed Executive Summary</strong>: AI-powered synthesis of your role fit.</li>
                    <li><strong>Critical Missing Skills</strong>: Pinpoint exact keyword and technology gaps.</li>
                    <li><strong>Actionable Recommendations</strong>: Step-by-step guidelines to improve your score.</li>
                    <li><strong>Suggested High-Impact Projects</strong>: Tailored projects to build and boost your resume.</li>
                    <li><strong>Recreated Resume Download</strong>: Get your rewritten, optimized resume in DOCX format.</li>
                </ul>
                <div style="text-align: center; margin: 32px 0;">
                    <a href="${process.env.FRONTEND_URL || 'http://localhost:5173'}/dashboard/resumes" style="display: inline-block; background: linear-gradient(135deg, #f97316, #ea580c); color: #fff; padding: 14px 30px; text-decoration: none; border-radius: 10px; font-weight: 700; font-size: 16px; box-shadow: 0 4px 15px rgba(234,88,12,0.3);">
                        Analyze Your Resume Now
                    </a>
                </div>
                <p style="font-size: 14px; color: #475569; line-height: 1.6; margin-bottom: 20px;">
                    If you've already uploaded a resume, simply go to your dashboard and click <strong>View Your Report</strong> to see the fully unlocked details!
                </p>
                <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 32px 0;" />
                <p style="margin: 0; color: #64748b; font-size: 14px; text-align: center;">Best regards,<br><strong>The SlashCareers Team</strong></p>
            </div>
        `
    };

    try {
        await sendMailHelper(mailOptions);
        console.log(`First resume free email sent to ${email}`);
    } catch (error) {
        console.error(`Error sending first resume free email to ${email}:`, error);
        throw error;
    }
};

