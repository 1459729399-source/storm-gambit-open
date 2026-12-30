import { useState } from 'react'
import { ArrowRight, ArrowLeftRight, ChevronRight, Plus } from 'lucide-react'
import { skillArt, type ArtSlot } from '../data/skillArt'
import { face, portrait } from '../engine/model'
import { guardThreshold, openingGuard } from '../engine/encounter'
import { useMatch } from './state'
import { coinLabel, Dialog, Item, Stars } from './Parts'
import { FameArt } from './FameArt'

function Portrait({ id, stars }: { id: number; stars?: number }) {
  return (
    <span className="guideHead">
      <img src={face(id)} alt="" />
      {stars && <Stars n={stars} />}
    </span>
  )
}
function Spell({ id, slot, rank }: { id: number; slot: ArtSlot; rank?: number }) {
  return (
    <span className="guideSpell">
      <img src={skillArt(id, slot)} alt="" />
      {rank && <Stars n={rank} />}
    </span>
  )
}

const pages = [
  {
    title: '如何开始',
    note: '开局示例　·　随机三人',
    art: (
      <>
        <Portrait id={3023} />
        <Portrait id={3035} />
        <Portrait id={3006} />
      </>
    ),
    rules:
      '开局随机获得 3 名一费角色，拖动上阵或点击「一键上阵」。每局有五章、25 波战斗。按 M 查看每波敌人和奖励。按 Esc 暂停、保存或读档。战败扣除理智，归零后本局结束。',
    tip: '每章第 1、4、5 波获胜后可自选一项奖励，首领还会掉落一件散件。主线通关后可继续挑战无尽模式。',
  },
  {
    title: '难度与风眼',
    note: '微雨 01　—　逆流 20',
    art: <img src={portrait(3147)} alt="" />,
    rules:
      '从第 1 档开始，通关开放下一档。通关时保留至少 80% 理智、打赢风眼，各可多开一档，最多跳到第 15 档。之后逐档开放。奖杯只记录实际通关，跳过的难度可以回头补打。',
    tip: '第 5 档起通关后可挑战一次风眼，失败不扣理智，主线战利品照常保留。第 9 档起前四章精英各多一名援敌。第 11 档起必须击败每章首领。',
  },
  {
    title: '禁位与选秀',
    note: '银阶　·　金阶　·　彩阶',
    art: (
      <>
        <FameArt id={9} />
        <FameArt id={17} />
        <FameArt id={24} />
      </>
    ),
    rules:
      '第 6、11、16、20 档起，开局分别随机禁用 1、2、3、4 条羁绊，读档沿用。点击左上角禁用标记可查看名单。保留任意一条羁绊的角色仍可招募。禁用的羁绊不生效，对应纹章无法合成。',
    tip: '1-4、3-2、4-2 备战时各选一张名人卡。每个位置可重随一次。第 5 档起首次选秀的第一次重随必出彩阶。点备战区的名人卡可查看本局效果。',
  },
  {
    title: '招募与成长',
    note: '同名同星　·　三合一',
    art: (
      <>
        <Portrait id={3013} stars={1} />
        <b>× 3</b>
        <ArrowRight />
        <Portrait id={3013} stars={2} />
      </>
    ),
    rules:
      '三个同名同星角色合成高一星。碰牌后可免费选一名高于商店一阶的角色，最高五费。赠卡能连碰，出售时不计价。开局三人保留身价。按 1–3 选奖励，右键查看详情。',
    tip: '悬停商品可核对手里还差几张。第 2 至 12 波自然刷新时，同费档会优先补一组一、二费对子。三星角色每回合第一次打出一技能免算力。',
  },
  {
    title: '商店与利息',
    note: '微雨 01　·　50 金得 5 利息',
    art: (
      <>
        <img className="guideCurrency" src={coinLabel()} alt="" />
        <b>50</b>
        <ArrowRight />
        <b>+ 5</b>
      </>
    ),
    rules:
      '按 D 刷新，F 购买经验，L 锁店。锁定后剩余商品保留到下次备战。点击商店等级查看概率。战斗结算时每 10 金产生 1 金利息，上限随难度和名人卡变化。连续胜利或失败也有奖励。',
    tip: '点金币查看收支。战斗金币即时入账。达到利息上限后，可用多余的钱升级、追星或补齐羁绊。若队伍已空又买不起店内角色，可点击「应急上阵」。',
  },
  {
    title: '前线与幕后',
    note: '前线主战　⇄　幕后共鸣',
    art: (
      <>
        <Portrait id={3081} />
        <ArrowLeftRight />
        <Portrait id={3053} />
      </>
    ),
    rules:
      '前线通常有 4 席，11 级或指定名人卡可开第 5 席。每名前线角色的两种技能各带 4 张牌，贡献全部生命。幕后最多 6 席，通常贡献 50% 生命并提供幕后技。点击「幕后」查看技能与贡献。',
    tip: '拖动角色即可换位。满员时也能点开角色选择「前线换位」或「幕后换位」。打得吃力时，看看候补里有没有更强的输出，换位前留意会失去哪项幕后技。',
  },
  {
    title: '心相与羁绊',
    note: '左轮 ＋ 沙漏　·　破晓号角',
    art: (
      <>
        <Item code="A" />
        <Plus />
        <Item code="C" />
        <ArrowRight />
        <Item code="AC" />
      </>
    ),
    rules:
      '点「心相行囊」查看配方。合成优先消耗包内散件，需要取下装备时会先向你确认。每人最多穿三件，拖到另一人身上可转交，拖到装备上可互换，拖回行囊可卸下。',
    tip: '同名角色只算一次羁绊，核心界域最多开启两个。按 G 查看羁绊各档效果。备战时可逐档演练，不会改动当前阵容。',
  },
  {
    title: '出牌与合卡',
    note: '同角色、同技能、同阶位',
    art: (
      <>
        <Spell id={3023} slot={0} rank={1} />
        <Plus />
        <Spell id={3023} slot={0} rank={1} />
        <ArrowRight />
        <Spell id={3023} slot={0} rank={2} />
      </>
    ),
    rules:
      '点击敌人锁定目标，点牌施放。拖牌瞄准可预览伤害、护盾与算力，按 Esc 取消。每回合通常有 3 点算力。按 1–8 出牌，空格结束回合并重抽 5 张。',
    tip: '同角色同技能同阶牌相邻即合，最高三阶。合成给 20% 激情、15 银钥，移牌合成再给 15 银钥。花算力移牌未合成也得 20% 激情。',
  },
  {
    title: '仪式与律令',
    note: '100% 仪式　·　200% 超限',
    art: (
      <>
        <Portrait id={3065} />
        <ArrowRight />
        <Spell id={3065} slot={2} />
      </>
    ),
    rules:
      '激情满 100% 后，点手牌左侧的拱顶牌或角色身下的仪式按钮。单体仪式需要选择敌人。二星起可继续积累紫色超限条，两条全满后释放超限。开局超过 60% 的初始激情会留到第 2 回合。',
    tip: '每人通常每回合可主动施放一次仪式。银钥跨波次保留，满槽且冷却结束后，点左下角发动律令。按 A 切换托管。开启「托管保留」后，律令由你手动释放。',
  },
  {
    title: '迎战首领',
    note: '看清意图　·　把握中断时机',
    art: (
      <>
        <Portrait id={3007} />
        <Portrait id={3095} />
        <Portrait id={3159} />
      </>
    ),
    rules:
      '第 1 章打穿骑士的盾，第 2 章先击落卫星，第 3 章清掉手里的杂讯。第 4 章在重击前打出二阶以上神秘术或仪式。终章要等暴雨预告出现，再用仪式或银钥律令中断。',
    tip:
      '主线第 11 波起，首回合敌人 ' +
      guardThreshold(11) * 100 +
      '% 生命以下的部分减伤 ' +
      openingGuard(11, 1) * 100 +
      '%，第 16 波起减伤 ' +
      openingGuard(16, 1) * 100 +
      '%。无视护盾的伤害除外。第 7 回合起，我方伤害每回合提高 20 个百分点，最高 100%。回合耗尽无法死抗。',
  },
  {
    title: '无尽暴雨',
    note: '三星五费　·　每回合一人登场',
    art: (
      <>
        <Portrait id={3086} stars={3} />
        <ArrowRight />
        <Portrait id={3128} stars={3} />
        <ArrowRight />
        <Portrait id={3156} stars={3} />
      </>
    ),
    rules:
      '第 26 波起，敌人攻防随波次成长。首回合全程减伤 50%，第 27 至 29 波依次为 60%、70%、80%，第 30 波起为 85%。无视护盾的伤害也受影响。第 2 回合恢复正常。',
    tip: '三星五费角色的被动开场生效。免费登场超限按站位每回合触发一人，每人一次，先前线后幕后，各排从左到右。把最想先用的角色往前放，留好仪式等减伤结束后再打。',
  },
] as const

export function Guide() {
  const { close } = useMatch()
  const [i, set] = useState(0)
  const page = pages[i]
  const number = (n: number) => String(n + 1).padStart(2, '0')
  return (
    <Dialog title="玩法指南" en="Field Guide" close={close} cls="guide">
      <div className="split">
        <div className="tabs">
          {pages.map(({ title }, n) => (
            <button
              key={title}
              className={i === n ? 'selected' : ''}
              aria-pressed={i === n}
              onClick={() => set(n)}
            >
              {number(n)}　{title}
              <ChevronRight size={18} />
            </button>
          ))}
        </div>
        <article aria-live="polite">
          <div className="guidePlate">
            <div>
              <span className="latin">CHAPTER {number(i)}</span>
              <h3>{page.title}</h3>
              <small>{page.note}</small>
            </div>
            <div className={'guideExample plate' + number(i)} aria-hidden>
              {page.art}
            </div>
          </div>
          <p>{page.rules}</p>
          <p>{page.tip}</p>
          <button className="ghost" onClick={() => (i === pages.length - 1 ? close() : set(i + 1))}>
            {i === pages.length - 1 ? '合上指南' : '下一页'} <ChevronRight size={16} />
          </button>
        </article>
      </div>
    </Dialog>
  )
}
