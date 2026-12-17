// Logic graph: node definitions, sanitising, and compiling a graph into engine rules.
// A graph is { nodes: [{ id, type, x, y, data }], edges: [{ from, to }] } (ids are 1..n).
//
// Reading a graph: a trigger starts a chain; conditions along the chain must all be true;
// actions run in order. "Open puzzle" ends the chain that opened it, and whatever is connected
// after it runs when the puzzle is solved. One node can feed several branches.

export const PUZZLE_KINDS = ['keypad', 'sliding', 'wire', 'lights', 'cipher', 'memory']

export const slug = (s) =>
  String(s ?? '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 30)

const ONCE = {
  key: 'once',
  label: 'Repeat',
  type: 'select',
  options: [['no', 'Every time'], ['yes', 'Only once']],
  default: 'no'
}
const OBJECT = { key: 'object', label: 'Object', type: 'object' }

export const NODE_TYPES = {
  t_click: { kind: 'trigger', title: 'When object is clicked', fields: [OBJECT, ONCE] },
  t_use: {
    kind: 'trigger',
    title: 'When item is used on object',
    fields: [{ key: 'item', label: 'Item name', type: 'text', max: 30 }, OBJECT, ONCE]
  },
  t_combine: {
    kind: 'trigger',
    title: 'When two items are combined',
    fields: [
      { key: 'item', label: 'Item A', type: 'text', max: 30 },
      { key: 'item2', label: 'Item B', type: 'text', max: 30 },
      ONCE
    ]
  },
  c_flag: { kind: 'condition', title: 'If flag is set', fields: [{ key: 'flag', label: 'Flag', type: 'text', max: 30 }] },
  c_notflag: { kind: 'condition', title: 'If flag is NOT set', fields: [{ key: 'flag', label: 'Flag', type: 'text', max: 30 }] },
  c_has: { kind: 'condition', title: 'If player has item', fields: [{ key: 'item', label: 'Item name', type: 'text', max: 30 }] },
  a_say: { kind: 'action', title: 'Show message', fields: [{ key: 'text', label: 'Message', type: 'text', max: 300 }] },
  a_give: {
    kind: 'action',
    title: 'Give item',
    fields: [{ key: 'name', label: 'Item name', type: 'text', max: 30 }, { key: 'icon', label: 'Icon (emoji)', type: 'text', max: 8 }]
  },
  a_take: { kind: 'action', title: 'Take item away', fields: [{ key: 'item', label: 'Item name', type: 'text', max: 30 }] },
  a_flag: { kind: 'action', title: 'Set flag', fields: [{ key: 'flag', label: 'Flag', type: 'text', max: 30 }] },
  a_show: { kind: 'action', title: 'Show object', fields: [OBJECT] },
  a_hide: { kind: 'action', title: 'Hide object', fields: [OBJECT] },
  a_clue: { kind: 'action', title: 'Add clue to notebook', fields: [{ key: 'text', label: 'Clue', type: 'text', max: 300 }] },
  a_puzzle: {
    kind: 'action',
    title: 'Open puzzle',
    note: 'Connect what happens when it is solved ↓',
    fields: [
      { key: 'kind', label: 'Puzzle', type: 'select', options: PUZZLE_KINDS.map((k) => [k, k]), default: 'keypad' },
      { key: 'title', label: 'Title', type: 'text', max: 40 },
      { key: 'param', label: 'Code / word / length / size', type: 'text', max: 12 }
    ]
  },
  a_win: { kind: 'action', title: 'Escape! (win)', fields: [], noOutput: true }
}

export const specInputs = (t) => (NODE_TYPES[t].kind === 'trigger' ? 0 : 1)
export const specOutputs = (t) => (NODE_TYPES[t].kind === 'trigger' || !NODE_TYPES[t].noOutput ? 1 : 0)
export const defaultData = (t) =>
  Object.fromEntries(NODE_TYPES[t].fields.map((f) => [f.key, f.default ?? '']))

export const emptyGraph = () => ({ nodes: [], edges: [] })

// ---- sanitising (graphs arrive inside untrusted room packs) -------------------
export function sanitizeGraph(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.nodes)) return emptyGraph()
  const nodes = []
  const ids = new Set()
  for (const n of raw.nodes.slice(0, 200)) {
    if (!n || !Object.hasOwn(NODE_TYPES, n.type) || !Number.isInteger(n.id) || ids.has(n.id)) continue
    ids.add(n.id)
    const data = {}
    for (const f of NODE_TYPES[n.type].fields) {
      const v = n.data?.[f.key]
      data[f.key] = typeof v === 'string' ? v.slice(0, f.max ?? 100) : (f.default ?? '')
      if (f.type === 'select' && !f.options.some(([o]) => o === data[f.key])) data[f.key] = f.default
    }
    nodes.push({
      id: n.id,
      type: n.type,
      x: Math.min(5000, Math.max(-5000, Math.round(+n.x) || 0)),
      y: Math.min(5000, Math.max(-5000, Math.round(+n.y) || 0)),
      data
    })
  }
  const edges = []
  for (const e of Array.isArray(raw.edges) ? raw.edges.slice(0, 500) : []) {
    if (ids.has(e?.from) && ids.has(e?.to) && e.from !== e.to) edges.push({ from: e.from, to: e.to })
  }
  return { nodes, edges }
}

// ---- compile --------------------------------------------------------------------
// Returns { rules, items, issues } where rules use the engine's rule format.
export function compileGraph(graph, objects) {
  const issues = []
  const rules = []
  const items = {}
  const byId = new Map(graph.nodes.map((n) => [n.id, n]))
  const kids = new Map()
  for (const e of [...graph.edges].sort((a, b) => a.from - b.from || a.to - b.to)) {
    if (!kids.has(e.from)) kids.set(e.from, [])
    kids.get(e.from).push(e.to)
  }
  const objName = new Map(objects.map((o) => [o.id, o.name]))
  const label = (n) => `"${NODE_TYPES[n.type].title}"`
  const need = (n, key, what) => {
    const v = (n.data[key] ?? '').trim()
    if (!v) issues.push({ level: 'error', nodeId: n.id, message: `${label(n)} has no ${what}.`, fix: `Fill in the ${what}.` })
    return v
  }
  const object = (n) => {
    const id = n.data.object
    if (!id) need(n, 'object', 'object')
    else if (!objName.has(id)) {
      issues.push({ level: 'error', nodeId: n.id, message: `${label(n)} points at an object that no longer exists.`, fix: 'Pick an object again.' })
      return ''
    }
    return id
  }
  const item = (n, key) => slug(need(n, key, 'item name'))

  function triggerOf(n) {
    const once = n.data.once === 'yes'
    if (n.type === 't_click') return { on: { type: 'click', target: object(n) }, once }
    if (n.type === 't_use') return { on: { type: 'useItem', item: item(n, 'item'), target: object(n) }, once }
    return { on: { type: 'combine', item: item(n, 'item'), target: item(n, 'item2') }, once }
  }

  function condOf(n) {
    if (n.type === 'c_flag') return { flag: slug(need(n, 'flag', 'flag name')) }
    if (n.type === 'c_notflag') return { notFlag: slug(need(n, 'flag', 'flag name')) }
    return { hasItem: item(n, 'item') }
  }

  function actionOf(n) {
    const d = n.data
    switch (n.type) {
      case 'a_say':
        return { type: 'say', text: need(n, 'text', 'message') }
      case 'a_give': {
        const name = need(n, 'name', 'item name')
        const id = slug(name)
        if (id) items[id] = { name, icon: d.icon || '📦' }
        return { type: 'giveItem', item: id }
      }
      case 'a_take':
        return { type: 'takeItem', item: item(n, 'item') }
      case 'a_flag':
        return { type: 'setFlag', flag: slug(need(n, 'flag', 'flag name')) }
      case 'a_show':
        return { type: 'show', object: object(n) }
      case 'a_hide':
        return { type: 'hide', object: object(n) }
      case 'a_clue':
        return { type: 'clue', text: need(n, 'text', 'clue text') }
      case 'a_win':
        return { type: 'win' }
      case 'a_puzzle': {
        const p = { type: 'puzzle', kind: d.kind, id: 'p' + n.id, title: d.title || 'Puzzle' }
        const param = (d.param ?? '').trim()
        if (d.kind === 'keypad') {
          p.code = /^\d{1,8}$/.test(param) ? param : '1234'
          if (!/^\d{1,8}$/.test(param)) issues.push({ level: 'warn', nodeId: n.id, message: 'Keypad needs a numeric code (up to 8 digits). Using 1234.', fix: 'Type the code in the puzzle node.' })
        } else if (d.kind === 'cipher') {
          p.word = /^[a-zA-Z]{2,8}$/.test(param) ? param.toUpperCase() : 'OPEN'
          if (!/^[a-zA-Z]{2,8}$/.test(param)) issues.push({ level: 'warn', nodeId: n.id, message: 'Cipher needs a word of 2–8 letters. Using OPEN.', fix: 'Type the word in the puzzle node.' })
        } else if (d.kind === 'memory') p.length = Math.min(8, Math.max(2, parseInt(param) || 4))
        else if (d.kind === 'lights') p.size = Math.min(5, Math.max(3, parseInt(param) || 3))
        return p
      }
    }
  }

  // Depth-first walk; `on`/`conds`/`acts` describe the rule being built along this path.
  function walk(id, on, once, conds, acts, path) {
    const n = byId.get(id)
    if (!n) return
    if (path.has(id)) {
      issues.push({ level: 'error', nodeId: id, message: 'The logic loops back on itself.', fix: 'Remove the connection that goes back.' })
      return
    }
    path = new Set(path).add(id)
    const kind = NODE_TYPES[n.type].kind
    if (kind === 'condition') conds = [...conds, condOf(n)]
    if (kind === 'action') {
      const a = actionOf(n)
      acts = [...acts, a]
      if (a.type === 'puzzle') {
        rules.push({ on, if: conds, do: acts, once })
        if (!(kids.get(id) ?? []).length) {
          issues.push({ level: 'warn', nodeId: id, message: `Puzzle "${a.title}" does nothing when solved.`, fix: 'Connect actions (give an item, show an object…) after the puzzle node.' })
        }
        on = { type: 'solved', target: a.id }
        conds = []
        acts = []
        once = false
      }
    }
    const next = kids.get(id) ?? []
    if (!next.length) {
      if (acts.length) rules.push({ on, if: conds, do: acts, once })
      return
    }
    for (const k of next) walk(k, on, once, conds, acts, path)
  }

  for (const n of graph.nodes) {
    if (NODE_TYPES[n.type].kind !== 'trigger') continue
    const t = triggerOf(n)
    if (!(kids.get(n.id) ?? []).length) {
      issues.push({ level: 'info', nodeId: n.id, message: `${label(n)} is not connected to anything.`, fix: 'Drag from its output dot to an action.' })
      continue
    }
    for (const k of kids.get(n.id)) walk(k, t.on, t.once, [], [], new Set([n.id]))
  }

  // nodes nothing leads to (and that are not triggers) never run
  const reached = new Set()
  const mark = (id) => {
    if (reached.has(id)) return
    reached.add(id)
    ;(kids.get(id) ?? []).forEach(mark)
  }
  graph.nodes.filter((n) => NODE_TYPES[n.type].kind === 'trigger').forEach((n) => mark(n.id))
  for (const n of graph.nodes) {
    if (!reached.has(n.id)) {
      issues.push({ level: 'warn', nodeId: n.id, message: `${label(n)} is not connected to a trigger, so it never runs.`, fix: 'Connect it to a trigger, or delete it.' })
    }
  }

  // more specific rules (more conditions) must be tried first: the engine uses the first match
  rules.sort((a, b) => b.if.length - a.if.length)
  return { rules, items, issues }
}
