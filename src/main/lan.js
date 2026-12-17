// Starts / stops the LAN server on request of the renderer ("Host a game").
import { ipcMain, app } from 'electron'
import { networkInterfaces } from 'node:os'
import { randomBytes } from 'node:crypto'
import { createLanServer } from './lanServer.js'

const DEFAULT_PORT = 3737

export function localIps() {
  return Object.values(networkInterfaces())
    .flat()
    .filter((n) => n && n.family === 'IPv4' && !n.internal)
    .map((n) => n.address)
}

export function registerLan() {
  let server = null

  async function stop() {
    if (server) await server.close()
    server = null
  }

  ipcMain.handle('lan:host', async () => {
    await stop()
    const token = randomBytes(16).toString('hex') // proves the local window is the host
    server = createLanServer({ token })
    let port
    try {
      port = await server.listen(DEFAULT_PORT)
    } catch {
      try {
        port = await server.listen(0) // 3737 busy: let the OS pick a free port
      } catch (e) {
        server = null
        return { ok: false, error: String(e.message ?? e) }
      }
    }
    return { ok: true, port, token, ips: localIps() }
  })
  ipcMain.handle('lan:stop', async () => {
    await stop()
    return { ok: true }
  })
  app.on('will-quit', () => server?.close())
}
