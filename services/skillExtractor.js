import SkillsDictionary from '../models/SkillsDictionary.js';

export const extractSkillsFromDescription = async (description) => {
    if (!description) return [];

    const dictionary = await SkillsDictionary.find();
    const extractedSkills = new Set();
    const text = description.toLowerCase();

    for (const entry of dictionary) {
        const termsToMatch = [entry.canonical, ...entry.aliases];
        
        for (const term of termsToMatch) {
            if (!term) continue;
            
            // Escape special chars
            const escapedTerm = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            
            // Basic regex to find the term as a standalone word/phrase
            const regex = new RegExp(`(?:^|\\s|[.,/#!$%\\^&\\*;:{}=\\-_~()])(${escapedTerm})(?:$|\\s|[.,/#!$%\\^&\\*;:{}=\\-_~()])`, 'i');
            
            if (regex.test(text)) {
                extractedSkills.add(entry.canonical);
                break; // Found this skill, move to next dictionary entry
            }
        }
    }

    return Array.from(extractedSkills);
};
