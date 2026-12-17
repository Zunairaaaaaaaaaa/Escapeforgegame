import Konva from 'konva'
import gsap from 'gsap'
import { makeArtShape } from './art/shape.js'
import { getScene, drawBackground, drawFx } from './art/scenes.js'

const W = 960
const H = 540

// Draws a room: static backdrop, animated objects, animated light/dust, optional flashlight.
export class RoomView {
  constructor(container, game, onClick) {
    this.game = game
    this.container = container
    this.onClick = onClick
    this.scene = getScene(game.level.scene)
    this.env = { t: 0, game, scene: this.scene, open: 0, hoverId: null }
    this.stage = new Konva.Stage({ container, width: W, height: H })
    this.bgLayer = new Konva.Layer({ listening: false })
    this.layer = new Konva.Layer()
    this.fxLayer = new Konva.Layer({ listening: false })
    this.stage.add(this.bgLayer, this.layer, this.fxLayer)
    this.bgLayer.add(new Konva.Shape({ listening: false, sceneFunc: (ctx) => drawBackground(ctx._context, this.scene, W, H) }))
    this.fxLayer.add(new Konva.Shape({ listening: false, sceneFunc: (ctx) => drawFx(ctx._context, this.scene, this.env, W, H) }))
    this.seen = new Set()
    this.ready = false
    this.light = { x: W / 2, y: H / 2 }
    if (game.level.dark) this.#initDark()
    this.build()
    this.resize()
    this.ro = new ResizeObserver(() => this.resize())
    this.ro.observe(container)
    game.on('objects', () => this.build())
    game.on('end', (r) => r.won && gsap.to(this.env, { open: 1, duration: 0.9, ease: 'power2.inOut' })) // the door swings open

    // ambient animation (~30 fps): flames, dust, blinking lights, spinning globe ...
    this.last = 0
    this.anim = new Konva.Animation((frame) => {
      this.env.t = frame.time / 1000
      if (frame.time - this.last < 33) return false
      this.last = frame.time
      return true
    }, [this.layer, this.fxLayer])
    this.anim.start()
  }

  // Dark rooms: a black overlay with a soft hole that follows the pointer (flashlight).
  #initDark() {
    this.darkLayer = new Konva.Layer({ listening: false })
    const self = this
    this.darkLayer.add(
      new Konva.Shape({
        sceneFunc(ctx) {
          const c = ctx._context
          const g = c.createRadialGradient(self.light.x, self.light.y, 50, self.light.x, self.light.y, 270)
          g.addColorStop(0, 'rgba(0,0,0,0)')
          g.addColorStop(1, 'rgba(0,0,0,0.84)')
          c.fillStyle = g
          c.fillRect(0, 0, W, H)
        }
      })
    )
    this.stage.add(this.darkLayer)
    this.stage.on('mousemove touchmove', () => {
      const p = this.stage.getRelativePointerPosition()
      if (p) {
        this.light = p
        this.darkLayer.batchDraw()
      }
    })
  }

  build() {
    const lvl = this.game.level
    this.layer.destroyChildren()
    for (const o of lvl.objects) {
      if (this.game.hidden.has(o.id)) continue
      const g = new Konva.Group({ x: o.x, y: o.y, id: o.id, name: 'obj' })
      if (o.y + o.h > 380 && o.y + o.h < 440) { // soft contact shadow for things standing on the floor
        g.add(new Konva.Ellipse({ x: o.w / 2, y: o.h, radiusX: o.w * 0.5, radiusY: 9, fill: 'rgba(0,0,0,0.32)', listening: false }))
      }
      g.add(makeArtShape(o, this.env))
      const label = new Konva.Label({ x: o.w / 2, y: -8, opacity: 0, listening: false })
      label.add(new Konva.Tag({ fill: 'rgba(10,12,20,0.88)', stroke: '#ffd166', strokeWidth: 1, cornerRadius: 6, pointerDirection: 'down', pointerWidth: 10, pointerHeight: 7 }))
      label.add(new Konva.Text({ text: o.name, fill: '#fff', fontSize: 15, padding: 6, fontFamily: 'Segoe UI, sans-serif' }))
      label.offsetX(label.width() / 2)
      g.add(label)
      g.on('mouseenter', () => {
        this.env.hoverId = o.id
        label.opacity(1)
        this.stage.container().style.cursor = 'pointer'
      })
      g.on('mouseleave', () => {
        if (this.env.hoverId === o.id) this.env.hoverId = null
        label.opacity(0)
        this.stage.container().style.cursor = 'default'
      })
      g.on('click tap', () => this.onClick(o.id))
      this.layer.add(g)
      if (this.ready && !this.seen.has(o.id)) {
        // newly revealed object (not part of the first draw): pop in
        const full = { x: o.x, y: o.y }
        g.offset({ x: o.w / 2, y: o.h / 2 })
        g.position({ x: o.x + o.w / 2, y: o.y + o.h / 2 })
        const p = { s: 0.2, a: 0 }
        const apply = () => {
          g.scale({ x: p.s, y: p.s })
          g.opacity(p.a)
        }
        apply()
        gsap.to(p, {
          s: 1, a: 1, duration: 0.5, ease: 'back.out(2)', onUpdate: apply,
          onComplete: () => {
            g.offset({ x: 0, y: 0 })
            g.position(full)
            g.scale({ x: 1, y: 1 })
            g.opacity(1)
          }
        })
      }
      this.seen.add(o.id)
    }
    this.ready = true
    this.layer.batchDraw()
  }

  resize() {
    const w = this.container.clientWidth
    if (!w) return
    const scale = w / W
    this.stage.size({ width: w, height: H * scale })
    this.stage.scale({ x: scale, y: scale })
    this.stage.batchDraw()
  }

  // Hit-test a point (px relative to the container); used for drag-and-drop of items.
  objectAt(px, py) {
    const shape = this.stage.getIntersection({ x: px, y: py })
    return shape?.findAncestor('.obj', true)?.id() ?? null
  }

  shake() {
    const el = this.container
    el.classList.remove('shake')
    void el.offsetWidth
    el.classList.add('shake')
  }

  destroy() {
    this.anim.stop()
    this.ro.disconnect()
    this.stage.destroy()
  }
}
