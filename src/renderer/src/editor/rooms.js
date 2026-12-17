// Storage for user-made rooms (localStorage drafts) and .efroom packs (zip of room.json + manifest.json).
import JSZip from 'jszip'
import { themes, door } from '../levels/themes.js'
import { newId } from './presets.js'
import { sanitizeGraph, emptyGraph } from './logic.js'
import { ART } from '../game/art/objects.js'

const KEY = 'escapeforge.rooms'
export const ROOM_W = 960
export const ROOM_H = 540

function readAll() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? {}
  } catch {
    return {}
  }
}
const writeAll = (all) => localStorage.setItem(KEY, JSON.stringify(all))

export const listRooms = () => Object.values(readAll()).sort((a, b) => b.modified - a.modified)
export const getRoom = (id) => readAll()[id]
export function saveRoom(room) {
  const all = readAll()
  all[room.id] = { ...room, modified: Date.now() }
  writeAll(all)
}
export function deleteRoom(id) {
  const all = readAll()
  delete all[id]
  writeAll(all)
}

export function newRoom() {
  return {
    id: 'r' + Date.now().toString(36),
    title: 'Untitled Room',
    theme: 'library',
    time: 300,
    objects: [{ ...door, id: newId(), x: 740, y: 80, w: 170, h: 320, exit: true, message: 'You escaped!' }],
    items: {},
    rules: [],
    graph: emptyGraph(),
    hints: [],
    modified: Date.now()
  }
}

// ---- sanitising (imported files are untrusted) ----
const num = (v, min, max, d) => (Number.isFinite(+v) ? Math.min(max, Math.max(min, +v)) : d)
const str = (v, max, d = '') => (typeof v === 'string' ? v.slice(0, max) : d)
const color = (v, d) => (/^#[0-9a-fA-F]{6}$/.test(v) ? v : d)

export function sanitizeRoom(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.objects)) throw new Error('Not a valid room file')
  const seen = new Set()
  const objects = raw.objects.slice(0, 200).map((o, i) => {
    let id = str(o?.id, 40, 'o' + i)
    if (seen.has(id)) id = newId()
    seen.add(id)
    return {
      id,
      name: str(o?.name, 40, 'Object'),
      art: Object.hasOwn(ART, o?.art) ? o.art : '',
      icon: str(o?.icon, 8),
      color: color(o?.color, '#8a5a3b'),
      x: num(o?.x, -2000, 3000, 0),
      y: num(o?.y, -2000, 3000, 0),
      w: num(o?.w, 10, 1500, 100),
      h: num(o?.h, 10, 1500, 100),
      message: str(o?.message, 300),
      exit: !!o?.exit,
      hidden: !!o?.hidden
    }
  })
  return {
    id: 'r' + Date.now().toString(36),
    title: str(raw.title, 60, 'Imported Room'),
    theme: Object.hasOwn(themes, raw.theme) ? raw.theme : 'library',
    time: num(raw.time, 30, 3600, 300),
    objects,
    // rules/items are derived from the graph, never imported directly
    items: {},
    rules: [],
    graph: sanitizeGraph(raw.graph),
    hints: Array.isArray(raw.hints) ? raw.hints.slice(0, 3).map((h) => str(h, 200)) : [],
    modified: Date.now()
  }
}

// ---- .efroom packs ----
export async function exportPack(room) {
  const zip = new JSZip()
  zip.file('manifest.json', JSON.stringify({ format: 1, app: 'EscapeForge', exported: new Date().toISOString() }))
  const { modified, ...rest } = room
  zip.file('room.json', JSON.stringify(rest, null, 2))
  return zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' })
}

export async function importPack(bytes) {
  const zip = await JSZip.loadAsync(bytes)
  const file = zip.file('room.json')
  if (!file) throw new Error('This is not an EscapeForge room pack')
  return sanitizeRoom(JSON.parse(await file.async('string')))
}

export const safeFileName = (title) => title.replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '_') || 'room'
