import { useState } from 'react';
import QuizCard from './QuizCard';

const ChapterTabs = ({ chapter }) => {
    const [activeTab, setActiveTab] = useState('summary');

    return (
        <div className="rounded-2xl border border-slate-200 bg-white/90 p-5 shadow-md shadow-slate-300/30 backdrop-blur">
            <div className="flex flex-wrap items-center gap-2">
                <button
                    type="button"
                    onClick={() => setActiveTab('summary')}
                    className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${activeTab === 'summary' ? 'bg-navy text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                >
                    Summary
                </button>
                <button
                    type="button"
                    onClick={() => setActiveTab('quiz')}
                    className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${activeTab === 'quiz' ? 'bg-navy text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                >
                    Quiz
                </button>
            </div>

            <div className="mt-4">
                {activeTab === 'summary' ? (
                    <section className="animate-riseIn rounded-2xl border border-slate-200 bg-slate-50 p-5">
                        <h3 className="font-display text-xl text-navy">{chapter.title}</h3>
                        <ul className="mt-4 space-y-3">
                            {chapter.summary.map((point) => (
                                <li key={point} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm leading-relaxed text-slate-700">
                                    {point}
                                </li>
                            ))}
                        </ul>
                    </section>
                ) : (
                    <QuizCard chapter={chapter} />
                )}
            </div>
        </div>
    );
};

export default ChapterTabs;
