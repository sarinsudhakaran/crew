import * as React from 'react'
import { ROLE_IDS, ranked, type RoleId } from '@/data/mock'

/* ---------- Brief understanding (runs in the browser, no server) ---------- */

export type Parsed = {
  idea?: string
  date?: string
  city?: string
  budget?: number
  brand?: string
  looks?: number
  images?: number
  usage?: string
  need: Record<RoleId, boolean>
  heard: Partial<Record<RoleId, 'need' | 'have'>>
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const CITIES = ['Mumbai', 'Bombay', 'Delhi', 'New Delhi', 'Bengaluru', 'Bangalore', 'Pune', 'Chennai', 'Hyderabad', 'Kolkata', 'Goa', 'Kochi', 'Cochin', 'Jaipur', 'Ahmedabad', 'Lucknow', 'Chandigarh', 'Indore', 'Mysuru', 'Mysore', 'Thiruvananthapuram', 'Trivandrum', 'Gurgaon', 'Gurugram', 'Noida']
const CITY_FIX: Record<string, string> = { Bombay: 'Mumbai', Bangalore: 'Bengaluru', Cochin: 'Kochi', Mysore: 'Mysuru', Trivandrum: 'Thiruvananthapuram', Gurgaon: 'Gurugram' }

const ROLE_WORDS: Record<RoleId, RegExp> = {
  studio: /studio|location|venue|cyc|space/,
  photo: /photograph|photos?\b|shooter|camera/,
  mua: /make-?up|\bmua\b|hair|stylist|grooming/,
  gear: /gear|light|lighting|strobe|equipment|kit|tether/,
  assist: /assistant|helper|runner/,
}
const HAVE = /\b(i have|i've got|i ve got|i already have|already have|already got|we have|we've got|got (?:a|my|our)|my own|have (?:a|my|our)|sorted|covered|taken care)\b/
const NEED = /\b(need|want|looking for|find|get me|hire|book)\b/

export function parseBudget(raw: string): number | undefined {
  const t = raw.toLowerCase().replace(/,/g, '').replace(/₹\s*/g, '₹')
  let m = t.match(/(\d+(?:\.\d+)?)\s*(?:lakhs?|lacs?|lakh rupees)(?:\s*(?:and\s*)?(\d+)\s*(?:thousand|k)\b)?/)
  if (m) return Math.round(parseFloat(m[1]) * 100000 + (m[2] ? parseInt(m[2]) * 1000 : 0))
  m = t.match(/(\d+(?:\.\d+)?)\s*(?:thousand|k)\b/)
  if (m) return Math.round(parseFloat(m[1]) * 1000)
  m = t.match(/(?:₹|rs\.?\s*|inr\s*|budget\D{0,15})(\d{4,8})/)
  if (m) return parseInt(m[1])
  m = t.match(/(\d{4,8})\s*(?:rupees|rs\b|inr\b)/)
  if (m) return parseInt(m[1])
  return undefined
}

export function parseDate(raw: string, now = new Date()): string | undefined {
  const t = raw.toLowerCase()
  const mon = '(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*'
  let d: number | undefined, mi: number | undefined
  let m = t.match(new RegExp(`(\\d{1,2})(?:st|nd|rd|th)?\\s*(?:of\\s*)?${mon}`))
  if (m) { d = +m[1]; mi = MONTHS.indexOf(m[2]) }
  else if ((m = t.match(new RegExp(`${mon}\\s*(\\d{1,2})(?:st|nd|rd|th)?\\b`)))) { mi = MONTHS.indexOf(m[1]); d = +m[2] }
  if (d === undefined || mi === undefined || d < 1 || d > 31) return undefined
  let y = now.getFullYear()
  if (mi < now.getMonth() || (mi === now.getMonth() && d < now.getDate())) y += 1
  return `${d} ${MONTH_NAMES[mi]} ${y}`
}

function parseCity(raw: string) {
  for (const c of CITIES) if (new RegExp(`\\b${c}\\b`, 'i').test(raw)) return CITY_FIX[c] ?? c
  return undefined
}

function parseIdea(raw: string) {
  const its = raw.match(/\b(?:it'?s|it is|this is)\s+(?:a|an)\s+([^:.,;]+)/i)
  if (its) { const t = its[1].trim(); return (t[0].toUpperCase() + t.slice(1)).slice(0, 70) }
  let t = raw.trim().replace(/^(hi|hey|hello|so|okay|ok)[!,. ]+/i, '')
  t = t.replace(/^(i|we)\s*(?:'m|am|are|want to|would like to|wanna|need to|plan to|am planning to|are planning to|'m planning to|'d like to)?\s*(shoot|make|film|create|plan|do|planning|making|shooting|filming|creating)\s*(a|an|my|our)?\s*/i, '')
  t = t.replace(/^(planning|making|shooting|filming)\s*(a|an|my|our)?\s*/i, '')
  const num = t.search(/\d|\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/i)
  if (num > 8) t = t.slice(0, num)
  for (const c of CITIES) t = t.replace(new RegExp(`\\b${c}\\b`, 'ig'), '')
  const cut = t.search(/\s(on|in|around|for (?:about|around)|with a budget|budget|by|this|next)\s|[,.;]|\s(and )?(i|we) (have|need|want|already|got)/i)
  if (cut > 8) t = t.slice(0, cut)
  t = t.replace(/\s+/g, ' ').trim()
  if (!t) return undefined
  if (t.length > 70) t = t.slice(0, 67).trimEnd() + '…'
  return t[0].toUpperCase() + t.slice(1)
}

export function parseBrief(raw: string): Parsed {
  const text = raw.toLowerCase()
  const clauses = text.split(/[.;!?]|,|\band\b|\bbut\b|\balso\b|\bplus\b/).map((s) => s.trim()).filter(Boolean)
  const heard: Parsed['heard'] = {}
  for (const r of ROLE_IDS) {
    for (const c of clauses) {
      if (!ROLE_WORDS[r].test(c)) continue
      heard[r] = HAVE.test(c) && !NEED.test(c) ? 'have' : 'need'
      if (heard[r] === 'have') break
    }
  }
  const need = Object.fromEntries(ROLE_IDS.map((r) => [r, heard[r] !== 'have'])) as Record<RoleId, boolean>
  const looks = text.match(/(\d+|one|two|three|four|five|six)\s*(?:different\s*)?looks?/)
  const images = text.match(/(\d+)\s*(?:final\s*|retouched\s*|edited\s*)?(?:images|photos|pictures|frames|stills)/)
  const months = text.match(/(\d+|six|three|twelve)[- ]month/)
  const channel = /social|instagram|digital/.test(text) ? 'social' : /print|ooh|outdoor/.test(text) ? 'print' : /all media|perpetual/.test(text) ? 'all media' : undefined
  const brand = raw.match(/(?:brief from|for|client is|brand is|from)\s+([A-Z][\w&]*(?:\s+[A-Z][\w&]*){0,2})/)
  const usage = months ? `${toNum(months[1])}-month ${channel ?? 'social'}` : channel ? `${channel}, 12 months` : undefined
  return {
    idea: parseIdea(raw), date: parseDate(raw), city: parseCity(raw), budget: parseBudget(raw), need, heard,
    looks: looks ? toNum(looks[1]) : undefined, images: images ? +images[1] : undefined, usage,
    brand: brand && !CITIES.includes(brand[1]) && !/^(December|January|My|The|A)\b/.test(brand[1]) ? brand[1] : undefined,
  }
}

const WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, twelve: 12 }
const toNum = (w: string) => WORDS[w] ?? parseInt(w)

/** Pick the best-ranked free person per role, then swap to cheaper people until it fits the budget. */
export function buildDreamTeam(need: Record<RoleId, boolean>, budget?: number) {
  const roles = ROLE_IDS.filter((r) => need[r])
  const idx: Record<string, number> = Object.fromEntries(roles.map((r) => [r, 0]))
  const pick = (r: RoleId) => ranked(r)[idx[r]]
  const total = () => roles.reduce((a, r) => a + (pick(r)?.fee ?? 0), 0)
  let guard = 20
  while (budget && total() > budget && guard--) {
    let best: RoleId | null = null, saving = 0
    for (const r of roles) {
      const list = ranked(r)
      const next = list[idx[r] + 1]
      if (next && list[idx[r]].fee - next.fee > saving) { saving = list[idx[r]].fee - next.fee; best = r }
    }
    if (!best) break
    idx[best]++
  }
  return Object.fromEntries(roles.map((r) => [r, pick(r).id])) as Partial<Record<RoleId, string>>
}

/* ---------- Speech recognition hook ---------- */

type SR = {
  lang: string; interimResults: boolean; continuous: boolean
  start: () => void; stop: () => void; abort: () => void
  onresult: ((e: any) => void) | null; onend: (() => void) | null; onerror: ((e: any) => void) | null
}

export function useSpeech() {
  const Ctor = typeof window !== 'undefined' ? ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition) : undefined
  const supported = !!Ctor
  const [listening, setListening] = React.useState(false)
  const [transcript, setTranscript] = React.useState('')
  const [error, setError] = React.useState<string | null>(null)
  const rec = React.useRef<SR | null>(null)
  const finalText = React.useRef('')
  const onDone = React.useRef<((t: string) => void) | null>(null)

  const stop = React.useCallback(() => rec.current?.stop(), [])

  const start = React.useCallback((done: (t: string) => void) => {
    if (!Ctor) return
    setError(null)
    finalText.current = ''
    setTranscript('')
    onDone.current = done
    const r: SR = new Ctor()
    r.lang = 'en-IN'
    r.interimResults = true
    r.continuous = true
    r.onresult = (e: any) => {
      let interim = ''
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i]
        if (res.isFinal) finalText.current += res[0].transcript + ' '
        else interim += res[0].transcript
      }
      setTranscript((finalText.current + interim).trim())
    }
    r.onerror = (e: any) => {
      setError(e.error === 'not-allowed' || e.error === 'service-not-allowed'
        ? 'Microphone access was blocked. Allow it in your browser, or type instead.'
        : e.error === 'no-speech' ? 'I didn’t catch anything. Try again, or type instead.' : 'Voice input stopped. Try again, or type instead.')
    }
    r.onend = () => {
      setListening(false)
      setTranscript((t) => { const out = (finalText.current.trim() || t).trim(); if (out) onDone.current?.(out); return out })
    }
    rec.current = r
    try { r.start(); setListening(true) } catch { setError('Voice input could not start. Type instead.') }
  }, [Ctor])

  React.useEffect(() => () => rec.current?.abort(), [])
  return { supported, listening, transcript, setTranscript, error, start, stop }
}
