/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        studio: {
          bg: '#09090b',
          panel: '#111114',
          surface: '#18181c',
          border: 'rgba(255,255,255,0.08)',
        },
      },
      keyframes: {
        'pulse-cue': {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(251, 146, 60, 0.45)', transform: 'translateY(0)' },
          '50%': { boxShadow: '0 0 0 8px rgba(251, 146, 60, 0)', transform: 'translateY(-1px)' },
        },
        'fade-up': {
          '0%': { opacity: '0', transform: 'translateY(10px) scale(0.98)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        'shimmer': {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      animation: {
        'pulse-cue': 'pulse-cue 2.2s ease-in-out infinite',
        'fade-up': 'fade-up 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'shimmer': 'shimmer 2.4s linear infinite',
      },
    },
  },
  plugins: [],
};
