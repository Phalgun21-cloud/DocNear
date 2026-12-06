/** @type {import('tailwindcss').Config} */
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  darkMode: ['class', '[data-theme="dark"]'],
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      colors: {
        // Semantic tokens backed by CSS variables (see index.css) so every
        // class works in both light and dark themes.
        canvas: v('canvas'),
        panel: v('panel'),
        subtle: v('subtle'),
        line: { DEFAULT: v('line'), strong: v('line-strong') },
        fg: { DEFAULT: v('fg'), 2: v('fg-2') },
        muted: v('muted'),
        faint: v('faint'),
        accent: { DEFAULT: v('accent'), 2: v('accent-2'), fg: v('accent-fg'), soft: v('accent-soft'), text: v('accent-text') },
        success: { DEFAULT: v('success'), soft: v('success-soft'), text: v('success-text') },
        warning: { DEFAULT: v('warning'), soft: v('warning-soft'), text: v('warning-text') },
        danger: { DEFAULT: v('danger'), soft: v('danger-soft'), text: v('danger-text') },
        info: { DEFAULT: v('info'), soft: v('info-soft'), text: v('info-text') },
      },
      fontSize: {
        '2xs': ['11px', '16px'],
      },
      boxShadow: {
        xs: '0 1px 2px rgb(0 0 0 / 0.04)',
        card: '0 1px 2px rgb(16 24 40 / 0.04)',
        raised: '0 1px 2px rgb(16 24 40 / 0.04), 0 4px 12px -2px rgb(16 24 40 / 0.06)',
        pop: '0 12px 32px -8px rgb(16 24 40 / 0.18), 0 0 0 1px rgb(var(--line) / 1)',
        focus: '0 0 0 3px rgb(var(--accent) / 0.25)',
      },
      keyframes: {
        shimmer: { from: { backgroundPosition: '-200% 0' }, to: { backgroundPosition: '200% 0' } },
        float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-10px)' } },
        wave: { from: { transform: 'translateX(0)' }, to: { transform: 'translateX(-50%)' } },
        'spin-slow': { to: { transform: 'rotate(360deg)' } },
        'pulse-ring': { '0%': { transform: 'scale(0.9)', opacity: '0.7' }, '100%': { transform: 'scale(1.6)', opacity: '0' } },
        'aurora-1': { '0%,100%': { transform: 'translate3d(0,0,0) scale(1)' }, '33%': { transform: 'translate3d(8%,6%,0) scale(1.1)' }, '66%': { transform: 'translate3d(-6%,10%,0) scale(0.95)' } },
        'aurora-2': { '0%,100%': { transform: 'translate3d(0,0,0) scale(1)' }, '50%': { transform: 'translate3d(-12%,-8%,0) scale(1.15)' } },
        'aurora-3': { '0%,100%': { transform: 'translate3d(0,0,0) rotate(0deg)' }, '50%': { transform: 'translate3d(10%,-6%,0) rotate(25deg)' } },
        beam: { '0%': { transform: 'translateY(-120%)', opacity: '0' }, '10%': { opacity: '1' }, '90%': { opacity: '1' }, '100%': { transform: 'translateY(900%)', opacity: '0' } },
        'beam-x': { '0%': { transform: 'translateX(-120%)', opacity: '0' }, '10%': { opacity: '1' }, '90%': { opacity: '1' }, '100%': { transform: 'translateX(1400%)', opacity: '0' } },
        drift: { '0%,100%': { transform: 'translate3d(0,0,0) rotate(0deg)' }, '50%': { transform: 'translate3d(12px,-28px,0) rotate(18deg)' } },
        twinkle: { '0%,100%': { opacity: '0.15', transform: 'scale(0.8)' }, '50%': { opacity: '1', transform: 'scale(1.2)' } },
        ecg: { from: { strokeDashoffset: '1' }, to: { strokeDashoffset: '-1' } },
        'gradient-pan': { '0%,100%': { backgroundPosition: '0% 50%' }, '50%': { backgroundPosition: '100% 50%' } },
      },
      animation: {
        shimmer: 'shimmer 1.4s linear infinite',
        float: 'float 7s ease-in-out infinite',
        'float-slow': 'float 10s ease-in-out infinite',
        wave: 'wave 18s linear infinite',
        'wave-slow': 'wave 30s linear infinite',
        'spin-slow': 'spin-slow 40s linear infinite',
        'pulse-ring': 'pulse-ring 2.4s cubic-bezier(0.2,0.6,0.3,1) infinite',
        'aurora-1': 'aurora-1 22s ease-in-out infinite',
        'aurora-2': 'aurora-2 28s ease-in-out infinite',
        'aurora-3': 'aurora-3 34s ease-in-out infinite',
        beam: 'beam 7s linear infinite',
        'beam-x': 'beam-x 9s linear infinite',
        drift: 'drift 12s ease-in-out infinite',
        twinkle: 'twinkle 4s ease-in-out infinite',
        ecg: 'ecg 6s linear infinite',
        'gradient-pan': 'gradient-pan 14s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
