// Level 1 (Tutorial): The Study. Level files are pure data.
import { themes } from './themes.js'

export default {
  ...themes.library,
  id: 'tutorial',
  scene: 'study',
  intro: 'Goal: escape through the door. Click things to examine them (hover shows names). Clues unlock items; drag an item from the Inventory bar onto an object to use it. Start with the painting!',
  title: 'The Study',
  time: 300,
  items: {
    key: { name: 'Brass Key', icon: '🗝️' }
  },
  objects: [
    { id: 'shelf', art: 'bookshelf', name: 'Bookshelf', x: 60, y: 90, w: 190, h: 300, color: '#6b4a2f', icon: '📚' },
    { id: 'painting', art: 'painting', name: 'Painting', x: 330, y: 110, w: 150, h: 110, color: '#2a9d8f', icon: '🖼️' },
    { id: 'clock', art: 'clock', name: 'Clock', x: 540, y: 90, w: 70, h: 70, color: '#e9c46a', icon: '🕰️' },
    { id: 'desk', art: 'desk', name: 'Desk', x: 300, y: 300, w: 240, h: 110, color: '#8a5a3b', icon: '🗄️' },
    { id: 'door', art: 'door', name: 'Exit Door', x: 700, y: 70, w: 190, h: 340, color: '#5a3e2b', icon: '🚪' }
  ],
  rules: [
    {
      on: { type: 'click', target: 'painting' },
      if: [{ notFlag: 'noteFound' }],
      do: [
        { type: 'say', text: "You lift the painting. A note is taped behind it: '4 2 7 1'." },
        { type: 'clue', text: 'Note behind the painting: 4 2 7 1' },
        { type: 'setFlag', flag: 'noteFound' }
      ]
    },
    { on: { type: 'click', target: 'painting' }, do: [{ type: 'say', text: "The note behind it still reads: '4 2 7 1'." }] },
    {
      on: { type: 'click', target: 'shelf' },
      do: [{ type: 'say', text: 'Dusty books. None of them look useful.' }]
    },
    {
      on: { type: 'click', target: 'clock' },
      do: [{ type: 'say', text: 'The clock is stopped. Time is running out for you, though!' }]
    },
    {
      on: { type: 'click', target: 'desk' },
      if: [{ flag: 'drawerOpen' }],
      do: [{ type: 'say', text: 'The drawer is empty now.' }]
    },
    {
      on: { type: 'click', target: 'desk' },
      do: [{ type: 'puzzle', kind: 'keypad', id: 'drawerLock', code: '4271', title: 'Locked drawer' }]
    },
    {
      on: { type: 'solved', target: 'drawerLock' },
      do: [
        { type: 'setFlag', flag: 'drawerOpen' },
        { type: 'giveItem', item: 'key' },
        { type: 'say', text: 'The drawer slides open. Inside: a brass key!' }
      ]
    },
    {
      on: { type: 'useItem', target: 'door', item: 'key' },
      do: [{ type: 'say', text: 'The key turns. Click!' }, { type: 'win' }]
    },
    {
      on: { type: 'click', target: 'door' },
      do: [{ type: 'say', text: 'Locked. Drag an item from your inventory onto it.' }]
    }
  ],
  solution: [{ click: 'painting' }, { click: 'desk' }, { solve: 'drawerLock' }, { use: ['key', 'door'] }],
  hints: [
    'Not everything on the wall is just decoration.',
    'Look behind the painting for a number, then try the desk.',
    'Code 4271 opens the desk. Drag the key onto the door.'
  ]
}
