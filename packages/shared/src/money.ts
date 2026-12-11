/** All amounts are integer paise. */
export type Paise = number

/** Rate applied to an amount, rounded to the nearest rupee (spec: each line rounds to the rupee). */
export const pct = (amount: Paise, rate: number): Paise => Math.round((amount * rate) / 100) * 100
