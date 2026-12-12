/** NBFC lending partner for pay later. Vendor chosen later; see spec "Integrations". */
export interface Nbfc {
  name: string
  decide(a: { gstin: string; amount: number }): Promise<{ approved: true; annualRate: number } | { approved: false; reason: string }>
}

/** Approves at 18% a year; GSTIN 27AAAAA0000A1Z0 is declined, to show the decline path. */
export const stubNbfc: Nbfc = {
  name: 'Demo Finance Ltd (NBFC)',
  async decide({ gstin }) {
    if (gstin === '27AAAAA0000A1Z0') return { approved: false, reason: 'The lender could not approve credit for this GSTIN. Pay by bank transfer instead.' }
    return { approved: true, annualRate: 0.18 }
  },
}
