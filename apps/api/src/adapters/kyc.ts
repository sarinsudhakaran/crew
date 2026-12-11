/** PAN and bank account check. The real vendor is chosen later; see spec "Integrations". */
export interface KycInput { pan: string; accountNumber: string; ifsc: string }
export type KycResult = { ok: true } | { ok: false; reason: string }
export interface KycChecker { check(input: KycInput): Promise<KycResult> }

/**
 * Stub with magic values for every failure path:
 * PAN FAILP1234F → name mismatch; an account number ending 0000 → account not found.
 */
export const stubKyc: KycChecker = {
  async check({ pan, accountNumber }) {
    if (pan === 'FAILP1234F') return { ok: false, reason: 'The name on the PAN does not match your bank account.' }
    if (accountNumber.endsWith('0000')) return { ok: false, reason: 'We could not find that bank account. Check the number and IFSC.' }
    return { ok: true }
  },
}
