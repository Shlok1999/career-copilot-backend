import mongoose from 'mongoose';
import dotenv from 'dotenv';
import TargetRole from '../models/TargetRole.js';
import SkillsDictionary from '../models/SkillsDictionary.js';
import connectDB from '../config/db.js';

dotenv.config();

const seedData = async () => {
    try {
        await connectDB();

        const roles = [
            { name: 'AI Fullstack Developer', slug: 'ai-fullstack-developer' },
            { name: 'Machine Learning Engineer', slug: 'machine-learning-engineer' },
            { name: 'Senior Java Developer', slug: 'senior-java-developer' },
            { name: 'Mobile App Developer', slug: 'mobile-app-developer' },
            { name: 'Systems Engineer', slug: 'systems-engineer' },
            { name: 'Frontend Developer', slug: 'frontend-developer' }
        ];

        for (const role of roles) {
            await TargetRole.findOneAndUpdate({ slug: role.slug }, role, { upsert: true, new: true });
        }
        console.log('Target roles seeded.');

        const skills = [
            { canonical: 'React', aliases: ['ReactJS', 'React.js'] },
            { canonical: 'Node.js', aliases: ['NodeJS', 'Node'] },
            { canonical: 'Python', aliases: ['Python 3'] },
            { canonical: 'TypeScript', aliases: ['TS'] },
            { canonical: 'JavaScript', aliases: ['JS', 'Vanilla JS'] },
            { canonical: 'MongoDB', aliases: ['Mongo'] },
            { canonical: 'AWS', aliases: ['Amazon Web Services'] },
            { canonical: 'Docker', aliases: ['Containers'] },
            { canonical: 'Kubernetes', aliases: ['K8s'] },
            { canonical: 'GraphQL', aliases: ['Graph QL'] }
        ];

        for (const skill of skills) {
            await SkillsDictionary.findOneAndUpdate({ canonical: skill.canonical }, skill, { upsert: true, new: true });
        }
        console.log('Skills dictionary seeded.');

        process.exit(0);
    } catch (error) {
        console.error('Seeding error:', error);
        process.exit(1);
    }
};

seedData();
