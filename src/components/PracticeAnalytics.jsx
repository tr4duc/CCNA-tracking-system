import { Activity, BarChart3, Timer, Target } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { getAttemptSummary } from '../auth';

const formatSeconds = (ms) => {
    if (!ms || ms <= 0) {
        return '0s';
    }

    const seconds = Math.round(ms / 1000);
    if (seconds < 60) {
        return `${seconds}s`;
    }

    const mins = Math.floor(seconds / 60);
    const remain = seconds % 60;
    return `${mins}m ${remain}s`;
};

const PracticeAnalytics = () => {
    const [summary, setSummary] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState('');

    const loadSummary = async () => {
        setError('');

        try {
            const data = await getAttemptSummary();
            setSummary(data);
        } catch (loadError) {
            setError(loadError?.message || 'Không thể tải thống kê luyện tập.');
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        void loadSummary();

        const onAttemptSaved = () => {
            void loadSummary();
        };

        window.addEventListener('ccna-attempt-saved', onAttemptSaved);

        const timer = setInterval(() => {
            void loadSummary();
        }, 30000);

        return () => {
            window.removeEventListener('ccna-attempt-saved', onAttemptSaved);
            clearInterval(timer);
        };
    }, []);

    const chapterRows = useMemo(() => {
        if (!summary?.byChapter) {
            return [];
        }

        return [...summary.byChapter].sort((a, b) => a.accuracy - b.accuracy || b.attempts - a.attempts);
    }, [summary]);

    const avgTimeMs = summary?.totalAttempts ? Math.round(summary.totalTimeMs / summary.totalAttempts) : 0;

    return (
        <section className="rounded-2xl border border-slate-200 bg-white/90 p-5 shadow-md shadow-slate-300/30 backdrop-blur">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Practice Analytics</p>
                    <h3 className="font-display text-xl text-navy">Hiệu suất luyện tập</h3>
                </div>

                <button
                    type="button"
                    onClick={() => {
                        setIsLoading(true);
                        void loadSummary();
                    }}
                    className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
                >
                    Làm mới
                </button>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-slate-500">
                        <Activity size={14} /> Total Attempts
                    </p>
                    <p className="mt-1 text-2xl font-extrabold text-navy">{summary?.totalAttempts || 0}</p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-slate-500">
                        <Target size={14} /> Accuracy
                    </p>
                    <p className="mt-1 text-2xl font-extrabold text-emerald-600">{summary?.accuracy || 0}%</p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-slate-500">
                        <BarChart3 size={14} /> Correct
                    </p>
                    <p className="mt-1 text-2xl font-extrabold text-signal">{summary?.correctAttempts || 0}</p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-slate-500">
                        <Timer size={14} /> Avg Time
                    </p>
                    <p className="mt-1 text-2xl font-extrabold text-amber-600">{formatSeconds(avgTimeMs)}</p>
                </div>
            </div>

            {isLoading && <p className="mt-4 text-sm text-slate-500">Đang tải thống kê...</p>}
            {error && <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}

            {!isLoading && !error && chapterRows.length === 0 && (
                <p className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600">
                    Chưa có dữ liệu attempt, hãy làm quiz để hệ thống bắt đầu phân tích.
                </p>
            )}

            {!isLoading && !error && chapterRows.length > 0 && (
                <div className="mt-5 space-y-3">
                    {chapterRows.map((row) => (
                        <div key={row.chapterId} className="rounded-xl border border-slate-200 bg-white p-3">
                            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                <p className="text-sm font-semibold text-navy">{row.chapterTitle}</p>
                                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                    {row.correct}/{row.attempts} đúng • {formatSeconds(row.totalTimeMs)}
                                </p>
                            </div>

                            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                                <div
                                    className={`h-full rounded-full ${row.accuracy >= 80
                                        ? 'bg-emerald-500'
                                        : row.accuracy >= 60
                                            ? 'bg-amber-500'
                                            : 'bg-rose-500'
                                        }`}
                                    style={{ width: `${Math.max(5, row.accuracy)}%` }}
                                />
                            </div>

                            <p className="mt-2 text-xs font-semibold text-slate-600">Accuracy: {row.accuracy}%</p>
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
};

export default PracticeAnalytics;
