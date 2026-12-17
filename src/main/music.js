// Optional personal playlist: the player picks audio files (e.g. vocal-only recordings) in a
// file dialog. Only those picked paths can be read back, and only by index, never by a path
// supplied from the renderer.
import { ipcMain, app, dialog, BrowserWindow } from 'electron'
import { join, basename, extname } from 'node:path'
import { readFile, writeFile, stat } from 'node:fs/promises'
import { existsSync, readFileSync } from 'node:fs'

const EXT = ['mp3', 'ogg', 'wav', 'm4a', 'aac', 'flac', 'opus']
const MAX_BYTES = 80 * 1024 * 1024

export function registerMusic() {
  const file = join(app.getPath('userData'), 'music.json')
  let files = []
  try {
    if (existsSync(file)) files = JSON.parse(readFileSync(file, 'utf8')).files.filter((p) => typeof p === 'string' && EXT.includes(extname(p).slice(1).toLowerCase()))
  } catch {
    files = []
  }
  const save = () => writeFile(file, JSON.stringify({ files }))

  ipcMain.handle('music:list', () => files.filter((p) => existsSync(p)).map((p) => basename(p)))
  ipcMain.handle('music:pick', async (e) => {
    const win = BrowserWindow.fromWebContents(e.sender)
    const { canceled, filePaths } = await dialog.showOpenDialog(win, {
      title: 'Choose your music files',
      properties: ['openFile', 'multiSelections'],
      filters: [{ name: 'Audio', extensions: EXT }]
    })
    if (canceled) return null
    files = filePaths.slice(0, 200)
    await save()
    return files.map((p) => basename(p))
  })
  ipcMain.handle('music:clear', async () => {
    files = []
    await save()
    return []
  })
  ipcMain.handle('music:read', async (_e, index) => {
    const live = files.filter((p) => existsSync(p))
    const p = Number.isInteger(index) ? live[index] : undefined
    if (!p) return null
    if ((await stat(p)).size > MAX_BYTES) return null
    return { name: basename(p), data: new Uint8Array(await readFile(p)) }
  })
}
