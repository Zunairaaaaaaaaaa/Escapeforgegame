// Small canvas helpers shared by the object and scene illustrations. All drawing uses the
// native 2D context `c`; coordinates are in the object's own box (0,0)-(w,h) or room space.
export const TAU = Math.PI * 2

// deterministic pseudo-random in [0,1): same inputs always give the same value
export const rnd = (i, k = 0) => {
  const s = Math.sin(i * 127.1 + k * 311.7 + 17.3) * 43758.5453
  return s - Math.floor(s)
}

// lighten (a > 0) or darken (a < 0) a #rrggbb colour
export function shade(hex, a) {
  const n = parseInt(hex.slice(1, 7), 16)
  const f = a < 0 ? 0 : 255
  const p = Math.abs(a)
  const ch = (v) => Math.round((f - v) * p + v)
  return `rgb(${ch(n >> 16)},${ch((n >> 8) & 255)},${ch(n & 255)})`
}

export const rr = (c, x, y, w, h, r) => {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
}

export function lin(c, x0, y0, x1, y1, stops) {
  const g = c.createLinearGradient(x0, y0, x1, y1)
  stops.forEach(([o, col]) => g.addColorStop(o, col))
  return g
}

export function rad(c, x, y, r0, r1, stops) {
  const g = c.createRadialGradient(x, y, r0, x, y, r1)
  stops.forEach(([o, col]) => g.addColorStop(o, col))
  return g
}

export function box(c, x, y, w, h, r, fill, stroke, lw = 1) {
  rr(c, x, y, w, h, r)
  c.fillStyle = fill
  c.fill()
  if (stroke) {
    c.strokeStyle = stroke
    c.lineWidth = lw
    c.stroke()
  }
}

export function ellipse(c, x, y, rx, ry, fill) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, 0, 0, TAU)
  c.fillStyle = fill
  c.fill()
}

export function poly(c, pts, fill, stroke, lw = 1) {
  c.beginPath()
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
  c.closePath()
  if (fill) {
    c.fillStyle = fill
    c.fill()
  }
  if (stroke) {
    c.strokeStyle = stroke
    c.lineWidth = lw
    c.stroke()
  }
}

// soft light: radial gradient from rgba(color, a) to transparent
export function glow(c, x, y, r, [R, G, B], a = 1) {
  c.fillStyle = rad(c, x, y, 0, r, [[0, `rgba(${R},${G},${B},${a})`], [1, `rgba(${R},${G},${B},0)`]])
  c.fillRect(x - r, y - r, r * 2, r * 2)
}

export function line(c, x0, y0, x1, y1, stroke, lw = 1) {
  c.beginPath()
  c.moveTo(x0, y0)
  c.lineTo(x1, y1)
  c.strokeStyle = stroke
  c.lineWidth = lw
  c.stroke()
}

export function text(c, s, x, y, size, color, font = 'Georgia, serif', align = 'center') {
  c.font = `bold ${size}px ${font}`
  c.fillStyle = color
  c.textAlign = align
  c.textBaseline = 'middle'
  c.fillText(s, x, y)
}

export const BOOKS = ['#8d2f2f', '#2f5d8d', '#3f7d4e', '#c49a3a', '#5b3a7a', '#2a7f7f', '#a35a2a', '#d9d2c0']
