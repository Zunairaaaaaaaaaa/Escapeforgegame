// Client side of LAN multiplayer: one socket.io connection shared by lobby, game and result screens.
import { io } from 'socket.io-client'
import { Emitter } from '../game/engine'

const EVENTS = ['lobby', 'start', 'chat', 'progress', 'action', 'result', 'peer-left', 'host-left']

export class Net extends Emitter {
  socket = null
  lobby = null
  you = null // { id, host, name }
  chatLog = []
  hostInfo = null // { ips, port } when this machine is hosting

  connect(url, { name, token }) {
    return new Promise((resolve, reject) => {
      const s = io(url, { transports: ['websocket'], reconnection: false, timeout: 5000 })
      this.socket = s
      s.on('connect_error', () => reject(new Error('Could not connect. Check the address and that the host is hosting.')))
      s.on('connect', () =>
        s.emit('hello', { name, token }, (r) => {
          if (!r?.ok) {
            s.close()
            return reject(new Error(r?.error ?? 'Rejected by host'))
          }
          this.you = r.you
          this.lobby = r.lobby
          resolve(r)
        })
      )
      for (const e of EVENTS) {
        s.on(e, (p) => {
          if (e === 'lobby') this.lobby = p
          if (e === 'chat') this.chatLog.push(p)
          if (e === 'start') this.chatLog = this.chatLog.slice(-50)
          this.emit(e, p)
        })
      }
      s.on('disconnect', (reason) => this.emit('disconnect', reason))
    })
  }
  send(event, payload) {
    this.socket?.emit(event, payload)
  }
  close() {
    this.socket?.removeAllListeners()
    this.socket?.close()
    this.socket = null
    if (this.hostInfo) window.api?.lan('stop')
  }
}

let current = null
export const getNet = () => current
export const setNet = (n) => (current = n)

// "192.168.1.20", "host.local" -> http://host:port (rejects anything else)
export function hostUrl(host, port) {
  host = String(host).trim()
  port = Math.round(+port)
  if (!/^[A-Za-z0-9.-]{1,100}$/.test(host) || !(port >= 1 && port <= 65535)) throw new Error('Enter a valid IP address and port.')
  return `http://${host}:${port}`
}
