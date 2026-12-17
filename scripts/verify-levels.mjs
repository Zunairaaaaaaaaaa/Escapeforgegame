// Plays each level's scripted solution through the real engine and checks it ends in a win.
import { allLevels } from '../src/renderer/src/levels/index.js'
import { Game } from '../src/renderer/src/game/engine.js'

let failed = 0
for (const lvl of allLevels) {
  const errors = []
  const g = new Game(lvl)
  let pending = null
  g.on('puzzle', (p) => (pending = p.id))
  let won = false
  g.on('end', (r) => (won = r.won))
  const ids = new Set(lvl.objects.map((o) => o.id))
  for (const step of lvl.solution) {
    if (step.click) {
      if (!ids.has(step.click) || g.hidden.has(step.click)) errors.push(`click on missing/hidden ${step.click}`)
      pending = null
      g.click(step.click)
      if (!pending && !g.finished) {/* plain click is fine */}
    } else if (step.solve) {
      if (pending !== step.solve) errors.push(`solve ${step.solve} but pending puzzle is ${pending}`)
      g.puzzleSolved(step.solve)
      pending = null
    } else if (step.use) {
      const [item, target] = step.use
      if (!g.inventory.includes(item)) errors.push(`use ${item} but not in inventory`)
      g.useItem(item, target)
    } else if (step.combine) {
      const [a, b] = step.combine
      if (!g.inventory.includes(a) || !g.inventory.includes(b)) errors.push(`combine ${a}+${b} but missing`)
      g.combine(a, b)
    }
  }
  for (const i of g.inventory) if (!lvl.items[i]) errors.push(`item ${i} has no definition`)
  for (const r of lvl.rules) for (const a of r.do) if (a.type === 'giveItem' && !lvl.items[a.item]) errors.push(`giveItem ${a.item} undefined`)
  if (!won) errors.push('solution did not end in a win')
  if ((lvl.hints ?? []).length !== 3) errors.push('needs exactly 3 hints')
  console.log(`${errors.length ? 'FAIL' : 'ok  '} ${lvl.id}${errors.length ? ': ' + errors.join('; ') : ''}`)
  failed += errors.length
}
import { solveLights } from '../src/renderer/src/puzzles/lightsSolver.js'
for (const n of [3, 4, 5]) {
  for (let trial = 0; trial < 60; trial++) {
    // build a solvable board the same way the puzzle does: random presses from an all-off board
    const on = Array(n * n).fill(false)
    const flip = (i) => { const r = Math.floor(i / n), c = i % n; for (const [dr, dc] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = r + dr, b = c + dc; if (a >= 0 && a < n && b >= 0 && b < n) on[a * n + b] = !on[a * n + b] } }
    for (let k = 0; k < n * 2; k++) flip(Math.floor(Math.random() * n * n))
    const plan = solveLights(on, n)
    if (!plan) { console.log('FAIL lights: no plan for a solvable board'); failed++; continue }
    plan.forEach((p, i) => p && flip(i))
    if (on.some(Boolean)) { console.log('FAIL lights: plan did not clear the board', n); failed++ }
  }
}
// the board from the player's screenshot: only the centre is on
{ const on = Array(9).fill(false); on[4] = true; const p = solveLights(on, 3).map((v, i) => v && i).filter((v) => v !== false); console.log('centre-only 3x3 plan:', p.join(',')) }
console.log(`${allLevels.length} levels checked`)
process.exit(failed ? 1 : 0)
