// Registry of object illustrations. An object picks its look with `art: 'name'`.
import * as A from './objects-a.js'
import * as B from './objects-b.js'
import { lin, box, text } from './helpers.js'

export const ART = {
  bookshelf: A.bookshelf, painting: A.painting, portrait: A.portrait, clock: A.clock, desk: A.desk, door: A.door,
  globe: A.globe, lamp: A.lamp, chest: A.chest, rug: A.rug, bin: A.bin, safe: A.safe, candelabra: A.candelabra,
  organ: A.organ, hatch: A.hatch, plant: A.plant, diary: A.diary,
  panel: B.panel, fridge: B.fridge, flaskrack: B.flaskrack, fusebox: B.fusebox, monitor: B.monitor, terminal: B.terminal,
  serverrack: B.serverrack, poster: B.poster, locker: B.locker, console: B.console, piano: B.piano, statue: B.statue,
  gate: B.gate, coffin: B.coffin, altar: B.altar, mirror: B.mirror
}
export const ART_NAMES = Object.keys(ART)

// objects without (or with an unknown) art: a plain panel with the emoji icon
export function drawFallback(c, w, h, env) {
  const col = env.o.color ?? '#8a5a3b'
  box(c, 0, 0, w, h, 8, lin(c, 0, 0, w, h, [[0, col], [1, '#000000']]), '#0008', 2)
  box(c, 3, 3, w - 6, h - 6, 6, lin(c, 0, 0, w, h, [[0, col], [1, col]]), 'rgba(255,255,255,0.18)', 1.5)
  if (env.o.icon) text(c, env.o.icon, w / 2, h / 2, Math.min(w, h) * 0.5, '#fff', 'Segoe UI Emoji, sans-serif')
}
