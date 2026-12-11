/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ['class'],
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        background: '#F7F8FA',
        card: '#FFFFFF',
        foreground: '#171717',
        secondary: '#71717A',
        gold: {
          50: '#FDFBF7',
          100: '#FAF5E8',
          200: '#F4E8C7',
          300: '#ECCFA0',
          400: '#E2B86A',
          500: '#D4AF37', // Traditional Gold
          600: '#B8860B', // Primary Dark Goldenrod Accent
          700: '#946B08',
          800: '#75540B',
          900: '#62450D',
        },
        border: '#E5E7EB',
        success: '#16A34A',
        danger: '#DC2626',
        warning: '#D97706',
        info: '#2563EB',
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        subtle: '0 1px 3px rgba(0,0,0,0.04), 0 1px 2px rgba(0,0,0,0.02)',
        card: '0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -1px rgba(0, 0, 0, 0.03)',
        gold: '0 4px 14px 0 rgba(184, 134, 11, 0.25)',
      },
    },
  },
  plugins: [],
};
