import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

// Custom APIs for renderer
const api = {
  saveFile: (defaultName, data) => ipcRenderer.invoke('file:save', { defaultName, data }),
  openFile: () => ipcRenderer.invoke('file:open'),
  // database calls: window.api.db('login', user, pass) -> Promise (handled in src/main/ipc.js)
  db: (name, ...args) => ipcRenderer.invoke('db:' + name, ...args),
  // LAN hosting: window.api.lan('host') -> { ok, port, token, ips }; 'stop'
  lan: (name, ...args) => ipcRenderer.invoke('lan:' + name, ...args),
  // personal playlist: music('list' | 'pick' | 'clear' | 'read', index)
  music: (name, ...args) => ipcRenderer.invoke('music:' + name, ...args)
}

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}
