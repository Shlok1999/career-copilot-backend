import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
import { trackUsage } from '../utils/trackUsage.js';

dotenv.config();

let ai;
if (process.env.GEMINI_API_KEY) {
    ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
} else {
    console.warn("⚠️ GEMINI_API_KEY is missing. AI functionality will fail.");
}

export const analyzeResume = async (resumeText, targetRole, isPro = false, userId = null) => {
    if (!ai) {
        throw new Error("Gemini AI is not initialized. Check your GEMINI_API_KEY.");
    }

    const prompt = `
    You are an expert AI Career Coach and ATS Analyzer.
    Analyze the following resume against the target role: "${targetRole}".
    Return a valid JSON object with the following exact structure:
    {
        "atsScore": (number out of 100),
        "priorityGaps": [(list of 2-5 critical missing skills or keywords)],
        "strongAreas": [(list of 2-5 strong skills or experiences found)],
        "summary": "A short 2-3 sentence summary of the candidate's fit.",
        "skillComparison": [
            { "skill": "Skill Name", "present": true }
        ]
    }
    
    For the "skillComparison" array, list 8-12 critical technical and soft skills specifically required for the target role ("${targetRole}"), and explicitly mark "present" as true if the candidate has it, or false if they are missing it.

    Resume Text:
    ${resumeText}
    `;

    try {
        const selectedModel = isPro ? 'gemini-2.5-pro' : 'gemini-2.5-flash';
        const response = await ai.models.generateContent({
            model: selectedModel,
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                temperature: 0.0,
            }
        });

        // Track token usage — fire and forget
        trackUsage(response, 'resume_analysis', userId, {}, selectedModel);

        // The response text should be JSON due to responseMimeType
        return JSON.parse(response.text);
    } catch (error) {
        console.error("Error analyzing resume with Gemini:", error);
        throw new Error('Failed to analyze resume');
    }
};

export const analyzeResumeForScreening = async (resumeText, targetRole) => {
    if (!ai) {
        throw new Error("Gemini AI is not initialized. Check your GEMINI_API_KEY.");
    }

    const prompt = `
    You are a senior technical recruiter and AI resume evaluator.
    Analyze the following candidate resume for the role: "${targetRole}".

    SCORING RUBRIC — You MUST follow this rubric strictly for every score.
    Each score is 0-100. Apply these bands consistently:

    ### atsScore (Overall Resume-to-Role Match)
    - 85-100: Exceptional match. 80%+ of required skills present, relevant experience in the exact domain, strong projects.
    - 70-84: Strong match. 60-80% of skills present, relevant industry experience, decent projects.
    - 50-69: Moderate match. 40-60% of skills present, some transferable experience, basic projects.
    - 30-49: Weak match. 20-40% of skills, limited relevant experience.
    - 0-29: Poor match. Under 20% skill overlap, no relevant experience.

    ### skillScore (Technical Skill Alignment)
    - 85-100: Candidate lists 80%+ of the core skills required for "${targetRole}".
    - 70-84: Candidate lists 60-80% of core skills.
    - 50-69: Candidate lists 40-60% of core skills.
    - 30-49: Candidate lists 20-40% of core skills.
    - 0-29: Candidate lists under 20% of core skills.

    ### experienceScore (Work Experience Relevance & Depth)
    - 85-100: 3+ years directly relevant experience in a similar role/domain with clear impact.
    - 70-84: 2+ years relevant experience with some demonstrated impact.
    - 50-69: 1-2 years of partially relevant experience or strong internships.
    - 30-49: Only tangentially relevant experience or very junior.
    - 0-29: No relevant work experience at all.

    ### projectScore (Project Quality & Relevance)
    - 85-100: Multiple projects directly using the target role's tech stack, with measurable outcomes.
    - 70-84: 2+ relevant projects with good descriptions.
    - 50-69: 1-2 somewhat relevant projects.
    - 30-49: Projects exist but are not relevant to the role.
    - 0-29: No projects listed or only trivial/tutorial projects.

    ### confidenceScore (Resume Writing Quality)
    - 85-100: Clear metrics, impact statements, action verbs, well-structured.
    - 70-84: Mostly well-written with some quantified achievements.
    - 50-69: Adequate writing but lacks metrics or specificity.
    - 30-49: Vague descriptions, no metrics.
    - 0-29: Poorly written, unclear, or very sparse.

    IMPORTANT: The atsScore must be the weighted average of the sub-scores:
    atsScore = round(0.35 * skillScore + 0.30 * experienceScore + 0.20 * projectScore + 0.15 * confidenceScore)

    Return a valid JSON object with EXACTLY this structure (all scores are integers from 0 to 100):
    {
        "atsScore": <computed weighted average as described above>,
        "skillScore": <0-100 per rubric>,
        "experienceScore": <0-100 per rubric>,
        "projectScore": <0-100 per rubric>,
        "confidenceScore": <0-100 per rubric>,
        "summary": "<2-3 sentence recruiter-style assessment of the candidate's fit for this role>",
        "strongAreas": ["<strength 1>", "<strength 2>", "<strength 3>"],
        "priorityGaps": ["<gap 1>", "<gap 2>", "<gap 3>"],
        "skillComparison": [
            { "skill": "<skill name>", "present": true },
            { "skill": "<skill name>", "present": false }
        ]
    }

    For skillComparison, list 8-12 critical skills required for "${targetRole}" and mark each as present or missing based on explicit mention in the resume.

    Resume Text:
    ${resumeText}
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                temperature: 0.0,
            }
        });

        trackUsage(response, 'screening_analysis', null, {}, 'gemini-2.5-flash');

        const result = JSON.parse(response.text);

        // Enforce the weighted average formula server-side as a safety net
        // in case the model doesn't compute it correctly
        if (
            typeof result.skillScore === 'number' &&
            typeof result.experienceScore === 'number' &&
            typeof result.projectScore === 'number' &&
            typeof result.confidenceScore === 'number'
        ) {
            result.atsScore = Math.round(
                0.35 * result.skillScore +
                0.30 * result.experienceScore +
                0.20 * result.projectScore +
                0.15 * result.confidenceScore
            );
        }

        return result;
    } catch (error) {
        console.error("Error in analyzeResumeForScreening:", error);
        throw new Error('Failed to analyze resume for screening');
    }
};

/**
 * Analyzes the candidate's behavior based on their speech and proctoring violations.
 */
export const analyzeBehavior = async (transcript, violationLog) => {
    const prompt = `
    You are an expert AI behavioral analyst for technical interviews.
    Your task is to analyze the candidate's behavior and generate a concise, professional 2-3 sentence behavioral report for the recruiter.

    Input Data:
    1. Interview Transcript: Use this to gauge the candidate's speech patterns (e.g., confidence, hesitation, rambling).
    ${transcript ? transcript : "No transcript available."}

    2. Proctoring Violation Log (JSON): These are flagged events during the interview.
    ${JSON.stringify(violationLog || [])}

    Instructions:
    - Synthesize the proctoring events and the transcript into a cohesive summary.
    - If there are tab switches ('tab_switch'), mention potential distraction or external lookups.
    - If there are phones ('phone_detected') or multiple people ('multiple_persons'), mention potential integrity flags.
    - If 'nervousness_detected' is present, mention signs of stress.
    - Keep the tone objective and professional.
    - Return ONLY the 2-3 sentence string. Do NOT use markdown or prefixes.
    `;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                temperature: 0.2, // slightly higher temperature for natural language generation
            }
        });

        // We use 'other' since behavioral analysis is a secondary feature
        trackUsage(response, 'other', null, {}, 'gemini-2.5-flash');

        return response.text.trim();
    } catch (error) {
        console.error("Error in analyzeBehavior:", error);
        return "Behavioral analysis could not be completed at this time.";
    }
};
