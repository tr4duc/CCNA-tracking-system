import { Router } from 'express';
import { chapters } from '../../../src/data.js';
import { requireAuth } from '../middleware/auth.js';
import { readDb } from '../storage.js';

const chaptersRouter = Router();

const chapterPrerequisites = {
    'v1-ch1': [],
    'v1-ch2': ['v1-ch1'],
};

chaptersRouter.use(requireAuth);

chaptersRouter.get('/', async (req, res) => {
    const db = await readDb();
    const progress = db.progress[req.user.id] || { completedChapters: [] };
    const completedSet = new Set(progress.completedChapters || []);

    const result = chapters.map((chapter) => {
        const prerequisites = chapterPrerequisites[chapter.id] || [];
        const unlocked = prerequisites.every((requiredId) => completedSet.has(requiredId));

        return {
            ...chapter,
            prerequisites,
            unlocked,
            isCompleted: completedSet.has(chapter.id),
        };
    });

    return res.json({ chapters: result });
});

export default chaptersRouter;
