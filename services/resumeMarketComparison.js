import MarketRoleAnalysis from '../models/MarketRoleAnalysis.js';
import TargetRole from '../models/TargetRole.js';
import { GoogleGenAI } from '@google/genai';
import { trackUsage } from '../utils/trackUsage.js';
import dotenv from 'dotenv';

dotenv.config();

let ai;
if (process.env.GEMINI_API_KEY) {
    ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
}

const genericSoftSkills = ['problem solving', 'teamwork', 'communication', 'leadership', 'collaboration', 'adaptability'];

const calculateSkillConfidence = (rawText, skillName) => {
    let confidence = 20;
    const evidence = [];
    const textLower = (rawText || '').toLowerCase();
    const skillLower = skillName.toLowerCase();

    const escapedSkill = skillLower.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`\\b${escapedSkill}\\b`, 'gi');
    const matches = textLower.match(regex) || [];
    const count = matches.length;

    if (count > 0) {
        evidence.push('Mentioned in resume');
        confidence += 20;
    }
    if (count >= 2) {
        evidence.push(`Used frequently (${count} mentions)`);
        confidence += 20;
    }

    const expIdx = textLower.indexOf('experience');
    const projIdx = textLower.indexOf('project');

    let inExp = false;
    let inProj = false;

    if (count > 0) {
        const firstIdx = textLower.indexOf(skillLower);
        if (expIdx !== -1 && firstIdx > expIdx) inExp = true;
        if (projIdx !== -1 && firstIdx > projIdx) inProj = true;
    }

    if (inExp) {
        evidence.push('Present in work experience section');
        confidence += 30;
    } else if (inProj) {
        evidence.push('Used in projects');
        confidence += 20;
    }

    confidence = Math.min(confidence, 100);

    if (genericSoftSkills.includes(skillLower) && count < 2) {
        confidence = Math.max(10, confidence - 30);
    }

    return { confidence, evidence: evidence.length > 0 ? evidence : ['Implied from extraction'] };
};

const detectSeniorityGaps = (rawText) => {
    const textLower = (rawText || '').toLowerCase();
    const seniorKeywords = [
        'system design', 'architecture', 'scalability', 'ci/cd',
        'distributed systems', 'monitoring', 'mentored', 'leadership',
        'production engineering', 'cloud infrastructure', 'aws', 'gcp', 'azure',
        'kubernetes', 'docker', 'microservices'
    ];

    let matchCount = 0;
    for (const keyword of seniorKeywords) {
        if (textLower.includes(keyword)) {
            matchCount++;
        }
    }

    const detectedGaps = [];
    if (matchCount < 3) {
        detectedGaps.push("Lacks strong evidence of production-grade cloud architecture or infrastructure ownership.");
    }
    if (!textLower.includes('ci/cd') && !textLower.includes('pipeline') && !textLower.includes('github actions')) {
        detectedGaps.push("Missing evidence of CI/CD and automated deployment workflows.");
    }
    if (!textLower.includes('system design') && !textLower.includes('architecture') && !textLower.includes('scalable') && !textLower.includes('scale')) {
        detectedGaps.push("Missing strong system design and scalability signals typically expected in Senior roles.");
    }

    return detectedGaps;
};

export const compareResumeWithMarket = async (resume, targetRoleName) => {
    let targetRole = null;
    let marketAnalysis = null;

    try {
        targetRole = await TargetRole.findOne({ name: targetRoleName });
        if (targetRole) {
            marketAnalysis = await MarketRoleAnalysis.findOne({ role: targetRole._id });
        }
    } catch (e) {
        console.error("DB Error finding market data:", e);
    }

    const rawText = resume.rawText || '';
    const parsedResumeSkills = resume.skillComparison ? resume.skillComparison.filter(s => s.present).map(s => s.skill) : [];

    let marketSkills = [];
    let jobsAnalyzed = 0;

    if (marketAnalysis && marketAnalysis.jobs_analyzed > 0) {
        marketSkills = marketAnalysis.top_skills || [];
        jobsAnalyzed = marketAnalysis.jobs_analyzed;
    }

    const candidateSkillsLower = parsedResumeSkills.map(s => s.toLowerCase());

    const strongSkills = [];
    const missingHigh = [];
    const missingMedium = [];
    const missingLow = [];

    let scoreAccumulator = 0;
    let maxPossibleScore = 0;
    let marketMatchScore = resume.atsScore || 0; // fallback to generic ATS score

    const seniorityGaps = detectSeniorityGaps(rawText);

    if (jobsAnalyzed > 0) {
        marketSkills.forEach(marketSkill => {
            maxPossibleScore += marketSkill.frequency;
            const skillNameLower = marketSkill.name.toLowerCase();

            if (candidateSkillsLower.includes(skillNameLower)) {
                scoreAccumulator += marketSkill.frequency;

                const { confidence, evidence } = calculateSkillConfidence(rawText, marketSkill.name);
                strongSkills.push({
                    skill: marketSkill.name,
                    confidence,
                    evidence
                });
            } else {
                if (genericSoftSkills.includes(skillNameLower)) return;

                if (marketSkill.frequency >= 70) {
                    missingHigh.push({ skill: marketSkill.name, frequency: marketSkill.frequency, impact: 'High' });
                } else if (marketSkill.frequency >= 40) {
                    missingMedium.push({ skill: marketSkill.name, frequency: marketSkill.frequency, impact: 'Medium' });
                } else {
                    missingLow.push({ skill: marketSkill.name, frequency: marketSkill.frequency, impact: 'Low' });
                }
            }
        });

        marketMatchScore = maxPossibleScore > 0
            ? Math.round((scoreAccumulator / maxPossibleScore) * 100)
            : Math.max(0, (resume.atsScore || 0));

        strongSkills.sort((a, b) => b.confidence - a.confidence);
    } else {
        // Fallback: No market data, evaluate extracted skills with confidence
        parsedResumeSkills.forEach(skillName => {
            if (genericSoftSkills.includes(skillName.toLowerCase())) return;
            const { confidence, evidence } = calculateSkillConfidence(rawText, skillName);
            strongSkills.push({
                skill: skillName,
                confidence,
                evidence
            });
        });
        strongSkills.sort((a, b) => b.confidence - a.confidence);
    }

    let aiRecommendations = {};
    if (ai) {
        if (jobsAnalyzed > 0) {
            aiRecommendations = await generateAIRecommendations(
                targetRoleName,
                jobsAnalyzed,
                marketMatchScore,
                strongSkills.slice(0, 8),
                missingHigh,
                missingMedium.slice(0, 5),
                seniorityGaps
            );
        } else {
            aiRecommendations = await generateAIFallbackRecommendations(
                targetRoleName,
                marketMatchScore,
                strongSkills.slice(0, 8),
                seniorityGaps,
                rawText
            );
        }
    }

    return {
        market_match_score: marketMatchScore,
        strong_skills: strongSkills.map(s => s.skill),
        ...aiRecommendations
    };
};

const generateAIRecommendations = async (targetRoleName, jobsAnalyzed, marketMatchScore, strongSkills, missingHigh, missingMedium, seniorityGaps) => {
    const prompt = `
You are an expert Professional Engineering Career Advisor and Technical Recruiter.
Analyze the following highly deterministic, data-backed assessment of a candidate applying for: ${targetRoleName}.

Candidate Market Match Score: ${marketMatchScore}/100
Market Data: Compared against ${jobsAnalyzed} actual job postings for this role.

Candidate's Strongest Technical Areas (with confidence scores out of 100 and evidence):
${JSON.stringify(strongSkills, null, 2)}

High-Impact Missing Skills (Market Frequency > 70%):
${JSON.stringify(missingHigh, null, 2)}

Medium-Impact Missing Skills (Market Frequency 40-70%):
${JSON.stringify(missingMedium, null, 2)}

Detected Seniority Gaps (Missing evidence in raw text):
${JSON.stringify(seniorityGaps, null, 2)}

YOUR TASK:
Act as a senior engineer + recruiter. Provide a highly personalized, market-aware, recruiter-grade analysis.
IMPORTANT RULES:
- Do NOT generate generic advice (e.g., "Learn Docker"). Give specific, project-oriented, high-leverage recommendations (e.g., "Build a SaaS using Docker and Postgres").
- Do NOT use motivational language or fake positivity.
- Do NOT exaggerate.
- Base all recommendations ONLY on the provided market data and resume signals.
- The score and gaps are already calculated deterministically. Your job is to EXPLAIN them and provide actionable, hiring-intelligence-style feedback.

- Do NOT exaggerate or invent new experience.
- Provide direct, actionable advice on how to enhance specific sections (e.g., "Experience").
- Recreate the resume: Rewrite their existing experience bullet points with better, more professional phrasing. Naturally inject missing skills where appropriate based on their existing context, but DO NOT invent new jobs.

Generate the response strictly as a JSON object with the following exact keys matching the required output structure. Return ONLY valid JSON, without any markdown formatting block around it.

{
  "atsScore": ${marketMatchScore},
  "executiveSummary": "A punchy, recruiter-style 2-sentence summary of their fit and major gaps.",
  "marketComparisonOverview": "Compared against ${jobsAnalyzed} ${targetRoleName} job postings. [Brief explanation of what the market demands vs what candidate has]",
  "strongestAreas": ["Explain their top 2-3 strengths based strictly on the strong skills and evidence provided"],
  "weakEvidenceAreas": ["List 1-2 skills they claim but lack deep evidence for (low confidence score), and why. Leave empty if none."],
  "seniorityGaps": ["Summarize the provided seniority gaps in a recruiter tone"],
  "missingHighImpactSkills": ["Explain the impact of the high-frequency missing skills"],
  "rolePositioning": "E.g., 'Your profile is currently strongest for Junior Backend Developer rather than Senior Fullstack, due to...' based on their gaps.",
  "prioritizedRecommendations": ["Specific, high-leverage, non-generic recommendations. Reference actual data."],
  "suggestedProjects": ["1-2 highly specific project ideas that would fill the high-impact missing skills and seniority gaps"],
  "learningRoadmap": ["A 3-step prioritized technical roadmap"],
  "finalHiringReadinessSummary": "A brutally honest, objective summary of their market readiness and what they must do next.",
  "resumeEnhancements": [
    { "section": "Experience", "suggestion": "Specific actionable suggestion on what to write or rewrite in their experience section" },
    { "section": "Skills", "suggestion": "Specific suggestion on where to add missing skills" }
  ],
  "recreatedResume": {
    "summary": "A professionally rewritten 2-3 sentence professional summary incorporating target keywords.",
    "experience": [
      {
        "role": "Their role title",
        "company": "Company name",
        "duration": "Duration",
        "bullets": ["Professionally rewritten bullet point 1 (better phrasing, injected skills)", "Rewritten bullet point 2"]
      }
    ],
    "skills": ["Combined list of their strong skills and the injected missing skills"]
  }
}`;

    return await callGeminiJSON(prompt);
};

const generateAIFallbackRecommendations = async (targetRoleName, marketMatchScore, strongSkills, seniorityGaps, rawText) => {
    const prompt = `
You are an expert Professional Engineering Career Advisor and Technical Recruiter.
You are evaluating a candidate for the role of: ${targetRoleName}.

Candidate ATS Match Score: ${marketMatchScore}/100

Candidate's Extracted Strong Areas (with deterministic confidence scores out of 100 and evidence based on their resume):
${JSON.stringify(strongSkills, null, 2)}

Detected Seniority Gaps (Missing architectural/production evidence):
${JSON.stringify(seniorityGaps, null, 2)}

YOUR TASK:
Act as a senior engineer + recruiter. Provide a highly personalized, recruiter-grade analysis.
Since we do not have specific scraped market frequency data for this exact role right now, use your deep industry knowledge of what the tech market demands for "${targetRoleName}" to identify critical missing skills that the candidate lacks.

IMPORTANT RULES:
- Do NOT generate generic advice. Give specific, project-oriented, high-leverage recommendations.
- Do NOT use motivational language or fake positivity.
- Base your analysis on strict industry standards for the role vs what is present in their skills.
- Do NOT exaggerate or invent new experience.
- Provide direct, actionable advice on how to enhance specific sections (e.g., "Experience").
- Recreate the resume: Rewrite their existing experience bullet points with better, more professional phrasing. Naturally inject missing skills where appropriate based on their existing context, but DO NOT invent new jobs.

Generate the response strictly as a JSON object with the following exact keys matching the required output structure. Return ONLY valid JSON, without any markdown formatting block around it.

{
  "atsScore": ${marketMatchScore},
  "executiveSummary": "A punchy, recruiter-style 2-sentence summary of their fit and major gaps.",
  "marketComparisonOverview": "Based on general industry standards for ${targetRoleName}. [Brief explanation of what the market demands vs what candidate has]",
  "strongestAreas": ["Explain their top 2-3 strengths based strictly on the strong skills and evidence provided"],
  "weakEvidenceAreas": ["List 1-2 skills they claim but lack deep evidence for (low confidence score), and why. Leave empty if none."],
  "seniorityGaps": ["Summarize the provided seniority gaps in a recruiter tone"],
  "missingHighImpactSkills": ["Based on your knowledge of ${targetRoleName}, list and explain the impact of critical industry-standard skills they are missing"],
  "rolePositioning": "E.g., 'Your profile is currently strongest for Junior rather than Senior, due to...'",
  "prioritizedRecommendations": ["Specific, high-leverage, non-generic recommendations."],
  "suggestedProjects": ["1-2 highly specific project ideas that would fill the missing skills and seniority gaps"],
  "learningRoadmap": ["A 3-step prioritized technical roadmap"],
  "finalHiringReadinessSummary": "A brutally honest, objective summary of their market readiness and what they must do next.",
  "resumeEnhancements": [
    { "section": "Experience", "suggestion": "Specific actionable suggestion on what to write or rewrite in their experience section" },
    { "section": "Skills", "suggestion": "Specific suggestion on where to add missing skills" }
  ],
  "recreatedResume": {
    "summary": "A professionally rewritten 2-3 sentence professional summary incorporating target keywords.",
    "experience": [
      {
        "role": "Their role title",
        "company": "Company name",
        "duration": "Duration",
        "bullets": ["Professionally rewritten bullet point 1 (better phrasing, injected skills)", "Rewritten bullet point 2"]
      }
    ],
    "skills": ["Combined list of their strong skills and the injected missing skills"]
  }
}`;

    return await callGeminiJSON(prompt);
};

const callGeminiJSON = async (prompt, userId = null) => {
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
            }
        });

        // Track token usage — fire and forget
        trackUsage(response, 'resume_analysis', userId, {}, 'gemini-2.5-flash');

        let text = response.text.trim();
        return JSON.parse(text);
    } catch (error) {
        console.error("AI Recommendation Generation Error:", error);
        return {
            executiveSummary: "Error generating AI recommendations.",
            finalHiringReadinessSummary: "Could not generate summary."
        };
    }
};
