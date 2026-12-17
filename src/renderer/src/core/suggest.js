// Smart suggestions for players. Pure function: (progress, stats, levels, mode) -> suggestions.
// Each suggestion has a translation key + vars so the UI can show it in English or Urdu.
export const puzzleKinds = (level) => [
  ...new Set(level.rules.flatMap((r) => r.do.filter((a) => a.type === 'puzzle').map((a) => a.kind)))
]

const MODE_ORDER = ['easy', 'normal', 'hard']

export function suggest({ progress, stats, levels, mode }) {
  const done = (l) => !!progress[l.id]
  const unlocked = levels.filter((l, i) => i === 0 || done(levels[i - 1]))

  // ---- which room next ----------------------------------------------------------------
  let next = null
  const open = unlocked.find((l) => !done(l))
  if (open) next = { level: open, key: 'sug_next_new', vars: { title: open.title } }
  else {
    const worst = [...unlocked].sort((a, b) => progress[a.id].stars - progress[b.id].stars)[0]
    next =
      worst && progress[worst.id].stars < 3
        ? { level: worst, key: 'sug_replay', vars: { title: worst.title, n: progress[worst.id].stars } }
        : { level: null, key: 'sug_all_done', vars: {} }
  }
  if (next.level) next.kinds = puzzleKinds(next.level)

  // ---- puzzle type to practise (needs some history) -------------------------------------------
  let practice = null
  const ps = (stats?.puzzles ?? []).filter((p) => p.opened >= 2)
  if (ps.length) {
    const worst = [...ps].sort((a, b) => b.wrong / b.opened - a.wrong / a.opened)[0]
    const rate = worst.wrong / worst.opened
    if (rate >= 0.5) practice = { kind: worst.kind, key: 'sug_practice', vars: { pct: Math.round((rate / (1 + rate)) * 100) } }
    else {
      const timed = ps.filter((p) => p.avgSeconds != null)
      const mean = timed.reduce((s, p) => s + p.avgSeconds, 0) / (timed.length || 1)
      const slow = [...timed].sort((a, b) => b.avgSeconds - a.avgSeconds)[0]
      if (slow && timed.length > 1 && slow.avgSeconds >= mean * 1.5) {
        practice = { kind: slow.kind, key: 'sug_practice_slow', vars: { s: Math.round(slow.avgSeconds) } }
      }
    }
  }

  // ---- difficulty advice --------------------------------------------------------------------------
  let difficulty = null
  const recent = (stats?.runs ?? []).slice(-3)
  const m = MODE_ORDER.indexOf(mode)
  if (recent.length === 3) {
    if (recent.every((r) => r.won && r.stars === 3) && m < 2) {
      difficulty = { mode: MODE_ORDER[m + 1], key: 'sug_harder', vars: { n: 3 } }
    } else if (recent.filter((r) => !r.won).length >= 2 && m > 0) {
      difficulty = { mode: MODE_ORDER[m - 1], key: 'sug_easier', vars: {} }
    }
  }
  return { next, practice, difficulty }
}
