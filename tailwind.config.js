/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: '#1D1D1F',
          soft: '#424245',
          muted: '#6E6E73',
          faint: '#59595E',
        },
        paper: {
          DEFAULT: '#FFFFFF',
          soft: '#F5F5F7',
          line: '#E5E5EA',
        },
        gold: {
          DEFAULT: '#7D5E2B',
          hover: '#6A4F23',
          light: '#D4BC8E',
          soft: '#F6F1E7',
        },
        night: '#0B0B0D',
      },
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', '"SF Pro Display"', '"Noto Sans Devanagari"', 'sans-serif'],
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
      },
      letterSpacing: {
        tightest: '-0.035em',
      },
    },
  },
  plugins: [],
};
