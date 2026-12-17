// SQLite storage (Node's built-in node:sqlite) for accounts, runs, saves, leaderboards and stats.
// Pure module: createStore(path) returns an object of functions; no Electron imports, so it
// can be tested headlessly (scripts/verify-db.mjs).
import { DatabaseSync } from 'node:sqlite'
import bcrypt from 'bcryptjs'
import { CAMPAIGN, ALL_LEVEL_IDS } from '../renderer/src/levels/meta.js'

const MODES = ['easy', 'normal', 'hard']
const PUZZLES = ['keypad', 'sliding', 'wire', 'lights', 'cipher', 'memory']
const LANGS = ['en', 'ur']
const THEMES = ['night', 'parchment', 'contrast']

export const ACHIEVEMENTS = [
  'first_escape', 'no_hints', 'no_mistakes', 'speedrunner', 'three_stars', 'hard_win',
  'chapter_library', 'chapter_lab', 'chapter_mansion', 'escape_artist', 'puzzle_pro'
]

const int = (v, min, max, d = min) => (Number.isFinite(+v) ? Math.min(max, Math.max(min, Math.round(+v))) : d)
const fail = (error) => ({ ok: false, error })

export function createStore(path) {
  const db = new DatabaseSync(path)
  db.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE COLLATE NOCASE,
      pass_hash TEXT NOT NULL,
      settings TEXT NOT NULL DEFAULT '{}',
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS runs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      level_id TEXT NOT NULL,
      mode TEXT NOT NULL,
      won INTEGER NOT NULL,
      stars INTEGER NOT NULL,
      time0 INTEGER NOT NULL,
      time_used INTEGER NOT NULL,
      hints INTEGER NOT NULL,
      wrong INTEGER NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS runs_level ON runs(level_id, won, time_used);
    CREATE INDEX IF NOT EXISTS runs_user ON runs(user_id, created_at);
    CREATE TABLE IF NOT EXISTS run_puzzles (
      run_id INTEGER NOT NULL REFERENCES runs(id) ON DELETE CASCADE,
      kind TEXT NOT NULL,
      opened INTEGER NOT NULL, solved INTEGER NOT NULL, wrong INTEGER NOT NULL, ms INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS saves (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      level_id TEXT NOT NULL,
      state TEXT NOT NULL,
      updated_at INTEGER NOT NULL,
      PRIMARY KEY (user_id, level_id)
    );
    CREATE TABLE IF NOT EXISTS achievements (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      key TEXT NOT NULL,
      unlocked_at INTEGER NOT NULL,
      PRIMARY KEY (user_id, key)
    );
  `)

  // simple login throttle: 5 failures per username per minute
  const failures = new Map()
  const throttled = (name) => (failures.get(name) ?? []).filter((t) => Date.now() - t < 60000).length >= 5
  const noteFail = (name) => failures.set(name, [...(failures.get(name) ?? []).filter((t) => Date.now() - t < 60000), Date.now()])

  const q = (sql) => db.prepare(sql)
  const publicUser = (u) => ({ id: u.id, username: u.username })

  async function signup(username, password) {
    username = String(username ?? '').trim()
    password = String(password ?? '')
    if (!/^(?! )(?!.* {2})(?!.* $)[A-Za-z0-9_. -]{3,20}$/.test(username)) return fail('Username must be 3–20 characters: letters, numbers, spaces, _ . or -')
    if (password.length < 6 || Buffer.byteLength(password) > 72) return fail('Password must be 6–72 characters.')
    if (q('SELECT 1 FROM users WHERE username = ?').get(username)) return fail('That username is already taken.')
    const hash = await bcrypt.hash(password, 10)
    const info = q('INSERT INTO users (username, pass_hash, created_at) VALUES (?, ?, ?)').run(username, hash, Date.now())
    return { ok: true, user: { id: Number(info.lastInsertRowid), username } }
  }

  async function login(username, password) {
    username = String(username ?? '').trim()
    if (throttled(username.toLowerCase())) return fail('Too many attempts. Wait a minute and try again.')
    const u = q('SELECT * FROM users WHERE username = ?').get(username)
    // always run a hash comparison so timing does not reveal whether the user exists
    const ok = await bcrypt.compare(String(password ?? ''), u?.pass_hash ?? '$2b$10$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidi')
    if (!u || !ok) {
      noteFail(username.toLowerCase())
      return fail('Wrong username or password.')
    }
    return { ok: true, user: publicUser(u) }
  }

  // ---- runs ---------------------------------------------------------------------
  function saveRun(userId, raw) {
    const levelId = String(raw?.levelId ?? '')
    if (!ALL_LEVEL_IDS.includes(levelId)) return fail('Unknown level')
    const mode = MODES.includes(raw.mode) ? raw.mode : 'normal'
    const time0 = int(raw.time0, 1, 7200)
    const run = {
      won: raw.won ? 1 : 0,
      stars: raw.won ? int(raw.stars, 1, 3) : 0,
      time0,
      timeUsed: int(raw.timeUsed, 0, time0),
      hints: int(raw.hints, 0, 3),
      wrong: int(raw.wrong, 0, 9999)
    }
    const info = q(
      'INSERT INTO runs (user_id, level_id, mode, won, stars, time0, time_used, hints, wrong, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)'
    ).run(userId, levelId, mode, run.won, run.stars, run.time0, run.timeUsed, run.hints, run.wrong, Date.now())
    const runId = Number(info.lastInsertRowid)
    const ins = q('INSERT INTO run_puzzles (run_id, kind, opened, solved, wrong, ms) VALUES (?,?,?,?,?,?)')
    let puzzlesOpened = 0
    for (const [kind, s] of Object.entries(raw.puzzles ?? {})) {
      if (!PUZZLES.includes(kind)) continue
      const opened = int(s.opened, 0, 999)
      puzzlesOpened += opened
      ins.run(runId, kind, opened, int(s.solved, 0, 999), int(s.wrong, 0, 9999), int(s.ms, 0, 36000000))
    }
    clearSave(userId, levelId)
    const unlocked = run.won ? checkAchievements(userId, { ...run, mode, levelId, puzzlesOpened }) : []
    return { ok: true, rank: run.won ? rankOf(userId, levelId) : null, achievements: unlocked }
  }

  function checkAchievements(userId, r) {
    const have = new Set(q('SELECT key FROM achievements WHERE user_id = ?').all(userId).map((a) => a.key))
    const wonLevels = new Set(q('SELECT DISTINCT level_id FROM runs WHERE user_id = ? AND won = 1').all(userId).map((x) => x.level_id))
    const solved = q('SELECT COALESCE(SUM(p.solved),0) AS n FROM run_puzzles p JOIN runs r ON r.id = p.run_id WHERE r.user_id = ?').get(userId).n
    const earned = {
      first_escape: true,
      no_hints: r.hints === 0,
      no_mistakes: r.wrong === 0 && r.puzzlesOpened > 0,
      speedrunner: r.timeUsed <= r.time0 * 0.5,
      three_stars: r.stars === 3,
      hard_win: r.mode === 'hard',
      chapter_library: CAMPAIGN[0].ids.every((i) => wonLevels.has(i)),
      chapter_lab: CAMPAIGN[1].ids.every((i) => wonLevels.has(i)),
      chapter_mansion: CAMPAIGN[2].ids.every((i) => wonLevels.has(i)),
      escape_artist: ALL_LEVEL_IDS.every((i) => wonLevels.has(i)),
      puzzle_pro: solved >= 20
    }
    const fresh = ACHIEVEMENTS.filter((k) => earned[k] && !have.has(k))
    const ins = q('INSERT OR IGNORE INTO achievements (user_id, key, unlocked_at) VALUES (?,?,?)')
    fresh.forEach((k) => ins.run(userId, k, Date.now()))
    return fresh
  }

  const achievements = (userId) => {
    const got = new Map(q('SELECT key, unlocked_at FROM achievements WHERE user_id = ?').all(userId).map((a) => [a.key, a.unlocked_at]))
    return ACHIEVEMENTS.map((key) => ({ key, unlockedAt: got.get(key) ?? null }))
  }

  const progress = (userId) => {
    const out = {}
    for (const r of q('SELECT level_id, MAX(stars) AS stars, MIN(time_used) AS best, COUNT(*) AS wins FROM runs WHERE user_id = ? AND won = 1 GROUP BY level_id').all(userId)) {
      out[r.level_id] = { stars: r.stars, bestTime: r.best, wins: r.wins }
    }
    return out
  }

  // ---- leaderboard: each player's best (fastest) winning run per level ------------------
  function board(levelId, mode) {
    const useMode = MODES.includes(mode)
    return q(`
      SELECT username, time_used AS timeUsed, mode, stars, hints FROM (
        SELECT u.username, r.time_used, r.mode, r.stars, r.hints,
               ROW_NUMBER() OVER (PARTITION BY r.user_id ORDER BY r.time_used ASC, r.id ASC) AS rn
        FROM runs r JOIN users u ON u.id = r.user_id
        WHERE r.level_id = ? AND r.won = 1 ${useMode ? 'AND r.mode = ?' : ''}
      ) WHERE rn = 1 ORDER BY time_used ASC, username ASC`).all(...(useMode ? [levelId, mode] : [levelId]))
  }
  function leaderboard(levelId, mode, limit = 10) {
    if (!ALL_LEVEL_IDS.includes(levelId)) return []
    return board(levelId, mode).slice(0, int(limit, 1, 100)).map((r, i) => ({ ...r, rank: i + 1 }))
  }
  function rankOf(userId, levelId) {
    const me = q('SELECT username FROM users WHERE id = ?').get(userId)?.username
    const i = board(levelId, null).findIndex((r) => r.username === me)
    return i < 0 ? null : i + 1
  }

  // ---- analytics -------------------------------------------------------------------------
  function stats(userId) {
    const runs = q('SELECT level_id AS levelId, mode, won, stars, time0, time_used AS timeUsed, hints, wrong, created_at AS at FROM runs WHERE user_id = ? ORDER BY created_at DESC, id DESC LIMIT 500').all(userId).reverse()
    const puzzles = q(`
      SELECT p.kind, SUM(p.opened) AS opened, SUM(p.solved) AS solved, SUM(p.wrong) AS wrong,
             CASE WHEN SUM(p.solved) > 0 THEN SUM(p.ms) / 1000.0 / SUM(p.solved) END AS avgSeconds
      FROM run_puzzles p JOIN runs r ON r.id = p.run_id WHERE r.user_id = ? GROUP BY p.kind`).all(userId)
    return { runs, puzzles }
  }

  // ---- saves (autosave / resume) ----------------------------------------------------------
  function putSave(userId, levelId, state) {
    if (!ALL_LEVEL_IDS.includes(levelId)) return fail('Unknown level')
    const json = JSON.stringify(state)
    if (json.length > 100000) return fail('Save too large')
    q('INSERT INTO saves (user_id, level_id, state, updated_at) VALUES (?,?,?,?) ON CONFLICT(user_id, level_id) DO UPDATE SET state = excluded.state, updated_at = excluded.updated_at').run(userId, levelId, json, Date.now())
    return { ok: true }
  }
  const getSave = (userId, levelId) => {
    const r = q('SELECT state FROM saves WHERE user_id = ? AND level_id = ?').get(userId, String(levelId))
    return r ? JSON.parse(r.state) : null
  }
  const clearSave = (userId, levelId) => void q('DELETE FROM saves WHERE user_id = ? AND level_id = ?').run(userId, String(levelId))
  const listSaves = (userId) => q('SELECT level_id AS levelId, updated_at AS at FROM saves WHERE user_id = ?').all(userId)

  // ---- settings -----------------------------------------------------------------------------
  function getSettings(userId) {
    try {
      return JSON.parse(q('SELECT settings FROM users WHERE id = ?').get(userId)?.settings ?? '{}')
    } catch {
      return {}
    }
  }
  function setSettings(userId, s) {
    const clean = {}
    if (LANGS.includes(s?.lang)) clean.lang = s.lang
    if (THEMES.includes(s?.theme)) clean.theme = s.theme
    if (MODES.includes(s?.mode)) clean.mode = s.mode
    q('UPDATE users SET settings = ? WHERE id = ?').run(JSON.stringify({ ...getSettings(userId), ...clean }), userId)
    return { ok: true }
  }

  return {
    signup, login, saveRun, progress, leaderboard, stats, achievements,
    putSave, getSave, clearSave, listSaves, getSettings, setSettings,
    getUser: (id) => { const u = q('SELECT id, username FROM users WHERE id = ?').get(id); return u ? publicUser(u) : null },
    close: () => db.close()
  }
}
