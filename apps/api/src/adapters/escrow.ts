/** Escrow bank: one virtual account per shoot, credits in, payouts out. Vendor chosen later; see spec "Integrations". */
export interface EscrowBank {
  openAccount(shootId: string): Promise<{ accountNumber: string; ifsc: string }>
  sendPayout(p: { bankLast4: string; amount: number }): Promise<{ ok: true; utr: string } | { ok: false; failure: 'bank' | 'bank_down'; reason: string }>
}

const digits = (n: number) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join('')

/** In-memory bank. Payouts settle at once; a bank account ending 1111 is rejected, to show the failed-payout path. */
export const stubEscrow: EscrowBank = {
  async openAccount() {
    return { accountNumber: `2223${digits(10)}`, ifsc: 'CREW0000001' }
  },
  async sendPayout({ bankLast4 }) {
    if (bankLast4 === '1111') return { ok: false, failure: 'bank', reason: 'The bank rejected the account: closed or wrong number.' }
    return { ok: true, utr: `CREWP${digits(12)}` }
  },
}
