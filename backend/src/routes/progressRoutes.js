import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { readDb, updateDb } from '../storage.js';

const progressRouter = Router();

const progressUpdateSchema = z.object({
    currentXP: z.number().min(0),
    currentRank: z.string().min(1),
    streakDays: z.number().min(0),
    lastCheckInDate: z.string(),
    lastDailyChallengePromptDate: z.string(),
    completedChapters: z.array(z.string()),
});

const defaultProgress = {
    currentXP: 0,
    currentRank: 'Physical Cable',
    streakDays: 0,
    lastCheckInDate: '',
    lastDailyChallengePromptDate: '',
    completedChapters: [],
};

progressRouter.use(requireAuth);

progressRouter.get('/', async (req, res) => {
    const db = await readDb();
    const progress = db.progress[req.user.id] || defaultProgress;

    return res.json({ progress });
});

progressRouter.put('/', async (req, res) => {
    const parsed = progressUpdateSchema.safeParse(req.body);

    if (!parsed.success) {
        return res.status(400).json({ message: 'Progress payload is invalid.' });
    }

    const progressPayload = parsed.data;

    await updateDb((db) => {
        db.progress[req.user.id] = {
            ...progressPayload,
            updatedAt: new Date().toISOString(),
        };
        return db;
    });

    return res.status(204).send();
});

export default progressRouter;
