import mongoose from 'mongoose';

const skillsDictionarySchema = new mongoose.Schema({
    canonical: { type: String, required: true, unique: true },
    aliases: [{ type: String }]
}, { timestamps: true });

const SkillsDictionary = mongoose.model('SkillsDictionary', skillsDictionarySchema);
export default SkillsDictionary;
