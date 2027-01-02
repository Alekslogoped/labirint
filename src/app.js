import { unzlibSync, strFromU8 } from 'fflate'
import { speech } from './speech.js'
import { files } from './shared.js'
import {
  fitCards,
  shapes,
  levels,
  sizes,
  dimensions,
  inspect,
  generate,
  minSize,
} from './maze.js'
import { art, names, scenes, groups } from './catalog.js'
import {
  reduced,
  $,
  btn,
  esc,
  icon,
  modal,
  close,
  toast,
  markup,
  thumb,
  pic,
  imgName,
  modes,
  rules,
  shortage,
  config,
  isChoice,
  ref,
} from './shared.js'
import { validate, db, defaults, card, decode, personal } from './project.js'
import { mini, render } from './render.js'
import { play, viewport, zoomButtons } from './game.js'
import { upload } from './upload.js'
import { exportMenu, share, projectFile } from './export.js'
const dictionary = JSON.parse(
  strFromU8(
    unzlibSync(Uint8Array.from(atob(SPEECH_ASSETS), (c) => c.charCodeAt(0))),
  ),
)
for (const [file, svg] of Object.entries(dictionary))
  files[file] = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
document.body.innerHTML = markup
let p = {
    ...defaults(),
    land: !matchMedia('(max-width: 699px) and (orientation: portrait)').matches,
  },
  past = [],
  future = [],
  section = 0,
  solution = false,
  select = '',
  zoom,
  drawer,
  backup,
  autosave,
  active = true,
  tab = 0,
  target,
  library = [],
  pending,
  extra = false,
  editing = true
const sections = [
    'Лабиринт',
    'Герой и цель',
    'Фон',
    'Оформление',
    'Задания',
    'Как играть',
  ],
  icons = ['Grid2x2', 'PawPrint', 'Image', 'Palette', 'ListChecks', 'Gamepad2']
const list = (arr, fn) => arr.map(fn).join('')
const selected = (b) => (b ? ' selected' : '')
const toggle = (key, label, on = p[key]) =>
  `<label class="toggle"><input type="checkbox" data-key="${key}" ${on ? 'checked' : ''}><i></i>${label}</label>`
const field = (key, label, max = 120, val = p[key]) =>
  `<label>${label}<input type="text" maxlength="${max}" data-key="${key}" value="${esc(val)}"></label>`
const choice = (key, label, items, val = p[key]) =>
  `<label>${label}<select data-key="${key}">${list(items, (s, j) => '<option value="' + j + '"' + selected(j === val) + '>' + s + '</option>')}</select></label>`
const range = (key, label, min, max, unit = '%') =>
  `<label>${label}<output>${p[key]}${unit}</output><input data-key="${key}" type="range" min="${min}" max="${max}" value="${p[key]}"></label>`
const palette = (key, label, colors) =>
  `<label>${label}</label><div class="swatches">${list(colors, (c, i) => '<button style="background:' + c + '" data-do="color:' + key + ':' + c + '" aria-label="' + label + ' ' + (i + 1) + '" class="' + selected(c === p[key]) + '"></button>')}<input aria-label="Свой цвет" type="color" data-key="${key}" value="${p[key]}"></div>`
const uploadBtn = (key, s) =>
  btn('upload:' + key, s, 'Upload', 'drop', 'data-drop="' + key + '"')
function orientation() {
  return `<div class="orientation" role="group" aria-label="Ориентация листа А4">
    <b>А4</b>
    ${['Горизонтально', 'Вертикально'].map((label, i) => `<button type="button" data-do="orient:${1 - i}" title="${label}" aria-pressed="${Boolean(p.land ?? true) === !i}"><i aria-hidden="true"></i>${label}</button>`).join('')}
  </div>`
}
function head() {
  const hide =
    config.hideHeader ||
    new URLSearchParams(location.search).get('embed') === '1'
  $('main').className = hide ? 'editor embed' : 'editor'
  $('main').innerHTML =
    `${hide ? '' : '<header class="mast"><div class="brand">' + (config.logo ? '<img src="' + esc(config.logo) + '" alt="' + esc(config.brand) + '">' : esc(config.brand || 'ЛогоЛенд')) + '</div><h1>Мастерская лабиринтов</h1><nav>' + btn('works', 'Мои работы', 'FolderOpen') + btn('open', 'Открыть файл', 'Upload') + btn('help', 'Как пользоваться', 'CircleHelp') + '</nav></header>'}
 <div class="layout"><div class="shade" data-do="cancel"></div><aside></aside>
 <article><nav class="toolbar">${btn('new', 'Другой лабиринт', 'Shuffle', 'shuffle')}${btn('undo', 'Отменить', 'Undo2', 'only')}${btn('redo', 'Повторить', 'Redo2', 'only')}${toggle('solution', 'Показать решение', solution)}${zoomButtons()}</nav>
 <div class="area"><div class="paper"></div></div>
 <footer class="actions">${btn('drawer', 'Настроить', 'SlidersHorizontal', 'settings')}${btn('play', 'Играть', 'Play', 'primary')}${btn('download', 'Скачать', 'Download', 'gold')}${btn('print', 'Печать', 'Printer')}${btn('share', 'Поделиться', 'Share2')}</footer>
 </article></div>`
  panel()
  preview()
}
function geometryPanel() {
  const rect = p.shape === 1,
    polar = p.shape === 2
  const numeric = (key, label) =>
    `<label>${label}<input type="number" data-key="${key}" value="${p[key]}" min="4" max="30"></label>`
  return `<label>Форма</label><div class="shapes">${list(shapes, (s, i) => `<button data-do="shape:${i}" class="${selected(i === p.shape)}" title="${s}" aria-pressed="${p.shape === i}">${mini(i)}<span>${['Квадрат', 'Прямоуг.', ...shapes.slice(2)][i]}</span></button>`)}</div>
 ${rect ? btn('rotate', 'Повернуть сетку', 'RefreshCw') : ''}
 ${choice('level', 'Сложность', levels)}
 ${rect ? '<div class="pair">' + numeric('w', 'Ширина') + numeric('h', 'Высота') + '</div>' : range('w', 'Размер', minSize[p.shape], 30, ' × ' + p.h)}
 ${polar ? toggle('center', 'Цель в центре') : ''}
 ${btn('extra', 'Точная настройка', extra ? 'ChevronUp' : 'ChevronDown', 'more')}
 ${extra || select ? choice('branch', 'Тупики', ['Мало', 'Обычно', 'Много']) + '<div class="pair">' + btn('portpick:start', 'Вход', 'ArrowRight', selected(select === 'start')) + btn('portpick:end', 'Выход', 'ArrowLeft', selected(select === 'end')) + '</div>' + btn('swap', 'Поменять местами', 'ArrowRightLeft', '', inspect(p).b.center ? 'disabled' : '') + btn('auto', 'Вернуть автовыбор', 'RotateCcw') + '<small>Путь в клетках: ' + inspect(p).path.length + '. Всего клеток: ' + inspect(p).nodes.length + '</small>' : ''}`
}
function content() {
  if (section === 0) return geometryPanel()
  if (section === 1)
    return (
      '<div class="pair">' +
      list(
        ['hero', 'goal'],
        (key, i) =>
          `<button class="character" data-do="choose:${key}">${i ? 'Куда идёт?' : 'Кто идёт?'}${thumb(p[key], 80)}<b>${esc(imgName(p[key]))}</b></button>`,
      ) +
      '</div>' +
      uploadBtn('hero', 'Загрузить героя') +
      uploadBtn('goal', 'Загрузить цель') +
      (typeof p.hero === 'number' &&
      p.hero >= 0 &&
      p.hero < 12 &&
      p.goal !== p.hero + 12
        ? btn('pair', 'Предложить цель · ' + names[p.hero + 12])
        : '') +
      btn('labels', 'Старт и финиш без картинок') +
      field('title', 'Название задания') +
      field('instruction', 'Инструкция', 250)
    )
  if (section === 2)
    return (
      '<div class="pair">' +
      btn('bg:-1', 'Белый лист', '', selected(p.bg === -1)) +
      btn('bg:-2', 'Цвет', 'Palette', selected(p.bg === -2)) +
      '</div>' +
      (p.bg === -2
        ? palette('paper', 'Цвет фона', [
            '#c4e7ff',
            '#c6f7e2',
            '#fff0bc',
            '#e0cefe',
            '#ffd9ef',
            '#ffcfab',
          ])
        : '') +
      uploadBtn('background', 'Загрузить фон') +
      (p.background
        ? btn('bg:-3', 'Мой фон') + toggle('cover', 'Заполнить лист')
        : '') +
      range('intensity', 'Насыщенность', 0, 100) +
      range('light', 'Осветление', 0, 100) +
      toggle('tint', 'Фон под лабиринтом') +
      '<label>Иллюстрации</label><div class="pair scenes">' +
      list(
        scenes,
        (s, i) =>
          `<button class="${selected(p.bg === i)}" data-do="bg:${i}">${render({ ...p, bg: i, bw: false, intensity: 70, light: 0, task: 0 }).html}${s}</button>`,
      ) +
      '</div>'
    )
  if (section === 3)
    return (
      field('title', 'Название задания') +
      field('instruction', 'Инструкция', 250) +
      toggle('bw', 'Раскраска') +
      (p.bw && personal(p)
        ? choice('gray', 'Свои картинки', [
            'Оттенки серого или контур',
            'Простые метки',
          ]) +
          uploadBtn('heroLine', 'Контур героя') +
          uploadBtn('goalLine', 'Контур цели')
        : '') +
      palette('wall', 'Стенки', [
        '#000000',
        '#253654',
        '#315f52',
        '#72402b',
        '#702285',
      ]) +
      range('thick', 'Толщина стенок', 3, 22) +
      toggle('round', 'Скруглить концы стенок') +
      palette('pen', 'Дорожка', [
        '#1476d4',
        '#e95139',
        '#08765b',
        '#8d40c7',
        '#000000',
      ])
    )
  if (section === 4)
    return (
      choice('task', 'Вариант занятия', modes) +
      btn('speech', 'Подобрать картинки', 'ListChecks', 'primary') +
      btn('example', 'Пример со звуком Ш', 'Star', 'gold') +
      (p.task
        ? field('instruction', 'Инструкция', 250) +
          '<small>' +
          esc(
            shortage(p, inspect(p)) ||
              'Карточки расставлены по порядку. Включите решение, чтобы проверить путь.',
          ) +
          '</small>' +
          list(
            p.cards,
            (c, i) =>
              `<div class="cardrow"><button data-do="card:${i}">${i + 1}. ${c.pic != null ? thumb(c.pic, 32) : ''}${esc(c.text) || 'Карточка'}</button>${btn('up:' + i, 'Выше', 'ArrowUp', 'only', i ? '' : 'disabled')}${btn('down:' + i, 'Ниже', 'ArrowDown', 'only', i < p.cards.length - 1 ? '' : 'disabled')}${btn('delete:' + i, 'Удалить', 'Trash2', 'only')}</div>`,
          ) +
          btn('card:' + p.cards.length, 'Добавить карточку', 'Plus') +
          btn('bulk', 'Вписать список слов', 'ListChecks')
        : '')
    )
  return (
    choice('mode', 'Режим', rules) +
    toggle('cardPopup', 'Открывать картинки при сборе') +
    (!p.cardPopup
      ? '<small>Картинки исчезают без остановки. Вопросы с выбором ответа открываются как обычно.</small>'
      : '') +
    toggle('hints', 'Разрешить подсказки') +
    toggle('still', 'Без анимации') +
    '<small>Веди пальцем или мышью от входа. Чтобы вернуться, двигайся по следу. Можно использовать стрелки.</small>'
  )
}
function panel() {
  const hints = [
    shapes[p.shape] + ' · ' + p.w + ' × ' + p.h,
    imgName(p.hero) + ' → ' + imgName(p.goal),
    scenes[p.bg] || { '-3': 'Мой фон', '-1': 'Белый лист', '-2': 'Цвет' }[p.bg],
    p.bw ? 'Раскраска' : 'Цветной лист',
    modes[p.task],
    rules[p.mode],
  ]
  const side = $('aside'),
    scroll = side.scrollTop
  side.innerHTML =
    (drawer
      ? '<div class="drawerhead">' +
        btn('cancel', 'Отмена') +
        '<b>Настройки</b>' +
        btn('apply', 'Готово', '', 'primary') +
        '</div>'
      : '') +
    orientation() +
    btn('speech', 'Логопедическая копилка', 'ListChecks', 'speech-open') +
    list(
      sections,
      (s, i) =>
        `<div class="group ${section === i ? 'open' : ''}"><button class="section" data-do="section:${i}" aria-expanded="${section === i}"><i class="badge b${i}">${icon(icons[i], 23)}</i><div>${s}${section !== i ? '<small>' + esc(hints[i]) + '</small>' : ''}</div>${icon(section === i ? 'ChevronUp' : 'ChevronDown', 18)}</button>${section === i ? '<div class="fields">' + content() + '</div>' : ''}</div>`,
    ) +
    `<div class="savebar">${btn('save', 'Сохранить работу', 'Save')}${btn('works', 'Мои работы', 'FolderOpen', 'only')}${btn('open', 'Открыть файл', 'Upload', 'only')}${btn('help', 'Как пользоваться', 'CircleHelp', 'only')}</div>`
  side.scrollTop = scroll
}
function preview() {
  if (!editing) return
  document.body.classList.toggle('still', p.still)
  const area = $('.area')
  const sheet = render(p, { solution, select })
  document
    .querySelectorAll('.orientation button')
    .forEach((el) =>
      el.setAttribute(
        'aria-pressed',
        el.dataset.do === 'orient:' + Number(p.land ?? true),
      ),
    )
  const old = [...document.querySelectorAll('.paper .marker')]
  $('.paper').innerHTML = sheet.html
  if (!reduced(p))
    document.querySelectorAll('.paper .marker').forEach((el, i) => {
      const prev = old[i]
      if (prev && prev.getAttribute('href') !== el.getAttribute('href')) {
        el.before(prev)
        prev.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: 180,
          fill: 'forwards',
        }).onfinish = () => prev.remove()
        el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180 })
      }
    })
  zoom = viewport(area, sheet)
  $('[data-do=undo]').disabled = !past.length
  $('[data-do=redo]').disabled = !future.length
  $('[data-key=solution]').checked = solution
}
const failure = () =>
  toast(
    'Нет места или недоступно хранилище. Скачайте проект, чтобы сохранить работу.',
  )
function saveLater() {
  clearTimeout(autosave)
  if (active) {
    const snapshot = p
    autosave = setTimeout(
      () =>
        db('put', {
          id: 'draft',
          p: snapshot,
          date: Date.now(),
          name: snapshot.title,
        }).catch(failure),
      650,
    )
  }
}
function update(next, repaint = true) {
  if (next === p) return
  if (
    next.cards !== p.cards ||
    next.task !== p.task ||
    next.edges !== p.edges ||
    next.start !== p.start
  ) {
    const before = next
    next = fitCards(next)
    if (before.w !== next.w || before.h !== next.h)
      toast('Для всех карточек подобрана сетка ' + next.w + ' × ' + next.h)
    else if (next !== before) toast('Маршрут изменён, чтобы вместить карточки')
  }
  past.push(p)
  if (past.length > 55) past.shift()
  future = []
  p = next
  if (repaint) panel()
  preview()
  if (!drawer) saveLater()
}
function change(values, rebuild = false, repaint = true) {
  const next = { ...p, ...values }
  try {
    update(rebuild ? generate(next) : next, repaint)
  } catch (e) {
    toast(e.message)
    panel()
  }
}
function shape(i, n = sizes[p.level] || p.w, h, confirmed = false) {
  if (n < minSize[i] && !confirmed) {
    pending = () => shape(i, n, h, true)
    modal(
      'Размер силуэта',
      '<p>Для этой формы нужна сетка шириной от ' +
        minSize[i] +
        ' клеток. Сохранить уровень и увеличить сетку?</p>' +
        btn('confirm', 'Увеличить', '', 'primary'),
    )
    return
  }
  let [w, height] = dimensions(i, n, h ?? (i === 1 ? n : n))
  if (i === 1 && !h) w = Math.min(30, Math.round(n * 1.5))
  change(
    {
      shape: i,
      w,
      h: height,
      fixedStart: null,
      fixedEnd: null,
      level: h ? 5 : p.level,
    },
    true,
  )
}
function choose(key) {
  target = key
  tab = key === 'goal' ? 1 : 0
  gallery()
}
function gallery() {
  modal(
    target === 'hero'
      ? 'Кто идёт?'
      : target === 'goal'
        ? 'Куда идёт?'
        : 'Выбор картинки',
    `<div class="row tabs">${list(['Герои', 'Цели', 'Мои загрузки'], (s, i) => btn('tab:' + i, s, '', selected(i === tab)))}</div><input type="search" id="search" placeholder="Поиск по названию или теме" aria-label="Поиск картинок"><div id="gallery"></div><div class="row">${uploadBtn(target, 'Добавить картинку')}${btn('pick:-1', 'Без картинки')}</div>`,
    'wide',
  )
  const filter = () => {
    const q = $('#search').value.toLowerCase().replaceAll('ё', 'е')
    const tile = (v, id) =>
      `<button data-do="pick:${id}">${thumb(v, 76)}${esc(imgName(v))}</button>`
    $('#gallery').innerHTML =
      tab === 2
        ? '<div class="tiles">' +
          list(library, (v, j) =>
            v.img.name.toLowerCase().includes(q)
              ? '<div>' +
                tile(v.img, j) +
                btn('erase:' + j, 'Удалить', 'Trash2', 'only') +
                '</div>'
              : '',
          ) +
          '</div>'
        : list([...groups, 'Задания'], (group) => {
            const arr = art.filter(
              (a) =>
                a.category === group &&
                ((a.id >= 24 && target.startsWith('c')) ||
                  (a.id < 24 && Math.floor(a.id / 12) === tab)) &&
                (a.name + ' ' + group + ' ' + a.tags)
                  .toLowerCase()
                  .replaceAll('ё', 'е')
                  .includes(q),
            )
            return arr.length
              ? '<h3>' +
                  group +
                  '</h3><div class="tiles">' +
                  list(arr, (a) => tile(a.id, a.id)) +
                  '</div>'
              : ''
          })
  }
  $('#search').oninput = filter
  filter()
}
let draftCard, cardIndex
function setImage(key, v) {
  if (key === 'cpic' || key === 'cother') {
    draftCard[key.slice(1)] = v === -1 ? null : v
    editCard()
    return
  }
  close()
  if (key === 'background') {
    change({ background: v, bg: -3, bw: false })
    return
  }
  const vals = { [key]: v }
  if (key === 'goal' || key === 'hero') vals[key + 'Line'] = null
  if (key === 'goal') vals.manual = true
  if (key === 'hero' && !p.manual && art[v]?.pair != null) {
    vals.goal = art[v].pair
    vals.goalLine = null
  }
  if (['hero', 'goal'].includes(key)) {
    const hero = key === 'hero' ? v : p.hero,
      goal = vals.goal ?? p.goal
    const titles = [
      'Помоги ёжику найти грибок',
      'Помоги зайчику найти морковку',
      'Помоги белочке найти орешек',
      'Приведи щенка к будке',
      'Помоги котёнку найти клубок',
      'Помоги мышке найти сыр',
      'Помоги пчёлке найти цветок',
      'Проведи черепашку к озеру',
      'Помоги пингвинёнку найти льдинку',
      'Помоги дракончику найти замок',
      'Проведи ракету к планете',
      'Проведи парусник к маяку',
      'Помоги герою добраться до цели',
    ]
    if (titles.includes(p.title))
      vals.title =
        typeof hero === 'number' && hero >= 0 && hero < 12 && goal === hero + 12
          ? titles[hero]
          : titles[12]
    if (
      [defaults().instruction, 'Проведи дорожку от входа до выхода'].includes(
        p.instruction,
      )
    )
      vals.instruction =
        hero === 0 && goal === 12
          ? defaults().instruction
          : 'Проведи дорожку от входа до выхода'
  }
  change(vals)
}
function editCard() {
  const c = draftCard
  const draw = (key, label) =>
    `<div class="row">${c[key] != null ? thumb(c[key]) : ''}${btn('choose:c' + key, label, 'Image')}${uploadBtn('c' + key, 'Загрузить')}</div>`
  modal(
    'Карточка ' + (cardIndex + 1),
    field('c-text', 'Слово или вопрос', 100, c.text) +
      draw('pic', 'Картинка') +
      (isChoice(p)
        ? field('c-extra', 'Отвлекающий знак на ложной ветке', 100, c.extra) +
          draw('other', 'Лишняя картинка')
        : [4, 6].includes(p.task)
          ? field(
              'c-answer',
              'Варианты через | (правильный первым)',
              240,
              c.answers.join(' | '),
            )
          : '') +
      btn('savecard', 'Готово', 'Check', 'primary'),
  )
}
async function works() {
  const rows = (await db('getAll'))
    .filter((v) => v.p)
    .sort((a, b) => b.date - a.date)
  modal(
    'Мои работы',
    '<p>Работы хранятся в этом браузере. Скачайте проект, чтобы перенести его на другое устройство.</p>' +
      btn('save', 'Сохранить как новую работу', 'Save', 'primary') +
      list(
        rows,
        (v) =>
          `<div class="work"><div>${render(v.p).html}</div><div><b>${esc(v.name)}</b><small>${v.id === 'draft' ? 'Черновик · ' : ''}${new Date(v.date).toLocaleString('ru')}</small><div class="row">${list(['Открыть', 'Переименовать', 'Дублировать', 'Скачать', 'Удалить'], (s, i) => btn('work:' + v.id + ':' + i, s, ['FolderOpen', 'Pencil', 'Copy', 'Download', 'Trash2'][i], 'only'))}</div></div></div>`,
      ) +
      btn('clear', 'Очистить сохранённые данные', 'Trash2'),
    'wide',
  )
}
function confirmAction(title, label, fn) {
  pending = fn
  modal(
    title,
    btn('confirm', label, '', 'primary') + ' ' + btn('close', 'Отмена'),
  )
}
function replace(doc) {
  backup = null
  close()
  active = true
  section = 0
  solution = false
  select = ''
  drawer = false
  update(doc)
  head()
}
const uid = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
function applySpeech(data) {
  select = ''
  section = 4
  change(data)
  $('.group.open')?.scrollIntoView({ block: 'nearest' })
}
async function action(cmd) {
  const [a, b, d] = cmd.split(':'),
    i = Number(b)
  if (a === 'speech') speech(p, applySpeech)
  if (a === 'close') close()
  if (a === 'confirm') {
    close()
    await pending()
  }
  if (a === 'drawer') {
    drawer = true
    backup = { p, past: [...past], future: [...future], solution }
    clearTimeout(autosave)
    $('.layout').classList.add('expanded')
    panel()
    preview()
  }
  if (a === 'cancel' || a === 'apply') {
    if (a === 'cancel' && backup) ({ p, past, future, solution } = backup)
    drawer = false
    backup = null
    $('.layout').classList.remove('expanded')
    panel()
    preview()
    saveLater()
  }
  if (a === 'orient' && (p.land ?? true) !== !!i)
    change({ land: !!i }, false, false)
  if (a === 'section') {
    if (select) {
      select = ''
      preview()
    }
    section = i === section ? -1 : i
    panel()
    if (section === i) $('.group.open').scrollIntoView({ block: 'nearest' })
  }
  if (a === 'extra') {
    extra = !extra
    panel()
    if (extra) $('.more').scrollIntoView({ block: 'center' })
  }
  if (a === 'new') {
    const old = inspect(p).path.join()
    let next
    for (let attempt = 0; attempt < 5; attempt++) {
      next = generate(p)
      const m = inspect(next)
      if (m.path.join() !== old && !shortage(next, m)) break
    }
    update(next)
  }
  if (a === 'undo' || a === 'redo') {
    const undo = a === 'undo'
    ;(undo ? future : past).push(p)
    p = (undo ? past : future).pop()
    select = ''
    panel()
    preview()
    saveLater()
  }
  if (a === 'shape' && p.shape !== i) shape(i)
  if (a === 'rotate') shape(1, p.h, p.w)
  if (a === 'portpick') {
    select = select === b ? '' : b
    if (drawer) await action('apply')
    panel()
    preview()
    if (select) toast('Нажмите на точку контура')
  }
  if (a === 'port') {
    const start = select === 'start'
    select = ''
    change(
      {
        fixedStart: start ? i : p.start,
        fixedEnd: start ? p.end : i,
        center: start && p.end === -1,
      },
      true,
    )
  }
  if (a === 'swap' && p.end !== -1)
    change({ fixedStart: p.end, fixedEnd: p.start, start: p.end, end: p.start })
  if (a === 'auto') change({ fixedStart: null, fixedEnd: null }, true)
  if (a === 'choose') choose(b)
  if (a === 'tab') {
    tab = i
    gallery()
  }
  if (a === 'pick')
    setImage(target, i === -1 ? -1 : tab === 2 ? library[i].img : i)
  if (a === 'erase')
    confirmAction('Удалить из загрузок?', 'Удалить', async () => {
      await db('delete', library[i].id)
      library.splice(i, 1)
      gallery()
    })
  if (a === 'pair') setImage('goal', p.hero + 12)
  if (a === 'labels')
    change({
      hero: -1,
      goal: -1,
      manual: true,
      ...(p.title === defaults().title
        ? {
            title: 'Найди выход из лабиринта',
            instruction: 'Проведи дорожку от старта до финиша',
          }
        : {}),
    })
  if (a === 'upload') addImage(b)
  if (a === 'bg') change({ bg: i, bw: false })
  if (a === 'color') change({ [b]: d })
  if (a === 'example')
    change({
      task: 1,
      hero: 5,
      goal: 17,
      heroLine: null,
      goalLine: null,
      manual: false,
      title: 'Помоги мышке найти сыр',
      instruction: 'Назови картинки со звуком Ш',
      speech: null,
      cards: names.slice(24).map((s, i) => card(s.toLowerCase(), i + 24)),
    })
  if (a === 'card') {
    if (i >= 40) return toast('Максимум 40 карточек')
    cardIndex = i
    draftCard = { ...(p.cards[i] || card()) }
    editCard()
  }
  if (a === 'bulk')
    modal(
      'Список слов',
      '<label>Каждое слово с новой строки<textarea rows="8" id="words"></textarea></label>' +
        btn('addwords', 'Добавить в конец', 'Plus', 'primary'),
    )
  if (a === 'addwords') {
    const words = $('#words')
      .value.split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
    if (words.length + p.cards.length > 40 || words.some((v) => v.length > 100))
      return toast('До 40 карточек по 100 знаков')
    close()
    change({ cards: [...p.cards, ...words.map((v) => card(v))] })
  }
  if (a === 'savecard') {
    if (p.task === 4 && draftCard.answers.length < 2)
      return toast('Добавьте правильный ответ и хотя бы один другой вариант')
    if (!draftCard.text && !draftCard.pic && draftCard.pic !== 0)
      return toast('Добавьте текст или картинку')
    if (
      draftCard.answers.length > 5 ||
      draftCard.answers.some((v) => v.length > 80)
    )
      return toast('До пяти ответов по 80 знаков')
    const cards = p.cards.slice()
    cards[cardIndex] = draftCard
    close()
    change({ cards })
  }
  if (['up', 'down', 'delete'].includes(a)) {
    const cards = p.cards.slice(),
      v = cards.splice(i, 1)[0]
    if (a !== 'delete') cards.splice(i + (a === 'up' ? -1 : 1), 0, v)
    change({ cards })
  }
  if (['fit', 'in', 'out'].includes(a)) zoom(a)
  if (['play', 'share', 'print'].includes(a) && shortage(p, inspect(p)))
    return toast(shortage(p, inspect(p)))
  if (a === 'play') {
    if (drawer) await action('apply')
    editing = false
    select = ''
    play(p, () => {
      editing = true
      head()
    })
  }
  if (a === 'download' || a === 'print')
    exportMenu(p, a === 'print', (v) => change(v))
  if (a === 'share') share(p)
  if (a === 'save')
    modal(
      'Сохранить работу',
      field('workname', 'Название', 120, p.title) +
        btn('saveas', 'Сохранить', 'Save', 'primary'),
    )
  if (a === 'saveas') {
    const name = $('[data-key=workname]').value.trim() || 'Без названия'
    const item = b ? await db('get', b) : { id: uid(), p }
    await db('put', { ...item, date: Date.now(), name })
    close()
    toast('Работа сохранена')
  }
  if (a === 'works') await works()
  if (a === 'work') {
    const v = await db('get', b)
    if (d === '0') replace(await validate(v.p))
    if (d === '1')
      modal(
        'Переименовать',
        field('workname', 'Название', 120, v.name) +
          btn('saveas:' + b, 'Сохранить', 'Save', 'primary'),
      )
    if (d === '2') {
      await db('put', {
        ...v,
        id: uid(),
        name: v.name + ' (копия)',
        date: Date.now(),
      })
      await works()
    }
    if (d === '3')
      personal(v.p)
        ? confirmAction('В проект войдут личные картинки', 'Скачать', () =>
            projectFile(v.p),
          )
        : projectFile(v.p)
    if (d === '4')
      confirmAction('Удалить работу?', 'Удалить', async () => {
        await db('delete', b)
        await works()
      })
  }
  if (a === 'clear')
    confirmAction(
      'Удалить работы и загрузки в этом браузере?',
      'Очистить',
      async () => {
        clearTimeout(autosave)
        await db('clear')
        library = []
        active = false
        toast('Данные очищены. Новую работу можно сохранить вручную.')
      },
    )
  if (a === 'open') {
    const f = document.createElement('input')
    f.type = 'file'
    f.accept = '.json,.maze'
    f.onchange = async () => {
      try {
        if (f.files[0].size > 75000000) throw Error()
        replace(await validate(JSON.parse(await f.files[0].text())))
      } catch {
        toast('Не удалось открыть проект. Проверьте формат и версию файла.')
      }
    }
    f.click()
  }
  if (a === 'help')
    modal(
      'Как пользоваться',
      '<ol><li>Выберите форму и сложность. «Другой лабиринт» изменит дорожки, а стрелка отмены вернёт предыдущий вариант.</li><li>Подберите героя, цель и фон. Название и инструкцию можно изменить в оформлении.</li><li>Откройте «Логопедическую копилку», выберите звук и позицию. Для двух звуков нажмите «Различи звуки». Звёздочка закрепляет слово при перемешивании. Свои картинки и слова можно добавить в «Заданиях». Включите решение для проверки порядка.</li><li>Нажмите «Играть». Начните у входа и ведите пальцем или используйте стрелки. Возвращайтесь по уже пройденной линии.</li><li>Скачайте лист, сохраните проект для редактирования или поделитесь готовой игрой.</li></ol>' +
        btn('close', 'Понятно', 'Check', 'primary'),
    )
}
function addImage(key, file) {
  upload(key, file, async (img, save) => {
    setImage(key, img)
    if (save) {
      const item = { id: uid(), img }
      try {
        await db('put', item)
        library.push(item)
      } catch {
        failure()
      }
    }
  })
}
document.addEventListener('click', (e) => {
  if (!editing) return
  const cmd = e.target.closest('[data-do]')?.dataset.do
  if (cmd)
    action(cmd).catch((err) => {
      console.error(err)
      failure()
    })
})
document.addEventListener('keydown', (e) => {
  if (!editing || $('dialog').open) return
  if (e.key === 'Escape' && drawer) action('cancel')
  if (e.key === 'Enter' && e.target.dataset.do?.startsWith('port:'))
    action(e.target.dataset.do)
})
document.addEventListener('dragover', (e) => {
  if (e.target.closest('[data-drop]')) e.preventDefault()
})
document.addEventListener('drop', (e) => {
  const key = e.target.closest('[data-drop]')?.dataset.drop
  if (key) {
    e.preventDefault()
    addImage(key, e.dataTransfer.files[0])
  }
})
document.addEventListener('input', (e) => {
  const el = e.target,
    key = el.dataset.key
  if (!key) return
  if (key.startsWith('c-')) {
    if (key === 'c-answer')
      draftCard.answers = el.value
        .split('|')
        .map((s) => s.trim())
        .filter(Boolean)
    else draftCard[key.slice(2)] = el.value
    return
  }
  if (el.type === 'range')
    el.previousElementSibling.textContent =
      el.value + (key === 'w' ? ' × ' + dimensions(p.shape, +el.value)[1] : '%')
  if (['title', 'instruction'].includes(key))
    change({ [key]: el.value }, false, false)
  if (el.type === 'range' && key !== 'w')
    change({ [key]: +el.value }, false, false)
})
document.addEventListener('change', (e) => {
  const el = e.target,
    k = el.dataset.key
  if (
    !k ||
    el.closest('dialog') ||
    el.type === 'text' ||
    (el.type === 'range' && k !== 'w')
  )
    return
  const v =
    el.type === 'checkbox'
      ? el.checked
      : el.type === 'color'
        ? el.value
        : +el.value
  if (k === 'solution') {
    solution = v
    preview()
    return
  }
  if (k === 'w' || k === 'h') {
    const n = Math.min(30, Math.max(4, Math.round(v)))
    shape(
      p.shape,
      k === 'h' ? p.w : n,
      p.shape === 1 ? (k === 'h' ? n : p.h) : n,
    )
    return
  }
  if (k === 'level' && v !== 5) {
    const n = sizes[v],
      go = () => {
        let [w, h] = dimensions(p.shape, n)
        if (p.shape === 1) w = Math.min(30, Math.round(n * 1.5))
        change({ level: v, w, h, fixedStart: null, fixedEnd: null }, true)
      }
    if (minSize[p.shape] > n) {
      panel()
      confirmAction(
        'Для силуэта нужна ширина ' + minSize[p.shape] + ' клеток',
        'Применить',
        go,
      )
    } else go()
    return
  }
  if (k === 'task') {
    if (v === 2) {
      panel()
      speech(p, applySpeech, true)
      return
    }
    const instructions = [
      'Проведи дорожку от входа до выхода',
      'Назови картинки по пути',
      'Выбери правильные картинки',
      'Прочитай слова по пути',
      'Реши примеры по пути',
      'Найди картинки по теме',
      'Выполни задания по пути',
    ]
    const instruction = instructions[v]
    const values = { task: v, speech: null, instruction }
    const automatic = [
      defaults().instruction,
      'Проведи дорожку от входа до выхода',
      'Назови картинки со звуком Ш',
      ...instructions,
    ]
    if (!p.speech && !automatic.includes(p.instruction)) {
      panel()
      pending = () => {
        close()
        change(values)
      }
      modal(
        'Изменить инструкцию?',
        '<p>' +
          esc(instruction) +
          '</p>' +
          btn('confirm', 'Использовать предложенную', '', 'primary') +
          '<button id="preserve">Оставить свою</button>',
      )
      $('#preserve').onclick = () => {
        close()
        change({ ...values, instruction: p.instruction })
      }
      if (v === 4 && !p.cards.length)
        values.cards = [card('2 + 3', null, '', ['5', '4', '6'])]
      return
    }
    if (v === 4 && !p.cards.length)
      values.cards = [card('2 + 3', null, '', ['5', '4', '6'])]
    change(values)
    return
  }
  if (k === 'wall') {
    const [r, g, b] = v
      .slice(1)
      .match(/../g)
      .map((c) => parseInt(c, 16) / 255)
      .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    if (0.2126 * r + 0.7152 * g + 0.0722 * b > 0.3) {
      el.value = p.wall
      toast('Для белых проходов выберите более тёмные стенки.')
      return
    }
  }
  if (k === 'center') {
    change({ center: v, fixedEnd: null }, true)
    return
  }
  change({ [k]: v }, k === 'branch')
})
window.addEventListener('resize', () => {
  if (editing && $('.area')) preview()
})
async function init() {
  await document.fonts.load('900 32px Nunito')
  if (location.hash.startsWith('#play=')) {
    try {
      const doc = await decode(location.hash.slice(6))
      if (shortage(doc, inspect(doc))) throw Error()
      editing = false
      play(doc)
      return
    } catch {
      toast('Ссылка повреждена или устарела')
    }
  }
  head()
  try {
    const items = await db('getAll')
    library = items.filter((v) => v.img)
    const draft = items.find((v) => v.id === 'draft')
    if (draft) {
      active = false
      modal(
        'Продолжить работу?',
        `<p>${esc(draft.p.title)}</p><div class="row">${btn('resume', 'Продолжить', 'Play', 'primary')}${btn('fresh', 'Начать заново')}</div>`,
        '',
        true,
      )
      $('[data-do=resume]').onclick = () => replace({ land: true, ...draft.p })
      $('[data-do=fresh]').onclick = () => {
        active = true
        close()
        db('delete', 'draft').catch(failure)
      }
    }
  } catch {
    failure()
  }
}
init()
