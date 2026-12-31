import { art } from './catalog.js'
import {
  Shuffle,
  Undo2,
  Redo2,
  ChevronDown,
  ChevronUp,
  ArrowLeft,
  ArrowUp,
  ArrowRight,
  ArrowDown,
  Play,
  Printer,
  Share2,
  Download,
  FolderOpen,
  Files,
  CircleHelp,
  Plus,
  Minus,
  X,
  Check,
  Settings2,
  RotateCcw,
  Maximize,
  Minimize,
  Lightbulb,
  Expand,
  Image,
  Palette,
  Shapes,
  PawPrint,
  Gamepad2,
  ListChecks,
  Upload,
  Trash2,
  Copy,
  Pencil,
  Save,
  ZoomIn,
  Menu,
  FileText,
  FileJson,
  Link,
  Eye,
  SwitchCamera,
  MoveHorizontal,
  SlidersHorizontal,
  Grid2x2,
  RefreshCw,
  ArrowRightLeft,
  Star,
  Home,
  Scan,
  CloudCheck,
} from 'lucide'
const icons = {
  Shuffle,
  Undo2,
  Redo2,
  ChevronDown,
  ChevronUp,
  ArrowLeft,
  ArrowUp,
  ArrowRight,
  ArrowDown,
  Play,
  Printer,
  Share2,
  Download,
  FolderOpen,
  Files,
  CircleHelp,
  Plus,
  Minus,
  X,
  Check,
  Settings2,
  RotateCcw,
  Maximize,
  Minimize,
  Lightbulb,
  Expand,
  Image,
  Palette,
  Shapes,
  PawPrint,
  Gamepad2,
  ListChecks,
  Upload,
  Trash2,
  Copy,
  Pencil,
  Save,
  ZoomIn,
  Menu,
  FileText,
  FileJson,
  Link,
  Eye,
  SwitchCamera,
  MoveHorizontal,
  SlidersHorizontal,
  Grid2x2,
  RefreshCw,
  ArrowRightLeft,
  Star,
  Home,
  Scan,
  CloudCheck,
}
export const $ = (s) => document.querySelector(s),
  esc = (s) =>
    String(s ?? '')
      .replaceAll('&', '&amp;')
      .replaceAll('"', '&quot;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
export const config = window.LOGOLAND || {}
export const icon = (id, size = 21) =>
  !id
    ? ''
    : `<svg class="ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${id === 'Play' ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[
        id
      ]
        .map(
          ([tag, atts]) =>
            '<' +
            tag +
            ' ' +
            Object.entries(atts)
              .map(([k, v]) => k + '="' + v + '"')
              .join(' ') +
            '/>',
        )
        .join('')}</svg>`
export function btn(action, label, ic = '', cls = '', attrs = '') {
  return `<button type="button" class="${cls}" data-do="${action}" aria-label="${esc(label)}" title="${esc(label)}" ${attrs}>${icon(ic)}<span>${esc(label)}</span></button>`
}
export const files = window.MAZE_FILES || {}
export const url = (name) => files[name] || 'assets/' + name
export const ref = (id, bw = false) => url(bw ? art[id].outline : art[id].file)
export const imgName = (id) =>
  typeof id === 'object' ? id.name : id < 0 ? 'Метка' : art[id].name
export const pic = (id, bw = false) =>
  typeof id === 'object' ? id.data : id < 0 ? '' : ref(id, bw)
export function thumb(id, size = 54) {
  return id === -1
    ? 'Метка'
    : `<img width="${size}" height="${size}" alt="${esc(imgName(id))}" src="${pic(id)}">`
}
let timer
export function toast(s) {
  const el = $('dialog[open] .notice') || $('#toast')
  el.textContent = s
  el.hidden = false
  clearTimeout(timer)
  timer = setTimeout(() => (el.hidden = true), 5200)
}
export function modal(title, body, cls = '', lock = false) {
  const d = $('dialog')
  d.className = cls
  d.innerHTML = `<header><h2>${esc(title)}</h2>${lock ? '' : btn('close', 'Закрыть', 'X', 'only')}</header><section>${body}</section><div class="notice" role="status" hidden></div>`
  d.oncancel = (e) => {
    if (lock) e.preventDefault()
  }
  if (!d.open) d.showModal()
  d.querySelector('section').scrollTop = 0
}
export const close = () => $('dialog').close()
export const markup =
  '<main></main><dialog></dialog><div id="toast" role="status" hidden></div>'
export const reduced = (p) =>
  p.still || matchMedia('(prefers-reduced-motion: reduce)').matches
export const modes = [
  'Обычный маршрут',
  'Назови картинку',
  'Различи звуки',
  'Прочитай',
  'Посчитай',
  'Собери по теме',
  'Своё задание',
]
export const rules = ['Проведи дорожку', 'Проведи героя']
export const isChoice = (p) => p.task === 2 || p.task === 5
export function stops(p, m) {
  let slots = [],
    at = new Map()
  if (p.task) {
    const branch = isChoice(p)
    m.path.slice(0, -1).forEach((id, k) => {
      const wrong = m.adj[id].filter(
        (v) => v !== m.path[k - 1] && v !== m.path[k + 1],
      )
      if (k < m.path.length - 2 && (!branch || wrong.length))
        slots.push([m.path[k + 1], wrong])
    })
    p.cards.forEach((card, j) => {
      if (j >= slots.length) return
      const [id, wrong] =
        slots[
          Math.floor(
            ((j + 0.5) * slots.length) / Math.min(slots.length, p.cards.length),
          )
        ]
      at.set(id, { card, j })
      if (branch) wrong.forEach((id) => at.set(id, { card, j, wrong: true }))
    })
  }
  return { at, capacity: slots.length }
}
export function shortage(p, m) {
  if (!p.task) return ''
  if (!p.cards.length) return 'Добавьте карточку или выберите обычный маршрут.'
  if (p.task === 4 && p.cards.some((c) => c.answers.length < 2))
    return 'Укажите варианты ответа в каждой карточке. Правильный ответ идёт первым.'
  const n = stops(p, m).capacity
  return n < p.cards.length
    ? 'Мест на пути: ' +
        n +
        '. Карточек: ' +
        p.cards.length +
        '. Увеличьте размер, смените лабиринт или сократите набор.'
    : ''
}
