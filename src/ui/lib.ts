import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

// Teach tailwind-merge the token names, so `text-caption` is a size and does not
// knock out `text-ink`, and `h-target` replaces `h-10` instead of sitting beside it.
const merge = extendTailwindMerge({
  extend: {
    theme: {
      spacing: ['target', 'control', 'button-lg'],
      borderRadius: ['sheet', 'pill', 'xl2', 'xl3'],
    },
    classGroups: {
      'font-size': [
        { text: ['caption', 'overline', 'label', 'body', 'button', 'input', 'section', 'amount', 'amount-lg', 'title', 'title-lg'] },
      ],
      'font-family': [{ font: ['display', 'text'] }],
      shadow: [{ shadow: ['card'] }],
    },
  },
})

export const cn = (...c: ClassValue[]) => merge(clsx(c))

/** Rupees with Indian grouping: 136926 → "₹1,36,926". Negative amounts use a true minus sign. */
export function inr(n: number, opts: { paise?: boolean } = {}) {
  const abs = Math.abs(n)
  const digits = opts.paise
    ? abs.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    : Math.round(abs).toLocaleString('en-IN')
  return (n < 0 ? '−₹' : '₹') + digits
}

/** Split a long identifier into groups (default 4) so people can read and check it. */
export function chunk(value: string, size = 4) {
  const s = value.replace(/\s+/g, '')
  const out: string[] = []
  for (let i = 0; i < s.length; i += size) out.push(s.slice(i, i + size))
  return out.join(' ')
}

/** Up to two initials from a person's or business's name. */
export function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).map((p) => p[0]).slice(0, 2).join('').toUpperCase()
}
