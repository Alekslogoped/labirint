import { build } from 'esbuild'

import './art.js'
const opts = {
  bundle: true,
  minify: true,
  target: 'es2021',
  legalComments: 'eof',
}
await build({ ...opts, entryPoints: ['src/app.js'], outfile: 'app.js' })
await build({ ...opts, entryPoints: ['src/child.js'], outfile: 'child.js' })
await build({
  ...opts,
  entryPoints: ['src/pdf.js'],
  outfile: 'pdf.js',
  globalName: 'PDFModule',
})
