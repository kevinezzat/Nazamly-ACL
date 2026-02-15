/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        // Minimal set: brand + detail only (user requested no fallbacks)
        brand: ['"Cabinet Grotesk"', 'Inter'],
      },
      colors: {
        // Brand palette for Nazamy
        brand: {
          bg: '#0D1024', // primary background (very dark navy)
          footer: '#3C3C8D', // footer background
          accentFrom: '#8A2BE2', // gradient start (purple)
          accentTo: '#4169E1', // gradient end (royal blue)
        },
        // Legacy palette (kept for compatibility)
        primary: {
          DEFAULT: '#8B5CF6',
          50: '#F5F3FF',
          100: '#EDE9FE',
          200: '#DDD6FE',
          300: '#C4B5FD',
          400: '#A78BFA',
          500: '#8B5CF6',
          600: '#7C3AED',
          700: '#6D28D9',
          800: '#5B21B6',
          900: '#4C1D95',
        },
        secondary: {
          DEFAULT: '#EC4899',
          50: '#FCE7F3',
          100: '#FBCFE8',
          200: '#F9A8D4',
          300: '#F472B6',
          400: '#EC4899',
          500: '#DB2777',
          600: '#BE185D',
          700: '#9D174D',
          800: '#831843',
          900: '#701A3A',
        },
        // Theme variables
        theme: {
          bg: 'var(--bg-main)',
          text: 'var(--text-main)',
          card: 'var(--card-bg)',
          border: 'var(--border-color)',
          muted: 'var(--text-muted)',
          glass: 'var(--glass-bg)',
          'glass-border': 'var(--glass-border)',
          input: 'var(--input-bg)',
        },
      },
      animation: {
        'blob': 'blob 7s infinite',
        'float': 'float 6s ease-in-out infinite',
        'glow': 'glow 2s ease-in-out infinite',
      },
      keyframes: {
        blob: {
          '0%': {
            transform: 'translate(0px, 0px) scale(1)',
          },
          '33%': {
            transform: 'translate(30px, -50px) scale(1.1)',
          },
          '66%': {
            transform: 'translate(-20px, 20px) scale(0.9)',
          },
          '100%': {
            transform: 'translate(0px, 0px) scale(1)',
          },
        },
        float: {
          '0%, 100%': {
            transform: 'translateY(0px)',
          },
          '50%': {
            transform: 'translateY(-20px)',
          },
        },
        glow: {
          '0%, 100%': {
            opacity: '1',
          },
          '50%': {
            opacity: '0.5',
          },
        },
      },
      backdropBlur: {
        xs: '2px',
      },
    },
  },
  plugins: [],
}