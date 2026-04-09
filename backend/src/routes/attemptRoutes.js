import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { readDb, updateDb } from '../storage.js';

const attemptRouter = Router();

const attemptSchema = z.object({
    chapterId: z.string().min(1),
    chapterTitle: z.string().min(1),
    questionId: z.string().min(1),
    isCorrect: z.boolean(),
    selectedOption: z.number().int().min(0),
    correctOption: z.number().int().min(0),
    xpAwarded: z.number().min(0),
    timeSpentMs: z.number().int().min(0).max(300000),
    mode: z.enum(['chapter-quiz', 'daily-challenge']),
});

const createId = () => {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID();
    }

    return `attempt-${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`;
};

attemptRouter.use(requireAuth);

attemptRouter.post('/', async (req, res) => {
    const parsed = attemptSchema.safeParse(req.body);

    if (!parsed.success) {
        return res.status(400).json({ message: 'Attempt payload is invalid.' });
    }

    const payload = parsed.data;

    const attempt = {
        id: createId(),
        userId: req.user.id,
        chapterId: payload.chapterId,
        chapterTitle: payload.chapterTitle,
        questionId: payload.questionId,
        isCorrect: payload.isCorrect,
        selectedOption: payload.selectedOption,
        correctOption: payload.correctOption,
        xpAwarded: payload.xpAwarded,
        timeSpentMs: payload.timeSpentMs,
        mode: payload.mode,
        createdAt: new Date().toISOString(),
    };

    await updateDb((db) => {
        db.attempts.push(attempt);
        return db;
    });

    return res.status(201).json({ attemptId: attempt.id });
});

attemptRouter.get('/summary', async (req, res) => {
    const db = await readDb();
    const userAttempts = db.attempts.filter((attempt) => attempt.userId === req.user.id);

    const totalAttempts = userAttempts.length;
    const correctAttempts = userAttempts.filter((attempt) => attempt.isCorrect).length;
    const totalTimeMs = userAttempts.reduce((sum, attempt) => sum + attempt.timeSpentMs, 0);

    const byChapterMap = new Map();

    userAttempts.forEach((attempt) => {
        const key = attempt.chapterId;

        if (!byChapterMap.has(key)) {
            byChapterMap.set(key, {
                chapterId: attempt.chapterId,
                chapterTitle: attempt.chapterTitle,
                attempts: 0,
                correct: 0,
                totalTimeMs: 0,
            });
        }

        const entry = byChapterMap.get(key);
        entry.attempts += 1;
        entry.correct += attempt.isCorrect ? 1 : 0;
        entry.totalTimeMs += attempt.timeSpentMs;
    });

    const byChapter = Array.from(byChapterMap.values()).map((entry) => ({
        ...entry,
        accuracy: entry.attempts > 0 ? Math.round((entry.correct / entry.attempts) * 100) : 0,
    }));

    return res.json({
        totalAttempts,
        correctAttempts,
        accuracy: totalAttempts > 0 ? Math.round((correctAttempts / totalAttempts) * 100) : 0,
        totalTimeMs,
        byChapter,
    });
});

export default attemptRouter;
