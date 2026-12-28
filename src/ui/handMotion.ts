import { useLayoutEffect, useRef } from 'react'
import type { Signal } from '../stage/timing'
import { actors } from '../stage/layout'
import type { Game } from '../engine/model'

type Frame = { x: number; y: number; w: number; node: HTMLElement }
const ease = 'cubic-bezier(.22,.78,.19,1)'

// Layout positions are in the board's own 1600×900 coordinate system, so the
// same move works on a small screen and in a maximized window.
export function useHandMotion(s: Game, signal: Signal | undefined, reduce: boolean) {
  const ref = useRef<HTMLDivElement>(null)
  const flights = useRef<HTMLDivElement>(null)
  const previous = useRef(new Map<number, Frame>())
  const layout = s.b!.hand.map((c) => c.cid + '-' + c.rank).join(',')
  useLayoutEffect(() => {
    const root = ref.current,
      overlay = flights.current
    if (!root || !overlay) return
    const old = previous.current
    const frames = new Map<number, Frame>()
    for (const node of root.querySelectorAll<HTMLElement>(':scope > [data-card]')) {
      frames.set(Number(node.dataset.card), {
        x: node.offsetLeft + node.offsetWidth / 2,
        y: node.offsetTop,
        w: node.offsetWidth,
        node,
      })
    }
    previous.current = frames
    if (!signal || reduce || !old.size) return
    const { fx, speed } = signal
    const speedRatio = Math.max(1, speed)
    const animations: Animation[] = []
    for (const [id, item] of frames) {
      const before = old.get(id)
      if (!before) continue
      const offset = before.x - item.x
      if (Math.abs(offset) < 1) continue
      const rise = Math.abs(offset) > 200 ? -22 : -6
      animations.push(
        item.node.animate(
          [
            { translate: offset + 'px 0px', scale: String(before.w / item.w) },
            { translate: offset * 0.39 + 'px ' + rise + 'px', scale: '1.02', offset: 0.54 },
            { translate: '0px 0px', scale: '1' },
          ],
          { duration: 330 / speedRatio, easing: ease },
        ),
      )
    }
    for (const [id, before] of old) {
      if (frames.has(id)) continue
      let target = fx.combined?.[id]
      // A chain can promote a card that is immediately merged a second time.
      for (let i = 0; i < 3 && target !== undefined && fx.combined?.[target]; i++)
        target = fx.combined[target]
      const into = target !== undefined ? frames.get(target) : undefined
      if (!into && fx.spent !== id) continue
      const clone = before.node.cloneNode(true) as HTMLButtonElement
      clone.removeAttribute('data-source')
      clone.removeAttribute('data-spot')
      clone.removeAttribute('data-card')
      clone.setAttribute('aria-hidden', 'true')
      clone.inert = true
      clone.tabIndex = -1
      clone.classList.remove('gripped', 'over', 'unpaid')
      clone.classList.add('launched')
      clone.querySelector('.tooltip')?.remove()
      clone.querySelector('.shimmer')?.remove()
      Object.assign(clone.style, {
        left: before.x - before.w / 2 + 'px',
        top: before.y + 'px',
        width: before.w + 'px',
      })
      overlay.appendChild(clone)
      const actor = actors(s).find((a) => a.uid === fx.actor)
      const dx = into ? into.x - before.x : ((actor?.x || 456) - root.offsetLeft - before.x) * 0.32
      const bend = into ? -31 : -60,
        dy = into ? 0 : -159
      const anim = clone.animate(
        [
          { transform: 'translate(0,0)', opacity: 1, filter: 'brightness(1)' },
          {
            transform:
              'translate(' +
              dx * 0.37 +
              'px,' +
              bend +
              'px) rotate(' +
              Math.sign(dx) * 5 +
              'deg) scale(1.04)',
            opacity: 0.95,
            filter: 'brightness(1.32)',
            offset: 0.41,
          },
          {
            transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + (into ? 0.88 : 0.28) + ')',
            opacity: 0,
            filter: 'brightness(2.4) saturate(.6)',
          },
        ],
        { duration: (into ? 332 : 380) / speedRatio, easing: 'cubic-bezier(.22,.51,.4,.98)', fill: 'both' },
      )
      anim.onfinish = () => clone.remove()
      animations.push(anim)
    }
    return () => {
      for (const a of animations) a.cancel()
      overlay.replaceChildren()
    }
  }, [layout, signal?.id, reduce])
  return { ref, flights }
}
