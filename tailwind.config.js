import colors from 'tailwindcss/colors';

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        slate: {
          50: 'rgb(var(--vmq-slate-50) / <alpha-value>)',
          100: 'rgb(var(--vmq-slate-100) / <alpha-value>)',
          200: 'rgb(var(--vmq-slate-200) / <alpha-value>)',
          300: 'rgb(var(--vmq-slate-300) / <alpha-value>)',
          400: 'rgb(var(--vmq-slate-400) / <alpha-value>)',
          500: 'rgb(var(--vmq-slate-500) / <alpha-value>)',
          600: 'rgb(var(--vmq-slate-600) / <alpha-value>)',
          700: 'rgb(var(--vmq-slate-700) / <alpha-value>)',
          800: 'rgb(var(--vmq-slate-800) / <alpha-value>)',
          900: 'rgb(var(--vmq-slate-900) / <alpha-value>)',
          950: 'rgb(var(--vmq-slate-950) / <alpha-value>)',
        },
        cyan: {
          ...colors.cyan,
          300: 'rgb(var(--vmq-cyan-300) / <alpha-value>)',
          400: 'rgb(var(--vmq-cyan-400) / <alpha-value>)',
        },
        emerald: {
          ...colors.emerald,
          300: 'rgb(var(--vmq-emerald-300) / <alpha-value>)',
          400: 'rgb(var(--vmq-emerald-400) / <alpha-value>)',
        },
        amber: {
          ...colors.amber,
          300: 'rgb(var(--vmq-amber-300) / <alpha-value>)',
          400: 'rgb(var(--vmq-amber-400) / <alpha-value>)',
        },
        rose: {
          ...colors.rose,
          300: 'rgb(var(--vmq-rose-300) / <alpha-value>)',
          400: 'rgb(var(--vmq-rose-400) / <alpha-value>)',
        },
        indigo: {
          ...colors.indigo,
          300: 'rgb(var(--vmq-indigo-300) / <alpha-value>)',
          400: 'rgb(var(--vmq-indigo-400) / <alpha-value>)',
        },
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
