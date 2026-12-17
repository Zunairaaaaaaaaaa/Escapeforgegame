import Konva from 'konva'
import { ART, drawFallback } from './objects.js'

let warned = false

// A Konva shape that draws one object's illustration. `env` is shared and live:
// { t, game, scene, open, hoverId } - read on every redraw, so state changes show immediately.
export function makeArtShape(o, env) {
  return new Konva.Shape({
    width: o.w,
    height: o.h,
    fill: '#000', // needed so the hit canvas paints the hit area
    sceneFunc(ctx) {
      const c = ctx._context
      c.save()
      try {
        const e = { ...env, o }
        ;(ART[o.art] ?? drawFallback)(c, o.w, o.h, e)
        if (env.hoverId === o.id) { // golden outline when the pointer is over it
          c.shadowColor = '#ffd166'
          c.shadowBlur = 18
          c.strokeStyle = 'rgba(255,209,102,0.95)'
          c.lineWidth = 2.5
          c.beginPath()
          c.roundRect(-3, -3, o.w + 6, o.h + 6, 8)
          c.stroke()
        }
      } catch (err) {
        if (!warned) console.warn('art error', o.art, err) // one bad drawing must not stop the room
        warned = true
      }
      c.restore()
    },
    hitFunc(ctx, shape) {
      ctx.beginPath()
      ctx.rect(-10, -10, o.w + 20, o.h + 20) // a little forgiving: tilted / animated art still counts
      ctx.closePath()
      ctx.fillStrokeShape(shape)
    }
  })
}
