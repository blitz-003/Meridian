import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg)',
        blue: {
          DEFAULT: 'var(--blue)',
          hover: 'var(--blue-h)',
          dark: 'var(--blue-d)',
          d: 'var(--blue-d)',
          tint: 'var(--blue-t)',
          t: 'var(--blue-t)',
          light: 'var(--blue-l)'
        },
        ink: {
          DEFAULT: 'var(--ink)',
          soft: 'var(--ink-soft)',
          muted: 'var(--muted)',
          dark: 'var(--muted-d)'
        },
        line: {
          DEFAULT: 'var(--line)',
          strong: 'var(--line-strong)'
        },
        canvas: 'var(--canvas)',
        surface: 'var(--surface)',
        orange: 'var(--orange)'
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif']
      },
      borderRadius: {
        card: '20px',
        panel: '32px',
        option: '14px',
        stat: '8px'
      },
      boxShadow: {
        card: '0 0 0 1px rgba(74,83,98,.05), 0 4px 12px rgba(74,83,98,.07), 0 12px 28px rgba(74,83,98,.09)',
        glass: '0 8px 32px rgba(74,83,98,.18), 0 2px 8px rgba(74,83,98,.1)',
        overlay: '0 30px 60px -24px rgba(24,28,36,.5)',
        stat: '0 -8px 24px rgba(242,140,40,.3), 0 8px 24px rgba(242,140,40,.3)'
      },
      transitionTimingFunction: {
        brand: 'cubic-bezier(.22,1,.36,1)'
      }
    }
  },
  plugins: []
};

export default config;
