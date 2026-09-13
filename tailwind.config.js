/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        space: {
          950: '#020617',
          900: '#050b18',
          850: '#081024',
          800: '#0d1933',
          700: '#14254b',
        },
        cyan: {
          electric: '#00f0ff',
          glow: '#38bdf8',
        },
        radar: {
          green: '#10b981',
          amber: '#f59e0b',
          red: '#ef4444',
          violet: '#a855f7',
        }
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'spin-slow': 'spin 20s linear infinite',
      },
      boxShadow: {
        'cyan-glow': '0 0 25px -5px rgba(0, 240, 255, 0.3)',
        'red-glow': '0 0 25px -5px rgba(239, 68, 68, 0.4)',
        'amber-glow': '0 0 25px -5px rgba(245, 158, 11, 0.3)',
        'green-glow': '0 0 25px -5px rgba(16, 185, 129, 0.3)',
      }
    },
  },
  plugins: [],
}
