// Game engine: holds state and runs the room's rules (trigger -> conditions -> actions).
// Rules are plain data so the visual logic builder (Phase 4) can edit them.

export class Emitter {
  #handlers = {}
  on(type, fn) {
    ;(this.#handlers[type] ??= []).push(fn)
    return () => this.off(type, fn)
  }
  off(type, fn) {
    this.#handlers[type] = (this.#handlers[type] ?? []).filter((f) => f !== fn)
  }
  emit(type, payload) {
    ;(this.#handlers[type] ?? []).slice().forEach((f) => f(payload))
  }
}

export const MODES = {
  easy: { mult: 1.5, hintCost: 0 },
  normal: { mult: 1, hintCost: 15 },
  hard: { mult: 0.7, hintCost: 25 }
}

export class Game extends Emitter {
  constructor(level, mode = 'normal') {
    super()
    this.level = level
    this.mode = mode
    this.time0 = Math.round(level.time * MODES[mode].mult)
    this.flags = new Set()
    this.inventory = []
    this.hidden = new Set(level.objects.filter((o) => o.hidden).map((o) => o.id))
    this.timeLeft = this.time0
    this.hintsUsed = 0
    this.wrongAttempts = 0
    this.notebook = []
    this.fired = new Set()
    this.finished = false
    this.#timer = null
  }
  #timer

  start() {
    this.#timer = setInterval(() => {
      this.timeLeft -= 1
      this.emit('tick', this.timeLeft)
      if (this.timeLeft <= 0) this.#end(false)
    }, 1000)
  }

  stop() {
    clearInterval(this.#timer)
  }

  // ---- input events from the UI -------------------------------------------
  click(target) {
    this.#dispatch({ type: 'click', target }, 'Nothing interesting.')
  }
  useItem(item, target) {
    this.#dispatch({ type: 'useItem', item, target }, "That doesn't work here.")
  }
  combine(a, b) {
    this.#dispatch({ type: 'combine', item: a, target: b }, "Those don't fit together.")
  }
  puzzleSolved(id) {
    this.#dispatch({ type: 'solved', target: id })
  }
  puzzleWrong() {
    this.wrongAttempts += 1
    this.emit('wrong')
  }

  // ---- snapshots (used by the solvability checker to explore states) ----------
  snapshot() {
    return {
      flags: [...this.flags],
      inventory: [...this.inventory],
      hidden: [...this.hidden],
      fired: [...this.fired]
    }
  }
  restore(s) {
    this.flags = new Set(s.flags)
    this.inventory = [...s.inventory]
    this.hidden = new Set(s.hidden)
    this.fired = new Set(s.fired)
    this.finished = false
  }

  // Full state for autosave / resume. importState validates everything (saves come from disk).
  exportState() {
    return {
      ...this.snapshot(),
      notebook: [...this.notebook],
      timeLeft: this.timeLeft,
      hintsUsed: this.hintsUsed,
      wrong: this.wrongAttempts
    }
  }
  importState(s) {
    const strs = (a, max = 200) => (Array.isArray(a) ? a.filter((x) => typeof x === 'string').slice(0, max) : [])
    const objects = new Set(this.level.objects.map((o) => o.id))
    this.restore({
      flags: strs(s.flags),
      inventory: strs(s.inventory).filter((i) => Object.hasOwn(this.level.items ?? {}, i)),
      hidden: strs(s.hidden).filter((o) => objects.has(o)),
      fired: (Array.isArray(s.fired) ? s.fired : []).filter((i) => Number.isInteger(i) && i >= 0 && i < this.level.rules.length)
    })
    this.notebook = strs(s.notebook, 100)
    this.timeLeft = Math.min(this.time0, Math.max(1, Math.round(+s.timeLeft) || this.time0))
    this.hintsUsed = Math.min(3, Math.max(0, Math.round(+s.hintsUsed) || 0))
    this.wrongAttempts = Math.max(0, Math.round(+s.wrong) || 0)
  }

  // ---- hints ---------------------------------------------------------------
  nextHint() {
    const hints = this.level.hints ?? []
    if (this.hintsUsed >= hints.length) return null
    const hint = hints[this.hintsUsed]
    this.hintsUsed += 1
    this.timeLeft = Math.max(1, this.timeLeft - MODES[this.mode].hintCost * this.hintsUsed) // later hints cost more
    this.emit('tick', this.timeLeft)
    return hint
  }

  // ---- scoring -------------------------------------------------------------
  stars() {
    let s = 3
    if (this.hintsUsed >= 2) s -= 1
    if (this.wrongAttempts > 3) s -= 1
    if (this.timeLeft < this.time0 * 0.4) s -= 1
    return Math.max(1, s)
  }

  // ---- rules ---------------------------------------------------------------
  #dispatch(ev, fallback) {
    const rule = this.level.rules.find((r, i) => this.#matches(r, i, ev))
    if (!rule) return fallback && this.emit('message', fallback)
    const idx = this.level.rules.indexOf(rule)
    this.fired.add(idx)
    this.emit('rule', idx)
    for (const a of rule.do) this.#run(a)
  }

  #matches(rule, index, ev) {
    const on = rule.on
    if (on.type !== ev.type) return false
    if (ev.type === 'combine') {
      // order of the two items does not matter
      const same = on.item === ev.item && on.target === ev.target
      const swapped = on.item === ev.target && on.target === ev.item
      if (!same && !swapped) return false
    } else {
      if (on.target !== ev.target) return false
      if (on.item !== undefined && on.item !== ev.item) return false
    }
    if (rule.once && this.fired.has(index)) return false
    return (rule.if ?? []).every((c) => this.#check(c))
  }

  #check(c) {
    if (c.flag) return this.flags.has(c.flag)
    if (c.notFlag) return !this.flags.has(c.notFlag)
    if (c.hasItem) return this.inventory.includes(c.hasItem)
    return true
  }

  #run(a) {
    switch (a.type) {
      case 'say':
        this.emit('message', a.text)
        break
      case 'setFlag':
        this.flags.add(a.flag)
        break
      case 'giveItem':
        if (!this.inventory.includes(a.item)) {
          this.inventory.push(a.item)
          this.emit('inventory')
          this.emit('pickup', a.item)
        }
        break
      case 'takeItem':
        this.inventory = this.inventory.filter((i) => i !== a.item)
        this.emit('inventory')
        break
      case 'show':
        this.hidden.delete(a.object)
        this.emit('objects')
        break
      case 'hide':
        this.hidden.add(a.object)
        this.emit('objects')
        break
      case 'clue':
        this.notebook.push(a.text)
        this.emit('notebook')
        break
      case 'puzzle':
        this.emit('puzzle', a)
        break
      case 'win':
        this.#end(true)
        break
    }
  }

  #end(won) {
    if (this.finished) return
    this.finished = true
    this.stop()
    this.emit('end', { won, stars: won ? this.stars() : 0, timeLeft: this.timeLeft })
  }
}
