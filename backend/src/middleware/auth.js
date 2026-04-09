import jwt from 'jsonwebtoken';
import { ACCESS_TOKEN_SECRET } from '../config.js';

export const requireAuth = (req, res, next) => {
    const authorization = req.headers.authorization || '';
    const [, token] = authorization.split(' ');

    if (!token) {
        return res.status(401).json({ message: 'Unauthorized' });
    }

    try {
        const payload = jwt.verify(token, ACCESS_TOKEN_SECRET);
        req.user = {
            id: payload.sub,
            email: payload.email,
            name: payload.name,
        };
        return next();
    } catch {
        return res.status(401).json({ message: 'Invalid or expired token' });
    }
};
