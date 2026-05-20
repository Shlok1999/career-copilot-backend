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
