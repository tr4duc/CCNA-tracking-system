import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import { CORS_ORIGINS, IS_PROD, PORT } from './config.js';
import authRouter from './routes/authRoutes.js';
import attemptRouter from './routes/attemptRoutes.js';
import chaptersRouter from './routes/chaptersRoutes.js';
import progressRouter from './routes/progressRoutes.js';
import { getStorageMode, initializeStorage } from './storage.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distPath = path.join(__dirname, '..', '..', 'dist');

const app = express();

if (IS_PROD) {
    app.set('trust proxy', 1);
}

app.use(
    cors({
        origin: (origin, callback) => {
            if (CORS_ORIGINS.includes('*')) {
                callback(null, true);
                return;
            }

            if (!origin) {
                callback(null, true);
                return;
            }

            if (CORS_ORIGINS.includes(origin)) {
                callback(null, true);
                return;
            }

            callback(new Error('Origin is not allowed by CORS policy'));
        },
        credentials: true,
    })
);
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

app.get('/api/health', (_, res) => {
    res.json({ ok: true, service: 'ccna-learning-backend' });
});

app.use('/api/auth', authRouter);
app.use('/api/progress', progressRouter);
app.use('/api/attempts', attemptRouter);
app.use('/api/chapters', chaptersRouter);

if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));

    app.get('*', (req, res, next) => {
        if (req.path.startsWith('/api')) {
            next();
            return;
        }

        res.sendFile(path.join(distPath, 'index.html'));
    });
}

app.use((error, _req, res, _next) => {
    // eslint-disable-next-line no-console
    console.error(error);
    res.status(500).json({ message: 'Internal server error' });
});

const startServer = async () => {
    await initializeStorage();

    app.listen(PORT, () => {
        // eslint-disable-next-line no-console
        console.log(`CCNA backend listening on http://localhost:${PORT}`);
        // eslint-disable-next-line no-console
        console.log(`Storage mode: ${getStorageMode()}`);
    });
};

void startServer();
