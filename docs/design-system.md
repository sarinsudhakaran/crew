# Crew UI

Crew UI is the component library for the Crew app. It lives in `src/ui` and follows the Crew UI design system: dark, calm, money first. See every component live at `/components`.

## Use it

```tsx
import { Screen, Money, ChoiceGroup } from '@/ui'
```

- Start every screen from `Screen`, or from `AppShell` with a `Screen` inside. Put the one main action in `footer`.
- Use one `primary` or `lime` button per screen. `lime` is for a main action that moves money to someone. Every other button is `outline`, `soft` or `ghost`.
- Show every amount with `Money`. Never type a figure by hand.
- Show every state with `Badge`. A badge always has a colour, an icon and a word.
- Use token classes only. Run `npm run audit:ui` before you open a pull request.

## Tokens

`src/ui/tokens.json` is the only source of token values. `tailwind.config.js` reads it in two ways:

- It turns the values into Tailwind classes: `bg-surface`, `text-ink-mute`, `text-caption`, `h-target`, `rounded-pill`.
- It writes the same values as CSS variables (`--surface`, `--radius-pill`) for SVG and inline styles.

| Group | Tokens |
|---|---|
| Surfaces | `paper` (app background), `surface` (cards, inputs, bars), `raised` (tiles on a card), `line` (dividers), `edge` (control borders) |
| Text | `ink`, `ink-soft`, `ink-mute` (secondary text), `ink-faint` (decorative icons only, never words), `onink` (text on ink and sage) |
| Meaning | `sage` (safe money), `rose` (loses money or work), status pairs `success`, `warning`, `danger`, `info`, each with a `-bg` |
| Type | `text-caption` 12 · `label` 13 · `body` 14 · `button` 15 · `input` 16 · `section` 17 · `amount` 20 · `amount-lg` 30 · `title` 30 · `title-lg` 40 |
| Size | `target` 44 px (smallest tap area), `control` 48 px (inputs), `button-lg` 56 px (footer action), `max-w-content` 1080 px |
| Radius | `sm` 8 · `md` 16 (inputs) · `lg` 22 (tiles) · `xl` 28 (cards) · `sheet` 30 (phone action bar) · `pill` (buttons, badges, tags) |

## Components

| Group | Components |
|---|---|
| Actions | `Button` |
| Status | `Badge`, `Tag`, `Countdown`, `StepProgress` |
| Forms | `Field` with `Input`, `Select`, `Textarea`; `Checkbox`; `ChoiceGroup` |
| Data | `Money`, `DataRow`, `Card`, `SectionTitle`, `StatTile`, `Avatar`, `AvatarStack`, `Stars`, `RadialProgress`, `EmptyState` |
| Layout | `ActionBar`, `Screen`, `AppShell`, `PhoneFrame` (demos only) |
| Helpers | `cn`, `inr`, `chunk`, `initials` |

Each component file documents its props and its main rule. Layout components respond to their container, not the window. Below 672 px they use the phone layout, from 672 px the action bar is one row, and from 1024 px a sidebar replaces the tab bar.

## Add a component

Agree on the need first. Then add the component to `src/ui/components`, export it from `src/ui/index.ts`, add a gallery entry in `src/pages/Components.tsx` and a test in `src/ui/__tests__`. Never build a one-off component inside a single screen.

## Checks

| Command | What it checks |
|---|---|
| `npm run typecheck` | Strict TypeScript |
| `npm test` | Component behaviour: formatting, labels for screen readers, loading and disabled states |
| `npm run audit:ui` | Raw colours, hand-typed sizes, text under 12 px, `ink-faint` words, controls with `line` borders |
