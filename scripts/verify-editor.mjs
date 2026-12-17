// Headless checks for the editor core: commands/undo-redo, .efroom round-trip, sanitising, test-play conversion.
import assert from 'node:assert/strict'
import { RoomModel } from '../src/renderer/src/editor/model.js'
import { History, AddCmd, RemoveCmd, SetPropsCmd, MetaCmd } from '../src/renderer/src/editor/commands.js'
import { newRoom, exportPack, importPack, sanitizeRoom } from '../src/renderer/src/editor/rooms.js'
import { toLevel } from '../src/renderer/src/editor/toLevel.js'
import { fromPreset, presets } from '../src/renderer/src/editor/presets.js'
import { Game } from '../src/renderer/src/game/engine.js'

const m = new RoomModel(newRoom())
const h = new History(m)
const snap = () => JSON.stringify(m.room)
const start = snap()

const a = fromPreset(presets[0], 100, 100)
const b = fromPreset(presets[1], 300, 100)
h.run(new AddCmd([a, b]))
assert.equal(m.objects.length, 3)
h.run(new SetPropsCmd([{ id: a.id, before: { x: 100 }, after: { x: 200 } }], 'Move'))
assert.equal(m.byId(a.id).x, 200)
h.run(new MetaCmd({ title: m.room.title }, { title: 'T2' }))
const mid = m.objects.map((o) => o.id)
h.run(new RemoveCmd([a.id]))
assert.equal(m.objects.length, 2)
h.undo() // restore at original z-index
assert.deepEqual(m.objects.map((o) => o.id), mid, 'undo of delete restores order')
h.undo(); h.undo(); h.undo()
assert.equal(snap(), start, 'full undo returns to start state')
assert.ok(!h.canUndo && h.canRedo)
h.redo(); h.redo(); h.redo(); h.redo()
assert.equal(m.objects.length, 2)
assert.equal(m.room.title, 'T2')
h.undo()
h.run(new AddCmd([fromPreset(presets[2], 0, 0)]))
assert.ok(!h.canRedo, 'new action clears redo stack')

// pack round trip
const bytes = await exportPack(m.room)
const back = await importPack(bytes)
assert.equal(back.objects.length, m.objects.length)
assert.equal(back.title, m.room.title)
assert.notEqual(back.id, m.room.id, 'import gets a fresh id')

// hostile input is clamped / rejected
const evil = sanitizeRoom({
  title: '<img src=x onerror=alert(1)>'.repeat(10), theme: '__proto__', time: 1e9,
  objects: [{ id: 'x', name: 5, color: 'url(javascript:1)', x: 'NaN', y: 1e12, w: -5, h: 1e9 }, { id: 'x' }]
})
assert.equal(evil.theme, 'library'); assert.equal(evil.time, 3600)
assert.equal(evil.objects[0].color, '#8a5a3b'); assert.ok(evil.objects[0].w >= 10 && evil.objects[0].h <= 1500)
assert.notEqual(evil.objects[0].id, evil.objects[1].id, 'duplicate ids are renamed')
assert.throws(() => sanitizeRoom({}))
await assert.rejects(importPack(new Uint8Array([1, 2, 3])))

// test play: clicking the exit wins
const lvl = toLevel(m.room)
const g = new Game(lvl)
let won = false
g.on('end', (r) => (won = r.won))
g.click(m.objects.find((o) => o.exit).id)
assert.ok(won, 'clicking the exit wins the room')
console.log('editor checks passed')

// ---------------- Phase 4: logic graph + solvability checker ----------------
import { analyzeLevel, analyzeRoom } from '../src/renderer/src/editor/analysis.js'
import { compileGraph, sanitizeGraph } from '../src/renderer/src/editor/logic.js'
import { allLevels } from '../src/renderer/src/levels/index.js'

// 1. the checker agrees that every built-in level is solvable, and finds no dead ends
for (const lvl of allLevels) {
  const r = analyzeLevel(lvl)
  assert.ok(r.solvable, `${lvl.id} should be solvable`)
  assert.ok(!r.issues.some((i) => i.message.startsWith('Dead end')), `${lvl.id} has no dead ends`)
  assert.ok(r.steps.length <= lvl.solution.length + 1, `${lvl.id}: shortest walkthrough (${r.steps.length}) is not longer than the scripted one`)
}

// 2. build a room from a graph: painting -> key (give item) ; chest needs key -> opens puzzle -> gem; door needs gem
const room = newRoom()
const exit = room.objects[0]; exit.exit = false // the door only opens through the graph
const mk = (name, x) => ({ id: name, name, icon: '', color: '#888888', x, y: 100, w: 100, h: 100, message: '', exit: false })
room.objects.push(mk('painting', 0), mk('chest', 200))
let nid = 0
const N = (type, data) => ({ id: ++nid, type, x: 0, y: 0, data })
const nodes = [
  N('t_click', { object: 'painting', once: 'yes' }), //1
  N('a_give', { name: 'Brass Key', icon: '🗝️' }), //2
  N('t_use', { item: 'brass key', object: 'chest', once: 'no' }), //3
  N('a_puzzle', { kind: 'keypad', title: 'Chest', param: '4271' }), //4
  N('a_give', { name: 'Gem', icon: '💎' }), //5
  N('t_use', { item: 'gem', object: exit.id, once: 'no' }), //6
  N('a_win', {}) //7
]
room.graph = { nodes, edges: [{ from: 1, to: 2 }, { from: 3, to: 4 }, { from: 4, to: 5 }, { from: 6, to: 7 }] }
const out = analyzeRoom(room)
assert.ok(out.solvable, 'graph room is solvable: ' + JSON.stringify(out.issues))
assert.deepEqual(out.steps.length, 3, 'walkthrough: click painting, use key, (puzzle), use gem -> ' + out.steps.join(' | '))
assert.ok(out.steps.some((s) => s.includes('solve the puzzle')))
assert.ok(!out.issues.some((i) => i.level === 'error'), 'no errors: ' + JSON.stringify(out.issues))
const lv = toLevel(room)
assert.equal(lv.items.brass_key.name, 'Brass Key')

// 3. break it: remove the painting -> key link; checker must report it is unfinishable
const broken = structuredClone(room)
broken.graph.edges = broken.graph.edges.filter((e) => e.from !== 1)
const bad = analyzeRoom(broken)
assert.ok(!bad.solvable)
assert.ok(bad.issues.some((i) => i.level === 'error' && /cannot be finished/.test(i.message)))
assert.ok(bad.issues.some((i) => /nothing ever gives it/.test(i.message)), 'missing key detected')

// 4. hidden object that is never revealed, and a room with no exit
const hid = structuredClone(room)
hid.objects.push({ ...mk('secret', 400), hidden: true })
assert.ok(analyzeRoom(hid).issues.some((i) => i.objectId === 'secret' && /hidden/.test(i.message)))
const noExit = newRoom(); noExit.objects = []
assert.ok(analyzeRoom(noExit).issues.some((i) => /no exit/.test(i.message)))

// 5. dead end: taking the key away for good before the chest is opened
const dead = structuredClone(room)
dead.objects.push(mk('trap', 600))
dead.graph.nodes.push(N('t_click', { object: 'trap', once: 'no' }), N('a_take', { item: 'brass key' }))
dead.graph.edges.push({ from: 8, to: 9 })
assert.ok(analyzeRoom(dead).issues.some((i) => /Dead end/.test(i.message)), 'dead end found')

// 6. graph sanitising + cycle detection
const sg = sanitizeGraph({ nodes: [{ id: 1, type: '__proto__' }, { id: 2, type: 't_click', data: { object: 'x'.repeat(500) } }, { id: 2, type: 'a_win' }], edges: [{ from: 2, to: 99 }, { from: 2, to: 2 }] })
assert.equal(sg.nodes.length, 1); assert.equal(sg.edges.length, 0); assert.ok(sg.nodes[0].data.object.length <= 100)
const cyc = compileGraph({ nodes: [N('t_click', { object: 'painting' }), N('c_flag', { flag: 'a' }), N('c_flag', { flag: 'b' })].map((n, i) => ({ ...n, id: i + 1 })), edges: [{ from: 1, to: 2 }, { from: 2, to: 3 }, { from: 3, to: 2 }] }, room.objects)
assert.ok(cyc.issues.some((i) => /loops/.test(i.message)))

// 7. graph survives a pack round trip
const re = await importPack(await exportPack(room))
assert.equal(re.graph.nodes.length, room.graph.nodes.length)
assert.ok(analyzeRoom(re).solvable, 'imported room is still solvable')
console.log('logic + checker checks passed')
