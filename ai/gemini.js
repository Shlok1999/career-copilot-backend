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

// Richer analysis specifically for company screening pipelines.
// Returns additional sub-scores for the recruiter dashboard.
export const analyzeResumeForScreening = async (resumeText, targetRole) => {
    if (!ai) {
        throw new Error("Gemini AI is not initialized. Check your GEMINI_API_KEY.");
    }

    const prompt = `
    You are a senior technical recruiter and AI resume evaluator.
    Analyze the following candidate resume for the role: "${targetRole}".

    Return a valid JSON object with EXACTLY this structure (all scores are numbers from 0 to 100):
    {
        "atsScore": <overall ATS match score 0-100>,
        "skillScore": <how well the candidate's listed skills match role requirements, 0-100>,
        "experienceScore": <quality and relevance of work experience, 0-100>,
        "projectScore": <quality and relevance of projects listed, 0-100>,
        "confidenceScore": <how confidently the resume is written (clarity, metrics, impact statements), 0-100>,
        "summary": "<2-3 sentence recruiter-style assessment of the candidate's fit for this role>",
        "strongAreas": ["<strength 1>", "<strength 2>", "<strength 3>"],
        "priorityGaps": ["<gap 1>", "<gap 2>", "<gap 3>"],
        "skillComparison": [
            { "skill": "<skill name>", "present": true },
            { "skill": "<skill name>", "present": false }
        ]
    }

    For skillComparison, list 8-12 critical skills required for "${targetRole}" and mark each as present or missing.
    Be strict but fair in scoring. Use the full 0-100 range.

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

        return JSON.parse(response.text);
    } catch (error) {
        console.error("Error in analyzeResumeForScreening:", error);
        throw new Error('Failed to analyze resume for screening');
    }
};
