import { Emitter } from '../game/engine.js'

// The room being edited. All changes go through History commands (see commands.js).
export class RoomModel extends Emitter {
  constructor(room) {
    super()
    this.room = room
  }
  get objects() {
    return this.room.objects
  }
  byId(id) {
    return this.room.objects.find((o) => o.id === id)
  }
  // entries: [{ obj, index }]; index null = append
  insert(entries) {
    for (const { obj, index } of [...entries].sort((a, b) => (a.index ?? 1e9) - (b.index ?? 1e9))) {
      if (index == null) this.room.objects.push(obj)
      else this.room.objects.splice(index, 0, obj)
    }
    this.emit('change')
  }
  remove(ids) {
    const removed = []
    this.room.objects = this.room.objects.filter((o, i) => {
      if (!ids.includes(o.id)) return true
      removed.push({ obj: o, index: i })
      return false
    })
    this.emit('change')
    return removed
  }
  update(id, props) {
    Object.assign(this.byId(id), props)
    this.emit('change')
  }
  setMeta(props) {
    Object.assign(this.room, props)
    this.emit('change')
  }
}
