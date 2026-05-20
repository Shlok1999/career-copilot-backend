import mongoose from 'mongoose';

const companyJobSchema = new mongoose.Schema({
    company: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Company',
        required: true
    },
    title: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        required: true
    },
    requiredSkills: [{
        type: String,
        trim: true
    }],
    screeningUrlId: {
        type: String,
        required: true,
        unique: true
    }
}, { timestamps: true });

const CompanyJob = mongoose.model('CompanyJob', companyJobSchema);
export default CompanyJob;
