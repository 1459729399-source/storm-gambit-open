import { badge, media } from './labels'
// Optional icons. Every missing file falls back to a trait label.
export const traitIcons: Record<string, string> = {
  电能: 'Logo_buff9.png',
  薪血: 'Logo_buff22.png',
  额外行动: 'Logo_buff18.png',
  仪式: 'Logo_buff21.png',
  启示: 'Logo_buff23.png',
  中毒: 'Logo_buff14.png',
  守护: 'Logo_buff26.png',
  升阶: 'Logo_buff12.png',
  缄默: 'Buff-3206.png',
  幕后策应: 'Rule-104.png',
  重塑秘藏: 'Logo_buff20.png',
  机械升华: 'Logo_buff15.png',
  薪火君主: 'Logo_buff13.png',
  冥河摆渡: 'Logo_buff11.png',
  作者之笔: 'Logo_buff27.png',
  星海观测: 'Logo_buff4.png',
  享乐宝库: 'Buff-9322.png',
  百灵百验: 'Rule-204.png',
  羁绊: 'Logo_buff29.png',
}
export const traitIcon = (name: string) =>
  media('affinity/' + traitIcons[name], () => badge(name.slice(0, 2), Object.keys(traitIcons).indexOf(name)))
