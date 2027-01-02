import { build } from 'esbuild'
import fs from 'node:fs'
import { deflateSync } from 'node:zlib'
import { words } from './src/words.js'
import { art } from './src/catalog.js'

// Only the editor ships the dictionary. HTML exports embed the drawings in use.
const pictures = {}
for (const { id, symbol } of words) {
  const code = Array.from(symbol, (c) =>
    c.codePointAt(0).toString(16).toUpperCase(),
  ).join('-')
  for (const [variant, key] of [
    ['color', 'file'],
    ['black', 'outline'],
  ]) {
    const root = 'node_modules/openmoji/' + variant + '/svg/'
    const path = root + code + '.svg'
    const svg = fs.readFileSync(
      fs.existsSync(path) ? path : root + code.replaceAll('-FE0F', '') + '.svg',
      'utf8',
    )
    pictures[art[id][key]] = svg
  }
}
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
await build({ ...opts, entryPoints: ['src/child.js'], outfile: 'child.js' })
await build({
  ...opts,
  entryPoints: ['src/pdf.js'],
  outfile: 'pdf.js',
  globalName: 'PDFModule',
})
