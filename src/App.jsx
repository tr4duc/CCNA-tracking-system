import { useEffect, useMemo, useState } from 'react';
import { getChapters, getSessionUser, getUserProgress, loginUser, logoutUser, registerUser } from './auth';
import AuthPage from './components/AuthPage';
import Dashboard from './components/Dashboard';
import Sidebar from './components/Sidebar';
import ChapterTabs from './components/ChapterTabs';
import DailyChallengeModal from './components/DailyChallengeModal';
import PracticeAnalytics from './components/PracticeAnalytics';
import { LogOut } from 'lucide-react';
import useLearningStore from './store';

const App = () => {
    const setCurrentUser = useLearningStore((state) => state.setCurrentUser);
    const hydrateProgress = useLearningStore((state) => state.hydrateProgress);
    const clearCurrentUser = useLearningStore((state) => state.clearCurrentUser);

    const userName = useLearningStore((state) => state.userName);
    const currentRank = useLearningStore((state) => state.currentRank);
    const currentXP = useLearningStore((state) => state.currentXP);
    const streakDays = useLearningStore((state) => state.streakDays);
    const completedChapters = useLearningStore((state) => state.completedChapters);
    const dailyChallengeIsOpen = useLearningStore((state) => state.dailyChallenge.isOpen);
    const shouldShowDailyChallenge = useLearningStore((state) => state.shouldShowDailyChallenge);
    const openDailyChallenge = useLearningStore((state) => state.openDailyChallenge);
    const getRankProgress = useLearningStore((state) => state.getRankProgress);

    const [authUser, setAuthUser] = useState(null);
    const [authReady, setAuthReady] = useState(false);
    const [chapterList, setChapterList] = useState([]);
    const [selectedChapterId, setSelectedChapterId] = useState('');

    const effectiveChapters = useMemo(() => {
        const completedSet = new Set(completedChapters);

        return chapterList.map((chapter) => {
            const prerequisites = Array.isArray(chapter.prerequisites) ? chapter.prerequisites : [];
            const unlocked = prerequisites.every((requiredId) => completedSet.has(requiredId));

            return {
                ...chapter,
                unlocked,
                isCompleted: completedSet.has(chapter.id),
            };
        });
    }, [chapterList, completedChapters]);

    const selectedChapter = useMemo(
        () => effectiveChapters.find((chapter) => chapter.id === selectedChapterId) || effectiveChapters[0] || null,
        [effectiveChapters, selectedChapterId]
    );

    useEffect(() => {
        if (!selectedChapterId && effectiveChapters.length > 0) {
            setSelectedChapterId(effectiveChapters[0].id);
            return;
        }

        if (selectedChapterId && effectiveChapters.length > 0) {
            const stillExists = effectiveChapters.some((chapter) => chapter.id === selectedChapterId);
            if (!stillExists) {
                setSelectedChapterId(effectiveChapters[0].id);
            }
        }
    }, [effectiveChapters, selectedChapterId]);

    useEffect(() => {
        let isMounted = true;

        const bootstrapSession = async () => {
            try {
                const sessionUser = await getSessionUser();

                if (!isMounted) {
                    return;
                }

                if (sessionUser) {
                    setAuthUser(sessionUser);
                    setCurrentUser(sessionUser);

                    const [progress, remoteChapters] = await Promise.all([
                        getUserProgress().catch(() => null),
                        getChapters().catch(() => []),
                    ]);
                    if (progress && isMounted) {
                        hydrateProgress(progress);
                    }

                    if (isMounted) {
                        setChapterList(remoteChapters);
                    }
                } else {
                    clearCurrentUser();
                    setChapterList([]);
                }
            } catch {
                if (isMounted) {
                    clearCurrentUser();
                    setAuthUser(null);
                    setChapterList([]);
                }
            } finally {
                if (isMounted) {
                    setAuthReady(true);
                }
            }
        };

        void bootstrapSession();

        return () => {
            isMounted = false;
        };
    }, [clearCurrentUser, hydrateProgress, setCurrentUser]);

    useEffect(() => {
        // Guard to avoid reopening modal on every state update.
        if (authUser && effectiveChapters.length > 0 && shouldShowDailyChallenge() && !dailyChallengeIsOpen) {
            openDailyChallenge(effectiveChapters);
        }
    }, [authUser, dailyChallengeIsOpen, effectiveChapters, openDailyChallenge, shouldShowDailyChallenge]);

    const handleLogin = async (credentials) => {
        const loggedInUser = await loginUser(credentials);
        setAuthUser(loggedInUser);
        setCurrentUser(loggedInUser);

        const [progress, remoteChapters] = await Promise.all([
            getUserProgress().catch(() => null),
            getChapters().catch(() => []),
        ]);
        if (progress) {
            hydrateProgress(progress);
        }

        setChapterList(remoteChapters);
    };

    const handleRegister = async (payload) => {
        const registeredUser = await registerUser(payload);
        setAuthUser(registeredUser);
        setCurrentUser(registeredUser);

        const [progress, remoteChapters] = await Promise.all([
            getUserProgress().catch(() => null),
            getChapters().catch(() => []),
        ]);
        if (progress) {
            hydrateProgress(progress);
        }

        setChapterList(remoteChapters);
    };

    const handleLogout = () => {
        void logoutUser();
        setAuthUser(null);
        setChapterList([]);
        setSelectedChapterId('');
        clearCurrentUser();
    };

    if (!authReady) {
        return (
            <div className="network-shell flex min-h-screen items-center justify-center">
                <p className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm">
                    Đang tải dữ liệu người dùng...
                </p>
            </div>
        );
    }

    if (!authUser) {
        return <AuthPage onLogin={handleLogin} onRegister={handleRegister} />;
    }

    const rankProgress = getRankProgress();

    return (
        <div className="network-shell min-h-screen px-4 py-5 md:px-6 md:py-8">
            <button
                type="button"
                onClick={handleLogout}
                className="fixed right-4 top-4 z-[70] inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white/95 px-3 py-2 text-xs font-semibold text-slate-700 shadow-md backdrop-blur transition hover:border-slate-400 hover:bg-white"
            >
                <LogOut size={14} /> Đăng xuất nhanh
            </button>

            <div className="mx-auto flex w-full max-w-7xl flex-col gap-5">
                <Dashboard
                    userName={userName}
                    currentRank={currentRank}
                    currentXP={currentXP}
                    rankProgress={rankProgress}
                    streakDays={streakDays}
                    onLogout={handleLogout}
                />

                <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
                    <Sidebar
                        chapters={effectiveChapters}
                        completedChapters={completedChapters}
                        selectedChapterId={selectedChapterId}
                        onSelectChapter={setSelectedChapterId}
                    />

                    <main>
                        <div className="space-y-5">
                            {selectedChapter ? (
                                <ChapterTabs chapter={selectedChapter} />
                            ) : (
                                <section className="rounded-2xl border border-slate-200 bg-white/90 p-6 text-sm text-slate-600">
                                    Chưa có chapter khả dụng. Hãy thử đăng xuất và đăng nhập lại.
                                </section>
                            )}
                            <PracticeAnalytics />
                        </div>
                    </main>
                </div>
            </div>

            <DailyChallengeModal onLogout={handleLogout} />
        </div>
    );
};

export default App;
