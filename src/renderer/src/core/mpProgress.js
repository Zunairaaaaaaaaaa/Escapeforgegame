// Race progress: the share of "milestone" rules (those that give an item, set a flag, reveal
// an object or win) the player has triggered. Capped at 99%; finishing the room sends 100.
export function milestoneRules(level) {
  return level.rules
    .map((r, i) => (r.do.some((a) => ['giveItem', 'setFlag', 'show', 'win'].includes(a.type)) ? i : -1))
    .filter((i) => i >= 0)
}

export function progressPercent(game, milestones) {
  if (!milestones.length) return 0
  const hit = milestones.filter((i) => game.fired.has(i)).length
  return Math.min(99, Math.round((hit / milestones.length) * 100))
}
