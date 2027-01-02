import { build } from 'esbuild'
import fs from 'node:fs'
import { deflateSync } from 'node:zlib'
import { words } from './src/words.js'
import { art } from './src/catalog.js'

// Color pictures stay outside the editor bundle. Exports use only the chosen files.
const notices =
  '/*!\n' + fs.readFileSync('assets/FLUENT-EMOJI.txt', 'utf8') + '\n*/'
const packs = Array.from({ length: 4 }, () => ({}))
const pictures = {}
function emoji(symbol) {
  const code = Array.from(symbol, (c) =>
    c.codePointAt(0).toString(16).padStart(4, '0'),
  ).join('-')
  const dir = 'node_modules/@lobehub/fluent-emoji-3d/assets/'
  const file = [code, code.replaceAll('-fe0f', ''), code + '-fe0f']
    .map((c) => dir + c + '.webp')
    .find((f) => fs.existsSync(f))
  if (!file) throw Error('Нет смайлика ' + symbol)
  return 'data:image/webp;base64,' + fs.readFileSync(file, 'base64')
}
for (const { id, symbol } of words) {
  const code = Array.from(symbol, (c) =>
    c.codePointAt(0).toString(16).toUpperCase(),
  ).join('-')
  const root = 'node_modules/openmoji/black/svg/'
  const file = root + code + '.svg'
  pictures[art[id].outline] = fs.readFileSync(
    fs.existsSync(file) ? file : root + code.replaceAll('-FE0F', '') + '.svg',
    'utf8',
  )
  packs[id % packs.length][art[id].file] = emoji(symbol)
}
// The original five-card sample keeps its existing IDs, links and line art.
for (const [i, symbol] of ['🧢', '🧥', '🚗', '🐴', '✏️'].entries())
  packs[i % packs.length][art[24 + i].file] = emoji(symbol)
packs.forEach((items, i) =>
  fs.writeFileSync(
    'assets/emoji-' + i + '.js',
    notices +
      '\nObject.assign(window.MAZE_FILES ??= {},' +
      JSON.stringify(items) +
      ');\n',
  ),
)
const packed = deflateSync(JSON.stringify(pictures), { level: 9 }).toString(
  'base64',
)

import './art.js'
const opts = {
  bundle: true,
  minify: true,
  target: 'es2021',
  legalComments: 'eof',
}
await build({
  ...opts,
  define: { SPEECH_ASSETS: JSON.stringify(packed) },
  entryPoints: ['src/app.js'],
  outfile: 'app.js',
})
await build({
  ...opts,
  banner: { js: notices },
  entryPoints: ['src/child.js'],
  outfile: 'child.js',
})
await build({
  ...opts,
  entryPoints: ['src/pdf.js'],
  outfile: 'pdf.js',
  globalName: 'PDFModule',
})
