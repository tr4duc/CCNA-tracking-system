export const ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET || 'dev_access_secret_change_me';
export const REFRESH_TOKEN_SECRET = process.env.REFRESH_TOKEN_SECRET || 'dev_refresh_secret_change_me';
export const ACCESS_TOKEN_TTL = '15m';
export const REFRESH_TOKEN_TTL_DAYS = 7;
export const PORT = Number(process.env.PORT || 4000);
export const IS_PROD = process.env.NODE_ENV === 'production';
export const DATABASE_URL = process.env.DATABASE_URL || '';

const rawCorsOrigins =
    process.env.CORS_ORIGIN || (IS_PROD ? '*' : 'http://localhost:5173,http://localhost:5174,http://localhost:5175');

export const CORS_ORIGINS = rawCorsOrigins
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
