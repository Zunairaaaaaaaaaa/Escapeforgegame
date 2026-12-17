// Data access for screens. Signed in -> SQLite (via the main process); guest -> localStorage.
import { load as loadLocal, saveResult as saveLocal, setMode } from './progress'
import { updateSettings, getSettings } from './settings'

let user = null

async function call(name, ...args) {
  if (!window.api?.db) return { ok: false, error: 'Database unavailable' }
  try {
    return await window.api.db(name, ...args)
  } catch (e) {
    return { ok: false, error: String(e.message ?? e) }
  }
}
const data = (r, fallback) => (r?.ok ? r.data : fallback)

export const currentUser = () => user

async function pullSettings() {
  const s = data(await call('getSettings'), {})
  const { mode, ...rest } = s
  if (Object.keys(rest).length) updateSettings(rest)
  if (mode) setMode(mode)
}

export async function init() {
  const u = await call('current')
  user = u && u.id ? u : null
  if (user) await pullSettings()
}

async function auth(name, username, password) {
  const r = await call(name, username, password)
  if (r.ok) {
    user = r.user
    await pullSettings()
  }
  return r
}
export const signup = (u, p) => auth('signup', u, p)
export const login = (u, p) => auth('login', u, p)
export async function logout() {
  await call('logout')
  user = null
}

// guest or signed in: { levelId: { stars, ... } }
export async function getProgress() {
  return user ? data(await call('progress'), {}) : loadLocal()
}

// run: { levelId, mode, won, stars, time0, timeUsed, hints, wrong, puzzles }
export async function saveRun(run) {
  if (!user) {
    if (run.won) saveLocal(run.levelId, run.stars, run.time0 - run.timeUsed)
    return { ok: true, rank: null, achievements: [] }
  }
  const r = await call('saveRun', run)
  return r.ok ? r : { ok: false, rank: null, achievements: [] }
}

export const getSave = async (levelId) => (user ? data(await call('getSave', levelId), null) : null)
export const putSave = (levelId, state) => (user ? call('putSave', levelId, state) : null)
export const listSaves = async () => (user ? data(await call('listSaves'), []) : [])
export const leaderboard = async (levelId, mode) => data(await call('leaderboard', levelId, mode), [])
export const getStats = async () => (user ? data(await call('stats'), { runs: [], puzzles: [] }) : null)
export const getAchievements = async () => (user ? data(await call('achievements'), []) : [])

// save a settings change locally and (if signed in) to the account
export async function saveSettings(patch) {
  updateSettings(patch)
  if (patch.mode) setMode(patch.mode)
  if (user) await call('setSettings', { ...getSettings(), ...patch })
}
