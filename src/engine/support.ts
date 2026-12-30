import { has, heroes, rear, front, units, skillKey, type Game } from './model'
import { core } from '../data/rules'
import { atk, tiers, teamItem } from './town'
import { spells } from '../data/spells'

// A comparison of visible attack values only. Moving a support or breaking
// a trait can be costly, so the hint opens the dossier and never moves anyone.
export function frontAlternative(s: Game) {
  const last = s.history.at(-1)
  if (s.phase !== 'prep' || s.discoveries?.length || !last || (last.win && last.turn < 9)) return
  const deployed = front(s)
  if (!deployed.length) return
  const current = Math.max(...deployed.map((u) => atk(s, u)))
  const unit = units(s, 5, 20)
    .filter((u) => spells[u.id].slice(0, 2).some((p, i) => p.power && !s.seals.includes(skillKey(u, i))))
    .sort((a, b) => atk(s, b) - atk(s, a))[0]
  if (!unit || atk(s, unit) < current * 1.2) return
  return { unit, index: s.slots.indexOf(unit), power: atk(s, unit), current, last }
}

export const assistFactor = (t: Record<string, number>) =>
  (({ 2: 1.35, 4: 1.8, 6: 2.5 }) as Record<number, number>)[t.幕后策应] || 1
export const activeDomains = (t: Record<string, number>) =>
  Object.keys(t)
    .filter((k) => t[k] && core.includes(k))
    .sort((a, b) => t[b] - t[a])
    .slice(0, 2)

export const resistCap = (s: Game) => (has(s, 31) ? 95 : 85)
export function resistSources(s: Game, t = tiers(s)) {
  return {
    基础: 15,
    薪血羁绊: t.薪血 >= 6 ? 25 : t.薪血 ? 10 : 0,
    '残钟 · 幕后': rear(s).some((u) => u.id === 3037) ? Math.round(15 * assistFactor(t)) : 0,
    装备: teamItem(s, 'G') * 8 + teamItem(s, 'EG') * 15 + teamItem(s, 'GG') * 25,
    应急死抗: has(s, 5) ? 15 : 0,
    不灭死抗宣言: has(s, 31) ? 40 : 0,
  }
}
export const openingResist = (s: Game, t = tiers(s)) =>
  Math.min(
    resistCap(s),
    Object.values(resistSources(s, t)).reduce((a, b) => a + b, 0),
  )
export function resistRate(s: Game) {
  if (!s.b) return openingResist(s)
  return Math.max(0, Math.min(resistCap(s), s.b.resist + (s.b.turnBuff.resist || 0)))
}
export const guaranteedResist = (s: Game) =>
  !!s.b?.stats.immortal ||
  !!(s.b && s.b.stats.lastStand >= s.b.turn) ||
  (!s.b?.stats.lastStand && tiers(s).薪血 >= 8)

// Only the rear position grants these effects. Five-cost traits still apply in either row.
type Skill = [name: string, text?: string, field?: string]
const skills: Record<number, Skill> = {
  3023: ['开篇寄语', '每回合打出的第一张牌增伤 12%。'],
  3006: ['半途截击', '敌人从半血以上跌至半血以下时，补射一次 110% 追击。'],
  3024: ['派对余兴', '回合末回复小队 6% 生命，敌方本轮每次攻击后由前线反击。'],
  3030: ['泉涌'],
  3028: ['星图校准', '回合开始时提供 3 点启示。', '启示'],
  3031: ['铅晶屏障'],
  3020: ['侧翼破甲', '我方现实攻击计算伤害时，敌人的现实防御降低 15%。'],
  3036: ['余电回收', '净化或打出衍生牌时，电场充能 12 点。', '电能'],
  3018: ['雾中来客'],
  3026: ['猎获'],
  3035: ['猎队先声'],
  3013: ['冻枝'],
  3033: ['夜间重播', undefined, '电能'],
  3045: ['最后一幕'],
  3143: ['弱点验证'],
  3047: ['回春药剂', '回合末回复 8% 生命。有效治疗还能为薪火熔炉充能。'],
  3009: ['迟效药剂'],
  3052: ['屏障共振', '获得的护盾额外增加 20%，有协奏追击链时还会为其充能。'],
  3025: ['序曲', '每回合首次释放仪式时，额外获得 6 点启示。', '启示'],
  3063: ['沉思'],
  3037: ['临终祷告'],
  3074: ['孢子共生', '每回合首次电场落雷或薪火满槽时，回复 10% 生命并获得等量护盾。'],
  3004: ['侧风追猎'],
  3041: ['群星指引'],
  3043: ['钻面折光'],
  3071: ['双面铜钱'],
  3010: ['杠杆原理'],
  3066: ['灵光演算'],
  3083: ['陈酿', '回合开始时，前线攻击最高的角色本回合增伤 12%。'],
  3097: ['远距勘破', '每次合卡后，对生命最高的敌人发动一次 85% 追击。'],
  3107: ['感应电弧', '电场充能增加 30%，电场达到 2 级后回合末自动落雷。', '电能'],
  3088: ['血雾'],
  3098: ['长驻毒幕'],
  3062: ['既定计划'],
  3080: ['共情回响'],
  3051: ['不眠之夜'],
  3003: ['树下长眠'],
  3073: ['擂台余温'],
  3082: ['冰封河床'],
  3105: ['风速递增'],
  3109: ['潮汐回声'],
  3104: ['古巫剧毒'],
  3056: ['林间猎场'],
  3108: ['四重奏', '回合末即兴咒语多发 3 弹，所有即兴咒语伤害提高 30%。', '启示'],
  3113: ['预先演算', '前两个回合开始时，额外获得 1 点算力。'],
  3125: ['血藤结晶'],
  3084: ['占墨'],
  3094: ['熔铸回击'],
  3087: ['高歌'],
  3053: ['灯下拾光'],
  3065: ['页间书签'],
  3079: ['秩序归位'],
  3081: ['谢幕灯火'],
  3086: ['并联放电', '每回合打出第 2 张牌后，向当前目标释放一次攻击力 120% 的本源电弧。'],
  3120: ['余烬复燃', '每场首次受创后存活且生命不足 40% 时，回复最大生命的 18%。'],
  3128: ['渡口引灯', '每回合首次释放仪式后，对生命比例最低的敌人追加攻击力 150% 的本源创伤。'],
  3114: ['页边批注', '每回合首次合成手牌时，额外回复 1 点算力。'],
  3048: ['星弦庇护', '每回合首次受到敌人攻击前，获得相当于星帆攻击力 90% 的护盾。'],
  3156: ['头彩', '每场首次击败敌人时，获得 2 金币和 20 点银钥。与金衡其他技能共享每战 5 金上限。'],
  3146: ['和声起拍', '每回合开始，激情最低的一名前线角色获得 20% 激情。'],
}
export function rearSkill(id: number) {
  const [name, text, field] = skills[id]
  return { name, text: text ?? heroes[id].support, field }
}
