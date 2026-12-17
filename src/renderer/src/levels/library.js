import { themes, door } from './themes.js'

const say = (text) => ({ type: 'say', text })
const lockedDoor = {
  on: { type: 'click', target: 'door' },
  do: [say('Locked. Drag an item from your inventory onto it.')]
}

export default [
  {
    id: 'reading',
    ...themes.library, scene: 'reading',
    title: 'Reading Room',
    time: 300,
    items: { key: { name: 'Brass Key', icon: '🗝️' } },
    objects: [
      { id: 'globe', art: 'globe', name: 'Globe', x: 80, y: 250, w: 100, h: 120, color: '#2a9d8f', icon: '🌍' },
      { id: 'shelf', art: 'bookshelf', name: 'Bookshelf', x: 220, y: 90, w: 200, h: 300, color: '#6b4a2f', icon: '📚' },
      { id: 'lamp', art: 'lamp', name: 'Lamp', x: 470, y: 150, w: 60, h: 100, color: '#e9c46a', icon: '💡' },
      { id: 'chest', art: 'chest', name: 'Chest', x: 520, y: 300, w: 160, h: 110, color: '#8a5a3b', icon: '🧰' },
      door
    ],
    rules: [
      {
        on: { type: 'click', target: 'shelf' },
        if: [{ notFlag: 'shelfDone' }],
        do: [{ type: 'puzzle', kind: 'sliding', id: 'shelfSlide', title: 'Loose book panel' }]
      },
      { on: { type: 'click', target: 'shelf' }, do: [say('Dusty books. The panel is open now.')] },
      {
        on: { type: 'solved', target: 'shelfSlide' },
        do: [
          { type: 'setFlag', flag: 'shelfDone' },
          { type: 'clue', text: 'Behind the shelf: 7 3 9' },
          say("The panel slides into place. Scratched inside: '7 3 9'.")
        ]
      },
      { on: { type: 'click', target: 'globe' }, do: [say('It spins freely. Nothing else.')] },
      { on: { type: 'click', target: 'lamp' }, do: [say('A brass reading lamp.')] },
      { on: { type: 'click', target: 'chest' }, if: [{ flag: 'chestOpen' }], do: [say('The chest is empty.')] },
      {
        on: { type: 'click', target: 'chest' },
        do: [{ type: 'puzzle', kind: 'keypad', id: 'chestLock', code: '739', title: 'Chest lock' }]
      },
      {
        on: { type: 'solved', target: 'chestLock' },
        do: [{ type: 'setFlag', flag: 'chestOpen' }, { type: 'giveItem', item: 'key' }, say('Inside the chest: a key!')]
      },
      { on: { type: 'useItem', target: 'door', item: 'key' }, do: [say('Click!'), { type: 'win' }] },
      lockedDoor
    ],
    hints: [
      'The bookshelf is hiding something.',
      'Solve the sliding panel to learn a code.',
      'Code 739 opens the chest. Use the key on the door.'
    ],
    solution: [{ click: 'shelf' }, { solve: 'shelfSlide' }, { click: 'chest' }, { solve: 'chestLock' }, { use: ['key', 'door'] }]
  },
  {
    id: 'archive',
    ...themes.library, scene: 'archive',
    title: 'The Archive',
    time: 300,
    items: {
      pageA: { name: 'Torn page (left)', icon: '📄' },
      pageB: { name: 'Torn page (right)', icon: '📃' },
      map: { name: 'Map', icon: '🗺️' },
      key: { name: 'Brass Key', icon: '🗝️' }
    },
    objects: [
      { id: 'rug', art: 'rug', name: 'Rug', x: 100, y: 330, w: 200, h: 70, color: '#8d3b3b', icon: '🟫' },
      { id: 'bin', art: 'bin', name: 'Wastebin', x: 330, y: 300, w: 90, h: 100, color: '#555', icon: '🗑️' },
      { id: 'globe', art: 'globe', name: 'Globe', x: 450, y: 190, w: 110, h: 130, color: '#2a9d8f', icon: '🌍' },
      { id: 'safe', art: 'safe', name: 'Hidden Safe', x: 580, y: 300, w: 120, h: 110, color: '#444', icon: '🔒', hidden: true },
      door
    ],
    rules: [
      {
        on: { type: 'click', target: 'rug' },
        if: [{ notFlag: 'gotA' }],
        do: [{ type: 'setFlag', flag: 'gotA' }, { type: 'giveItem', item: 'pageA' }, say('Under the rug: half a torn map.')]
      },
      { on: { type: 'click', target: 'rug' }, do: [say('Just a rug.')] },
      {
        on: { type: 'click', target: 'bin' },
        if: [{ notFlag: 'gotB' }],
        do: [{ type: 'setFlag', flag: 'gotB' }, { type: 'giveItem', item: 'pageB' }, say('In the bin: the other half!')]
      },
      { on: { type: 'click', target: 'bin' }, do: [say('Empty now.')] },
      {
        on: { type: 'combine', item: 'pageA', target: 'pageB' },
        do: [
          { type: 'takeItem', item: 'pageA' },
          { type: 'takeItem', item: 'pageB' },
          { type: 'giveItem', item: 'map' },
          { type: 'clue', text: 'Map note: the safe opens with what libraries are full of (4 letters).' },
          say('The halves join into a map showing a hidden safe by the globe.')
        ]
      },
      {
        on: { type: 'useItem', target: 'globe', item: 'map' },
        do: [{ type: 'show', object: 'safe' }, say('You find a hidden safe!')]
      },
      { on: { type: 'click', target: 'globe' }, do: [say('A globe. Perhaps a map would help here.')] },
      {
        on: { type: 'click', target: 'safe' },
        if: [{ notFlag: 'gotKey' }],
        do: [{ type: 'puzzle', kind: 'cipher', id: 'safeCipher', word: 'BOOK', title: 'Safe dial' }]
      },
      { on: { type: 'click', target: 'safe' }, do: [say('Empty.')] },
      {
        on: { type: 'solved', target: 'safeCipher' },
        do: [{ type: 'setFlag', flag: 'gotKey' }, { type: 'giveItem', item: 'key' }, say('The safe opens: a key!')]
      },
      { on: { type: 'useItem', target: 'door', item: 'key' }, do: [say('Click!'), { type: 'win' }] },
      lockedDoor
    ],
    hints: [
      'Two things in this room are half of something.',
      'Combine the two pages: drag one onto the other.',
      'Use the map on the globe; the safe word is BOOK.'
    ],
    solution: [
      { click: 'rug' },
      { click: 'bin' },
      { combine: ['pageA', 'pageB'] },
      { use: ['map', 'globe'] },
      { click: 'safe' },
      { solve: 'safeCipher' },
      { use: ['key', 'door'] }
    ]
  },
  {
    id: 'grandlib',
    ...themes.library, scene: 'grandlib',
    title: 'Grand Library',
    time: 360,
    items: { key: { name: 'Iron Key', icon: '🗝️' } },
    objects: [
      { id: 'candle', art: 'candelabra', name: 'Candelabra', x: 80, y: 130, w: 80, h: 100, color: '#e9c46a', icon: '🕯️' },
      { id: 'organ', art: 'organ', name: 'Organ', x: 240, y: 200, w: 220, h: 210, color: '#5a3e2b', icon: '🎹' },
      { id: 'painting', art: 'portrait', name: 'Portrait', x: 500, y: 110, w: 140, h: 120, color: '#2a9d8f', icon: '🖼️' },
      { id: 'hatch', art: 'hatch', name: 'Floor Hatch', x: 520, y: 340, w: 150, h: 70, color: '#333', icon: '🕳️', hidden: true },
      door
    ],
    rules: [
      {
        on: { type: 'click', target: 'candle' },
        if: [{ notFlag: 'seqDone' }],
        do: [{ type: 'puzzle', kind: 'memory', id: 'candleSeq', length: 4, title: 'Repeat the candle flames' }]
      },
      { on: { type: 'click', target: 'candle' }, do: [say('The flames flicker calmly.')] },
      {
        on: { type: 'solved', target: 'candleSeq' },
        do: [{ type: 'setFlag', flag: 'seqDone' }, { type: 'show', object: 'hatch' }, say('A hatch opens in the floor.')]
      },
      {
        on: { type: 'click', target: 'hatch' },
        if: [{ notFlag: 'hatchDone' }],
        do: [{ type: 'puzzle', kind: 'wire', id: 'hatchWires', title: 'Reconnect the mechanism' }]
      },
      { on: { type: 'click', target: 'hatch' }, do: [say('The hatch is empty.')] },
      {
        on: { type: 'solved', target: 'hatchWires' },
        do: [{ type: 'setFlag', flag: 'hatchDone' }, { type: 'giveItem', item: 'key' }, say('The mechanism clicks. A key!')]
      },
      { on: { type: 'click', target: 'organ' }, do: [say('Silent for centuries.')] },
      { on: { type: 'click', target: 'painting' }, do: [say('The eyes seem to follow you.')] },
      { on: { type: 'useItem', target: 'door', item: 'key' }, do: [say('Click!'), { type: 'win' }] },
      lockedDoor
    ],
    hints: [
      'The candles are trying to tell you something.',
      'Watch the flames carefully, then repeat them.',
      'Match the wire colours, then use the key on the door.'
    ],
    solution: [{ click: 'candle' }, { solve: 'candleSeq' }, { click: 'hatch' }, { solve: 'hatchWires' }, { use: ['key', 'door'] }]
  }
]
