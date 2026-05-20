import jwt from 'jsonwebtoken';
import Company from '../models/Company.js';

export const companyProtect = async (req, res, next) => {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        try {
            token = req.headers.authorization.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            
            // Fetch company and attach to request
            req.company = await Company.findById(decoded.id).select('-password');
            
            if (!req.company) {
                return res.status(401).json({ message: 'Not authorized, company account not found' });
            }

            next();
        } catch (error) {
            console.error('[CompanyProtect] Token verification error:', error.message);
            res.status(401).json({ message: 'Not authorized, token failed' });
        }
    }

    if (!token) {
        res.status(401).json({ message: 'Not authorized, no token' });
    }
};
