/** @type {import('tailwindcss').Config} */
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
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
        card: '0 1px 2px rgb(0 0 0 / 0.04), 0 0 0 1px rgb(var(--line) / 1)',
        pop: '0 8px 24px -6px rgb(0 0 0 / 0.16), 0 0 0 1px rgb(var(--line) / 1)',
        focus: '0 0 0 3px rgb(var(--accent) / 0.25)',
      },
      keyframes: {
        shimmer: { from: { backgroundPosition: '-200% 0' }, to: { backgroundPosition: '200% 0' } },
        marquee: { from: { transform: 'translateX(0)' }, to: { transform: 'translateX(-50%)' } },
        float: { '0%,100%': { transform: 'translateY(0)' }, '50%': { transform: 'translateY(-8px)' } },
      },
      animation: {
        shimmer: 'shimmer 1.4s linear infinite',
        marquee: 'marquee 40s linear infinite',
        float: 'float 6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
