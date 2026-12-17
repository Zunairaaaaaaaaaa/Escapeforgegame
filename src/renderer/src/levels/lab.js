import { themes, door } from './themes.js'

const say = (text) => ({ type: 'say', text })
const lockedDoor = { on: { type: 'click', target: 'door' }, do: [say('Sealed. Drag the right item onto it.')] }

export default [
  {
    id: 'chem',
    ...themes.lab, scene: 'chem',
    title: 'Chemistry Lab',
    time: 360,
    items: {
      vial: { name: 'Vial', icon: '🧪' },
      flask: { name: 'Flask', icon: '⚗️' },
      serum: { name: 'Serum', icon: '💉' }
    },
    objects: [
      { id: 'panel', art: 'panel', name: 'Power Panel', x: 70, y: 110, w: 130, h: 110, color: '#444', icon: '🔌' },
      { id: 'fridge', art: 'fridge', name: 'Fridge', x: 250, y: 150, w: 150, h: 260, color: '#6fa8b5', icon: '🧊' },
      { id: 'flask', art: 'flaskrack', name: 'Flask Rack', x: 450, y: 290, w: 100, h: 110, color: '#7a8f9a', icon: '⚗️' },
      door
    ],
    rules: [
      {
        on: { type: 'click', target: 'panel' },
        if: [{ notFlag: 'power' }],
        do: [{ type: 'puzzle', kind: 'lights', id: 'powerGrid', size: 3, title: 'Switch every light off' }]
      },
      { on: { type: 'click', target: 'panel' }, do: [say('Power is on.')] },
      { on: { type: 'solved', target: 'powerGrid' }, do: [{ type: 'setFlag', flag: 'power' }, say('The lab hums back to life.')] },
      { on: { type: 'click', target: 'fridge' }, if: [{ notFlag: 'power' }], do: [say('Dead. It needs power.')] },
      {
        on: { type: 'click', target: 'fridge' },
        if: [{ notFlag: 'gotVial' }],
        do: [{ type: 'setFlag', flag: 'gotVial' }, { type: 'giveItem', item: 'vial' }, say('Inside: a glowing vial.')]
      },
      { on: { type: 'click', target: 'fridge' }, do: [say('Nothing else inside.')] },
      {
        on: { type: 'click', target: 'flask' },
        if: [{ notFlag: 'gotFlask' }],
        do: [{ type: 'setFlag', flag: 'gotFlask' }, { type: 'giveItem', item: 'flask' }, say('You take an empty flask.')]
      },
      { on: { type: 'click', target: 'flask' }, do: [say('No more flasks.')] },
      {
        on: { type: 'combine', item: 'vial', target: 'flask' },
        do: [
          { type: 'takeItem', item: 'vial' },
          { type: 'takeItem', item: 'flask' },
          { type: 'giveItem', item: 'serum' },
          say('You mix a serum.')
        ]
      },
      { on: { type: 'useItem', target: 'door', item: 'serum' }, do: [say('The sensor accepts the serum. The door opens!'), { type: 'win' }] },
      lockedDoor
    ],
    hints: ['The fridge needs electricity.', 'Turn all the lights off on the panel.', 'Combine the vial and the flask, then use it on the door.'],
    solution: [
      { click: 'panel' },
      { solve: 'powerGrid' },
      { click: 'fridge' },
      { click: 'flask' },
      { combine: ['vial', 'flask'] },
      { use: ['serum', 'door'] }
    ]
  },
  {
    id: 'server',
    ...themes.lab, scene: 'server',
    title: 'Server Room',
    time: 360,
    items: { badge: { name: 'Access Badge', icon: '🪪' } },
    objects: [
      { id: 'fusebox', art: 'fusebox', name: 'Fuse Box', x: 70, y: 120, w: 110, h: 140, color: '#555', icon: '⚡' },
      { id: 'monitor', art: 'monitor', name: 'Monitor', x: 250, y: 130, w: 150, h: 110, color: '#222', icon: '🖥️' },
      { id: 'terminal', art: 'terminal', name: 'Terminal', x: 260, y: 290, w: 170, h: 110, color: '#3d5a6c', icon: '⌨️' },
      { id: 'rack', art: 'serverrack', name: 'Server Rack', x: 480, y: 100, w: 150, h: 310, color: '#2f3b45', icon: '🗄️' },
      door
    ],
    rules: [
      {
        on: { type: 'click', target: 'fusebox' },
        if: [{ notFlag: 'power' }],
        do: [{ type: 'puzzle', kind: 'wire', id: 'fuses', title: 'Rewire the fuse box' }]
      },
      { on: { type: 'click', target: 'fusebox' }, do: [say('Power is flowing.')] },
      { on: { type: 'solved', target: 'fuses' }, do: [{ type: 'setFlag', flag: 'power' }, say('Power restored!')] },
      { on: { type: 'click', target: 'monitor' }, if: [{ notFlag: 'power' }], do: [say('The screen is dark.')] },
      {
        on: { type: 'click', target: 'monitor' },
        once: true,
        do: [{ type: 'clue', text: 'Monitor: the year is 1984' }, say("The screen shows: 'YEAR: 1984'.")]
      },
      { on: { type: 'click', target: 'monitor' }, do: [say("The screen still reads 'YEAR: 1984'.")] },
      { on: { type: 'click', target: 'terminal' }, if: [{ notFlag: 'power' }], do: [say('No power.')] },
      { on: { type: 'click', target: 'terminal' }, if: [{ flag: 'gotBadge' }], do: [say('Terminal idle.')] },
      {
        on: { type: 'click', target: 'terminal' },
        do: [{ type: 'puzzle', kind: 'keypad', id: 'termCode', code: '1984', title: 'Terminal password' }]
      },
      {
        on: { type: 'solved', target: 'termCode' },
        do: [{ type: 'setFlag', flag: 'gotBadge' }, { type: 'giveItem', item: 'badge' }, say('The terminal prints an access badge.')]
      },
      { on: { type: 'click', target: 'rack' }, do: [say('Rows of blinking lights.')] },
      { on: { type: 'useItem', target: 'door', item: 'badge' }, do: [say('Access granted.'), { type: 'win' }] },
      lockedDoor
    ],
    hints: ['Nothing works without power.', 'The monitor shows a number once it is on.', 'Enter 1984 on the terminal and use the badge on the door.'],
    solution: [
      { click: 'fusebox' },
      { solve: 'fuses' },
      { click: 'monitor' },
      { click: 'terminal' },
      { solve: 'termCode' },
      { use: ['badge', 'door'] }
    ]
  },
  {
    id: 'reactor',
    ...themes.lab, scene: 'reactor',
    title: 'Reactor Core',
    time: 420,
    items: {
      core: { name: 'Core', icon: '⚛️' },
      rod: { name: 'Rod', icon: '🔩' },
      fuse: { name: 'Fuel Cell', icon: '🔋' }
    },
    objects: [
      { id: 'poster', art: 'poster', name: 'Poster', x: 70, y: 100, w: 130, h: 170, color: '#b8a15a', icon: '📜' },
      { id: 'locker', art: 'locker', name: 'Locker', x: 250, y: 150, w: 130, h: 260, color: '#4a5a66', icon: '🔐' },
      { id: 'console', art: 'console', name: 'Console', x: 430, y: 280, w: 200, h: 130, color: '#3d5a6c', icon: '🎛️' },
      door
    ],
    rules: [
      {
        on: { type: 'click', target: 'poster' },
        once: true,
        do: [{ type: 'clue', text: 'Poster: ATOM' }, say("The poster reads: 'ATOM'.")]
      },
      { on: { type: 'click', target: 'poster' }, do: [say("'ATOM'. Hmm.")] },
      {
        on: { type: 'click', target: 'locker' },
        if: [{ notFlag: 'gotCore' }],
        do: [{ type: 'puzzle', kind: 'cipher', id: 'lockerCipher', word: 'ATOM', title: 'Locker dial' }]
      },
      { on: { type: 'click', target: 'locker' }, do: [say('The locker is empty.')] },
      {
        on: { type: 'solved', target: 'lockerCipher' },
        do: [{ type: 'setFlag', flag: 'gotCore' }, { type: 'giveItem', item: 'core' }, say('Inside the locker: a reactor core!')]
      },
      {
        on: { type: 'click', target: 'console' },
        if: [{ notFlag: 'gotRod' }],
        do: [{ type: 'puzzle', kind: 'sliding', id: 'consoleSlide', title: 'Console panel' }]
      },
      { on: { type: 'click', target: 'console' }, do: [say('Console idle.')] },
      {
        on: { type: 'solved', target: 'consoleSlide' },
        do: [{ type: 'setFlag', flag: 'gotRod' }, { type: 'giveItem', item: 'rod' }, say('A control rod pops out.')]
      },
      {
        on: { type: 'combine', item: 'core', target: 'rod' },
        do: [
          { type: 'takeItem', item: 'core' },
          { type: 'takeItem', item: 'rod' },
          { type: 'giveItem', item: 'fuse' },
          say('You assemble a fuel cell.')
        ]
      },
      { on: { type: 'useItem', target: 'door', item: 'fuse' }, do: [say('The door powers up and opens!'), { type: 'win' }] },
      lockedDoor
    ],
    hints: ['The poster is more than decoration.', 'Two parts are needed: one from the locker, one from the console.', 'Combine the core and rod, then use it on the door.'],
    solution: [
      { click: 'poster' },
      { click: 'locker' },
      { solve: 'lockerCipher' },
      { click: 'console' },
      { solve: 'consoleSlide' },
      { combine: ['core', 'rod'] },
      { use: ['fuse', 'door'] }
    ]
  }
]
