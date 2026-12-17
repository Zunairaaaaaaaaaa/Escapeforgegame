import gsap from 'gsap'
import { go } from '../core/screens'
import { esc } from '../core/esc'
import { t } from '../core/i18n'
import * as store from '../core/store'
import { getMode } from '../core/progress'
import { Game } from '../game/engine'
import { RoomView } from '../game/roomView'
import { sfx, startMusic, getVolume, setVolume, isMuted, setMuted } from '../core/audio'
import { hashStr } from '../core/rng'
import { mountChat } from '../core/chatPanel'
import { milestoneRules, progressPercent } from '../core/mpProgress'
import '../puzzles'

const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, '0')}`

export default function gameScreen(el, { level, test, resume, mp }) {
  const net = mp?.net
  const coop = mp?.mode === 'coop'
  const race = mp?.mode === 'race'
  const mode = mp ? mp.difficulty : (resume?.mode ?? getMode())
  const game = new Game(level, mode)
  if (resume) game.importState(resume) // restore before the room is drawn
  el.innerHTML = `
    <div class="hud">
      <button class="btn small" id="quit">${t('quit')}</button>
      <b>${esc(level.title)} <small class="mode-tag">${t(mode)}</small></b>
      <span id="timer" class="timer">${fmt(game.time0)}</span>
      <span class="hud-right">
        <button class="btn small" id="notes" title="${t('clues')}">📓 <b id="ncount">0</b></button>
        <button class="btn small" id="mute" title="Mute"></button>
        <input id="vol" type="range" min="0" max="1" step="0.05" value="${getVolume()}" title="Volume" />
        <button class="btn small" id="hint">${t('hint')}</button>
      </span>
    </div>
    ${race ? `<div class="race"><div class="bar-row"><span>${t('mpYou')}</span><div class="bar"><i id="bar-me"></i></div><small id="pct-me">0%</small></div>
      <div class="bar-row"><span id="opp-name"></span><div class="bar opp"><i id="bar-opp"></i></div><small id="pct-opp">0%</small></div></div>` : ''}
    <div class="stage-wrap" data-room="${esc(level.theme ?? 'library')}"><div id="room"></div><div id="toast" class="toast"></div>
      ${mp ? '<div class="chat-dock"><button class="btn small" id="chat-toggle">💬</button><div id="chat-box" class="hidden"></div></div>' : ''}</div>
    <div class="inv" id="inv"></div>
    <div class="modal hidden" id="modal"><div class="panel">
      <h3 id="ptitle"></h3><ul id="pclues" class="pclues"></ul><div id="pbody"></div>
      <button class="btn small" id="pclose">${t('close')}</button></div></div>
    <div class="modal hidden" id="nmodal"><div class="panel notes"><h3 id="ntitle"></h3><ul id="nlist"></ul>
      <button class="btn small" id="nclose">${t('close')}</button></div></div>
    <div class="modal hidden countdown" id="count"><b id="count-n"></b></div>`

  const $ = (s) => el.querySelector(s)
  // In co-op every action goes to the host first and is applied from the broadcast, so both
  // players apply the same actions in the same order. Solo and race apply immediately.
  const act = {
    click: (id) => (coop ? net.send('action', { type: 'click', target: id }) : game.click(id)),
    use: (item, target) => (coop ? net.send('action', { type: 'use', item, target }) : game.useItem(item, target)),
    combine: (a, b) => (coop ? net.send('action', { type: 'combine', a, b }) : game.combine(a, b)),
    hint: () => (coop ? net.send('action', { type: 'hint' }) : showHint())
  }
  function showHint() {
    const h = game.nextHint()
    game.emit('message', h ? `💡 ${h}` : t('noMoreHints'))
  }
  const room = new RoomView($('#room'), game, (id) => {
    sfx('click')
    act.click(id)
  })

  // ---- audio controls
  const muteBtn = $('#mute')
  const paintMute = () => (muteBtn.textContent = isMuted() ? '🔇' : '🔊')
  paintMute()
  muteBtn.onclick = () => {
    setMuted(!isMuted())
    paintMute()
  }
  $('#vol').oninput = (e) => setVolume(+e.target.value)
  startMusic(level.scene ?? level.theme)

  // ---- clue notebook: a new clue opens a pop-up that stays until closed; the 📓 button lists all clues
  const noteModal = $('#nmodal')
  function renderNotes() {
    $('#ncount').textContent = game.notebook.length
    $('#nlist').innerHTML = game.notebook.length
      ? game.notebook.map((c, i) => `<li class="${i === game.notebook.length - 1 ? 'latest' : ''}">${esc(c)}</li>`).join('')
      : `<li class="muted">${t('noClues')}</li>`
  }
  function openNotes(fresh) {
    renderNotes()
    $('#ntitle').textContent = fresh ? '📓 ' + t('newClue') : '📓 ' + t('clues')
    noteModal.classList.remove('hidden')
    gsap.fromTo('.notes', { scale: 0.9, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.25 })
  }
  $('#notes').onclick = () => openNotes(false)
  $('#nclose').onclick = () => noteModal.classList.add('hidden')
  noteModal.onclick = (e) => e.target === noteModal && noteModal.classList.add('hidden')
  game.on('notebook', () => openNotes(true))
  renderNotes()

  // ---- toast messages
  let toastTween
  game.on('message', (text) => {
    const t = $('#toast')
    t.textContent = text
    toastTween?.kill()
    toastTween = gsap.timeline()
    toastTween.fromTo(t, { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.25 })
    toastTween.to(t, { autoAlpha: 0, delay: Math.max(3.5, text.length * 0.07), duration: 0.5 })
  })

  // ---- timer / hints
  game.on('tick', (s) => {
    const t = $('#timer')
    t.textContent = fmt(s)
    t.classList.toggle('low', s <= 30)
  })
  $('#hint').onclick = () => act.hint()

  // ---- inventory: drag an item onto a room object (use) or onto another item (combine)
  let lastPointer = { x: window.innerWidth / 2, y: window.innerHeight / 2 }
  $('#room').addEventListener('pointerdown', (e) => (lastPointer = { x: e.clientX, y: e.clientY }))

  function renderInv() {
    const inv = $('#inv')
    inv.innerHTML =
      `<span class="inv-label">${t('inventory')}</span>` +
      game.inventory
        .map((id) => `<div class="slot" data-item="${id}" title="${esc(level.items[id].name)}">${esc(level.items[id].icon)}</div>`)
        .join('')
    inv.querySelectorAll('.slot').forEach((slot) => {
      slot.onpointerdown = (e) => startDrag(e, slot)
    })
  }

  function startDrag(e, slot) {
    const ghost = slot.cloneNode(true)
    ghost.classList.add('ghost')
    document.body.appendChild(ghost)
    const move = (ev) => {
      ghost.style.left = ev.clientX - 26 + 'px'
      ghost.style.top = ev.clientY - 26 + 'px'
    }
    move(e)
    const up = (ev) => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      ghost.remove()
      const other = document.elementsFromPoint(ev.clientX, ev.clientY).find((n) => n.classList?.contains('slot'))
      if (other) {
        if (other.dataset.item !== slot.dataset.item) act.combine(slot.dataset.item, other.dataset.item)
        return
      }
      const r = $('#room').getBoundingClientRect()
      const target = room.objectAt(ev.clientX - r.left, ev.clientY - r.top)
      if (target) act.use(slot.dataset.item, target)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
  }

  // item flies from the clicked spot into the inventory bar
  game.on('pickup', (id) => {
    sfx('pickup')
    renderInv()
    const slot = $(`.slot[data-item="${id}"]`)
    if (!slot) return
    const to = slot.getBoundingClientRect()
    slot.style.opacity = 0
    const fly = document.createElement('div')
    fly.className = 'ghost fly'
    fly.textContent = level.items[id].icon ?? ''
    document.body.appendChild(fly)
    gsap.fromTo(
      fly,
      { left: lastPointer.x - 26, top: lastPointer.y - 26, scale: 1.6 },
      {
        left: to.left, top: to.top, scale: 1, duration: 0.7, ease: 'power2.inOut',
        onComplete: () => {
          fly.remove()
          slot.style.opacity = 1
          gsap.fromTo(slot, { scale: 1.4 }, { scale: 1, duration: 0.3 })
        }
      }
    )
  })
  game.on('inventory', renderInv)
  renderInv()

  // ---- puzzle modal (also records per-puzzle-type statistics for the dashboard)
  const modal = $('#modal')
  const pstats = {}
  let currentSeq = 0 // sequence number of the co-op action being applied
  let mirroring = false // true while applying the partner's click inside a puzzle
  const closeModal = () => {
    modal.classList.add('hidden')
    $('#pbody').replaceChildren() // also stops any running puzzle timers
  }
  const shakePanel = () => {
    const panel = $('.panel')
    panel.classList.remove('shake')
    void panel.offsetWidth
    panel.classList.add('shake')
  }
  const interactive = () => [...($('#pbody').firstElementChild?.querySelectorAll('button, .wdot') ?? [])]
  if (coop) {
    // a click inside a puzzle is forwarded; the partner replays it on their identical (seeded) copy
    $('#pbody').addEventListener(
      'click',
      (e) => {
        if (mirroring) return
        const idx = interactive().indexOf(e.target.closest('button, .wdot'))
        if (idx >= 0) net.send('action', { type: 'puzzleClick', idx })
      },
      true
    )
  }
  game.on('puzzle', (p) => {
    const ps = (pstats[p.kind] ??= { opened: 0, solved: 0, wrong: 0, ms: 0 })
    ps.opened += 1
    const openedAt = Date.now()
    $('#ptitle').textContent = p.title
    // your clues stay visible while you work on the puzzle
    $('#pclues').innerHTML = game.notebook.map((c) => `<li>📓 ${esc(c)}</li>`).join('')
    const pz = document.createElement(`${p.kind}-puzzle`)
    // same seed for both players => identical boards (race: per puzzle; co-op: per opening action)
    const seed = mp ? (mp.seed ^ hashStr(p.id) ^ currentSeq) >>> 0 : undefined
    pz.config = { ...p, mode, seed } // must be set before the element is attached
    pz.addEventListener('solved', () => {
      if (coop) {
        if (!mirroring) net.send('action', { type: 'solved', id: p.id }) // applied from the broadcast
        return
      }
      ps.solved += 1
      ps.ms += Date.now() - openedAt
      sfx('solve')
      modal.classList.add('hidden')
      $('#pbody').replaceChildren()
      game.puzzleSolved(p.id)
    })
    pz.addEventListener('wrong', () => {
      if (coop) {
        if (!mirroring) net.send('action', { type: 'wrong' })
        return
      }
      ps.wrong += 1
      sfx('wrong')
      game.puzzleWrong()
      shakePanel()
    })
    $('#pbody').replaceChildren(pz)
    modal.classList.remove('hidden')
    gsap.fromTo('.panel', { scale: 0.85, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.25 })
  })
  $('#pclose').onclick = () => (coop ? net.send('action', { type: 'puzzleClose' }) : closeModal())

  // ---- co-op: apply an action broadcast by the host (same order on both machines)
  function applyAction({ seq, from, action: a }) {
    currentSeq = seq
    const mine = from === net.you.id
    if (a.type === 'click') game.click(a.target)
    else if (a.type === 'use') game.useItem(a.item, a.target)
    else if (a.type === 'combine') game.combine(a.a, a.b)
    else if (a.type === 'hint') showHint()
    else if (a.type === 'puzzleClose') closeModal()
    else if (a.type === 'wrong') {
      sfx('wrong')
      game.puzzleWrong()
      shakePanel()
    } else if (a.type === 'solved') {
      sfx('solve')
      closeModal()
      game.puzzleSolved(a.id)
    } else if (a.type === 'puzzleClick' && !mine) {
      mirroring = true
      try {
        interactive()[a.idx]?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
      } finally {
        mirroring = false
      }
    }
    currentSeq = 0
  }

  // ---- autosave (signed-in players): every 5 s and when leaving mid-game
  const save = () => {
    if (test || mp || game.finished) return
    store.putSave(level.id, { ...game.exportState(), mode })
  }
  const saveTimer = setInterval(save, 5000)

  // ---- end of game: record the run, then show the result
  game.on('end', async (result) => {
    clearInterval(saveTimer)
    sfx(result.won ? 'win' : 'lose')
    if (result.won) sfx('door')
    let extra = {}
    if (mp) {
      // the host decides the outcome; we answer with our result and wait for 'result'
      net.send('finish', { won: result.won, timeUsed: game.time0 - result.timeLeft, stars: result.stars })
      if (!result.won && race) game.emit('message', t('mpWaitOpp'))
      return
    }
    if (!test) {
      extra = await store.saveRun({
        levelId: level.id, mode, won: result.won, stars: result.stars, time0: game.time0,
        timeUsed: game.time0 - result.timeLeft, hints: game.hintsUsed, wrong: game.wrongAttempts, puzzles: pstats
      })
    }
    setTimeout(() => go('result', { level, test, ...result, hints: game.hintsUsed, rank: extra.rank, achievements: extra.achievements ?? [] }), result.won ? 1500 : 700)
  })

  // ---- multiplayer wiring: chat, race bars, results, disconnects
  const offs = []
  let chat = null
  if (mp) {
    chat = mountChat($('#chat-box'), net)
    offs.push(chat.destroy)
    $('#chat-toggle').onclick = () => $('#chat-box').classList.toggle('hidden')
    const opp = mp.players.find((p) => p.id !== net.you.id)
    if (race) {
      $('#opp-name').textContent = opp?.name ?? '?'
      const ms = milestoneRules(level)
      const setBar = (who, pc) => {
        $('#bar-' + who).style.width = pc + '%'
        $('#pct-' + who).textContent = pc + '%'
      }
      let sent = -1
      game.on('rule', () => {
        const pc = progressPercent(game, ms)
        setBar('me', pc)
        if (pc !== sent) net.send('progress', { percent: (sent = pc) })
      })
      game.on('end', (r) => r.won && (setBar('me', 100), net.send('progress', { percent: 100 })))
      offs.push(net.on('progress', (m) => m.id !== net.you.id && setBar('opp', m.percent)))
    }
    if (coop) offs.push(net.on('action', applyAction))
    offs.push(net.on('result', (r) => go('mpresult', { result: r })))
    offs.push(net.on('peer-left', (p) => go('lobby', { notice: t('mpPeerLeft', { name: p.name }) })))
    const lost = (msg) => () => {
      net.close()
      go('multiplayer', { notice: msg })
    }
    offs.push(net.on('host-left', lost(t('mpHostLeft'))))
    offs.push(net.on('disconnect', lost(t('mpLost'))))
  }

  $('#quit').onclick = () => {
    if (mp) {
      offs.forEach((f) => f())
      net.close()
      return go('multiplayer')
    }
    test ? go(test.back, test.params) : go('levels')
  }
  const intro = mp ? (coop ? t('mpCoopDesc') : t('mpRaceDesc')) : (level.intro ?? 'Find a way out! Click objects to examine them. Drag inventory items onto objects, or onto each other to combine. Stuck? Press Hint.')
  if (mp) {
    // 3-2-1 before both players start
    const box = $('#count')
    box.classList.remove('hidden')
    let n = 3
    const tick = () => {
      $('#count-n').textContent = n > 0 ? n : t('mpGo')
      gsap.fromTo('#count-n', { scale: 1.8, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, duration: 0.4 })
      if (n-- < 0) {
        box.classList.add('hidden')
        game.start()
        return
      }
      countTimer = setTimeout(tick, 800)
    }
    var countTimer = setTimeout(tick, 100)
  } else game.start()
  game.emit('message', intro)

  return {
    destroy() {
      offs.forEach((f) => f())
      if (typeof countTimer !== 'undefined') clearTimeout(countTimer)
      clearInterval(saveTimer)
      save()
      game.stop()
      room.destroy()
    }
  }
}
