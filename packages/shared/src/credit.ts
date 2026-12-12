import { pct, type Paise } from './money'

export type Tenure = 30 | 60 | 90

export interface CreditOffer {
  amount: Paise
  days: Tenure
  interest: Paise
  totalRepayable: Paise
}

/** PRD: interest = amount × annual rate × days ÷ 365, simple interest. */
export function creditOffer({ amount, annualRate, days }: { amount: Paise; annualRate: number; days: Tenure }): CreditOffer {
  const interest = pct(amount, (annualRate * days) / 365)
  return { amount, days, interest, totalRepayable: amount + interest }
}
