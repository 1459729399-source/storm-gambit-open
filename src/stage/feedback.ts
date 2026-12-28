import type { FX } from '../engine/model'

type Entry = FX['events'][number]
export type Float = Entry & { total?: number; ordinal: number }
const isDamage = (p: Entry) => p.target < 0 && /^(✦ )?\d+$/.test(p.value)

// A volley can produce 100+ results. Preserve every point of damage in the
// battle log, and display a subtotal instead of spelling out each projectile.
export function feedback(fx: FX): Float[] {
  const groups = new Map<number, Entry[]>()
  const result: Float[] = []
  for (const item of fx.events) {
    const entries = groups.get(item.target) || []
    entries.push(item)
    groups.set(item.target, entries)
  }
  for (const [target, entries] of groups) {
    if (target === 0) {
      const hits = entries.filter((v) => /^-\d+$/.test(v.value))
      if (hits.length > 1) {
        const value = hits.reduce((sum, h) => sum + Number(h.value), 0)
        result.push({
          target,
          value: value.toLocaleString('en-US'),
          color: '#ffac91',
          total: hits.length,
          ordinal: 0,
        })
        entries
          .filter((v) => !hits.includes(v))
          .slice(0, 2)
          .forEach((e, i) => result.push({ ...e, ordinal: i + 1 }))
        continue
      }
    }
    const ticks = entries.filter(isDamage)
    const other = entries.filter((e) => !isDamage(e))
    if (
      ticks.length > 3 ||
      (ticks.length >= 2 && ticks.some((item) => item.value.replace('✦ ', '').length >= 4))
    ) {
      const value = ticks.reduce((total, n) => total + Number(n.value.replace('✦ ', '')), 0)
      const crit = ticks.some((n) => n.value.startsWith('✦'))
      result.push({
        target,
        value: (crit ? '✦ ' : '') + value.toLocaleString('en-US'),
        color: '#ffdb94',
        total: ticks.length,
        ordinal: 0,
      })
      other.slice(0, 2).forEach((e, i) => result.push({ ...e, ordinal: i + 1 }))
    } else {
      const seen = new Set<string>()
      const events = entries.filter((e) => {
        if (isDamage(e)) return true
        if (seen.has(e.value)) return false
        seen.add(e.value)
        return true
      })
      events.slice(0, 4).forEach((e, i) => result.push({ ...e, ordinal: i }))
    }
  }
  return result
}
