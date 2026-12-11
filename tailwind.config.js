/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    colors: {
      transparent: 'transparent',
      current: 'currentColor',
      white: '#FFFFFF',
      navy: {
        DEFAULT: '#0C3165',
        light: '#1E4F8F',
        tint: '#E8EEF7',
      },
      accent: '#F09C41',
      body: '#334155',
    },
    extend: {
      fontFamily: {
        arabic: ['"IBM Plex Sans Arabic"', 'sans-serif'],
        sans: ['Inter', 'sans-serif'],
      },
      maxWidth: {
        content: '1200px',
        showcase: '1280px',
      },
    },
  },
  plugins: [],
};
