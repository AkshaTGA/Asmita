/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        asmita: {
          navy: '#070b14',
          charcoal: '#0e1726',
          slate: '#1e293b',
          cyan: '#06b6d4',
          accent: '#38bdf8',
          light: '#f8fafc',
        },
        pancha: {
          navy: '#0B132B',
          charcoal: '#1C2541',
          slate: '#3A506B',
          silver: '#5BC0BE',
          light: '#F8FAFC',
        },
        element: {
          earth: {
            DEFAULT: '#15803D',
            light: '#DCFCE7',
            dark: '#14532D',
            accent: '#166534',
          },
          water: {
            DEFAULT: '#0284C7',
            light: '#E0F2FE',
            dark: '#0369A1',
            accent: '#0D9488',
          },
          fire: {
            DEFAULT: '#EA580C',
            light: '#FFEDD5',
            dark: '#C2410C',
            accent: '#DC2626',
          },
          air: {
            DEFAULT: '#0284C7',
            light: '#F0F9FF',
            dark: '#0369A1',
            silver: '#94A3B8',
          },
          ether: {
            DEFAULT: '#6366F1',
            light: '#EEF2FF',
            dark: '#4338CA',
            accent: '#7C3AED',
          },
        },
      },
      fontFamily: {
        heading: ['Inter', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
