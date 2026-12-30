// Damage is measured in multiples of the caster's ATK, healing in fractions of shared HP.
export const secondaryPower = 0.7
export type Spell = {
  power?: number
  all?: boolean
  shield?: number
  heal?: number
  weak?: number
  frail?: number
  expose?: number
  buff?: number
  defend?: number
  burn?: number
  poison?: number
  draw?: number
  energy?: number
  charge?: number
  insight?: number
  counter?: number
  stun?: number
  crit?: number
  cards?: number
  clean?: boolean
  melt?: boolean
  mana?: number
  hits?: number
  follow?: number
  regen?: number
  drain?: number
  field?: number
}
export const spells: Record<number, [Spell, Spell, Spell]> = {
  3023: [
    { power: 1.9, stun: 0.25 },
    { buff: 0.25, defend: 0.2 },
    { power: 3.2, all: true, expose: 2 },
  ],
  3006: [{ power: 2, frail: 2 }, { power: 2.65 }, { power: 5.4, crit: 0.45 }],
  3024: [{ power: 1.5, shield: 1.8 }, { heal: 0.08 }, { heal: 0.22, shield: 3.5, counter: 0.8 }],
  3030: [
    { burn: 0.045, power: 3 },
    { heal: 0.12, weak: 1 },
    { all: true, power: 3.4, weak: 3 },
  ],
  3028: [
    { power: 2, insight: 2 },
    { heal: 0.065, draw: 1 },
    { power: 3.4, all: true, insight: 6 },
  ],
  3031: [{ shield: 4 }, { power: 1.6 }, { shield: 6, defend: 0.3, all: true, weak: 2 }],
  3020: [{ all: true, power: 1.25, expose: 2 }, { power: 2.1 }, { power: 5.5, stun: 1 }],
  3036: [
    { shield: 2.5, charge: 15 },
    { clean: true, charge: 25, energy: 15 },
    { all: true, shield: 5, charge: 45, clean: true },
  ],
  3018: [
    { all: true, poison: 2, weak: 2 },
    { power: 1.85, expose: 2 },
    { power: 2.8, all: true, poison: 4 },
  ],
  3026: [{ power: 2.2 }, { shield: 1.8, counter: 1.1 }, { power: 1.65, hits: 3 }],
  3035: [{ power: 1.95 }, { power: 1.2, all: true, energy: 7 }, { power: 3.05, all: true, energy: 15 }],
  3013: [{ power: 1.85, weak: 2 }, { defend: 0.19 }, { power: 3.05, all: true }],
  3033: [
    { power: 1.95, charge: 18 },
    { power: 1.25, all: true, expose: 2, weak: 1 },
    { power: 3.1, all: true, charge: 45 },
  ],
  3045: [{ power: 1.55, shield: 1.75 }, { shield: 3.8 }, { shield: 5.5, counter: 1.35 }],
  3143: [
    { power: 2.1, charge: 20 },
    { power: 1.25, expose: 2, all: true },
    { power: 3.25, all: true, charge: 55 },
  ],
  3047: [
    { power: 1.7, frail: 2 },
    { heal: 0.13, defend: 0.2 },
    { heal: 0.3, stun: 1 },
  ],
  3009: [
    { all: true, poison: 3 },
    { regen: 0.08, heal: 0.045 },
    { power: 2, all: true, heal: 0.16, melt: true },
  ],
  3052: [{ shield: 4.6 }, { power: 1.7 }, { counter: 2.3, shield: 6 }],
  3025: [
    { power: 2.1, crit: 0.4, insight: 3 },
    { power: 1.4, all: true, crit: 0.3, weak: 1 },
    { power: 3.1, all: true, defend: 0.8 },
  ],
  3063: [
    { power: 2, expose: 1 },
    { buff: 0.32, cards: 1 },
    { buff: 0.55, cards: 2, energy: 15 },
  ],
  3037: [{ power: 1.6, weak: 2 }, { shield: 2 }, { heal: 0.18, defend: 0.35 }],
  3074: [
    { burn: 0.08, shield: 6, charge: 20 },
    { power: 1.6, frail: 2, crit: 0.35 },
    { power: 3.2, energy: 50, charge: 50, all: true },
  ],
  3004: [
    { power: 1.95, crit: 0.45 },
    { power: 1.5, all: true },
    { power: 5.3, crit: 0.55 },
  ],
  3041: [
    { power: 1.95, frail: 2 },
    { power: 1.48, all: true, insight: 3 },
    { power: 5.2, crit: 0.35 },
  ],
  3043: [{ power: 2.25, expose: 2 }, { shield: 3.9, defend: 0.1 }, { power: 5.05 }],
  3071: [
    { power: 1.7, poison: 1 },
    { power: 1.16, all: true, frail: 2 },
    { power: 2.75, all: true, poison: 3 },
  ],
  3010: [{ power: 2.3 }, { power: 1.36, all: true, weak: 1, charge: 15 }, { power: 3.4, all: true }],
  3066: [
    { power: 2.3, insight: 3 },
    { buff: 0.3, insight: 4 },
    { power: 3.3, all: true, insight: 8, follow: 1 },
  ],
  3083: [{ power: 2.7 }, { power: 1.65, crit: 0.6, follow: 1 }, { power: 3.5, all: true, follow: 2 }],
  3097: [
    { power: 1.65, frail: 3 },
    { power: 1.25, hits: 2 },
    { power: 5.35, follow: 1 },
  ],
  3107: [
    { power: 1.6, charge: 30 },
    { buff: 0.3, charge: 25 },
    { power: 3.1, all: true, charge: 100 },
  ],
  3088: [
    { burn: 0.15, buff: 0.4 },
    { power: 1.2, all: true, drain: 0.2 },
    { power: 3.3, all: true, drain: 0.3 },
  ],
  3098: [
    { all: true, power: 1.25, poison: 2, expose: 2 },
    { power: 1.6, poison: 4 },
    { all: true, power: 2.6, poison: 6 },
  ],
  3062: [{ power: 2.35, weak: 1 }, { power: 1.5, energy: 15 }, { power: 6.2 }],
  3080: [{ shield: 3.1 }, { heal: 0.14, buff: 0.18 }, { power: 3.2, all: true }],
  3051: [
    { power: 2.2, drain: 0.22 },
    { power: 2.12, weak: 2, all: true },
    { power: 3.25, all: true, drain: 0.32 },
  ],
  3003: [{ power: 2.25 }, { power: 3.25, weak: 2 }, { power: 3.6, all: true }],
  3073: [
    { power: 2.3, crit: 0.12 },
    { power: 1.47, all: true },
    { power: 5.25, crit: 0.25 },
  ],
  3082: [{ power: 1.95, weak: 2 }, { heal: 0.12 }, { shield: 6.4, clean: true, defend: 0.15 }],
  3105: [{ power: 2.4, follow: 1 }, { power: 2 }, { power: 3.5, all: true, follow: 2 }],
  3109: [
    { power: 1.75, heal: 0.05, follow: 1 },
    { heal: 0.16, clean: true },
    { power: 2, heal: 0.23, follow: 4 },
  ],
  3104: [
    { all: true, power: 1.45, poison: 3 },
    { power: 2.25, melt: true },
    { all: true, power: 2.6, poison: 6, melt: true },
  ],
  3056: [{ power: 2.5 }, { power: 1.6, all: true, poison: 2 }, { power: 3.8, all: true }],
  3108: [
    { power: 1.6, all: true, insight: 5 },
    { buff: 0.22, insight: 6 },
    { power: 3.4, all: true, insight: 15 },
  ],
  3113: [{ power: 2.4 }, { power: 1.65, expose: 2, insight: 4 }, { power: 2, hits: 2, draw: 2 }],
  3125: [{ heal: 0.19 }, { power: 2.4, drain: 0.5 }, { heal: 0.3, energy: 35 }],
  3084: [
    { power: 2.4, frail: 3 },
    { all: true, power: 1.4, energy: 12 },
    { power: 3.1, all: true, energy: 28 },
  ],
  3094: [
    { burn: 0.1, shield: 6 },
    { shield: 2, counter: 1.8 },
    { power: 3.4, all: true, counter: 1.4 },
  ],
  3087: [
    { buff: 0.4, cards: 1 },
    { heal: 0.16, energy: 15 },
    { buff: 0.5, heal: 0.15, cards: 3 },
  ],
  3053: [
    { power: 1.92, frail: 2 },
    { heal: 0.15, clean: true },
    { power: 5.15, crit: 0.5, clean: true },
  ],
  3065: [
    { power: 2.22, weak: 2 },
    { power: 2, all: true },
    { power: 3.6, all: true, cards: 1 },
  ],
  3079: [
    { power: 2.05, weak: 2, expose: 2 },
    { clean: true, cards: 1, insight: 4, shield: 4.5 },
    { power: 5.25 },
  ],
  3081: [
    { power: 1.55, all: true },
    { all: true, expose: 2, buff: 0.16 },
    { power: 3.75, all: true },
  ],
  3086: [
    { power: 2.3, charge: 35 },
    { all: true, power: 2.65, charge: 30 },
    { all: true, power: 3.8, charge: 100 },
  ],
  3120: [
    { power: 1.3, all: true, hits: 2, burn: 0.2 },
    { heal: 0.14, shield: 4.5 },
    { power: 4, all: true, heal: 0.22 },
  ],
  3128: [{ power: 1.75, all: true, charge: 25 }, { power: 2.7 }, { power: 4, all: true }],
  3114: [
    { cards: 1, draw: 1 },
    { buff: 0.3, energy: 22 },
    { power: 3.4, all: true, mana: 1, energy: 30 },
  ],
  3048: [
    { shield: 4, counter: 0.8, insight: 8 },
    { all: true, power: 1.6, weak: 2, expose: 2 },
    { power: 4, all: true, insight: 20 },
  ],
  3156: [
    { power: 2.15, cards: 1 },
    { power: 2.75, frail: 2 },
    { power: 3.8, all: true },
  ],
  3146: [
    { draw: 1, cards: 1 },
    { power: 1.45, all: true, field: 35 },
    { power: 3.5, all: true, field: 100, energy: 20 },
  ],
}
