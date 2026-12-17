// Object illustrations, part 2: laboratory, server room, reactor and mansion.
import { TAU, rnd, shade, rr, lin, rad, box, ellipse, poly, glow, line, text } from './helpers.js'
import { on, flame } from './objects-a.js'

const led = (c, x, y, color, lit, r = 2.6) => {
  ellipse(c, x, y, r, r, lit ? color : '#2a2f36')
  if (lit) glow(c, x, y, r * 4, [...hex(color)], 0.5)
}
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]

export function panel(c, w, h, env) {
  const power = on(env, 'power')
  box(c, 0, 0, w, h, 5, lin(c, 0, 0, w, h, [[0, '#59616c'], [1, '#2d333b']]), '#000a', 2)
  box(c, 8, 8, w - 16, h * 0.28, 3, '#0a1612', '#000')
  if (power) {
    for (let i = 0; i < 5; i++) line(c, 14, 14 + i * 5, 14 + (w - 30) * (0.3 + 0.6 * Math.abs(Math.sin(env.t * 1.5 + i))), 14 + i * 5, '#38e8a0', 2)
  }
  const cols = 4, rows = 2
  for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
    const x = 14 + k * ((w - 28) / cols), y = h * 0.48 + r * (h * 0.22)
    box(c, x, y, (w - 28) / cols - 8, h * 0.16, 2, '#1c2026')
    box(c, x + 3, power ? y + 2 : y + h * 0.07, (w - 28) / cols - 14, h * 0.07, 1, power ? '#2ec4b6' : '#8a909a')
  }
  for (let i = 0; i < 3; i++) led(c, w - 14 - i * 11, h - 11, power ? '#2ec4b6' : '#e63946', power || Math.sin(env.t * 4 + i) > 0)
}

export function fridge(c, w, h, env) {
  const power = on(env, 'power')
  const taken = on(env, 'gotVial')
  box(c, 0, 0, w, h, 8, lin(c, 0, 0, w, 0, [[0, '#9fb2bd'], [0.5, '#e4eef3'], [1, '#8499a6']]), '#0007', 3)
  box(c, 12, 14, w - 24, h * 0.62, 5, power ? lin(c, 0, 0, 0, h, [[0, '#cdf5ff'], [1, '#8fd6ea']]) : '#1a2229', '#0008', 2)
  if (power) {
    for (let s = 1; s < 4; s++) line(c, 14, 14 + s * (h * 0.15), w - 14, 14 + s * (h * 0.15), '#5aa6bb', 2)
    for (let i = 0; i < 6; i++) {
      if (taken && i === 2) continue
      const x = 24 + (i % 3) * ((w - 60) / 3), y = 14 + (Math.floor(i / 3) + 1) * (h * 0.15) - 22
      box(c, x, y, 10, 22, 3, ['#7cf7b0', '#f77cc0', '#7cc7f7'][i % 3], '#0005')
      glow(c, x + 5, y + 10, 18, [150, 255, 220], 0.25)
    }
    ellipse(c, w / 2, 14 + h * 0.62, w * 0.3, 8, 'rgba(210,245,255,0.25)')
  }
  box(c, 12, h * 0.72, w - 24, h * 0.22, 5, '#b9c9d2', '#0006', 2)
  box(c, w - 22, 26, 6, 52, 3, '#576570')
  box(c, w - 34, h * 0.76, 20, 8, 2, '#0a1318')
  line(c, w - 31, h * 0.76 + 4, w - 17, h * 0.76 + 4, power ? '#2ec4b6' : '#444', 2)
}

export function flaskrack(c, w, h, env) {
  box(c, 0, h * 0.78, w, h * 0.22, 3, lin(c, 0, 0, 0, h, [[0, '#8a6a46'], [1, '#4e3925']]), '#0006', 2)
  const taken = on(env, 'gotFlask')
  const flasks = [['#6ef0c0', 0.34], ['#f77cc0', 0.5], ['#7cb4f7', 0.42]]
  flasks.forEach(([col, lvl], i) => {
    if (taken && i === 0) return
    const x = 12 + i * (w - 24) / 3 + 4, fw = (w - 24) / 3 - 8
    poly(c, [[x + fw * 0.38, 4], [x + fw * 0.62, 4], [x + fw * 0.62, h * 0.3], [x + fw, h * 0.78], [x, h * 0.78], [x + fw * 0.38, h * 0.3]], 'rgba(210,235,245,0.35)', '#cfe8f0', 2)
    poly(c, [[x + 3, h * 0.78 - 2], [x + fw - 3, h * 0.78 - 2], [x + fw * 0.82, h * (0.78 - lvl * 0.5)], [x + fw * 0.18, h * (0.78 - lvl * 0.5)]], col)
    for (let b = 0; b < 3; b++) ellipse(c, x + fw / 2 + Math.sin(env.t * 2 + b + i) * 4, h * 0.7 - ((env.t * 12 + b * 9 + i * 5) % 22), 1.8, 1.8, 'rgba(255,255,255,0.7)')
  })
}

export function fusebox(c, w, h, env) {
  const power = on(env, 'power')
  box(c, 0, 0, w, h, 4, lin(c, 0, 0, w, h, [[0, '#6b727b'], [1, '#33383f']]), '#000a', 2)
  box(c, 8, 8, w - 16, h - 16, 3, '#16191e')
  const colors = ['#e63946', '#2ec4b6', '#f4a93b', '#4895ef']
  for (let i = 0; i < 4; i++) {
    const x = 14 + i * ((w - 28) / 4)
    box(c, x, 18, (w - 28) / 4 - 8, h * 0.42, 3, power ? colors[i] : shade(colors[i], -0.55), '#000')
    line(c, x + 4, h * 0.55, x + (w - 28) / 8 - 2, h * 0.7, '#9aa1ab', 2)
  }
  if (!power && Math.sin(env.t * 9) > 0.55) {
    c.strokeStyle = '#ffe066'; c.lineWidth = 2; c.beginPath()
    let x = w * 0.5, y = h * 0.55
    c.moveTo(x, y)
    for (let i = 0; i < 4; i++) { x += (rnd(i, Math.floor(env.t * 9)) - 0.5) * 18; y += 7; c.lineTo(x, y) }
    c.stroke(); glow(c, w / 2, h * 0.62, 36, [255, 220, 90], 0.5)
  }
  led(c, w - 16, h - 14, power ? '#38e8a0' : '#e63946', true, 3)
  box(c, w / 2 - 20, h * 0.8, 40, 8, 1, '#c9c3a8')
}

export function monitor(c, w, h, env) {
  const power = on(env, 'power')
  box(c, w * 0.38, h * 0.74, w * 0.24, h * 0.2, 2, '#2b3036')
  box(c, w * 0.22, h * 0.9, w * 0.56, h * 0.1, 3, '#3a4048')
  box(c, 0, 0, w, h * 0.78, 7, '#23272d', '#000', 3)
  box(c, 8, 8, w - 16, h * 0.78 - 16, 3, power ? '#04140d' : '#0a0c0f')
  if (power) {
    glow(c, w / 2, h * 0.38, w * 0.7, [60, 255, 150], 0.12)
    const rows = 5
    for (let i = 0; i < rows; i++) {
      line(c, 16, 18 + i * 11, 16 + (w - 40) * (0.35 + 0.55 * rnd(i, 3)), 18 + i * 11, '#37e68a', 3)
    }
    text(c, 'YEAR: 1984', w / 2, h * 0.5, 12, '#7dffb4', 'monospace')
    if (Math.sin(env.t * 5) > 0) box(c, w - 30, h * 0.78 - 22, 8, 3, 0, '#7dffb4')
  }
  led(c, w - 14, h * 0.78 - 5, power ? '#38e8a0' : '#555', power, 2)
}

export function terminal(c, w, h, env) {
  const power = on(env, 'power')
  box(c, w * 0.1, 0, w * 0.8, h * 0.52, 5, '#2a3038', '#000', 2)
  box(c, w * 0.1 + 6, 6, w * 0.8 - 12, h * 0.52 - 12, 2, power ? '#071a22' : '#0a0c0f')
  if (power) {
    text(c, 'PASSWORD:', w * 0.5, h * 0.2, 11, '#7dd3fc', 'monospace')
    if (Math.sin(env.t * 4) > 0) box(c, w * 0.5 + 38, h * 0.2 - 5, 7, 10, 0, '#7dd3fc')
  }
  poly(c, [[w * 0.04, h * 0.9], [w * 0.96, h * 0.9], [w * 0.9, h * 0.6], [w * 0.1, h * 0.6]], lin(c, 0, 0, 0, h, [[0, '#5a626c'], [1, '#2a3038']]), '#000', 2)
  for (let r = 0; r < 3; r++) for (let k = 0; k < 11; k++) {
    const x = w * (0.14 + k * 0.07) - r * 2, y = h * (0.64 + r * 0.08)
    box(c, x, y, w * 0.05, h * 0.055, 1, '#c9d0d8')
  }
}

export function serverrack(c, w, h, env) {
  box(c, 0, 0, w, h, 4, '#14181e', '#000', 3)
  const units = Math.floor((h - 20) / 22)
  for (let u = 0; u < units; u++) {
    const y = 10 + u * 22
    box(c, 6, y, w - 12, 18, 2, lin(c, 0, y, 0, y + 18, [[0, '#3a424c'], [1, '#232830']]), '#000')
    for (let k = 0; k < 8; k++) line(c, 12 + k * 6, y + 5, 12 + k * 6, y + 13, '#0a0c0f', 2)
    for (let k = 0; k < 4; k++) {
      const blink = rnd(u * 7 + k, Math.floor(env.t * (2 + (u % 3)))) > 0.35
      led(c, w - 14 - k * 9, y + 9, k % 2 ? '#38e8a0' : '#f4a93b', blink, 2)
    }
  }
  for (let i = 0; i < 5; i++) {
    c.beginPath(); c.moveTo(10 + i * 14, h); c.bezierCurveTo(10 + i * 14, h - 20, 30 + i * 8, h - 10, 24 + i * 12, h - 34)
    c.strokeStyle = ['#2a6fdb', '#d6a21e', '#2f9e6a', '#c0392b', '#7d5ba6'][i]; c.lineWidth = 3; c.stroke()
  }
}

export function poster(c, w, h) {
  c.save()
  c.rotate(-0.025)
  box(c, 0, 0, w, h, 2, lin(c, 0, 0, w, h, [[0, '#efe3b8'], [1, '#d3c28a']]), '#0005', 1.5)
  box(c, 8, 8, w - 16, h - 16, 1, null, '#5b4a2a', 2)
  const cx = w / 2, cy = h * 0.4
  for (let i = 0; i < 3; i++) {
    c.beginPath(); c.ellipse(cx, cy, w * 0.34, w * 0.13, (i * Math.PI) / 3, 0, TAU)
    c.strokeStyle = '#2a4a6b'; c.lineWidth = 2; c.stroke()
  }
  ellipse(c, cx, cy, 8, 8, '#c0392b')
  for (const [x, y] of [[cx + w * 0.3, cy], [cx - w * 0.15, cy - w * 0.11], [cx - w * 0.15, cy + w * 0.11]]) ellipse(c, x, y, 3.4, 3.4, '#2a4a6b')
  text(c, 'ATOM', cx, h * 0.78, Math.min(30, w * 0.24), '#3b2a14')
  text(c, 'PHYSICS 101', cx, h * 0.9, 9, '#5b4a2a', 'Segoe UI, sans-serif')
  for (const [x, y] of [[0, 0], [w, 0]]) poly(c, [[x - 9, y], [x + 9, y], [x, y + 12]], 'rgba(230,220,170,0.9)')
  c.restore()
}

export function locker(c, w, h, env) {
  const open = on(env, 'gotCore')
  box(c, 0, 0, w, h, 4, lin(c, 0, 0, w, 0, [[0, '#53606b'], [0.5, '#8a98a4'], [1, '#46525c']]), '#000a', 3)
  if (open) {
    box(c, 8, 8, w - 16, h - 16, 2, '#0a0d10')
    c.save(); c.translate(8, 8); c.scale(0.3, 1)
    box(c, 0, 0, w - 16, h - 16, 2, lin(c, 0, 0, w, 0, [[0, '#8a98a4'], [1, '#46525c']]), '#000', 2)
    c.restore()
    glow(c, w * 0.62, h * 0.5, w * 0.5, [120, 255, 200], 0.35)
    return
  }
  for (let i = 0; i < 6; i++) box(c, w * 0.2, 14 + i * 7, w * 0.6, 3, 1, '#14191e')
  box(c, w * 0.3, h * 0.2, w * 0.4, 14, 2, '#d9d5c0', '#0005')
  text(c, '07', w / 2, h * 0.2 + 7, 9, '#222', 'monospace')
  ellipse(c, w / 2, h * 0.5, w * 0.24, w * 0.24, '#1c2126')
  ellipse(c, w / 2, h * 0.5, w * 0.19, w * 0.19, lin(c, 0, 0, w, h, [[0, '#d3d8df'], [1, '#6b727d']]))
  line(c, w / 2, h * 0.5, w / 2 + w * 0.12, h * 0.5 - w * 0.08, '#e63946', 3)
  box(c, w * 0.42, h * 0.72, w * 0.16, 7, 2, '#c9a13a')
}

export function console_(c, w, h, env) {
  poly(c, [[w * 0.06, h * 0.28], [w * 0.94, h * 0.28], [w, h], [0, h]], lin(c, 0, 0, 0, h, [[0, '#56616b'], [1, '#262c33']]), '#000a', 2)
  box(c, w * 0.2, 0, w * 0.6, h * 0.34, 4, '#10161b', '#000', 2)
  c.beginPath()
  for (let x = 0; x <= w * 0.56; x += 3) {
    const y = h * 0.17 + Math.sin(x * 0.16 + env.t * 5) * h * 0.08 * Math.sin(x * 0.03 + env.t)
    x ? c.lineTo(w * 0.22 + x, y) : c.moveTo(w * 0.22 + x, y)
  }
  c.strokeStyle = '#38e8a0'; c.lineWidth = 2; c.stroke()
  for (let i = 0; i < 5; i++) {
    const x = w * (0.12 + i * 0.1), y = h * 0.52
    box(c, x, y, 6, h * 0.26, 2, '#0e1216')
    box(c, x - 2, y + h * 0.26 * (0.2 + 0.6 * rnd(i, 9)), 10, 6, 2, '#c9d0d8')
  }
  for (let i = 0; i < 6; i++) led(c, w * 0.62 + (i % 3) * 14, h * 0.55 + Math.floor(i / 3) * 14, ['#2ec4b6', '#f4a93b', '#4895ef'][i % 3], rnd(i, Math.floor(env.t * 2)) > 0.4, 3.5)
  ellipse(c, w * 0.84, h * 0.72, 13, 13, '#4a0e12')
  ellipse(c, w * 0.84, h * 0.72 - 2, 10, 10, lin(c, 0, 0, 0, h, [[0, '#ff6b6b'], [1, '#c0171f']]))
}

export function piano(c, w, h, env) {
  box(c, 0, 0, w, h * 0.5, 8, lin(c, 0, 0, w, h, [[0, '#33343b'], [0.4, '#16161b'], [1, '#0b0b0e']]), '#000', 2)
  line(c, 10, 5, w * 0.7, 5, 'rgba(255,255,255,0.25)', 2)
  box(c, w * 0.2, h * 0.08, w * 0.6, h * 0.22, 3, '#1b1b20', '#000')
  for (let i = 0; i < 3; i++) line(c, w * 0.26, h * 0.14 + i * 7, w * 0.74, h * 0.14 + i * 7, '#6b6355', 1)
  box(c, 4, h * 0.5, w - 8, h * 0.18, 2, '#101014')
  const n = Math.floor((w - 16) / 13)
  for (let i = 0; i < n; i++) box(c, 8 + i * 13, h * 0.5, 11.5, h * 0.3, 1.5, lin(c, 0, h * 0.5, 0, h * 0.8, [[0, '#fff'], [1, '#d9d5c8']]), '#0004')
  for (let i = 0; i < n - 1; i++) if (![2, 6].includes(i % 7)) box(c, 8 + i * 13 + 8, h * 0.5, 8, h * 0.19, 1, '#0b0b0e')
  box(c, 0, h * 0.8, w, h * 0.2, 4, '#14141a', '#000')
  for (const x of [w * 0.06, w * 0.94 - 8]) box(c, x, h * 0.82, 8, h * 0.18, 2, '#0b0b0e')
  if (on(env, 'gotBlade')) glow(c, w / 2, h * 0.3, w * 0.4, [255, 190, 90], 0.15)
}

export function statue(c, w, h, env) {
  const stone = lin(c, 0, 0, w, 0, [[0, '#8e8e9c'], [0.5, '#c8c8d4'], [1, '#6a6a78']])
  box(c, 0, h * 0.82, w, h * 0.18, 3, lin(c, 0, 0, w, 0, [[0, '#6a6a78'], [1, '#43434f']]), '#0007', 2)
  box(c, w * 0.12, h * 0.74, w * 0.76, h * 0.1, 2, '#7d7d8a', '#0006')
  box(c, w * 0.28, h * 0.5, w * 0.17, h * 0.26, 2, stone, '#0006')
  box(c, w * 0.55, h * 0.5, w * 0.17, h * 0.26, 2, stone, '#0006')
  poly(c, [[w * 0.18, h * 0.18], [w * 0.82, h * 0.18], [w * 0.74, h * 0.52], [w * 0.26, h * 0.52]], stone, '#0006', 2)
  ellipse(c, w / 2, h * 0.1, w * 0.19, w * 0.19, stone)
  line(c, w * 0.38, h * 0.1, w * 0.62, h * 0.1, '#16161c', 3)
  box(c, w * 0.04, h * 0.22, w * 0.16, h * 0.3, 4, stone, '#0006')
  box(c, w * 0.8, h * 0.22, w * 0.16, h * 0.3, 4, stone, '#0006')
  if (!on(env, 'gotHandle')) box(c, w * 0.8, h * 0.46, w * 0.28, 9, 2, '#8a5a3b', '#0006') // the wooden handle in its hand
  line(c, w * 0.5, h * 0.2, w * 0.5, h * 0.5, '#0003', 2)
}

export function gate(c, w, h, env) {
  const open = on(env, 'gateOpen')
  box(c, 0, 0, w, h * 0.06, 2, '#2a2c32', '#000')
  box(c, 0, 0, 10, h, 2, '#2a2c32', '#000')
  box(c, w - 10, 0, 10, h, 2, '#2a2c32', '#000')
  c.save()
  c.beginPath(); c.rect(10, h * 0.06, w - 20, h); c.clip()
  if (open) c.translate(0, -h * 0.82)
  const n = Math.floor((w - 20) / 17)
  for (let i = 0; i < n; i++) {
    const x = 18 + i * ((w - 36) / (n - 1))
    box(c, x - 2.5, h * 0.06, 5, h, 1, lin(c, x - 3, 0, x + 3, 0, [[0, '#2a2c32'], [0.5, '#6a6f7a'], [1, '#22242a']]))
    poly(c, [[x - 5, h * 0.06 + 14], [x + 5, h * 0.06 + 14], [x, h * 0.06]], '#6a6f7a')
  }
  for (const y of [h * 0.28, h * 0.7]) box(c, 10, y, w - 20, 7, 1, '#3a3d44', '#000')
  if (!open) {
    box(c, w / 2 - 12, h * 0.46, 24, 20, 3, lin(c, 0, 0, 24, 20, [[0, '#c9a13a'], [1, '#7a5e14']]), '#000')
    c.beginPath(); c.arc(w / 2, h * 0.46, 8, Math.PI, 0); c.strokeStyle = '#b8bcc4'; c.lineWidth = 3; c.stroke()
    const lit = Math.floor(env.t * 2) % 2
    for (const [i, x] of [w * 0.25, w * 0.75].entries()) { ellipse(c, x, h * 0.62, 6, 8, '#3a2a14'); flame(c, x, h * 0.62 - 2, 3.5, env.t, i + (lit ? 0 : 3), [255, 150, 60]) }
  }
  c.restore()
}

export function coffin(c, w, h, env) {
  const open = on(env, 'gotAmulet')
  ellipse(c, w / 2, h - 2, w * 0.48, 7, 'rgba(0,0,0,0.4)')
  const pts = [[w * 0.22, 0], [w * 0.78, 0], [w, h * 0.34], [w * 0.8, h], [w * 0.2, h], [0, h * 0.34]]
  poly(c, pts, lin(c, 0, 0, w, h, [[0, '#6a4630'], [0.5, '#4a2f1f'], [1, '#2e1c12']]), '#000a', 3)
  poly(c, pts.map(([x, y]) => [w / 2 + (x - w / 2) * 0.82, h / 2 + (y - h / 2) * 0.78]), null, '#c9a13a66', 2)
  box(c, w / 2 - 4, h * 0.12, 8, h * 0.66, 1, '#c9a13a')
  box(c, w / 2 - 18, h * 0.3, 36, 8, 1, '#c9a13a')
  if (open) {
    poly(c, [[w * 0.24, 0], [w * 0.5, 0], [w * 0.5, h * 0.1], [w * 0.2, h * 0.1]], '#050303')
    glow(c, w * 0.36, h * 0.05, w * 0.3, [120, 255, 200], 0.35 + 0.1 * Math.sin(env.t * 3))
  }
}

export function altar(c, w, h, env) {
  const lit = on(env, 'altarOn')
  box(c, 0, h * 0.34, w, h * 0.66, 4, lin(c, 0, 0, w, 0, [[0, '#5d5d68'], [0.5, '#8a8a96'], [1, '#4a4a54']]), '#000a', 3)
  box(c, -6, h * 0.28, w + 12, h * 0.1, 3, '#9a9aa6', '#000a')
  for (let i = 0; i < 4; i++) text(c, ['ᚠ', 'ᚢ', 'ᚦ', 'ᚨ'][i], w * (0.2 + i * 0.2), h * 0.68, 18, lit ? '#7dd3fc' : '#3a3a44', 'serif')
  box(c, w / 2 - 22, h * 0.2, 44, h * 0.1, 4, '#3a3a44', '#000')
  poly(c, [[w / 2 - 24, h * 0.2], [w / 2 + 24, h * 0.2], [w / 2 + 14, h * 0.1], [w / 2 - 14, h * 0.1]], '#2a2a32', '#000')
  flame(c, w / 2, h * 0.06, lit ? 9 : 4.5, env.t, 2, lit ? [90, 190, 255] : [255, 120, 50])
  if (lit) glow(c, w / 2, h * 0.1, w * 1.1, [90, 190, 255], 0.28)
}

export function mirror(c, w, h, env) {
  box(c, 0, 0, w, h, w * 0.4, lin(c, 0, 0, w, h, [[0, '#e8c566'], [0.5, '#8a641a'], [1, '#e8c566']]), '#000a', 3)
  c.save()
  rr(c, 10, 10, w - 20, h - 20, w * 0.3)
  c.clip()
  c.fillStyle = lin(c, 0, 0, w, h, [[0, '#2b3a55'], [0.5, '#9fc0e0'], [1, '#24324a']])
  c.fillRect(0, 0, w, h)
  const sweep = ((env.t * 0.25) % 1.6 - 0.3) * (w + h)
  poly(c, [[sweep, 0], [sweep + 16, 0], [sweep - h * 0.4 + 16, h], [sweep - h * 0.4, h]], 'rgba(255,255,255,0.28)')
  ellipse(c, w / 2, h * 0.58, w * 0.14, h * 0.2, 'rgba(10,12,20,0.55)') // dim reflection
  ellipse(c, w / 2, h * 0.3, w * 0.1, w * 0.1, 'rgba(10,12,20,0.55)')
  if (!on(env, 'mirrorDone')) {
    line(c, w * 0.2, h * 0.1, w * 0.55, h * 0.45, '#ffffffaa', 1.5)
    line(c, w * 0.55, h * 0.45, w * 0.4, h * 0.8, '#ffffffaa', 1.5)
    line(c, w * 0.55, h * 0.45, w * 0.85, h * 0.6, '#ffffffaa', 1.5)
  }
  c.restore()
}
export { console_ as console }
