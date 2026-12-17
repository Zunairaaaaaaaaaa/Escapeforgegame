// IPC bridge to the database. The signed-in user lives here in the main process,
// so the renderer can never pass (or spoof) a user id.
import { ipcMain, app } from 'electron'
import { join } from 'path'
import { createStore } from './db.js'

export function registerDb() {
  const store = createStore(join(app.getPath('userData'), 'escapeforge.db'))
  let userId = null
  const authed = (fn) => (_e, ...args) => (userId ? fn(userId, ...args) : { ok: false, error: 'Not signed in' })
  const handle = (name, fn) => ipcMain.handle('db:' + name, fn)

  handle('current', () => (userId ? store.getUser(userId) : null))
  handle('signup', async (_e, u, p) => {
    const r = await store.signup(u, p)
    if (r.ok) userId = r.user.id
    return r
  })
  handle('login', async (_e, u, p) => {
    const r = await store.login(u, p)
    if (r.ok) userId = r.user.id
    return r
  })
  handle('logout', () => {
    userId = null
    return { ok: true }
  })
  handle('saveRun', authed((id, run) => store.saveRun(id, run)))
  handle('progress', authed((id) => ({ ok: true, data: store.progress(id) })))
  handle('stats', authed((id) => ({ ok: true, data: store.stats(id) })))
  handle('achievements', authed((id) => ({ ok: true, data: store.achievements(id) })))
  handle('getSave', authed((id, level) => ({ ok: true, data: store.getSave(id, level) })))
  handle('putSave', authed((id, level, state) => store.putSave(id, level, state)))
  handle('clearSave', authed((id, level) => (store.clearSave(id, level), { ok: true })))
  handle('listSaves', authed((id) => ({ ok: true, data: store.listSaves(id) })))
  handle('getSettings', authed((id) => ({ ok: true, data: store.getSettings(id) })))
  handle('setSettings', authed((id, s) => store.setSettings(id, s)))
  // leaderboards are public to any signed-in or guest player
  handle('leaderboard', (_e, level, mode) => ({ ok: true, data: store.leaderboard(level, mode) }))

  app.on('will-quit', () => store.close())
}
