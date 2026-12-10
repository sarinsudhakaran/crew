import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export const cn = (...c: ClassValue[]) => twMerge(clsx(c))
export const inr = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN')
export const initials = (name: string) =>
  name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()
export const firstName = (name: string) => name.split(' ')[0]
export const shortDate = (d: string) => d.split(' ').slice(0, 2).join(' ')
