import gsap from 'gsap'
import { startMusic } from './audio'
// Tiny screen state machine: menu -> levels -> game -> result.
const screens = {}
let current = null
const root = () => document.getElementById('app')

export function register(name, factory) {
  screens[name] = factory
}

export function go(name, params = {}) {
  current?.destroy?.()
  const el = root()
  el.innerHTML = ''
  if (name !== 'game') startMusic('menu')
  current = screens[name](el, params)
  gsap.fromTo(el, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.35 }) // screen transition
}
