// <keypad-puzzle code="4271"> reusable custom element.
// Fires `solved` or `wrong` CustomEvents. Other puzzle types follow this same contract.
class KeypadPuzzle extends HTMLElement {
  #entered = ''

  connectedCallback() {
    this.#render()
  }

  get code() {
    return this.config?.code ?? ''
  }

  #render() {
    const keys = [1, 2, 3, 4, 5, 6, 7, 8, 9, 'C', 0, '⏎']
    this.innerHTML = `
      <div class="kp">
        <div class="kp-display">${'•'.repeat(this.#entered.length).padEnd(this.code.length, '_')}</div>
        <div class="kp-grid">
          ${keys.map((k) => `<button type="button" data-k="${k}">${k}</button>`).join('')}
        </div>
      </div>`
    this.querySelectorAll('button').forEach((b) =>
      b.addEventListener('click', () => this.#press(b.dataset.k))
    )
  }

  #press(k) {
    if (k === 'C') this.#entered = ''
    else if (k === '⏎') return this.#submit()
    else if (this.#entered.length < this.code.length) this.#entered += k
    this.#render()
    if (this.#entered.length === this.code.length) this.#submit()
  }

  #submit() {
    if (this.#entered === this.code) {
      this.dispatchEvent(new CustomEvent('solved', { bubbles: true }))
    } else {
      this.#entered = ''
      this.dispatchEvent(new CustomEvent('wrong', { bubbles: true }))
      this.#render()
    }
  }
}

customElements.define('keypad-puzzle', KeypadPuzzle)
