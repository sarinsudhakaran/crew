import { ROLES, ROLE_IDS, ranked, byId, type RoleId } from '@/data/mock'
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

export function getRecs(s: DemoState, team: TeamMember[], teamTotal: number): Rec[] {
  const recs: Rec[] = []
  const budget = Number(s.brief.budget) || 0
  const left = budget - teamTotal
  const date = shortDate(s.brief.date)
  const inTeam = (r: RoleId) => team.some((m) => m.role === r)

  // 1. A role the brief left out that the budget can cover
  for (const r of ROLE_IDS) {
    if (inTeam(r)) continue
    const top = ranked(r)[0]
    if (top && left >= top.fee && r !== 'studio') {
      recs.push({
        id: `add-${r}`, kind: 'add',
        title: `Add ${ROLES[r].label.toLowerCase()}`,
        body: `${top.name} (★ ${top.rating}, payment score ${top.payScore}%) is free on ${date}, and you’d still be ${inr(left - top.fee)} under budget.`,
        cta: `Add ${firstName(top.name)} · +${inr(top.fee)}`,
        patch: (x) => ({ have: { ...x.have, [r]: false }, picks: { ...x.picks, [r]: top.id } }),
      })
      break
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
        title: `Save ${inr(b.save)} on ${ROLES[b.r].label.toLowerCase()}`,
        body: `${alt.name} (★ ${alt.rating}, payment score ${alt.payScore}%) is free on ${date}.`,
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
          title: `Upgrade ${ROLES[m.role].label.toLowerCase()}`,
          body: `${top.name} has ★ ${top.rating} from ${top.jobs} jobs, for ${inr(top.fee - m.creative.fee)} more.`,
          cta: `Upgrade to ${firstName(top.name)}`,
          patch: (x) => ({ picks: { ...x.picks, [m.role]: top.id } }),
        })
        break
      }
    }
  }

  // 4. Tips tied to the journey
  const minScore = Math.min(...team.map((m) => m.creative.payScore))
  recs.push({
    id: 'tip-scores', kind: 'tip',
    title: `Everyone has a payment score of ${minScore}% or more`,
    body: 'These people finish jobs and get paid without disputes. Fewer surprises on shoot day.',
  })
  recs.push({
    id: 'tip-escrow', kind: 'tip',
    title: `Ask ${s.brief.brand} to fund the advance`,
    body: 'They pay into escrow once everyone signs, so you never front cash for the crew.',
  })
  recs.push({
    id: 'tip-auto', kind: 'tip',
    title: 'Agree auto-approval in the contract',
    body: `If ${s.brief.brand} doesn’t review the images within 3 days, they’re approved and everyone is paid.`,
  })
  return recs.slice(0, 4)
}
