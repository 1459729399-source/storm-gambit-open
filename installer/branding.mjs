import fs from 'node:fs'
import path from 'node:path'
import { Resvg } from '@resvg/resvg-js'

// The same icon and unmodified Eagle card used by the client. Windows needs
// bottom-up BGR scan lines in wizard bitmaps and BGRA in small ICO frames.
function bitmap(image, icon = false) {
  const { width, height, pixels } = image
  const step = icon ? 4 : 3
  const stride = Math.ceil((width * step) / 4) * 4
  const start = icon ? 0 : 14
  const mask = icon ? Math.ceil(width / 32) * 4 * height : 0
  const bytes = Buffer.alloc(start + 40 + height * stride + mask)
  if (!icon) {
    bytes.write('BM')
    bytes.writeUInt32LE(bytes.length, 2)
    bytes.writeUInt32LE(54, 10)
  }
  bytes.writeUInt32LE(40, start)
  bytes.writeUInt32LE(width, start + 4)
  bytes.writeUInt32LE(height * (icon ? 2 : 1), start + 8)
  bytes.writeUInt16LE(1, start + 12)
  bytes.writeUInt16LE(step * 8, start + 14)
  bytes.writeUInt32LE(stride * height, start + 20)
  for (let row = 0; row < height; row++) {
    for (let x = 0; x < width; x++) {
      const i = (row * width + x) * 4
      const dst = start + 40 + (height - 1 - row) * stride + x * step
      for (let j = 0; j < 3; j++) bytes[dst + j] = pixels[i + 2 - j]
      if (icon) bytes[dst + 3] = pixels[i + 3]
    }
  }
  return bytes
}

export function branding(dir) {
  const seal = fs.readFileSync('public/seal.svg')
  const sizes = [16, 24, 32, 48, 64, 128]
  const table = Buffer.alloc(6 + 16 * sizes.length)
  table.writeUInt16LE(1, 2)
  table.writeUInt16LE(sizes.length, 4)
  let offset = table.length
  const images = sizes.map((size, i) => {
    const frame = bitmap(new Resvg(seal, { fitTo: { mode: 'width', value: size } }).render(), true)
    const pos = 6 + i * 16
    table[pos] = table[pos + 1] = size
    table.writeUInt16LE(1, pos + 4)
    table.writeUInt16LE(32, pos + 6)
    table.writeUInt32LE(frame.length, pos + 8)
    table.writeUInt32LE(offset, pos + 12)
    offset += frame.length
    return frame
  })
  fs.writeFileSync(path.join(dir, 'setup.ico'), Buffer.concat([table, ...images]))
  const art = new Resvg(seal, { fitTo: { mode: 'width', value: 128 } }).render().asPng().toString('base64')
  const panel = new Resvg(
    '<svg xmlns="http://www.w3.org/2000/svg" width="164" height="312"><image href="data:image/png;base64,' +
      art +
      '" x="18" y="92" width="128" height="128"/></svg>',
    { background: '#122122' },
  )
    .render()
    .asPng()
    .toString('base64')
  const icon = new Resvg(seal, { fitTo: { mode: 'width', value: 44 } }).render().asPng().toString('base64')
  for (const [name, image, height, position] of [
    ['welcome', panel, 312, 'width="164" height="312"'],
    ['header', icon, 58, 'x="436" y="7" width="44" height="44"'],
  ]) {
    const frame = new Resvg(
      '<svg xmlns="http://www.w3.org/2000/svg" width="493" height="' +
        height +
        '"><image href="data:image/png;base64,' +
        image +
        '" ' +
        position +
        '/></svg>',
      { background: '#ffffff' },
    ).render()
    fs.writeFileSync(path.join(dir, name + '.bmp'), bitmap(frame))
  }
  // The stock dialog set embeds example license text even when its page is skipped.
  fs.writeFileSync(
    path.join(dir, 'notice.rtf'),
    '{\\rtf1\\ansi Storm Gambit Open. See COPYING, NOTICE.md, THIRD-PARTY.txt and the included licenses.}',
  )
}
