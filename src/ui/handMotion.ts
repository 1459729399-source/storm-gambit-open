import { useLayoutEffect, useRef } from 'react'
import type { Signal } from '../stage/timing'
import { actors } from '../stage/layout'
import type { Game, Unit } from '../engine/model'

type Frame = { x: number; y: number; w: number; node: HTMLElement }
const ease = 'cubic-bezier(.22,.78,.19,1)'

function flyingCopy(overlay: HTMLElement, art: HTMLElement, at: Frame) {
  const clone = art.cloneNode(true) as HTMLButtonElement
  for (const key of ['source', 'spot', 'card', 'ritual']) delete clone.dataset[key]
  clone.inert = true
  clone.tabIndex = -1
  clone.removeAttribute('aria-describedby')
  clone.classList.remove('gripped', 'over', 'unpaid', 'pairable')
  clone.classList.add('launched')
  clone.querySelectorAll('.tooltip,.shimmer,.mergeTag').forEach((node) => node.remove())
  Object.assign(clone.style, {
    left: at.x - at.w / 2 + 'px',
    top: at.y + 'px',
    width: at.w + 'px',
  })
  overlay.appendChild(clone)
  return clone
}

// Measure in the board's own coordinates. All cards share a baseline, including
// the taller rituals, which use negative IDs here to distinguish them from draws.
export function useHandMotion(s: Game, signal: Signal | undefined, reduce: boolean, rituals: Unit[]) {
  const ref = useRef<HTMLDivElement>(null)
  const flights = useRef<HTMLDivElement>(null)
  const previous = useRef(new Map<number, Frame>())
  const running = useRef(new Set<Animation>())
  const layout =
    s.b!.hand.map((c) => c.cid + '-' + c.rank).join(',') + '/' + rituals.map((u) => u.uid).join(',')
  // Passion updates on impact. Re-measure on that frame without cutting short
  // a merge already in progress for this action.
  useLayoutEffect(() => {
    const animations = running.current,
      overlay = flights.current
    return () => {
      for (const a of animations) a.cancel()
      animations.clear()
      overlay?.replaceChildren()
    }
  }, [signal?.id, reduce])

  useLayoutEffect(() => {
    const root = ref.current,
      overlay = flights.current
    if (!root || !overlay) return
    const old = previous.current
    const frames = new Map<number, Frame>()
    for (const node of root.querySelectorAll<HTMLElement>(':scope > button')) {
      frames.set(node.dataset.ritual ? -Number(node.dataset.ritual) : Number(node.dataset.card), {
        x: node.offsetLeft + node.offsetWidth / 2,
        y: node.offsetTop,
        w: node.offsetWidth,
        node,
      })
    }
    previous.current = frames
    if (reduce) return
    const fx = signal?.fx,
      pace = Math.max(1, signal?.speed ?? 1)
    const animate = (node: HTMLElement, keys: Keyframe[], duration: number, easing = 'linear', delay = 0) => {
      const anim = node.animate(keys, {
        duration: duration / pace,
        delay: delay / pace,
        easing,
        fill: node.parentElement === overlay ? 'both' : 'backwards',
      })
      running.current.add(anim)
      anim.onfinish = () => {
        running.current.delete(anim)
        if (node.parentElement === overlay) node.remove()
      }
    }

    const merged = new Set<number>()
    for (const [id, before] of old) {
      if (!fx || frames.has(id)) continue
      let target = fx.combined?.[id]
      // Follow chain merges through to the final card in the hand.
      for (let i = 0; i < 3 && target !== undefined && fx.combined?.[target]; i++)
        target = fx.combined[target]
      const into = target !== undefined ? frames.get(target) : undefined
      if (target !== undefined && into) {
        const other = old.get(target)
        if (!other || merged.has(target)) continue
        merged.add(target)
        // The live survivor already shows its new rank. The departing card
        // still has the artwork and stars of both original copies.
        // Leave the right edge anchored. The cards to the left slide into
        // the freed space only once the two faces have met.
        const seam = Math.max(before.w, into.x - before.w / 2)
        for (const from of [before, other]) {
          const dir = from.x < (from === before ? other : before).x ? -1 : 1
          const shift = into.x - from.x
          const clone = flyingCopy(overlay, before.node, from)
          const contact = seam - from.x + dir * from.w * 0.5
          animate(
            clone,
            [
              { transform: 'none', opacity: 1, easing: 'ease-out' },
              {
                transform: `translate(${contact}px,-9px) rotate(${-dir * 3}deg)`,
                offset: 0.42,
                opacity: 1,
                filter: 'brightness(1.08)',
              },
              {
                transform: `translate(${contact - dir * 9}px,-9px)`,
                offset: 0.61,
                opacity: 1,
                filter: 'brightness(1.4)',
              },
              { transform: `translate(${shift}px,-3px) scale(.95)`, opacity: 0, filter: 'brightness(2.35)' },
            ],
            330,
          )
        }
        const spark = document.createElement('i')
        spark.className = 'joinSpark'
        Object.assign(spark.style, {
          left: seam - into.w / 2 + 'px',
          top: into.y + 'px',
          width: into.w + 'px',
          height: into.node.offsetHeight + 'px',
        })
        overlay.appendChild(spark)
        animate(
          spark,
          [
            { opacity: 0, transform: 'scale(.04,.2)' },
            { opacity: 1, transform: 'scale(.35,1.18)', offset: 0.25 },
            { opacity: 1, transform: 'scale(1.02,1)', offset: 0.4 },
            { opacity: 0.9, transform: `translateX(${into.x - seam}px) scale(1,.9)`, offset: 0.72 },
            { opacity: 0, transform: `translateX(${into.x - seam}px) scale(1.19,.6)` },
          ],
          355,
          'linear',
          72,
        )
        animate(
          into.node,
          [
            { opacity: 0, transform: 'scale(.88)' },
            { opacity: 0, transform: 'scale(.88)', offset: 0.41 },
            { opacity: 1, transform: 'scale(1.075)', offset: 0.64 },
            { opacity: 1, transform: 'none' },
          ],
          500,
        )
      } else if (fx.spent === id || (id < 0 && fx.clip === 'unique' && -id === fx.actor)) {
        const clone = flyingCopy(overlay, before.node, before)
        const actor = actors(s).find((a) => a.uid === fx.actor)
        const dx = ((actor?.x ?? 456) - root.offsetLeft - before.x) * 0.32
        animate(
          clone,
          [
            { transform: 'none', opacity: 1 },
            {
              transform: `translate(${dx * 0.37}px,-60px) rotate(${Math.sign(dx) * 5}deg) scale(1.04)`,
              opacity: 0.95,
              filter: 'brightness(1.32)',
              offset: 0.41,
            },
            {
              transform: `translate(${dx}px,-159px) scale(.28)`,
              opacity: 0,
              filter: 'brightness(2.4) saturate(.6)',
            },
          ],
          380,
          'cubic-bezier(.22,.51,.4,.98)',
        )
      }
    }
    let deal = 0
    for (const [id, item] of frames) {
      if (merged.has(id)) continue
      const before = old.get(id)
      if (!before) {
        animate(
          item.node,
          [
            { transform: 'translate(-45px,16px) scale(.93)', opacity: 0 },
            { transform: 'none', opacity: 1 },
          ],
          310,
          ease,
          deal++ * 24,
        )
        continue
      }
      const offset = before.x - item.x
      if (Math.abs(offset) < 1 && before.w === item.w) continue
      const hold = offset < 0 && [...merged].some((target) => frames.get(target)!.x > item.x)
      animate(
        item.node,
        [
          { translate: offset + 'px 0px', scale: String(before.w / item.w) },
          { translate: '0px 0px', scale: '1' },
        ],
        hold ? 220 : 330,
        ease,
        hold ? 194 : 0,
      )
    }
  }, [layout, signal?.id, reduce])
  return { ref, flights }
}
