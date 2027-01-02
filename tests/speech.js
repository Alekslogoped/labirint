import assert from 'node:assert/strict'
import { words, sounds, pool } from '../src/words.js'
import { art } from '../src/catalog.js'
import {
  fitCards,
  slotsFor,
  inspect,
  dimensions,
  generate,
} from '../src/maze.js'
import { defaults, validate, card, decode, encode } from '../src/project.js'
assert.equal(new Set(words.map((w) => w.symbol)).size, words.length)
assert.equal(new Set(words.map((w) => w.word)).size, words.length)
for (const w of words) {
  assert.equal(w.positions.length, 3)
  assert(w.sounds.length && w.sounds.every((s) => sounds.includes(s)), w.word)
  assert.equal(art[w.id].name, w.word)
}
const base = defaults()
delete base.speech
assert.equal((await validate(base)).speech, null)
const speech = {
  position: 0,
  label: false,
  prompt: 0,
  timer: 2,
  free: false,
  sound: 'Ш',
  exclude: ['Л'],
}
const targets = words.filter(
  (w) => w.sounds.includes('Ш') && !w.sounds.includes('С'),
)
const distract = words.filter(
  (w) => w.sounds.includes('С') && !w.sounds.includes('Ш'),
)
const cards = targets.slice(0, 20).map((w, i) => ({
  ...card(w.word, w.id, distract[i].word),
  other: distract[i].id,
}))
const project = { ...base, speech, task: 2, cards }
await assert.rejects(() =>
  validate({ ...project, speech: { ...speech, sound: '?!' } }),
)
assert.deepEqual(await decode(encode(project)), project)
let failures = 0
for (let shape = 0; shape < 7; shape++)
  for (const task of [1, 2])
    for (const n of [3, 6, 12, 20])
      for (let seed = 0; seed < 3; seed++) {
        const [w, h] = dimensions(shape, 4)
        const p = generate(
          {
            ...project,
            shape,
            task,
            w,
            h,
            level: 0,
            branch: seed,
            cards: cards.slice(0, n),
          },
          seed,
        )
        const next = fitCards(p)
        const m = inspect(next)
        if (slotsFor(next, m).length < n) {
          console.log('fail', shape, task, n, seed)
          failures++
        }
        assert.equal(next.shape, shape)
        assert.deepEqual((await validate(next)).cards, p.cards)
      }
assert.equal(failures, 0)
console.log(
  'Картинки:',
  words.length,
  'Проверены ссылки, импорт, 168 наборов на семи формах',
)
assert(pool('Ш', 3).some((w) => w.word === 'мышь'))
assert(!pool('Ж', 3).length)
assert(pool('Ль', 1).some((w) => w.word === 'лиса'))
assert(!pool('Л', 1).some((w) => w.word === 'лиса'))
assert(!pool('Ш', 2, ['Р']).some((w) => w.word === 'груша'))
assert(!pool('С', 1, [], true).some((w) => w.word === 'стул'))
assert(pool('С', 1, [], true).some((w) => w.word === 'собака'))
const fixed = { ...project, fixedStart: base.start, fixedEnd: base.end }
const adjusted = fitCards(fixed)
assert.deepEqual(
  [adjusted.start, adjusted.end, adjusted.w, adjusted.h],
  [base.start, base.end, base.w, base.h],
)

// Links and projects created before instant collection should start without interruptions.
const old = { ...project }
delete old.cardPopup
assert.equal((await decode(encode(old))).cardPopup, false)
assert.equal(
  (await decode(encode({ ...project, cardPopup: true }))).cardPopup,
  true,
)
await assert.rejects(() => validate({ ...project, cardPopup: 1 }))
