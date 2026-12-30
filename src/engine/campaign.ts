import { type Battle, type Enemy, type Game, type Prize, stage } from './model'

import { postGold } from './economy'

// The five scores are indexed by era, then HP phase, then action.
// 0 attack, 1 guard, 2 heavy, 3 interference, 4 multi-hit.
export const chapters = [
  {
    name: '雾港来信',
    plate: 'embankment',
    rule: '雾桥冲锋',
    clue: '骑士半血时举盾冲锋。打穿护盾就能让他错过这次行动。',
    scoring: [
      [0, 1, 2, 0],
      [2, 0, 1, 2, 0],
    ],
    thresholds: [0.5],
    ward: 0.12,
    scenes: [
      ['逆流的信', '泰晤士河上漂来一封写给你的信。邮戳比今天迟了一天。'],
      ['沉没的邮筒', '一名戏法师守在旧邮筒边，反复投递同一封信。'],
      ['第二个月亮', '水面映出两个月亮。较小的那个藏着报时台的坐标。'],
      ['玻璃中的证人', '缸里的乘客指向雾桥。送信的骑士已经等了整整一夜。'],
      ['雾桥的末班车', '骑士每次越过桥头，伦敦的钟就倒退一分钟。截下他携带的车票。'],
    ],
    ending: '车票背面印着一条街道，整条街的时钟都停在六点。',
  },
  {
    name: '停摆的长街',
    plate: 'arcade',
    rule: '卫星联击',
    clue: '每颗在场的卫星让首领多打一次。先击落卫星，半血后的连击也会减少。',
    scoring: [
      [4, 1, 0, 4],
      [4, 0, 4, 1],
    ],
    thresholds: [0.5],
    ward: 0,
    scenes: [
      ['钟表匠的橱窗', '街上的行人消失了，镜中却还留着他们经过的影子。'],
      ['掉队的指针', '秒针脱离表盘，排成一串，指向轨道尽头的电梯。'],
      ['无人放映', '一卷旧胶片正在播放明天的新闻。最后一格只剩两道圆环。'],
      ['六点的访客', '访客送来两颗银球。它们在钟声里升空，照亮水银般的天幕。'],
      ['水星过境', '卫星拖着整片天幕倒转。切断它们和水星之环的连接。'],
    ],
    ending: '散落的银球里藏着剧院的入场券，座位上已经写好了你的名字。',
  },
  {
    name: '失声的公演',
    plate: 'opera',
    rule: '杂讯回声',
    clue: '报信人把杂讯放到抽牌堆顶。每留下 1 张，他的重击增强 30%。花 1 算力清除。',
    scoring: [
      [3, 2, 0, 1],
      [3, 2, 3, 2],
    ],
    thresholds: [0.5],
    ward: 0,
    scenes: [
      ['迟到的观众', '所有座位上都放着干燥的雨伞，唯独你的那一把还在滴水。'],
      ['替身上场', '台下的掌声先于开幕响起。看不见的演员已经走近乐池。'],
      ['无面独白', '面具落地，台上的人失去了五官。他把最后一句台词塞进你手里。'],
      ['黑纱间奏', '幕布背后竖起一座钟楼。黑纱女爵要你在最后一声钟响前离开。'],
      ['钟声不谢幕', '报信人每敲一次钟，观众就忘掉一个名字。清掉回声，夺回台词。'],
    ],
    ending: '观众终于报出自己的名字。念到最后一个时，剧场变成了钟楼。',
  },
  {
    name: '第十三响',
    plate: 'belfry',
    rule: '午夜摆锤',
    clue: '女爵将要重击时，打出二阶以上神秘术或施放仪式，让本次重击只造成四成伤害。',
    scoring: [
      [0, 2, 1, 4],
      [2, 4, 2, 0],
    ],
    thresholds: [0.5],
    ward: 0.045,
    scenes: [
      ['生锈的阶梯', '每上一级台阶，你都能听见楼下的自己迟一步落脚。'],
      ['偏离的轨道', '水星之环卡住了分针。再往上一层，就是停摆的原因。'],
      ['整点排练', '报信人和无面人正在排练第十三响。缺少的最后一拍来自你的脚步。'],
      ['封存的摆锤', '钟摆内部藏着一扇车门。玻璃上的刻痕拼成了最后一班列车的车次。'],
      ['午夜迟一拍', '女爵提起摆锤。让钟摆错过正点，车门才会打开。'],
    ],
    ending: '第十三响落空了。车门后是一座空荡荡的车站，雨正从地上升起。',
  },
  {
    name: '最后一封信',
    plate: 'terminus',
    rule: '暴雨核心',
    clue: '核心在剩余 70% 和 35% 生命时转阶段。暴雨预告出现后，用仪式或银钥律令中断。',
    scoring: [
      [0, 4, 1, 2],
      [2, 0, 4, 1],
      [2, 4, 2, 0],
    ],
    thresholds: [0.7, 0.35],
    ward: 0.035,
    scenes: [
      ['空白站牌', '到站时间一栏只写着「昨天」。候车室的电话响了起来。'],
      ['回程的乘客', '电话里的人说，他正在桥头等信。车厢里全是你曾经见过的乘客。'],
      ['被剪去的一分钟', '剪票口吞下了车票。你忽然想起那封信上没有寄信人的名字。'],
      ['铃响之前', '报信人收起钟槌，站台尽头的无名者正一笔一画写下你的地址。'],
      ['暴雨核心', '信已经写好。让暴雨停止，把这个仍然存在的明天送回河的上游。'],
    ],
    ending: '你把信放进河里。明天的邮戳渐渐清晰，岸边的钟第一次向前走了一分钟。',
  },
]
export const chapterOf = (wave: number) => chapters[Math.floor((wave - 1) / 5) % chapters.length]
export const bossAt = (wave: number) => (wave % 5 ? undefined : chapterOf(wave))
export const phaseNames = ['第一阶段', '第二阶段', '第三阶段']
export const draftWaves = [4, 12, 17]
export function chapterScene(wave: number) {
  const chapter = chapterOf(wave)
  const [title, story] = chapter.scenes[(wave - 1) % 5]
  return {
    title: wave > 25 ? '余波 · ' + title : title,
    story: wave > 25 ? '首回合全程减伤。三星五费按站位每回合依次登场一人。' : story,
    chapter,
  }
}
export function routeHint(wave: number) {
  if (bossAt(wave)) return chapterOf(wave).clue
  if (draftWaves.includes(wave)) return '进入本波备战时抽取 档案 名人卡，每个位置可单独重随一次。'
  if (wave % 5 === 1) return '赢得补给战后，可在装备散件、金币和角色复制器中任选一份。'
  if (wave % 5 === 4) return '胜利可选一件散件。下一波是时代首领，优先补强前线。'
  return '查看敌方开场意图，前线决定手牌，幕后提供被动与羁绊。'
}
export function bossStep(wave: number, e: Enemy) {
  const script = bossAt(wave)
  if (!script || e.cycle === undefined) return
  const score = script.scoring[e.phase]
  e.cycle = (e.cycle + 1) % score.length
  e.intent = score[e.cycle]
}
export function shiftBoss(s: Game) {
  const boss = s.b?.enemies[0],
    script = bossAt(s.wave)
  if (!script || !boss?.hp || boss.cycle === undefined) return
  const phase = script.thresholds.filter((t) => boss.hp <= boss.max * t).length
  if (phase <= boss.phase) return
  boss.phase = phase
  boss.cycle = 0
  boss.intent = script.scoring[phase][0]
  // A previous command (including the one that crossed the threshold) cannot
  // also answer a new telegraph. Preserve overture for once-per-turn assists.
  if (s.wave % 25 === 0) s.b!.turnBuff.rainPending = 1
  const ward = Math.ceil(boss.max * script.ward)
  boss.shield += ward
  return boss.name + ' · ' + phaseNames[phase] + ' · ' + script.rule + (ward ? '　护盾 +' + ward : '')
}
export function tactic(wave: number, b: Pick<Battle, 'turnBuff' | 'enemies' | 'hand'>) {
  const e = b.enemies[0]
  if (!e?.hp || e.cycle === undefined || wave % 5) return
  const act = Math.floor((wave - 1) / 5) % 5
  const note = (text: string, countered = false) => ({ text, countered })
  if (act === 0) {
    if (e.intent === 2 && e.phase)
      return !e.shield ? note('已破盾，冲锋中断', true) : note('打穿 ' + e.shield + ' 护盾以中断冲锋')
    return note(e.phase ? '留意下一次举盾' : '半血时举盾冲锋')
  }
  if (act === 1) {
    const alive = b.enemies.slice(1).filter((x) => x.hp).length
    return alive ? note('每颗卫星额外攻击一次，剩余 ' + alive + ' 颗') : note('卫星已清除，联击削弱', true)
  }
  if (act === 2) {
    if (e.intent === 2) {
      const count = b.turnBuff.leftNoise ?? b.hand.filter((c) => c.slot === -1).length
      return count ? note('清除杂讯以消除重击增幅 +' + count * 30 + '%') : note('无杂讯，重击不再增强', true)
    }
    return note(e.intent === 3 ? '下回合将抽到 ' + (1 + e.phase) + ' 张暴雨杂讯' : '花 1 算力清除一张杂讯')
  }
  if (act === 3) {
    if (e.intent !== 2) return note('重击回合留意高阶牌与仪式')
    return b.turnBuff.highCard || b.turnBuff.overture
      ? note('摆锤偏转，重击伤害降低 60%', true)
      : note('打出二阶以上神秘术或施放仪式')
  }
  if (e.intent !== 2) return note(e.phase === 2 ? '为下次暴雨留住仪式或银钥' : '核心在 70% 和 35% 生命转阶段')
  return !b.turnBuff.rainPending && (b.turnBuff.overture || b.turnBuff.decree)
    ? note('暴雨已中断', true)
    : note('现在施放仪式或律令中断暴雨')
}
export function choicesFor(wave: number, first: string): Prize[] {
  const era = Math.ceil(wave / 5)
  const item = (code: string): Prize => ({ item: code })
  if (wave % 5 === 1) return [item(first), { gold: Math.min(9, 3 + era) }, item(era >= 4 ? '大' : '小')]
  if (wave % 5 === 4) {
    const bag = 'ABCDEFG'.replace(first, '')
    const pos = (era * 3) % bag.length
    return [item(first), item(bag[pos]), item(bag[(pos + 3) % bag.length])]
  }
  return [item(first), { gold: Math.min(10, 5 + era) }, { rolls: era >= 3 ? 4 : 3 }]
}
export function pickPrize(s: Game, index: number) {
  if (s.phase === 'reward' && s.reward?.choices?.[index] && Number.isInteger(index))
    s.reward.selection = index
}
export function receivePrize(s: Game) {
  const r = s.reward
  if (s.phase !== 'reward' || !r?.choices || r.claimed) return
  const prize = r.choices[r.selection ?? 0] ?? r.choices[0]
  if (!prize) return
  r.claimed = true
  if ('item' in prize) s.bag.push(prize.item)
  if ('gold' in prize) postGold(s, 'award', prize.gold)
  if ('rolls' in prize) s.free += prize.rolls
  const entry = s.history.at(-1)
  if (entry?.stage === stage(s.wave)) entry.prize = prize
}
