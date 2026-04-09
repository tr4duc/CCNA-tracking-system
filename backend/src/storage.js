import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { DATABASE_URL, IS_PROD } from './config.js';

const { Pool } = pg;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath = path.join(__dirname, '..', 'data', 'db.json');

const defaultDb = {
    users: [],
    refreshTokens: [],
    progress: {},
    attempts: [],
};

const STORAGE_MODE = DATABASE_URL ? 'postgres' : 'local-json';
let pool = null;

const normalizeDbShape = (db) => ({
    users: Array.isArray(db?.users) ? db.users : [],
    refreshTokens: Array.isArray(db?.refreshTokens) ? db.refreshTokens : [],
    progress: typeof db?.progress === 'object' && db.progress ? db.progress : {},
    attempts: Array.isArray(db?.attempts) ? db.attempts : [],
});

const ensureDbFile = () => {
    if (!fs.existsSync(dbPath)) {
        fs.writeFileSync(dbPath, JSON.stringify(defaultDb, null, 2), 'utf-8');
    }
};

const toJson = (value) => JSON.stringify(value);

const createPool = () => {
    if (!DATABASE_URL) {
        return null;
    }

    return new Pool({
        connectionString: DATABASE_URL,
        ssl: IS_PROD ? { rejectUnauthorized: false } : false,
    });
};

const readLocalDb = () => {
    ensureDbFile();
    const raw = fs.readFileSync(dbPath, 'utf-8');

    try {
        const parsed = JSON.parse(raw);
        const normalized = normalizeDbShape(parsed);

        // Persist normalized shape so older DB files are auto-migrated.
        if (
            !Array.isArray(parsed.attempts) ||
            !Array.isArray(parsed.users) ||
            !Array.isArray(parsed.refreshTokens) ||
            typeof parsed.progress !== 'object' ||
            !parsed.progress
        ) {
            writeDb(normalized);
        }

        return normalized;
    } catch {
        return { ...defaultDb };
    }
};

const ensurePostgresSchema = async () => {
    if (!pool) {
        return;
    }

    await pool.query(`
        CREATE TABLE IF NOT EXISTS app_state (
            id INTEGER PRIMARY KEY,
            payload JSONB NOT NULL,
            updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    `);

    await pool.query(
        `
        INSERT INTO app_state (id, payload)
        VALUES (1, $1::jsonb)
        ON CONFLICT (id) DO NOTHING
        `,
        [toJson(defaultDb)]
    );
};

const readPostgresDb = async () => {
    const result = await pool.query('SELECT payload FROM app_state WHERE id = 1 LIMIT 1');

    if (result.rowCount === 0) {
        await pool.query('INSERT INTO app_state (id, payload) VALUES (1, $1::jsonb)', [toJson(defaultDb)]);
        return { ...defaultDb };
    }

    const payload = result.rows[0]?.payload || defaultDb;
    return normalizeDbShape(payload);
};

export const initializeStorage = async () => {
    if (STORAGE_MODE === 'local-json') {
        ensureDbFile();
        return;
    }

    if (!pool) {
        pool = createPool();
    }

    await ensurePostgresSchema();
};

export const getStorageMode = () => STORAGE_MODE;

export const readDb = async () => {
    if (STORAGE_MODE === 'local-json') {
        return readLocalDb();
    }

    return readPostgresDb();
};

export const writeDb = (db) => {
    fs.writeFileSync(dbPath, JSON.stringify(db, null, 2), 'utf-8');
};

export const updateDb = async (updater) => {
    if (STORAGE_MODE === 'local-json') {
        const current = readLocalDb();
        const updated = updater(current) || current;
        const normalizedUpdated = normalizeDbShape(updated);
        writeDb(normalizedUpdated);
        return normalizedUpdated;
    }

    const client = await pool.connect();

    try {
        await client.query('BEGIN');
        const result = await client.query('SELECT payload FROM app_state WHERE id = 1 FOR UPDATE');

        const currentPayload = result.rowCount > 0 ? result.rows[0].payload : defaultDb;
        const normalizedCurrent = normalizeDbShape(currentPayload);
        const updated = updater(normalizedCurrent) || normalizedCurrent;
        const normalizedUpdated = normalizeDbShape(updated);

        await client.query('UPDATE app_state SET payload = $1::jsonb, updated_at = NOW() WHERE id = 1', [
            toJson(normalizedUpdated),
        ]);
        await client.query('COMMIT');

        return normalizedUpdated;
    } catch (error) {
        await client.query('ROLLBACK');
        throw error;
    } finally {
        client.release();
    }
};
