export const names = [
  'Ёжик',
  'Зайчик',
  'Белочка',
  'Щенок',
  'Котёнок',
  'Мышонок',
  'Пчёлка',
  'Черепашка',
  'Пингвинёнок',
  'Дракончик',
  'Ракета',
  'Парусник',
  'Грибок',
  'Морковка',
  'Орешек',
  'Будка',
  'Клубок',
  'Сыр',
  'Цветок',
  'Озеро',
  'Льдинка',
  'Замок',
  'Планета',
  'Маяк',
  'Шапка',
  'Шуба',
  'Машина',
  'Лошадь',
  'Карандаш',
]
export const scenes = [
  'Лес',
  'Подводный мир',
  'Космос',
  'Джунгли',
  'Замок',
  'Зима',
  'Весенняя поляна',
  'Море',
  'Динозавры',
  'Страна сладостей',
]
export const groups = ['Лес', 'Друзья', 'Природа', 'Приключения']
function imageFile(id, variant = '') {
  if (id < 12) return 'hero-' + id + variant + '.png'
  if (id < 24) return 'goal-' + (id - 12) + variant + '.png'
  return id + variant + '.svg'
}
export const art = names.map((name, id) => ({
  name,
  id,
  category: id >= 24 ? 'Задания' : groups[Math.floor((id % 12) / 3)],
  tags: [
    'ёж лесной',
    'заяц кролик',
    'белка',
    'собака',
    'кот кошка',
    'мышь мышка',
    'пчела мёд',
    'черепаха',
    'пингвин зима',
    'дракон',
    'космос',
    'корабль море',
    'гриб мухомор',
    'морковь',
    'орех жёлудь',
    'дом',
    'нитки',
    'еда',
    'ромашка',
    'вода',
    'лёд',
    'башня',
    'космос сатурн',
    'море',
  ][id],
  file: imageFile(id),
  outline: imageFile(id, '-line'),
  anchor: [0.5, 0.5],
  pair: id < 12 ? id + 12 : null,
}))

import { words } from './words.js'
export const credit =
  'OpenMoji.org · CC BY-SA 4.0 · creativecommons.org/licenses/by-sa/4.0/'
export const hasWords = (p) =>
  p.task && p.cards.some((c) => c.pic >= 29 || c.other >= 29)
for (const { id, word, sounds } of words)
  art.push({
    id,
    name: word,
    category: 'Задания',
    tags: sounds.join(' '),
    file: 'word-' + id + '.svg',
    outline: 'word-' + id + '-line.svg',
    anchor: [0.5, 0.5],
    pair: null,
  })
