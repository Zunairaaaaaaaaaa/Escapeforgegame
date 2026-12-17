import { themes, door } from './themes.js'

const say = (text) => ({ type: 'say', text })
const lockedDoor = { on: { type: 'click', target: 'door' }, do: [say('The door will not budge.')] }

export default [
  {
    id: 'foyer',
    ...themes.mansion, scene: 'foyer',
    title: 'The Foyer',
    time: 420,
    items: {
      blade: { name: 'Key Blade', icon: '🗡️' },
      handle: { name: 'Key Handle', icon: '🪵' },
      key: { name: 'Skeleton Key', icon: '🗝️' }
    },
    objects: [
      { id: 'piano', art: 'piano', name: 'Piano', x: 80, y: 260, w: 230, h: 150, color: '#2b2b2b', icon: '🎹' },
      { id: 'statue', art: 'statue', name: 'Statue', x: 360, y: 120, w: 100, h: 290, color: '#6d6d7a', icon: '🗿' },
      { id: 'portrait', art: 'portrait', name: 'Portrait', x: 500, y: 110, w: 140, h: 120, color: '#4a3b5c', icon: '🖼️' },
      door
    ],
    rules: [
      {
        on: { type: 'click', target: 'piano' },
        if: [{ notFlag: 'gotBlade' }],
        do: [{ type: 'puzzle', kind: 'memory', id: 'pianoSeq', length: 4, title: 'The piano plays itself...' }]
      },
      { on: { type: 'click', target: 'piano' }, do: [say('The keys are silent.')] },
      {
        on: { type: 'solved', target: 'pianoSeq' },
        do: [{ type: 'setFlag', flag: 'gotBlade' }, { type: 'giveItem', item: 'blade' }, say('A panel opens: a key blade!')]
      },
      {
        on: { type: 'click', target: 'statue' },
        if: [{ notFlag: 'gotHandle' }],
        do: [{ type: 'setFlag', flag: 'gotHandle' }, { type: 'giveItem', item: 'handle' }, say('The statue holds a wooden handle.')]
      },
      { on: { type: 'click', target: 'statue' }, do: [say('Its stone eyes watch you.')] },
      { on: { type: 'click', target: 'portrait' }, do: [say('It is dark in here. Move your mouse: your flashlight follows.')] },
      {
        on: { type: 'combine', item: 'blade', target: 'handle' },
        do: [
          { type: 'takeItem', item: 'blade' },
          { type: 'takeItem', item: 'handle' },
          { type: 'giveItem', item: 'key' },
          say('Blade and handle form a key.')
        ]
      },
      { on: { type: 'useItem', target: 'door', item: 'key' }, do: [say('The lock groans open.'), { type: 'win' }] },
      lockedDoor
    ],
    hints: ['Use your flashlight (mouse) to look around.', 'The key is in two pieces.', 'Combine blade and handle, then use the key on the door.'],
    solution: [{ click: 'piano' }, { solve: 'pianoSeq' }, { click: 'statue' }, { combine: ['blade', 'handle'] }, { use: ['key', 'door'] }]
  },
  {
    id: 'cellar',
    ...themes.mansion, scene: 'cellar',
    title: 'The Cellar',
    time: 480,
    items: { amulet: { name: 'Amulet', icon: '📿' } },
    objects: [
      { id: 'gate', art: 'gate', name: 'Iron Gate', x: 70, y: 150, w: 160, h: 260, color: '#4a4a55', icon: '⛓️' },
      { id: 'coffin', art: 'coffin', name: 'Coffin', x: 290, y: 300, w: 200, h: 100, color: '#5a3e2b', icon: '⚰️', hidden: true },
      { id: 'altar', art: 'altar', name: 'Altar', x: 540, y: 260, w: 140, h: 150, color: '#7a3030', icon: '🔥' },
      door
    ],
    rules: [
      {
        on: { type: 'click', target: 'gate' },
        if: [{ notFlag: 'gateOpen' }],
        do: [{ type: 'puzzle', kind: 'lights', id: 'gateLights', size: 4, title: 'Extinguish all the lanterns' }]
      },
      { on: { type: 'click', target: 'gate' }, do: [say('The gate stands open.')] },
      {
        on: { type: 'solved', target: 'gateLights' },
        do: [
          { type: 'setFlag', flag: 'gateOpen' },
          { type: 'show', object: 'coffin' },
          { type: 'clue', text: "Scratched into the gate: 'GHOST'" },
          say("The gate swings open. Scratched on it: 'GHOST'. A coffin lies beyond.")
        ]
      },
      {
        on: { type: 'click', target: 'coffin' },
        if: [{ notFlag: 'gotAmulet' }],
        do: [{ type: 'puzzle', kind: 'cipher', id: 'coffinCipher', word: 'GHOST', title: 'Coffin seal' }]
      },
      { on: { type: 'click', target: 'coffin' }, do: [say('Empty.')] },
      {
        on: { type: 'solved', target: 'coffinCipher' },
        do: [{ type: 'setFlag', flag: 'gotAmulet' }, { type: 'giveItem', item: 'amulet' }, say('The seal breaks. An amulet!')]
      },
      {
        on: { type: 'click', target: 'altar' },
        if: [{ notFlag: 'altarOn' }],
        do: [{ type: 'puzzle', kind: 'wire', id: 'altarWires', title: 'Reconnect the ritual flames' }]
      },
      { on: { type: 'click', target: 'altar' }, do: [say('The altar burns with cold fire.')] },
      { on: { type: 'solved', target: 'altarWires' }, do: [{ type: 'setFlag', flag: 'altarOn' }, say('The altar flares to life!')] },
      {
        on: { type: 'useItem', target: 'door', item: 'amulet' },
        if: [{ flag: 'altarOn' }],
        do: [say('The door recognizes the amulet.'), { type: 'win' }]
      },
      { on: { type: 'useItem', target: 'door', item: 'amulet' }, do: [say('Nothing happens. Something else must awaken first.')] },
      lockedDoor
    ],
    hints: ['The gate lanterns must all go out.', 'The gate tells you a word for the coffin.', 'Wake the altar too, then use the amulet on the door.'],
    solution: [
      { click: 'gate' },
      { solve: 'gateLights' },
      { click: 'coffin' },
      { solve: 'coffinCipher' },
      { click: 'altar' },
      { solve: 'altarWires' },
      { use: ['amulet', 'door'] }
    ]
  },
  {
    id: 'finale',
    ...themes.mansion, scene: 'finale',
    title: 'The Last Room',
    time: 600,
    items: {
      gem: { name: 'Gem', icon: '💎' },
      gear: { name: 'Gear', icon: '⚙️' },
      crest: { name: 'Crest', icon: '🛡️' }
    },
    objects: [
      { id: 'mirror', art: 'mirror', name: 'Mirror', x: 70, y: 110, w: 130, h: 200, color: '#6d8aa0', icon: '🪞' },
      { id: 'diary', art: 'diary', name: 'Diary', x: 240, y: 310, w: 100, h: 90, color: '#7a4a3b', icon: '📖' },
      { id: 'safe', art: 'safe', name: 'Safe', x: 380, y: 280, w: 140, h: 130, color: '#444', icon: '🔒', hidden: true },
      { id: 'organ', art: 'organ', name: 'Organ', x: 560, y: 290, w: 150, h: 120, color: '#2b2b2b', icon: '🎹' },
      { ...door, x: 750, w: 170 }
    ],
    rules: [
      {
        on: { type: 'click', target: 'diary' },
        once: true,
        do: [{ type: 'clue', text: "Diary: 'My safe code is my birthday, 1313.'" }, say("The diary reads: 'My safe code is my birthday, 1313.'")]
      },
      { on: { type: 'click', target: 'diary' }, do: [say("'1313'. You remember.")] },
      {
        on: { type: 'click', target: 'mirror' },
        if: [{ notFlag: 'mirrorDone' }],
        do: [{ type: 'puzzle', kind: 'sliding', id: 'mirrorSlide', title: 'Reassemble the mirror' }]
      },
      { on: { type: 'click', target: 'mirror' }, do: [say('Your reflection looks worried.')] },
      {
        on: { type: 'solved', target: 'mirrorSlide' },
        do: [{ type: 'setFlag', flag: 'mirrorDone' }, { type: 'show', object: 'safe' }, say('Behind the mirror: a safe!')]
      },
      {
        on: { type: 'click', target: 'safe' },
        if: [{ notFlag: 'gotGem' }],
        do: [{ type: 'puzzle', kind: 'keypad', id: 'safeCode', code: '1313', title: 'Safe code' }]
      },
      { on: { type: 'click', target: 'safe' }, do: [say('The safe is empty.')] },
      {
        on: { type: 'solved', target: 'safeCode' },
        do: [{ type: 'setFlag', flag: 'gotGem' }, { type: 'giveItem', item: 'gem' }, say('Inside: a gleaming gem.')]
      },
      {
        on: { type: 'click', target: 'organ' },
        if: [{ notFlag: 'gotGear' }],
        do: [{ type: 'puzzle', kind: 'memory', id: 'organSeq', length: 5, title: 'The organ remembers...' }]
      },
      { on: { type: 'click', target: 'organ' }, do: [say('The organ falls silent.')] },
      {
        on: { type: 'solved', target: 'organSeq' },
        do: [{ type: 'setFlag', flag: 'gotGear' }, { type: 'giveItem', item: 'gear' }, say('A gear drops from the pipes.')]
      },
      {
        on: { type: 'combine', item: 'gem', target: 'gear' },
        do: [
          { type: 'takeItem', item: 'gem' },
          { type: 'takeItem', item: 'gear' },
          { type: 'giveItem', item: 'crest' },
          say('Gem and gear form a crest.')
        ]
      },
      {
        on: { type: 'useItem', target: 'door', item: 'crest' },
        do: [{ type: 'puzzle', kind: 'wire', id: 'doorWires', title: 'Final lock' }]
      },
      { on: { type: 'solved', target: 'doorWires' }, do: [say('The final lock opens. Freedom!'), { type: 'win' }] },
      { on: { type: 'click', target: 'door' }, do: [say('It has a crest-shaped hollow.')] }
    ],
    hints: ['The diary holds a number.', 'You need a gem and a gear.', 'Combine gem and gear into a crest, then use it on the door.'],
    solution: [
      { click: 'diary' },
      { click: 'mirror' },
      { solve: 'mirrorSlide' },
      { click: 'safe' },
      { solve: 'safeCode' },
      { click: 'organ' },
      { solve: 'organSeq' },
      { combine: ['gem', 'gear'] },
      { use: ['crest', 'door'] },
      { solve: 'doorWires' }
    ]
  }
]
