export const rupees = (n: number) => n * 100

// PRD "The prototype's default crew for a ₹1,50,000 budget".
// Studio, photographer and gear are GST-registered; makeup and assistants are not.
export const PRD_CREW = [
  { role: 'studio', fee: rupees(28000), gstRegistered: true },
  { role: 'photographer', fee: rupees(48000), gstRegistered: true },
  { role: 'makeup', fee: rupees(16000), gstRegistered: false },
  { role: 'gear', fee: rupees(14000), gstRegistered: true },
  { role: 'assistants', fee: rupees(8000), gstRegistered: false },
]
