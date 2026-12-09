/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#F6F5F2',
        'canvas-light': '#F8F7F4',
        border: '#E6E4DD',
        ink: '#18181B',
        'ink-secondary': '#52525B',
        'ink-muted': '#71717A',
        accent: '#2563EB',
        'accent-light': '#DBEAFE',
        'status-green': '#16A34A',
        'status-green-bg': '#F0FDF4',
        'status-amber': '#D97706',
        'status-amber-bg': '#FFFBEB',
        'status-red': '#DC2626',
        'status-red-bg': '#FEF2F2',
        'status-blue': '#2563EB',
        'status-blue-bg': '#EFF6FF',
      },
      fontFamily: {
        sans: ['"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [require('@tailwindcss/forms')],
};
