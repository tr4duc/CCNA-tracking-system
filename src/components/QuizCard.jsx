import { CircleCheckBig, CircleX, MoveRight } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { saveQuizAttempt } from '../auth';
import useLearningStore from '../store';

const QuizCard = ({ chapter }) => {
    const addXP = useLearningStore((state) => state.addXP);
    const completeChapter = useLearningStore((state) => state.completeChapter);
    const completedChapters = useLearningStore((state) => state.completedChapters);

    const [currentIndex, setCurrentIndex] = useState(0);
    const [selectedOption, setSelectedOption] = useState(null);
    const [isAnswered, setIsAnswered] = useState(false);
    const [correctCount, setCorrectCount] = useState(0);
    const [answeredQuestionIds, setAnsweredQuestionIds] = useState([]);
    const [justCompleted, setJustCompleted] = useState(false);
    const questionStartAtRef = useRef(Date.now());

    const quiz = chapter.quizzes[currentIndex];
    const isChapterFinished = currentIndex >= chapter.quizzes.length;
    const isAlreadyCompleted = completedChapters.includes(chapter.id);

    const completionStats = useMemo(() => {
        if (!isChapterFinished) {
            return null;
        }

        return {
            total: chapter.quizzes.length,
            correct: correctCount,
            score: Math.round((correctCount / chapter.quizzes.length) * 100),
        };
    }, [chapter.quizzes.length, correctCount, isChapterFinished]);

    useEffect(() => {
        questionStartAtRef.current = Date.now();
    }, [chapter.id, currentIndex]);

    const handleAnswer = (optionIndex) => {
        if (isAnswered || !quiz) {
            return;
        }

        const isCorrect = optionIndex === quiz.correctOption;
        const timeSpentMs = Date.now() - questionStartAtRef.current;
        setSelectedOption(optionIndex);
        setIsAnswered(true);

        void saveQuizAttempt({
            chapterId: chapter.id,
            chapterTitle: chapter.title,
            questionId: quiz.id,
            isCorrect,
            selectedOption: optionIndex,
            correctOption: quiz.correctOption,
            xpAwarded: isCorrect ? quiz.xp : 0,
            timeSpentMs,
            mode: 'chapter-quiz',
        }).catch(() => {
            // Silent fail to keep quiz flow smooth when network is unstable.
        });

        if (isCorrect) {
            setCorrectCount((prev) => prev + 1);

            if (!answeredQuestionIds.includes(quiz.id)) {
                addXP(quiz.xp);
                setAnsweredQuestionIds((prev) => [...prev, quiz.id]);
            }
        }
    };

    const goNext = () => {
        if (!isAnswered) {
            return;
        }

        const isLastQuestion = currentIndex === chapter.quizzes.length - 1;

        if (isLastQuestion) {
            if (!isAlreadyCompleted) {
                completeChapter(chapter.id);
                addXP(40);
                setJustCompleted(true);
            }

            setCurrentIndex(chapter.quizzes.length);
            return;
        }

        setCurrentIndex((prev) => prev + 1);
        setSelectedOption(null);
        setIsAnswered(false);
    };

    const resetQuiz = () => {
        setCurrentIndex(0);
        setSelectedOption(null);
        setIsAnswered(false);
        setCorrectCount(0);
        setAnsweredQuestionIds([]);
        setJustCompleted(false);
    };

    if (isChapterFinished && completionStats) {
        return (
            <section className="animate-riseIn rounded-2xl border border-slate-200 bg-white p-6">
                <h3 className="font-display text-2xl text-navy">Hoàn thành chương</h3>
                <p className="mt-2 text-slate-600">
                    Bạn đúng {completionStats.correct}/{completionStats.total} câu ({completionStats.score}%).
                </p>
                {justCompleted && (
                    <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-emerald-700">
                        Chúc mừng! Chapter được đánh dấu Completed và bạn nhận thêm 40 XP bonus.
                    </div>
                )}
                <button
                    type="button"
                    onClick={resetQuiz}
                    className="mt-5 rounded-xl bg-signal px-4 py-2 font-semibold text-white transition hover:bg-blue-700"
                >
                    Làm lại Quiz
                </button>
            </section>
        );
    }

    return (
        <section className="animate-riseIn rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                    Câu {currentIndex + 1}/{chapter.quizzes.length}
                </p>
                <p className="text-sm font-semibold text-signal">+{quiz.xp} XP</p>
            </div>

            <h3 className="mt-3 text-lg font-bold text-navy md:text-xl">{quiz.question}</h3>

            <div className="mt-5 space-y-3">
                {quiz.options.map((option, optionIndex) => {
                    const isCorrect = optionIndex === quiz.correctOption;
                    const isSelected = selectedOption === optionIndex;

                    let styleClass = 'border-slate-200 hover:border-slate-300 bg-white';

                    if (isAnswered && isCorrect) {
                        styleClass = 'border-emerald-400 bg-emerald-50';
                    } else if (isAnswered && isSelected && !isCorrect) {
                        styleClass = 'border-rose-400 bg-rose-50';
                    }

                    return (
                        <button
                            key={option}
                            type="button"
                            disabled={isAnswered}
                            onClick={() => handleAnswer(optionIndex)}
                            className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition ${styleClass}`}
                        >
                            <span className="font-medium text-slate-700">{option}</span>
                            {isAnswered && isCorrect && <CircleCheckBig size={18} className="text-emerald-600" />}
                            {isAnswered && isSelected && !isCorrect && <CircleX size={18} className="text-rose-600" />}
                        </button>
                    );
                })}
            </div>

            {isAnswered && (
                <div className="mt-5 rounded-xl border border-cyan/20 bg-cyan/10 p-4">
                    <p className="text-sm font-semibold text-cyan-900">Giải thích</p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-700">{quiz.explanation}</p>

                    <button
                        type="button"
                        onClick={goNext}
                        className="mt-4 inline-flex items-center gap-2 rounded-xl bg-navy px-4 py-2 text-sm font-semibold text-white transition hover:bg-steel"
                    >
                        Câu tiếp theo <MoveRight size={16} />
                    </button>
                </div>
            )}
        </section>
    );
};

export default QuizCard;
