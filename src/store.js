import { create } from 'zustand';
import { RANKS } from './data';
import { saveUserProgress } from './auth';

const DAILY_CHALLENGE_BASE_XP = 60;
const DEFAULT_USER_NAME = 'Network Learner';

const DEFAULT_PROGRESS = {
    currentXP: 0,
    currentRank: 'Physical Cable',
    streakDays: 0,
    lastCheckInDate: '',
    lastDailyChallengePromptDate: '',
    completedChapters: [],
};

const getEmptyDailyChallengeState = () => ({
    isOpen: false,
    questions: [],
    currentIndex: 0,
    selectedOption: null,
    hasWrongAttempt: false,
    wrongAttemptOnAnyQuestion: false,
    isCompleted: false,
    earnedXP: 0,
});

const getCurrentRank = (xp) => {
    // Chọn rank cao nhất mà người dùng đã đạt mốc XP.
    let current = RANKS[0];

    for (const rank of RANKS) {
        if (xp >= rank.minXP) {
            current = rank;
        }
    }

    return current.name;
};

const getNextRank = (xp) => {
    return RANKS.find((rank) => rank.minXP > xp) || null;
};

const getTodayKey = () => new Date().toISOString().split('T')[0];

const shuffle = (items) => {
    const copy = [...items];

    for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }

    return copy;
};

const extractProgress = (state) => ({
    currentXP: state.currentXP,
    currentRank: state.currentRank,
    streakDays: state.streakDays,
    lastCheckInDate: state.lastCheckInDate,
    lastDailyChallengePromptDate: state.lastDailyChallengePromptDate,
    completedChapters: state.completedChapters,
});

const normalizeProgress = (rawProgress) => {
    const merged = {
        ...DEFAULT_PROGRESS,
        ...(rawProgress || {}),
    };

    return {
        currentXP: Number.isFinite(merged.currentXP) ? Math.max(0, merged.currentXP) : 0,
        currentRank: getCurrentRank(Number.isFinite(merged.currentXP) ? Math.max(0, merged.currentXP) : 0),
        streakDays: Number.isFinite(merged.streakDays) ? Math.max(0, merged.streakDays) : 0,
        lastCheckInDate: merged.lastCheckInDate || '',
        lastDailyChallengePromptDate: merged.lastDailyChallengePromptDate || '',
        completedChapters: Array.isArray(merged.completedChapters) ? merged.completedChapters : [],
    };
};

const useLearningStore = create((set, get) => ({
    currentUserId: '',
    userName: DEFAULT_USER_NAME,
    ...DEFAULT_PROGRESS,
    dailyChallenge: getEmptyDailyChallengeState(),

    saveCurrentUserProgress: () => {
        const state = get();

        if (!state.currentUserId) {
            return;
        }

        void saveUserProgress(extractProgress(state)).catch(() => {
            // Keep local UX responsive even if sync fails; app can retry on next state change.
        });
    },

    setCurrentUser: (user) => {
        set({
            currentUserId: user.id,
            userName: user.name || DEFAULT_USER_NAME,
            ...DEFAULT_PROGRESS,
            dailyChallenge: getEmptyDailyChallengeState(),
        });
    },

    hydrateProgress: (progress) => {
        const normalized = normalizeProgress(progress);

        set({
            ...normalized,
            dailyChallenge: getEmptyDailyChallengeState(),
        });
    },

    clearCurrentUser: () => {
        set({
            currentUserId: '',
            userName: DEFAULT_USER_NAME,
            ...DEFAULT_PROGRESS,
            dailyChallenge: getEmptyDailyChallengeState(),
        });
    },

    addXP: (amount) => {
        if (amount <= 0) {
            return;
        }

        set((state) => {
            const updatedXP = state.currentXP + amount;

            return {
                currentXP: updatedXP,
                currentRank: getCurrentRank(updatedXP),
            };
        });

        get().saveCurrentUserProgress();
    },

    completeChapter: (chapterId) => {
        set((state) => {
            if (state.completedChapters.includes(chapterId)) {
                return state;
            }

            return {
                completedChapters: [...state.completedChapters, chapterId],
            };
        });

        get().saveCurrentUserProgress();
    },

    getRankProgress: () => {
        const { currentXP } = get();
        const nextRank = getNextRank(currentXP);

        if (!nextRank) {
            return {
                progress: 100,
                currentXP,
                nextRank: null,
                neededXP: 0,
            };
        }

        const currentRankEntry = [...RANKS].reverse().find((rank) => currentXP >= rank.minXP) || RANKS[0];
        const range = nextRank.minXP - currentRankEntry.minXP;
        const progressed = currentXP - currentRankEntry.minXP;

        return {
            progress: Math.min(100, Math.round((progressed / range) * 100)),
            currentXP,
            nextRank,
            neededXP: Math.max(0, nextRank.minXP - currentXP),
        };
    },

    shouldShowDailyChallenge: () => {
        const { currentUserId, lastCheckInDate, lastDailyChallengePromptDate, completedChapters } = get();
        const today = getTodayKey();

        if (!currentUserId) {
            return false;
        }

        // Chỉ hiển thị khi có chapter đã hoàn thành và chưa check-in/chưa mở modal trong ngày.
        return completedChapters.length > 0 && lastCheckInDate !== today && lastDailyChallengePromptDate !== today;
    },

    openDailyChallenge: (allChapters) => {
        const { completedChapters } = get();

        // Chỉ lấy câu hỏi từ các chapter đã hoàn thành, sau đó random 3 câu.
        const pool = allChapters
            .filter((chapter) => completedChapters.includes(chapter.id))
            .flatMap((chapter) =>
                chapter.quizzes.map((quiz) => ({
                    ...quiz,
                    chapterId: chapter.id,
                    chapterTitle: chapter.title,
                }))
            );

        const selectedQuestions = shuffle(pool).slice(0, 3);

        set((state) => ({
            lastDailyChallengePromptDate: getTodayKey(),
            dailyChallenge: {
                ...state.dailyChallenge,
                isOpen: true,
                questions: selectedQuestions,
                currentIndex: 0,
                selectedOption: null,
                hasWrongAttempt: false,
                wrongAttemptOnAnyQuestion: false,
                isCompleted: false,
                earnedXP: 0,
            },
        }));

        get().saveCurrentUserProgress();
    },

    answerDailyQuestion: (optionIndex) => {
        const { dailyChallenge } = get();
        const question = dailyChallenge.questions[dailyChallenge.currentIndex];

        if (!question || dailyChallenge.isCompleted) {
            return;
        }

        const isCorrect = optionIndex === question.correctOption;

        if (!isCorrect) {
            // Trả lời sai được làm lại, nhưng challenge bị phạt nửa XP tổng.
            set((state) => ({
                dailyChallenge: {
                    ...state.dailyChallenge,
                    selectedOption: optionIndex,
                    hasWrongAttempt: true,
                    wrongAttemptOnAnyQuestion: true,
                },
            }));
            return;
        }

        const isLast = dailyChallenge.currentIndex === dailyChallenge.questions.length - 1;

        if (isLast) {
            const earnedXP = dailyChallenge.wrongAttemptOnAnyQuestion
                ? Math.floor(DAILY_CHALLENGE_BASE_XP / 2)
                : DAILY_CHALLENGE_BASE_XP;

            set((state) => {
                const updatedXP = state.currentXP + earnedXP;

                return {
                    currentXP: updatedXP,
                    currentRank: getCurrentRank(updatedXP),
                    streakDays: state.streakDays + 1,
                    lastCheckInDate: getTodayKey(),
                    dailyChallenge: {
                        ...state.dailyChallenge,
                        selectedOption: optionIndex,
                        isCompleted: true,
                        earnedXP,
                    },
                };
            });

            get().saveCurrentUserProgress();
            return;
        }

        set((state) => ({
            dailyChallenge: {
                ...state.dailyChallenge,
                selectedOption: optionIndex,
                currentIndex: state.dailyChallenge.currentIndex + 1,
                hasWrongAttempt: false,
            },
        }));
    },

    closeDailyChallenge: () => {
        set((state) => ({
            lastDailyChallengePromptDate: getTodayKey(),
            dailyChallenge: {
                ...state.dailyChallenge,
                isOpen: false,
            },
        }));

        get().saveCurrentUserProgress();
    },

    resetDailyAttemptState: () => {
        set((state) => ({
            dailyChallenge: {
                ...state.dailyChallenge,
                selectedOption: null,
            },
        }));
    },
}));

export default useLearningStore;
