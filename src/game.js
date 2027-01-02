import { prompts } from './words.js'
import { inspect, generate, fitCards, solve, directions } from './maze.js'
import { render } from './render.js'
import {
  $,
  btn,
  close,
  modal,
  thumb,
  esc,
  reduced,
  stops,
  shortage,
  toast,
  icon,
} from './shared.js'
export const zoomButtons = () =>
  '<div class="zoom">' +
  btn('out', 'Уменьшить', 'Minus', 'only') +
  btn('fit', 'Вписать') +
  btn('in', 'Увеличить', 'Plus', 'only') +
  '</div>'
export function viewport(area, sheet) {
  let z = 1,
    x = 0,
    y = 0,
    pinch = null
  function update() {
    const box = area.getBoundingClientRect(),
      k = Math.min(box.width / sheet.W, box.height / sheet.H)
    const w = sheet.W * k * z,
      h = sheet.H * k * z
    const limit = (v, l) => Math.max(-l, Math.min(v, l))
    x = limit(x, Math.max(0, (w - box.width) / 2))
    y = limit(y, Math.max(0, (h - box.height) / 2))
    Object.assign(area.firstElementChild.style, {
      width: w + 'px',
      height: h + 'px',
      transform: 'translate(' + x + 'px,' + y + 'px)',
    })
  }
  const center = (t) => [
    (t[0].clientX + t[1].clientX) / 2,
    (t[0].clientY + t[1].clientY) / 2,
    Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY),
  ]
  area.ontouchstart = (e) => {
    if (e.touches.length === 2) pinch = center(e.touches)
  }
  area.ontouchmove = (e) => {
    if (e.touches.length !== 2 || !pinch) return
    e.preventDefault()
    const c = center(e.touches)
    z = Math.max(1, Math.min(6, (z * c[2]) / pinch[2]))
    x += c[0] - pinch[0]
    y += c[1] - pinch[1]
    pinch = c
    update()
  }
  area.ontouchend = () => (pinch = null)
  area.onwheel = (e) => {
    if (z <= 1) return
    e.preventDefault()
    x -= e.deltaX
    y -= e.deltaY
    update()
  }
  let pan
  area.onmousedown = (e) => {
    if (z > 1 && (e.button === 1 || area.closest('.editor'))) {
      pan = [e.clientX, e.clientY]
      e.preventDefault()
    }
  }
  area.onmousemove = (e) => {
    if (pan && e.buttons) {
      x += e.clientX - pan[0]
      y += e.clientY - pan[1]
      pan = [e.clientX, e.clientY]
      update()
    } else pan = null
  }
  area.onmouseup = () => (pan = null)
  update()
  return (action) => {
    if (action === 'fit') {
      z = 1
      x = y = 0
    }
    if (action === 'in') z = Math.min(6, z * 1.3)
    if (action === 'out') z = Math.max(1, z / 1.3)
    update()
  }
}
function collectOnPass(p, card) {
  const quiz = (p.task === 4 || p.task === 6) && card.answers.some(Boolean)
  return !p.cardPopup && card.pic != null && card.pic !== -1 && !quiz
}
export function play(p, exit) {
  let m,
    game,
    tasks,
    sheet,
    zoom,
    drag,
    prev,
    pointers = new Set(),
    locked = false
  const root = $('main')
  $('#toast').hidden = true
  root.className = 'game'
  root.innerHTML = `<nav>${exit ? btn('exit', 'В редактор', 'ArrowLeft') : ''}${btn('reset', 'Сначала', 'RotateCcw')}${btn('back', 'Шаг назад', 'Undo2')}${p.hints ? btn('hint', 'Подсказка', 'Lightbulb', 'hint') : ''}${btn('full', 'Во весь экран', 'Maximize', 'only')}</nav><div class="area"><div class="paper"></div></div><footer>${zoomButtons()}<div class="status" role="status"></div><div class="arrows">${[2, 3, 1, 0].map((i) => btn('move:' + i, ['Вправо', 'Вниз', 'Влево', 'Вверх'][i], ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'][i], 'only')).join('')}</div></footer>`
  const area = $('.area'),
    say = (s) => ($('.status').textContent = s)
  function draw() {
    const before = $('#token')?.style.transform
    sheet = render(p, {
      model: m,
      game,
      ...(area.clientWidth < 640 && area.clientHeight > area.clientWidth
        ? { W: 760, H: 840 }
        : {}),
    })
    $('.paper').innerHTML = sheet.html
    const el = $('#token')
    if (before && before !== el.style.transform && p.mode && !reduced(p))
      el.animate([{ transform: before }, { transform: el.style.transform }], {
        duration: 145,
      })
    $('[data-do=back]').disabled = game.track.length === 1
  }
  function fit() {
    draw()
    zoom = viewport(area, sheet)
  }
  function start() {
    m = inspect(p)
    tasks = stops(p, m)
    game = { track: [m.a.id], done: new Set() }
    drag = false
    locked = false
    fit()
    say(
      (sheet.scale * $('.sheet').clientWidth) / sheet.W < 30
        ? 'Увеличь поле или нажимай стрелки'
        : p.mode
          ? 'Веди героя к цели'
          : 'Начни от входа в лабиринт',
    )
  }
  function finish() {
    drag = false
    locked = true
    say('Ты у цели!')
    if (!reduced(p))
      $('#token').animate(
        [{ translate: '0 0' }, { translate: '0 -20px' }, { translate: '0 0' }],
        { duration: 400, iterations: 2 },
      )
    setTimeout(
      () => {
        if (!root.classList.contains('game') || !locked) return
        modal(
          'Получилось!',
          `<div class="stars">${icon('Star', 44).repeat(3)}</div><h2>Ты у цели!</h2><div class="row">${btn('reset', 'Ещё раз', 'RotateCcw', 'primary')}${btn('new', 'Другой лабиринт', 'Shuffle')}${exit ? btn('exit', 'В редактор', 'ArrowLeft') : ''}</div>`,
          'winner',
          true,
        )
      },
      reduced(p) ? 0 : 600,
    )
  }
  let current, autoTimer
  function showCard({ j, card }) {
    current = j
    drag = false
    const answers = ([4, 6].includes(p.task) ? card.answers : [])
      .filter(Boolean)
      .map((s, i) => [s, i])
      .sort(() => Math.random() - 0.5)
    const options = p.speech
    const label =
      !options || options.label || card.pic == null
        ? '<h2>' + esc(card.text) + '</h2>'
        : ''
    const prompt = options
      ? '<p>' +
        esc(
          options.prompt === 6
            ? 'Где слышишь звук [' + options.sound + ']?'
            : prompts[options.prompt],
        ) +
        '</p>'
      : ''
    modal(
      'Задание ' + (j + 1) + ' из ' + p.cards.length,
      `<div class="center">${card.pic != null && p.cardPopup ? thumb(card.pic, 144) : ''}${label}${prompt}<div class="row">${answers.length ? answers.map(([v, i]) => btn(i ? 'retry' : 'done', v)).join('') : btn('done', 'Дальше', 'ArrowRight', 'primary')}</div></div>`,
      'taskbox',
      true,
    )
    if (options?.timer)
      autoTimer = setTimeout(
        () => $('dialog [data-do=done]')?.click(),
        [0, 2000, 3000, 5000][options.timer],
      )
  }
  function step(id) {
    const last = game.track.at(-1)
    if (locked || $('dialog').open || last === id) return false
    if (!m.adj[last].includes(id)) {
      say('Здесь стенка. Попробуй другой поворот')
      drag = false
      return false
    }
    const t = tasks.at.get(id)
    if (t?.wrong && !p.speech?.free && (!p.cardPopup || !game.done.has(t.j))) {
      drag = false
      say('Попробуй другую ветку')
      return false
    }
    game.hint = null
    if (game.track.at(-2) === id) game.track.pop()
    else game.track.push(id)
    const pickup = t && !t.wrong && !game.done.has(t.j)
    // Update the board once, without releasing the pointer or interrupting a drag.
    const collect = pickup && collectOnPass(p, t.card)
    if (collect) game.done.add(t.j)
    draw()
    say(collect && p.task === 3 ? t.card.text : '')
    if (pickup && !collect) {
      showCard(t)
      return false
    }
    if (id === m.b.id) {
      finish()
      return false
    }
    return true
  }
  function move(i) {
    const n = m.nodes[game.track.at(-1)],
      [dx, dy] = directions[i]
    if (!m.point) {
      step(m.hit(n.x + dx, n.y + dy))
      return
    }
    // Assign distinct arrows to each open exit, including split sectors.
    const free = new Set([0, 1, 2, 3]),
      assignment = []
    const options = m.adj[n.id]
      .flatMap((id) =>
        directions.map(([u, v], key) => {
          const a = m.nodes[id],
            x = a.x - n.x,
            y = a.y - n.y
          return { id, key, score: (x * u + y * v) / Math.hypot(x, y) }
        }),
      )
      .sort((a, b) => b.score - a.score)
    for (const option of options) {
      if (free.has(option.key) && !assignment.includes(option.id)) {
        assignment[option.key] = option.id
        free.delete(option.key)
      }
    }
    step(assignment[i])
  }
  function point(e) {
    const b = $('.sheet').getBoundingClientRect(),
      k = sheet.W / b.width
    const x = (e.clientX - b.left) * k,
      y = (e.clientY - b.top) * k
    return [
      (x - sheet.left) / sheet.scale,
      (y - sheet.topY) / sheet.scale,
      x,
      y,
    ]
  }
  area.onpointerdown = (e) => {
    pointers.add(e.pointerId)
    area.setPointerCapture(e.pointerId)
    drag = false
    if (pointers.size !== 1 || locked) return
    const [x, y, sx, sy] = point(e),
      id = m.hit(x, y),
      last = game.track.at(-1)
    const { cx, cy, size } = sheet.positions[0]
    if (
      id === last ||
      (game.track.length === 1 && Math.hypot(sx - cx, sy - cy) < size * 0.7)
    ) {
      drag = true
      prev = id === last ? [x, y] : [m.nodes[last].x, m.nodes[last].y]
    } else if (p.mode && m.adj[last].includes(id)) {
      drag = step(id)
      prev = [x, y]
    } else say('Продолжай от конца дорожки')
  }
  area.onpointermove = (e) => {
    if (!drag || pointers.size !== 1) return
    const [x, y] = point(e),
      [a, b] = prev,
      n = Math.ceil(Math.hypot(x - a, y - b) * 22)
    for (let i = 1; i <= n; i++) {
      const u = a + ((x - a) * i) / n,
        v = b + ((y - b) * i) / n,
        id = m.hit(u, v)
      if (id === game.track.at(-1)) {
        if (drag === 'outside') drag = true
        continue
      }
      if (id == null && game.track.length === 1) {
        drag = 'outside'
        continue
      }
      if (drag === 'outside' && id !== m.a.id) {
        drag = false
        return
      }
      if (!step(id)) break
    }
    if (m.hit(x, y) === m.a.id && drag === 'outside') drag = true
    prev = [x, y]
  }
  area.onpointerup =
    area.onpointercancel =
    area.onlostpointercapture =
      (e) => {
        pointers.delete(e.pointerId)
        drag = false
      }
  const keys = (e) => {
    if ($('dialog').open) return
    const i = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].indexOf(e.key)
    if (i >= 0) {
      e.preventDefault()
      move(i)
    }
  }
  const resize = () => {
    if (root.classList.contains('game')) fit()
  }
  const fs = () => {
    const b = $('[data-do=full]')
    if (!b) return
    const full = document.fullscreenElement || root.classList.contains('focus')
    b.innerHTML = icon(full ? 'Minimize' : 'Maximize')
    b.title = full ? 'Выйти из полного экрана' : 'Во весь экран'
    b.setAttribute('aria-label', b.title)
  }
  async function click(e) {
    const act = e.target.closest('[data-do]')?.dataset.do
    if (!act) return
    if (act === 'exit' && exit) {
      close()
      locked = false
      window.removeEventListener('keydown', keys)
      window.removeEventListener('resize', resize)
      document.removeEventListener('click', click)
      document.removeEventListener('fullscreenchange', fs)
      if (document.fullscreenElement) document.exitFullscreen()
      exit()
      return
    }
    if (act === 'new') {
      const next = fitCards(generate(p))
      if (shortage(next, inspect(next))) {
        toast('Не хватает места для заданий. Попробуйте ещё раз.')
        return
      }
      p = next
    }
    if (act === 'reset' || act === 'new') {
      close()
      start()
    }
    if (act === 'retry') toast('Попробуй ещё раз')
    if (act === 'done') {
      clearTimeout(autoTimer)
      close()
      game.done.add(current)
      draw()
      say('Продолжай от конца дорожки')
    }
    if (act === 'back' && game.track.length > 1) step(game.track.at(-2))
    if (act === 'hint' && !locked) {
      game.hint = solve(m.adj, game.track.at(-1), m.b.id)[1]
      draw()
      say('Следуй за жёлтой точкой')
    }
    if (act.startsWith('move:')) move(+act.slice(-1))
    if (['fit', 'in', 'out'].includes(act)) zoom(act)
    if (act === 'full') {
      try {
        if (document.fullscreenElement) await document.exitFullscreen()
        else await document.documentElement.requestFullscreen()
      } catch {
        root.classList.toggle('focus')
        fs()
        fit()
      }
    }
  }
  window.addEventListener('keydown', keys)
  window.addEventListener('resize', resize)
  document.addEventListener('click', click)
  document.addEventListener('fullscreenchange', fs)
  start()
}
