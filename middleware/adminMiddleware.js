import jwt from 'jsonwebtoken';

export const adminProtect = (req, res, next) => {
    let token = req.headers.authorization;
    if (token && token.startsWith('Bearer')) {
        try {
            token = token.split(' ')[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            if (decoded.isAdmin) {
                next();
            } else {
                res.status(401).json({ message: 'Not authorized as admin' });
            }
        } catch (error) {
            res.status(401).json({ message: 'Not authorized, token failed' });
        }
    } else {
        res.status(401).json({ message: 'No token, not authorized' });
    }
};
