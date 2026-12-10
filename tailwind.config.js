import containerQueries from '@tailwindcss/container-queries'
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Red Hat Display"', 'system-ui', 'sans-serif'],
        sans: ['"Red Hat Text"', 'system-ui', 'sans-serif'],
      },
      colors: {
        // foreground (text, primary buttons)
        ink: { DEFAULT: '#F5F5F4', soft: '#DADAD8', mute: '#8E8E93', faint: '#5C5C62' },
        onink: '#0A0A0A',
        // surfaces
        paper: '#0A0A0A',
        page: '#3A3A3C',
        surface: '#171718',
        raised: '#242426',
        line: '#2E2E31',
        // accents from the reference
        sage: { DEFAULT: '#7FC897', soft: '#CFE6C8' },
        rose: '#E8697F',
        tan: '#A88A6E',
        lime: { DEFAULT: '#7FC897', deep: '#6AB683' },
        // tinted dark tiles
        lav: '#222128',
        peach: '#27221E',
        mint: '#1C2620',
        sky: '#1D222B',
        butter: '#28251B',
      },
      borderRadius: { xl2: '20px', xl3: '28px' },
      boxShadow: { card: '0 1px 0 rgba(255,255,255,.03) inset' },
    },
  },
  plugins: [containerQueries],
}
