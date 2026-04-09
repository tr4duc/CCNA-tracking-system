import { CircleAlert, Flame, LogOut, Trophy } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { saveQuizAttempt } from '../auth';
import useLearningStore from '../store';

const DailyChallengeModal = ({ onLogout }) => {
    const dailyChallenge = useLearningStore((state) => state.dailyChallenge);
    const answerDailyQuestion = useLearningStore((state) => state.answerDailyQuestion);
    const closeDailyChallenge = useLearningStore((state) => state.closeDailyChallenge);
    const resetDailyAttemptState = useLearningStore((state) => state.resetDailyAttemptState);
    const completedChapters = useLearningStore((state) => state.completedChapters);
    const questionStartAtRef = useRef(Date.now());

    useEffect(() => {
        questionStartAtRef.current = Date.now();
    }, [dailyChallenge.currentIndex, dailyChallenge.isOpen]);

    if (!dailyChallenge.isOpen) {
        return null;
    }

    const currentQuestion = dailyChallenge.questions[dailyChallenge.currentIndex];

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4"
            onClick={closeDailyChallenge}
            role="presentation"
        >
            <div
                className="w-full max-w-2xl animate-riseIn rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
                onClick={(event) => event.stopPropagation()}
                role="dialog"
                aria-modal="true"
            >
                <div className="flex items-center justify-between gap-2">
                    <h2 className="flex items-center gap-2 font-display text-2xl text-navy">
                        <Flame className="text-amber-500" /> Daily Challenge
                    </h2>
                    <div className="flex items-center gap-2">
                        {!dailyChallenge.isCompleted && (
                            <p className="text-sm font-semibold text-slate-600">
                                {dailyChallenge.questions.length > 0
                                    ? `Câu ${dailyChallenge.currentIndex + 1}/${dailyChallenge.questions.length}`
                                    : 'Chưa có câu hỏi'}
                            </p>
                        )}
                        <button
                            type="button"
                            onClick={onLogout}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50"
                        >
                            <LogOut size={14} /> Đăng xuất
                        </button>
                    </div>
                </div>

                {completedChapters.length === 0 || dailyChallenge.questions.length === 0 ? (
                    <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                        Chưa có chapter nào trong danh sách Completed, hãy hoàn thành ít nhất một chapter để mở Daily Challenge.
                    </div>
                ) : null}

                {currentQuestion && !dailyChallenge.isCompleted && (
                    <div className="mt-4 space-y-4">
                        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                            <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">{currentQuestion.chapterTitle}</p>
                            <p className="mt-2 text-base font-bold text-navy">{currentQuestion.question}</p>
                        </div>

                        <div className="space-y-3">
                            {currentQuestion.options.map((option, index) => (
                                <button
                                    key={option}
                                    type="button"
                                    onClick={() => {
                                        const isCorrect = index === currentQuestion.correctOption;
                                        const timeSpentMs = Date.now() - questionStartAtRef.current;

                                        void saveQuizAttempt({
                                            chapterId: currentQuestion.chapterId,
                                            chapterTitle: currentQuestion.chapterTitle,
                                            questionId: currentQuestion.id,
                                            isCorrect,
                                            selectedOption: index,
                                            correctOption: currentQuestion.correctOption,
                                            xpAwarded: 0,
                                            timeSpentMs,
                                            mode: 'daily-challenge',
                                        }).catch(() => {
                                            // Silent fail to keep challenge flow smooth when network is unstable.
                                        });

                                        answerDailyQuestion(index);
                                        questionStartAtRef.current = Date.now();
                                        setTimeout(() => resetDailyAttemptState(), 220);
                                    }}
                                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-left font-medium text-slate-700 transition hover:border-signal hover:bg-blue-50"
                                >
                                    {option}
                                </button>
                            ))}
                        </div>

                        {dailyChallenge.hasWrongAttempt && (
                            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm font-medium text-rose-700">
                                <p className="flex items-center gap-2">
                                    <CircleAlert size={16} /> Sai rồi, hãy chọn lại. Daily XP hôm nay sẽ còn một nửa.
                                </p>
                            </div>
                        )}
                    </div>
                )}

                {dailyChallenge.isCompleted && (
                    <div className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-800">
                        <p className="flex items-center gap-2 text-lg font-bold">
                            <Trophy size={20} /> Hoàn thành Daily Challenge
                        </p>
                        <p className="mt-1 text-sm">Bạn nhận {dailyChallenge.earnedXP} XP và streak hôm nay đã được cộng.</p>
                    </div>
                )}

                <div className="mt-5 flex justify-end">
                    <button
                        type="button"
                        onClick={closeDailyChallenge}
                        className="rounded-xl bg-navy px-4 py-2 font-semibold text-white transition hover:bg-steel"
                    >
                        {dailyChallenge.isCompleted ? 'Đóng' : 'Làm sau'}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default DailyChallengeModal;
