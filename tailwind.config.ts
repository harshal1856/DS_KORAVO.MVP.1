import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: '#0D0F12',
          900: '#13161C',
          800: '#1A1D26',
          700: '#222633',
          600: '#2C3040',
          500: '#373C4D',
        },
        verd: {
          DEFAULT: '#2DD4A0',
          dim: '#1A7A5C',
          glow: 'rgba(45, 212, 160, 0.12)',
          border: 'rgba(45, 212, 160, 0.25)',
        },
        amber: {
          DEFAULT: '#F0A500',
          bright: '#FFBF33',
          glow: 'rgba(240, 165, 0, 0.12)',
          border: 'rgba(240, 165, 0, 0.3)',
        },
        cream: {
          DEFAULT: '#F2EDDF',
          dim: 'rgba(242, 237, 223, 0.6)',
          muted: 'rgba(242, 237, 223, 0.3)',
        },
        signal: {
          red: '#F0524F',
          'red-glow': 'rgba(240, 82, 79, 0.15)',
          blue: '#5B9CF6',
          purple: '#B57BFF',
        },
      },
      fontFamily: {
        serif: ['Instrument Serif', 'Georgia', 'serif'],
        mono: ['Geist Mono', 'Courier New', 'monospace'],
        sans: ['Satoshi', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        sm: '6px',
        md: '10px',
        lg: '16px',
        xl: '24px',
      },
      transitionTimingFunction: {
        snap: 'cubic-bezier(0.19, 1, 0.22, 1)',
        spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      },
      keyframes: {
        pulse: {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.35', transform: 'scale(0.65)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        'cursor-blink': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0' },
        },
      },
      animation: {
        pulse: 'pulse 2s ease-in-out infinite',
        'pulse-fast': 'pulse 1s ease-in-out infinite',
        shimmer: 'shimmer 1.8s infinite',
        'cursor-blink': 'cursor-blink 0.8s step-end infinite',
      },
    },
  },
  plugins: [],
};

export default config;
