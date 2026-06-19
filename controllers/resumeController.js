import Resume from '../models/Resume.js';
import { extractTextFromPDF } from '../services/pdfService.js';
import { analyzeResume } from '../ai/gemini.js';
import { compareResumeWithMarket } from '../services/resumeMarketComparison.js';
import { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } from 'docx';
import { sendAnalysisReadyEmail } from '../services/emailService.js';

export const downloadRecreatedResume = async (req, res) => {
    try {
        const { id } = req.params;
        const resume = await Resume.findOne({ _id: id, user: req.user._id });

        if (!resume) {
            return res.status(404).json({ message: 'Resume not found' });
        }

        if (!req.user.isPro) {
            const existingCount = await Resume.countDocuments({
                user: req.user._id,
                createdAt: { $lt: resume.createdAt }
            });
            if (existingCount > 0) {
                return res.status(403).json({ message: 'Recreated resume download is only available for Pro members.' });
            }
        }

        const data = resume.marketAnalysis?.recreatedResume;
        if (!data) {
            return res.status(404).json({ message: 'Recreated resume data not found. Please analyze again.' });
        }

        const doc = new Document({
            styles: {
                default: {
                    document: {
                        run: {
                            font: "Calibri",
                            size: 22, // 11pt
                            color: "2E3440",
                        },
                    },
                },
            },
            sections: [{
                properties: {
                    page: {
                        margin: {
                            top: 720,
                            right: 720,
                            bottom: 720,
                            left: 720,
                        },
                    },
                },
                children: [
                    // Header
                    new Paragraph({
                        children: [
                            new TextRun({
                                text: req.user.name || 'Your Name',
                                bold: true,
                                size: 48,
                                color: "ea580c",
                            }),
                        ],
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 120 },
                    }),
                    new Paragraph({
                        children: [
                            new TextRun({ text: req.user.email || 'Your Email', size: 20 }),
                            new TextRun({ text: " | ", size: 20 }),
                            new TextRun({ text: resume.targetRole, size: 20, italics: true }),
                        ],
                        alignment: AlignmentType.CENTER,
                        spacing: { after: 400 },
                    }),

                    // Summary
                    new Paragraph({
                        children: [
                            new TextRun({ text: 'PROFESSIONAL SUMMARY', bold: true, size: 24, color: "ea580c" }),
                        ],
                        border: { bottom: { color: "E5E7EB", space: 1, style: "single", size: 6 } },
                        spacing: { after: 120 },
                    }),
                    new Paragraph({
                        text: data.summary,
                        spacing: { after: 300 },
                        alignment: AlignmentType.JUSTIFY,
                    }),

                    // Experience
                    new Paragraph({
                        children: [
                            new TextRun({ text: 'PROFESSIONAL EXPERIENCE', bold: true, size: 24, color: "ea580c" }),
                        ],
                        border: { bottom: { color: "E5E7EB", space: 1, style: "single", size: 6 } },
                        spacing: { before: 200, after: 120 },
                    }),
                    ...data.experience.flatMap(exp => [
                        new Paragraph({
                            children: [
                                new TextRun({ text: exp.role, bold: true, size: 22 }),
                                new TextRun({ text: ` at ${exp.company}`, bold: true, size: 22 }),
                                new TextRun({ text: `\t${exp.duration}`, bold: true, size: 20 }),
                            ],
                            tabStops: [{ type: "right", position: 9350 }], // Align duration to right
                            spacing: { before: 150, after: 80 },
                        }),
                        ...exp.bullets.map(bullet =>
                            new Paragraph({
                                text: bullet,
                                bullet: { level: 0 },
                                spacing: { after: 60 },
                                alignment: AlignmentType.JUSTIFY,
                            })
                        )
                    ]),

                    // Projects (If available)
                    ...(data.projects && data.projects.length > 0 ? [
                        new Paragraph({
                            children: [
                                new TextRun({ text: 'PROJECTS', bold: true, size: 24, color: "ea580c" }),
                            ],
                            border: { bottom: { color: "E5E7EB", space: 1, style: "single", size: 6 } },
                            spacing: { before: 200, after: 120 },
                        }),
                        ...data.projects.flatMap(proj => [
                            new Paragraph({
                                children: [
                                    new TextRun({ text: proj.title, bold: true, size: 22 }),
                                    proj.link ? new TextRun({ text: ` | ${proj.link}`, italics: true, size: 18, color: "3b82f6" }) : new TextRun({ text: "" }),
                                ],
                                spacing: { before: 150, after: 40 },
                            }),
                            new Paragraph({
                                text: proj.description,
                                spacing: { after: 40 },
                                alignment: AlignmentType.JUSTIFY,
                            }),
                            new Paragraph({
                                children: [
                                    new TextRun({ text: "Technologies: ", bold: true, size: 18 }),
                                    new TextRun({ text: proj.technologies.join(", "), size: 18 }),
                                ],
                                spacing: { after: 120 },
                            })
                        ])
                    ] : []),

                    // Skills
                    new Paragraph({
                        children: [
                            new TextRun({ text: 'TECHNICAL SKILLS', bold: true, size: 24, color: "ea580c" }),
                        ],
                        border: { bottom: { color: "E5E7EB", space: 1, style: "single", size: 6 } },
                        spacing: { before: 200, after: 120 },
                    }),
                    new Paragraph({
                        text: data.skills.join(' • '),
                        spacing: { after: 200 },
                    }),
                ],
            }],
        });

        const buffer = await Packer.toBuffer(doc);
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
        res.setHeader('Content-Disposition', `attachment; filename="Recreated_Resume_${resume.targetRole.replace(/\s+/g, '_')}.docx"`);
        res.send(buffer);

    } catch (error) {
        console.error("DOCX Generation Error:", error);
        res.status(500).json({ message: 'Failed to generate document' });
    }
};

export const uploadAndAnalyze = async (req, res) => {
    try {
        const { targetRole } = req.body;

        if (!req.file) {
            return res.status(400).json({ message: 'No resume file uploaded' });
        }
        if (!targetRole) {
            return res.status(400).json({ message: 'Target role is required' });
        }

        // Tier Limit Check
        const existingCount = await Resume.countDocuments({ user: req.user._id });
        if (!req.user.isPro && existingCount >= 3) {
            return res.status(403).json({ message: 'Free tier limit reached. You can only create 3 active career tracks on the free plan.', code: 'LIMIT_FREE' });
        }

        // 1. Extract text from PDF buffer
        const rawText = await extractTextFromPDF(req.file.buffer);

        // 2. Basic Checks
        const textLower = rawText.toLowerCase();
        const basicChecks = {
            hasGithub: /github\.com/i.test(textLower),
            hasPortfolio: /portfolio|personal website/i.test(textLower) || /linkedin\.com/i.test(textLower),
            hasProjects: /projects/i.test(textLower),
            hasExperience: /experience|employment|work history/i.test(textLower)
        };

        // 3. Call Gemini for basic extraction
        const isFirst = existingCount === 0;
        const isDetailedAnalysisFree = req.user.isPro || isFirst;
        const analysis = await analyzeResume(rawText, targetRole, isDetailedAnalysisFree, req.user._id);

        // 4. Save to MongoDB initially
        let resume = await Resume.create({
            user: req.user._id,
            targetRole,
            rawText,
            atsScore: analysis.atsScore,
            priorityGaps: analysis.priorityGaps,
            strongAreas: analysis.strongAreas,
            skillComparison: analysis.skillComparison,
            analysis,
            basicChecks
        });

        // 5. Run detailed Market Analysis instantly
        try {
            const marketAnalysisResult = await compareResumeWithMarket(resume, targetRole);
            resume.marketAnalysis = marketAnalysisResult;
            await resume.save();
            
            // Only send analysis email for regular user uploads, NOT company screening pipelines
            if (!req.body.isCompanyScreening) {
                await sendAnalysisReadyEmail(req.user.email, req.user.name, targetRole, resume.atsScore);
            }
        } catch (marketError) {
            console.error("Market Fit Analysis Error during upload:", marketError);
        }

        const resumeObj = resume.toObject();
        resumeObj.isDetailedAnalysisFree = isDetailedAnalysisFree;

        res.status(201).json(resumeObj);
    } catch (error) {
        console.error("Resume Upload Error:", error);
        res.status(500).json({ message: error.message });
    }
};

export const getUserResumes = async (req, res) => {
    try {
        const resumes = await Resume.find({ user: req.user._id }).sort({ createdAt: -1 });
        const processedResumes = resumes.map((resume, index) => {
            const isOldest = index === resumes.length - 1;
            const resumeObj = resume.toObject();
            resumeObj.isDetailedAnalysisFree = req.user.isPro || isOldest;
            return resumeObj;
        });
        res.json(processedResumes);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const analyzeMarketFit = async (req, res) => {
    try {
        const { resumeId, targetRole } = req.body;

        if (!resumeId || !targetRole) {
            return res.status(400).json({ message: 'resumeId and targetRole are required' });
        }

        // Verify the resume belongs to the user
        const resume = await Resume.findOne({ _id: resumeId, user: req.user._id });
        if (!resume) {
            return res.status(404).json({ message: 'Resume not found' });
        }

        const marketAnalysisResult = await compareResumeWithMarket(resume, targetRole);

        resume.marketAnalysis = marketAnalysisResult;
        await resume.save();

        res.json(marketAnalysisResult);
    } catch (error) {
        console.error("Market Fit Analysis Error:", error);
        res.status(500).json({ message: error.message });
    }
};
