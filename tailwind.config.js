/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Boriif Tech brand palette
        ink: {
          950: '#0B1526',
          900: '#101D35', // primary background
          850: '#152847',
          800: '#1B3055',
          750: '#203862',
          700: '#243C66',
          600: '#2E4A7D',
        },
        brand: {
          50: '#EAF1FF',
          300: '#8FB4FF',
          400: '#3D82FF',
          500: '#1769FF', // primary accent
          600: '#0E51D6',
          700: '#0A3EA6',
        },
        ice: {
          300: '#7DD3FC',
          400: '#38BDF8', // cyan / ice-blue supporting accent
          500: '#22D3EE',
        },
        danger: {
          400: '#F87171',
          500: '#EF4444',
          600: '#DC2626',
        },
        success: {
          400: '#4ADE80',
          500: '#22C55E',
        },
      },
      fontFamily: {
        sans: ['Inter', 'Segoe UI', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        panel: '0 1px 3px rgba(0,0,0,0.35), 0 8px 24px rgba(0,0,0,0.25)',
      },
    },
  },
  plugins: [],
};
