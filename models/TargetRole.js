import mongoose from 'mongoose';

const targetRoleSchema = new mongoose.Schema({
    name: { type: String, required: true, unique: true },
    slug: { type: String, required: true, unique: true },
}, { timestamps: true });

const TargetRole = mongoose.model('TargetRole', targetRoleSchema);
export default TargetRole;
