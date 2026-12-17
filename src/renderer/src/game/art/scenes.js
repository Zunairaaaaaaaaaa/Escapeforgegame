// Room backdrops. Each scene paints its walls/floor once (bg) and adds animated light, dust and
// effects on top (fx). Scenes: one per campaign level, plus defaults for custom rooms.
import { TAU, rnd, shade, rr, lin, rad, box, ellipse, poly, glow, line } from './helpers.js'

const FLOOR = 410

// ---------- reusable wall / floor patterns ----------------------------------------------------
function wallpaper(c, W, y0, y1, base, stripe, kind = 'stripes') {
  c.fillStyle = lin(c, 0, y0, 0, y1, [[0, shade(base, -0.15)], [1, base]])
  c.fillRect(0, y0, W, y1 - y0)
  if (kind === 'stripes') {
    for (let x = 0; x < W; x += 36) { c.fillStyle = stripe; c.fillRect(x, y0, 18, y1 - y0) }
  } else {
    for (let y = y0 + 20; y < y1; y += 46) for (let x = (Math.floor(y / 46) % 2) * 24; x < W; x += 48) {
      poly(c, [[x, y - 11], [x + 8, y], [x, y + 11], [x - 8, y]], stripe)
      ellipse(c, x, y, 2.2, 2.2, shade(stripe, 0.25))
    }
  }
}
function paneling(c, W, y0, y1, base) {
  c.fillStyle = lin(c, 0, y0, 0, y1, [[0, shade(base, 0.08)], [1, shade(base, -0.2)]])
  c.fillRect(0, y0, W, y1 - y0)
  for (let x = 6; x < W; x += 70) {
    box(c, x, y0 + 14, 58, y1 - y0 - 24, 2, shade(base, -0.08), '#0005', 1.5)
    line(c, x + 3, y0 + 17, x + 55, y0 + 17, 'rgba(255,255,255,0.12)', 1)
  }
  box(c, 0, y0 - 4, W, 8, 2, shade(base, 0.25), '#0006')
}
function bricks(c, W, y0, y1, base, mortar) {
  c.fillStyle = mortar
  c.fillRect(0, y0, W, y1 - y0)
  for (let r = 0, y = y0; y < y1; r++, y += 20) {
    for (let x = -(r % 2) * 25; x < W; x += 50) {
      const k = r * 40 + x
      box(c, x + 1, y + 1, 48, 18, 2, shade(base, (rnd(k) - 0.5) * 0.3))
    }
  }
}
function blocks(c, W, y0, y1, base) {
  c.fillStyle = '#0a0a0c'
  c.fillRect(0, y0, W, y1 - y0)
  for (let r = 0, y = y0; y < y1; r++, y += 34) {
    let x = -rnd(r) * 60
    while (x < W) {
      const bw = 60 + rnd(r, x) * 60
      box(c, x + 2, y + 2, bw - 4, 30, 3, lin(c, 0, y, 0, y + 34, [[0, shade(base, 0.1 + (rnd(r, x + 1) - 0.5) * 0.2)], [1, shade(base, -0.15)]]))
      x += bw
    }
  }
}
function tilesWall(c, W, y0, y1, base, grout, size = 44) {
  c.fillStyle = grout
  c.fillRect(0, y0, W, y1 - y0)
  for (let y = y0; y < y1; y += size) for (let x = 0; x < W; x += size) {
    box(c, x + 1.5, y + 1.5, size - 3, size - 3, 3, lin(c, x, y, x + size, y + size, [[0, shade(base, 0.12)], [1, shade(base, -0.08)]]))
  }
}
function concrete(c, W, y0, y1, base) {
  c.fillStyle = lin(c, 0, y0, 0, y1, [[0, shade(base, -0.2)], [1, base]])
  c.fillRect(0, y0, W, y1 - y0)
  for (let i = 0; i < 260; i++) ellipse(c, rnd(i) * W, y0 + rnd(i, 1) * (y1 - y0), 1 + rnd(i, 2) * 2, 1 + rnd(i, 2), `rgba(0,0,0,${0.05 + rnd(i, 3) * 0.1})`)
  for (let x = 160; x < W; x += 240) line(c, x, y0, x, y1, 'rgba(0,0,0,0.35)', 2)
}
function planks(c, W, y0, H, base) {
  for (let r = 0, y = y0; y < H; r++) {
    const rh = 10 + r * 3.2
    c.fillStyle = shade(base, (rnd(r) - 0.5) * 0.18 + (r * 0.01))
    c.fillRect(0, y, W, rh)
    line(c, 0, y, W, y, 'rgba(0,0,0,0.45)', 1.5)
    for (let x = rnd(r, 5) * 140; x < W; x += 150 + rnd(r, x) * 90) line(c, x, y, x, y + rh, 'rgba(0,0,0,0.4)', 1.5)
    y += rh
  }
  c.fillStyle = lin(c, 0, y0, 0, H, [[0, 'rgba(0,0,0,0.35)'], [1, 'rgba(0,0,0,0)']])
  c.fillRect(0, y0, W, H - y0)
}
function checker(c, W, y0, H, c1, c2) {
  for (let r = 0, y = y0; y < H; r++) {
    const rh = 14 + r * 5
    const tw = 56 + r * 16
    for (let i = -8; i < W / tw + 8; i++) {
      c.fillStyle = (i + r) % 2 ? c1 : c2
      c.fillRect(W / 2 + i * tw, y, tw + 1, rh + 1)
    }
    y += rh
  }
  c.fillStyle = lin(c, 0, y0, 0, H, [[0, 'rgba(0,0,0,0.4)'], [1, 'rgba(0,0,0,0)']])
  c.fillRect(0, y0, W, H - y0)
}
function slabs(c, W, y0, H, base) {
  c.fillStyle = base
  c.fillRect(0, y0, W, H - y0)
  for (let r = 0, y = y0; y < H; r++) {
    const rh = 16 + r * 5
    line(c, 0, y, W, y, 'rgba(0,0,0,0.5)', 2)
    for (let x = (r % 2) * 60; x < W; x += 120 + r * 14) line(c, x, y, x - 10, y + rh, 'rgba(0,0,0,0.4)', 2)
    y += rh
  }
  c.fillStyle = lin(c, 0, y0, 0, H, [[0, 'rgba(0,0,0,0.4)'], [1, 'rgba(0,0,0,0)']])
  c.fillRect(0, y0, W, H - y0)
}
function gridFloor(c, W, y0, H, base, glowCol) {
  c.fillStyle = base
  c.fillRect(0, y0, W, H - y0)
  for (let r = 0, y = y0; y < H; r++) {
    line(c, 0, y, W, y, glowCol, 1.5)
    y += 12 + r * 5
  }
  for (let i = -14; i <= 14; i++) line(c, W / 2 + i * 34, y0, W / 2 + i * 120, H, glowCol, 1.2)
}
function treadFloor(c, W, y0, H, base) {
  c.fillStyle = lin(c, 0, y0, 0, H, [[0, shade(base, -0.2)], [1, base]])
  c.fillRect(0, y0, W, H - y0)
  for (let y = y0 + 8; y < H; y += 18) for (let x = (Math.floor(y / 18) % 2) * 14; x < W; x += 28) {
    line(c, x, y, x + 10, y + 5, 'rgba(255,255,255,0.1)', 2)
    line(c, x + 12, y + 5, x + 22, y, 'rgba(0,0,0,0.3)', 2)
  }
}
function cornice(c, W, color, h = 22) {
  c.fillStyle = lin(c, 0, 0, 0, h, [[0, shade(color, -0.3)], [1, shade(color, 0.1)]])
  c.fillRect(0, 0, W, h)
  line(c, 0, h, W, h, 'rgba(0,0,0,0.5)', 2)
}
function baseboard(c, W, y, color) {
  box(c, 0, y - 14, W, 16, 1, shade(color, -0.1), '#0006')
  line(c, 0, y - 14, W, y - 14, 'rgba(255,255,255,0.15)', 1)
}
function hazard(c, x, y, w, h) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip()
  c.fillStyle = '#e9b824'; c.fillRect(x, y, w, h)
  c.fillStyle = '#1b1b1b'
  for (let i = -h; i < w + h; i += 24) poly(c, [[x + i, y + h], [x + i + 12, y + h], [x + i + 12 + h, y], [x + i + h, y]], '#1b1b1b')
  c.restore()
}
function windowArch(c, x, y, w, h, sky, { arch = true, mullion = true, curtain } = {}) {
  c.save()
  c.beginPath()
  if (arch) { c.moveTo(x, y + h); c.lineTo(x, y + w / 2); c.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w, y + h) } else c.rect(x, y, w, h)
  c.closePath()
  c.fillStyle = sky; c.fill()
  c.clip()
  if (mullion) { line(c, x + w / 2, y, x + w / 2, y + h, '#2a1d12', 4); line(c, x, y + h * 0.45, x + w, y + h * 0.45, '#2a1d12', 4) }
  c.restore()
  c.beginPath()
  if (arch) { c.moveTo(x, y + h); c.lineTo(x, y + w / 2); c.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w, y + h) } else c.rect(x, y, w, h)
  c.strokeStyle = '#2a1d12'; c.lineWidth = 7; c.stroke()
  box(c, x - 8, y + h, w + 16, 9, 2, '#4a3424', '#0006')
  if (curtain) for (const [cx, dir] of [[x - 4, 1], [x + w + 4, -1]]) {
    poly(c, [[cx, y - 6], [cx + dir * 34, y - 6], [cx + dir * 22, y + h + 4], [cx, y + h + 4]], lin(c, cx, 0, cx + dir * 34, 0, [[0, shade(curtain, -0.3)], [1, curtain]]), '#0006')
  }
}
function cobweb(c, x, y, s, flip = 1) {
  c.strokeStyle = 'rgba(230,230,240,0.35)'; c.lineWidth = 1
  for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + flip * s * Math.cos(i * 0.4), y + s * Math.sin(i * 0.4 + 0.2)); c.stroke() }
  for (let k = 1; k < 5; k++) { c.beginPath(); c.moveTo(x + flip * s * 0.2 * k, y); c.quadraticCurveTo(x + flip * s * 0.12 * k, y + s * 0.12 * k, x, y + s * 0.2 * k); c.stroke() }
}
function pipe(c, x0, y, x1, th, color) {
  box(c, x0, y, x1 - x0, th, th / 2, lin(c, 0, y, 0, y + th, [[0, shade(color, 0.3)], [0.5, color], [1, shade(color, -0.4)]]), '#0006')
  for (let x = x0 + 40; x < x1; x += 120) box(c, x, y - 3, 10, th + 6, 2, shade(color, -0.2), '#000')
}
function sconce(c, x, y) {
  box(c, x - 4, y, 8, 18, 2, '#a37b1c', '#000')
  poly(c, [[x - 12, y], [x + 12, y], [x + 7, y - 20], [x - 7, y - 20]], '#f3d9a0', '#7a5e14')
}
function torch(c, x, y) {
  box(c, x - 3, y, 6, 34, 1, '#4a3321', '#000')
  poly(c, [[x - 9, y - 2], [x + 9, y - 2], [x + 5, y + 8], [x - 5, y + 8]], '#3a3d44', '#000')
}

// ---------- scenes ------------------------------------------------------------------------------------
const base = { vignette: 0.5, dust: { color: [255, 230, 190], n: 26, speed: 6 }, doorStyle: 'wood', lights: [] }

export const SCENES = {
  study: {
    ...base, wood: '#6b4a2f', accent: '#f4a93b',
    lights: [{ x: 292, y: 210, r: 150, color: [255, 190, 110], a: 0.36, flick: 0.05 }, { x: 655, y: 210, r: 150, color: [255, 190, 110], a: 0.36, flick: 0.05 }],
    bg(c, W, H) {
      wallpaper(c, W, 0, 300, '#2b2237', '#322842', 'damask')
      paneling(c, W, 300, FLOOR, '#4a3424')
      cornice(c, W, '#4a3424')
      sconce(c, 292, 212); sconce(c, 655, 212)
      planks(c, W, FLOOR, H, '#3d2c22')
      baseboard(c, W, FLOOR, '#4a3424')
    }
  },
  reading: {
    ...base, wood: '#7a5436', accent: '#7bd88f', doorStyle: 'glass', dust: { color: [255, 245, 200], n: 36, speed: 5 },
    lights: [{ x: 618, y: 150, r: 260, color: [255, 240, 190], a: 0.3, flick: 0.01 }],
    bg(c, W, H) {
      wallpaper(c, W, 0, FLOOR, '#2f4a3f', '#35564a', 'stripes')
      paneling(c, W, 320, FLOOR, '#5a3f2b')
      cornice(c, W, '#5a3f2b')
      windowArch(c, 545, 50, 145, 215, lin(c, 0, 50, 0, 265, [[0, '#8fd0ff'], [1, '#e8f6ff']]), { curtain: '#7a2330' })
      c.fillStyle = 'rgba(255,255,255,0.8)'
      for (const [x, y, r] of [[590, 120, 18], [640, 100, 14], [610, 170, 12]]) ellipse(c, x, y, r * 1.6, r, 'rgba(255,255,255,0.85)')
      poly(c, [[560, 275], [690, 275], [860, FLOOR + 130], [470, FLOOR + 130]], 'rgba(255,245,200,0.1)') // light on the floor
      planks(c, W, FLOOR, H, '#6d4e37')
      baseboard(c, W, FLOOR, '#5a3f2b')
      poly(c, [[60, FLOOR + 36], [900, FLOOR + 36], [930, H - 8], [30, H - 8]], '#7a2330', '#e8c566', 3) // long runner
      line(c, 90, FLOOR + 52, 870, FLOOR + 52, '#e8c566', 2)
    }
  },
  archive: {
    ...base, wood: '#5a4030', accent: '#d9b46a', doorStyle: 'iron', dust: { color: [230, 210, 170], n: 44, speed: 3 }, vignette: 0.62,
    lights: [{ x: 480, y: 78, r: 260, color: [255, 205, 120], a: 0.34, flick: 0.1 }],
    bg(c, W, H) {
      bricks(c, W, 0, FLOOR, '#4a342c', '#201511')
      for (const x of [0, 690, 560]) { // distant shelves full of boxes
        for (let r = 0; r < 4; r++) for (let i = 0; i < 4; i++) box(c, x + 10 + i * 36, 80 + r * 72, 32, 56, 2, shade('#6a5a44', (rnd(r * 9 + i + x) - 0.5) * 0.3), '#0007')
      }
      line(c, 480, 0, 480, 66, '#1a1a1a', 2)
      box(c, 470, 64, 20, 10, 2, '#2a2a2a')
      slabs(c, W, FLOOR, H, '#3a3631')
      baseboard(c, W, FLOOR, '#2a2420')
      cobweb(c, 0, 0, 110); cobweb(c, W, 0, 110, -1)
    }
  },
  grandlib: {
    ...base, wood: '#5a3e2b', accent: '#c9a8ff', doorStyle: 'mansion', vignette: 0.55,
    lights: [{ x: 360, y: 110, r: 200, color: [255, 120, 160], a: 0.18, flick: 0.02 }, { x: 420, y: 110, r: 200, color: [110, 170, 255], a: 0.2, flick: 0.02 }, { x: 120, y: 160, r: 120, color: [255, 190, 100], a: 0.3, flick: 0.12 }],
    bg(c, W, H) {
      c.fillStyle = lin(c, 0, 0, 0, FLOOR, [[0, '#3e3447'], [1, '#5c4a3e']]); c.fillRect(0, 0, W, FLOOR)
      for (let x = 20; x < W; x += 94) { // wall arches
        c.beginPath(); c.moveTo(x, FLOOR - 100); c.lineTo(x, 130); c.arc(x + 36, 130, 36, Math.PI, 0); c.lineTo(x + 72, FLOOR - 100)
        c.fillStyle = 'rgba(0,0,0,0.18)'; c.fill()
      }
      // stained glass window
      c.save(); c.beginPath(); c.moveTo(300, 190); c.lineTo(300, 90); c.arc(360, 90, 60, Math.PI, 0); c.lineTo(420, 190); c.closePath(); c.clip()
      const cols = ['#c0392b', '#2980b9', '#f1c40f', '#8e44ad', '#16a085']
      for (let r = 0; r < 6; r++) for (let i = 0; i < 4; i++) { c.fillStyle = cols[Math.floor(rnd(r * 5 + i) * 5)]; c.fillRect(300 + i * 30, 30 + r * 27, 30, 27) }
      c.restore()
      c.beginPath(); c.moveTo(300, 190); c.lineTo(300, 90); c.arc(360, 90, 60, Math.PI, 0); c.lineTo(420, 190); c.closePath(); c.strokeStyle = '#1d140c'; c.lineWidth = 6; c.stroke()
      for (const x of [195, 482, 705]) { // columns
        box(c, x - 12, 20, 24, FLOOR - 20, 3, lin(c, x - 12, 0, x + 12, 0, [[0, '#6e6258'], [0.5, '#c9bfae'], [1, '#6e6258']]), '#0006')
        box(c, x - 20, 14, 40, 14, 2, '#d8cfbd', '#0006'); box(c, x - 20, FLOOR - 14, 40, 14, 2, '#d8cfbd', '#0006')
      }
      cornice(c, W, '#4a3a2e')
      checker(c, W, FLOOR, H, '#d8cfbd', '#3a3a44')
    }
  },
  chem: {
    ...base, wood: '#8a8f96', accent: '#5eead4', doorStyle: 'steel', dust: { color: [200, 255, 250], n: 22, speed: 4 }, vignette: 0.4,
    lights: [{ x: 300, y: 18, r: 230, color: [220, 255, 250], a: 0.28, flick: 0.04 }, { x: 640, y: 18, r: 230, color: [220, 255, 250], a: 0.28, flick: 0.04 }],
    bg(c, W, H) {
      tilesWall(c, W, 0, FLOOR, '#2f7378', '#16393c')
      for (const x of [260, 600]) { box(c, x - 80, 8, 160, 12, 3, '#e8f4f4', '#0008'); box(c, x - 76, 11, 152, 6, 2, '#ffffff') }
      box(c, 560, 150, 160, 8, 2, '#c9d0d4', '#0008') // wall shelf of bottles
      for (let i = 0; i < 6; i++) { const col = ['#e63946', '#2ec4b6', '#f4a93b', '#4895ef'][i % 4]; box(c, 572 + i * 25, 112, 16, 38, 3, col + 'cc', '#0006'); box(c, 576 + i * 25, 104, 8, 10, 1, '#d9d2c0') }
      box(c, 420, 70, 70, 50, 3, '#f4efe0', '#0008'); line(c, 432, 86, 478, 86, '#c0392b', 5); line(c, 432, 100, 470, 100, '#777', 3) // sign
      hazard(c, 0, FLOOR - 18, W, 18)
      c.fillStyle = '#58656b'; c.fillRect(0, FLOOR, W, H - FLOOR)
      for (let y = FLOOR; y < H; y += 36) line(c, 0, y, W, y, 'rgba(0,0,0,0.35)', 2)
      for (let i = -12; i <= 12; i++) line(c, W / 2 + i * 40, FLOOR, W / 2 + i * 140, H, 'rgba(0,0,0,0.3)', 2)
      c.fillStyle = lin(c, 0, FLOOR, 0, H, [[0, 'rgba(0,0,0,0.3)'], [1, 'rgba(0,0,0,0)']]); c.fillRect(0, FLOOR, W, H - FLOOR)
    }
  },
  server: {
    ...base, wood: '#2b3138', accent: '#38e8a0', doorStyle: 'steel', dust: { color: [120, 200, 255], n: 18, speed: 3 }, vignette: 0.58,
    lights: [{ x: 480, y: 440, r: 360, color: [40, 160, 255], a: 0.18, flick: 0.02 }],
    bg(c, W, H) {
      concrete(c, W, 0, FLOOR, '#16202e')
      for (let i = 0; i < 5; i++) pipe(c, 0, 20 + i * 11, W, 7, ['#2a6fdb', '#d6a21e', '#2f9e6a', '#c0392b', '#7d5ba6'][i]) // cable tray
      box(c, 0, 14, W, 66, 0, 'rgba(0,0,0,0.25)')
      for (const x of [120, 420, 640]) { box(c, x, 100, 70, 36, 3, '#0e141c', '#000'); line(c, x + 8, 118, x + 62, 118, '#2ec4b6', 2) }
      gridFloor(c, W, FLOOR, H, '#0b1119', 'rgba(60,170,255,0.45)')
      box(c, 0, FLOOR - 6, W, 6, 0, 'rgba(60,170,255,0.55)')
    },
    fx(c, t, W) { c.fillStyle = `rgba(60,170,255,${0.08 + 0.04 * Math.sin(t * 2)})`; c.fillRect(0, FLOOR - 40, W, 40) }
  },
  reactor: {
    ...base, wood: '#3a4238', accent: '#8dff7a', doorStyle: 'bunker', dust: { color: [150, 255, 140], n: 30, speed: 5 }, vignette: 0.6,
    lights: [{ x: 480, y: 250, r: 420, color: [90, 255, 120], a: 0.1, flick: 0.04 }],
    bg(c, W, H) {
      concrete(c, W, 0, FLOOR, '#39433a')
      pipe(c, 0, 28, W, 26, '#6b756c'); pipe(c, 0, 66, W, 16, '#8a7a3a'); pipe(c, 0, 94, W, 12, '#4f6a8a')
      hazard(c, 640, 130, 24, FLOOR - 130); hazard(c, 0, 130, 24, FLOOR - 130)
      box(c, 520, 160, 70, 70, 6, '#1a211c', '#000', 3); ellipse(c, 555, 195, 24, 24, '#9dff6f'); // radiation sign
      c.fillStyle = '#10150f'; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(555, 195); c.arc(555, 195, 22, i * TAU / 3 - 0.5, i * TAU / 3 + 0.5); c.closePath(); c.fill() }
      treadFloor(c, W, FLOOR, H, '#2b332e')
      baseboard(c, W, FLOOR, '#1b211d')
    },
    fx(c, t, W) { // rotating red alarm light
      const a = t * 2.6
      glow(c, 480, 44, 26, [255, 50, 40], 0.9)
      poly(c, [[480, 44], [480 + Math.cos(a) * 520 - Math.sin(a) * 90, 44 + Math.sin(a) * 160 - Math.cos(a) * 90], [480 + Math.cos(a) * 520 + Math.sin(a) * 90, 44 + Math.sin(a) * 160 + Math.cos(a) * 90]], 'rgba(255,60,40,0.07)')
    }
  },
  foyer: {
    ...base, wood: '#2a1c20', accent: '#e8c566', doorStyle: 'mansion', vignette: 0.7, dust: { color: [210, 190, 230], n: 40, speed: 4 },
    lights: [{ x: 480, y: 90, r: 280, color: [255, 190, 120], a: 0.3, flick: 0.12 }],
    bg(c, W, H) {
      wallpaper(c, W, 0, 320, '#2a1b33', '#33233f', 'damask')
      paneling(c, W, 320, FLOOR, '#2a1c20')
      cornice(c, W, '#2a1c20', 26)
      for (const [x, d] of [[0, 1], [W, -1]]) poly(c, [[x, 0], [x + d * 70, 0], [x + d * 40, FLOOR], [x, FLOOR]], lin(c, x, 0, x + d * 70, 0, [[0, '#2a0a14'], [1, '#6a1a2c']]), '#0008')
      line(c, 480, 0, 480, 62, '#8a6a2a', 3) // chandelier
      for (let i = -3; i <= 3; i++) { line(c, 480, 62, 480 + i * 30, 90 - Math.abs(i) * 4, '#c9a13a', 3); box(c, 480 + i * 30 - 3, 88 - Math.abs(i) * 4, 6, 12, 1, '#efe6cc') }
      ellipse(c, 480, 62, 16, 10, '#c9a13a')
      checker(c, W, FLOOR, H, '#2f2a3a', '#16121e')
      baseboard(c, W, FLOOR, '#2a1c20')
    }
  },
  cellar: {
    ...base, wood: '#3a2a1c', accent: '#ff9f43', doorStyle: 'iron', vignette: 0.72, dust: { color: [255, 170, 90], n: 34, speed: 8 },
    lights: [{ x: 330, y: 164, r: 220, color: [255, 150, 60], a: 0.4, flick: 0.22 }, { x: 665, y: 164, r: 220, color: [255, 150, 60], a: 0.4, flick: 0.22 }],
    bg(c, W, H) {
      blocks(c, W, 0, FLOOR, '#3a3d46')
      for (const x of [180, 500, 840]) { c.beginPath(); c.moveTo(x - 50, 130); c.arc(x, 130, 50, Math.PI, 0); c.lineTo(x + 50, 160); c.lineTo(x - 50, 160); c.fillStyle = 'rgba(0,0,0,0.28)'; c.fill() }
      torch(c, 330, 170); torch(c, 665, 170)
      for (const x of [250, 600]) { line(c, x, 0, x, 70 + rnd(x) * 30, '#6a6f7a', 3); c.beginPath(); c.arc(x, 78 + rnd(x) * 30, 6, 0, TAU); c.strokeStyle = '#6a6f7a'; c.lineWidth = 2; c.stroke() }
      slabs(c, W, FLOOR, H, '#2b2d33')
      ellipse(c, 560, 470, 90, 12, 'rgba(60,90,120,0.35)') // puddle
      cobweb(c, 0, 0, 150); cobweb(c, W, 0, 150, -1)
      baseboard(c, W, FLOOR, '#24262c')
    },
    fx(c, t) {
      for (const [i, x] of [330, 665].entries()) { const f = 1 + 0.15 * Math.sin(t * 12 + i * 3); c.beginPath(); c.moveTo(x, 170); c.bezierCurveTo(x - 10, 152, x - 4, 140 * 1, x, 128 + (1 - f) * 40); c.bezierCurveTo(x + 4, 140, x + 10, 152, x, 170); c.fillStyle = lin(c, x, 128, x, 170, [[0, '#fff1a8'], [0.5, '#ff9f43'], [1, '#e85d04']]); c.fill() }
    }
  },
  finale: {
    ...base, wood: '#3c2230', accent: '#ff7aa8', doorStyle: 'mansion', vignette: 0.75, dust: { color: [255, 190, 210], n: 50, speed: 7 },
    lights: [{ x: 480, y: 120, r: 420, color: [255, 90, 140], a: 0.16, flick: 0.05 }, { x: 140, y: 70, r: 260, color: [140, 120, 255], a: 0.2, flick: 0.03 }],
    bg(c, W, H) {
      wallpaper(c, W, 0, FLOOR, '#3a1220', '#44182a', 'damask')
      for (let x = 0; x < W; x += 120) { box(c, x, 0, 6, FLOOR, 0, 'rgba(232,197,102,0.55)') }
      box(c, 0, 0, W, 30, 0, lin(c, 0, 0, 0, 30, [[0, '#d4a93a'], [1, '#6a4a14']]))
      c.beginPath(); c.moveTo(30, FLOOR); c.lineTo(30, 80); c.arc(480, 80, 450, Math.PI, 0); c.lineTo(930, FLOOR); c.strokeStyle = 'rgba(232,197,102,0.4)'; c.lineWidth = 6; c.stroke()
      for (let i = 0; i < 9; i++) { const x = 200 + rnd(i) * 560, y = 40 + rnd(i, 1) * 120; poly(c, [[x, y], [x + 16, y + 6], [x + 8, y + 30]], 'rgba(190,210,255,0.35)', 'rgba(255,255,255,0.4)') }
      c.fillStyle = '#0b0710'; c.fillRect(0, FLOOR, W, H - FLOOR)
      checker(c, W, FLOOR, H, '#1a1020', '#0a0610')
      for (let i = 1; i < 6; i++) line(c, 0, FLOOR + i * i * 5, W, FLOOR + i * i * 5, 'rgba(212,169,58,0.4)', 1.5)
      baseboard(c, W, FLOOR, '#3c2230')
    },
    fx(c, t, W, H) { // drifting fog
      for (let i = 0; i < 7; i++) {
        const x = ((rnd(i) * W + t * (6 + i * 2)) % (W + 400)) - 200
        glow(c, x, FLOOR + 40 + rnd(i, 3) * 70, 190, [220, 200, 235], 0.1)
      }
    }
  }
}

export const getScene = (id) => SCENES[id] ?? SCENES.study

export function drawBackground(c, scene, W, H) {
  c.save()
  scene.bg(c, W, H)
  c.restore()
}

// animated layer: lights, dust, scene effects, vignette
export function drawFx(c, scene, env, W, H) {
  const t = env.t
  c.save()
  scene.lights.forEach((l, i) => {
    const f = 1 + l.flick * Math.sin(t * 13 + i * 3) + l.flick * 0.5 * Math.sin(t * 31 + i)
    glow(c, l.x, l.y, l.r * f, l.color, l.a)
  })
  scene.fx?.(c, t, W, H)
  const d = scene.dust
  for (let i = 0; i < d.n; i++) {
    const x = (rnd(i) * W + t * d.speed * (0.4 + rnd(i, 2))) % W
    const y = (rnd(i, 1) * H + Math.sin(t * 0.6 + i) * 24 + t * 3 * rnd(i, 4)) % H
    ellipse(c, x, y, 0.8 + rnd(i, 5) * 1.6, 0.8 + rnd(i, 5) * 1.6, `rgba(${d.color},${0.12 + 0.2 * Math.abs(Math.sin(t + i))})`)
  }
  c.fillStyle = rad(c, W / 2, H * 0.48, H * 0.3, H * 1.05, [[0, 'rgba(0,0,0,0)'], [1, `rgba(0,0,0,${scene.vignette})`]])
  c.fillRect(0, 0, W, H)
  c.restore()
}
