import Drawflow from 'drawflow'
import 'drawflow/dist/drawflow.min.css'
import { esc } from '../core/esc'
import { GraphCmd } from './commands'
import { NODE_TYPES, specInputs, specOutputs, defaultData, emptyGraph } from './logic'

// Visual logic builder on top of Drawflow. The graph lives in model.room.graph (our own
// canonical format); Drawflow is just the view. Undo/redo reloads the view from the model.
export class LogicView {
  constructor(container, model, history, { onNodeSelect } = {}) {
    this.model = model
    this.history = history
    this.container = container
    this.loading = false
    this.timer = null
    this.df = new Drawflow(container)
    this.df.reroute = false
    this.df.zoom_max = 1.6
    this.df.zoom_min = 0.4
    this.df.start()

    const changed = () => !this.loading && this.#schedule()
    for (const ev of ['nodeCreated', 'nodeRemoved', 'nodeMoved', 'connectionCreated', 'connectionRemoved', 'nodeDataChanged']) {
      this.df.on(ev, changed)
    }
    this.df.on('nodeSelected', (id) => onNodeSelect?.(this.#toOurId(id)))
    this.off = model.on('change', () => this.syncFromModel())
    this.load(model.room.graph ?? emptyGraph())
  }

  // ---- node markup -----------------------------------------------------------
  #html(type) {
    const spec = NODE_TYPES[type]
    const rows = spec.fields
      .map((f) => {
        const attr = `df-${f.key}`
        let control
        if (f.type === 'object') {
          control = `<select ${attr}><option value="">(choose object)</option>${this.model.objects
            .map((o) => `<option value="${esc(o.id)}">${esc(o.name)}</option>`)
            .join('')}</select>`
        } else if (f.type === 'select') {
          control = `<select ${attr}>${f.options.map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join('')}</select>`
        } else {
          control = `<input ${attr} type="text" maxlength="${f.max ?? 100}" />`
        }
        return `<label>${esc(f.label)}${control}</label>`
      })
      .join('')
    return `<div class="nd-title">${esc(spec.title)}</div>${rows}${spec.note ? `<div class="nd-note">${esc(spec.note)}</div>` : ''}`
  }

  addNode(type, data = defaultData(type), x, y) {
    const spec = NODE_TYPES[type]
    if (x === undefined) {
      const z = this.df.zoom
      // spread new nodes out in a grid so they never land on top of each other
      const n = Object.keys(this.df.export().drawflow.Home.data).length
      x = (this.container.clientWidth / 2 - this.df.canvas_x) / z - 330 + (n % 3) * 240
      y = (this.container.clientHeight / 2 - this.df.canvas_y) / z - 150 + (Math.floor(n / 3) % 3) * 190
    }
    return this.df.addNode(type, specInputs(type), specOutputs(type), x, y, `nd nd-${spec.kind}`, data, this.#html(type))
  }

  // ---- model <-> view -----------------------------------------------------------
  load(graph) {
    this.loading = true
    try {
      this.df.clear()
      const map = new Map()
      for (const n of [...graph.nodes].sort((a, b) => a.id - b.id)) {
        map.set(n.id, this.addNode(n.type, { ...defaultData(n.type), ...n.data }, n.x, n.y))
      }
      for (const e of graph.edges) this.df.addConnection(map.get(e.from), map.get(e.to), 'output_1', 'input_1')
    } finally {
      this.loading = false
    }
  }

  // Canonical form: ids renumbered 1..n in ascending order, fields in spec order, edges sorted.
  serialize() {
    const d = this.df.export().drawflow.Home.data
    const ids = Object.keys(d).map(Number).sort((a, b) => a - b)
    const map = new Map(ids.map((id, i) => [id, i + 1]))
    const nodes = ids.map((id) => {
      const n = d[id]
      const data = {}
      for (const f of NODE_TYPES[n.name].fields) data[f.key] = n.data?.[f.key] ?? f.default ?? ''
      return { id: map.get(id), type: n.name, x: Math.round(n.pos_x), y: Math.round(n.pos_y), data }
    })
    const edges = []
    for (const id of ids) {
      for (const c of d[id].outputs.output_1?.connections ?? []) edges.push({ from: map.get(id), to: map.get(+c.node) })
    }
    edges.sort((a, b) => a.from - b.from || a.to - b.to)
    return { nodes, edges }
  }

  #toOurId(dfId) {
    const ids = Object.keys(this.df.export().drawflow.Home.data).map(Number).sort((a, b) => a - b)
    return ids.indexOf(+dfId) + 1
  }

  #schedule() {
    clearTimeout(this.timer)
    this.timer = setTimeout(() => this.commit(), 350)
  }

  commit() {
    clearTimeout(this.timer)
    const after = this.serialize()
    const before = this.model.room.graph ?? emptyGraph()
    if (JSON.stringify(after) !== JSON.stringify(before)) this.history.run(new GraphCmd(before, after))
  }

  // After undo/redo (or an object being renamed/removed) rebuild the view if it differs.
  syncFromModel() {
    if (this.loading) return
    const mine = JSON.stringify(this.serialize())
    const theirs = JSON.stringify(this.model.room.graph ?? emptyGraph())
    if (mine !== theirs) this.load(this.model.room.graph)
    else this.#refreshObjectOptions()
  }

  // keep the object drop-downs up to date when objects are added / renamed / deleted
  #refreshObjectOptions() {
    const key = JSON.stringify(this.model.objects.map((o) => [o.id, o.name]))
    if (key === this.objectKey) return
    this.objectKey = key
    this.container.querySelectorAll('select[df-object]').forEach((sel) => {
      const cur = sel.value
      sel.innerHTML =
        '<option value="">(choose object)</option>' +
        this.model.objects.map((o) => `<option value="${esc(o.id)}">${esc(o.name)}</option>`).join('')
      sel.value = cur
    })
  }

  zoom(dir) {
    dir > 0 ? this.df.zoom_in() : this.df.zoom_out()
  }
  resetView() {
    this.df.zoom_reset()
    this.df.canvas_x = 0
    this.df.canvas_y = 0
    this.df.precanvas.style.transform = 'translate(0px, 0px) scale(1)'
  }

  highlight(nodeId) {
    this.container.querySelectorAll('.drawflow-node').forEach((n) => n.classList.remove('nd-flash'))
    const ids = Object.keys(this.df.export().drawflow.Home.data).map(Number).sort((a, b) => a - b)
    const dfId = ids[nodeId - 1]
    const el = dfId && this.container.querySelector('#node-' + dfId)
    if (el) {
      el.classList.add('nd-flash')
      setTimeout(() => el.classList.remove('nd-flash'), 2000)
    }
  }

  destroy() {
    clearTimeout(this.timer)
    this.commit()
    this.off?.()
    this.df.clear()
    this.container.innerHTML = ''
  }
}
