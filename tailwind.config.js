/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './apps/fe/src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './apps/fe/src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './apps/fe/src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Poppins', 'system-ui', 'sans-serif'],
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
