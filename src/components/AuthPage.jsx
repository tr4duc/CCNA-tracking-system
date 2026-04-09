import { LockKeyhole, LogIn, ShieldPlus, UserRound } from 'lucide-react';
import { useState } from 'react';

const AuthPage = ({ onLogin, onRegister }) => {
    const [activeTab, setActiveTab] = useState('login');
    const [form, setForm] = useState({
        name: '',
        email: '',
        password: '',
        confirmPassword: '',
    });
    const [error, setError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const updateField = (field, value) => {
        setForm((prev) => ({ ...prev, [field]: value }));
    };

    const resetSensitiveFields = () => {
        setForm((prev) => ({
            ...prev,
            password: '',
            confirmPassword: '',
        }));
    };

    const validate = () => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!form.email || !emailRegex.test(form.email)) {
            return 'Vui lòng nhập email hợp lệ.';
        }

        if (!form.password || form.password.length < 6) {
            return 'Mật khẩu cần tối thiểu 6 ký tự.';
        }

        if (activeTab === 'register') {
            if (!form.name.trim()) {
                return 'Vui lòng nhập tên hiển thị.';
            }

            if (form.password !== form.confirmPassword) {
                return 'Mật khẩu xác nhận chưa khớp.';
            }
        }

        return '';
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError('');

        const validationMessage = validate();
        if (validationMessage) {
            setError(validationMessage);
            return;
        }

        setIsSubmitting(true);

        try {
            if (activeTab === 'login') {
                await onLogin({ email: form.email, password: form.password });
            } else {
                await onRegister({ name: form.name, email: form.email, password: form.password });
            }
        } catch (submitError) {
            setError(submitError?.message || 'Đã có lỗi xảy ra, vui lòng thử lại.');
            resetSensitiveFields();
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="network-shell min-h-screen px-4 py-8 md:px-6">
            <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[1.1fr_1fr]">
                <section className="relative overflow-hidden rounded-3xl border border-slate-200 bg-gradient-to-br from-navy via-steel to-signal p-7 text-white shadow-xl shadow-slate-400/40">
                    <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-cyan/25 blur-3xl" />
                    <div className="relative z-10">
                        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-cyan-200">CCNA Learning Tracker</p>
                        <h1 className="mt-3 font-display text-4xl leading-tight md:text-5xl">Build Your Network Career Path</h1>
                        <p className="mt-4 max-w-xl text-slate-200">
                            Đăng nhập để tiếp tục hành trình CCNA, lưu tiến độ theo từng tài khoản và theo dõi rank, streak, XP của riêng bạn.
                        </p>

                        <div className="mt-8 grid gap-3 text-sm md:grid-cols-2">
                            <div className="rounded-xl border border-white/20 bg-white/10 p-3">
                                <p className="font-semibold text-cyan-100">Progress theo tài khoản</p>
                                <p className="mt-1 text-slate-200">Mỗi user có dữ liệu học và thành tích độc lập.</p>
                            </div>
                            <div className="rounded-xl border border-white/20 bg-white/10 p-3">
                                <p className="font-semibold text-cyan-100">Daily Challenge</p>
                                <p className="mt-1 text-slate-200">Giữ streak học mỗi ngày để tăng rank nhanh hơn.</p>
                            </div>
                        </div>
                    </div>
                </section>

                <section className="rounded-3xl border border-slate-200 bg-white/90 p-6 shadow-xl shadow-slate-300/35 backdrop-blur md:p-7">
                    <div className="flex items-center gap-2">
                        <UserRound size={18} className="text-signal" />
                        <h2 className="font-display text-2xl text-navy">Tài khoản học viên</h2>
                    </div>

                    <div className="mt-5 flex gap-2 rounded-xl bg-slate-100 p-1">
                        <button
                            type="button"
                            onClick={() => {
                                setActiveTab('login');
                                setError('');
                            }}
                            className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition ${activeTab === 'login' ? 'bg-white text-navy shadow-sm' : 'text-slate-600 hover:text-slate-800'
                                }`}
                        >
                            Đăng nhập
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setActiveTab('register');
                                setError('');
                            }}
                            className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition ${activeTab === 'register' ? 'bg-white text-navy shadow-sm' : 'text-slate-600 hover:text-slate-800'
                                }`}
                        >
                            Đăng ký
                        </button>
                    </div>

                    <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                        {activeTab === 'register' && (
                            <label className="block">
                                <span className="mb-1 block text-sm font-semibold text-slate-700">Tên hiển thị</span>
                                <input
                                    type="text"
                                    value={form.name}
                                    onChange={(event) => updateField('name', event.target.value)}
                                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-signal focus:ring-2 focus:ring-signal/20"
                                    placeholder="Ví dụ: Nguyen Van A"
                                />
                            </label>
                        )}

                        <label className="block">
                            <span className="mb-1 block text-sm font-semibold text-slate-700">Email</span>
                            <input
                                type="email"
                                value={form.email}
                                onChange={(event) => updateField('email', event.target.value)}
                                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-signal focus:ring-2 focus:ring-signal/20"
                                placeholder="you@example.com"
                            />
                        </label>

                        <label className="block">
                            <span className="mb-1 block text-sm font-semibold text-slate-700">Mật khẩu</span>
                            <div className="relative">
                                <LockKeyhole size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                <input
                                    type="password"
                                    value={form.password}
                                    onChange={(event) => updateField('password', event.target.value)}
                                    className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-signal focus:ring-2 focus:ring-signal/20"
                                    placeholder="••••••••"
                                />
                            </div>
                        </label>

                        {activeTab === 'register' && (
                            <label className="block">
                                <span className="mb-1 block text-sm font-semibold text-slate-700">Xác nhận mật khẩu</span>
                                <input
                                    type="password"
                                    value={form.confirmPassword}
                                    onChange={(event) => updateField('confirmPassword', event.target.value)}
                                    className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-signal focus:ring-2 focus:ring-signal/20"
                                    placeholder="Nhập lại mật khẩu"
                                />
                            </label>
                        )}

                        {error && <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700">{error}</p>}

                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-navy px-4 py-2.5 font-semibold text-white transition hover:bg-steel disabled:cursor-not-allowed disabled:opacity-65"
                        >
                            {activeTab === 'login' ? <LogIn size={16} /> : <ShieldPlus size={16} />}
                            {isSubmitting ? 'Đang xử lý...' : activeTab === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'}
                        </button>
                    </form>
                </section>
            </div>
        </div>
    );
};

export default AuthPage;
