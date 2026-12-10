import { ROLES, ranked, byId, type RoleId } from '@/data/mock'
import type { DemoState, TeamMember } from '@/state/DemoContext'
import { inr, firstName, shortDate } from '@/lib/utils'

export type Rec = {
  id: string
  kind: 'add' | 'swap' | 'upgrade' | 'tip'
  title: string
  body: string
  cta?: string
  patch?: (s: DemoState) => Partial<DemoState>
}

const VISUAL = /music|video|reel|wedding|brand|travel|film|launch|teaser/i

export function getRecs(s: DemoState, team: TeamMember[], teamTotal: number): Rec[] {
  const recs: Rec[] = []
  const budget = Number(s.brief.budget) || 0
  const left = budget - teamTotal
  const date = shortDate(s.brief.date)
  const inTeam = (r: RoleId) => team.some((m) => m.role === r)

  // 1. Suggest aerials for visual shoots when the budget allows
  if (!inTeam('drone') && VISUAL.test(s.brief.idea)) {
    const top = ranked('drone')[0]
    if (top && left >= top.fee) {
      recs.push({
        id: 'add-drone', kind: 'add',
        title: 'Add aerial shots',
        body: `${top.name} (★ ${top.rating}, ${top.jobs} shoots) is free on ${date}. A few drone passes make a chorus or a reveal feel bigger, and you’d still be ${inr(left - top.fee)} under budget.`,
        cta: `Add ${firstName(top.name)} · +${inr(top.fee)}`,
        patch: (x) => ({ have: { ...x.have, drone: false }, picks: { ...x.picks, drone: top.id } }),
      })
    }
  }

  // 2. Over budget: biggest single saving
  if (left < 0) {
    let best: { r: RoleId; id: string; save: number } | null = null
    for (const m of team) {
      for (const alt of ranked(m.role)) {
        const save = m.creative.fee - alt.fee
        if (save > 0 && (!best || save > best.save)) best = { r: m.role, id: alt.id, save }
      }
    }
    if (best) {
      const alt = byId(best.id)!
      const b = best
      recs.push({
        id: `swap-${b.r}`, kind: 'swap',
        title: `Save ${inr(b.save)} on your ${ROLES[b.r].label.toLowerCase()}`,
        body: `${alt.name} (★ ${alt.rating}) is free on ${date} and brings you closer to your budget.`,
        cta: `Swap to ${firstName(alt.name)}`,
        patch: (x) => ({ picks: { ...x.picks, [b.r]: b.id } }),
      })
    }
  }

  // 3. Spare budget: upgrade someone who isn't the top pick
  if (left > 0) {
    for (const m of team) {
      const top = ranked(m.role)[0]
      if (top && top.id !== m.creative.id && top.fee - m.creative.fee <= left) {
        recs.push({
          id: `upgrade-${m.role}`, kind: 'upgrade',
          title: `Upgrade your ${ROLES[m.role].label.toLowerCase()}`,
          body: `${top.name} has ★ ${top.rating} from ${top.jobs} shoots, for ${inr(top.fee - m.creative.fee)} more. Still within budget.`,
          cta: `Upgrade to ${firstName(top.name)}`,
          patch: (x) => ({ picks: { ...x.picks, [m.role]: top.id } }),
        })
        break
      }
    }
  }

  // 4. Tips
  const copy = team.find((m) => m.role === 'copy')
  if (copy && s.brief.script !== 'yes') {
    recs.push({
      id: 'tip-script', kind: 'tip',
      title: `${firstName(copy.creative.name)} can polish your draft`,
      body: 'The script and captions arrive 2 days before the shoot, so the crew rehearses from the final version.',
    })
  }
  if (inTeam('camera') || inTeam('drone')) {
    recs.push({
      id: 'tip-light', kind: 'tip',
      title: 'Save the hook for golden hour',
      body: `In ${s.brief.city} in December the light is softest in the last hour before sunset. We’ll block that slot on the call sheet.`,
    })
  }
  recs.push({
    id: 'tip-cancel', kind: 'tip',
    title: 'Send offers early',
    body: `Contracts are free to cancel until 72 hours before ${date}, so locking people in now costs you nothing.`,
  })
  return recs.slice(0, 4)
}
