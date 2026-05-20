import { GoogleGenAI } from '@google/genai';
import Question from '../models/Question.js';
import { trackUsage } from '../utils/trackUsage.js';
import dotenv from 'dotenv';

dotenv.config();

const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export const generateQuestionsForSkills = async (skills, targetRole, difficulty = 'mid', count = 15) => {
    try {
        const prompt = `
            You are a senior technical interviewer. Generate ${count} high-quality multiple-choice questions (MCQs) for a candidate applying for the role of "${targetRole}".
            The questions should focus on the following skills: ${skills.join(', ')}.
            
            Difficulty Level: ${difficulty}
            
            Requirements:
            - Clear question text.
            - Exactly 4 options.
            - Only one correct answer (index 0-3).
            - Brief explanation.
            - Return ONLY a raw JSON array.
            
            JSON Structure:
            [
              {
                "skill": "Skill Name",
                "question": "text",
                "options": ["A", "B", "C", "D"],
                "correctAnswer": 0,
                "explanation": "text"
              }
            ]
        `;

        const response = await genAI.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
            }
        });

        // Track token usage — fire and forget
        trackUsage(response, 'mcq_generation', null, { skills, targetRole }, 'gemini-2.5-flash');

        let text = response.text.trim();
        // Remove markdown formatting if present
        text = text.replace(/^```json\s*/, '').replace(/\s*```$/, '');

        const questionsData = JSON.parse(text);

        // Save generated questions to DB for future caching
        const savedQuestions = await Promise.all(questionsData.map(async (q) => {
            try {
                const newQ = new Question({
                    ...q,
                    role: targetRole,
                    difficulty: difficulty
                });
                return await newQ.save();
            } catch (err) {
                return null;
            }
        }));

        return savedQuestions.filter(q => q !== null);
    } catch (error) {
        console.error('Error generating MCQs:', error);
        return [];
    }
};

export const getQuestionsForTest = async (skills, targetRole, difficulty = 'mid') => {
    // 1. Try to find cached questions first
    let finalQuestions = await Question.find({
        skill: { $in: skills },
        difficulty: difficulty
    }).limit(30);

    // 2. If not enough cached, generate fresh ones in smaller batches (15 each)
    while (finalQuestions.length < 30) {
        const needed = 30 - finalQuestions.length;
        const batchSize = Math.min(needed, 15);
        const fresh = await generateQuestionsForSkills(skills, targetRole, difficulty, batchSize);
        if (fresh.length === 0) break; // Prevent infinite loop on failure
        finalQuestions = [...finalQuestions, ...fresh];
    }

    return finalQuestions.sort(() => 0.5 - Math.random()).slice(0, 30);
};
