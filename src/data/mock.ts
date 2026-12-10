import { ClipboardList, Video, Plane, Scissors, PenLine } from 'lucide-react'
import type { ElementType } from 'react'

export type RoleId = 'manager' | 'camera' | 'drone' | 'editor' | 'copy'
export const ROLE_IDS: RoleId[] = ['manager', 'camera', 'drone', 'editor', 'copy']

export type Role = {
  id: RoleId; label: string; icon: ElementType; need: string; deliverable: string; due: string
  feeMin: number; feeMax: number; tint: string; chip: string
}

export const ROLES: Record<RoleId, Role> = {
  manager: { id: 'manager', label: 'Production manager', icon: ClipboardList, need: 'Plans the day, books the location', deliverable: 'Call sheet and shoot plan', due: 'Before the shoot', feeMin: 10000, feeMax: 15000, tint: 'bg-lav', chip: 'Manager' },
  camera: { id: 'camera', label: 'Camera operator', icon: Video, need: 'Brings camera kit and lights', deliverable: 'Raw footage in 4K', due: 'Same day', feeMin: 15000, feeMax: 25000, tint: 'bg-peach', chip: 'Operator' },
  drone: { id: 'drone', label: 'Drone videographer', icon: Plane, need: 'Aerial shots for the chorus', deliverable: 'Aerial footage in 4K', due: 'Same day', feeMin: 12000, feeMax: 20000, tint: 'bg-sky', chip: 'Videographer' },
  editor: { id: 'editor', label: 'Video editor', icon: Scissors, need: 'Cut, colour and titles', deliverable: 'Final cut, 3 min 30 s', due: '5 days after the shoot', feeMin: 15000, feeMax: 28000, tint: 'bg-mint', chip: 'Editor' },
  copy: { id: 'copy', label: 'Copywriter', icon: PenLine, need: 'Script polish, captions, launch posts', deliverable: 'Script and captions for 6 posts', due: '2 days before the shoot', feeMin: 6000, feeMax: 10000, tint: 'bg-butter', chip: 'Copywriter' },
}

export type Review = { by: string; stars: number; text: string }
export type Creative = {
  id: string; name: string; role: RoleId; rating: number; jobs: number; fee: number
  turnaround: string; freeOnShootDate: boolean; bio: string; reviews: Review[]
}

const c = (
  id: string, name: string, role: RoleId, rating: number, jobs: number, fee: number,
  turnaround: string, freeOnShootDate: boolean, bio: string, reviews: Review[],
): Creative => ({ id, name, role, rating, jobs, fee, turnaround, freeOnShootDate, bio, reviews })

export const CREATIVES: Creative[] = [
  c('ritika', 'Ritika Shah', 'manager', 4.8, 32, 14000, '1 day', true,
    'Line producer for music videos and brand films. Knows every rooftop and permit desk in Mumbai.',
    [{ by: 'Aanya R.', stars: 5, text: 'Call sheet was ready two days early. Zero chaos on set.' },
     { by: 'Kunal S.', stars: 5, text: 'Got us a location at half the quoted price.' }]),
  c('arjun', 'Arjun Mehta', 'manager', 4.5, 18, 11000, '1 day', true,
    'Production coordinator for indie shoots. Calm, organised and quick on WhatsApp.',
    [{ by: 'Sneha P.', stars: 5, text: 'Kept the whole day on schedule.' },
     { by: 'Dhruv M.', stars: 4, text: 'Good planner, the shot list could be tighter.' }]),
  c('leela', 'Leela Nair', 'manager', 4.7, 25, 13000, '1 day', false,
    'Producer for fashion and lifestyle reels. Loves a tight timeline.',
    [{ by: 'Ira K.', stars: 5, text: 'Handled a 30-person shoot without a hitch.' },
     { by: 'Rahul V.', stars: 4, text: 'Very thorough with permits.' }]),
  c('kabir', 'Kabir Desai', 'camera', 4.9, 61, 22000, 'Same day', true,
    'Cinematographer with a Sony FX3 kit and lights. Music videos, live sets and brand films.',
    [{ by: 'Mira J.', stars: 5, text: 'The sunset shots look like a film. Worth every rupee.' },
     { by: 'Ankit B.', stars: 5, text: 'Footage was uploaded before we left the venue.' }]),
  c('neha', 'Neha Pillai', 'camera', 4.6, 27, 17000, 'Same day', true,
    'Handheld specialist with a soft, natural look. Great with performers.',
    [{ by: 'Tanvi G.', stars: 5, text: 'Made our singer feel relaxed on camera.' },
     { by: 'Omar F.', stars: 4, text: 'Lovely colour, a few shots were soft.' }]),
  c('vikram', 'Vikram Sethi', 'camera', 4.4, 15, 15000, '1 day', false,
    'Event and documentary shooter with a mirrorless kit.',
    [{ by: 'Nisha D.', stars: 4, text: 'Reliable and on time.' },
     { by: 'Jay P.', stars: 5, text: 'Great eye for details.' }]),
  c('imran', 'Imran Khan', 'drone', 4.7, 40, 18000, 'Same day', true,
    'DGCA-licensed drone pilot. Handles permits and flies a Mavic 3 Cine.',
    [{ by: 'Pooja L.', stars: 5, text: 'Permit sorted in a day, shots were stunning.' },
     { by: 'Harsh T.', stars: 4, text: 'Smooth passes, slightly late to set.' }]),
  c('sana', 'Sana Rao', 'drone', 4.4, 12, 13000, '1 day', true,
    'FPV and aerial pilot for real estate and music content.',
    [{ by: 'Riya N.', stars: 5, text: 'The FPV dive was the hook of our reel.' },
     { by: 'Kabir A.', stars: 4, text: 'Good footage, needed a reshoot for one angle.' }]),
  c('joel', "Joel D'Souza", 'drone', 4.6, 22, 16000, '1 day', false,
    'Aerial cinematographer for weddings and travel films.',
    [{ by: 'Meghna S.', stars: 5, text: 'Beautiful coastline shots.' },
     { by: 'Faiz R.', stars: 4, text: 'Very safe and professional.' }]),
  c('tara', 'Tara Varma', 'editor', 4.8, 55, 26000, '5 days', true,
    'Editor and colourist for music videos. Fast cuts, warm grades, clean titles.',
    [{ by: 'Arnav K.', stars: 5, text: 'Cut to the beat perfectly. Two rounds and done.' },
     { by: 'Divya M.', stars: 5, text: 'The colour grade made our song feel cinematic.' }]),
  c('dev', 'Dev Anand', 'editor', 4.3, 9, 15000, '4 days', true,
    'Short-form editor for reels and YouTube.',
    [{ by: 'Sara Q.', stars: 4, text: 'Quick and responsive.' },
     { by: 'Vivek H.', stars: 4, text: 'Good pacing, titles were basic.' }]),
  c('priya', 'Priya Menon', 'editor', 4.7, 34, 21000, '6 days', false,
    'Documentary editor with a strong story sense.',
    [{ by: 'Kriti B.', stars: 5, text: 'Found the story in 6 hours of footage.' },
     { by: 'Aman J.', stars: 4, text: 'Took a day longer than planned.' }]),
  c('meera', 'Meera Joshi', 'copy', 4.6, 23, 9000, '2 days', true,
    'Writes scripts and launch copy for musicians and lifestyle brands.',
    [{ by: 'Rhea C.', stars: 5, text: 'Captions got us our best engagement yet.' },
     { by: 'Nikhil P.', stars: 4, text: 'Sharp script, needed one more pass.' }]),
  c('rohan', 'Rohan Bose', 'copy', 4.2, 7, 6000, '2 days', true,
    'Copywriter for social posts and short scripts.',
    [{ by: 'Esha V.', stars: 4, text: 'Fun tone, on brief.' },
     { by: 'Manav R.', stars: 4, text: 'Good value.' }]),
  c('aisha', 'Aisha Qureshi', 'copy', 4.5, 19, 8000, '3 days', false,
    'Brand voice and campaign copy for creators.',
    [{ by: 'Zoya I.', stars: 5, text: 'Nailed our voice in one draft.' },
     { by: 'Parth L.', stars: 4, text: 'Thoughtful and clear.' }]),
]

export const byId = (id?: string) => CREATIVES.find((x) => x.id === id)

export const PAST_SHOOT = { idea: 'Brand reel for a skincare launch', date: 'Oct 2026', city: 'Pune', people: 3, status: 'Paid' }

export type Message = { id: string; from: string; text: string; mine?: boolean }
export const SEED_MESSAGES: Message[] = [
  { id: 'm1', from: 'Ritika Shah', text: 'Call time is 7:00 at the Bandra rooftop. Lift access from Gate 2.' },
  { id: 'm2', from: 'Kabir Desai', text: 'Bringing the FX3 kit and two LED panels.' },
  { id: 'm3', from: 'You', text: 'Sunset is at 6:05, so let’s wrap the chorus by 5:30.', mine: true },
  { id: 'm4', from: 'Imran Khan', text: 'Drone permit cleared for the rooftop. 👍' },
]

export const REVIEW_NOTES: Record<RoleId, string> = {
  manager: 'Call sheet and shoot plan are attached. The rooftop is booked till 8 pm.',
  camera: 'All clips are in 4K, shot flat for the grade. Folders are sorted by scene.',
  drone: 'Aerial passes at golden hour, 4K 60 fps. My favourite take is clip 07.',
  editor: 'Final cut is 3:30 with colour and titles. Happy to tweak the intro.',
  copy: 'Script is polished, and the six captions and launch posts are in the doc.',
}

export const score = (x: Creative) => x.rating * 20 + Math.min(x.jobs, 60) / 2 - x.fee / 1000
export const ranked = (role: RoleId) =>
  CREATIVES.filter((x) => x.role === role && x.freeOnShootDate).sort((a, b) => score(b) - score(a) || a.fee - b.fee)
