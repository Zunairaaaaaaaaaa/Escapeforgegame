// Turns an editor room into a playable level (same shape as the built-in levels).
import { themes } from '../levels/themes.js'
import { compileGraph, emptyGraph } from './logic.js'

export function toLevel(room) {
  const { rules, items, issues } = compileGraph(room.graph ?? emptyGraph(), room.objects)
  // Logic-builder rules come first (the engine uses the first matching rule);
  // the simple per-object message / exit settings are the fallbacks.
  for (const o of room.objects) {
    if (o.exit) {
      rules.push({
        on: { type: 'click', target: o.id },
        do: [{ type: 'say', text: o.message || 'You escaped!' }, { type: 'win' }]
      })
    } else if (o.message) {
      rules.push({ on: { type: 'click', target: o.id }, do: [{ type: 'say', text: o.message }] })
    }
  }
  rules.push(...(room.rules ?? []))
  return {
    id: 'custom:' + room.id,
    ...themes[room.theme],
    title: room.title,
    time: room.time,
    items,
    objects: room.objects.map((o) => ({ ...o })),
    rules,
    hints: room.hints ?? [],
    custom: true,
    compileIssues: issues
  }
}
