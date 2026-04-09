/** @type {import('tailwindcss').Config} */
export default {
    content: ['./index.html', './src/**/*.{js,jsx}'],
    theme: {
        extend: {
            colors: {
                navy: '#071527',
                steel: '#112946',
                signal: '#1d4ed8',
                cyan: '#06b6d4',
                cloud: '#f8fafc',
            },
            fontFamily: {
                display: ['Space Grotesk', 'sans-serif'],
                body: ['Manrope', 'sans-serif'],
            },
            keyframes: {
                pulseGlow: {
                    '0%, 100%': { boxShadow: '0 0 0 rgba(6, 182, 212, 0.35)' },
                    '50%': { boxShadow: '0 0 22px rgba(6, 182, 212, 0.65)' },
                },
                riseIn: {
                    from: { transform: 'translateY(18px)', opacity: '0' },
                    to: { transform: 'translateY(0)', opacity: '1' },
                },
            },
            animation: {
                pulseGlow: 'pulseGlow 2.2s ease-in-out infinite',
                riseIn: 'riseIn 420ms ease-out both',
            },
            backgroundImage: {
                grid: 'linear-gradient(rgba(148, 163, 184, 0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(148, 163, 184, 0.08) 1px, transparent 1px)',
            },
            backgroundSize: {
                grid: '32px 32px',
            },
        },
    },
    plugins: [],
};
