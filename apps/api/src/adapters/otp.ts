/** Sends a login code by SMS. The real vendor is chosen later; see spec "Integrations". */
export interface OtpSender {
  send(phone: string, code: string): Promise<void>
}

/** Dev stub: writes the code to the server log instead of sending an SMS. */
export const logOtp: OtpSender = {
  async send(phone, code) {
    console.log(`[otp] ${phone.slice(0, -4).replace(/\d/g, '•')}${phone.slice(-4)} → ${code}`)
  },
}
