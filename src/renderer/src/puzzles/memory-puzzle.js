// <memory-puzzle>: Simon-style sequence. Watch the pads flash, then repeat the order.
import { tap } from '../core/audio'
import { makeRng } from '../core/rng'

const PADS = [
  { color: '#e63946', freq: 262 },
  { color: '#2ec4b6', freq: 330 },
  { color: '#f4a93b', freq: 392 },
  { color: '#4895ef', freq: 523 }
]

class MemoryPuzzle extends HTMLElement {
  #seq = []
  #pos = 0
  #playing = false
  #timers = []

  connectedCallback() {
    const len = (this.config?.length ?? 4) + (this.config?.mode === 'hard' ? 1 : 0)
    const rnd = makeRng(this.config?.seed)
    this.#seq = Array.from({ length: len }, () => Math.floor(rnd() * 4))
    this.innerHTML = `<div class="me-grid">${PADS.map((p, i) => `<button type="button" class="me-pad" data-i="${i}" style="--c:${p.color}"></button>`).join('')}</div>
      <p class="hint-text" id="me-status"></p>`
    this.querySelectorAll('.me-pad').forEach((b) => (b.onclick = () => this.#press(+b.dataset.i)))
    this.#later(() => this.#play(), 500)
  }

  disconnectedCallback() {
    this.#timers.forEach(clearTimeout)
  }

  #later(fn, ms) {
    this.#timers.push(setTimeout(() => this.isConnected && fn(), ms))
  }

  #status(t) {
    const el = this.querySelector('#me-status')
    if (el) el.textContent = t
  }

  #flash(i) {
    const pad = this.querySelectorAll('.me-pad')[i]
    pad.classList.add('lit')
    tap(i)
    this.#later(() => pad.classList.remove('lit'), 280)
  }

  #play() {
    this.#playing = true
    this.#pos = 0
    this.#status('Watch...')
    this.#seq.forEach((p, k) => this.#later(() => this.#flash(p), k * 600))
    this.#later(() => {
      this.#playing = false
      this.#status('Your turn!')
    }, this.#seq.length * 600)
  }

  #press(i) {
    if (this.#playing) return
    this.#flash(i)
    if (i !== this.#seq[this.#pos]) {
      this.dispatchEvent(new CustomEvent('wrong', { bubbles: true }))
      this.#playing = true
      this.#status('Wrong! Watch again...')
      return this.#later(() => this.#play(), 900)
    }
    this.#pos += 1
    if (this.#pos === this.#seq.length) this.dispatchEvent(new CustomEvent('solved', { bubbles: true }))
  }
}
customElements.define('memory-puzzle', MemoryPuzzle)
