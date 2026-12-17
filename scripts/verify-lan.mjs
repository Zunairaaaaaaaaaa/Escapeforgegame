// Headless multiplayer checks: starts the real LAN server and connects two real socket.io clients.
import assert from 'node:assert/strict'
import { io as connect } from 'socket.io-client'
import { createLanServer, cleanAction } from '../src/main/lanServer.js'

const TOKEN = 'secret-token'
const srv = createLanServer({ token: TOKEN })
const port = await srv.listen(0)
const url = `http://127.0.0.1:${port}`
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

function client() {
  const s = connect(url, { transports: ['websocket'], forceNew: true })
  const log = []
  for (const e of ['lobby', 'start', 'chat', 'progress', 'action', 'result', 'peer-left', 'host-left']) s.on(e, (p) => log.push([e, p]))
  const hello = (name, token) => new Promise((r) => s.emit('hello', { name, token }, r))
  const last = (e) => [...log].reverse().find((x) => x[0] === e)?.[1]
  const all = (e) => log.filter((x) => x[0] === e).map((x) => x[1])
  return { s, hello, last, all, log }
}

// guests cannot join before the host
const early = client(); await new Promise((r) => early.s.on('connect', r))
assert.equal((await early.hello('Eve')).ok, false, 'guest before host is rejected'); early.s.close()

const host = client(), guest = client(), third = client()
await Promise.all([host, guest, third].map((c) => new Promise((r) => c.s.on('connect', r))))
const h = await host.hello('Hana', TOKEN); assert.ok(h.ok && h.you.host)
assert.equal((await guest.hello('Gus', 'wrong-token')).you.host, false, 'wrong token joins as guest only')
assert.equal((await third.hello('Third')).ok, false, 'room holds two players'); assert.match((await third.hello('x')).error ?? 'Already', /full|Already/)
await sleep(100)
assert.equal(host.last('lobby').players.length, 2)

// only the host may configure / start; guest must be ready
guest.s.emit('config', { mode: 'coop', levelId: 'chem' }); await sleep(80)
assert.equal(host.last('lobby').mode, 'race', 'guest cannot change config')
host.s.emit('config', { mode: 'coop', levelId: 'chem', difficulty: 'hard' }); await sleep(80)
assert.deepEqual([host.last('lobby').mode, host.last('lobby').levelId, host.last('lobby').difficulty], ['coop', 'chem', 'hard'])
host.s.emit('config', { mode: '<script>', levelId: '../etc', difficulty: 'nope' }); await sleep(80)
assert.equal(host.last('lobby').levelId, 'chem', 'invalid config ignored')
host.s.emit('start'); await sleep(80)
assert.equal(host.all('start').length, 0, 'cannot start before guest is ready')
guest.s.emit('ready', { ready: true }); await sleep(80)
guest.s.emit('start'); await sleep(80)
assert.equal(guest.all('start').length, 0, 'guest cannot start')

// chat is relayed to both, trimmed and length limited
host.s.emit('chat', { text: '  hello  ' }); guest.s.emit('chat', { text: 'x'.repeat(500) }); guest.s.emit('chat', { text: 42 }); await sleep(100)
assert.equal(guest.all('chat')[0].text, 'hello'); assert.equal(host.all('chat')[1].text.length, 200); assert.equal(host.all('chat').length, 2)

// ---- co-op: actions are numbered and delivered to BOTH in the same order
host.s.emit('start'); await sleep(100)
const st = guest.last('start'); assert.equal(st.mode, 'coop'); assert.ok(st.seed > 0); assert.equal(st.seed, host.last('start').seed, 'same seed for both')
host.s.emit('action', { type: 'click', target: 'painting' })
guest.s.emit('action', { type: 'use', item: 'key', target: 'door' })
guest.s.emit('action', { type: 'puzzleClick', idx: 3 })
host.s.emit('action', { type: 'evil', x: 1 }); host.s.emit('action', { type: 'click', target: '../../x' })
await sleep(150)
const a1 = host.all('action'), a2 = guest.all('action')
assert.deepEqual(a1.map((a) => a.seq), [1, 2, 3]); assert.deepEqual(a1, a2, 'both players receive identical, ordered actions')
assert.equal(a1[0].from, host.s.id); assert.equal(a1[1].action.item, 'key')
host.s.emit('progress', { percent: 50 }); await sleep(60); assert.equal(guest.all('progress').length, 0, 'progress is race-only')
host.s.emit('finish', { won: true, timeUsed: 77, stars: 3 }); await sleep(100)
guest.s.emit('finish', { won: true, timeUsed: 78, stars: 3 }); await sleep(80)
assert.equal(host.all('result').length, 1, 'co-op result is sent once'); assert.deepEqual([guest.last('result').won, guest.last('result').stars], [true, 3])
assert.equal(guest.last('lobby').phase, 'lobby'); assert.ok(guest.last('lobby').players.every((p) => !p.ready), 'ready flags reset')

// ---- race: progress relayed to the other player, first finisher wins
host.s.emit('config', { mode: 'race', levelId: 'tutorial', difficulty: 'normal' }); guest.s.emit('ready', { ready: true }); await sleep(80)
host.s.emit('start'); await sleep(100)
host.s.emit('progress', { percent: 40 }); guest.s.emit('progress', { percent: 999 }); await sleep(100)
assert.deepEqual(guest.all('progress').at(-1), { id: host.s.id, percent: 40 }); assert.equal(host.all('progress').at(-1).percent, 100, 'clamped to 100')
host.s.emit('action', { type: 'click', target: 'x' }); await sleep(60); assert.equal(host.all('action').length, 3, 'no action relay in race mode')
guest.s.emit('finish', { won: true, timeUsed: 60, stars: 2 }); host.s.emit('finish', { won: true, timeUsed: 59, stars: 3 }); await sleep(120)
assert.equal(host.all('result').length, 2); const rr = host.last('result')
assert.deepEqual([rr.mode, rr.winnerId, rr.winnerName], ['race', guest.s.id, 'Gus'], 'first to finish wins')

// race where both lose -> nobody wins
guest.s.emit('ready', { ready: true }); await sleep(60); host.s.emit('start'); await sleep(80)
host.s.emit('finish', { won: false, timeUsed: 300, stars: 0 }); await sleep(60)
assert.equal(host.all('result').length, 2, 'game continues while the other player is still playing')
guest.s.emit('finish', { won: false, timeUsed: 300, stars: 0 }); await sleep(80)
assert.equal(host.last('result').winnerId, null)

// guest leaving mid-game returns the host to the lobby
guest.s.emit('ready', { ready: true }); await sleep(60); host.s.emit('start'); await sleep(80)
guest.s.close(); await sleep(150)
assert.equal(host.last('peer-left').name, 'Gus'); assert.equal(host.last('lobby').phase, 'lobby'); assert.equal(host.last('lobby').players.length, 1)
const g2 = client(); await new Promise((r) => g2.s.on('connect', r)); assert.ok((await g2.hello('Gus2')).ok, 'a new guest can join after the old one left')

// host leaving closes the session for the guest
host.s.close(); await sleep(150)
assert.equal(g2.all('host-left').length, 1)

// action validation unit checks
assert.equal(cleanAction({ type: 'puzzleClick', idx: -5 }).idx, 0); assert.equal(cleanAction({ type: 'puzzleClick', idx: 1e9 }).idx, 500)
assert.equal(cleanAction({ type: 'click' }), null); assert.equal(cleanAction(null), null); assert.deepEqual(cleanAction({ type: 'hint', junk: 1 }), { type: 'hint' })

// race progress measure: monotonic, starts at 0, and the scripted solution walks it up to the cap
import { milestoneRules, progressPercent } from '../src/renderer/src/core/mpProgress.js'
import { Game } from '../src/renderer/src/game/engine.js'
import { allLevels } from '../src/renderer/src/levels/index.js'
for (const lvl of allLevels) {
  const g = new Game(lvl), ms = milestoneRules(lvl)
  assert.equal(progressPercent(g, ms), 0, lvl.id + ' starts at 0%')
  let prev = 0, pend
  g.on('puzzle', (p) => (pend = p.id))
  for (const st of lvl.solution) {
    if (st.click) g.click(st.click); else if (st.solve) g.puzzleSolved(st.solve); else if (st.use) g.useItem(...st.use); else g.combine(...st.combine)
    const pc = progressPercent(g, ms)
    assert.ok(pc >= prev && pc <= 99, `${lvl.id} progress is monotonic and capped (${prev} -> ${pc})`)
    prev = pc
  }
  assert.ok(prev >= 60, `${lvl.id} reaches a meaningful share of progress before finishing (${prev}%)`)
}

// every object / item / puzzle id used by the real levels must pass co-op validation
import { allLevels as lv } from '../src/renderer/src/levels/index.js'
for (const l of lv) {
  for (const o of l.objects) assert.ok(cleanAction({ type: 'click', target: o.id }), `${l.id}: object id ${o.id}`)
  for (const id of Object.keys(l.items)) assert.ok(cleanAction({ type: 'use', item: id, target: 'door' }) && cleanAction({ type: 'combine', a: id, b: id }), `${l.id}: item id ${id}`)
  for (const r of l.rules) for (const a of r.do) if (a.type === 'puzzle') assert.ok(cleanAction({ type: 'solved', id: a.id }), `${l.id}: puzzle id ${a.id}`)
}

await srv.close()
console.log('lan checks passed')
process.exit(0)
