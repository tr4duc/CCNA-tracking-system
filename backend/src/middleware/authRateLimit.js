const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 10;

const bucket = new Map();

const now = () => Date.now();

const getIp = (req) => {
    const forwarded = req.headers['x-forwarded-for'];

    if (typeof forwarded === 'string' && forwarded.length > 0) {
        return forwarded.split(',')[0].trim();
    }

    return req.ip || 'unknown';
};

const getBucketKey = (req, scope) => `${scope}:${getIp(req)}`;

export const getAuthRateLimitState = (req, scope) => {
    const key = getBucketKey(req, scope);
    const current = bucket.get(key);

    if (!current) {
        return {
            blocked: false,
            retryAfterSeconds: 0,
        };
    }

    const elapsed = now() - current.firstFailedAt;

    if (elapsed > WINDOW_MS) {
        bucket.delete(key);
        return {
            blocked: false,
            retryAfterSeconds: 0,
        };
    }

    if (current.failedCount >= MAX_FAILED_ATTEMPTS) {
        return {
            blocked: true,
            retryAfterSeconds: Math.ceil((WINDOW_MS - elapsed) / 1000),
        };
    }

    return {
        blocked: false,
        retryAfterSeconds: 0,
    };
};

export const authRateLimit = (scope) => (req, res, next) => {
    const state = getAuthRateLimitState(req, scope);

    if (state.blocked) {
        const retryAfterSeconds = state.retryAfterSeconds;
        res.setHeader('Retry-After', String(retryAfterSeconds));
        return res.status(429).json({
            message: 'Quá nhiều lần thử đăng nhập/đăng ký. Vui lòng thử lại sau.',
        });
    }

    return next();
};

export const recordAuthFailure = (req, scope) => {
    const key = getBucketKey(req, scope);
    const current = bucket.get(key);

    if (!current) {
        bucket.set(key, { failedCount: 1, firstFailedAt: now() });
        return;
    }

    const elapsed = now() - current.firstFailedAt;

    if (elapsed > WINDOW_MS) {
        bucket.set(key, { failedCount: 1, firstFailedAt: now() });
        return;
    }

    bucket.set(key, {
        ...current,
        failedCount: current.failedCount + 1,
    });
};

export const clearAuthFailures = (req, scope) => {
    const key = getBucketKey(req, scope);
    bucket.delete(key);
};
