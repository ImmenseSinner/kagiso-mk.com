/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: '#0a2540', light: '#102a4c' },
        brand: { DEFAULT: '#1565ff', dark: '#0b4fd6', light: '#eaf1ff' },
        teal: { DEFAULT: '#00b3a4' },
      },
      fontFamily: {
        sans: ['"Segoe UI"', 'Roboto', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
