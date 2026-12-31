import {
  generate,
  inspect,
  dimensions,
  shapes,
  sizes,
  geometry,
} from '../src/maze.js'
import assert from 'node:assert/strict'
let count = 0
for (const shape of shapes.keys())
  for (let level = 0; level <= 5; level++) {
    for (let seed = 0; seed < 100; seed++) {
      const [w, h] = dimensions(
        shape,
        sizes[level] ?? (seed % 27) + 4,
        shape === 1 ? 4 + ((seed * 7) % 27) : undefined,
      )
      const params = {
        shape,
        w,
        h,
        level,
        branch: seed % 3,
        center: !!(seed % 2),
      }
      try {
        const p = generate(params, seed),
          m = inspect(p)
        assert(
          m.path.length > 1 && m.path[0] === m.a.id && m.path.at(-1) === m.b.id,
        )
        assert.equal(m.adj.flat().length, (m.nodes.length - 1) * 2)
        for (const node of m.nodes) {
          assert.equal(m.hit(node.x, node.y), node.id)
          for (const i of m.adj[node.id]) assert(m.adj[i].includes(node.id))
        }
        assert.equal(
          m.walls.filter((v, i) => i === m.a.wall || i === m.b.wall).length,
          m.b.center ? 1 : 2,
        )
        if (shape === 2)
          for (const ring of m.rings.slice(1))
            assert(m.nodes[ring[0]].near.includes(ring.at(-1)))
        count++
      } catch (e) {
        console.log(params, seed)
        throw e
      }
    }
    console.log(shapes[shape], level, count)
  }
