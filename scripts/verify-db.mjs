// Headless checks for the SQLite store (in-memory database).
import assert from 'node:assert/strict'
import { createStore } from '../src/main/db.js'

const s = createStore(':memory:')

// --- accounts
assert.equal((await s.signup('ab', 'secret1')).ok, false, 'short username rejected')
assert.equal((await s.signup('bad name!', 'secret1')).ok, false)
assert.equal((await s.signup(' x ', 'secret1')).ok, false, 'too short after trimming')
assert.equal((await s.signup('a  b  c', 'secret1')).ok, false, 'double spaces rejected')
assert.ok((await s.signup('Manahil Naeem', 'secret1')).ok, 'names with a space are allowed')
assert.ok((await s.signup('zunaira.k-1', 'secret1')).ok, 'dots and hyphens are allowed')
assert.equal((await s.signup('alice', '123')).ok, false, 'short password rejected')
const a = await s.signup('Alice', 'secret1'); assert.ok(a.ok)
assert.equal((await s.signup('alice', 'other11')).ok, false, 'usernames are case-insensitive unique')
const b = await s.signup('bob', 'secret2'); assert.ok(b.ok)
assert.ok((await s.login('ALICE', 'secret1')).ok, 'login is case-insensitive')
assert.equal((await s.login('alice', 'nope')).ok, false)
assert.equal((await s.login('ghost', 'whatever')).ok, false)
for (let i = 0; i < 6; i++) await s.login('bob', 'wrong' + i)
assert.match((await s.login('bob', 'secret2')).error, /Too many/, 'throttled after repeated failures')
// password is hashed, never stored in clear
assert.ok(a.user.id > 0 && !JSON.stringify(s.getUser(a.user.id)).includes('secret1'))

// --- runs, ranking, achievements
const run = (o) => ({ levelId: 'tutorial', mode: 'normal', won: true, stars: 3, time0: 300, timeUsed: 100, hints: 0, wrong: 0, puzzles: { keypad: { opened: 1, solved: 1, wrong: 0, ms: 4000 } }, ...o })
const r1 = s.saveRun(a.user.id, run({ timeUsed: 120 }))
assert.ok(r1.ok && r1.rank === 1)
for (const k of ['first_escape', 'no_hints', 'no_mistakes', 'speedrunner', 'three_stars']) assert.ok(r1.achievements.includes(k), k)
assert.ok(!r1.achievements.includes('hard_win'))
const r2 = s.saveRun(b.user.id, run({ timeUsed: 90, mode: 'hard' }))
assert.equal(r2.rank, 1, 'faster run takes rank 1'); assert.ok(r2.achievements.includes('hard_win'))
assert.equal(s.saveRun(a.user.id, run({ timeUsed: 200 })).rank, 2, 'slower run does not replace best time')
assert.deepEqual(s.saveRun(a.user.id, run({ timeUsed: 130 })).achievements, [], 'achievements unlock once')
const lb = s.leaderboard('tutorial')
assert.deepEqual(lb.map((r) => [r.username, r.timeUsed, r.rank]), [['bob', 90, 1], ['Alice', 120, 2]], 'one row per player: their best')
assert.equal(s.leaderboard('tutorial', 'hard').length, 1, 'mode filter')
assert.deepEqual(s.leaderboard('nope'), [])
const lost = s.saveRun(a.user.id, run({ levelId: 'reading', won: false, stars: 0, timeUsed: 300 }))
assert.equal(lost.rank, null); assert.deepEqual(lost.achievements, [])
assert.ok(!s.saveRun(a.user.id, run({ levelId: '../../etc' })).ok, 'bad level id rejected')
// values are clamped
const clamp = s.saveRun(a.user.id, run({ levelId: 'chem', timeUsed: -5, hints: 99, stars: 77, puzzles: { evil: { opened: 1 }, wire: { opened: 1e9, solved: -3, wrong: 'x', ms: 1 } } }))
assert.ok(clamp.ok)
assert.equal(s.progress(a.user.id).chem.stars, 3)

// --- stats
const st = s.stats(a.user.id)
assert.ok(st.runs.length >= 5 && st.runs.every((r) => r.timeUsed >= 0))
const keypad = st.puzzles.find((p) => p.kind === 'keypad')
assert.ok(keypad.opened >= 3 && keypad.avgSeconds === 4)
assert.ok(!st.puzzles.some((p) => p.kind === 'evil'), 'unknown puzzle kinds ignored')
const pg = s.progress(a.user.id)
assert.equal(pg.tutorial.stars, 3); assert.equal(pg.tutorial.bestTime, 120); assert.ok(!pg.reading)

// --- saves
assert.equal(s.getSave(a.user.id, 'foyer'), null)
assert.ok(s.putSave(a.user.id, 'foyer', { flags: ['x'], timeLeft: 50 }).ok)
assert.ok(s.putSave(a.user.id, 'foyer', { flags: ['x', 'y'], timeLeft: 40 }).ok)
assert.deepEqual(s.getSave(a.user.id, 'foyer').flags, ['x', 'y'], 'upsert')
assert.equal(s.getSave(b.user.id, 'foyer'), null, 'saves are per user')
assert.equal(s.listSaves(a.user.id).length, 1)
s.saveRun(a.user.id, run({ levelId: 'foyer' }))
assert.equal(s.getSave(a.user.id, 'foyer'), null, 'finishing a run clears the save')
assert.ok(!s.putSave(a.user.id, 'foyer', { big: 'x'.repeat(200000) }).ok)

// --- chapter achievements
for (const id of ['reading', 'archive', 'grandlib']) s.saveRun(a.user.id, run({ levelId: id }))
assert.ok(s.achievements(a.user.id).find((x) => x.key === 'chapter_library').unlockedAt)
assert.ok(!s.achievements(a.user.id).find((x) => x.key === 'escape_artist').unlockedAt)

// --- settings whitelist
s.setSettings(a.user.id, { lang: 'ur', theme: 'x', mode: 'hard', evil: 1 })
assert.deepEqual(s.getSettings(a.user.id), { lang: 'ur', mode: 'hard' })
console.log('db checks passed')

// ---- suggestions + save/resume state (pure logic) ----
import { suggest } from '../src/renderer/src/core/suggest.js'
import { Game } from '../src/renderer/src/game/engine.js'
import { allLevels } from '../src/renderer/src/levels/index.js'

const sg = (o) => suggest({ progress: {}, stats: { runs: [], puzzles: [] }, levels: allLevels, mode: 'normal', ...o })
assert.equal(sg({}).next.level.id, 'tutorial'); assert.deepEqual(sg({}).next.kinds, ['keypad'])
assert.equal(sg({ progress: { tutorial: { stars: 3 } } }).next.level.id, 'reading', 'next unlocked room')
const all = Object.fromEntries(allLevels.map((l) => [l.id, { stars: 3 }]))
assert.equal(sg({ progress: all }).next.key, 'sug_all_done')
assert.equal(sg({ progress: { ...all, chem: { stars: 1 } } }).next.level.id, 'chem', 'replay the weakest room')
const p1 = sg({ stats: { runs: [], puzzles: [{ kind: 'wire', opened: 4, solved: 4, wrong: 6, avgSeconds: 20 }, { kind: 'keypad', opened: 4, solved: 4, wrong: 0, avgSeconds: 5 }] } })
assert.equal(p1.practice.kind, 'wire')
const p2 = sg({ stats: { runs: [], puzzles: [{ kind: 'lights', opened: 3, solved: 3, wrong: 0, avgSeconds: 60 }, { kind: 'keypad', opened: 3, solved: 3, wrong: 0, avgSeconds: 5 }, { kind: 'wire', opened: 3, solved: 3, wrong: 0, avgSeconds: 10 }] } })
assert.equal(p2.practice.kind, 'lights'); assert.equal(p2.practice.key, 'sug_practice_slow')
assert.equal(sg({}).practice, null)
const win = (stars) => ({ won: true, stars })
assert.equal(sg({ stats: { runs: [win(3), win(3), win(3)], puzzles: [] } }).difficulty.mode, 'hard')
assert.equal(sg({ mode: 'hard', stats: { runs: [win(3), win(3), win(3)], puzzles: [] } }).difficulty, null)
assert.equal(sg({ stats: { runs: [{ won: false }, win(1), { won: false }], puzzles: [] } }).difficulty.mode, 'easy')

const lvl = allLevels[0]
const g1 = new Game(lvl, 'hard')
g1.click('painting'); g1.puzzleSolved('drawerLock'); g1.timeLeft = 123; g1.hintsUsed = 2; g1.wrongAttempts = 4
const saved = JSON.parse(JSON.stringify(g1.exportState()))
const g2 = new Game(lvl, 'hard'); g2.importState(saved)
assert.ok(g2.flags.has('noteFound') && g2.flags.has('drawerOpen'))
assert.deepEqual(g2.inventory, ['key']); assert.equal(g2.timeLeft, 123); assert.equal(g2.hintsUsed, 2); assert.equal(g2.wrongAttempts, 4)
assert.equal(g2.notebook.length, 1)
const g3 = new Game(lvl); g3.importState({ flags: [1, 'ok'], inventory: ['__proto__', 'nope'], hidden: ['zzz'], fired: [99, -1, 'x'], timeLeft: 'abc', hintsUsed: 99 })
assert.deepEqual([...g3.flags], ['ok']); assert.deepEqual(g3.inventory, []); assert.equal(g3.timeLeft, g3.time0); assert.equal(g3.hintsUsed, 3)
console.log('suggestion + resume checks passed')
