// <sliding-puzzle>: 3x3 sliding tiles. Shuffled with legal moves so it is always solvable.
import { makeRng } from '../core/rng'

class SlidingPuzzle extends HTMLElement {
  #rnd
  #tiles = []
  #n = 3

  connectedCallback() {
    this.#rnd ??= makeRng(this.config?.seed)
    const size = this.#n * this.#n
    this.#tiles = [...Array(size).keys()].map((i) => (i + 1) % size) // 1..8, 0 = blank
    let blank = size - 1
    let prev = -1
    for (let i = 0; i < 120; i++) {
      const opts = this.#neighbours(blank).filter((o) => o !== prev)
      const next = opts[Math.floor(this.#rnd() * opts.length)]
      ;[this.#tiles[blank], this.#tiles[next]] = [this.#tiles[next], this.#tiles[blank]]
      prev = blank
      blank = next
    }
    if (this.#isSolved()) return this.connectedCallback()
    this.#render()
  }

  #neighbours(i) {
    const n = this.#n
    const r = Math.floor(i / n)
    const c = i % n
    const out = []
    if (r > 0) out.push(i - n)
    if (r < n - 1) out.push(i + n)
    if (c > 0) out.push(i - 1)
    if (c < n - 1) out.push(i + 1)
    return out
  }

  #isSolved() {
    return this.#tiles.every((t, i) => t === (i + 1) % this.#tiles.length)
  }

  #render() {
    this.innerHTML = `<div class="sl-grid" style="grid-template-columns:repeat(${this.#n},72px)">
      ${this.#tiles.map((t, i) => `<button type="button" class="sl-tile ${t ? '' : 'blank'}" data-i="${i}">${t || ''}</button>`).join('')}
    </div><p class="hint-text">Slide the tiles into order 1–8.</p>`
    this.querySelectorAll('.sl-tile').forEach((b) => (b.onclick = () => this.#move(+b.dataset.i)))
  }

  #move(i) {
    const blank = this.#tiles.indexOf(0)
    if (!this.#neighbours(blank).includes(i)) return
    ;[this.#tiles[blank], this.#tiles[i]] = [this.#tiles[i], this.#tiles[blank]]
    this.#render()
    if (this.#isSolved()) this.dispatchEvent(new CustomEvent('solved', { bubbles: true }))
  }
}
customElements.define('sliding-puzzle', SlidingPuzzle)
