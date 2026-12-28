import { front, frontMax, rig, type Game } from '../engine/model'
export type Actor = {
  uid: number
  id: number
  skin: string
  x: number
  y: number
  h: number
  flip: boolean
  dead: boolean
}
export const deployPoint = (i: number, max: number) => ({
  x: 800 + (i - (max - 1) / 2) * (max === 4 ? 234 : 192),
  y: 455,
})
export function actors(s: Game): Actor[] {
  const combat = !!s.b && s.phase !== 'prep' && s.phase !== 'draft'
  const f = front(s)
  const a = f.map((u, i) => {
    const { x, y } = deployPoint(s.slots.indexOf(u), frontMax(s))
    return {
      uid: u.uid,
      skin: rig(u.id, u.stars),
      id: u.id,
      x: combat ? 420 + (i - (f.length - 1) / 2) * Math.min(221, 645 / f.length) : x,
      y: combat ? 505 + (i % 2 === 0 ? 16 : -22) : y,
      h: combat ? (f.length > 4 ? 190 : 224) : frontMax(s) > 4 ? 226 : 260,
      flip: combat,
      dead: false,
    }
  })
  if (combat) {
    const enemies = s.b!.enemies
    for (const [i, e] of enemies.entries()) {
      const boss = s.wave % 5 === 0 && i === 0
      a.push({
        uid: -i - 1,
        skin: String(e.id),
        id: e.id,
        x: 1190 + (i - (enemies.length - 1) / 2) * Math.min(267, 660 / enemies.length),
        y: 506 + (i % 2 === 0 ? 15 : -22),
        h: boss ? 279 : 205,
        flip: false,
        dead: !e.hp,
      })
    }
  }
  return a
}
