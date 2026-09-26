/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Poppins', 'var(--font-poppins)', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        poppins: ['Poppins', 'sans-serif'],
      },
      colors: {
        brand: {
          blueDeep: '#00507C',
          blueLight: '#0093E5',
          orangeSoft: '#FF9446',
          orangeVibrant: '#FF6B00',
        },
      },
    },
  },
  plugins: [],
};
