import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { art } from '../src/catalog.js'
import { defaults, validate, encode, decode } from '../src/project.js'
const drawings = art.slice(0, 24)
assert.equal(drawings.length, 24)
for (const entry of drawings) {
  for (const asset of [entry.file, entry.outline]) {
    const data = readFileSync('assets/' + asset)
    assert.equal(data.toString('ascii', 1, 4), 'PNG', asset)
    assert.equal(data[25], 6, 'Нужен PNG с альфа-каналом: ' + asset)
    assert.equal(data.readUInt32BE(16), data.readUInt32BE(20))
  }
}
const existing = defaults()
delete existing.land
const legacy = await validate(existing)
assert.equal(legacy.land, true)
for (const land of [false, true]) {
  const saved = await decode(encode({ ...legacy, land }))
  assert.equal(saved.land, land)
  assert.deepEqual(saved.edges, existing.edges)
}
await assert.rejects(() => validate({ ...legacy, land: 'true' }))
console.log(
  'Проверены 48 PNG с альфа-каналом, ориентация А4 и импорт старого проекта',
)
