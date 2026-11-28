/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        vmq: {
          50: '#eefbfd',
          100: '#d4f3f9',
          200: '#aee6f3',
          300: '#76d3ea',
          400: '#37b6d9',
          500: '#1b99bf',
          600: '#197ba0',
          700: '#1b6382',
          800: '#1e526b',
          900: '#1d455b',
          950: '#0e2c3d',
        },
      },
    },
  },
  plugins: [],
};
