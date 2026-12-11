/** Demo only: shows a screen at iPhone size (390 × 844) on a laptop. Never ship it inside the app. */
export function PhoneFrame({ children, height = 844 }: { children: React.ReactNode; height?: number }) {
  return (
    <div className="relative w-[390px] shrink-0 overflow-hidden rounded-[48px] border-[10px] border-raised bg-paper" style={{ height }}>
      {children}
    </div>
  )
}
