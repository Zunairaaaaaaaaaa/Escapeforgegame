// Solvability checker and creator suggestions.
// Explores every reachable game state with the real engine (puzzles are assumed solvable),
// then reports: can the room be finished, what is the shortest walkthrough, which choices
// lead to dead ends, and which parts of the room can never be reached or are never used.
import { Game } from '../game/engine.js'
import { toLevel } from './toLevel.js'

const MAX_STATES = 20000

export function analyzeRoom(room, cap = MAX_STATES) {
  const level = toLevel(room)
  const res = analyzeLevel(level, cap)
  res.issues.unshift(...level.compileIssues)
  const objects = new Map(room.objects.map((o) => [o.id, o]))
  res.issues.forEach((i) => {
    if (i.objectId && !objects.has(i.objectId)) delete i.objectId
  })
  return res
}

export function analyzeLevel(level, cap = MAX_STATES) {
  const issues = []
  const name = (id) => level.objects.find((o) => o.id === id)?.name ?? id
  const itemName = (id) => level.items?.[id]?.name ?? id

  // ---- static checks ------------------------------------------------------------
  const rules = level.rules
  const hasWin = rules.some((r) => r.do.some((a) => a.type === 'win'))
  if (!hasWin) {
    issues.push({ level: 'error', message: 'The room has no exit: nothing ever makes the player escape.', fix: 'Add an Exit Door from the toolbox, or add an "Escape! (win)" action in the logic.' })
  }
  const given = new Set(), referenced = new Set()
  for (const r of rules) {
    if (r.on.item) referenced.add(r.on.item)
    if (r.on.type === 'combine') referenced.add(r.on.target)
    for (const c of r.if ?? []) if (c.hasItem) referenced.add(c.hasItem)
    for (const a of r.do) {
      if (a.type === 'giveItem') given.add(a.item)
      if (a.type === 'takeItem') referenced.add(a.item)
    }
  }
  for (const id of referenced) {
    if (!given.has(id)) issues.push({ level: 'error', message: `The item "${itemName(id)}" is needed but nothing ever gives it to the player.`, fix: 'Add a "Give item" action with exactly this name.' })
  }

  // ---- explore the state space ------------------------------------------------------
  const onceRules = new Set(rules.map((r, i) => (r.once ? i : -1)).filter((i) => i >= 0))
  const g = new Game(level)
  let emitted = []
  let won = false
  const firedRules = new Set()
  g.on('puzzle', (p) => emitted.push(p.id))
  g.on('end', (r) => (won = r.won))
  g.on('rule', (i) => firedRules.add(i))

  const keyOf = (s) =>
    JSON.stringify([[...s.flags].sort(), [...s.inventory].sort(), [...s.hidden].sort(), s.fired.filter((i) => onceRules.has(i)).sort()])

  const states = new Map() // key -> { snap, parent, action, edges: [], won }
  const start = g.snapshot()
  states.set(keyOf(start), { snap: start, parent: null, action: null, edges: [], won: false })
  const queue = [keyOf(start)]
  const seenVisible = new Set(), seenItems = new Set()
  let truncated = false

  for (let qi = 0; qi < queue.length; qi++) {
    const key = queue[qi]
    const st = states.get(key)
    g.restore(st.snap)
    const visible = level.objects.filter((o) => !g.hidden.has(o.id)).map((o) => o.id)
    visible.forEach((id) => seenVisible.add(id))
    g.inventory.forEach((i) => seenItems.add(i))
    const inv = [...g.inventory]
    const actions = []
    for (const o of visible) actions.push({ t: 'click', o })
    for (const i of inv) for (const o of visible) actions.push({ t: 'use', i, o })
    for (let a = 0; a < inv.length; a++) for (let b = a + 1; b < inv.length; b++) actions.push({ t: 'combine', a: inv[a], b: inv[b] })

    for (const act of actions) {
      g.restore(st.snap)
      emitted = []
      won = false
      let puzzled = false
      if (act.t === 'click') g.click(act.o)
      else if (act.t === 'use') g.useItem(act.i, act.o)
      else g.combine(act.a, act.b)
      for (let guard = 0; emitted.length && guard < 20; guard++) {
        puzzled = true
        const ids = emitted
        emitted = []
        ids.forEach((id) => g.puzzleSolved(id))
      }
      const label =
        act.t === 'click' ? `Click "${name(act.o)}"` : act.t === 'use' ? `Use "${itemName(act.i)}" on "${name(act.o)}"` : `Combine "${itemName(act.a)}" + "${itemName(act.b)}"`
      const stepText = label + (puzzled ? ' and solve the puzzle' : '')
      const snap = g.snapshot()
      const nk = keyOf(snap) + (won ? '#won' : '') // winning is a state of its own
      if (nk === key) continue
      st.edges.push(nk)
      if (!states.has(nk)) {
        if (states.size >= cap) {
          truncated = true
          continue
        }
        states.set(nk, { snap, parent: key, action: stepText, edges: [], won })
        if (!won) queue.push(nk)
      }
    }
  }

  const pathTo = (key) => {
    const steps = []
    for (let k = key; states.get(k).parent; k = states.get(k).parent) steps.unshift(states.get(k).action)
    return steps
  }

  const winKey = [...states.keys()].find((k) => states.get(k).won)
  const solvable = winKey !== undefined
  const steps = solvable ? pathTo(winKey) : []

  if (truncated) {
    issues.push({ level: 'info', message: `The room is very large (over ${cap} states), so the checker only explored part of it.`, fix: 'Simplify the logic if you want a full check.' })
  } else {
    if (hasWin && !solvable) {
      issues.push({ level: 'error', message: 'This room cannot be finished: no sequence of actions reaches the exit.', fix: 'Check that every lock has a key the player can actually get, and that the exit is reachable.' })
    }
    if (solvable) {
      // dead ends: reachable states from which no win is reachable
      const rev = new Map()
      for (const [k, s] of states) for (const e of s.edges) (rev.get(e) ?? rev.set(e, []).get(e)).push(k)
      const good = new Set()
      const stack = [...states.keys()].filter((k) => states.get(k).won)
      while (stack.length) {
        const k = stack.pop()
        if (good.has(k)) continue
        good.add(k)
        stack.push(...(rev.get(k) ?? []))
      }
      const dead = queue.find((k) => !good.has(k))
      if (dead !== undefined) {
        issues.push({
          level: 'error',
          message: 'Dead end: the player can get stuck and never escape.',
          fix: 'Usually caused by taking away or hiding something that is still needed. Example path: ' + (pathTo(dead).join(' → ') || '(at the start)')
        })
      }
    }
    // things that can never happen
    rules.forEach((r, i) => {
      if (firedRules.has(i) || r.on.type === 'solved') return
      const what =
        r.on.type === 'click' ? `clicking "${name(r.on.target)}"` : r.on.type === 'useItem' ? `using "${itemName(r.on.item)}" on "${name(r.on.target)}"` : `combining "${itemName(r.on.item)}" with "${itemName(r.on.target)}"`
      issues.push({ level: 'warn', objectId: r.on.type !== 'combine' ? r.on.target : undefined, message: `A rule for ${what} can never fire.`, fix: 'The object may stay hidden, a condition can never be true, or the item can never be obtained.' })
    })
    for (const o of level.objects) {
      if (!seenVisible.has(o.id)) issues.push({ level: 'warn', objectId: o.id, message: `"${o.name}" is hidden and nothing ever reveals it.`, fix: 'Add a "Show object" action for it, or untick "Hidden at start".' })
    }
  }
  for (const i of seenItems) {
    if (!referenced.has(i)) issues.push({ level: 'info', message: `The item "${itemName(i)}" can be collected but is never used for anything.`, fix: 'If it is a key, add an "item used on object" trigger for it. Otherwise it may just be decoration.' })
  }
  for (const id of given) {
    if (!seenItems.has(id) && !truncated) issues.push({ level: 'warn', message: `The item "${itemName(id)}" is given in the logic but the player can never get it.`, fix: 'Make the trigger that gives it reachable.' })
  }
  return { solvable, steps, issues, states: states.size, truncated }
}
