import { augments } from '../data/rules'
import './fame.css'

export const fameGrades = ['', '银阶', '金阶', '彩阶']
export const fameGrade = (id: number) => (id > 22 ? 3 : id > 10 ? 2 : 1)
export const fameCategories = [
  '',
  '利息',
  '牌库',
  '补给',
  '商店',
  '死抗',
  '算力',
  '银钥',
  '移牌',
  '复制',
  '幕后',
  '合成',
  '激情',
  '羁绊',
  '商店',
  '理智',
  '序言',
  '雨燕',
  '伏安',
  '塔守',
  '合成',
  '死抗',
  '界域',
  '等级',
  '算力',
  '前线',
  '装备',
  '羁绊',
  '复制',
  '利息',
  '出牌',
  '死抗',
  '秘藏',
]

export function FameArt({ id }: { id: number }) {
  const grade = fameGrade(id)
  const ink = ['', '#bed9ef', '#f0cc89', '#a4f0dc'][grade]
  const paper = ['', '#203849', '#513617', '#14443f'][grade]
  const code = String(id).padStart(2, '0')
  return (
    <svg
      className="fameArt"
      data-fame={id}
      role="img"
      aria-label={augments[id][0] + '卡面'}
      viewBox="0 0 100 124"
      focusable="false"
    >
      <rect x="6" y="4" width="88" height="116" rx="5" fill={paper} stroke={ink} strokeWidth="1.6" />
      <g stroke={ink} fill="none" strokeWidth=".7">
        <path d="M11 18 L20 9 H80 L89 18 V106 L80 115 H20 L11 106 Z" />
        <circle cx="50" cy="57" r="30" opacity=".5" />
        <path d="M50 21 L83 57 L50 93 L17 57 Z" opacity=".6" />
        <path d="M17 20 H34 M66 20 H83 M17 101 H26 M74 101 H83" />
      </g>
      <g fill={ink} textAnchor="middle" fontFamily="serif">
        <text x="50" y="23" fontSize="11" letterSpacing="1">
          {code}
        </text>
        <text x="50" y="64" fontWeight="bold" fontSize="20">
          {fameCategories[id]}
        </text>
        <text x="50" y="106" fontSize="12" letterSpacing="2">
          {fameGrades[grade]}
        </text>
      </g>
    </svg>
  )
}
