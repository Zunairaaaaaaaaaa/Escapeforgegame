// Progress storage. localStorage for now; replaced by SQLite in the accounts phase.
const KEY = 'escapeforge.progress'

export function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? {}
  } catch {
    return {}
  }
}

export function saveResult(levelId, stars, timeLeft) {
  const p = load()
  const prev = p[levelId]
  p[levelId] = {
    stars: Math.max(stars, prev?.stars ?? 0),
    bestTime: Math.max(timeLeft, prev?.bestTime ?? 0)
  }
  localStorage.setItem(KEY, JSON.stringify(p))
}

const MODE_KEY = 'escapeforge.mode'
export const getMode = () => localStorage.getItem(MODE_KEY) ?? 'normal'
export const setMode = (m) => localStorage.setItem(MODE_KEY, m)
