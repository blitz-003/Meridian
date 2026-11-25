import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#1e232c',
        blue: {
          DEFAULT: '#1c69d4',
          hover: '#2a7ae8',
          dark: '#154f9f',
          tint: '#e8f0fc',
          light: '#6aa5ee'
        },
        ink: {
          DEFAULT: '#4a5362',
          soft: '#5a6475',
          muted: '#6f7a8b',
          dark: '#b4bcc8'
        },
        line: '#e1e5eb',
        canvas: '#f4f6f9',
        surface: '#ffffff',
        orange: '#f28c28'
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
