export const shapes = [
  'Квадрат',
  'Прямоугольник',
  'Круг',
  'Сердце',
  'Звезда',
  'Ёлочка',
  'Облако',
]
export const levels = [
  'Очень легко',
  'Легко',
  'Средне',
  'Сложно',
  'Эксперт',
  'Своя',
]
export const sizes = [4, 6, 10, 15, 25]
export const tau = Math.PI * 2,
  minSize = [4, 4, 4, 9, 13, 11, 11]
export function dimensions(shape, n, h = n) {
  const w = Math.max(minSize[shape], n)
  return [w, shape === 1 ? h : shape === 6 ? Math.round(w * 0.73) : w]
}
export function random(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
function mask(s, x, y) {
  if (s === 3) {
    x *= 1.1
    y = -y * 1.1 + 0.1
    return (x * x + y * y - 1) ** 3 <= x * x * y ** 3
  }
  if (s === 4) {
    const a = Math.abs(
      ((Math.atan2(y, x) + Math.PI / 2 + tau + Math.PI / 5) % (tau / 5)) -
        Math.PI / 5,
    )
    return Math.hypot(x, y) < 1.09 / (Math.cos(a) + 1.54 * Math.sin(a))
  }
  if (s === 5)
    return (
      Math.abs(x) <
      (y > 0.66
        ? 0.21
        : y > 0.06
          ? 0.98 - (0.6 - y) * 0.82
          : y > -0.46
            ? 0.73 - (0.05 - y) * 0.85
            : 0.56 - (-0.45 - y) * 0.88)
    )
  if (s === 6)
    return [
      [-0.62, 0.27, 0.4, 0.6],
      [-0.28, -0.08, 0.43, 0.77],
      [0.14, -0.19, 0.47, 0.81],
      [0.55, 0.03, 0.36, 0.58],
      [0.7, 0.34, 0.33, 0.55],
      [0, 0.5, 0.82, 0.54],
    ].some(([a, b, c, d]) => ((x - a) / c) ** 2 + ((y - b) / d) ** 2 <= 1)
  return true
}
export const directions = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
]
export function geometry({ shape: s, w, h }) {
  const nodes = [],
    walls = [],
    ports = [],
    map = new Map(),
    rings = []
  function add(x, y, props = {}) {
    const id = nodes.length
    nodes.push({ id, x, y, near: [], ...props })
    return id
  }
  function wall(a, b, line, dir) {
    walls.push({ a, b, line })
    if (b !== undefined) {
      if (!nodes[a].near.includes(b)) {
        nodes[a].near.push(b)
        nodes[b].near.push(a)
      }
    } else if (dir) {
      ports.push({
        id: a,
        x: (line[0] + line[2]) / 2,
        y: (line[1] + line[3]) / 2,
        dir,
        wall: walls.length - 1,
      })
    }
  }
  let hit, point
  if (s === 2) {
    const count = Math.max(2, Math.round(w / 2)),
      r = count + 1.25
    w = h = r * 2
    point = (radius, a) => [r + radius * Math.cos(a), r + radius * Math.sin(a)]
    rings.push([add(r, r, { radius: 0, angle: 0 })])
    for (let i = 1; i <= count; i++) {
      const radius = i + 0.75,
        m = 8 * 2 ** Math.floor(Math.log2(radius / 1.45))
      const ring = Array.from({ length: m }, (_, j) => {
        const angle = ((j + 0.5) * tau) / m
        return add(...point(radius, angle), { angle, radius })
      })
      const prev = rings[i - 1]
      rings.push(ring)
      ring.forEach((id, j) => {
        const a = (j * tau) / m,
          b = ((j + 1) * tau) / m
        wall(id, ring[(j + m - 1) % m], [
          ...point(radius - 0.5, a),
          ...point(radius + 0.5, a),
        ])
        const arc = (t) => [...point(t, a), ...point(t, b), t]
        wall(id, prev[Math.floor((j * prev.length) / m)], arc(radius - 0.5))
        if (i === count) {
          wall(id, undefined, arc(r))
          const angle = (a + b) / 2,
            [x, y] = point(r, angle)
          ports.push({
            id,
            x,
            y,
            dir: [Math.cos(angle), Math.sin(angle)],
            wall: walls.length - 1,
          })
        }
      })
    }
    hit = (x, y) => {
      const ring =
        rings[Math.max(0, Math.floor(Math.hypot(x - r, y - r) - 0.25))]
      if (!ring) return
      return ring[
        Math.floor(
          (((Math.atan2(y - r, x - r) + tau) % tau) * ring.length) / tau,
        )
      ]
    }
  } else {
    const cells = new Set()
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++)
        if (mask(s, ((x + 0.5) * 2) / w - 1, ((y + 0.5) * 2) / h - 1))
          cells.add(y * 100 + x)
    // Keep the connected silhouette containing the centre.
    const q = [Math.floor(h / 2) * 100 + Math.floor(w / 2)],
      seen = new Set(q)
    for (const i of q)
      for (const j of [i + 1, i - 1, i + 100, i - 100])
        if (cells.has(j) && !seen.has(j)) {
          q.push(j)
          seen.add(j)
        }
    for (const i of [...seen].sort((a, b) => a - b))
      map.set(i, add((i % 100) + 0.5, Math.floor(i / 100) + 0.5))
    hit = (x, y) =>
      x >= 0 && y >= 0 && x < w && y < h
        ? map.get(Math.floor(y) * 100 + Math.floor(x))
        : undefined
    for (const { id, x, y } of nodes)
      for (const dir of directions) {
        const [dx, dy] = dir,
          b = hit(x + dx, y + dy)
        if (b !== undefined && id > b) continue
        const mx = x + dx * 0.5,
          my = y + dy * 0.5
        let exposed = true
        if (b === undefined)
          for (let k = 2; k <= Math.max(w, h); k++)
            if (hit(x + k * dx, y + k * dy) !== undefined) {
              exposed = false
              break
            }
        wall(
          id,
          b,
          [mx - dy * 0.5, my + dx * 0.5, mx + dy * 0.5, my - dx * 0.5],
          exposed ? dir : null,
        )
      }
  }
  return { nodes, walls, ports, w, h, hit, point, rings }
}
export function solve(adj, a, b) {
  const q = [a],
    prev = []
  prev[a] = -1
  for (const i of q)
    for (const j of adj[i])
      if (prev[j] === undefined) {
        prev[j] = i
        q.push(j)
      }
  if (q.length !== adj.length) throw Error('Есть недоступные клетки')
  const way = []
  for (let i = b; i !== -1; i = prev[i]) way.push(i)
  return way.reverse()
}
export function inspect(p, g = geometry(p)) {
  const { ports, nodes } = g,
    a = ports[p.start],
    b =
      p.end === -1 && p.shape === 2
        ? { id: 0, x: g.w / 2, y: g.h / 2, center: true }
        : ports[p.end]
  if (!a || !b || a.id === b.id || p.edges.length !== 2 * (nodes.length - 1))
    throw Error('Проверьте вход, выход и число проходов')
  const adj = nodes.map(() => [])
  for (let i = 0; i < p.edges.length; i += 2) {
    const x = p.edges[i],
      y = p.edges[i + 1]
    if (!nodes[x]?.near.includes(y) || adj[x].includes(y))
      throw Error('Недопустимый переход')
    adj[x].push(y)
    adj[y].push(x)
  }
  const path = solve(adj, a.id, b.id)
  return { ...g, a, b, adj, path }
}
export const isChoice = (p) => p.task === 2 || p.task === 5
export function slotsFor(p, m) {
  const slots = []
  for (let i = 0; i < m.path.length - 2; i++) {
    const id = m.path[i]
    const wrong = m.adj[id].filter(
      (v) => v !== m.path[i - 1] && v !== m.path[i + 1],
    )
    if (!isChoice(p) || (p.speech ? wrong.length === 1 : wrong.length))
      slots.push([m.path[i + 1], wrong])
  }
  return slots
}
// Respect manual ports. Only grow an automatic grid if reseeding does not suffice.
export function fitCards(p) {
  const n = p.task ? p.cards.length : 0
  if (!n) return p
  const capacity = (q) => slotsFor(q, inspect(q)).length
  if (capacity(p) >= n) return p
  let best = p,
    available = capacity(p)
  const fixed = p.fixedStart != null || p.fixedEnd != null
  for (let step = 0; step < 17; step++) {
    const extra = step < 3 ? 0 : Math.ceil((step - 2) ** 1.42)
    if (fixed && extra) break
    const [w, h] = dimensions(
      p.shape,
      Math.min(30, p.w + extra),
      Math.min(30, p.h + extra),
    )
    const attempt = generate(
      { ...p, w, h, level: extra ? 5 : p.level },
      (p.seed + 2654435761 * (step + 1)) >>> 0,
    )
    const k = capacity(attempt)
    if (k >= n) return attempt
    if (k > available) {
      best = attempt
      available = k
    }
  }
  return fixed ? best : p
}
export function generate(p, seed = Math.floor(Math.random() * 4294967296)) {
  const g = geometry(p),
    { nodes, ports, w, h } = g,
    rand = random(seed)
  function nearest(side) {
    const score = (t) =>
      Math.abs(t.y - h / 2) +
      Math.abs(t.x - side) * 0.4 +
      Math.abs(t.dir[1]) * 2 +
      (t.dir[0] * (side ? 1 : -1) < 0 ? 100 : 0)
    return ports.indexOf([...ports].sort((a, b) => score(a) - score(b))[0])
  }
  const start = p.fixedStart ?? nearest(0)
  let end = p.fixedEnd ?? (p.shape === 2 && p.center ? -1 : nearest(w))
  if (ports[start].id === ports[end]?.id) {
    if (p.fixedEnd != null)
      throw Error('Выберите другую точку. Вход и выход совпадают')
    end = nearest(w - ports[start].x > w / 2 ? w : 0)
  }
  const n = nodes.length
  let best,
    cost = Infinity
  for (let k = 0; k < 10; k++) {
    const active = [Math.floor(rand() * n)],
      seen = new Set(active),
      edges = []
    while (active.length) {
      const index =
        rand() <
        [1, 0.76, 0.08][isChoice(p) && p.cards?.length && k >= 5 ? 1 : p.branch]
          ? active.length - 1
          : Math.floor(rand() * active.length)
      const id = active[index],
        choices = nodes[id].near.filter((j) => !seen.has(j))
      if (!choices.length) {
        active.splice(index, 1)
        continue
      }
      const j = choices[Math.floor(rand() * choices.length)]
      active.push(j)
      seen.add(j)
      edges.push(id, j)
    }
    const candidate = { ...p, start, end, seed, edges, algorithm: 1 }
    const { path, adj } = inspect(candidate, g)
    const target = Math.min(
      n * 0.63,
      Math.sqrt(n) * [1.5, 2.25, 3.3, 4.6, 7, 3.2][p.level],
    )
    const forks = path
      .slice(0, -1)
      .filter((j, i) => adj[j].length > 2 || (!i && adj[j].length > 1)).length
    const leaves = adj.filter((a) => a.length === 1).length
    const missing =
      p.task && p.cards?.length
        ? Math.max(0, p.cards.length - slotsFor(p, { path, adj }).length)
        : 0
    const dif =
      missing * 10000 +
      Math.abs(path.length - target) +
      Math.abs(leaves - n * [0.1, 0.21, 0.32][p.branch]) * 0.18 +
      Math.max(0, Math.min(5, target / 3) - forks) * 2 +
      (path.length < Math.min(7, target) ? 20 : 0)
    if (dif < cost) {
      best = candidate
      cost = dif
    }
  }
  return best
}
