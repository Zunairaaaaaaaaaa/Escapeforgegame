// <wire-puzzle>: connect each left terminal to the matching colour on the right.
import { makeRng, shuffle } from '../core/rng'

const COLORS = ['#e63946', '#2ec4b6', '#f4a93b', '#4895ef', '#b388eb']

class WirePuzzle extends HTMLElement {
  #left = []
  #right = []
  #links = {} // left index -> right index
  #sel = null

  connectedCallback() {
    const n = this.config?.mode === 'hard' ? 5 : 4
    this.#left = COLORS.slice(0, n)
    this.#right = shuffle(this.#left, makeRng(this.config?.seed))
    if (this.#right.every((c, i) => c === this.#left[i])) this.#right.reverse()
    this.#render()
  }

  #render() {
    const n = this.#left.length
    const y = (i) => 30 + i * 52
    const lines = Object.entries(this.#links)
      .map(([l, r]) => `<line x1="40" y1="${y(+l)}" x2="220" y2="${y(r)}" stroke="${this.#left[l]}" stroke-width="6" stroke-linecap="round"/>`)
      .join('')
    const dots = (arr, x, side) =>
      arr
        .map((c, i) => `<circle class="wdot" data-side="${side}" data-i="${i}" cx="${x}" cy="${y(i)}" r="14" fill="${c}"
          stroke="${side === 'l' && this.#sel === i ? '#fff' : '#0008'}" stroke-width="4"/>`)
        .join('')
    this.innerHTML = `<svg width="260" height="${n * 52 + 8}" viewBox="0 0 260 ${n * 52 + 8}">${lines}${dots(this.#left, 40, 'l')}${dots(this.#right, 220, 'r')}</svg>
      <p class="hint-text">Click a left terminal, then the same colour on the right.</p>`
    this.querySelectorAll('.wdot').forEach((d) => (d.onclick = () => this.#click(d.dataset.side, +d.dataset.i)))
  }

  #click(side, i) {
    if (side === 'l') {
      this.#sel = i
    } else if (this.#sel !== null) {
      for (const k of Object.keys(this.#links)) if (this.#links[k] === i) delete this.#links[k]
      this.#links[this.#sel] = i
      this.#sel = null
      if (Object.keys(this.#links).length === this.#left.length) return this.#check()
    }
    this.#render()
  }

  #check() {
    const ok = Object.entries(this.#links).every(([l, r]) => this.#left[l] === this.#right[r])
    this.#render()
    if (ok) return this.dispatchEvent(new CustomEvent('solved', { bubbles: true }))
    this.#links = {}
    this.dispatchEvent(new CustomEvent('wrong', { bubbles: true }))
    setTimeout(() => this.isConnected && this.#render(), 350)
  }
}
customElements.define('wire-puzzle', WirePuzzle)
