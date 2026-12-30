import { hasMedia } from '../data/labels'
import type { Game, FX } from '../engine/model'
import motions from '../data/motion'
import { battleUnit, heroes, rig } from '../engine/model'
import { spells } from '../data/spells'

export type Motif =
  | 'quill'
  | 'fire'
  | 'prism'
  | 'volts'
  | 'ink'
  | 'leaf'
  | 'toxin'
  | 'orbit'
  | 'mirror'
  | 'frost'
  | 'red'
  | 'lance'
  | 'aim'
  | 'harp'
  | 'eclipse'
  | 'bloom'
  | 'shield'
  | 'hour'
  | 'gold'
  | 'enemy'
type Style = [Motif, Motif, Motif, string]
const motifs: Record<number, Style> = {
  3035: ['lance', 'bloom', 'lance', '朝阳满弓'],
  3013: ['frost', 'quill', 'frost', '静默鸟群'],
  3033: ['volts', 'volts', 'volts', '短波寂静'],
  3045: ['red', 'mirror', 'shield', '闭幕致意'],
  3041: ['prism', 'orbit', 'prism', '弧光预言'],
  3043: ['aim', 'shield', 'prism', '棱面回击'],
  3071: ['toxin', 'orbit', 'orbit', '轮转的刻度'],
  3010: ['hour', 'volts', 'hour', '机械涟漪'],
  3051: ['red', 'eclipse', 'eclipse', '夜幕来临'],
  3003: ['leaf', 'toxin', 'leaf', '石林回响'],
  3073: ['fire', 'fire', 'fire', '擂台终响'],
  3082: ['frost', 'frost', 'frost', '融冰时分'],
  3053: ['bloom', 'bloom', 'gold', '流萤漫天'],
  3065: ['quill', 'quill', 'ink', '未完之卷'],
  3079: ['mirror', 'shield', 'gold', '秩序重组'],
  3081: ['fire', 'harp', 'harp', '余音不熄'],
  3023: ['quill', 'quill', 'quill', '留白的余韵'],
  3006: ['aim', 'aim', 'aim', '微风的准星'],
  3024: ['mirror', 'bloom', 'mirror', '气球圆舞会'],
  3030: ['leaf', 'bloom', 'leaf', '深林泉涌'],
  3028: ['prism', 'bloom', 'prism', '星辰折射'],
  3031: ['shield', 'lance', 'mirror', '光谱尽头'],
  3020: ['aim', 'red', 'lance', '夜色的另一端'],
  3036: ['shield', 'volts', 'volts', '电流防线'],
  3018: ['toxin', 'lance', 'toxin', '伦敦的雾'],
  3026: ['aim', 'red', 'aim', '林间回声'],
  3143: ['volts', 'prism', 'volts', '超导实验'],
  3047: ['toxin', 'bloom', 'bloom', '试剂与花'],
  3009: ['toxin', 'leaf', 'toxin', '炼金余沫'],
  3052: ['shield', 'lance', 'shield', '巴别之塔'],
  3025: ['harp', 'orbit', 'harp', '午夜电波'],
  3063: ['prism', 'quill', 'prism', '忠诚的命题'],
  3037: ['eclipse', 'shield', 'eclipse', '归途的祷告'],
  3074: ['shield', 'leaf', 'leaf', '孢子盛放'],
  3004: ['aim', 'aim', 'aim', '穿云航迹'],
  3066: ['prism', 'prism', 'prism', '补充公式'],
  3083: ['fire', 'red', 'fire', '花朝如梦'],
  3097: ['aim', 'fire', 'aim', '猎人之眼'],
  3107: ['volts', 'volts', 'volts', '离子风暴'],
  3088: ['red', 'red', 'red', '血红领域'],
  3098: ['toxin', 'eclipse', 'toxin', '湖畔余毒'],
  3062: ['hour', 'aim', 'hour', '窃走的时间'],
  3080: ['mirror', 'bloom', 'mirror', '镜中的共情'],
  3105: ['quill', 'lance', 'quill', '风速力场'],
  3109: ['harp', 'bloom', 'harp', '潮声协奏'],
  3104: ['toxin', 'ink', 'toxin', '古巫剧毒'],
  3056: ['leaf', 'toxin', 'leaf', '林野之梦'],
  3108: ['harp', 'harp', 'harp', '四重奏'],
  3113: ['prism', 'frost', 'hour', '重现'],
  3125: ['bloom', 'red', 'bloom', '猩红果实'],
  3084: ['ink', 'quill', 'ink', '骨相术阵'],
  3094: ['fire', 'fire', 'fire', '烈焰护铠'],
  3087: ['harp', 'bloom', 'harp', '海的回声'],
  3086: ['volts', 'volts', 'volts', '真理奇点'],
  3120: ['red', 'shield', 'red', '血海创世'],
  3128: ['eclipse', 'lance', 'eclipse', '冥河彼岸'],
  3114: ['quill', 'ink', 'ink', '终章改写'],
  3048: ['mirror', 'orbit', 'orbit', '星海真身'],
  3156: ['gold', 'hour', 'gold', '黄金帝国'],
  3146: ['harp', 'bloom', 'harp', '万象归宗'],
}
export const palette: Record<Motif, [string, string]> = {
  quill: ['#efac58', '#fff3c9'],
  fire: ['#ff542e', '#ffcd6e'],
  prism: ['#54b6f0', '#e3fbff'],
  volts: ['#4aa3ff', '#c1feff'],
  ink: ['#b19269', '#fff1d3'],
  leaf: ['#7ec69a', '#ecffba'],
  toxin: ['#8add5d', '#deff8c'],
  orbit: ['#7684ff', '#fffaff'],
  mirror: ['#7dd9dc', '#fdffff'],
  frost: ['#65d2ed', '#fbffff'],
  red: ['#f92e43', '#ffc4a0'],
  lance: ['#eeb45d', '#ffffff'],
  aim: ['#f19c57', '#ffefb2'],
  harp: ['#57d8d7', '#fff6c9'],
  eclipse: ['#9877e8', '#ecd2fe'],
  bloom: ['#4ed7a7', '#eaffbe'],
  shield: ['#65bbf6', '#d9faff'],
  hour: ['#f6af59', '#fff2aa'],
  gold: ['#ffa82f', '#fff1af'],
  enemy: ['#da5e4d', '#ffc295'],
}
export type Signal = {
  card?: 0 | 1
  realm?: string
  fx: FX
  id: number
  hit: number
  span: number
  speed: number
  motif: Motif
  hero: number
  big: boolean
  over: boolean
  party: boolean
  title: string
  accent: number
  enemy: boolean
  legend: boolean
  giant: boolean
  clip: string
  natural: boolean
  launch: number
}
export function plan(s: Game, fx: FX, speed: number, reduced: boolean, natural = false): Signal {
  if (!fx.clip && (fx.volleys?.length || fx.fields?.length)) fx = { ...fx, clip: 'resonance' }
  const unit = battleUnit(s, fx.actor),
    hero = unit?.id || 0
  const big = fx.clip === 'unique',
    over = fx.name === '超限狂想',
    enemy = fx.clip === 'enemy'
  const slot = big ? 2 : fx.clip === 'skill2' ? 1 : 0
  const legend = !!(big && unit && unit.stars === 3 && heroes[hero].cost === 5)
  const giant = hero === 3048 && (over || legend)
  const style = motifs[hero]
  const motif: Motif =
    enemy && fx.strikers?.length === 0
      ? fx.guards?.length
        ? 'shield'
        : fx.fields?.includes('启示')
          ? 'orbit'
          : 'hour'
      : fx.clip === 'command'
        ? (['hour', 'harp', 'shield', 'ink'][s.edict] as Motif)
        : enemy
          ? 'enemy'
          : style?.[slot] || 'hour'
  const p = spells[hero]?.[slot]
  // Special item cards reuse skill animations but have different names. Only
  // genuine roster cards use the corresponding actor-specific choreography.
  const card =
    unit &&
    slot !== 2 &&
    (fx.clip === 'skill1' || fx.clip === 'skill2') &&
    heroes[hero].skills[slot].name === fx.name
      ? slot
      : undefined
  const party =
    card !== undefined || (big && !!p)
      ? !(p.power || p.poison)
      : !enemy && !fx.events.some((v) => v.target < 0) && (!p?.power || !!(p.shield || p.heal || p.buff))
  const accent = fx.rank || 1
  const table = motions
  const motion = unit ? table[rig(hero, unit.stars)]?.[over ? 3 : slot] : undefined
  const compact = reduced
    ? 0.24
    : legend
      ? 3.78
      : giant
        ? 3.39
        : fx.clip === 'command'
          ? 1.34
          : big
            ? over
              ? 3.02
              : 2.52
            : enemy
              ? 1.26
              : fx.clip === 'resonance'
                ? 1.06
                : !fx.actor
                  ? 0.58
                  : accent === 3
                    ? 1.48
                    : 1.12
  const span = natural && motion && !reduced ? Math.max(motion.duration, big ? 2.45 : 1.12) : compact
  const nominal = reduced
    ? 0.02
    : legend
      ? 2.13
      : giant
        ? 1.97
        : fx.clip === 'command'
          ? 0.67
          : big
            ? over
              ? 1.74
              : 1.42
            : enemy
              ? 0.56
              : fx.clip === 'resonance'
                ? 0.46
                : !fx.actor
                  ? 0.23
                  : accent === 3
                    ? 0.74
                    : motif === 'aim'
                      ? 0.42
                      : 0.51
  const timing = motion && !reduced ? motion.release : null
  const contact =
    timing === null ? nominal : span * Math.min(0.74, Math.max(big ? 0.51 : 0.34, timing + 0.12))
  const hit = natural ? contact : nominal * 0.46 + contact * 0.54
  const launch = Math.max(0.045, hit - Math.min(big ? 0.72 : 0.37, hit * (big ? 0.41 : 0.64)))
  const realmFile = 'realms/' + hero + '.png'
  const realm =
    big && !reduced && heroes[hero]?.cost === 5
      ? hasMedia(realmFile)
        ? './' + realmFile
        : 'radial-gradient(ellipse at 62% 40%, ' + palette[motif][0] + '99, #0b101a 79%)'
      : undefined
  return {
    card,
    realm,
    fx,
    id: performance.now(),
    clip: motion?.clip || fx.clip,
    natural,
    launch,
    speed,
    hero,
    motif,
    party,
    big,
    over,
    enemy,
    legend,
    giant,
    span,
    hit,
    title: big ? style?.[3] || fx.name : fx.name,
    accent,
  }
}
