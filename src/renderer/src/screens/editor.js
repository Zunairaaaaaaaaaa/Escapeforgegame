import { go } from '../core/screens'
import { esc } from '../core/esc'
import { RoomModel } from '../editor/model'
import { History, AddCmd, RemoveCmd, SetPropsCmd, MetaCmd } from '../editor/commands'
import { EditorView } from '../editor/editorView'
import { presets, fromPreset, newId } from '../editor/presets'
import { getRoom, saveRoom, exportPack, safeFileName, ROOM_W, ROOM_H } from '../editor/rooms'
import { toLevel } from '../editor/toLevel'
import { themes } from '../levels/themes'
import { LogicView } from '../editor/logicView'
import { analyzeRoom } from '../editor/analysis'
import { NODE_TYPES } from '../editor/logic'
import { ART_NAMES } from '../game/art/objects'

const FIELDS = [
  { key: 'name', label: 'Name', type: 'text', max: 40, single: true },
  { key: 'art', label: 'Look', type: 'art', single: true },
  { key: 'icon', label: 'Icon (emoji, plain box only)', type: 'text', max: 8, single: true },
  { key: 'message', label: 'Message when clicked', type: 'textarea', max: 300, single: true },
  { key: 'color', label: 'Colour', type: 'color' },
  { key: 'x', label: 'X', type: 'number', single: true },
  { key: 'y', label: 'Y', type: 'number', single: true },
  { key: 'w', label: 'Width', type: 'number', single: true, min: 20 },
  { key: 'h', label: 'Height', type: 'number', single: true, min: 20 },
  { key: 'exit', label: 'This object is the exit', type: 'checkbox' },
  { key: 'hidden', label: 'Hidden at start (reveal with logic)', type: 'checkbox' }
]

export default function editorScreen(el, { roomId }) {
  const room = getRoom(roomId)
  if (!room) {
    go('rooms')
    return
  }
  const model = new RoomModel(structuredClone(room))
  const history = new History(model)
  let clipboard = []
  let pasteCount = 0

  el.innerHTML = `
    <div class="ed-top">
      <button class="btn small" id="back">← My Rooms</button>
      <input id="title" class="ed-title" maxlength="60" value="${esc(model.room.title)}" />
      <span class="tabs"><button class="tab sel" data-tab="room">Room</button><button class="tab" data-tab="logic">Logic</button><button class="tab" data-tab="check" id="checktab">Check</button></span>
      <button class="btn small" id="undo">↶ Undo</button>
      <button class="btn small" id="redo">↷ Redo</button>
      <label class="chk"><input type="checkbox" id="snap" checked /> Snap</label>
      <button class="btn small" id="zout">−</button><span id="zoom" class="zoom">100%</span>
      <button class="btn small" id="zin">+</button><button class="btn small" id="fit">Fit</button>
      <span class="grow"></span><span id="status" class="status"></span>
      <button class="btn small" id="export">Export .efroom</button>
      <button class="btn small primary" id="test">▶ Test play</button>
    </div>
    <div class="ed-main" id="v-room">
      <aside class="ed-tools"><h4>Toolbox</h4><p class="hint-text">Drag onto the room, or click to add.</p>
        ${presets
          .map((p, i) => `<div class="tool" draggable="true" data-i="${i}"><span>${p.icon}</span>${esc(p.name)}</div>`)
          .join('')}
      </aside>
      <div class="ed-canvas" id="canvas"></div>
      <aside class="ed-props" id="props"></aside>
    </div>
    <div class="ed-main hidden" id="v-logic">
      <aside class="ed-tools" id="palette"><h4>Logic nodes</h4>
        <p class="hint-text">Click to add. Drag from a node's right dot to the next node's left dot.</p>
        ${['trigger', 'condition', 'action']
          .map(
            (k) => `<div class="pal-h pal-${k}">${{ trigger: 'Triggers (start here)', condition: 'Conditions', action: 'Actions' }[k]}</div>` +
              Object.entries(NODE_TYPES)
                .filter(([, s]) => s.kind === k)
                .map(([t, s]) => `<button class="pal pal-${k}" data-node="${t}">${esc(s.title)}</button>`)
                .join('')
          )
          .join('')}
      </aside>
      <div class="ed-canvas" id="dfcanvas"></div>
      <aside class="ed-props"><h4>How it reads</h4>
        <p class="hint-text"><b>Trigger</b> → <b>conditions</b> → <b>actions</b>. Example: <i>When "Desk" is clicked</i> → <i>Open puzzle (keypad 4271)</i> → <i>Give item "Key"</i>.</p>
        <p class="hint-text">Items are created by "Give item" and referred to by name. "Open puzzle" runs what is connected after it when solved. One node can feed several branches. Delete: select a node and press Delete.</p>
        <div class="row"><button class="btn small" id="lzin">+</button><button class="btn small" id="lzout">−</button></div>
      </aside>
    </div>
    <div class="ed-main hidden" id="v-check"><div class="check" id="check"></div></div>
    <div class="ed-help">Click / Shift-click / drag-box to select · Space or middle-mouse drag to pan · wheel to zoom · Del, Ctrl+Z/Y, Ctrl+C/V/D/A, arrows to nudge</div>`

  const $ = (s) => el.querySelector(s)
  const view = new EditorView($('#canvas'), model, history, {
    onSelect: () => buildProps(),
    onZoom: (s) => ($('#zoom').textContent = Math.round(s * 100) + '%')
  })

  setTimeout(() => view.fit(), 60) // fit once the layout has settled

  // ---- status / autosave -----------------------------------------------------
  let statusTimer, saveTimer
  const status = (t) => {
    $('#status').textContent = t
    clearTimeout(statusTimer)
    statusTimer = setTimeout(() => ($('#status').textContent = ''), 3000)
  }
  const saveNow = () => saveRoom(model.room)
  model.on('change', () => {
    clearTimeout(saveTimer)
    saveTimer = setTimeout(saveNow, 300)
  })

  // ---- history buttons ---------------------------------------------------------
  const paintHistory = () => {
    $('#undo').disabled = !history.canUndo
    $('#redo').disabled = !history.canRedo
    $('#undo').title = history.undoLabel ? 'Undo ' + history.undoLabel : ''
    $('#redo').title = history.redoLabel ? 'Redo ' + history.redoLabel : ''
    syncProps()
  }
  history.on('history', paintHistory)
  $('#undo').onclick = () => history.undo()
  $('#redo').onclick = () => history.redo()

  // ---- actions ---------------------------------------------------------------
  const sel = () => view.selected.map((id) => model.byId(id)).filter(Boolean)

  function addObjects(objs, label) {
    history.run(new AddCmd(objs, label))
    view.select(objs.map((o) => o.id))
  }
  function deleteSelected() {
    if (view.selected.length) {
      history.run(new RemoveCmd([...view.selected]))
      view.select([])
    }
  }
  function copy() {
    clipboard = sel().map((o) => ({ ...o }))
    pasteCount = 0
    if (clipboard.length) status(`Copied ${clipboard.length}`)
  }
  function paste() {
    if (!clipboard.length) return
    pasteCount += 1
    const off = 20 * pasteCount
    addObjects(clipboard.map((o) => ({ ...o, id: newId(), x: o.x + off, y: o.y + off })), 'Paste')
  }
  function nudge(dx, dy) {
    const changes = sel().map((o) => ({ id: o.id, before: { x: o.x, y: o.y }, after: { x: o.x + dx, y: o.y + dy } }))
    if (changes.length) history.run(new SetPropsCmd(changes, 'Nudge'))
  }
  function setProp(key, value) {
    const changes = sel()
      .filter((o) => o[key] !== value)
      .map((o) => ({ id: o.id, before: { [key]: o[key] }, after: { [key]: value } }))
    if (changes.length) history.run(new SetPropsCmd(changes, 'Edit ' + key))
  }

  // ---- toolbox -----------------------------------------------------------------
  let spawn = 0
  el.querySelectorAll('.tool').forEach((t) => {
    const p = presets[+t.dataset.i]
    t.onclick = () => {
      spawn = (spawn + 1) % 8
      addObjects([fromPreset(p, 200 + spawn * 40, 120 + spawn * 30)], 'Add ' + p.name)
    }
    t.ondragstart = (e) => e.dataTransfer.setData('text/plain', 'preset:' + t.dataset.i)
  })
  const canvas = $('#canvas')
  canvas.ondragover = (e) => e.preventDefault()
  canvas.ondrop = (e) => {
    e.preventDefault()
    const m = /^preset:(\d+)$/.exec(e.dataTransfer.getData('text/plain'))
    const p = m && presets[+m[1]]
    if (!p) return
    const pt = view.pointToRoom(e)
    addObjects([fromPreset(p, view.snap(pt.x - p.w / 2), view.snap(pt.y - p.h / 2))], 'Add ' + p.name)
  }

  // ---- property panel ----------------------------------------------------------
  function buildProps() {
    const box = $('#props')
    const objs = sel()
    if (!objs.length) {
      box.innerHTML = `<h4>Room settings</h4>
        <label>Title<input data-meta="title" maxlength="60" /></label>
        <label>Theme<select data-meta="theme">${Object.keys(themes)
          .map((t) => `<option value="${t}">${esc(themes[t].chapter)}</option>`)
          .join('')}</select></label>
        <label>Time limit (seconds)<input data-meta="time" type="number" min="30" max="3600" /></label>
        <p class="hint-text">${model.objects.length} objects · room is ${ROOM_W}×${ROOM_H}</p>`
      box.querySelectorAll('[data-meta]').forEach((inp) => {
        inp.onchange = () => {
          const key = inp.dataset.meta
          let v = inp.value
          if (key === 'time') v = Math.min(3600, Math.max(30, Math.round(+v) || 300))
          if (key === 'title') v = v.trim().slice(0, 60) || 'Untitled Room'
          if (model.room[key] !== v) history.run(new MetaCmd({ [key]: model.room[key] }, { [key]: v }))
        }
      })
    } else {
      const single = objs.length === 1
      box.innerHTML = `<h4>${single ? esc(objs[0].name) : objs.length + ' objects'}</h4>
        ${FIELDS.filter((f) => single || !f.single)
          .map((f) => {
            const attrs = `data-key="${f.key}"`
            if (f.type === 'art') return `<label>${f.label}<select ${attrs}><option value="">Plain box</option>${ART_NAMES.map((n) => `<option value="${n}">${n}</option>`).join('')}</select></label>`
            if (f.type === 'textarea') return `<label>${f.label}<textarea ${attrs} rows="3" maxlength="${f.max}"></textarea></label>`
            if (f.type === 'checkbox') return `<label class="chk"><input type="checkbox" ${attrs} /> ${f.label}</label>`
            return `<label>${f.label}<input type="${f.type}" ${attrs} ${f.max ? `maxlength="${f.max}"` : ''} /></label>`
          })
          .join('')}
        <div class="row"><button class="btn small" id="dup">Duplicate</button><button class="btn small danger" id="del">Delete</button></div>`
      box.querySelectorAll('[data-key]').forEach((inp) => {
        const f = FIELDS.find((x) => x.key === inp.dataset.key)
        inp.onchange = () => {
          if (f.type === 'checkbox') return setProp(f.key, inp.checked)
          if (f.type === 'number') return setProp(f.key, Math.max(f.min ?? -2000, Math.round(+inp.value) || 0))
          setProp(f.key, f.type === 'color' ? inp.value : inp.value.slice(0, f.max))
        }
      })
      $('#del').onclick = deleteSelected
      $('#dup').onclick = () => {
        copy()
        paste()
      }
    }
    syncProps()
  }

  // Update field values in place (without rebuilding, so typing/tabbing is not interrupted).
  function syncProps() {
    const box = $('#props')
    const objs = sel()
    if (!objs.length) {
      box.querySelectorAll('[data-meta]').forEach((inp) => {
        if (inp !== document.activeElement) inp.value = model.room[inp.dataset.meta]
      })
      return
    }
    box.querySelectorAll('[data-key]').forEach((inp) => {
      if (inp === document.activeElement) return
      const vals = new Set(objs.map((o) => o[inp.dataset.key]))
      const v = objs[0][inp.dataset.key]
      if (inp.type === 'checkbox') {
        inp.checked = !!v
        inp.indeterminate = vals.size > 1
      } else inp.value = v ?? ''
    })
  }
  model.on('change', () => {
    const showingObject = !!$('#props [data-key]')
    if (showingObject !== sel().length > 0) buildProps() // selection emptied (e.g. undo of add)
    else syncProps()
  })

  // ---- top bar -----------------------------------------------------------------
  $('#title').onchange = (e) => {
    const v = e.target.value.trim().slice(0, 60) || 'Untitled Room'
    e.target.value = v
    if (v !== model.room.title) history.run(new MetaCmd({ title: model.room.title }, { title: v }))
  }
  model.on('change', () => {
    const t = $('#title')
    if (t !== document.activeElement) t.value = model.room.title
  })
  $('#snap').onchange = (e) => (view.snapOn = e.target.checked)
  $('#zin').onclick = () => view.zoomTo(view.stage.scaleX() * 1.2)
  $('#zout').onclick = () => view.zoomTo(view.stage.scaleX() / 1.2)
  $('#fit').onclick = () => view.fit()
  $('#back').onclick = () => {
    saveNow()
    go('rooms')
  }
  $('#test').onclick = () => {
    saveNow()
    go('game', { level: toLevel(model.room), test: { back: 'editor', params: { roomId } } })
  }
  $('#export').onclick = async () => {
    try {
      const bytes = await exportPack(model.room)
      const path = await window.api.saveFile(safeFileName(model.room.title) + '.efroom', bytes)
      status(path ? 'Exported' : 'Export cancelled')
    } catch (err) {
      status('Export failed: ' + err.message)
    }
  }

  // ---- keyboard ----------------------------------------------------------------
  const typing = (t) => /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && t.type !== 'checkbox'
  const onKey = (e) => {
    if (typing(e.target)) return
    const ctrl = e.ctrlKey || e.metaKey
    const k = e.key.toLowerCase()
    if (tab !== 'room') {
      if (ctrl && k === 'z') return e.preventDefault(), e.shiftKey ? history.redo() : history.undo()
      if (ctrl && k === 'y') return e.preventDefault(), history.redo()
      return
    }
    if (e.code === 'Space') {
      e.preventDefault()
      return view.setSpace(true)
    }
    if (ctrl && k === 'z') return e.preventDefault(), e.shiftKey ? history.redo() : history.undo()
    if (ctrl && k === 'y') return e.preventDefault(), history.redo()
    if (ctrl && k === 'c') return copy()
    if (ctrl && k === 'x') return copy(), deleteSelected()
    if (ctrl && k === 'v') return paste()
    if (ctrl && k === 'd') return e.preventDefault(), copy(), paste()
    if (ctrl && k === 'a') return e.preventDefault(), view.select(model.objects.map((o) => o.id))
    if (k === 'delete' || k === 'backspace') return deleteSelected()
    if (k === 'escape') return view.select([])
    const step = e.shiftKey ? 1 : 20
    const arrows = { arrowleft: [-step, 0], arrowright: [step, 0], arrowup: [0, -step], arrowdown: [0, step] }
    if (arrows[k]) {
      e.preventDefault()
      nudge(...arrows[k])
    }
  }
  const onKeyUp = (e) => e.code === 'Space' && view.setSpace(false)
  window.addEventListener('keydown', onKey)
  window.addEventListener('keyup', onKeyUp)

  // ---- tabs: Room / Logic / Check -------------------------------------------------
  let tab = 'room'
  let logic = null
  function setTab(name) {
    if (tab === 'logic' && name !== 'logic') logic?.commit()
    tab = name
    el.querySelectorAll('.tab').forEach((b) => b.classList.toggle('sel', b.dataset.tab === name))
    for (const t of ['room', 'logic', 'check']) $('#v-' + t).classList.toggle('hidden', t !== name)
    if (name === 'logic' && !logic) {
      logic = new LogicView($('#dfcanvas'), model, history, {})
    }
    if (name === 'check') runCheck(20000)
  }
  el.querySelectorAll('.tab').forEach((b) => (b.onclick = () => setTab(b.dataset.tab)))
  el.querySelectorAll('[data-node]').forEach((b) => (b.onclick = () => logic?.addNode(b.dataset.node)))
  $('#lzin').onclick = () => logic?.zoom(1)
  $('#lzout').onclick = () => logic?.zoom(-1)

  // ---- check: solvability + suggestions ---------------------------------------------
  let checkTimer
  function runCheck(cap) {
    if (tab === 'logic') logic?.commit()
    const r = analyzeRoom(model.room, cap)
    const errs = r.issues.filter((i) => i.level === 'error').length
    const warns = r.issues.filter((i) => i.level === 'warn').length
    $('#checktab').textContent = 'Check' + (errs + warns ? ` (${errs + warns})` : ' ✓')
    $('#checktab').classList.toggle('bad', errs > 0)
    if (tab !== 'check') return
    const icon = { error: '⛔', warn: '⚠️', info: 'ℹ️' }
    $('#check').innerHTML = `
      <div class="verdict ${r.solvable && !errs ? 'ok' : 'bad'}">${
        r.solvable ? (errs ? '⚠ Finishable, but there are problems below' : `✔ Solvable in ${r.steps.length} step${r.steps.length === 1 ? '' : 's'}`) : '✘ This room cannot be finished yet'
      }</div>
      <p class="hint-text">Checked ${r.states} game states. Puzzles are assumed to be solvable by the player.</p>
      ${r.solvable ? `<details><summary>Show the shortest walkthrough (spoiler)</summary><ol>${r.steps.map((x) => `<li>${esc(x)}</li>`).join('')}</ol></details>` : ''}
      <h4>Suggestions</h4>
      ${r.issues.length ? '' : '<p class="hint-text">No problems found. Nice room!</p>'}
      <ul class="issues">${r.issues
        .map(
          (i, n) => `<li class="issue ${i.level}" data-n="${n}"><span>${icon[i.level]}</span><div><b>${esc(i.message)}</b>${i.fix ? `<br><small>${esc(i.fix)}</small>` : ''}${i.objectId || i.nodeId ? '<br><small class="link">Click to jump there</small>' : ''}</div></li>`
        )
        .join('')}</ul>
      <button class="btn small" id="recheck">Re-check</button>`
    $('#recheck').onclick = () => runCheck(20000)
    el.querySelectorAll('.issue').forEach((li) => {
      const i = r.issues[+li.dataset.n]
      li.onclick = () => {
        if (i.objectId) {
          setTab('room')
          view.select([i.objectId])
        } else if (i.nodeId) {
          setTab('logic')
          logic.highlight(i.nodeId)
        }
      }
    })
  }
  model.on('change', () => {
    clearTimeout(checkTimer)
    checkTimer = setTimeout(() => runCheck(3000), 900)
  })

  buildProps()
  paintHistory()
  runCheck(3000)

  return {
    destroy() {
      clearTimeout(saveTimer)
      clearTimeout(checkTimer)
      logic?.destroy()
      saveNow()
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('keyup', onKeyUp)
      view.destroy()
    }
  }
}
