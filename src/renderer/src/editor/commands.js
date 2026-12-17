// Command pattern: every editor action is an object with do/undo, kept on two stacks.
import { Emitter } from '../game/engine.js'

export class History extends Emitter {
  #undo = []
  #redo = []
  constructor(model) {
    super()
    this.model = model
  }
  run(cmd) {
    cmd.do(this.model)
    this.#undo.push(cmd)
    this.#redo = []
    this.emit('history')
  }
  undo() {
    const cmd = this.#undo.pop()
    if (!cmd) return
    cmd.undo(this.model)
    this.#redo.push(cmd)
    this.emit('history')
  }
  redo() {
    const cmd = this.#redo.pop()
    if (!cmd) return
    cmd.do(this.model)
    this.#undo.push(cmd)
    this.emit('history')
  }
  get canUndo() {
    return this.#undo.length > 0
  }
  get canRedo() {
    return this.#redo.length > 0
  }
  get undoLabel() {
    return this.#undo.at(-1)?.label
  }
  get redoLabel() {
    return this.#redo.at(-1)?.label
  }
}

export class AddCmd {
  constructor(objs, label = 'Add') {
    this.objs = objs
    this.label = label
  }
  do(m) {
    m.insert(this.objs.map((obj) => ({ obj: { ...obj }, index: null })))
  }
  undo(m) {
    m.remove(this.objs.map((o) => o.id))
  }
}

export class RemoveCmd {
  label = 'Delete'
  constructor(ids) {
    this.ids = ids
  }
  do(m) {
    this.removed = m.remove(this.ids)
  }
  undo(m) {
    m.insert(this.removed)
  }
}

// changes: [{ id, before: {...}, after: {...} }]
export class SetPropsCmd {
  constructor(changes, label = 'Edit') {
    this.changes = changes
    this.label = label
  }
  do(m) {
    for (const c of this.changes) m.update(c.id, c.after)
  }
  undo(m) {
    for (const c of this.changes) m.update(c.id, c.before)
  }
}

export class MetaCmd {
  label = 'Room settings'
  constructor(before, after) {
    this.before = before
    this.after = after
  }
  do(m) {
    m.setMeta(this.after)
  }
  undo(m) {
    m.setMeta(this.before)
  }
}

// Logic-builder graph changes (whole-graph snapshots; the graph is small).
export class GraphCmd {
  constructor(before, after, label = 'Edit logic') {
    this.before = before
    this.after = after
    this.label = label
  }
  do(m) {
    m.setMeta({ graph: this.after })
  }
  undo(m) {
    m.setMeta({ graph: this.before })
  }
}
