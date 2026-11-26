/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        tender: {
          dark: '#0a332d',
          darker: '#062420',
          sage: '#e2f0ea',
          sageHover: '#d1e6dc',
          mint: '#C6EBC5',
          mintBorder: '#a3d1a2',
          green: '#15803d',
          greenHover: '#166534',
          textDark: '#173d34',
        },
        navy: {
          50: '#f0f4f8',
          100: '#d9e2ec',
          200: '#bcccdc',
          300: '#9fb3c8',
          400: '#829ab1',
          500: '#627d98',
          600: '#486581',
          700: '#334e68',
          800: '#1e3a5f',
          900: '#0a332d',
          950: '#062420',
        },
      },
    },
  },
  plugins: [],
}
