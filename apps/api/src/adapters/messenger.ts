/** WhatsApp or SMS alerts. Vendor chosen later; see spec "Integrations". */
export interface Messenger {
  send(m: { phone: string; text: string }): Promise<void>
}

/** Logs instead of sending, with the phone masked. */
export const logMessenger: Messenger = {
  async send({ phone, text }) {
    console.log(`[message] to ${phone.slice(0, 5)}•••••${phone.slice(-2)}: ${text}`)
  },
}
