import { CheckCircle2, Circle } from 'lucide-react';

const Sidebar = ({ chapters, completedChapters, selectedChapterId, onSelectChapter }) => {
    return (
        <aside className="rounded-2xl border border-slate-200 bg-white/90 p-4 shadow-md shadow-slate-300/30 backdrop-blur">
            <h2 className="mb-3 font-display text-lg text-navy">Volume 1 Chapters</h2>
            <nav className="space-y-2">
                {chapters.map((chapter) => {
                    const isCompleted = completedChapters.includes(chapter.id);
                    const isSelected = selectedChapterId === chapter.id;
                    const isLocked = chapter.unlocked === false;

                    return (
                        <button
                            key={chapter.id}
                            type="button"
                            onClick={() => onSelectChapter(chapter.id)}
                            disabled={isLocked}
                            className={`w-full rounded-xl border px-3 py-3 text-left transition ${isSelected
                                ? 'border-signal bg-signal/10 text-navy'
                                : 'border-slate-200 bg-slate-50/80 text-slate-700 hover:border-slate-300 hover:bg-white'
                                }`}
                        >
                            <div className="flex items-start gap-3">
                                <div className="mt-0.5">
                                    {isCompleted ? (
                                        <CheckCircle2 size={18} className="text-emerald-500" />
                                    ) : (
                                        <Circle size={18} className="text-slate-400" />
                                    )}
                                </div>
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">{chapter.id}</p>
                                    <p className="text-sm font-semibold leading-snug">{chapter.title}</p>
                                    {isLocked && <p className="mt-1 text-xs font-semibold text-amber-600">Locked: hoàn thành chapter trước để mở khóa</p>}
                                </div>
                            </div>
                        </button>
                    );
                })}
            </nav>
        </aside>
    );
};

export default Sidebar;
