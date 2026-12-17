import Konva from 'konva'
import { themes } from '../levels/themes'
import { makeArtShape } from '../game/art/shape'
import { ART } from '../game/art/objects'
import { getScene, drawBackground as paintScene } from '../game/art/scenes'
import { SetPropsCmd } from './commands'
import { ROOM_W, ROOM_H } from './rooms'

const GRID = 20

// Konva canvas for the room editor: select / multi-select / drag / resize / zoom / pan / grid snap.
export class EditorView {
  constructor(container, model, history, { onSelect, onZoom }) {
    this.container = container
    this.model = model
    this.history = history
    this.onSelect = onSelect
    this.onZoom = onZoom
    this.snapOn = true
    this.selected = []
    this.spaceDown = false

    this.artEnv = { t: 0, game: { flags: new Set() }, scene: getScene('study'), open: 0, hoverId: null }
    this.stage = new Konva.Stage({ container, width: container.clientWidth, height: container.clientHeight })
    this.bg = new Konva.Layer({ listening: false })
    this.layer = new Konva.Layer()
    this.ui = new Konva.Layer({ listening: false })
    this.stage.add(this.bg, this.layer, this.ui)

    this.tr = new Konva.Transformer({
      rotateEnabled: false,
      keepRatio: false,
      anchorSize: 9,
      borderStroke: '#f4a93b',
      anchorStroke: '#f4a93b',
      boundBoxFunc: (o, n) => (n.width < 20 || n.height < 20 ? o : n)
    })
    this.layer.add(this.tr)
    this.marquee = new Konva.Rect({ fill: '#f4a93b22', stroke: '#f4a93b', strokeWidth: 1, visible: false })
    this.ui.add(this.marquee)

    this.#wireStage()
    this.drawBackground()
    this.render()
    this.fit()
    this.ro = new ResizeObserver(() => {
      if (container.clientWidth > 0) this.stage.size({ width: container.clientWidth, height: container.clientHeight })
    })
    this.ro.observe(container)
    this.off = model.on('change', () => {
      this.drawBackground()
      this.render()
    })
  }

  snap(v) {
    return this.snapOn ? Math.round(v / GRID) * GRID : Math.round(v)
  }

  // ---- background: room area + grid ---------------------------------------
  drawBackground() {
    const t = themes[this.model.room.theme] ?? themes.library
    this.bg.destroyChildren()
    this.bg.add(new Konva.Rect({ x: -4000, y: -4000, width: 8000, height: 8000, fill: '#0a1220' }))
    this.artEnv.scene = getScene(t.scene)
    this.bg.add(new Konva.Shape({ listening: false, sceneFunc: (ctx) => paintScene(ctx._context, this.artEnv.scene, ROOM_W, ROOM_H) }))
    const grid = new Konva.Shape({
      sceneFunc: (ctx, shape) => {
        ctx.beginPath()
        for (let x = 0; x <= ROOM_W; x += GRID) {
          ctx.moveTo(x, 0)
          ctx.lineTo(x, ROOM_H)
        }
        for (let y = 0; y <= ROOM_H; y += GRID) {
          ctx.moveTo(0, y)
          ctx.lineTo(ROOM_W, y)
        }
        ctx.fillStrokeShape(shape)
      },
      stroke: '#ffffff12',
      strokeWidth: 1
    })
    this.bg.add(grid)
    this.bg.add(new Konva.Rect({ width: ROOM_W, height: ROOM_H, stroke: '#f4a93b88', strokeWidth: 2, dash: [8, 6] }))
  }

  // ---- objects --------------------------------------------------------------
  render() {
    this.layer.find('.eobj').forEach((n) => n.destroy())
    for (const o of this.model.objects) {
      const g = new Konva.Group({ x: o.x, y: o.y, id: o.id, name: 'eobj', draggable: true, opacity: o.hidden ? 0.4 : 1 })
      if (ART[o.art]) {
        g.add(makeArtShape(o, this.artEnv))
        if (o.exit) g.add(new Konva.Rect({ width: o.w, height: o.h, stroke: '#2ec4b6', strokeWidth: 3, dash: [8, 5], cornerRadius: 6, listening: false }))
      } else g.add(
        new Konva.Rect({
          width: o.w, height: o.h, fill: o.color, cornerRadius: 8,
          stroke: o.exit ? '#2ec4b6' : '#00000066', strokeWidth: o.exit ? 3 : 2
        }),
        new Konva.Text({
          text: o.icon, width: o.w, height: o.h - 18, align: 'center', verticalAlign: 'middle',
          fontSize: Math.max(12, Math.min(o.w, o.h - 18) * 0.5), listening: false
        }),
        new Konva.Text({
          text: o.name, y: o.h - 18, width: o.w, align: 'center', fill: '#fff', fontSize: 12, listening: false
        })
      )
      this.#wireObject(g)
      this.layer.add(g)
    }
    const before = this.selected.length
    this.selected = this.selected.filter((id) => this.model.byId(id))
    this.tr.moveToTop()
    this.#syncTransformer()
    this.layer.batchDraw()
    if (this.selected.length !== before) this.onSelect(this.selected)
  }

  #syncTransformer() {
    this.tr.nodes(this.selected.map((id) => this.layer.findOne('#' + id)).filter(Boolean))
  }

  select(ids, notify = true) {
    this.selected = ids
    this.#syncTransformer()
    this.layer.batchDraw()
    if (notify) this.onSelect(this.selected)
  }

  #wireObject(g) {
    g.on('mousedown touchstart', (e) => {
      if (e.evt.button === 1 || this.spaceDown) return
      e.cancelBubble = true
      const id = g.id()
      if (e.evt.shiftKey) {
        this.select(this.selected.includes(id) ? this.selected.filter((s) => s !== id) : [...this.selected, id])
      } else if (!this.selected.includes(id)) {
        this.select([id])
      }
    })
    g.on('dragstart', () => {
      if (this.spaceDown) return g.stopDrag()
      this.dragStart = {}
      for (const id of this.selected) {
        const n = this.layer.findOne('#' + id)
        if (n) this.dragStart[id] = { x: n.x(), y: n.y() }
      }
    })
    g.on('dragmove', () => {
      g.position({ x: this.snap(g.x()), y: this.snap(g.y()) })
      const s = this.dragStart?.[g.id()]
      if (!s) return
      const dx = g.x() - s.x
      const dy = g.y() - s.y
      for (const id of this.selected) {
        if (id === g.id()) continue
        const n = this.layer.findOne('#' + id)
        if (n) n.position({ x: this.dragStart[id].x + dx, y: this.dragStart[id].y + dy })
      }
    })
    g.on('dragend', (e) => {
      e.cancelBubble = true
      const changes = []
      for (const id of this.selected) {
        const n = this.layer.findOne('#' + id)
        const s = this.dragStart?.[id]
        if (!n || !s) continue
        if (n.x() !== s.x || n.y() !== s.y) {
          changes.push({ id, before: { x: s.x, y: s.y }, after: { x: n.x(), y: n.y() } })
        }
      }
      this.dragStart = null
      if (changes.length) this.history.run(new SetPropsCmd(changes, 'Move'))
    })
    g.on('transformend', () => {
      if (this.tr.nodes()[0] !== g) return // fires once per node; commit the whole selection once
      const changes = []
      for (const n of this.tr.nodes()) {
        const o = this.model.byId(n.id())
        if (!o) continue
        const after = {
          x: this.snap(n.x()),
          y: this.snap(n.y()),
          w: Math.max(20, this.snap(o.w * n.scaleX())),
          h: Math.max(20, this.snap(o.h * n.scaleY()))
        }
        changes.push({ id: o.id, before: { x: o.x, y: o.y, w: o.w, h: o.h }, after })
      }
      if (changes.length) this.history.run(new SetPropsCmd(changes, 'Resize'))
      else this.render()
    })
  }

  // ---- stage: marquee, zoom, pan, drop ---------------------------------------
  #wireStage() {
    const st = this.stage
    let origin = null

    st.on('mousedown touchstart', (e) => {
      if (e.evt.button === 1 || (this.spaceDown && e.evt.button === 0)) {
        st.draggable(true)
        st.startDrag()
        return
      }
      if (e.target.getParent()?.name() === 'eobj' || e.target.name() === 'eobj') return
      if (e.target.getParent() === this.tr || e.target.getParent()?.getParent?.() === this.tr) return
      origin = st.getRelativePointerPosition()
      this.marqueeShift = e.evt.shiftKey
      this.marquee.setAttrs({ x: origin.x, y: origin.y, width: 0, height: 0, visible: true })
    })
    st.on('dragend', (e) => {
      if (e.target === st) st.draggable(false)
    })
    st.on('mousemove touchmove', () => {
      if (!origin) return
      const p = st.getRelativePointerPosition()
      this.marquee.setAttrs({
        x: Math.min(origin.x, p.x), y: Math.min(origin.y, p.y),
        width: Math.abs(p.x - origin.x), height: Math.abs(p.y - origin.y)
      })
      this.ui.batchDraw()
    })
    window.addEventListener('mouseup', (this.onUp = () => {
      if (!origin) return
      origin = null
      const box = this.marquee.getClientRect()
      this.marquee.visible(false)
      const hit = this.layer
        .find('.eobj')
        .filter((n) => Konva.Util.haveIntersection(box, n.getClientRect()))
        .map((n) => n.id())
      const small = box.width < 4 && box.height < 4
      if (small) this.select(this.marqueeShift ? this.selected : [])
      else this.select(this.marqueeShift ? [...new Set([...this.selected, ...hit])] : hit)
      this.ui.batchDraw()
    }))

    st.on('wheel', (e) => {
      e.evt.preventDefault()
      const old = st.scaleX()
      const p = st.getPointerPosition()
      const factor = e.evt.deltaY < 0 ? 1.1 : 1 / 1.1
      this.zoomTo(old * factor, p)
    })
  }

  zoomTo(scale, anchor) {
    const st = this.stage
    const s = Math.min(3, Math.max(0.3, scale))
    anchor ??= { x: st.width() / 2, y: st.height() / 2 }
    const old = st.scaleX()
    const world = { x: (anchor.x - st.x()) / old, y: (anchor.y - st.y()) / old }
    st.scale({ x: s, y: s })
    st.position({ x: anchor.x - world.x * s, y: anchor.y - world.y * s })
    this.onZoom?.(s)
  }

  fit() {
    const st = this.stage
    const s = Math.min((st.width() - 60) / ROOM_W, (st.height() - 60) / ROOM_H)
    st.scale({ x: s, y: s })
    st.position({ x: (st.width() - ROOM_W * s) / 2, y: (st.height() - ROOM_H * s) / 2 })
    this.onZoom?.(s)
  }

  setSpace(down) {
    this.spaceDown = down
    this.stage.container().style.cursor = down ? 'grab' : 'default'
  }

  // Convert a DOM drop/pointer event into room coordinates.
  pointToRoom(e) {
    this.stage.setPointersPositions(e)
    return this.stage.getRelativePointerPosition()
  }

  destroy() {
    window.removeEventListener('mouseup', this.onUp)
    this.off?.()
    this.ro.disconnect()
    this.stage.destroy()
  }
}
