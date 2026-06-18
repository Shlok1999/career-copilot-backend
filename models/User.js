import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: false },
    role: { type: String, default: 'user' },
    isPro: { type: Boolean, default: false },
    proPlan: { type: String, default: 'none' }, // 'none', 'basic' (₹49), 'full_access' (₹99), 'premium' (₹299)
    isOnWaitlist: { type: Boolean, default: false },
    proExpiresAt: { type: Date },
    resetPasswordToken: String,
    resetPasswordExpire: Date
}, { timestamps: true });

// Hash password before saving
userSchema.pre('save', async function (next) {
    if (!this.password || !this.isModified('password')) return next();
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
});

// Compare password for login
userSchema.methods.matchPassword = async function (enteredPassword) {
    if (!this.password) return false;  // account has no password (e.g. social sign-in)
    return await bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model('User', userSchema);
export default User;
