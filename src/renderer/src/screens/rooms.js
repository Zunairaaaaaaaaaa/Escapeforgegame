import { go } from '../core/screens'
import { esc } from '../core/esc'
import { listRooms, saveRoom, deleteRoom, newRoom, getRoom, exportPack, importPack, safeFileName } from '../editor/rooms'
import { toLevel } from '../editor/toLevel'

export default function roomsScreen(el) {
  const rooms = listRooms()
  el.innerHTML = `<div class="page">
    <button class="btn small" id="back">← Back</button>
    <h1>My Rooms</h1>
    <div class="row">
      <button class="btn primary small" id="new">＋ New room</button>
      <button class="btn small" id="import">Import .efroom</button>
      <span id="msg" class="status"></span>
    </div>
    <div class="cards rooms">
      ${
        rooms.length
          ? rooms
              .map(
                (r) => `<div class="card room-card" data-id="${esc(r.id)}">
          <b>${esc(r.title)}</b><small>${r.objects.length} objects · ${Math.round(r.time / 60)} min</small>
          <div class="row">
            <button class="btn small" data-act="open">Edit</button>
            <button class="btn small" data-act="play">Play</button>
            <button class="btn small" data-act="export">Export</button>
            <button class="btn small danger" data-act="delete">✕</button>
          </div></div>`
              )
              .join('')
          : '<p class="hint-text">No rooms yet. Create one, or import a .efroom file.</p>'
      }
    </div></div>`

  const $ = (s) => el.querySelector(s)
  const msg = (t) => ($('#msg').textContent = t)
  $('#back').onclick = () => go('menu')
  $('#new').onclick = () => {
    const r = newRoom()
    saveRoom(r)
    go('editor', { roomId: r.id })
  }
  $('#import').onclick = async () => {
    try {
      const file = await window.api.openFile()
      if (!file) return
      const room = await importPack(file.data)
      saveRoom(room)
      go('rooms')
    } catch (err) {
      msg('Import failed: ' + err.message)
    }
  }
  el.querySelectorAll('.room-card [data-act]').forEach((b) => {
    const id = b.closest('.room-card').dataset.id
    b.onclick = async () => {
      const act = b.dataset.act
      if (act === 'open') go('editor', { roomId: id })
      if (act === 'play') go('game', { level: toLevel(getRoom(id)), test: { back: 'rooms', params: {} } })
      if (act === 'delete') {
        if (b.dataset.armed) {
          deleteRoom(id)
          go('rooms')
        } else {
          b.dataset.armed = '1'
          b.textContent = 'Sure?'
          setTimeout(() => {
            delete b.dataset.armed
            b.textContent = '✕'
          }, 2500)
        }
      }
      if (act === 'export') {
        try {
          const room = getRoom(id)
          const path = await window.api.saveFile(safeFileName(room.title) + '.efroom', await exportPack(room))
          msg(path ? 'Exported' : 'Export cancelled')
        } catch (err) {
          msg('Export failed: ' + err.message)
        }
      }
    }
  })
}
