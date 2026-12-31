import { play } from './game.js'
import { markup } from './shared.js'
document.body.innerHTML = markup
document.fonts.load('900 32px Nunito').finally(() => play(window.MAZE_PROJECT))
