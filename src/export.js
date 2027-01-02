import {
  $,
  modal,
  btn,
  close,
  toast,
  esc,
  config,
  shortage,
  pic,
  files as builtins,
  isChoice,
} from './shared.js'
import { encode, personal } from './project.js'
import { inspect } from './maze.js'
import { render, lines, pageBrand, paperSize } from './render.js'
import { art, credit, hasWords } from './catalog.js'
function download(data, name, type) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(
    data instanceof Blob ? data : new Blob([data], { type }),
  )
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 60000)
}
export const projectFile = (p) =>
  download(JSON.stringify(p), 'Лабиринт.maze.json', 'application/json')
const warning = (p) =>
  personal(p)
    ? '<p class="warn">Файл будет содержать копии ваших картинок. Передавайте его только тем, кому доверяете.</p>'
    : ''
const cache = new Map()
async function resource(path) {
  if (!cache.has(path))
    cache.set(
      path,
      (async () => {
        const res = await fetch(path)
        if (!res.ok) throw Error('Ресурс недоступен')
        const blob = await res.blob()
        return new Promise((ok, no) => {
          const reader = new FileReader()
          reader.onload = () => ok(reader.result)
          reader.onerror = no
          reader.readAsDataURL(blob)
        })
      })(),
    )
  return cache.get(path)
}
const font = () => resource('fonts/nunito.woff')
const safeJSON = (data) => JSON.stringify(data).replaceAll('<', '\\u003c')
async function standalone(p) {
  const [css, script, face, license, icons] = await Promise.all([
    fetch('styles.css?v=5').then((r) => r.text()),
    fetch('child.js?v=5').then((r) => r.text()),
    font(),
    fetch('fonts/OFL.txt').then((r) => r.text()),
    fetch('fonts/LUCIDE.txt').then((r) => r.text()),
  ])
  const files = {}
  const names = new Set(
    [...render(p).html.matchAll(/href="assets\/([^"]+)"/g)].map((m) => m[1]),
  )
  // The standalone game carries its own brand, independent of the site.
  if (config.logo?.startsWith('assets/')) names.delete(config.logo.slice(7))
  if (p.bg >= 0 && !p.bw) {
    names.add('scene' + p.bg + '.svg')
    names.add('scene' + p.bg + '-tall.svg')
  }
  for (const c of p.cards)
    for (const v of [c.pic, c.other])
      if (typeof v === 'number' && v >= 0) {
        names.add(art[v].file)
        if (p.bw) names.add(art[v].outline)
      }
  await Promise.all(
    [...names].map(
      async (n) => (files[n] = builtins[n] || (await resource('assets/' + n))),
    ),
  )
  const offlineConfig = {
    brand: config.brand,
    logo: config.logo ? await resource(config.logo) : '',
  }
  const file =
    '<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
    esc(p.title) +
    '</title><style>' +
    css.replace('./fonts/nunito.woff', face) +
    '</style></head><body><script>window.MAZE_FILES=' +
    safeJSON(files) +
    ';window.LOGOLAND=' +
    safeJSON(offlineConfig) +
    ';window.MAZE_PROJECT=' +
    safeJSON(p) +
    ';<\/script><script>' +
    script.replace(/<\/script/gi, '<\\/script') +
    '<\/script><!--' +
    license +
    icons +
    '--></body></html>'
  download(file, 'Игра-ЛогоЛенд.html', 'text/html')
}
function taskPages(p, W, H, o) {
  const logo = pageBrand(W, H, o.style === 2)
  const top = logo.inset + logo.height + 22
  let pages = [],
    y = top,
    rows = '',
    no = 0
  if (!p.task) return []
  const wrap = (body) =>
    `<svg class="sheet" xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="Nunito, sans-serif">${body}</svg>`
  const base = '<rect width="100%" height="100%" fill="white"/>'
  const text = (x, y, v, s = 24) =>
    `<text x="${x}" y="${y}" fill="#22344a" font-size="${s}" font-weight="700" text-anchor="start">${esc(v)}</text>`
  function finish() {
    const contents =
      text(logo.inset + logo.width + 32, logo.inset + 68, 'Задания', 38) +
      rows +
      ((p.bw || o.style === 2) && hasWords(p)
        ? text(logo.inset, H - logo.inset, credit, 12)
        : '')
    pages.push({
      html: wrap(base + contents + logo.html),
      base: wrap(base),
      front: wrap(logo.html),
      vector: wrap(contents),
      W,
      H,
    })
    y = top
    rows = ''
  }
  for (const c of p.cards) {
    const content = lines(
      c.text +
        (isChoice(p) ? ' / ' + c.extra : '') +
        (c.answers.length ? '    ' + [...c.answers].sort().join('  ·  ') : ''),
      W - 300,
      24,
      700,
    )
    if (y + Math.max(96, content.length * 34 + 34) > H - 70) finish()
    rows += text(74, y + 49, ++no + '.')
    if (c.pic != null)
      rows += `<image x="124" y="${y}" width="76" height="76" href="${pic(c.pic, p.bw || o.style === 2)}" ${p.bw || o.style === 2 ? 'style="filter:grayscale(1)"' : ''}/>`
    content.forEach((v, i) => (rows += text(218, y + 46 + 34 * i, v)))
    y += Math.max(96, content.length * 34 + 34)
  }
  finish()
  return pages
}
function compose(p, o) {
  const { W, H } = paperSize(o.land)
  const opt = { ...o, print: true, W, H }
  return [
    render(p, opt),
    ...(o.answer ? [render(p, { ...opt, solution: true })] : []),
    ...(o.list || o.numbers ? taskPages(p, W, H, o) : []),
  ]
}
async function raster(svg, page, width) {
  const paths = [
    ...new Set(
      [...svg.matchAll(/href="([^"]+)"/g)]
        .map((a) => a[1])
        .filter((s) => !s.startsWith('data:')),
    ),
  ]
  for (const src of paths)
    svg = svg.replaceAll(
      'href="' + src + '"',
      'href="' + (await resource(src)) + '"',
    )
  const style = `<style>@font-face{font-family:Nunito;src:url(${await font()}) format("woff");font-weight:200 1000}</style>`
  svg = svg.replace(/<svg[^>]+>/, (tag) => tag + style)
  const image = new Image(),
    link = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
  image.src = link
  try {
    await image.decode()
    const c = document.createElement('canvas')
    c.width = width
    c.height =
      width === 2480
        ? 3508
        : width === 3508
          ? 2480
          : Math.round((width * page.H) / page.W)
    c.getContext('2d').drawImage(image, 0, 0, c.width, c.height)
    return c
  } finally {
    URL.revokeObjectURL(link)
  }
}
let loading
async function pdf(pages, o) {
  loading ??= new Promise((ok, no) => {
    const script = document.createElement('script')
    script.src = 'pdf.js'
    script.onload = ok
    script.onerror = no
    document.head.append(script)
  })
  await loading
  const blob = await window.PDFModule.make(
    pages,
    o.land,
    raster,
    (await resource('fonts/print.ttf')).split(',')[1],
  )
  download(blob, 'Лабиринт.pdf')
}
function print(pages, o) {
  const box = document.createElement('div')
  box.id = 'print'
  box.innerHTML =
    '<style>@page{size:A4 ' +
    (o.land ? 'landscape' : 'portrait') +
    ';margin:0}</style>' +
    pages.map((v) => v.html).join('')
  document.body.append(box)
  window.onafterprint = () => box.remove()
  setTimeout(() => window.print(), 400)
}
async function busy(button, fn) {
  const prev = button.innerHTML
  button.disabled = true
  button.textContent = 'Подготовка…'
  try {
    await fn()
  } catch (e) {
    console.error(e)
    toast('Не удалось подготовить файл. Проверьте подключение и повторите.')
  } finally {
    button.innerHTML = prev
    button.disabled = false
  }
}
const check = (id, label, on = false) =>
  `<label><input type="checkbox" id="${id}" ${on ? 'checked' : ''}> ${label}</label>`
function settings(p, type, save) {
  const printing = type === 'print',
    png = type === 'png'
  const label = printing ? 'Печать' : png ? 'Скачать PNG' : 'Скачать PDF'
  modal(
    'Лист А4',
    `<div class="exportgrid"><div id="opts">
 <label>Название задания<input id="etitle" type="text" maxlength="120" value="${esc(p.title)}"></label><label>Инструкция<textarea id="einstruction" rows="2" maxlength="250">${esc(p.instruction)}</textarea></label>
 <label>Ориентация А4<select id="land"><option>Вертикально (книжная)</option><option>Горизонтально (альбомная)</option></select></label><label>Оформление<select id="style"><option>Цветной с фоном</option><option>Экономный</option><option>Чёрно-белый</option></select></label>
 ${png ? '<label>Качество<select id="quality"><option>Для печати · 300 dpi</option><option>Для экрана</option></select></label>' : ''}
 ${check('name', 'Строка для имени')}${check('date', 'Дата')}${p.task ? check('numbers', 'Номера заданий', !p.speech) : ''}${p.task ? check('list', 'Приложить список заданий', !p.speech) : ''}${check('answer', 'Добавить лист с решением')}${warning(p)}</div>
 <div id="sheets"></div></div><div id="error"></div>${btn('getfile', label, printing ? 'Printer' : 'Download', 'primary')}`,
    'export',
  )
  $('#land').selectedIndex = Number(p.land ?? true)
  if (p.bw) $('#style').selectedIndex = 2
  let pages, o, texts
  function preview() {
    o = {
      land: !!$('#land').selectedIndex,
      style: $('#style').selectedIndex,
      answer: $('#answer').checked,
      name: $('#name').checked,
      date: $('#date').checked,
      numbers: $('#numbers')?.checked,
      list: $('#list')?.checked,
    }
    texts = {
      title: $('#etitle').value,
      instruction: $('#einstruction').value,
      land: o.land,
    }
    pages = compose({ ...p, ...texts, bw: false }, o)
    $('#sheets').innerHTML = pages.map((v) => v.html).join('')
    const error = pages.some((v) => v.overflow)
    $('#error').textContent = error ? 'Сократите название или инструкцию.' : ''
    $('[data-do=getfile]').disabled = error
  }
  $('#opts').oninput = preview
  preview()
  $('[data-do=getfile]').onclick = (e) =>
    busy(e.currentTarget, async () => {
      if (
        p.title !== texts.title ||
        p.instruction !== texts.instruction ||
        p.land !== texts.land
      )
        save(texts)
      if (printing) {
        close()
        print(pages, o)
      } else if (png) {
        for (const [i, page] of pages.entries()) {
          const canvas = await raster(
            page.html,
            page,
            $('#quality').selectedIndex ? 1200 : o.land ? 3508 : 2480,
          )
          const blob = await new Promise((ok) => canvas.toBlob(ok))
          download(
            blob,
            (i === 0
              ? 'Лабиринт'
              : i === 1 && o.answer
                ? 'Решение'
                : 'Задания-' + i) + '.png',
          )
        }
      } else await pdf(pages, o)
    })
}
const childBtn = () => btn('html', 'Скачать игру HTML', 'Gamepad2', 'primary')
function bindChild(p) {
  $('[data-do=html]').onclick = (e) =>
    busy(e.currentTarget, () => standalone(p))
}
export function exportMenu(p, printing, save) {
  if (printing) return settings(p, 'print', save)
  modal(
    'Скачать',
    warning(p) +
      btn('pdf', 'PDF для печати', 'FileText') +
      btn('png', 'Картинка PNG', 'Image') +
      btn('html', 'Игра HTML', 'Gamepad2') +
      btn('project', 'Проект для редактирования', 'FileJson'),
  )
  const err = shortage(p, inspect(p))
  if (err) {
    $('dialog section').insertAdjacentHTML(
      'afterbegin',
      '<small>' + esc(err) + '</small>',
    )
    for (const k of ['html', 'png', 'pdf'])
      $('[data-do=' + k + ']').disabled = true
  }
  for (const k of ['png', 'pdf'])
    $('[data-do=' + k + ']').onclick = () => settings(p, k, save)
  $('[data-do=project]').onclick = () => projectFile(p)
  bindChild(p)
}
export function share(p) {
  const base = config.publicUrl || location.href.split(/[?#]/)[0]
  const link = personal(p) ? '' : base + '#play=' + encode(p)
  const err = personal(p)
    ? 'Для задания с личными картинками скачайте игру HTML.'
    : link.length > 7800
      ? 'Данные не помещаются в ссылку.'
      : !/^https?:/.test(base) ||
          /^https?:\/\/(localhost|127\.|0\.0\.0\.0|192\.168\.)/.test(base)
        ? 'У мастерской нет публичного адреса. Скачайте игру HTML.'
        : ''
  modal(
    'Поделиться',
    warning(p) +
      (err
        ? '<p>' + err + '</p>'
        : '<p>Ссылку сможет открыть каждый, у кого она есть. Вместе с маршрутом передаются эти тексты</p><small>' +
          esc(
            [
              p.title,
              p.instruction,
              ...p.cards.flatMap((c) => [c.text, c.extra, ...c.answers]),
            ]
              .filter(Boolean)
              .join(' · '),
          ) +
          '</small>' +
          btn('link', 'Скопировать ссылку', 'Link') +
          '<input id="copylink" aria-label="Ссылка" readonly hidden>') +
      childBtn(),
  )
  if (!err)
    $('[data-do=link]').onclick = async () => {
      try {
        await navigator.clipboard.writeText(link)
        toast('Ссылка скопирована')
      } catch {
        const el = $('#copylink')
        el.hidden = false
        el.value = link
        el.select()
        toast('Скопируйте выделенную ссылку')
      }
    }
  bindChild(p)
}
