/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          white: 'var(--color-surface)',
          blue: 'var(--color-brand-blue)',
          'blue-dark': 'var(--color-brand-blue-dark)',
          'blue-tint': 'var(--color-brand-blue-tint)',
          'blue-soft': 'var(--color-brand-blue-soft)',
          yellow: 'var(--color-brand-yellow)',
          'yellow-soft': 'var(--color-brand-yellow-soft)',
          border: 'var(--color-border)',
          muted: 'var(--color-text-muted)',
          ink: 'var(--color-text-ink)',
        },
      },
      fontFamily: {
        sans: [
          '"Plus Jakarta Sans"',
          '"Noto Sans Ethiopic"',
          'Inter',
          'system-ui',
          '-apple-system',
          'sans-serif',
        ],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        card: '0 2px 12px rgba(30, 28, 103, 0.05)',
        elevated: '0 8px 28px rgba(30, 28, 103, 0.09)',
      },
    },
  },
  plugins: [],
}
