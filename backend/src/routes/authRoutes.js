import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { z } from 'zod';
import { IS_PROD, REFRESH_TOKEN_TTL_DAYS } from '../config.js';
import { readDb, updateDb } from '../storage.js';
import {
    createAccessToken,
    createRefreshToken,
    hashToken,
    isTokenHashMatch,
    verifyRefreshToken,
} from '../tokens.js';
import { requireAuth } from '../middleware/auth.js';
import {
    authRateLimit,
    clearAuthFailures,
    getAuthRateLimitState,
    recordAuthFailure,
} from '../middleware/authRateLimit.js';

const authRouter = Router();
const LOGIN_SCOPE = 'login';
const REGISTER_SCOPE = 'register';

const registerSchema = z.object({
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().email(),
    password: z.string().min(6).max(120),
});

const loginSchema = z.object({
    email: z.string().trim().email(),
    password: z.string().min(6).max(120),
});

const cookieConfig = {
    httpOnly: true,
    sameSite: 'lax',
    secure: IS_PROD,
    path: '/',
    maxAge: REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
};

const defaultProgress = {
    currentXP: 0,
    currentRank: 'Physical Cable',
    streakDays: 0,
    lastCheckInDate: '',
    lastDailyChallengePromptDate: '',
    completedChapters: [],
};

const getSafeUser = (user) => ({
    id: user.id,
    name: user.name,
    email: user.email,
});

const createId = () => {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }

    return `id-${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`;
};

const issueTokens = async (res, user) => {
    const refreshToken = createRefreshToken(user);
    const refreshTokenHash = await hashToken(refreshToken);
    const refreshTokenId = createId();

    await updateDb((db) => {
        db.refreshTokens.push({
            id: refreshTokenId,
            userId: user.id,
            tokenHash: refreshTokenHash,
            isRevoked: false,
            expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000).toISOString(),
            createdAt: new Date().toISOString(),
        });

        return db;
    });

    res.cookie('ccna_refresh_token', refreshToken, cookieConfig);

    return {
        accessToken: createAccessToken(user),
        user: getSafeUser(user),
    };
};

authRouter.post('/register', authRateLimit(REGISTER_SCOPE), async (req, res) => {
    const parsed = registerSchema.safeParse(req.body);

    if (!parsed.success) {
        recordAuthFailure(req, REGISTER_SCOPE);
        return res.status(400).json({ message: 'Dữ liệu đăng ký không hợp lệ.' });
    }

    const payload = parsed.data;
    const email = payload.email.toLowerCase();
    const db = await readDb();

    if (db.users.some((user) => user.email === email)) {
        recordAuthFailure(req, REGISTER_SCOPE);
        return res.status(409).json({ message: 'Email này đã tồn tại.' });
    }

    const passwordHash = await bcrypt.hash(payload.password, 10);
    const user = {
        id: createId(),
        name: payload.name,
        email,
        passwordHash,
        createdAt: new Date().toISOString(),
    };

    await updateDb((nextDb) => {
        nextDb.users.push(user);
        nextDb.progress[user.id] = { ...defaultProgress, updatedAt: new Date().toISOString() };
        return nextDb;
    });

    clearAuthFailures(req, REGISTER_SCOPE);

    const result = await issueTokens(res, user);
    return res.status(201).json(result);
});

authRouter.post('/login', async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);

    if (!parsed.success) {
        recordAuthFailure(req, LOGIN_SCOPE);
        return res.status(400).json({ message: 'Dữ liệu đăng nhập không hợp lệ.' });
    }

    const payload = parsed.data;
    const email = payload.email.toLowerCase();
    const db = await readDb();
    const user = db.users.find((item) => item.email === email);

    let isPasswordValid = false;

    if (user) {
        isPasswordValid = await bcrypt.compare(payload.password, user.passwordHash);
    }

    if (!isPasswordValid) {
        const state = getAuthRateLimitState(req, LOGIN_SCOPE);

        if (state.blocked) {
            res.setHeader('Retry-After', String(state.retryAfterSeconds));
            return res.status(429).json({ message: 'Quá nhiều lần thử đăng nhập/đăng ký. Vui lòng thử lại sau.' });
        }

        recordAuthFailure(req, LOGIN_SCOPE);
        return res.status(401).json({ message: 'Email hoặc mật khẩu không đúng.' });
    }

    clearAuthFailures(req, LOGIN_SCOPE);

    const result = await issueTokens(res, user);
    return res.json(result);
});

authRouter.post('/refresh', async (req, res) => {
    const refreshToken = req.cookies?.ccna_refresh_token;

    if (!refreshToken) {
        return res.status(401).json({ message: 'Missing refresh token' });
    }

    let payload;

    try {
        payload = verifyRefreshToken(refreshToken);
    } catch {
        return res.status(401).json({ message: 'Invalid refresh token' });
    }

    const db = await readDb();
    const user = db.users.find((item) => item.id === payload.sub);

    if (!user) {
        return res.status(401).json({ message: 'User not found' });
    }

    const validTokenRecord = await Promise.all(
        db.refreshTokens
            .filter((item) => item.userId === user.id && !item.isRevoked)
            .map(async (item) => ({
                record: item,
                matched: await isTokenHashMatch(refreshToken, item.tokenHash),
            }))
    );

    const activeMatch = validTokenRecord.find((item) => item.matched)?.record;

    if (!activeMatch) {
        return res.status(401).json({ message: 'Refresh token has been revoked' });
    }

    await updateDb((nextDb) => {
        nextDb.refreshTokens = nextDb.refreshTokens.map((item) =>
            item.id === activeMatch.id ? { ...item, isRevoked: true, revokedAt: new Date().toISOString() } : item
        );
        return nextDb;
    });

    const result = await issueTokens(res, user);
    return res.json(result);
});

authRouter.post('/logout', async (req, res) => {
    const refreshToken = req.cookies?.ccna_refresh_token;

    if (refreshToken) {
        const db = await readDb();
        const matches = await Promise.all(
            db.refreshTokens.map(async (item) => ({
                id: item.id,
                matched: item.isRevoked ? false : await isTokenHashMatch(refreshToken, item.tokenHash),
            }))
        );

        const matchedIds = new Set(matches.filter((item) => item.matched).map((item) => item.id));

        if (matchedIds.size > 0) {
            await updateDb((nextDb) => {
                nextDb.refreshTokens = nextDb.refreshTokens.map((item) =>
                    matchedIds.has(item.id) ? { ...item, isRevoked: true, revokedAt: new Date().toISOString() } : item
                );
                return nextDb;
            });
        }
    }

    res.clearCookie('ccna_refresh_token', {
        httpOnly: true,
        sameSite: 'lax',
        secure: IS_PROD,
        path: '/',
    });

    return res.status(204).send();
});

authRouter.get('/me', requireAuth, (req, res) => {
    return res.json({
        user: {
            id: req.user.id,
            name: req.user.name,
            email: req.user.email,
        },
    });
});

export default authRouter;
