import { $, btn, esc, modal, toast } from './shared.js'
function dimensions(buffer) {
  const d = new DataView(buffer),
    s = (i) => String.fromCharCode(...new Uint8Array(buffer, i, 4))
  if (d.getUint32(0) === 0x89504e47) return [d.getUint32(16), d.getUint32(20)]
  if (s(0) === 'RIFF' && s(8) === 'WEBP') {
    if (s(12) === 'VP8X')
      return [
        1 + (d.getUint32(24, true) & 0xffffff),
        1 + (d.getUint32(27, true) & 0xffffff),
      ]
    if (s(12) === 'VP8L') {
      let v = d.getUint32(21, true)
      return [1 + (v & 16383), 1 + ((v >>> 14) & 16383)]
    }
    if (s(12) === 'VP8 ')
      return [d.getUint16(26, true) & 16383, d.getUint16(28, true) & 16383]
  }
  if (d.getUint16(0) === 0xffd8)
    for (let i = 2; i < buffer.byteLength - 8;) {
      const id = d.getUint8(i + 1)
      if (id === 255) {
        i++
        continue
      }
      if (id >= 192 && id <= 207 && ![196, 200, 204].includes(id))
        return [d.getUint16(i + 7), d.getUint16(i + 5)]
      const len = d.getUint16(i + 2)
      if (len < 2) break
      i += 2 + len
    }
  throw Error()
}
function removeBackground(c, color, level) {
  const w = c.width,
    h = c.height,
    ctx = c.getContext('2d'),
    pixels = ctx.getImageData(0, 0, w, h),
    a = pixels.data,
    seen = new Uint8Array(w * h),
    q = new Uint32Array(w * h)
  let n = 0
  function add(i) {
    if (seen[i]) return
    seen[i] = 1
    const j = i * 4
    if (
      !a[j + 3] ||
      Math.max(
        Math.abs(a[j] - color[0]),
        Math.abs(a[j + 1] - color[1]),
        Math.abs(a[j + 2] - color[2]),
      ) <= level
    ) {
      q[n++] = i
      a[j + 3] = 0
    }
  }
  for (let x = 0; x < w; x++) {
    add(x)
    add(x + w * (h - 1))
  }
  for (let y = 0; y < h; y++) {
    add(y * w)
    add(y * w + w - 1)
  }
  for (let j = 0; j < n; j++) {
    const i = q[j]
    if (i % w) add(i - 1)
    if (i % w < w - 1) add(i + 1)
    if (i >= w) add(i - w)
    if (i < w * (h - 1)) add(i + w)
  }
  ctx.putImageData(pixels, 0, 0)
}
export async function upload(key, file, done) {
  if (!file) {
    const f = document.createElement('input')
    f.type = 'file'
    f.accept = 'image/png,image/jpeg,image/webp'
    f.onchange = () => {
      if (f.files[0]) upload(key, f.files[0], done)
    }
    f.click()
    return
  }
  if (
    !['image/png', 'image/jpeg', 'image/webp'].includes(file.type) ||
    file.size > 10485760
  )
    return toast('Выберите PNG, JPEG или WebP до 10 МБ.')
  let im
  try {
    const [w, h] = dimensions(await file.arrayBuffer())
    if (!w || !h || w * h > 24000000)
      return toast('Слишком большая картинка. Допустимо до 24 мегапикселей.')
    im = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    return toast('Не удалось прочитать картинку. Выберите другой файл.')
  }
  const bg = key === 'background',
    max = bg ? 3508 : 1600
  let rot = 0,
    flip = false,
    crop = bg,
    dx = 0,
    dy = 0,
    color = [255, 255, 255],
    pick = false,
    last
  modal(
    'Настройка картинки',
    `<canvas id="crop" aria-label="Перетащите картинку для перемещения"></canvas><label>Название<input id="filename" maxlength="100" value="${esc(file.name.replace(/\.[^.]+$/, ''))}"></label><div class="row edittools">${['Вписать', bg ? 'Заполнить' : 'Обрезать', 'Отразить', 'Повернуть', 'Сбросить'].map((s, j) => btn('image' + j, s)).join('')}</div>
 <label>Размер<input id="size" type="range" min="30" max="300" value="100"></label>
 <label><input id="remove" type="checkbox"> Убрать однотонный фон</label><div id="picker" hidden>${btn('eyedrop', 'Пипетка')} <span id="sample"></span><label>Допуск<input id="threshold" type="range" min="0" max="135" value="30"></label><small>Нажмите пипетку и выберите цвет на картинке. Для сложного фона снимите флажок.</small></div>
 <label><input type="radio" name="save" checked> Только для этой работы</label><label><input type="radio" name="save" id="remember"> Сохранить в моих загрузках на этом устройстве</label>
 <div class="row">${btn('close', 'Отмена')}${btn('ready', 'Готово', 'Check', 'primary')}</div>`,
  )
  const c = $('#crop')
  function draw(canvas, limit) {
    const ratio = bg ? 1200 / 760 : 1,
      sw = rot % 2 ? im.height : im.width,
      sh = rot % 2 ? im.width : im.height
    const factor =
      ((crop ? Math.max : Math.min)(1 / sw, 1 / ratio / sh) *
        $('#size').value) /
      100
    const width = Math.round(Math.min(limit, 1 / factor))
    canvas.width = Math.max(width, 1)
    canvas.height = Math.max(1, Math.round(width / ratio))
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    ctx.imageSmoothingQuality = 'high'
    ctx.translate(canvas.width * (0.5 + dx), canvas.height * (0.5 + dy))
    ctx.scale((flip ? -1 : 1) * factor * width, factor * width)
    ctx.rotate((rot * Math.PI) / 2)
    ctx.drawImage(im, -im.width / 2, -im.height / 2)
    if ($('#remove').checked && !pick)
      removeBackground(canvas, color, +$('#threshold').value)
  }
  function paint() {
    $('#picker').hidden = !$('#remove').checked
    $('#sample').style.background = 'rgb(' + color.slice(0, 3).join(',') + ')'
    c.style.cursor = pick ? 'crosshair' : 'move'
    draw(c, 620)
  }
  c.onpointerdown = (e) => {
    c.setPointerCapture(e.pointerId)
    if (pick) {
      color = [
        ...c
          .getContext('2d')
          .getImageData(
            (e.offsetX * c.width) / c.clientWidth,
            (e.offsetY * c.height) / c.clientHeight,
            1,
            1,
          ).data,
      ]
      pick = false
      paint()
    } else last = [e.clientX, e.clientY]
  }
  c.onpointermove = (e) => {
    if (last) {
      dx += (e.clientX - last[0]) / c.clientWidth
      dy += (e.clientY - last[1]) / c.clientHeight
      last = [e.clientX, e.clientY]
      paint()
    }
  }
  c.onlostpointercapture = () => (last = null)
  $('.edittools').onclick = (e) => {
    const a = e.target.closest('button')?.dataset.do
    if (a === 'image2') flip = !flip
    if (a === 'image3') rot = (rot + 1) % 4
    if (['image0', 'image1', 'image4'].includes(a)) {
      dx = dy = 0
      crop = a === 'image1' || (a === 'image4' && bg)
      $('#size').value = 100
    }
    if (a === 'image4') {
      rot = 0
      flip = pick = false
      $('#remove').checked = false
    }
    paint()
  }
  for (const id of ['size', 'threshold', 'remove'])
    $('#' + id).oninput = () => {
      pick = false
      paint()
    }
  $('[data-do=eyedrop]').onclick = () => {
    pick = true
    paint()
  }
  $('[data-do=ready]').onclick = () => {
    pick = false
    const a = document.createElement('canvas')
    draw(a, max)
    const data = a.toDataURL('image/webp', 0.95)
    im.close()
    done(
      { data, name: $('#filename').value.trim() || 'Моя картинка' },
      $('#remember').checked,
    )
  }
  paint()
}
