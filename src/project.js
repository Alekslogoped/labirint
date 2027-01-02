import { inspect, generate, dimensions } from './maze.js'
import { sounds, prompts } from './words.js'
import { art } from './catalog.js'
import { strToU8, strFromU8, zlibSync, unzlibSync } from 'fflate'
export const card = (
  text = '',
  pic = null,
  extra = 'Лишнее',
  answers = [],
) => ({ text, pic, extra, answers, other: null })
export const defaults = () =>
  generate(
    {
      version: 1,
      land: true,
      title: 'Помоги ёжику найти грибок',
      instruction: 'Проведи дорожку от ёжика до грибка',
      shape: 0,
      w: 6,
      h: 6,
      level: 1,
      branch: 1,
      center: true,
      fixedStart: null,
      fixedEnd: null,
      hero: 0,
      goal: 12,
      manual: false,
      heroLine: null,
      goalLine: null,
      bg: 0,
      background: null,
      cover: true,
      paper: '#c4e7ff',
      intensity: 44,
      light: 0,
      tint: false,
      bw: false,
      gray: 0,
      wall: '#000000',
      pen: '#1476d4',
      round: true,
      thick: 8,
      task: 0,
      speech: null,
      cards: [],
      mode: 0,
      hints: true,
      still: false,
      cardPopup: false,
    },
    51,
  )
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b
const string = (s, l) => typeof s === 'string' && s.length <= l
const raster = (v) =>
  v &&
  string(v.name, 100) &&
  string(v.data, 22000000) &&
  /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(v.data)
export const personal = (p) =>
  [
    p.hero,
    p.goal,
    p.heroLine,
    p.goalLine,
    p.background,
    ...p.cards.flatMap((c) => [c.pic, c.other]),
  ].some((v) => v && typeof v === 'object')
export async function validate(p, link = false) {
  const fail = () => {
    throw Error('Файл повреждён или имеет неподдерживаемый формат')
  }
  if (!p || typeof p !== 'object' || p.version !== 1 || p.algorithm !== 1)
    fail()
  const base = defaults()
  // Проекты первой версии не содержали настройку листа.
  if (!Object.hasOwn(p, 'land')) p = { ...p, land: true }
  if (!Object.hasOwn(p, 'cardPopup')) p = { ...p, cardPopup: false }
  if (!Object.hasOwn(p, 'speech')) p = { ...p, speech: null }
  if (p.speech !== null) {
    const s = p.speech
    if (
      !s ||
      (s.other != null && !sounds.includes(s.other)) ||
      (s.plain !== undefined && typeof s.plain !== 'boolean') ||
      ![1, 2].includes(p.task) ||
      !sounds.includes(s.sound) ||
      !int(s.position, 0, 3) ||
      !int(s.prompt, 0, prompts.length - 1) ||
      !int(s.timer, 0, 3) ||
      typeof s.free !== 'boolean' ||
      typeof s.label !== 'boolean' ||
      !Array.isArray(s.exclude) ||
      s.exclude.length > sounds.length ||
      !s.exclude.every((t) => sounds.includes(t))
    )
      fail()
  }
  for (const k of Object.keys(p)) if (!Object.hasOwn(base, k)) fail()
  for (const [key, v] of Object.entries(base))
    if (
      !Object.hasOwn(p, key) ||
      (typeof v === 'boolean' && typeof p[key] !== 'boolean')
    )
      fail()
  for (const [k, a, b] of [
    ['shape', 0, 6],
    ['level', 0, 5],
    ['branch', 0, 2],
    ['w', 4, 30],
    ['h', 4, 30],
    ['mode', 0, 1],
    ['task', 0, 6],
    ['bg', -3, 9],
    ['gray', 0, 1],
    ['thick', 3, 22],
    ['intensity', 0, 100],
    ['light', 0, 100],
    ['seed', 0, 4294967295],
    ['start', 0, 500],
    ['end', -1, 500],
  ])
    if (!int(p[k], a, b)) fail()
  if (
    dimensions(p.shape, p.w, p.h).join() != [p.w, p.h].join() ||
    !string(p.title, 120) ||
    !string(p.instruction, 250) ||
    !Array.isArray(p.edges) ||
    p.edges.length > 4500 ||
    !p.edges.every((x) => int(x, 0, 2200)) ||
    !Array.isArray(p.cards) ||
    p.cards.length > 40
  )
    fail()
  for (const k of ['wall', 'pen', 'paper'])
    if (!string(p[k], 7) || !/^#[0-9a-f]{6}$/i.test(p[k])) fail()
  const imgs = []
  for (const c of p.cards) {
    if (
      !c ||
      !string(c.text, 100) ||
      !string(c.extra, 100) ||
      !Array.isArray(c.answers) ||
      c.answers.length > 5 ||
      !c.answers.every((x) => string(x, 80)) ||
      Object.keys(c).some((k) => !Object.hasOwn(card(), k))
    )
      fail()
    imgs.push(c.pic, c.other)
  }
  for (const id of [p.hero, p.goal, ...imgs.filter((v) => v !== null)])
    if (!int(id, -1, art.length - 1) && !raster(id)) fail()
  if (p.bg === -3 && !p.background) fail()
  for (const id of [p.heroLine, p.goalLine, p.background])
    if (id !== null && !raster(id)) fail()
  const model = inspect(p)
  if (
    (p.fixedStart !== null && p.fixedStart !== p.start) ||
    (p.fixedEnd !== null && p.fixedEnd !== p.end) ||
    !model.path.length
  )
    fail()
  if (link && personal(p)) fail()
  for (const id of [
    p.hero,
    p.goal,
    p.heroLine,
    p.goalLine,
    p.background,
    ...imgs,
  ]) {
    if (!id || typeof id !== 'object') continue
    const im = new Image()
    im.src = id.data
    await im.decode()
    if (im.width > 3508 || im.height > 3508) fail()
  }
  return p
}
export function encode(p) {
  const raw = zlibSync(strToU8(JSON.stringify(p)), { level: 9 })
  return btoa(String.fromCharCode(...raw))
    .replaceAll('/', '_')
    .replaceAll('+', '-')
    .replaceAll('=', '')
}
export async function decode(s) {
  if (s.length > 8000) throw Error('Слишком длинная ссылка')
  const bytes = Uint8Array.from(
    atob(s.replaceAll('_', '/').replaceAll('-', '+')),
    (a) => a.charCodeAt(0),
  )
  return validate(
    JSON.parse(strFromU8(unzlibSync(bytes, { out: new Uint8Array(90000) }))),
    true,
  )
}
let database
export async function db(method, ...args) {
  if (!database)
    database = await new Promise((ok, no) => {
      const req = indexedDB.open('labirint-logoland-v1', 1)
      req.onupgradeneeded = () =>
        req.result.createObjectStore('items', { keyPath: 'id' })
      req.onsuccess = () => ok(req.result)
      req.onerror = no
    })
  return new Promise((ok, no) => {
    const tx = database.transaction('items', 'readwrite'),
      request = tx.objectStore('items')[method](...args)
    tx.oncomplete = () => ok(request.result)
    tx.onabort = tx.onerror = no
  })
}
