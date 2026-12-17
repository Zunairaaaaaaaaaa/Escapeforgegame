// <lights-puzzle>: Lights Out. Pressing a cell toggles it and its neighbours; turn them all off.
// The board is made by pressing random cells from a solved board, so it is always solvable.
import { makeRng } from '../core/rng'
import { solveLights } from './lightsSolver'

class LightsPuzzle extends HTMLElement {
  #n = 3
  #on = []
  #show = false

  connectedCallback() {
    this.#n = this.config?.size ?? (this.config?.mode === 'hard' ? 4 : 3)
    this.#on = Array(this.#n * this.#n).fill(false)
    const rnd = makeRng(this.config?.seed)
    do {
      for (let k = 0; k < this.#n * 2; k++) this.#toggle(Math.floor(rnd() * this.#on.length))
    } while (!this.#on.some(Boolean))
    this.#render()
  }

  #toggle(i) {
    const n = this.#n
    const r = Math.floor(i / n)
    const c = i % n
    for (const [dr, dc] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const rr = r + dr
      const cc = c + dc
      if (rr >= 0 && rr < n && cc >= 0 && cc < n) this.#on[rr * n + cc] = !this.#on[rr * n + cc]
    }
  }

  #render() {
    const plan = this.#show ? solveLights(this.#on, this.#n) : null
    this.innerHTML = `<div class="lo-grid" style="grid-template-columns:repeat(${this.#n},60px)">
      ${this.#on.map((v, i) => `<button type="button" class="lo-cell ${v ? 'on' : ''} ${plan?.[i] ? 'press' : ''}" data-i="${i}"></button>`).join('')}
    </div><button type="button" class="btn small lo-show">${this.#show ? 'Hide help' : '💡 Show which to press'}</button><p class="hint-text">Turn every light off. Pressing a light flips it and the lights directly above, below, left and right of it.</p>`
    this.querySelectorAll('.lo-cell').forEach((b) => (b.onclick = () => this.#press(+b.dataset.i)))
    this.querySelector('.lo-show').onclick = () => {
      this.#show = !this.#show
      this.#render()
    }
  }

  #press(i) {
    this.#toggle(i)
    this.#render()
    if (!this.#on.some(Boolean)) this.dispatchEvent(new CustomEvent('solved', { bubbles: true }))
  }
}
customElements.define('lights-puzzle', LightsPuzzle)
