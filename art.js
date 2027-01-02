import fs from 'node:fs'
import { art, scenes } from './src/catalog.js'
import { random } from './src/maze.js'
const write = (name, s) => fs.writeFileSync('assets/' + name, s)
const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('')
const colors = {
  gold: 'fff294 ffb82e e87917',
  red: 'ffab6a fa583c cc2931',
  blue: '9decff 51b9e7 3875bc',
  navy: '7587ae 445579 26345a',
  white: 'ffffff fffbf0 e2d9d0',
  pink: 'ffc9c0 ff9892 e96f75',
  cream: 'fff7db ffdda9 e99862',
  brown: 'bf7943 90432b 5d281f',
  tan: 'f7c178 d88644 a54e23',
  mint: 'd4ef7d 7ac45a 34854e',
  teal: 'abefd1 3bbba2 197678',
  gray: 'dce0ee a8b3c6 737699',
  purple: 'dab0ff a77ad9 7049a7',
  ink: '59434a 302232 201729',
  orange: 'ffce73 ff8b2e da4e16',
}
let bw = false
const fill = (c) =>
  c === 'none'
    ? 'none'
    : bw
      ? c === 'ink'
        ? '#161616'
        : 'white'
      : colors[c]
        ? 'url(#' + c + ')'
        : c
const e = (x, y, r, t = r, c = 'white', rot = 0) =>
  `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${t}" fill="${fill(c)}" transform="rotate(${rot} ${x} ${y})"/>`
const p = (d, c = 'none', s = '', w = 2) =>
  `<path d="${d}" fill="${fill(c)}" ${s ? 'stroke="' + (bw ? 'black' : s) + '" stroke-width="' + w + '"' : ''}/>`
const group = (transform, v) => `<g transform="${transform}">${v}</g>`
const spot = (x, y, r, c) => e(x, y, r, r, c)
const defs =
  '<defs>' +
  Object.entries(colors)
    .map(
      ([id, c]) =>
        `<radialGradient id="${id}" cx=".33" cy=".2" r=".83">${c
          .split(' ')
          .map(
            (v, i) =>
              '<stop offset="' +
              [0, 0.62, 1][i] +
              '" stop-color="#' +
              v +
              '"/>',
          )
          .join('')}</radialGradient>`,
    )
    .join('') +
  '</defs>'
const eye = (x, y, r = 4) =>
  e(x, y, r, r * 1.24, 'ink') +
  spot(x - r * 0.28, y - r * 0.44, r * 0.33, '#fff')
const face = (x = 50, y = 49) =>
  eye(x - 15, y) +
  eye(x + 15, y) +
  e(x - 22, y + 8, 5, 3, 'pink') +
  e(x + 22, y + 8, 5, 3, 'pink') +
  p('M' + (x - 6) + ' ' + (y + 8) + 'q6 8 12 0', '', '#492632', 2.3)
function picture(i) {
  const foot = (c = 'tan') => e(32, 89, 12, 7, c, -12) + e(68, 89, 12, 7, c, 12)
  const flower = (x, y, r) =>
    seq(7, (j) =>
      group(
        'rotate(' + (j * 360) / 7 + ' ' + x + ' ' + y + ')',
        e(x, y - r * 0.52, r * 0.33, r * 0.5, 'white'),
      ),
    ) + spot(x, y, r * 0.4, 'gold')
  if (!i)
    return (
      p(
        'M9 78Q-1 68 7 56L2 55Q3 42 13 37L8 33Q13 22 26 21L23 14Q37 8 45 15L49 8Q62 9 67 21L74 18Q81 28 78 42L83 55Q83 86 48 88Q26 91 9 78',
        'brown',
      ) +
      [
        [13, 51],
        [19, 35],
        [33, 24],
        [46, 32],
        [11, 66],
        [24, 52],
        [31, 41],
        [56, 23],
        [20, 70],
      ]
        .map(([x, y]) => e(x, y, 2, 5, '#d7894c', 31))
        .join('') +
      e(29, 85, 10, 6, 'tan') +
      e(62, 85, 10, 6, 'tan') +
      p(
        'M32 72C27 55 47 31 61 31Q74 29 81 44Q84 51 94 51C97 75 63 88 43 82Q35 81 32 72',
        'cream',
      ) +
      e(43, 42, 10, 11, 'tan', -33) +
      e(43, 43, 6, 7, 'pink', -33) +
      e(88, 52, 2, 2, 'cream') +
      eye(69, 47, 4.7) +
      e(59, 57, 7, 4.4, 'pink') +
      p('M72 59Q76 66 82 60', 'none', '#542f28', 2.1) +
      eye(92, 50, 6) +
      e(52, 74, 6, 9, 'tan', -40) +
      p('M41 17Q24 15 27 2Q43 2 41 17', 'mint') +
      p('M41 17Q45 2 59 5Q57 18 41 17', 'mint')
    )
  if (i <= 5) {
    const c = ['', 'white', 'orange', 'tan', 'gold', 'gray'][i]
    const ears = (side) =>
      group(
        side ? 'translate(100 0) scale(-1 1)' : '',
        [
          '',
          e(33, 25, 11, 24, 'white', -12) + e(33, 24, 5, 17, 'pink', -12),
          p('M18 37Q13 20 22 6L38 29', 'orange') + e(25, 25, 5, 9, 'pink', -24),
          e(17, 46, 12, 23, 'brown', 13),
          p('M17 38L17 10Q19 4 40 26', 'gold') +
            p('M22 29L22 17L34 27', 'pink'),
          spot(23, 27, 20, c) + spot(23, 27, 14, 'pink'),
        ][i],
      )
    return (
      (i === 2
        ? p('M62 85C121 73 99 2 72 12Q50 22 79 36Q93 49 62 59', 'orange')
        : '') +
      ears(0) +
      ears(1) +
      e(50, 72, 24, 22, c) +
      foot(c) +
      e(50, 75, 16, 16, 'white') +
      e(50, 48, 34, 28, c) +
      (i === 3
        ? e(34, 43, 12, 16, 'brown')
        : i === 4
          ? p('M45 21L50 32L56 21', 'tan')
          : '') +
      e(50, 58, 16, 12, 'white') +
      face(50, 48) +
      e(50, 53, 4, 3, i === 3 ? 'ink' : 'pink') +
      e(29, 74, 6, 10, c, -33) +
      e(71, 74, 6, 10, c, 33)
    )
  }
  return {
    6:
      e(24, 29, 15, 25, 'blue', -38) +
      e(76, 29, 15, 25, 'blue', 38) +
      e(50, 66, 27, 28, 'gold') +
      p('M24 71Q50 82 76 71L72 82Q50 91 28 82', 'ink') +
      p('M39 27L27 10M61 27L73 10', 'none', '#493852', 3) +
      spot(27, 9, 5, 'ink') +
      spot(73, 9, 5, 'ink') +
      e(50, 41, 29, 25, 'gold') +
      face(50, 39),
    7:
      foot('mint') +
      e(39, 57, 36, 28, 'teal') +
      p('M13 54L26 37L46 42L51 60L32 68Z', 'mint') +
      e(40, 73, 37, 8, 'cream') +
      spot(76, 45, 21, 'mint') +
      eye(82, 40) +
      e(73, 49, 5, 3, 'pink') +
      p('M82 52q5 6 10 0', 'none', '#365343'),
    8:
      foot('orange') +
      e(50, 50, 37, 44, 'navy') +
      e(50, 60, 28, 30, 'white') +
      e(36, 44, 16, 21, 'white') +
      e(64, 44, 16, 21, 'white') +
      face(50, 43) +
      p('M39 52Q50 44 61 52L50 61Z', 'orange'),
    9:
      p('M22 82L4 47Q19 45 35 62L50 25L66 62Q84 44 96 47L80 82', 'purple') +
      foot('teal') +
      e(50, 68, 26, 25, 'mint') +
      p('M26 31L20 5L41 25L60 25L80 5L74 31', 'gold') +
      e(50, 46, 34, 27, 'teal') +
      face(50, 39) +
      e(50, 59, 20, 10, 'mint') +
      spot(44, 57, 2, 'ink') +
      spot(56, 57, 2, 'ink'),
    10: group(
      'rotate(36 50 50)',
      p('M39 66Q29 79 50 99Q71 79 61 66', 'gold') +
        p('M40 40Q16 52 22 81L44 67H56L78 81Q84 52 60 40', 'red') +
        p('M40 71Q20 31 50 0Q80 31 60 71Z', 'white') +
        p('M35 24Q38 11 50 0Q62 11 65 24Z', 'red') +
        spot(50, 43, 12, 'navy') +
        spot(50, 43, 9, 'blue') +
        spot(47, 40, 3, 'white'),
    ),
    11:
      p('M50 10V72', 'none', '#71514c', 4) +
      p('M53 3L80 12L53 21', 'red') +
      p('M45 15L9 62H45Z', 'blue') +
      p('M55 26L91 62H55Z', 'gold') +
      p('M2 68H98L79 91H24Z', 'red') +
      seq(4, (j) => spot(29 + 14 * j, 78, 4, 'white')),
    12:
      p('M32 47C41 62 19 75 32 89C41 99 70 96 72 82Q73 69 62 46', 'cream') +
      e(50, 52, 43, 12, 'tan') +
      p(
        'M4 49C3 33 24 6 51 6C79 6 99 36 96 51Q94 59 77 55Q49 50 18 56Q4 58 4 49',
        'red',
      ) +
      e(30, 26, 10, 6, 'white', -37) +
      e(62, 20, 8, 5, 'white', 23) +
      spot(50, 40, 7, 'white') +
      e(81, 41, 5, 7, 'white', -31) +
      spot(17, 45, 4, 'white') +
      p('M40 91Q20 69 15 76Q17 94 40 91M62 91Q78 68 86 73Q82 92 62 91', 'mint'),
    13:
      p(
        'M57 39Q33 -4 59 8L66 26Q78 -12 84 7L77 25Q106 14 94 35L64 44',
        'mint',
      ) +
      p('M8 93Q19 46 43 27Q65 14 78 44Q88 64 8 93', 'orange') +
      p('M30 44l13 9M58 66l-9 -6M17 73l8 5', 'none', '#d4611a', 3),
    14: group(
      'rotate(23 50 50)',
      p('M50 25Q48 9 61 5', 'none', '#724633', 7) +
        p('M19 38Q13 82 50 96Q87 82 81 38', 'tan') +
        e(50, 36, 37, 18, 'brown') +
        e(36, 60, 4, 9, 'cream'),
    ),
    15:
      p('M13 44L50 11L87 44V93H13Z', 'tan') +
      p('M2 44L49 3L98 44L90 53L50 20L10 53Z', 'red') +
      p('M31 93V68A19 19 0 0 1 69 68V93', 'brown') +
      spot(50, 37, 7, 'cream'),
    16:
      spot(46, 48, 41, 'pink') +
      seq(6, (j) =>
        group(
          'rotate(' + j * 32 + ' 46 48)',
          p('M8 45Q46 4 85 45', 'none', '#cd5072', 3),
        ),
      ) +
      p('M49 85Q58 98 77 87T96 94', 'none', '#da5683', 4),
    17:
      p('M6 47L69 6Q88 13 96 36V79L7 94Z', 'gold') +
      p('M6 47L69 6Q88 13 96 36Z', 'cream') +
      spot(69, 24, 6, 'gold') +
      spot(34, 64, 10, 'orange') +
      spot(70, 54, 8, 'orange') +
      spot(57, 79, 5, 'orange'),
    18:
      p('M49 43V94Q22 95 12 68Q38 66 49 89Q64 64 89 70Q80 95 49 94', 'mint') +
      flower(50, 36, 36),
    19:
      e(50, 62, 48, 28, 'blue') +
      e(33, 71, 16, 3, 'white') +
      e(67, 56, 19, 8, 'mint') +
      flower(68, 46, 14) +
      p('M19 51L12 20M24 47V12', 'none', '#5d963d', 4) +
      e(13, 22, 5, 13, 'brown') +
      e(25, 17, 4, 12, 'brown'),
    20:
      p('M4 46L41 16L96 37L90 71L47 89L7 69Z', 'blue') +
      p('M4 46L41 16L96 37L53 62Z', 'white') +
      p('M53 62L47 89L90 71L96 37', 'teal'),
    21:
      p('M8 38H92V91H8Z', 'cream') +
      seq(3, (j) =>
        group(
          'translate(' + j * 30 + ' ' + (j === 1 ? 0 : 13) + ')',
          p('M7 29H33V76H7Z', 'pink') +
            p('M3 30L20 2L37 30Z', 'red') +
            e(20, 44, 4, 8, 'navy'),
        ),
      ) +
      p('M38 91V72A12 12 0 0 1 62 72V91', 'brown'),
    22: group(
      'rotate(-28 50 50)',
      e(50, 51, 50, 13, 'gold') +
        spot(50, 50, 36, 'purple') +
        p('M2 47Q50 74 98 47Q90 78 8 58Z', 'gold') +
        e(38, 33, 11, 5, 'pink', -24),
    ),
    23:
      p('M24 95L39 27H61L76 95Z', 'white') +
      p('M35 45H65L69 62H31ZM27 80H73L76 95H24Z', 'red') +
      p('M35 15H65V34H35Z', 'gold') +
      p('M25 17L50 1L75 17ZM28 32H72V39H28Z', 'navy'),
    24:
      spot(50, 14, 13, 'white') +
      p('M13 76Q10 23 50 23T87 76', 'red') +
      e(50, 77, 44, 14, 'white') +
      flower(50, 48, 11),
    25:
      p('M31 14H69L96 59L82 69L69 49L80 90H20L31 49L18 69L4 59Z', 'purple') +
      e(50, 18, 25, 12, 'white') +
      seq(3, (j) => spot(50, 40 + j * 16, 4, 'gold')),
    26:
      p('M3 74V49L19 42L32 19H66L81 42L97 49V74Z', 'red') +
      p('M25 41L35 24H63L74 41Z', 'blue') +
      spot(25, 73, 13, 'ink') +
      spot(77, 73, 13, 'ink') +
      spot(25, 73, 6, 'white') +
      spot(77, 73, 6, 'white'),
    27:
      p('M31 49Q6 25 6 67M36 57L29 89M62 54L72 89', 'none', '#703622', 10) +
      e(46, 54, 30, 18, 'tan') +
      p('M54 60L58 8L69 18L80 4L79 20L96 37L82 49L72 43L69 60', 'tan') +
      eye(73, 27, 3) +
      e(87, 41, 10, 8, 'cream'),
    28: group(
      'rotate(41 50 50)',
      p('M37 25H63V75L50 100L37 75Z', 'cream') +
        p('M37 8Q50 -5 63 8V24H37Z', 'pink') +
        p('M37 19H63V77H37Z', 'gold') +
        p('M45 90H55L50 100Z', 'ink'),
    ),
  }[i]
}
for (const a of art.filter((entry) => entry.id < 29 && entry.file.endsWith('.svg')))
  for (bw of [false, true])
    write(
      bw ? a.outline : a.file,
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" stroke-linejoin="round" stroke-linecap="round" ${bw ? 'stroke="black" stroke-width="1.55"' : ''}>${bw ? '' : defs}${picture(a.id)}</svg>`.replaceAll(
        'fill=""',
        'fill="none"',
      ),
    )
bw = false
const twig = (x, y, angle, k, c) =>
  group(
    'translate(' + x + ' ' + y + ') rotate(' + angle + ') scale(' + k + ')',
    p('M0 0Q-18 -57 0 -138', 'none', c, 4) +
      seq(5, (j) =>
        group(
          'translate(-8 ' +
            (-20 - j * 21) +
            ') scale(' +
            (j % 2 ? -1 : 1) +
            ' 1)',
          p('M0 0Q4 -39 43 -39Q33 -3 0 0', c),
        ),
      ) +
      e(1, -138, 11, 27, c, 18),
  )
const pine = (x, y, k, c, t) =>
  group(
    'translate(' + x + ' ' + y + ') scale(' + k + ')',
    p('M-6 0L-4 -110H4L7 0', 'none', t, 9) +
      seq(3, (i) =>
        group(
          'translate(0 ' + (-40 - i * 58) + ') scale(' + (1 - i * 0.18) + ')',
          p(
            'M-80 0Q-32 -46 0 -145Q32 -46 80 0Q44 12 29 4Q0 22 -28 4Q-42 13 -80 0',
            c,
          ),
        ),
      ),
  )
const cloud = (x, y, k) =>
  group(
    'translate(' + x + ' ' + y + ') scale(' + k + ')',
    p('M0 0C-26 -2 -16 -34 12 -31C14 -80 87 -79 92 -30Q132 -33 128 0', '#fff'),
  )
function scene(i, tall = false) {
  const [sky, far, mid, front, light] = [
    ['#aee6ff', '#b3ddc5', '#75b68e', '#287f70', '#b5d954'],
    ['#b2f3fa', '#74dcec', '#3dbfc6', '#228eaa', '#ff997d'],
    ['#939de6', '#aca1ef', '#7b7bd5', '#545092', '#ffbf50'],
    ['#fff1a6', '#b7dc85', '#77bd66', '#1b8664', '#f6c851'],
    ['#c2dafa', '#d5c1ea', '#ba98de', '#8272c8', '#ff99ad'],
    ['#a4d9ff', '#d8effa', '#9cc6eb', '#6498c9', '#ffffff'],
    ['#bcf3ff', '#e1efa1', '#accf6b', '#71b066', '#ffe165'],
    ['#afe7ff', '#8bdbf5', '#42bccc', '#428dc2', '#fbe899'],
    ['#ffe89b', '#d7db83', '#95bd6a', '#3a9072', '#e5b345'],
    ['#ffcee7', '#ffc4db', '#eaa2d1', '#b87bca', '#ffed96'],
  ][i]
  const rand = random(42 + i),
    woods = [0, 3, 4, 5, 6, 8].includes(i)
  let s =
    '<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="' +
    sky +
    '"/><stop offset=".36" stop-color="#fff"/><stop offset=".8" stop-color="#fff"/><stop offset="1" stop-color="' +
    far +
    '"/></linearGradient></defs><rect width="1200" height="760" fill="url(#sky)"/>'
  s +=
    cloud(195, 111, 0.95) +
    cloud(895, 91, 0.8) +
    cloud(987, 180, 1.2) +
    cloud(54, 214, 1.5)
  for (const side of [0, 1]) {
    let v = p('M-10 384Q131 367 406 661L610 697V780H-10', far)
    if (woods)
      v +=
        seq(11, (j) =>
          pine(j * 33, 464 + j * 22, 0.4 + rand() * 0.62, far, far),
        ) +
        pine(55, 560, 1.45, mid, '#af916b') +
        pine(138, 526, 0.84, mid, '#af916b')
    v +=
      p('M-5 545Q128 492 298 632T610 732V770H-5', mid) +
      p('M-5 573Q238 566 355 687Q413 741 610 741V770H-5', light)
    if (i === 0 || i === 3 || i === 6 || i === 8) {
      v +=
        p(
          'M-40 630Q81 364 -20 75L45 26Q49 152 159 96Q132 150 68 161Q89 376 48 602',
          '#ad7650',
        ) +
        p('M9 590Q62 384 26 227M33 178Q44 293 56 286', 'none', '#d99a61', 11)
      v +=
        seq(10, (j) =>
          spot(j * 34, -36 + 110 * Math.exp(-j * 0.3), 70 + rand() * 50, mid),
        ) +
        seq(8, (j) =>
          spot(
            j * 33,
            -65 + 100 * Math.exp(-j * 0.32),
            64 + rand() * 48,
            light,
          ),
        )
      v +=
        twig(82, 51, 190, 0.77, front) +
        twig(216, 0, 210, 0.64, mid) +
        twig(19, 146, 238, 0.63, front)
    }
    v += seq(10, (j) =>
      spot(j * 38, 642 + j * 14, 42 + rand() * 48, j % 2 ? mid : front),
    )
    v +=
      twig(24, 749, 18, 1.4, front) +
      twig(64, 758, 55, 1.3, light) +
      twig(257, 793, -16, 0.72, front) +
      twig(354, 808, 36, 0.66, mid)
    if (i === 0)
      v +=
        group('translate(90 628) scale(.94)', picture(12)) +
        group('translate(158 661) scale(.6)', picture(12))
    if (i > 0)
      v +=
        group(
          'translate(48 548) scale(1.78)',
          picture([0, 7, 22, 6, 21, 8, 18, 11, 9, 16][i]),
        ) +
        group(
          'translate(53 65) scale(1.1)',
          picture([0, 19, 10, 18, 9, 20, 6, 23, 7, 24][i]),
        )
    v += seq(7, (j) =>
      group(
        'translate(' +
          (46 + j * 57) +
          ' ' +
          (j % 2 ? 736 : 713) +
          ') scale(' +
          (rand() * 0.38 + 0.3) +
          ')',
        picture(18),
      ),
    )
    v += seq(55, () =>
      spot(rand() * 360, 560 + rand() * 190, rand() * 4 + 1, '#fff7ae'),
    )
    v += seq(20, () => {
      let x = rand() * 290,
        y = rand() * 267
      return i === 1
        ? e(x, y, 7, 7, 'none').replace(
            'fill="none"',
            'fill="none" stroke="white" stroke-width="3"',
          )
        : group(
            'translate(' + x + ' ' + y + ') scale(' + (rand() + 0.25) + ')',
            p(
              'M0 -9Q1 0 7 0Q0 1 0 10Q-1 0 -7 0Q0 -1 0 -9',
              i === 2 ? '#ffe583' : '#fff',
            ),
          )
    })
    s += side ? group('translate(1200 0) scale(-1 1)', v) : v
  }
  if (i === 0 || i === 6)
    s +=
      group(
        'translate(239 226) rotate(-21)',
        e(-13, -7, 10, 18, 'gold', -32) +
          e(13, -7, 10, 18, 'orange', 32) +
          spot(-8, 9, 8, 'orange') +
          spot(8, 9, 8, 'gold') +
          e(0, 0, 3, 10, 'brown'),
      ) + twig(982, 213, -35, 0.42, mid)
  if (i === 8)
    s +=
      p(
        'M108 661Q35 548 72 496Q111 464 148 498Q170 528 113 532L148 634',
        'mint',
      ) + eye(105, 501, 7)
  if (i === 9)
    s += seq(2, (j) =>
      group(
        'translate(' + (j ? 1030 : 148) + ' 243)',
        p('M0 0V70', 'none', '#b76b64', 7) +
          spot(0, 0, 54, 'pink') +
          p(
            'M0 0A12 12 0 1 1 15 -12A26 26 0 1 1 -22 -22A38 38 0 1 1 27 29',
            'none',
            'white',
            9,
          ),
      ),
    )
  if (tall)
    s = s
      .replace(
        /translate\(([-.0-9]+) ([-.0-9]+)\) scale\(([^ )]+)\)/g,
        (match, x, y, k) => {
          if (+y >= 540 || +y < 240)
            return (
              'translate(' + x + ' ' + y + ') scale(' + k + ' ' + +k * 0.5 + ')'
            )
          return match
        },
      )
      .replaceAll('translate(90 628)', 'translate(90 672)')
      .replaceAll('translate(158 661)', 'translate(158 696)')
      .replaceAll(
        'translate(239 226) rotate(-21)',
        'translate(239 186) scale(1 .5) rotate(-21)',
      )
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 760" preserveAspectRatio="none" stroke-linecap="round">' +
    defs +
    s +
    '</svg>'
  )
}
scenes.forEach((_, i) => {
  write('scene' + i + '.svg', scene(i))
  write('scene' + i + '-tall.svg', scene(i, true))
})
