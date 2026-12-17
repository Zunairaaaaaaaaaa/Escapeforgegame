// Object illustrations, part 1: furniture, library and doors.
// Each drawer is (c, w, h, env): c = 2D context, (0,0)-(w,h) = the object's box,
// env = { t (seconds), game (flags), o (the object), scene, open (door 0..1) }.
import { TAU, rnd, shade, rr, lin, rad, box, ellipse, poly, glow, line, text, BOOKS } from './helpers.js'

export const on = (env, ...flags) => flags.some((f) => env.game.flags.has(f))
const wood = (env, d = '#6b4a2f') => env.scene.wood ?? d

function flame(c, x, y, s, t, seed, color = [255, 190, 80]) {
  const f = 0.85 + 0.15 * Math.sin(t * 11 + seed * 5) + 0.08 * Math.sin(t * 23 + seed)
  glow(c, x, y - s * 0.4, s * 5 * f, color, 0.35)
  c.beginPath()
  c.moveTo(x, y + s * 0.5)
  c.bezierCurveTo(x - s * 0.7, y, x - s * 0.3, y - s * 0.8 * f, x, y - s * 1.5 * f)
  c.bezierCurveTo(x + s * 0.3, y - s * 0.8 * f, x + s * 0.7, y, x, y + s * 0.5)
  c.fillStyle = lin(c, x, y - s * 1.5, x, y + s * 0.5, [[0, '#fff3b0'], [0.5, `rgb(${color})`], [1, '#e85d04']])
  c.fill()
}
export { flame }

export function bookshelf(c, w, h, env) {
  const wd = wood(env)
  box(c, 0, 0, w, h, 6, lin(c, 0, 0, w, 0, [[0, shade(wd, -0.3)], [0.5, wd], [1, shade(wd, -0.35)]]), '#0006', 2)
  box(c, 8, 12, w - 16, h - 20, 3, '#1a110b')
  const rows = Math.max(3, Math.round(h / 72))
  const rh = (h - 20) / rows
  for (let r = 0; r < rows; r++) {
    const y0 = 12 + r * rh
    let x = 12
    for (let i = 0; x < w - 22; i++) {
      const k = i + r * 40
      const bw = 8 + rnd(k) * 12
      const bh = rh * (0.6 + rnd(k, 1) * 0.3)
      const col = BOOKS[Math.floor(rnd(k, 2) * BOOKS.length)]
      if (rnd(k, 3) > 0.9) { // a book lying flat
        box(c, x, y0 + rh - 9 - 8, bw * 2, 8, 1, col)
        x += bw * 2 + 2
        continue
      }
      box(c, x, y0 + rh - 7 - bh, bw, bh, 1.5, lin(c, x, 0, x + bw, 0, [[0, shade(col, 0.15)], [1, shade(col, -0.25)]]))
      line(c, x + 2, y0 + rh - 7 - bh + 6, x + bw - 2, y0 + rh - 7 - bh + 6, '#ffffff55', 1)
      x += bw + 1.5
    }
    box(c, 6, y0 + rh - 7, w - 12, 8, 2, shade(wd, 0.1), '#0004')
  }
  box(c, -5, -3, w + 10, 12, 3, shade(wd, 0.18), '#0005')
}

export function painting(c, w, h, env) {
  const lifted = on(env, 'noteFound')
  const seed = [...env.o.id].reduce((a, ch) => a + ch.charCodeAt(0), 0)
  if (lifted) { // the note taped behind
    c.save()
    c.translate(w * 0.62, h * 0.5)
    c.rotate(0.12)
    box(c, 0, 0, 34, 42, 2, '#f1e7c9', '#0004')
    for (let i = 0; i < 4; i++) line(c, 5, 9 + i * 8, 29, 9 + i * 8, '#5b4a2a', 1.5)
    c.restore()
  }
  c.save()
  if (lifted) {
    c.translate(6, 0)
    c.rotate(-0.16)
  }
  box(c, 0, 0, w, h, 4, lin(c, 0, 0, w, h, [[0, '#e8c566'], [0.5, '#a67c1f'], [1, '#e8c566']]), '#0007', 2)
  box(c, 7, 7, w - 14, h - 14, 2, '#5a3f10')
  c.save()
  rr(c, 10, 10, w - 20, h - 20, 1)
  c.clip()
  const hues = [['#ffb26b', '#6a4c93'], ['#9ad1d4', '#2a6f97'], ['#f7a072', '#3d405b']][seed % 3]
  c.fillStyle = lin(c, 0, 0, 0, h, [[0, hues[0]], [1, hues[1]]])
  c.fillRect(0, 0, w, h)
  ellipse(c, w * 0.7, h * 0.32, 11, 11, 'rgba(255,245,200,0.9)')
  poly(c, [[0, h * 0.75], [w * 0.28, h * 0.4], [w * 0.5, h * 0.7], [w * 0.75, h * 0.45], [w, h * 0.72], [w, h], [0, h]], '#2d5a4a')
  poly(c, [[0, h * 0.88], [w * 0.4, h * 0.65], [w, h * 0.9], [w, h], [0, h]], '#1f3d33')
  c.restore()
  c.restore()
}

export function portrait(c, w, h, env) {
  c.beginPath()
  c.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, TAU)
  c.fillStyle = lin(c, 0, 0, w, h, [[0, '#e8c566'], [0.5, '#8a641a'], [1, '#e8c566']])
  c.fill()
  c.strokeStyle = '#0007'
  c.lineWidth = 2
  c.stroke()
  c.beginPath()
  c.ellipse(w / 2, h / 2, w / 2 - 9, h / 2 - 9, 0, 0, TAU)
  c.fillStyle = rad(c, w / 2, h * 0.4, 5, w * 0.6, [[0, '#4a3b2a'], [1, '#120c08']])
  c.fill()
  c.save()
  c.beginPath()
  c.ellipse(w / 2, h / 2, w / 2 - 9, h / 2 - 9, 0, 0, TAU)
  c.clip()
  poly(c, [[w * 0.15, h], [w * 0.22, h * 0.72], [w * 0.5, h * 0.64], [w * 0.78, h * 0.72], [w * 0.85, h]], '#1b1426')
  ellipse(c, w / 2, h * 0.45, w * 0.14, h * 0.19, '#c9b79a')
  ellipse(c, w / 2, h * 0.32, w * 0.17, h * 0.11, '#2a1d16') // hair
  const blink = Math.sin(env.t * 1.3) > 0.97 ? 0.5 : 3
  for (const dx of [-1, 1]) {
    ellipse(c, w / 2 + dx * w * 0.06, h * 0.43, 3.4, blink, '#e9f3ff')
    glow(c, w / 2 + dx * w * 0.06, h * 0.43, 9, [180, 220, 255], 0.35 + 0.2 * Math.sin(env.t * 2))
  }
  c.restore()
}

export function clock(c, w, h) {
  const r = Math.min(w, h) / 2
  const cx = w / 2, cy = h / 2
  ellipse(c, cx, cy, r, r, lin(c, 0, 0, w, h, [[0, '#e9c46a'], [1, '#8a641a']]))
  ellipse(c, cx, cy, r - 4, r - 4, '#f6efdc')
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU
    line(c, cx + Math.sin(a) * (r - 6), cy - Math.cos(a) * (r - 6), cx + Math.sin(a) * (r - (i % 3 ? 9 : 13)), cy - Math.cos(a) * (r - (i % 3 ? 9 : 13)), '#3a2a12', i % 3 ? 1 : 2)
  }
  line(c, cx, cy, cx + Math.sin(2.2) * r * 0.5, cy - Math.cos(2.2) * r * 0.5, '#2a1d0e', 3) // stopped hands
  line(c, cx, cy, cx + Math.sin(0.5) * r * 0.7, cy - Math.cos(0.5) * r * 0.7, '#2a1d0e', 2)
  ellipse(c, cx, cy, 3, 3, '#a02b2b')
}

export function desk(c, w, h, env) {
  const wd = wood(env, '#8a5a3b')
  // things on top
  box(c, w * 0.08, -9, 50, 8, 1, '#efe6cc', '#0003')
  box(c, w * 0.08 + 4, -16, 42, 8, 1, '#f6efdc', '#0003')
  box(c, w * 0.62, -22, 16, 22, 3, '#1b2a42') // inkwell
  line(c, w * 0.62 + 8, -22, w * 0.62 + 20, -48, '#e9e2cf', 2)
  box(c, w * 0.78, -14, 30, 14, 2, '#7a2b2b', '#0004')
  box(c, 0, 0, w, h * 0.17, 4, lin(c, 0, 0, 0, h * 0.17, [[0, shade(wd, 0.2)], [1, wd]]), '#0005', 2)
  box(c, 6, h * 0.17, w - 12, h * 0.72, 3, shade(wd, -0.15), '#0005')
  for (const lx of [8, w - 24]) box(c, lx, h * 0.86, 16, h * 0.14, 2, shade(wd, -0.3))
  const drawerOpen = on(env, 'drawerOpen')
  for (let i = 0; i < 2; i++) {
    const x = 14 + i * (w / 2 - 6)
    const dw = w / 2 - 20
    const out = i === 0 && drawerOpen ? 10 : 0
    if (out) box(c, x + 3, h * 0.2, dw - 6, h * 0.62, 3, '#120a05') // dark gap
    box(c, x, h * 0.22 + out, dw, h * 0.6, 3, lin(c, 0, 0, 0, h, [[0, shade(wd, 0.1)], [1, shade(wd, -0.1)]]), '#0006')
    box(c, x + 6, h * 0.28 + out, dw - 12, h * 0.48, 2, null, shade(wd, 0.25), 1)
    ellipse(c, x + dw / 2, h * 0.52 + out, 5, 5, '#d4a93a')
    if (!drawerOpen && i === 0) { // a small keypad lock
      box(c, x + dw / 2 - 12, h * 0.32, 24, 12, 2, '#1c1c24', '#555')
      for (let k = 0; k < 3; k++) ellipse(c, x + dw / 2 - 7 + k * 7, h * 0.32 + 6, 1.8, 1.8, k === 2 ? '#e63946' : '#666')
    }
  }
}

// --- doors ------------------------------------------------------------------------------
function leaf(c, w, h, style, env) {
  const accent = env.scene.accent ?? '#f4a93b'
  if (style === 'steel') {
    box(c, 0, 0, w, h, 4, lin(c, 0, 0, w, 0, [[0, '#7d8a96'], [0.5, '#b8c3cc'], [1, '#6f7b86']]), '#0006', 2)
    for (let y = 40; y < h - 40; y += 60) line(c, 4, y, w - 4, y, '#0004', 2)
    box(c, w - 42, h * 0.42, 28, 46, 4, '#10151c', '#445')
    for (let i = 0; i < 6; i++) box(c, w - 38 + (i % 3) * 9, h * 0.42 + 6 + Math.floor(i / 3) * 10, 7, 7, 1, '#2a3340')
    ellipse(c, w - 28, h * 0.42 + 38, 3.2, 3.2, env.open > 0.1 ? '#2ec4b6' : accent)
    for (let x = 0; x < w; x += 22) poly(c, [[x, h - 22], [x + 11, h - 22], [x + 22, h], [x + 11, h]], x % 44 ? '#f4c430' : '#222')
    return
  }
  if (style === 'bunker') {
    box(c, 0, 0, w, h, 6, lin(c, 0, 0, w, h, [[0, '#4d5a50'], [1, '#2b342d']]), '#000a', 3)
    for (let i = 0; i < 14; i++) {
      ellipse(c, 10, 14 + i * ((h - 28) / 13), 2.6, 2.6, '#8a968c')
      ellipse(c, w - 10, 14 + i * ((h - 28) / 13), 2.6, 2.6, '#8a968c')
    }
    for (let x = 0; x < w; x += 26) poly(c, [[x, 0], [x + 13, 0], [x + 26, 22], [x + 13, 22]], x % 52 ? '#f4c430' : '#1a1a1a')
    ellipse(c, w / 2, h * 0.52, 44, 44, '#1d241f')
    ellipse(c, w / 2, h * 0.52, 38, 38, lin(c, 0, h * 0.4, w, h * 0.6, [[0, '#9aa79c'], [1, '#56625a']]))
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU
      line(c, w / 2, h * 0.52, w / 2 + Math.cos(a) * 36, h * 0.52 + Math.sin(a) * 36, '#2b342d', 6)
    }
    ellipse(c, w / 2, h * 0.52, 9, 9, '#c9d3cb')
    return
  }
  if (style === 'iron') {
    box(c, 0, 0, w, h, 8, lin(c, 0, 0, w, 0, [[0, '#4a3321'], [0.5, '#6a4a30'], [1, '#3e2a1b']]), '#000a', 3)
    for (let x = w / 5; x < w; x += w / 5) line(c, x, 4, x, h - 4, '#0006', 2)
    for (const y of [h * 0.18, h * 0.5, h * 0.82]) {
      box(c, 0, y - 8, w, 16, 2, '#2a2d33', '#000')
      for (let x = 10; x < w; x += 26) ellipse(c, x, y, 2.4, 2.4, '#7a828c')
    }
    c.beginPath(); c.arc(w * 0.78, h * 0.54, 11, 0, TAU); c.strokeStyle = '#8a8f98'; c.lineWidth = 4; c.stroke()
    return
  }
  // wood / glass
  const wd = wood(env, '#7a5436')
  box(c, 0, 0, w, h, 5, lin(c, 0, 0, w, 0, [[0, shade(wd, -0.15)], [0.5, wd], [1, shade(wd, -0.25)]]), '#0007', 2)
  const glass = style === 'glass'
  const panels = glass ? [[14, 18, w - 28, h * 0.4, true], [14, h * 0.55, w - 28, h * 0.38, false]] : [[16, 18, w - 32, h * 0.38, false], [16, h * 0.5, w - 32, h * 0.43, false]]
  for (const [x, y, pw, ph, gl] of panels) {
    if (gl) {
      box(c, x, y, pw, ph, 3, lin(c, x, y, x + pw, y + ph, [[0, '#cfe8ff'], [1, '#7fb3d9']]), '#0008', 2)
      line(c, x + pw / 2, y, x + pw / 2, y + ph, '#3a2a1c', 3)
      line(c, x, y + ph / 2, x + pw, y + ph / 2, '#3a2a1c', 3)
    } else {
      box(c, x, y, pw, ph, 3, shade(wd, -0.12), shade(wd, 0.2), 2)
      box(c, x + 6, y + 6, pw - 12, ph - 12, 2, shade(wd, 0.06), '#0003')
    }
  }
  ellipse(c, w - 20, h * 0.52, 7, 7, lin(c, 0, 0, 14, 14, [[0, '#f1d27a'], [1, '#a37b1c']]))
  box(c, w - 24, h * 0.52 + 12, 8, 14, 2, '#c9a13a')
  // lock: brass escutcheon with a keyhole, so it is clear this door needs a key
  box(c, w - 34, h * 0.52 + 30, 28, 40, 6, lin(c, 0, 0, 28, 40, [[0, '#f1d27a'], [1, '#8a641a']]), '#0007', 2)
  ellipse(c, w - 20, h * 0.52 + 46, 4.5, 4.5, '#1a1208')
  poly(c, [[w - 22.5, h * 0.52 + 48], [w - 17.5, h * 0.52 + 48], [w - 18.5, h * 0.52 + 60], [w - 21.5, h * 0.52 + 60]], '#1a1208')
}

export function door(c, w, h, env) {
  const style = env.scene.doorStyle ?? 'wood'
  const open = env.open ?? 0
  const frame = style === 'steel' ? '#46515c' : style === 'bunker' ? '#2a312c' : style === 'iron' ? '#2d2a28' : shade(wood(env, '#5a3e2b'), -0.35)
  box(c, -9, -10, w + 18, h + 10, 7, frame, '#000a', 2)
  // what is behind the door
  c.save()
  c.beginPath(); c.rect(0, 0, w, h); c.clip()
  c.fillStyle = open > 0 ? lin(c, 0, 0, 0, h, [[0, '#fff8dc'], [1, '#ffd98a']]) : '#0b0b10'
  c.fillRect(0, 0, w, h)
  if (open > 0) glow(c, w * 0.5, h * 0.5, w * (0.6 + open), [255, 240, 190], 0.8 * open)
  if (style === 'mansion') {
    for (const side of [0, 1]) {
      c.save()
      c.translate(side ? w : 0, 0)
      c.scale((side ? -1 : 1) * (1 - open * 0.92), 1)
      c.beginPath(); c.rect(0, 0, w / 2, h); c.clip()
      leaf(c, w, h, 'wood', { ...env, scene: { ...env.scene, wood: '#3c2230' } })
      c.restore()
    }
    line(c, w / 2, 0, w / 2, h, '#0008', 2)
  } else {
    c.save()
    c.scale(1 - open * 0.92, 1)
    leaf(c, w, h, style, env)
    c.restore()
  }
  c.restore()
  if (style === 'mansion') { // gold trim
    c.strokeStyle = '#d4a93a'; c.lineWidth = 3
    c.strokeRect(2, 2, w - 4, h - 4)
  }
  // arch light over the door
  if (open > 0) glow(c, w / 2, h * 0.5, w * 1.4, [255, 230, 160], 0.25 * open)
}

export function globe(c, w, h, env) {
  const r = Math.min(w * 0.46, h * 0.36)
  const cx = w / 2, cy = h * 0.4
  ellipse(c, w / 2, h - 5, w * 0.38, 6, 'rgba(0,0,0,0.3)')
  box(c, w / 2 - 4, cy + r * 0.8, 8, h - cy - r * 0.8 - 8, 2, '#6b4a2f')
  ellipse(c, w / 2, h - 12, w * 0.32, 9, lin(c, 0, 0, w, 0, [[0, '#7a5436'], [1, '#3e2a1b']]))
  c.save()
  c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.clip()
  c.fillStyle = rad(c, cx - r * 0.3, cy - r * 0.3, 2, r * 1.2, [[0, '#6bb8e8'], [1, '#1c4e80']])
  c.fillRect(0, 0, w, h)
  const off = (env.t * 14) % (r * 3)
  for (let k = -1; k < 2; k++) for (let i = 0; i < 5; i++) {
    ellipse(c, cx - r * 1.5 + off + k * r * 3 + rnd(i) * r * 2.4, cy + (rnd(i, 4) - 0.5) * r * 1.4, 8 + rnd(i, 2) * 16, 6 + rnd(i, 3) * 11, i % 2 ? '#5f9b5a' : '#b08a4f')
  }
  c.restore()
  c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.strokeStyle = '#0006'; c.lineWidth = 2; c.stroke()
  ellipse(c, cx - r * 0.35, cy - r * 0.4, r * 0.25, r * 0.14, 'rgba(255,255,255,0.28)')
  c.beginPath(); c.arc(cx, cy, r + 5, Math.PI * 0.62, Math.PI * 2.38); c.strokeStyle = '#c9a13a'; c.lineWidth = 4; c.stroke()
}

export function lamp(c, w, h, env) {
  const cx = w / 2
  glow(c, cx, h * 0.22, 90, [255, 205, 120], 0.3 + 0.03 * Math.sin(env.t * 3))
  ellipse(c, cx, h - 5, w * 0.42, 5, '#0004')
  ellipse(c, cx, h - 8, w * 0.38, 6, '#3a3a3a')
  box(c, cx - 2.5, h * 0.38, 5, h * 0.58, 2, '#b08a3a')
  poly(c, [[cx - w * 0.22, h * 0.38], [cx + w * 0.22, h * 0.38], [cx + w * 0.46, h * 0.06], [cx - w * 0.46, h * 0.06]], lin(c, 0, 0, w, 0, [[0, '#f6d58a'], [0.5, '#fff0c2'], [1, '#e0b865']]), '#0004')
  ellipse(c, cx, h * 0.06, w * 0.46, 4, '#fff6d6')
}

export function chest(c, w, h, env) {
  const wd = wood(env, '#8a5a3b')
  const open = on(env, 'chestOpen')
  box(c, 0, h * 0.35, w, h * 0.65, 4, lin(c, 0, 0, 0, h, [[0, shade(wd, 0.1)], [1, shade(wd, -0.25)]]), '#0007', 2)
  for (let y = h * 0.5; y < h; y += h * 0.16) line(c, 3, y, w - 3, y, '#0003', 1)
  if (open) {
    box(c, 6, h * 0.33, w - 12, 10, 2, '#2a1608')
    glow(c, w / 2, h * 0.3, w * 0.5, [255, 215, 110], 0.6)
    c.save() // lid swung open behind
    c.translate(0, h * 0.33)
    box(c, 4, -h * 0.5, w - 8, h * 0.4, 8, shade(wd, -0.1), '#0007', 2)
    c.restore()
  } else {
    c.beginPath()
    c.moveTo(0, h * 0.37); c.lineTo(0, h * 0.2); c.quadraticCurveTo(w / 2, -h * 0.2, w, h * 0.2); c.lineTo(w, h * 0.37); c.closePath()
    c.fillStyle = lin(c, 0, 0, 0, h * 0.4, [[0, shade(wd, 0.22)], [1, wd]]); c.fill(); c.strokeStyle = '#0007'; c.lineWidth = 2; c.stroke()
  }
  for (const x of [w * 0.14, w * 0.8]) box(c, x, h * 0.16, 12, h * 0.84, 1, '#3a3d44', '#000')
  box(c, w / 2 - 11, h * 0.34, 22, 28, 4, lin(c, 0, 0, 22, 28, [[0, '#f1d27a'], [1, '#a37b1c']]), '#0006')
  ellipse(c, w / 2, h * 0.34 + 11, 3, 3, '#2a1d0e')
}

export function rug(c, w, h, env) {
  poly(c, [[w * 0.1, 0], [w * 0.9, 0], [w, h], [0, h]], lin(c, 0, 0, 0, h, [[0, '#7a2330'], [1, '#a3303f']]), '#0005', 2)
  poly(c, [[w * 0.16, h * 0.18], [w * 0.84, h * 0.18], [w * 0.9, h * 0.82], [w * 0.1, h * 0.82]], null, '#e8c566', 2)
  for (let i = 0; i < 6; i++) {
    const x = w * 0.22 + i * w * 0.113
    poly(c, [[x, h * 0.5 - 8], [x + 9, h * 0.5], [x, h * 0.5 + 8], [x - 9, h * 0.5]], '#e8c566')
  }
  for (let x = 0; x < w; x += 7) line(c, x, h, x - 1, h + 7, '#d9c9a0', 1.5)
  if (on(env, 'gotA')) poly(c, [[0, h], [w * 0.2, h], [w * 0.05, h * 0.62]], '#5e1822', '#0006') // corner flipped
}

export function bin(c, w, h, env) {
  const left = on(env, 'gotB') ? 1 : 3
  for (let i = 0; i < left; i++) ellipse(c, w * (0.25 + i * 0.25), -3 - rnd(i) * 6, 11, 9, i % 2 ? '#e8e1cc' : '#d8d0b6')
  ellipse(c, w / 2, h - 3, w * 0.42, 5, '#0004')
  poly(c, [[2, 0], [w - 2, 0], [w * 0.86, h - 4], [w * 0.14, h - 4]], lin(c, 0, 0, w, 0, [[0, '#4a4f57'], [0.5, '#7b828c'], [1, '#3f444b']]), '#0007', 2)
  for (let x = 8; x < w - 4; x += 9) line(c, x, 6, x + (x - w / 2) * 0.12, h - 8, '#0005', 1.2)
  for (let y = 18; y < h - 8; y += 18) line(c, w * 0.1, y, w * 0.9, y, '#0005', 1.2)
  ellipse(c, w / 2, 2, w / 2 - 2, 5, '#9aa1ab')
}

export function safe(c, w, h, env) {
  const open = on(env, 'gotKey', 'gotGem', 'gotCore')
  box(c, 0, 0, w, h, 6, lin(c, 0, 0, w, h, [[0, '#6b7380'], [1, '#2f343c']]), '#000a', 3)
  box(c, 8, 8, w - 16, h - 16, 4, '#262a31', '#000')
  if (open) {
    box(c, 11, 11, w - 22, h - 22, 3, '#0b0c0f')
    glow(c, w * 0.5, h * 0.5, w * 0.5, [255, 215, 120], 0.35)
    c.save(); c.translate(11, 11); c.scale(0.34, 1)
    box(c, 0, 0, w - 22, h - 22, 3, lin(c, 0, 0, w, 0, [[0, '#8a92a0'], [1, '#4a515c']]), '#000', 2)
    c.restore()
    return
  }
  box(c, 11, 11, w - 22, h - 22, 3, lin(c, 0, 0, w, h, [[0, '#8a92a0'], [1, '#4a515c']]), '#0008', 2)
  const cx = w / 2, cy = h / 2
  ellipse(c, cx, cy, Math.min(w, h) * 0.27, Math.min(w, h) * 0.27, '#1c1f25')
  ellipse(c, cx, cy, Math.min(w, h) * 0.23, Math.min(w, h) * 0.23, lin(c, 0, 0, w, h, [[0, '#d3d8df'], [1, '#6b727d']]))
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU
    const r0 = Math.min(w, h) * 0.17, r1 = Math.min(w, h) * 0.22
    line(c, cx + Math.cos(a) * r0, cy + Math.sin(a) * r0, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, '#1c1f25', 1.5)
  }
  line(c, cx, cy, cx + Math.cos(0.9) * h * 0.18, cy + Math.sin(0.9) * h * 0.18, '#e63946', 3)
  box(c, w - 22, cy - 3, 10, 6, 2, '#c9a13a')
}

export function candelabra(c, w, h, env) {
  const cx = w / 2
  ellipse(c, cx, h - 4, w * 0.4, 5, '#0004')
  box(c, cx - w * 0.28, h - 12, w * 0.56, 10, 3, lin(c, 0, 0, w, 0, [[0, '#c9a13a'], [1, '#7a5e14']]))
  box(c, cx - 3, h * 0.36, 6, h * 0.58, 2, '#b08a3a')
  c.beginPath(); c.moveTo(cx - w * 0.38, h * 0.3); c.quadraticCurveTo(cx - w * 0.38, h * 0.5, cx, h * 0.5); c.quadraticCurveTo(cx + w * 0.38, h * 0.5, cx + w * 0.38, h * 0.3)
  c.strokeStyle = '#b08a3a'; c.lineWidth = 4; c.stroke()
  for (const [i, x] of [cx - w * 0.38, cx, cx + w * 0.38].entries()) {
    const top = i === 1 ? h * 0.18 : h * 0.3
    box(c, x - 4, top, 8, i === 1 ? h * 0.22 : h * 0.14, 1, '#f1e9d2', '#0003')
    flame(c, x, top - 5, 5.5, env.t, i)
  }
}

export function organ(c, w, h, env) {
  const consoleH = h * 0.38
  const n = Math.max(6, Math.floor(w / 16))
  for (let i = 0; i < n; i++) {
    const ph = (h - consoleH - 8) * (0.45 + 0.55 * Math.abs(Math.sin((i / n) * Math.PI * 1.1 + 0.3)))
    const x = 8 + i * ((w - 16) / n)
    const pw = (w - 16) / n - 3
    box(c, x, h - consoleH - ph, pw, ph, 3, lin(c, x, 0, x + pw, 0, [[0, '#9aa0a8'], [0.4, '#f0f2f5'], [1, '#6d737c']]), '#0006')
    ellipse(c, x + pw / 2, h - consoleH - ph * 0.8, pw * 0.32, pw * 0.22, '#1c1c20')
  }
  box(c, 0, h - consoleH, w, consoleH, 5, lin(c, 0, 0, 0, h, [[0, '#6a4a30'], [1, '#2e1f14']]), '#000a', 2)
  box(c, 10, h - consoleH + 8, w - 20, consoleH * 0.42, 3, '#f4efe0', '#0005')
  for (let x = 14; x < w - 14; x += 9) line(c, x, h - consoleH + 8, x, h - consoleH + 8 + consoleH * 0.42, '#0004', 1)
  for (let x = 22; x < w - 22; x += 18) if (Math.round(x / 18) % 7 !== 3) box(c, x, h - consoleH + 8, 6, consoleH * 0.26, 1, '#15110d')
  for (let i = 0; i < 6; i++) ellipse(c, 24 + i * ((w - 48) / 5), h - consoleH * 0.3, 4, 4, i % 2 ? '#c9a13a' : '#b8b0a0')
}

export function hatch(c, w, h, env) {
  const open = on(env, 'hatchDone')
  poly(c, [[w * 0.06, 0], [w * 0.94, 0], [w, h], [0, h]], open ? '#050505' : lin(c, 0, 0, 0, h, [[0, '#5a3e2b'], [1, '#3a281b']]), '#000a', 3)
  if (open) {
    for (let i = 0; i < 4; i++) line(c, w * 0.3, 8 + i * 14, w * 0.7, 8 + i * 14, '#6b4a2f', 3)
    glow(c, w / 2, h * 0.5, w * 0.4, [255, 190, 80], 0.2)
    return
  }
  for (let x = w * 0.2; x < w; x += w * 0.2) line(c, x, 2, x - (w * 0.5 - x) * 0.06, h - 2, '#0006', 2)
  line(c, 4, h * 0.5, w - 4, h * 0.5, '#0005', 2)
  c.beginPath(); c.arc(w / 2, h * 0.45, 9, 0, TAU); c.strokeStyle = '#8a8f98'; c.lineWidth = 4; c.stroke()
  for (const x of [w * 0.12, w * 0.88]) box(c, x - 7, h * 0.38, 14, 8, 2, '#3a3d44')
}

export function plant(c, w, h, env) {
  const cx = w / 2
  for (let i = 0; i < 7; i++) {
    c.save()
    c.translate(cx, h * 0.6)
    c.rotate(-1.1 + i * 0.37 + Math.sin(env.t * 1.2 + i) * 0.03)
    ellipse(c, 0, -h * (0.22 + rnd(i) * 0.12), w * 0.11, h * 0.2, i % 2 ? '#3f7d4e' : '#2f6b40')
    c.restore()
  }
  poly(c, [[w * 0.2, h * 0.62], [w * 0.8, h * 0.62], [w * 0.7, h], [w * 0.3, h]], lin(c, 0, 0, w, 0, [[0, '#b5653a'], [1, '#7a3f22']]), '#0006', 2)
  box(c, w * 0.16, h * 0.58, w * 0.68, h * 0.08, 2, '#c97a48')
}

export function diary(c, w, h, env) {
  const wd = wood(env, '#5a3e2b')
  box(c, w * 0.08, h * 0.5, w * 0.84, 8, 2, shade(wd, 0.12), '#0005')
  box(c, w * 0.18, h * 0.5 + 8, 8, h * 0.42, 1, shade(wd, -0.2))
  box(c, w * 0.74, h * 0.5 + 8, 8, h * 0.42, 1, shade(wd, -0.2))
  poly(c, [[w * 0.1, h * 0.5], [w * 0.5, h * 0.4], [w * 0.9, h * 0.5], [w * 0.5, h * 0.55]], '#f1e7c9', '#0005')
  poly(c, [[w * 0.1, h * 0.5], [w * 0.5, h * 0.4], [w * 0.5, h * 0.18], [w * 0.1, h * 0.28]], '#f6efdc', '#0005')
  poly(c, [[w * 0.9, h * 0.5], [w * 0.5, h * 0.4], [w * 0.5, h * 0.18], [w * 0.9, h * 0.28]], '#efe6cc', '#0005')
  for (let i = 0; i < 4; i++) {
    line(c, w * 0.16, h * (0.3 + i * 0.04), w * 0.44, h * (0.26 + i * 0.04), '#6b5a3a', 1)
    line(c, w * 0.56, h * (0.26 + i * 0.04), w * 0.84, h * (0.3 + i * 0.04), '#6b5a3a', 1)
  }
  line(c, w * 0.82, h * 0.52, w * 0.98, h * 0.12, '#e9e2cf', 2) // quill
}
