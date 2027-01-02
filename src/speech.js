import { prompts, pool, words, sounds } from './words.js'
import { card } from './project.js'
import { modal, thumb, icon, close, toast } from './shared.js'

const pairs = {
  Ш: 'С',
  С: 'Ш',
  Ж: 'З',
  З: 'Ж',
  Р: 'Л',
  Л: 'Р',
  К: 'Т',
  Т: 'К',
  Г: 'Д',
  Д: 'Г',
  Ч: 'Щ',
  Щ: 'Ч',
  Ц: 'С',
  Рь: 'Ль',
  Ль: 'Рь',
  Сь: 'Зь',
  Зь: 'Сь',
}
const positionLabels = ['Любая позиция', 'В начале', 'В середине', 'В конце']
const map = new Map(words.map((w) => [w.id, w]))
const options = (labels, value) =>
  labels
    .map((s) => `<option ${s === value ? 'selected' : ''}>${s}</option>`)
    .join('')
const shuffled = (arr) => {
  const copy = arr.slice()
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}
export function speech(p, apply, mode) {
  const paired = mode ?? p.task === 2
  const existing = p.cards.filter((c) => map.has(c.pic))
  const common = (key) =>
    sounds.find(
      (s) =>
        existing.length &&
        existing.every((c) => map.get(c[key])?.sounds.includes(s)),
    )
  const first = common('pic') || 'Ш'
  const second = p.speech?.other || common('other')
  const start = p.speech?.sound || first
  const other = second && second !== start ? second : pairs[start]
  modal(
    'Логопедическая копилка',
    `
 <div class="speech-tabs"><button id="single">Назови картинку</button><button id="dual">Различи звуки</button></div>
 <div class="speech-filters">
 <label>Ищем звук<select id="targetSound">${options(sounds, start)}</select></label>
 <label>Вторая группа<select id="otherSound">${options(sounds, other)}</select></label>
 <label>Позиция звука<select id="position">${options(positionLabels, positionLabels[p.speech?.position || 0])}</select></label>
 <label>Карточек<select id="quantity">${options(
   Array.from({ length: 20 }, (_, i) => i + 1),
   Math.min(existing.length || 6, 20),
 )}</select></label>
 </div>
 <details id="advanced"><summary>Исключить звуки и настроить показ</summary>
 <label><input id="plain" type="checkbox" ${p.speech?.plain ? 'checked' : ''}> Без стечения согласных</label>
 <small>Исключить из обеих групп</small>
 <div id="avoid">${sounds.map((s) => `<label><input type="checkbox" value="${s}" ${p.speech?.exclude.includes(s) ? 'checked' : ''}>${s}</label>`).join('')}</div>
 <label><input type="checkbox" id="cardPopup" ${p.cardPopup ? 'checked' : ''}> Открывать картинки при сборе</label>
 <div class="speech-filters">
 <label>Задание для ребёнка<select id="prompt">${options(prompts, prompts[p.speech?.prompt || 0])}</select></label>
 <label id="timerRow">Переход дальше<select id="timer">${options(['По кнопке', 'Через 2 секунды', 'Через 3 секунды', 'Через 5 секунд'], ['По кнопке', 'Через 2 секунды', 'Через 3 секунды', 'Через 5 секунд'][p.speech?.timer || 0])}</select></label>
 </div>
 <label id="labelRow"><input type="checkbox" id="labelWord" ${p.speech?.label ? 'checked' : ''}> Показывать слово под картинкой</label>
 <label id="freeMode"><input type="checkbox" id="free" ${p.speech?.free ? 'checked' : ''}> Разрешить заходить в тупики</label>
 </details>
 <div class="speech-tools"><b id="summary" aria-live="polite"></b><button id="shuffle">${icon('Shuffle', 18)} Перемешать</button></div>
 <div class="word-list" id="picked"></div>
 <details id="bank"><summary>Выбрать картинки вручную</summary>
 <div class="speech-tabs"><button id="pickA"></button><button id="pickB"></button></div>
 <button id="emptyGroup">Снять выбор в группе</button>
 <div class="word-grid" id="tiles"></div></details>
 ${mode === true ? '<button id="custom">Оставить свои карточки и настроить пары вручную</button>' : ''}
 <small class="credit">Смайлики <a href="assets/FLUENT-EMOJI.txt" target="_blank" rel="noopener">Microsoft Fluent Emoji · MIT</a> · Контуры <a href="https://openmoji.org/" target="_blank" rel="noopener">OpenMoji</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a></small>
 <div class="speech-bottom"><small id="note"></small><button class="primary" id="make"></button></div>
 `,
    'speech',
  )
  const el = (id) => document.getElementById(id)
  const popup = el('cardPopup')
  const updatePopup = () => {
    el('timerRow').hidden = el('labelRow').hidden = !popup.checked
  }
  popup.onchange = updatePopup
  updatePopup()
  let dual = paired,
    side = 0,
    pools = [],
    chosen = [[], []],
    pins = new Set(),
    limit
  const sound = () => el('targetSound').value
  const contrast = () => el('otherSound').value
  const pos = () => el('position').selectedIndex
  const exclude = () =>
    [...el('avoid').querySelectorAll('input:checked:not(:disabled)')].map(
      (x) => x.value,
    )
  const count = () => Number(el('quantity').value)
  function fill(reset = false, init = false) {
    if (reset) {
      pins.clear()
      side = 0
    }
    if (sound() === contrast()) el('otherSound').value = pairs[sound()]
    for (const option of el('otherSound').options)
      option.disabled = option.value === sound()
    for (const c of el('avoid').querySelectorAll('input')) {
      c.disabled = c.value === sound() || (dual && c.value === contrast())
      if (c.disabled) c.checked = false
    }
    const ex = exclude(),
      plain = el('plain').checked
    pools = [
      pool(sound(), pos(), dual ? [...ex, contrast()] : ex, plain),
      dual ? pool(contrast(), pos(), [...ex, sound()], plain) : [],
    ]
    limit = Math.min(pools[0].length, dual ? pools[1].length : Infinity, 20)
    const n = Math.min(limit, count())
    if (init)
      chosen = ['pic', 'other'].map((key) =>
        existing.map((c) => map.get(c[key])).filter(Boolean),
      )
    chosen = pools.map((items, k) => {
      const keep = chosen[k].filter(
        (w) => items.includes(w) && (pins.has(w.id) || init),
      )
      return [...new Set([...keep, ...shuffled(items)])].slice(0, n)
    })
    pins = new Set(
      chosen
        .flat()
        .filter((w) => pins.has(w.id))
        .map((w) => w.id),
    )
    render()
  }
  function tile(w, k) {
    const pinned = pins.has(w.id)
    return `<div class="word-chip">${thumb(w.id, 54)}<strong>${w.word}</strong>
   <button title="Закрепить" aria-label="Закрепить · ${w.word}" aria-pressed="${pinned}" data-pin="${w.id}">${icon('Star', 17)}</button>
   <button title="Заменить" aria-label="Заменить · ${w.word}" data-swap="${w.id}" ${pinned || pools[k].length === chosen[k].length ? 'disabled' : ''}>${icon('RefreshCw', 16)}</button></div>`
  }
  function renderBank() {
    el('pickA').textContent = 'На пути · ' + sound()
    el('pickB').textContent = 'В тупиках · ' + contrast()
    el('pickB').hidden = !dual
    el('pickA').setAttribute('aria-pressed', !side)
    el('pickB').setAttribute('aria-pressed', !!side)
    if (!el('bank').open) return
    el('tiles').innerHTML = pools[side]
      .map(
        (w) =>
          `<button data-word="${w.id}" aria-pressed="${chosen[side].includes(w)}">${thumb(w.id, 54)}${w.word}</button>`,
      )
      .join('')
  }
  function render() {
    el('single').setAttribute('aria-pressed', !dual)
    el('dual').setAttribute('aria-pressed', dual)
    el('otherSound').parentElement.hidden = el('freeMode').hidden = !dual
    el('summary').textContent = dual
      ? `На пути [${sound()}] · в тупиках [${contrast()}]`
      : `Со звуком [${sound()}] · найдено ${pools[0].length}`
    const n = chosen[0].length
    const mismatch = dual && n !== chosen[1].length
    el('picked').classList.toggle('paired', dual)
    el('picked').innerHTML = limit
      ? Array.from({ length: Math.max(n, chosen[1].length) }, (_, i) =>
          [0, 1]
            .slice(0, dual ? 2 : 1)
            .map((k) =>
              chosen[k][i]
                ? tile(chosen[k][i], k)
                : '<div class="empty">Выберите картинку</div>',
            )
            .join(''),
        ).join('')
      : '<div class="no-words">Нет подходящего набора. Выберите другую позицию или снимите ограничения.</div>'
    el('shuffle').disabled = !limit
    el('note').textContent = mismatch
      ? 'Выбрано ' + n + ' и ' + chosen[1].length + '. Выровняйте группы.'
      : limit < count()
        ? 'Доступно без повторов: ' + limit + '. Можно изменить позицию.'
        : p.cards.length
          ? 'Набор заменит текущие карточки. Действие можно отменить.'
          : 'Звёздочка закрепляет слово при перемешивании.'
    el('make').disabled = !n || mismatch
    el('make').textContent = 'Создать лабиринт · ' + n
    renderBank()
  }
  el('picked').onclick = (e) => {
    const b = e.target.closest('button')
    if (!b) return
    const w = map.get(Number(b.dataset.pin || b.dataset.swap))
    const k = chosen[0].includes(w) ? 0 : 1
    if (b.dataset.pin) pins.has(w.id) ? pins.delete(w.id) : pins.add(w.id)
    else
      chosen[k][chosen[k].indexOf(w)] = shuffled(
        pools[k].filter((v) => !chosen[k].includes(v)),
      )[0]
    render()
  }
  el('tiles').onclick = (e) => {
    const b = e.target.closest('button')
    if (!b) return
    const w = map.get(Number(b.dataset.word)),
      list = chosen[side]
    if (list.includes(w)) {
      list.splice(list.indexOf(w), 1)
      pins.delete(w.id)
    } else {
      if (list.length >= 20) return toast('В наборе может быть до 20 картинок')
      list.push(w)
      pins.add(w.id)
    }
    if (!dual || chosen[0].length === chosen[1].length)
      el('quantity').value = Math.max(1, chosen[0].length)
    render()
  }
  el('emptyGroup').onclick = () => {
    for (const w of chosen[side]) pins.delete(w.id)
    chosen[side] = []
    render()
  }
  el('bank').ontoggle = renderBank
  el('pickA').onclick = () => {
    side = 0
    renderBank()
  }
  el('pickB').onclick = () => {
    side = 1
    renderBank()
  }
  el('single').onclick = () => {
    if (dual) {
      dual = false
      fill(true)
    }
  }
  el('dual').onclick = () => {
    if (!dual) {
      dual = true
      fill(true)
    }
  }
  el('targetSound').onchange = () => {
    el('otherSound').value = pairs[sound()]
    fill(true)
  }
  for (const id of ['otherSound', 'position', 'avoid', 'plain'])
    el(id).onchange = () => fill(true)
  for (const id of ['quantity', 'shuffle'])
    el(id)[id === 'quantity' ? 'onchange' : 'onclick'] = () => fill()
  if (mode === true)
    el('custom').onclick = () => {
      close()
      apply({
        task: 2,
        speech: null,
        instruction: 'Выбери правильные картинки на развилках',
      })
    }
  el('make').onclick = () => {
    const settings = {
      sound: sound(),
      position: pos(),
      plain: el('plain').checked,
      other: dual ? contrast() : null,
      exclude: exclude(),
      label: el('labelWord').checked,
      free: dual && el('free').checked,
      timer: el('timer').selectedIndex,
      prompt: el('prompt').selectedIndex,
    }
    const cards = chosen[0].map((w, i) => ({
      ...card(w.word, w.id, dual ? chosen[1][i].word : ''),
      other: dual ? chosen[1][i].id : null,
    }))
    const cue =
      settings.prompt === 0
        ? 'Назови картинки со звуком [' + settings.sound + ']'
        : settings.prompt === 6
          ? 'Где слышишь звук [' + settings.sound + '] в каждом слове?'
          : prompts[settings.prompt] + ' · Звук [' + settings.sound + ']'
    close()
    apply({
      task: dual ? 2 : 1,
      cards,
      speech: settings,
      cardPopup: popup.checked,
      instruction: dual
        ? `Иди по картинкам со звуком [${sound()}]. Обходи картинки со звуком [${contrast()}].` +
          (!popup.checked && settings.prompt ? ' ' + cue.split(' · ')[0] : '')
        : cue,
    })
  }
  fill(true, true)
}
