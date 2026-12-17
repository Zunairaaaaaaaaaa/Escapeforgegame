// LAN multiplayer server (Socket.IO). One host + one guest. The server only relays and orders
// messages; the game itself runs on each player's machine (see renderer/core/net.js).
//
//  - lobby:  hello / config / ready / start / chat
//  - race:   both play the same seeded room; progress % is relayed; first 'finish' with won wins
//  - co-op:  every player action is numbered (seq) and broadcast to BOTH players, so both apply
//            the same events in the same order (shared inventory + synchronised puzzles)
import { Server } from 'socket.io'
import { createServer } from 'node:http'
import { randomInt } from 'node:crypto'

const MODES = ['race', 'coop']
const DIFFS = ['easy', 'normal', 'hard']
const ID_RE = /^[A-Za-z0-9_]{1,40}$/
const isId = (v) => typeof v === 'string' && ID_RE.test(v)
const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '')
const int = (v, min, max) => (Number.isFinite(+v) ? Math.min(max, Math.max(min, Math.round(+v))) : min)

// validate + normalise a co-op action; returns null if it is not allowed
export function cleanAction(a) {
  if (!a || typeof a !== 'object') return null
  switch (a.type) {
    case 'click':
      return isId(a.target) ? { type: 'click', target: a.target } : null
    case 'use':
      return isId(a.item) && isId(a.target) ? { type: 'use', item: a.item, target: a.target } : null
    case 'combine':
      return isId(a.a) && isId(a.b) ? { type: 'combine', a: a.a, b: a.b } : null
    case 'hint':
    case 'puzzleClose':
    case 'wrong':
      return { type: a.type }
    case 'solved':
      return isId(a.id) ? { type: 'solved', id: a.id } : null
    case 'puzzleClick':
      return { type: 'puzzleClick', idx: int(a.idx, 0, 500) }
    default:
      return null
  }
}

export function createLanServer({ token }) {
  const http = createServer()
  const io = new Server(http, { cors: { origin: true }, maxHttpBufferSize: 10000 })
  const state = { phase: 'lobby', mode: 'race', levelId: 'tutorial', difficulty: 'normal', seq: 0, seed: 0, finishes: {} }
  const players = new Map() // socket.id -> { id, name, host, ready }

  const lobby = () => ({
    phase: state.phase, mode: state.mode, levelId: state.levelId, difficulty: state.difficulty,
    players: [...players.values()].map((p) => ({ id: p.id, name: p.name, host: p.host, ready: p.ready }))
  })
  const pushLobby = () => io.emit('lobby', lobby())
  const hostPlayer = () => [...players.values()].find((p) => p.host)

  function endGame(result) {
    state.phase = 'lobby'
    state.finishes = {}
    players.forEach((p) => (p.ready = false))
    io.emit('result', result)
    pushLobby()
  }

  io.on('connection', (socket) => {
    let bucket = { t: Date.now(), n: 0 }
    // at most 40 messages per second per connection
    const allowed = () => {
      const now = Date.now()
      if (now - bucket.t > 1000) bucket = { t: now, n: 0 }
      return ++bucket.n <= 40
    }
    const me = () => players.get(socket.id)
    const on = (event, fn) =>
      socket.on(event, (payload, ack) => {
        if (!allowed()) return
        try {
          fn(payload ?? {}, typeof ack === 'function' ? ack : () => {})
        } catch {
          /* malformed payload: ignore */
        }
      })

    on('hello', (p, ack) => {
      if (me()) return ack({ ok: false, error: 'Already joined' })
      const name = str(p.name, 20).trim() || 'Player'
      const wantsHost = typeof p.token === 'string' && p.token === token && !hostPlayer()
      if (!wantsHost && !hostPlayer()) return ack({ ok: false, error: 'The host is not ready yet' })
      if (state.phase !== 'lobby') return ack({ ok: false, error: 'A game is already in progress' })
      if (players.size >= 2) return ack({ ok: false, error: 'The room is full' })
      const player = { id: socket.id, name: players.size && [...players.values()].some((x) => x.name === name) ? name + ' (2)' : name, host: wantsHost, ready: false }
      players.set(socket.id, player)
      ack({ ok: true, you: { id: socket.id, host: wantsHost, name: player.name }, lobby: lobby() })
      pushLobby()
    })

    on('config', (p) => {
      if (!me()?.host || state.phase !== 'lobby') return
      if (MODES.includes(p.mode)) state.mode = p.mode
      if (isId(p.levelId)) state.levelId = p.levelId
      if (DIFFS.includes(p.difficulty)) state.difficulty = p.difficulty
      players.forEach((x) => (x.ready = false))
      pushLobby()
    })

    on('ready', (p) => {
      if (!me() || me().host || state.phase !== 'lobby') return
      me().ready = !!p.ready
      pushLobby()
    })

    on('start', () => {
      const guest = [...players.values()].find((x) => !x.host)
      if (!me()?.host || state.phase !== 'lobby' || players.size !== 2 || !guest?.ready) return
      state.phase = 'playing'
      state.seq = 0
      state.finishes = {}
      state.seed = randomInt(1, 2 ** 31)
      io.emit('start', { mode: state.mode, levelId: state.levelId, difficulty: state.difficulty, seed: state.seed, players: lobby().players })
      pushLobby()
    })

    on('chat', (p) => {
      if (!me()) return
      const text = str(p.text, 200).trim()
      if (text) io.emit('chat', { id: socket.id, from: me().name, text })
    })

    on('progress', (p) => {
      if (!me() || state.phase !== 'playing' || state.mode !== 'race') return
      socket.broadcast.emit('progress', { id: socket.id, percent: int(p.percent, 0, 100) })
    })

    on('action', (p) => {
      if (!me() || state.phase !== 'playing' || state.mode !== 'coop') return
      const action = cleanAction(p)
      if (!action) return
      state.seq += 1
      io.emit('action', { seq: state.seq, from: socket.id, action })
    })

    on('finish', (p) => {
      if (!me() || state.phase !== 'playing' || state.finishes[socket.id]) return
      const f = { won: !!p.won, timeUsed: int(p.timeUsed, 0, 7200), stars: int(p.stars, 0, 3) }
      state.finishes[socket.id] = f
      if (state.mode === 'coop') {
        return endGame({ mode: 'coop', won: f.won, stars: f.stars, timeUsed: f.timeUsed })
      }
      if (f.won) {
        return endGame({ mode: 'race', winnerId: socket.id, winnerName: me().name, times: Object.fromEntries(Object.entries(state.finishes).map(([k, v]) => [k, v.timeUsed])) })
      }
      if (players.size === Object.keys(state.finishes).length) endGame({ mode: 'race', winnerId: null, winnerName: null, times: {} })
    })

    socket.on('disconnect', () => {
      const p = me()
      if (!p) return
      players.delete(socket.id)
      if (p.host) {
        io.emit('host-left')
        io.disconnectSockets(true)
        players.clear()
        return
      }
      if (state.phase === 'playing') state.phase = 'lobby'
      players.forEach((x) => (x.ready = false))
      io.emit('peer-left', { name: p.name })
      pushLobby()
    })
  })

  return {
    io,
    listen: (port) =>
      new Promise((resolve, reject) => {
        http.once('error', reject)
        http.listen(port, '0.0.0.0', () => resolve(http.address().port))
      }),
    close: () =>
      new Promise((resolve) => {
        io.disconnectSockets(true)
        io.close(() => resolve())
      })
  }
}
