import roster from './roster.json'
import { foes } from './foes'

// Vite lists only local files present when it starts. Tests have no media directory.
declare const __STORM_MEDIA__: string[]
const localFiles = new Set(typeof __STORM_MEDIA__ === 'undefined' ? [] : __STORM_MEDIA__)
export const hasMedia = (file: string) => localFiles.has(file)
export const hasSound = [...localFiles].some((f) => /^(sounds|voices)\/.+\.mp3$/.test(f))
export const media = (file: string, whenMissing: () => string) =>
  hasMedia(file) ? './' + file : whenMissing()

type Profile = { skin: string; bounds: number[]; idle: string }
export const assets: Record<string, Profile> = {}
for (const key of [...roster.flatMap(({ id }) => [String(id), id + '-alt']), ...Object.keys(foes)]) {
  assets[key] = {
    skin: key.endsWith('-alt') ? '金边铭牌' : '初始铭牌',
    bounds: [-80, 0, 160, 216],
    idle: 'idle',
  }
}

const tones = ['#2a565a', '#574768', '#325175', '#7b463d', '#41614d', '#795b39']
const cache = new Map<string, string>()
const escaped = (v: string) => v.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

// The open build uses readable type labels. It never looks up missing art over the network.
export function badge(
  label: string,
  key = 0,
  shape: 'square' | 'piece' | 'portrait' | 'skill' | 'mark' = 'square',
  stars = 1,
) {
  const cacheKey = [label, key, shape, stars].join('|')
  const cached = cache.get(cacheKey)
  if (cached) return cached
  const color = tones[Math.abs(key) % tones.length]
  const name = label === '敌' ? (foes[key] || label).slice(0, 2) : label
  const compact = shape === 'mark' || shape === 'square'
  const h = compact ? 160 : shape === 'piece' ? 218 : 248
  const ink = stars >= 3 ? '#ffde91' : '#f4edd8'
  const size = Math.min(104, Math.floor(139 / Math.max(1, Array.from(name).length)))
  const face =
    shape === 'mark'
      ? ''
      : '<rect width="160" height="' +
        h +
        '" rx="8" fill="url(#tone)"/>' +
        '<rect x="5" y="5" width="150" height="' +
        (h - 10) +
        '" rx="5" fill="none" stroke="' +
        ink +
        '" stroke-opacity=".62" stroke-width="' +
        (stars >= 3 ? 4 : 1) +
        '"/>'
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 ' +
    h +
    '" width="160" height="' +
    h +
    '">' +
    '<linearGradient id="tone" x2="0.25" y2="1"><stop stop-color="' +
    color +
    '"/><stop offset="1" stop-color="#0e181e"/></linearGradient>' +
    face +
    '<text font-family="serif" fill="' +
    ink +
    '" font-weight="bold" text-anchor="middle" x="80" y="' +
    (h * (shape === 'skill' ? 0.37 : 0.5) + size * 0.33) +
    '" font-size="' +
    size +
    '">' +
    escaped(name) +
    '</text></svg>'
  const result =
    'data:image/svg+xml;charset=utf-8,' +
    encodeURIComponent(svg).replaceAll("'", '%27').replaceAll('(', '%28').replaceAll(')', '%29')
  cache.set(cacheKey, result)
  return result
}
