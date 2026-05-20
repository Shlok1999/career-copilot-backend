import mongoose from 'mongoose';

const companyLeadSchema = new mongoose.Schema({
    companyName: {
        type: String,
        required: true,
        trim: true
    },
    workEmail: {
        type: String,
        required: true,
        trim: true,
        lowercase: true
    },
    phone: {
        type: String,
        required: true,
        trim: true
    },
    location: {
        type: String,
        required: true,
        trim: true
    },
    details: {
        type: String,
        trim: true
    },
    status: {
        type: String,
        default: 'pending',
        enum: ['pending', 'approved', 'rejected']
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

const CompanyLead = mongoose.model('CompanyLead', companyLeadSchema);
export default CompanyLead;
