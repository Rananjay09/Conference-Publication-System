/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      colors: {
        navy: {
          50: '#f3f6fb',
          100: '#e8eef7',
          200: '#c9d7eb',
          600: '#2b579a',
          700: '#1e4278',
          800: '#16325c',
          900: '#0f2342',
          950: '#0a1628',
        },
      },
    },
  },
  plugins: [],
};
