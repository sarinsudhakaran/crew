import { Building2, Camera, Sparkles, Lightbulb, Users } from 'lucide-react'
import type { ElementType } from 'react'

export type RoleId = 'studio' | 'photo' | 'mua' | 'gear' | 'assist'
export const ROLE_IDS: RoleId[] = ['studio', 'photo', 'mua', 'gear', 'assist']

export type Role = {
  id: RoleId; label: string; short: string; icon: ElementType; need: string; deliverable: string; due: string
  stage: 'shoot' | 'delivery'; feeMin: number; feeMax: number; tint: string
}

export const ROLES: Record<RoleId, Role> = {
  studio: { id: 'studio', label: 'Studio', short: 'Studio', icon: Building2, need: 'Daylight studio with backdrops for every look', deliverable: 'Studio 9 am–7 pm, cyc wall and backdrops', due: 'Shoot day', stage: 'shoot', feeMin: 18000, feeMax: 35000, tint: 'bg-lav' },
  photo: { id: 'photo', label: 'Photographer', short: 'Photographer', icon: Camera, need: 'Shoots and retouches the looks', deliverable: '20 retouched images', due: '7 days after the shoot', stage: 'delivery', feeMin: 35000, feeMax: 60000, tint: 'bg-peach' },
  mua: { id: 'mua', label: 'Makeup and hair', short: 'MUA', icon: Sparkles, need: 'Makeup and hair for each look', deliverable: 'Every look styled on set', due: 'Shoot day', stage: 'shoot', feeMin: 12000, feeMax: 20000, tint: 'bg-mint' },
  gear: { id: 'gear', label: 'Gear and lighting', short: 'Gear', icon: Lightbulb, need: 'Lights, modifiers and tethering', deliverable: 'Kit delivered, set up and packed', due: 'Shoot day', stage: 'shoot', feeMin: 10000, feeMax: 18000, tint: 'bg-sky' },
  assist: { id: 'assist', label: 'Assistants (2)', short: 'Assistants', icon: Users, need: 'Two people for set, light and wardrobe', deliverable: 'Two assistants for the day', due: 'Shoot day', stage: 'shoot', feeMin: 6000, feeMax: 10000, tint: 'bg-butter' },
}

export type Review = { by: string; stars: number; text: string }
export type Creative = {
  id: string; name: string; role: RoleId; rating: number; jobs: number; fee: number
  turnaround: string; freeOnShootDate: boolean; payScore: number; bio: string; reviews: Review[]
}

const c = (
  id: string, name: string, role: RoleId, rating: number, jobs: number, fee: number,
  turnaround: string, freeOnShootDate: boolean, payScore: number, bio: string, reviews: Review[],
): Creative => ({ id, name, role, rating, jobs, fee, turnaround, freeOnShootDate, payScore, bio, reviews })

export const CREATIVES: Creative[] = [
  c('lightbox', 'Lightbox Studios', 'studio', 4.8, 48, 28000, 'Same day', true, 98,
    'Daylight studio in Andheri West with a 20 ft cyc wall, makeup room and wardrobe rail.',
    [{ by: 'Frame & Co.', stars: 5, text: 'Spotless set, power backup, and they let us run 30 minutes over at no charge.' },
     { by: 'Tilt Agency', stars: 5, text: 'Best natural light in the suburbs.' }]),
  c('northlight', 'Northlight Studio', 'studio', 4.5, 22, 22000, 'Same day', true, 94,
    'Compact studio in Goregaon with north-facing windows and paper rolls in 12 colours.',
    [{ by: 'Mira P.', stars: 5, text: 'Great value for small product shoots.' },
     { by: 'Kunal S.', stars: 4, text: 'Parking is tight, studio is lovely.' }]),
  c('whitecyc', 'White Cyc Bandra', 'studio', 4.7, 35, 32000, 'Same day', false, 96,
    'Premium Bandra studio with an infinity cove and a rooftop for golden-hour looks.',
    [{ by: 'Ira K.', stars: 5, text: 'The rooftop saved our campaign.' },
     { by: 'Rahul V.', stars: 4, text: 'Pricey, but worth it.' }]),

  c('sameer', 'Sameer Rao', 'photo', 4.9, 72, 48000, '7 days', true, 99,
    'Beauty and fashion photographer. Clean skin retouching, tethered shooting, brand-safe colour.',
    [{ by: 'Frame & Co.', stars: 5, text: 'Delivered 20 retouched images in five days. The client approved every one.' },
     { by: 'Tilt Agency', stars: 5, text: 'Calm on set, fast on edits.' }]),
  c('anika', 'Anika Bose', 'photo', 4.6, 30, 38000, '6 days', true, 95,
    'Lifestyle and product photographer with a soft, natural look.',
    [{ by: 'Sneha P.', stars: 5, text: 'Lovely light, great with models.' },
     { by: 'Dhruv M.', stars: 4, text: 'Retouching needed one more round.' }]),
  c('devm', 'Dev Malhotra', 'photo', 4.7, 41, 52000, '8 days', false, 97,
    'Campaign photographer for skincare and jewellery brands.',
    [{ by: 'Kriti B.', stars: 5, text: 'Magazine-quality close-ups.' },
     { by: 'Aman J.', stars: 4, text: 'Took a day longer than planned.' }]),

  c('priya', 'Priya Menon', 'mua', 4.8, 64, 16000, 'Same day', true, 98,
    'Makeup and hair for beauty campaigns. Skin prep that holds under strobes all day.',
    [{ by: 'Frame & Co.', stars: 5, text: 'Four looks, zero delays.' },
     { by: 'Zara L.', stars: 5, text: 'The model’s skin looked unreal on camera.' }]),
  c('zoya', 'Zoya Sheikh', 'mua', 4.5, 19, 12000, 'Same day', true, 93,
    'Editorial makeup artist with a bold colour style.',
    [{ by: 'Tanvi G.', stars: 5, text: 'Creative and quick.' },
     { by: 'Omar F.', stars: 4, text: 'Great looks, arrived a little late.' }]),
  c('leela', 'Leela Nair', 'mua', 4.7, 38, 18000, 'Same day', false, 97,
    'Bridal and beauty MUA with her own hair stylist.',
    [{ by: 'Nisha D.', stars: 5, text: 'Flawless hair changes between looks.' },
     { by: 'Jay P.', stars: 4, text: 'Very professional.' }]),

  c('shutterbox', 'ShutterBox Rentals', 'gear', 4.7, 90, 14000, 'Same day', true, 99,
    'Profoto lights, modifiers and tethering kit, delivered and set up by a technician.',
    [{ by: 'Frame & Co.', stars: 5, text: 'Kit arrived at 7 am and was packed by 8 pm.' },
     { by: 'Tilt Agency', stars: 4, text: 'Reliable and well maintained.' }]),
  c('litup', 'LitUp Gear', 'gear', 4.4, 25, 10000, 'Same day', true, 92,
    'Budget LED and strobe rentals across Mumbai.',
    [{ by: 'Riya N.', stars: 4, text: 'Good value.' },
     { by: 'Faiz R.', stars: 4, text: 'One stand was wobbly.' }]),
  c('griphouse', 'Grip House', 'gear', 4.6, 44, 15000, 'Same day', false, 96,
    'Grip, rigging and lighting with crew.',
    [{ by: 'Meghna S.', stars: 5, text: 'Saved our overhead shot.' },
     { by: 'Kabir A.', stars: 4, text: 'Solid kit.' }]),

  c('rahultina', 'Rahul & Tina', 'assist', 4.7, 33, 8000, 'Same day', true, 98,
    'Assistant duo for lighting, set and wardrobe. They have worked with Sameer on 18 shoots.',
    [{ by: 'Frame & Co.', stars: 5, text: 'Anticipate everything.' },
     { by: 'Anika B.', stars: 5, text: 'Wardrobe changes in under five minutes.' }]),
  c('kunalesha', 'Kunal & Esha', 'assist', 4.3, 12, 6500, 'Same day', true, 91,
    'Assistant pair for small studio shoots.',
    [{ by: 'Sara Q.', stars: 4, text: 'Helpful and on time.' },
     { by: 'Vivek H.', stars: 4, text: 'Good energy on set.' }]),
  c('arjunmira', 'Arjun & Mira', 'assist', 4.6, 27, 9000, 'Same day', false, 96,
    'Assistants with grip and styling experience.',
    [{ by: 'Zoya I.', stars: 5, text: 'Great with lighting changes.' },
     { by: 'Parth L.', stars: 4, text: 'Thoughtful and quick.' }]),
]

export const byId = (id?: string) => CREATIVES.find((x) => x.id === id)

export const PEOPLE = {
  buyer: { name: 'Riya Kapoor', short: 'Riya K.', role: 'Producer, Frame & Co.', initials: 'RK', agency: 'Frame & Co.', payScore: 98, payDays: 2 },
  brand: { name: 'Lumen Skin', contact: 'Neha (Lumen Skin)', short: 'Neha', role: 'Brand manager', initials: 'LS' },
  supplier: { name: 'Sameer Rao', short: 'Sameer R.', role: 'Photographer', initials: 'SR' },
}

export const PAST_SHOOT = {
  idea: 'Diwali gifting lookbook', brand: 'Lumen Skin', date: 'Oct 2026', city: 'Mumbai', looks: 3, images: 15,
  crew: { studio: 'lightbox', photo: 'sameer', mua: 'priya', gear: 'shutterbox', assist: 'rahultina' } as Record<RoleId, string>,
}

export type Message = { id: string; from: string; text: string; mine?: boolean }
export const SEED_MESSAGES: Message[] = [
  { id: 'm1', from: 'Lightbox Studios', text: 'Studio opens at 7:30. Lift access from the back gate, parking for 3 cars.' },
  { id: 'm2', from: 'Sameer Rao', text: 'Shooting tethered, so Lumen can watch the looks live on the laptop.' },
  { id: 'm3', from: 'You', text: 'Mood board is in the brief. Look 1 is dewy and minimal, keep the skin real.', mine: true },
  { id: 'm4', from: 'Priya Menon', text: 'Noted. I’ll prep for four looks with 20-minute changes.' },
]

export const score = (x: Creative) => x.rating * 20 + Math.min(x.jobs, 60) / 2 - x.fee / 1000
export const ranked = (role: RoleId) =>
  CREATIVES.filter((x) => x.role === role && x.freeOnShootDate).sort((a, b) => score(b) - score(a) || a.fee - b.fee)
