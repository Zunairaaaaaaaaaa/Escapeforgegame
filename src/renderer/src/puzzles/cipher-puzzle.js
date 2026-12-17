// <cipher-puzzle>: a row of letter wheels. Set them to the secret word and press Check.
import { makeRng } from '../core/rng'

const A = 65

class CipherPuzzle extends HTMLElement {
  #word = ''
  #cur = []

  connectedCallback() {
    this.#word = (this.config?.word ?? 'OPEN').toUpperCase()
    const rnd = makeRng(this.config?.seed)
    this.#cur = [...this.#word].map((ch) => A + ((ch.charCodeAt(0) - A + 1 + Math.floor(rnd() * 24)) % 26))
    this.#render()
  }

  #render() {
    this.innerHTML = `<div class="ci-row">
      ${this.#cur
        .map((c, i) => `<div class="ci-wheel"><button type="button" data-i="${i}" data-d="1">▲</button>
          <span>${String.fromCharCode(c)}</span><button type="button" data-i="${i}" data-d="-1">▼</button></div>`)
        .join('')}
    </div><button type="button" class="btn small" id="ci-check">Check</button>`
    this.querySelectorAll('.ci-wheel button').forEach(
      (b) =>
        (b.onclick = () => {
          const i = +b.dataset.i
          this.#cur[i] = A + ((this.#cur[i] - A + +b.dataset.d + 26) % 26)
          this.#render()
        })
    )
    this.querySelector('#ci-check').onclick = () => {
      if (String.fromCharCode(...this.#cur) === this.#word) {
        this.dispatchEvent(new CustomEvent('solved', { bubbles: true }))
      } else {
        this.dispatchEvent(new CustomEvent('wrong', { bubbles: true }))
      }
    }
  }
}
customElements.define('cipher-puzzle', CipherPuzzle)
