import { credit, hasWords } from './catalog.js'
import { inspect, geometry, generate, dimensions } from './maze.js'
import { esc, pic, url, config, stops, isChoice } from './shared.js'
const pt = (...arr) => arr.map((n) => +n.toFixed(3)).join(' ')
const context = document.createElement('canvas').getContext('2d')
export function lines(str, max, size, weight) {
  context.font = weight + ' ' + size + 'px Nunito, sans-serif'
  const out = []
  for (const part of str.split('\n')) {
    let current = ''
    for (const word of part.split(' ')) {
      if (current && context.measureText(current + ' ' + word).width > max) {
        out.push(current)
        current = ''
      }
      if (current) current += ' '
      for (const letter of word) {
        if (context.measureText(current + letter).width > max) {
          out.push(current)
          current = ''
        }
        current += letter
      }
    }
    if (current) out.push(current)
  }
  return out
}
export function walls(m, xy, scale) {
  let d = ''
  for (const [i, { a, b, line }] of m.walls.entries()) {
    if (i === m.a.wall || i === m.b.wall || m.adj[a].includes(b)) continue
    const [x, y, u, v, r] = line
    d += 'M' + pt(...xy(x, y))
    if (!r) d += 'L' + pt(...xy(u, v))
    else {
      const cx = m.w / 2,
        t = (Math.tan(Math.asin(Math.hypot(x - u, y - v) / 2 / r) / 2) * 4) / 3
      d +=
        'C' +
        pt(
          ...xy(x - (y - cx) * t, y + (x - cx) * t),
          ...xy(u + (v - cx) * t, v - (u - cx) * t),
          ...xy(u, v),
        )
    }
  }
  return d
}
const miniCache = []
export function mini(i) {
  if (!miniCache[i]) {
    const [w, h] = dimensions(i, i === 1 ? 7 : 5, 4)
    const m = inspect(generate({ shape: i, w, h, level: 1, branch: 1 }, 14))
    miniCache[i] =
      `<svg viewBox="-.4 -.4 ${m.w + 0.8} ${m.h + 0.8}" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="${Math.max(m.w, m.h) * 0.044}" stroke-linecap="round" d="${walls(m, (x, y) => [x, y], 1)}"/></svg>`
  }
  return miniCache[i]
}
export function pathPoints(m, ids) {
  const points = []
  ids.forEach((id, k) => {
    const n = m.nodes[id],
      last = m.nodes[ids[k - 1]]
    if (last && m.point && last.radius && n.radius) {
      let delta = Math.atan2(
        Math.sin(n.angle - last.angle),
        Math.cos(n.angle - last.angle),
      )
      const r =
        n.radius === last.radius ? n.radius : Math.min(last.radius, n.radius)
      if (last.radius > r) points.push(m.point(r, last.angle))
      for (let i = 1; i <= 12; i++)
        points.push(m.point(r, last.angle + (delta * i) / 12))
    }
    points.push([n.x, n.y])
  })
  return points
}
// Use a single coordinate space for the editor, A4 preview and exports.
export function paperSize(land) {
  const W = 1200
  return { W, H: Math.round(W * (land ? 210 / 297 : 297 / 210)) }
}
export function pageBrand(W, H, bw, playing = false) {
  const inset = playing ? 18 : Math.ceil(W / (H > W ? 21 : 29.7)) + 4
  const height = playing ? (W < 900 ? 67 : 82) : 94
  const width = Math.round(height * 0.87)
  const label = esc(config.brand || 'ЛогоЛенд')
  // A faint edge follows the transparent silhouette and keeps the lettering legible.
  const contrast = bw
    ? 'grayscale(1)'
    : 'drop-shadow(0 0 1.5px #fffffff0) drop-shadow(0 0 1px #fffffff0)'
  const graphic = config.logo
    ? `<image class="brand-mark" x="${inset}" y="${inset}" width="${width}" height="${height}" preserveAspectRatio="xMidYMid meet" href="${esc(config.logo)}" style="filter:${contrast}"/>`
    : `<text x="${inset}" y="${inset + height / 2}" font-weight="900" font-size="16">${label}</text>`
  return {
    inset,
    height,
    width,
    html: `<g role="img" aria-label="${label}">${graphic}</g>`,
  }
}
export function render(p, o = {}) {
  const m = o.model || inspect(p),
    print = !o.game,
    bw = p.bw || o.style === 2,
    blank = bw || o.style === 1
  const { W, H } = print
    ? paperSize(o.land ?? p.land ?? true)
    : { W: o.W || 1200, H: o.H || 760 }
  const screenGame = !print,
    mobile = W < 900,
    portrait = H > W * 1.25
  const logo = pageBrand(W, H, bw, screenGame)
  const padding = logo.inset
  const textInset = padding + logo.width + 23
  const color = bw ? '#000000' : '#22344a',
    wallColor = bw ? '#000000' : p.wall
  const text = (x, y, v, size, weight = 700, c = color, anchor = 'middle') =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${c}" font-size="${size}" font-weight="${weight}">${esc(v)}</text>`
  const image = (x, y, w, h, src, attr = '') =>
    `<image x="${x}" y="${y}" width="${w}" height="${h}" href="${esc(src)}" ${attr}/>`
  let bg = '',
    head = '',
    under = '',
    route = '',
    top = '',
    overlay = ''
  if (!blank) {
    const opacity = (p.intensity / 100) * (1 - p.light / 100)
    if (p.bg >= 0)
      bg = image(
        0,
        0,
        W,
        H,
        url('scene' + p.bg + (H > W ? '-tall' : '') + '.svg'),
        `preserveAspectRatio="none" opacity="${opacity}"`,
      )
    if (p.bg === -2)
      bg = `<rect width="100%" height="100%" fill="${p.paper}" opacity="${opacity}"/>`
    if (p.bg === -3 && p.background)
      bg = image(
        0,
        0,
        W,
        H,
        p.background.data,
        `opacity="${opacity}" preserveAspectRatio="xMidYMid ${p.cover ? 'slice' : 'meet'}"`,
      )
  }
  let y = print ? padding : 18
  if (print && (o.name || o.date)) {
    if (o.name)
      head += text(
        textInset,
        y + 24,
        'Имя _____________________',
        24,
        600,
        color,
        'start',
      )
    if (o.date)
      head += text(
        W - textInset,
        y + 24,
        'Дата ______________',
        24,
        600,
        color,
        'end',
      )
    y += 60
  }
  const write = (v, size, weight) => {
    let rows = lines(v, W - 2 * textInset, size, weight)
    if (rows.length > 1 && size > 30) {
      size -= 6
      rows = lines(v, W - 2 * textInset, size, weight)
    }
    rows.forEach((row) => {
      head += text(W / 2, y + size, row, size, weight)
      y += size * 1.22
    })
  }
  if (o.answer && o.solution) write('Решение', 30, 900)
  else if (print && o.answer) y += 36.6
  const compact =
    (!o.print || !print) && (p.title.length > 60 || p.instruction.length > 135)
  write(p.title, compact ? (mobile ? 30 : 36) : mobile ? 43 : 46, 900)
  y += 6
  write(p.instruction, compact ? (mobile ? 22 : 24) : mobile ? 30 : 27, 650)
  y = Math.max(y, padding + logo.height) + (print ? 30 : 24)
  const bottom = H - (print ? padding + 22 : mobile ? 52 : 58)
  const sidePort = [m.a, m.b].some((t) => !t.center && Math.abs(t.dir[0]) > 0.7)
  const north = [m.a, m.b].some((t) => !t.center && t.dir[1] < -0.7),
    south = [m.a, m.b].some((t) => !t.center && t.dir[1] > 0.7)
  const room = bottom - y
  const margin = Math.min(mobile ? 124 : portrait ? 190 : 239, room * 0.42),
    v = Math.min(room * 0.19, 144)
  const scale = Math.max(
    1,
    Math.min(
      (W - 2 * padding - (sidePort ? margin * 2 : 0)) / m.w,
      (room - v * (north + south)) / m.h,
    ),
  )
  const left = (W - m.w * scale) / 2,
    topY = y + v * north + (room - v * (north + south) - scale * m.h) / 2
  const xy = (x, y) => [left + x * scale, topY + y * scale],
    coord = (id) => xy(m.nodes[id].x, m.nodes[id].y)
  const stroke = Math.max(1.4, (scale * p.thick) / 100)
  const line = (d, c, w, dash = false, round = true) =>
    `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="${round ? 'round' : 'square'}" stroke-linejoin="round" ${dash ? 'stroke-dasharray="' + w * 1.3 + ' ' + w * 1.55 + '"' : ''}/>`
  const white = p.tint && !blank ? 0.91 : 1
  if (p.shape === 2)
    under = `<circle cx="${left + (m.w * scale) / 2}" cy="${topY + (m.h * scale) / 2}" r="${(m.w * scale) / 2}" fill="white" opacity="${white}"/>`
  else
    under = `<path fill="white" opacity="${white}" d="${m.nodes
      .map((n) => {
        let [x, y] = xy(n.x - 0.5, n.y - 0.5)
        return (
          'M' +
          pt(x - 0.35, y - 0.35) +
          'h' +
          (scale + 0.7) +
          'v' +
          (scale + 0.7) +
          'h-' +
          (scale + 0.7) +
          'Z'
        )
      })
      .join('')}"/>`
  const dot = (x, y, r, c, attr = '') =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${attr}/>`
  function trail(ids, c, w, dash = false, extend = false) {
    let pts = pathPoints(m, ids).map((v) => xy(...v))
    if (extend) {
      pts.unshift(xy(m.a.x, m.a.y))
      if (ids.at(-1) === m.b.id && !m.b.center) pts.push(xy(m.b.x, m.b.y))
    }
    return line('M' + pts.map((v) => pt(...v)).join('L'), c, w, dash)
  }
  const game = o.game,
    track = game?.track
  if (o.solution || track?.length > 1)
    route += trail(
      o.solution ? m.path : track,
      bw ? '#000000' : p.pen,
      scale * 0.16,
      bw,
      true,
    )
  if (game?.hint != null)
    route +=
      trail([track.at(-1), game.hint], '#ed9300', scale * 0.23, true) +
      dot(...coord(game.hint), scale * 0.18, '#ffb52e')
  const barriers = line(walls(m, xy, scale), wallColor, stroke, false, p.round)
  const { at } = stops(p, m)
  for (const [id, { card, j, wrong }] of at) {
    const [x, y] = coord(id)
    if (game?.done.has(j) && (!wrong || p.cardPopup)) continue
    const symbol = wrong ? card.other : card.pic
    const label = wrong ? card.extra : card.text
    const size = scale * (symbol >= 29 ? 0.92 : 0.72)
    if (symbol != null && symbol !== -1 && (!o.numbers || isChoice(p)))
      top += image(
        x - size / 2,
        y - size / 2,
        size,
        size,
        pic(symbol, bw),
        bw ? 'style="filter:grayscale(1)"' : '',
      )
    else if (isChoice(p))
      top += text(
        x,
        y + size * 0.13,
        label,
        Math.min(size * 0.45, (size * 1.6) / Math.max(label.length, 1)),
        900,
      )
    else
      top +=
        dot(
          x,
          y,
          size * 0.41,
          bw ? 'white' : '#ffe39b',
          'stroke="' + color + '" stroke-width="1.3"',
        ) + text(x, y + size * 0.16, j + 1, size * 0.48, 900)
  }
  const positions = []
  function marker(port, id, which) {
    const [x, y] = xy(port.x, port.y),
      isStart = which === 0
    const [dx, dy] = port.dir || [0, 0],
      hor = Math.abs(dx) > 0.7
    const gap = Math.min(scale * 0.64, hor ? margin * 0.25 : v * 0.24)
    let size = port.center
      ? scale * 1.94
      : Math.min((hor ? margin : v) * 0.71, scale * 3.8)
    if (!port.center)
      size = Math.max(size, Math.min(70, margin * 0.63, v * 0.7))
    const clamp = (val, max) =>
      Math.min(max - padding - size * 0.5, Math.max(padding + size * 0.5, val))
    let cx = port.center
      ? x
      : clamp(x + (hor ? Math.sign(dx) * (gap + size * 0.59) : 0), W)
    let cy = port.center
      ? y
      : clamp(y + (hor ? 0 : Math.sign(dy) * (gap + size * 0.59)), H)
    if (p.shape >= 3 && !port.center) {
      if (hor)
        cx =
          dx < 0 ? left - gap - size / 2 : left + m.w * scale + gap + size / 2
      else
        cy =
          dy < 0 ? topY - gap - size / 2 : topY + m.h * scale + gap + size / 2
    }
    if (!port.center && p.shape === 2) {
      // Keep the whole picture outside the circular contour.
      if (hor)
        cx = clamp(
          dx < 0 ? left - gap - size / 2 : left + m.w * scale + gap + size / 2,
          W,
        )
      else
        cy = clamp(
          dy < 0 ? topY - gap - size / 2 : topY + m.h * scale + gap + size / 2,
          H,
        )
    }
    const prev = positions[0]
    if (
      prev &&
      Math.hypot(cx - prev.cx, cy - prev.cy) < size * 0.98 &&
      !port.center
    ) {
      if (hor) cy = clamp(prev.cy + size * (cy > prev.cy ? 1 : -1), H)
      else cx = clamp(prev.cx + size * (cx > prev.cx ? 1 : -1), W)
    }
    positions.push({ cx, cy, size })
    if (game && isStart && p.mode === 1) return
    if (!port.center && !o.select) {
      let ux = hor ? Math.sign(dx) : 0,
        uy = hor ? 0 : Math.sign(dy)
      const len = Math.max(8, Math.min(gap * 0.77, scale * 0.67)),
        d = isStart ? -1 : 1
      const ax = x + ux * (stroke * 0.6 + len * (isStart ? 0.24 : 1.24)),
        ay = y + uy * (stroke * 0.6 + len * (isStart ? 0.24 : 1.24))
      const bx = ax - ux * len * d,
        by = ay - uy * len * d
      const c = bw ? 'black' : '#eb7953'
      const far = Math.hypot(cx - x, cy - y) - size * 0.54
      if (far > len * 1.9 || Math.abs(hor ? cy - y : cx - x) > size * 0.4) {
        const tx = hor ? cx - ux * size * 0.49 : cx,
          ty = hor ? cy : cy - uy * size * 0.49
        top += line(
          'M' + pt(tx, ty) + 'L' + pt(x + ux * len * 1.1, y + uy * len * 1.1),
          c,
          Math.max(1.8, len * 0.09),
          true,
        )
      }
      top += line(
        'M' +
          pt(bx, by) +
          'L' +
          pt(ax, ay) +
          'M' +
          pt((ax + bx) / 2 - uy * len * 0.42, (ay + by) / 2 + ux * len * 0.42) +
          'L' +
          pt(ax, ay) +
          'L' +
          pt((ax + bx) / 2 + uy * len * 0.42, (ay + by) / 2 - ux * len * 0.42),
        c,
        len * 0.17,
      )
    }
    if (bw && typeof id === 'object' && p.gray === 1) id = -1
    const custom = bw && typeof id === 'object',
      src = (custom && p[isStart ? 'heroLine' : 'goalLine']) || id
    if (id === -1)
      top += text(
        cx,
        cy + size * 0.07,
        isStart ? 'Старт' : 'Финиш',
        size * 0.205,
        900,
      )
    else
      top += image(
        cx - size / 2,
        cy - size / 2,
        size,
        size,
        pic(src, bw),
        `class="marker" ${custom ? 'style="filter:grayscale(1)"' : ''}`,
      )
  }
  marker(m.a, p.hero, 0)
  marker(m.b, p.goal, 1)
  if (game) {
    const [x, y] = coord(track.at(-1)),
      r = scale * 0.38
    top += '<g id="token" style="transform:translate(' + x + 'px,' + y + 'px)">'
    top +=
      p.mode && p.hero !== -1
        ? dot(0, 0, r * 1.1, '#fff6d3') +
          image(-r, -r, r * 2, r * 2, pic(p.hero, bw))
        : dot(0, 0, r * 0.56, p.pen, 'stroke="white" stroke-width="2"')
    top += '</g>'
  }
  if (o.select)
    m.ports.forEach(({ x, y, id }, i) => {
      if (id === (o.select === 'start' ? m.b.id : m.a.id)) return
      overlay += dot(
        ...xy(x, y),
        Math.min(15, scale * 0.32),
        '#106b64',
        `stroke="white" stroke-width="2" tabindex="0" role="button" aria-label="Точка ${i + 1}" data-do="port:${i}"`,
      )
    })

  if (bw && hasWords(p))
    head += text(
      W - padding,
      H - padding + 2,
      credit,
      11,
      700,
      '#475569',
      'end',
    )
  const svg = (body) =>
    `<svg class="sheet" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="Nunito, sans-serif">${body}</svg>`
  const back = '<rect width="100%" height="100%" fill="white"/>' + bg + under
  return {
    html: svg(back + head + route + barriers + top + logo.html + overlay),
    base: svg(back),
    front: svg(top + logo.html),
    vector: svg(head + route + barriers),
    W,
    H,
    m,
    scale,
    xy,
    coord,
    left,
    topY,
    positions,
    overflow: room < H * 0.43,
  }
}
