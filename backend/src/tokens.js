import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import {
    ACCESS_TOKEN_SECRET,
    ACCESS_TOKEN_TTL,
    REFRESH_TOKEN_SECRET,
    REFRESH_TOKEN_TTL_DAYS,
} from './config.js';

export const createAccessToken = (user) => {
    return jwt.sign(
        {
            sub: user.id,
            email: user.email,
            name: user.name,
        },
        ACCESS_TOKEN_SECRET,
        { expiresIn: ACCESS_TOKEN_TTL }
    );
};

export const createRefreshToken = (user) => {
    return jwt.sign(
        {
            sub: user.id,
            email: user.email,
        },
        REFRESH_TOKEN_SECRET,
        { expiresIn: `${REFRESH_TOKEN_TTL_DAYS}d` }
    );
};

export const verifyRefreshToken = (token) => {
    return jwt.verify(token, REFRESH_TOKEN_SECRET);
};

export const hashToken = async (token) => {
    return bcrypt.hash(token, 10);
};

export const isTokenHashMatch = async (token, hash) => {
    return bcrypt.compare(token, hash);
};
