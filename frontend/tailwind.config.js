/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class', // the "dark" class on <html> switches the theme
  theme: {
    extend: {
      colors: {
        // Dark charcoal used for the sidebar and dark-mode surfaces
        ink: {
          950: '#0f1014',
          900: '#16171d',
          800: '#1d1f27',
          700: '#262932',
          600: '#34384a',
        },
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
