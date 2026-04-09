import { Flame, LogOut, ShieldCheck, Sparkles } from 'lucide-react';

const Dashboard = ({ userName, currentRank, currentXP, rankProgress, streakDays, onLogout }) => {
    return (
        <header className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white/90 p-5 shadow-lg shadow-slate-300/40 backdrop-blur">
            <div className="absolute inset-0 -z-10 bg-grid opacity-80" />
            <div className="absolute -right-20 -top-20 h-56 w-56 rounded-full bg-cyan/20 blur-3xl" />

            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div className="animate-riseIn">
                    <p className="text-sm font-semibold uppercase tracking-[0.22em] text-slate-500">CCNA Learning Tracker</p>
                    <h1 className="font-display text-2xl text-navy md:text-3xl">{userName}</h1>
                    <div className="mt-2 inline-flex items-center gap-2 rounded-full bg-signal/10 px-3 py-1 text-sm font-semibold text-signal">
                        <ShieldCheck size={16} />
                        {currentRank}
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3 md:flex md:items-center md:gap-4">
                    <div className="rounded-xl border border-slate-200 bg-white p-3">
                        <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">Total XP</p>
                        <p className="text-xl font-extrabold text-navy">{currentXP}</p>
                    </div>
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                        <p className="text-xs font-semibold uppercase tracking-widest text-amber-700">Streak</p>
                        <p className="flex items-center gap-1 text-xl font-extrabold text-amber-600">
                            <Flame size={18} /> {streakDays} ngày
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onLogout}
                        className="col-span-2 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 md:col-span-1"
                    >
                        <LogOut size={16} /> Đăng xuất
                    </button>
                </div>
            </div>

            <div className="mt-4 space-y-2">
                <div className="flex items-center justify-between text-sm font-medium text-slate-700">
                    <span>Tiến trình tới Rank kế tiếp</span>
                    {rankProgress.nextRank ? (
                        <span className="inline-flex items-center gap-1 text-slate-600">
                            <Sparkles size={14} /> {rankProgress.neededXP} XP tới {rankProgress.nextRank.name}
                        </span>
                    ) : (
                        <span>Đã đạt rank cao nhất</span>
                    )}
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                        className="h-full rounded-full bg-gradient-to-r from-signal to-cyan transition-all duration-500"
                        style={{ width: `${rankProgress.progress}%` }}
                    />
                </div>
            </div>
        </header>
    );
};

export default Dashboard;
