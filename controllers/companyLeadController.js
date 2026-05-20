import CompanyLead from '../models/CompanyLead.js';
import Company from '../models/Company.js';
import { sendCompanyApprovalEmail } from '../services/emailService.js';

export const createLead = async (req, res) => {
    try {
        const { companyName, workEmail, phone, location, details } = req.body;

        if (!companyName || !workEmail || !phone || !location) {
            return res.status(400).json({ message: 'Company Name, Work Email, Phone, and Location are required.' });
        }

        // Sanitize and force explicit string casts to fully prevent NoSQL Injection
        const newLead = new CompanyLead({
            companyName: String(companyName).trim(),
            workEmail: String(workEmail).trim().toLowerCase(),
            phone: String(phone).trim(),
            location: String(location).trim(),
            details: details ? String(details).trim() : ''
        });

        await newLead.save();
        res.status(201).json({ success: true, message: 'Lead submitted successfully!', lead: newLead });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const getLeads = async (req, res) => {
    try {
        const leads = await CompanyLead.find().sort({ createdAt: -1 });
        res.json(leads);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

export const approveLead = async (req, res) => {
    try {
        const leadId = req.params.id;
        const lead = await CompanyLead.findById(leadId);

        if (!lead) {
            return res.status(404).json({ message: 'Lead not found.' });
        }

        if (lead.status === 'approved') {
            return res.status(400).json({ message: 'Lead is already approved.' });
        }

        // Generate dynamic corporate credentials
        const baseName = lead.companyName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'company';
        const username = `${baseName}_${Math.floor(100 + Math.random() * 900)}`;
        const password = Math.random().toString(36).slice(-8); // 8-char random alphanumeric string

        // Create the company account (Pre-save hook will hash password)
        const company = new Company({
            companyName: lead.companyName,
            workEmail: lead.workEmail,
            username,
            password,
            phone: lead.phone,
            location: lead.location
        });

        await company.save();

        // Update lead status
        lead.status = 'approved';
        await lead.save();

        // Send email with credentials
        await sendCompanyApprovalEmail(lead.workEmail, lead.companyName, username, password);

        res.json({ success: true, message: 'Lead approved successfully. Credentials sent via email.', username });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
