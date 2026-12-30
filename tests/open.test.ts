import test from 'node:test'
import assert from 'node:assert/strict'
import { art, face, preview, portrait, rig, roster } from '../src/engine/model'
import { foes } from '../src/data/foes'
import { badge, hasSound, media } from '../src/data/labels'
import { artSlots, cardArt, skillArt, skillFile } from '../src/data/skillArt'
import { traitIcons, traitIcon } from '../src/data/traitArt'
import { traits } from '../src/data/rules'
import { saveKey } from '../src/engine/archive'
import { manualKey } from '../src/engine/saves'
import { standardClears } from '../src/engine/difficulty'
import voices from '../src/data/voices.json'

function label(uri: string) {
  assert.match(uri, /^data:image\/svg\+xml;charset=utf-8,/)
  const source = decodeURIComponent(uri.slice(uri.indexOf(',') + 1))
  assert.match(source, /<text .+>.+<\/text>/)
  assert.doesNotMatch(source, /(?:href|onload)=|<script|<image/i)
  return source
}
test('All ally and opponent IDs have local labels for an asset-free start', () => {
  assert.equal(roster.length, 60)
  assert.equal(new Set(roster.map((h) => h.name)).size, 60)
  assert.equal(Object.keys(art).length, roster.length * 2 + Object.keys(foes).length)
  for (const hero of roster) {
    assert.ok(label(face(hero.id)).includes(hero.name))
    for (const n of [1, 3]) {
      assert.ok(art[rig(hero.id, n)])
      assert.ok(label(portrait(hero.id, n)).includes(hero.name))
      assert.ok(label(preview(hero.id, n)).includes(hero.name))
    }
    assert.notEqual(portrait(hero.id), portrait(hero.id, 3))
  }
  for (const id of Object.keys(foes)) label(preview(Number(id)))
})
test('The 180 skill slots resolve independently without downloading any card art', () => {
  const slots = new Set<string>()
  for (const h of roster)
    for (const n of artSlots) {
      slots.add(skillFile(h.id, n))
      const source = label(skillArt(h.id, n))
      assert.ok(source.includes(n === 2 ? h.name : h.skills[n].name))
      if (n !== 2) assert.equal(cardArt(h.id, n), skillArt(h.id, n))
    }
  assert.equal(slots.size, 180)
  const extras = Array.from({ length: 8 }, (_, i) => label(cardArt(roster[0].id, -1 - i)))
  assert.equal(new Set(extras).size, 8)
  assert.notEqual(cardArt(roster[0].id, -2), face(roster[0].id))
})
test('Trait labels cover all eighteen synergies and the index', () => {
  assert.deepEqual(Object.keys(traitIcons).sort(), [...Object.keys(traits), '羁绊'].sort())
  assert.equal(new Set(Object.keys(traitIcons).map((name) => label(traitIcon(name)))).size, 19)
})
test('Text labels escape markup and have a deterministic offline fallback', () => {
  assert.ok(label(badge('<b>&')).includes('&lt;b&gt;&amp;'))
  assert.equal(
    media('absent.png', () => badge('空')),
    badge('空'),
  )
})
test('Open build defaults to a silent session without any recordings', () => {
  assert.equal(hasSound, false)
  assert.deepEqual(voices, {})
})
test('The open build leaves other editions’ saves and progress untouched', () => {
  for (const key of [saveKey, manualKey(1), standardClears]) assert.ok(key.startsWith('storm-gambit-open.'))
})
