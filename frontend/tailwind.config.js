/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Space Grotesk', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        bg: { DEFAULT: '#050a12', 1: '#080f1c', 2: '#0d1625', 3: '#112035' },
        accent: { DEFAULT: '#3b82f6', 2: '#60a5fa', 3: '#93c5fd' },
        border: { DEFAULT: 'rgba(82,162,255,0.12)', 2: 'rgba(82,162,255,0.22)' },
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4,0,0.6,1) infinite',
        'spin-slow': 'spin 8s linear infinite',
      }
    }
  },
  plugins: []
}
