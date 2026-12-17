// Sound. Everything built in is natural ambience made from filtered noise (rain, wind, fire,
// water drips, room tone) plus percussive effects (ticks, thuds, whooshes): no instruments and
// no melodies. Optionally the player can choose their own vocal-only audio files (see settings).
const KEY = 'escapeforge.audio'
const saved = (() => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? {}
  } catch {
    return {}
  }
})()
let volume = saved.volume ?? 0.6
let muted = saved.muted ?? false
let musicVolume = saved.musicVolume ?? 0.5
// background music is OFF unless the player explicitly chose a mode in Settings
let musicChosen = saved.musicChosen === true
let musicMode = musicChosen && ['nature', 'playlist', 'off'].includes(saved.musicMode) ? saved.musicMode : 'off'

let ctx, master, musicBus, analyser, noiseBuf
let current = null // { key, stop }
const persist = () => localStorage.setItem(KEY, JSON.stringify({ volume, muted, musicVolume, musicMode, musicChosen }))

function ensure() {
  if (!ctx) {
    ctx = new AudioContext()
    master = ctx.createGain()
    analyser = ctx.createAnalyser()
    analyser.fftSize = 1024
    musicBus = ctx.createGain()
    musicBus.connect(master)
    master.connect(analyser)
    analyser.connect(ctx.destination)
    const len = ctx.sampleRate * 3
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate)
    const d = noiseBuf.getChannelData(0)
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
    apply()
    // browsers start audio only after a user gesture
    const wake = () => ctx.state === 'suspended' && ctx.resume()
    document.addEventListener('pointerdown', wake)
    document.addEventListener('keydown', wake)
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  return ctx
}

function apply() {
  if (master) master.gain.value = muted ? 0 : volume
  if (musicBus) musicBus.gain.value = musicVolume
  if (playlistAudio) playlistAudio.volume = muted ? 0 : Math.min(1, volume * musicVolume * 1.6)
}

export const getVolume = () => volume
export const isMuted = () => muted
export const getMusicVolume = () => musicVolume
export const getMusicMode = () => musicMode
export function setVolume(v) {
  volume = v
  apply()
  persist()
}
export function setMuted(m) {
  muted = m
  apply()
  persist()
}
export function setMusicVolume(v) {
  musicVolume = v
  apply()
  persist()
}
export function setMusicMode(m) {
  musicMode = m
  musicChosen = true
  persist()
  const key = current?.key
  stopMusic()
  if (key) startMusic(key)
}

// RMS of what is being played right now (used by tests to confirm sound is produced)
export function outputLevel() {
  if (!analyser) return 0
  const buf = new Float32Array(analyser.fftSize)
  analyser.getFloatTimeDomainData(buf)
  return Math.sqrt(buf.reduce((s, v) => s + v * v, 0) / buf.length)
}

// ---------- building blocks ----------------------------------------------------------------
function noise(loop = true) {
  const s = ctx.createBufferSource()
  s.buffer = noiseBuf
  s.loop = loop
  s.loopStart = Math.random() * 2
  return s
}
function filt(type, freq, q = 0.7) {
  const f = ctx.createBiquadFilter()
  f.type = type
  f.frequency.value = freq
  f.Q.value = q
  return f
}
function lfo(freq, depth, target) {
  const o = ctx.createOscillator() // slow modulator, far below hearing range: never heard as a tone
  o.frequency.value = freq
  const g = ctx.createGain()
  g.gain.value = depth
  o.connect(g).connect(target)
  o.start()
  return o
}

// one noise burst through a filter with a fast envelope (ticks, whooshes, thuds, taps)
function burst({ dur = 0.1, type = 'bandpass', f0 = 1000, f1 = f0, q = 1, gain = 0.3, delay = 0, attack = 0.004, to = master }) {
  const c = ensure()
  const t = c.currentTime + delay
  const src = noise(false)
  const f = filt(type, f0, q)
  f.frequency.setValueAtTime(f0, t)
  f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur)
  const g = c.createGain()
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(gain, t + attack)
  g.gain.exponentialRampToValueAtTime(0.001, t + dur)
  src.connect(f).connect(g).connect(to)
  src.start(t, Math.random() * 2)
  src.stop(t + dur + 0.05)
}
function thud(freq, dur, gain, delay = 0) { // a dull knock: low sine falling quickly, like a hand on wood
  const c = ensure()
  const t = c.currentTime + delay
  const o = c.createOscillator()
  const g = c.createGain()
  o.frequency.setValueAtTime(freq, t)
  o.frequency.exponentialRampToValueAtTime(freq * 0.5, t + dur)
  g.gain.setValueAtTime(gain, t)
  g.gain.exponentialRampToValueAtTime(0.001, t + dur)
  o.connect(g).connect(master)
  o.start(t)
  o.stop(t + dur + 0.05)
}

// ---------- sound effects ----------------------------------------------------------------------
const effects = {
  click: () => burst({ dur: 0.03, f0: 2200, q: 2, gain: 0.25 }),
  pickup: () => {
    burst({ dur: 0.22, f0: 600, f1: 3200, q: 1.5, gain: 0.3 })
    burst({ dur: 0.05, f0: 1800, q: 2, gain: 0.2, delay: 0.2 })
  },
  wrong: () => {
    thud(110, 0.22, 0.4)
    thud(85, 0.28, 0.4, 0.12)
  },
  solve: () => {
    burst({ dur: 0.04, f0: 1500, q: 3, gain: 0.3 })
    burst({ dur: 0.04, f0: 1100, q: 3, gain: 0.3, delay: 0.09 })
    burst({ dur: 0.35, f0: 400, f1: 2500, q: 1.2, gain: 0.25, delay: 0.12 })
  },
  door: () => {
    burst({ dur: 0.8, type: 'lowpass', f0: 320, f1: 110, gain: 0.55 })
    burst({ dur: 0.6, f0: 200, f1: 520, q: 3, gain: 0.15, delay: 0.05 })
  },
  win: () => {
    effects.door()
    burst({ dur: 0.9, f0: 500, f1: 4000, q: 0.8, gain: 0.25, delay: 0.3 })
    for (let i = 0; i < 44; i++) burst({ dur: 0.025, f0: 1800 + Math.random() * 3000, q: 1, gain: 0.07 + Math.random() * 0.08, delay: 0.5 + Math.random() * 1.6 }) // applause-like clapping
  },
  lose: () => burst({ dur: 0.9, type: 'lowpass', f0: 450, f1: 70, gain: 0.5 })
}
export function sfx(name) {
  effects[name]?.()
}
// the four memory-puzzle pads: distinct dry "wood block" taps (no pitched melody)
export function tap(i) {
  burst({ dur: 0.14, f0: [520, 780, 1100, 1500][i] ?? 900, q: 9, gain: 0.7 })
}

// ---------- ambient layers -----------------------------------------------------------------------
// each returns a stop() function
function layer(build) {
  const nodes = []
  const timers = []
  const api = { nodes, timers }
  build(api)
  return () => {
    timers.forEach(clearTimeout)
    nodes.forEach((n) => {
      try {
        n.stop?.()
        n.disconnect?.()
      } catch {
        /* already stopped */
      }
    })
  }
}
const track = (api, ...ns) => ns.forEach((n) => api.nodes.push(n))
function loopNoise(api, filters, gain, mod) {
  const src = noise()
  const g = ctx.createGain()
  g.gain.value = gain
  let last = src
  for (const f of filters) last = last.connect(f)
  last.connect(g).connect(musicBus)
  src.start()
  track(api, src, g, ...filters)
  mod?.(g, filters, api)
}
const every = (api, minMs, maxMs, fn) => {
  const go = () => {
    fn()
    api.timers.push(setTimeout(go, minMs + Math.random() * (maxMs - minMs)))
  }
  api.timers.push(setTimeout(go, minMs * Math.random()))
}

const rain = (gain = 0.06) => layer((a) => loopNoise(a, [filt('highpass', 900), filt('lowpass', 9000)], gain, (g) => track(a, lfo(0.09, gain * 0.35, g.gain))))
const wind = (gain = 0.16) => layer((a) => loopNoise(a, [filt('bandpass', 450, 0.6)], gain, (g, [f]) => track(a, lfo(0.05, 260, f.frequency), lfo(0.08, gain * 0.6, g.gain))))
const rumble = (gain = 0.22) => layer((a) => loopNoise(a, [filt('lowpass', 140)], gain))
const fan = (gain = 0.1) => layer((a) => { loopNoise(a, [filt('bandpass', 700, 1.2)], gain); loopNoise(a, [filt('lowpass', 110)], gain * 1.6) })
const steam = (gain = 0.05) => layer((a) => loopNoise(a, [filt('highpass', 3000)], gain, (g) => track(a, lfo(0.17, gain * 0.9, g.gain))))
const fire = (gain = 0.2) => layer((a) => {
  loopNoise(a, [filt('lowpass', 180)], gain * 0.5)
  every(a, 60, 380, () => burst({ dur: 0.012 + Math.random() * 0.02, f0: 1500 + Math.random() * 3500, q: 1, gain: gain * (0.15 + Math.random() * 0.5), to: musicBus }))
})
const drips = (gain = 0.25) => layer((a) => every(a, 1800, 6000, () => {
  const t = ctx.currentTime
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  const d = ctx.createDelay()
  const fb = ctx.createGain()
  d.delayTime.value = 0.23
  fb.gain.value = 0.4
  o.frequency.setValueAtTime(1300 + Math.random() * 300, t)
  o.frequency.exponentialRampToValueAtTime(600, t + 0.07)
  g.gain.setValueAtTime(gain * 0.5, t)
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.08)
  o.connect(g)
  g.connect(musicBus)
  g.connect(d)
  d.connect(fb).connect(d)
  d.connect(musicBus)
  o.start(t)
  o.stop(t + 0.1)
  setTimeout(() => { try { d.disconnect(); fb.disconnect() } catch { /* done */ } }, 2500)
}))
const crickets = (gain = 0.05) => layer((a) => every(a, 700, 1500, () => {
  const t = ctx.currentTime
  for (let i = 0; i < 3; i++) burst({ dur: 0.05, f0: 4300 + Math.random() * 300, q: 16, gain, delay: i * 0.075, to: musicBus })
}))
const bubbles = (gain = 0.15) => layer((a) => every(a, 500, 2200, () => burst({ dur: 0.05, f0: 500 + Math.random() * 400, f1: 1400, q: 5, gain, to: musicBus })))

// which soundscape each room gets
const MIX = {
  menu: () => [wind(0.1), crickets(0.04)],
  study: () => [rain(0.05), fire(0.18)],
  reading: () => [wind(0.1), rain(0.03)],
  archive: () => [drips(0.3), wind(0.08), rumble(0.1)],
  grandlib: () => [wind(0.12), drips(0.2)],
  chem: () => [fan(0.07), bubbles(0.14), drips(0.12)],
  server: () => [fan(0.12), rumble(0.12)],
  reactor: () => [rumble(0.3), steam(0.05), wind(0.05)],
  foyer: () => [wind(0.14), fire(0.1), crickets(0.03)],
  cellar: () => [drips(0.3), fire(0.2), wind(0.1)],
  finale: () => [wind(0.18), rain(0.05), rumble(0.1)]
}

// ---------- optional: the player's own vocal-only files ------------------------------------------------
let playlistAudio = null
let playlistOn = false
const MIME = { mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav', m4a: 'audio/mp4', aac: 'audio/aac', flac: 'audio/flac', opus: 'audio/ogg' }

async function startPlaylist() {
  const names = (await window.api?.music?.('list')) ?? []
  if (!names.length) return false
  playlistOn = true
  const order = [...names.keys()].sort(() => Math.random() - 0.5)
  let pos = 0
  playlistAudio = new Audio()
  apply()
  const next = async () => {
    if (!playlistOn) return
    const r = await window.api.music('read', order[pos++ % order.length])
    if (!r || !playlistOn) return
    const blob = new Blob([r.data], { type: MIME[r.name.split('.').pop().toLowerCase()] ?? 'audio/mpeg' })
    const url = URL.createObjectURL(blob)
    playlistAudio.src = url
    playlistAudio.onended = () => { URL.revokeObjectURL(url); next() }
    playlistAudio.onerror = () => { URL.revokeObjectURL(url); next() }
    playlistAudio.play().catch(() => {})
  }
  next()
  return true
}
function stopPlaylist() {
  playlistOn = false
  if (playlistAudio) {
    playlistAudio.pause()
    playlistAudio.removeAttribute('src')
    playlistAudio = null
  }
}

// ---------- public: background sound ---------------------------------------------------------------------
export async function startMusic(key) {
  if (musicMode === 'off') return stopMusic()
  if (current && (current.key === key || current.playlist)) return // already playing (a playlist keeps going across screens)
  stopMusic()
  const token = {}
  current = token
  if (musicMode === 'playlist' && (await startPlaylist())) {
    if (current === token) Object.assign(token, { key, playlist: true })
    return
  }
  if (current !== token) return
  ensure()
  const stops = (MIX[key] ?? MIX.menu)()
  Object.assign(token, { key, stop: () => stops.forEach((s) => s()) })
}
export function stopMusic() {
  current?.stop?.()
  stopPlaylist()
  current = null
}

if (typeof window !== "undefined") window.__efAudioLevel = outputLevel // debug hook: lets tests confirm sound is produced
