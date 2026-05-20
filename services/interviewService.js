import { GoogleGenAI } from '@google/genai';
import InterviewSession from '../models/InterviewSession.js';
import Resume from '../models/Resume.js';
import { trackUsage } from '../utils/trackUsage.js';
import dotenv from 'dotenv';

dotenv.config();

let ai;
if (process.env.GEMINI_API_KEY) {
    ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
}

/**
 * Initialize a new 5-minute resume-aware interview session.
 */
export const startSession = async (userId, interviewType = 'personal') => {
    if (!ai) throw new Error('Gemini API is not configured.');

    // 1. Fetch latest resume
    const resume = await Resume.findOne({ user: userId }).sort({ createdAt: -1 });
    if (!resume) {
        throw new Error('Please upload a resume first to start the interview.');
    }

    // 2. Draft the opening question targeting resume details
    const targetRole = resume.targetRole || 'Software Engineer';
    const resumeSummary = resume.marketAnalysis?.recreatedResume || {
        skills: resume.extractedSkills || [],
        experience: []
    };

    let prompt = '';
    if (interviewType === 'skill') {
        prompt = `You are a professional, expert technical interviewer conducting a mock interview focused on Technical Skills and Core Capabilities for a ${targetRole}.
Here is the candidate's technical skills profile:
- Listed Skills: ${JSON.stringify(resumeSummary.skills)}
- Extracted Skills: ${JSON.stringify(resume.extractedSkills || [])}

Draft a targeted technical opening question. It should:
1. Warmly welcome the candidate to this Skill-Focused AI Interview.
2. Ask them to select one of their core skills and explain a complex technical challenge they tackled using it.
Keep the question natural, highly engaging, and brief (max 2-3 sentences). Output ONLY the raw text question to be read aloud.`;
    } else if (interviewType === 'role') {
        prompt = `You are a professional, expert technical interviewer conducting a mock interview focused on Career Transition and Alignment to a Dream Role of a ${targetRole}.
Here is the candidate's background summary:
${JSON.stringify(resumeSummary, null, 2)}

Draft a targeted opening question. It should:
1. Warmly welcome the candidate to this Dream Role Alignment Interview.
2. Ask them why they feel they are a strong fit for the ${targetRole} role, and how their past experience prepares them for this specific career transition.
Keep the question natural, encouraging, and brief (max 2-3 sentences). Output ONLY the raw text question to be read aloud.`;
    } else {
        // default: personal
        prompt = `You are a professional, expert technical interviewer conducting a Personal and Behavioral mock interview for a ${targetRole}.
Here is the candidate's background context:
${JSON.stringify(resumeSummary, null, 2)}

Draft a warm opening question. It should:
1. Warmly welcome the candidate to their Live Personal Interview.
2. Ask them to briefly introduce themselves and outline a prominent project or experience from their resume where they owned the technical delivery.
Keep the question natural, conversational, and brief (max 2-3 sentences). Output ONLY the raw text question to be read aloud.`;
    }

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt
    });

    trackUsage(response, 'interview_turn', userId, { stage: 'start', interviewType }, 'gemini-2.5-flash');

    const openingQuestion = response.text.trim();

    // 3. Create the session
    const session = await InterviewSession.create({
        user: userId,
        resume: resume._id,
        targetRole,
        interviewType,
        messages: [
            { role: 'interviewer', text: openingQuestion }
        ],
        startedAt: new Date()
    });

    return {
        sessionId: session._id,
        question: openingQuestion,
        startedAt: session.startedAt
    };
};

/**
 * Handle a conversational turn, analyzing the candidate's voice answer,
 * cross-questioning if necessary, or transitioning.
 */
export const handleTurn = async (sessionId, candidateAnswer, userId) => {
    if (!ai) throw new Error('Gemini API is not configured.');

    const session = await InterviewSession.findById(sessionId).populate('resume');
    if (!session) throw new Error('Interview session not found.');
    if (session.user.toString() !== userId.toString()) throw new Error('Unauthorized access to this session.');
    if (session.status !== 'ongoing') throw new Error('Interview has already ended.');

    // Add candidate response
    session.messages.push({ role: 'candidate', text: candidateAnswer });

    // Limit interview to max 10 turns (5 recruiter turns + 5 candidate turns) or 5 minutes (handled client-side)
    const turnCount = session.messages.length;

    // Check if we should conclude the interview
    if (turnCount >= 10) {
        return concludeSession(session, userId);
    }

    // Otherwise, generate a cross-question or technical transition question
    const resumeInfo = session.resume.marketAnalysis?.recreatedResume || {};
    const chatHistory = session.messages.map(m => `${m.role === 'interviewer' ? 'Interviewer' : 'Candidate'}: ${m.text}`).join('\n');

    let modeInstruction = '';
    if (session.interviewType === 'skill') {
        modeInstruction = `- Focus heavily on Technical Skills and Capabilities. Formulate a challenging follow-up question digging into the specific technical skill they described, or transition to another core skill/tool in their stack to test their technical limits and identify potential skill gaps.`;
    } else if (session.interviewType === 'role') {
        modeInstruction = `- Focus on Dream Role Alignment. Formulate a challenging follow-up question testing their readiness for this career transition. Ask an architectural, scenario-based, or system design question that would demonstrate senior-level proficiency in the ${session.targetRole} role.`;
    } else {
        // personal
        modeInstruction = `- Focus on Personal and Behavioral topics. Formulate a behavioral follow-up question (e.g. using the STAR framework, asking about leadership, conflict resolution, or project roadblocks) based on their background and projects.`;
    }

    const prompt = `You are a professional, sharp technical interviewer for the role of a ${session.targetRole}.
You are conducting a live mock interview.
Here is the candidate's resume information:
${JSON.stringify(resumeInfo, null, 2)}

Here is the conversation history so far:
${chatHistory}

The candidate's latest response: "${candidateAnswer}"

Your task:
1. Briefly evaluate their response mentally.
2. Formulate the next question:
${modeInstruction}
3. Keep the response natural, highly professional, direct, and conversational.
4. Keep the question brief (max 2-3 sentences). Do not include any formatting, markdown, greeting, or grading. Just output the question.`;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt
    });

    trackUsage(response, 'interview_turn', userId, { sessionId, turnCount }, 'gemini-2.5-flash');

    const nextQuestion = response.text.trim();
    session.messages.push({ role: 'interviewer', text: nextQuestion });
    await session.save();

    return {
        isFinished: false,
        question: nextQuestion
    };
};

/**
 * Conclude the session, trigger the structured feedback pipeline, and update DB.
 */
export const concludeSession = async (sessionOrId, userId) => {
    if (!ai) throw new Error('Gemini API is not configured.');

    let session = typeof sessionOrId === 'string' ? await InterviewSession.findById(sessionOrId) : sessionOrId;
    if (!session) throw new Error('Session not found.');
    if (session.user.toString() !== userId.toString()) throw new Error('Unauthorized access to this session.');

    session.status = 'completed';
    session.endedAt = new Date();
    session.durationSeconds = Math.round((session.endedAt - session.startedAt) / 1000);

    // Format chat history
    const chatHistory = session.messages.map(m => `${m.role === 'interviewer' ? 'Interviewer' : 'Candidate'}: ${m.text}`).join('\n');

    const prompt = `You are a recruiter and high-level technical assessor evaluating a mock interview for the role of: ${session.targetRole}.
Analyze the following interview transcript:
${chatHistory}

Provide a structured, rich feedback report in JSON format.
You must return valid JSON that conforms exactly to the following structure:
{
  "score": 85, // Numeric score between 0 and 100 representing performance
  "summary": "Clear high-level overview of how the candidate performed, their communication style, and technical depth.",
  "strengths": [
    "Specific strength 1 with evidence from transcript",
    "Specific strength 2 with evidence"
  ],
  "weaknesses": [
    "Specific area of improvement 1",
    "Specific area of improvement 2"
  ],
  "questionBreakdown": [
    {
      "question": "The specific question asked by the interviewer",
      "answer": "The candidate's response",
      "score": 80, // Score for this specific answer (0-100)
      "feedback": "Detailed constructive feedback for this response."
    }
  ]
}

Format the response strictly as valid JSON. Do not wrap it in markdown code blocks.`;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
            responseMimeType: 'application/json'
        }
    });

    trackUsage(response, 'interview_feedback', userId, { sessionId: session._id }, 'gemini-2.5-flash');

    try {
        let text = response.text.trim();
        // Fallback cleanup if model wrapped in code blocks despite instructions
        text = text.replace(/^```json\s*/, '').replace(/\s*```$/, '');
        const feedback = JSON.parse(text);
        
        if (feedback.questionBreakdown && feedback.questionBreakdown.length > 0) {
            const total = feedback.questionBreakdown.reduce((sum, q) => sum + (q.score || 0), 0);
            feedback.score = Math.round(total / feedback.questionBreakdown.length);
        }
        
        session.feedback = feedback;
    } catch (e) {
        console.error('Failed to parse interview feedback JSON:', e);
        // Fallback basic feedback if JSON parsing fails
        session.feedback = {
            score: 70,
            summary: "Interview completed. An issue occurred while compiling structured analysis.",
            strengths: ["Interview completed successfully."],
            weaknesses: ["Unable to run structured NLP analysis on responses."],
            questionBreakdown: []
        };
    }

    await session.save();

    return {
        isFinished: true,
        sessionId: session._id,
        feedback: session.feedback
    };
};
