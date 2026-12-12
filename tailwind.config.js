import containerQueries from '@tailwindcss/container-queries'
import plugin from 'tailwindcss/plugin'
import { createRequire } from 'node:module'

const tokens = createRequire(import.meta.url)('./src/ui/tokens.json')

// Resolve "{name}" references so every token is a plain value.
const resolve = (v) => (typeof v === 'string' && v.startsWith('{') ? resolve(tokens.color[v.slice(1, -1)]) : v)
const color = Object.fromEntries(Object.entries(tokens.color).map(([k, v]) => [k, resolve(v)]))

// The same tokens as CSS variables, for SVG strokes and anything outside Tailwind.
const cssVars = {
  ...Object.fromEntries(Object.entries(color).map(([k, v]) => [`--${k}`, v])),
  ...Object.fromEntries(Object.entries(tokens.space).map(([k, v]) => [`--space-${k}`, v])),
  ...Object.fromEntries(Object.entries(tokens.radius).map(([k, v]) => [`--radius-${k}`, v])),
  '--target-min': tokens.size.target,
  '--control-h': tokens.size.control,
  '--button-lg-h': tokens.size['button-lg'],
  '--content-max': tokens.size.content,
  '--prose-max': tokens.size.prose,
  '--shadow-card': tokens.shadow.card,
  '--font-display': tokens.font.display,
  '--font-text': tokens.font.text,
}

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: tokens.font.display.split(', '),
        text: tokens.font.text.split(', '),
        sans: tokens.font.text.split(', '),
      },
      fontSize: tokens.type,
      colors: {
        ...color,
        // Names the first prototype used. New code uses the token names above.
        lime: { DEFAULT: color.sage, deep: color['sage-deep'] },
        lav: color['tile-lav'],
        peach: color['tile-peach'],
        mint: color['tile-mint'],
        sky: color['tile-sky'],
        butter: color['tile-butter'],
      },
      spacing: { target: tokens.size.target, control: tokens.size.control, 'button-lg': tokens.size['button-lg'] },
      maxWidth: { content: tokens.size.content, prose: tokens.size.prose },
      borderRadius: { ...tokens.radius, xl2: '20px', xl3: '28px' },
      boxShadow: { card: tokens.shadow.card },
      transitionDuration: { fast: tokens.motion.fast },
    },
  },
  plugins: [containerQueries, plugin(({ addBase }) => addBase({ ':root': cssVars }))],
}
