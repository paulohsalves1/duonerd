/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: {
          primary: '#0D1318',
          card: '#19232C',
          elevated: '#222F3B'
        },
        brand: {
          lime: '#9BE529',
          limeDark: '#7BBF17',
          gold: '#F5B82E',
          cyan: '#29B6F6'
        }
      }
    }
  },
  plugins: []
};
