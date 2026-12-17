# EscapeForge

Play the room. Build the room. Desktop escape room platform (Electron + Vite + Konva).

## Run

```
npm install
npm run dev
```

## Roadmap

1. **Foundation (done)**: screens, rules engine, Konva room, inventory drag-to-use, keypad puzzle, timer, hints, stars, tutorial level
2. **Puzzles, combining, animation, sound, 10 levels (done)**. `node scripts/verify-levels.mjs` plays every level's scripted solution through the engine
3. **Room editor, undo/redo, .efroom packs (done)**. `node scripts/verify-editor.mjs` checks the editor core headlessly
4. **Visual logic builder (Drawflow), solvability checker, creator suggestions (done)**
5. **SQLite accounts, saves, leaderboards, analytics, suggestions, settings, Urdu (done)**. `node scripts/verify-db.mjs`
6. **LAN multiplayer (done)**: lobby, race, co-op with chat. `node scripts/verify-lan.mjs`
7. Bonus extras

## Layout

- `src/main`: Electron main process
- `src/renderer/src/game`: engine (rules) and Konva room view
- `src/renderer/src/game/art`: vector illustrations: `objects-*.js` (one drawer per object, reacts to game state), `scenes.js` (a backdrop + lighting per room). Give an object `art: 'bookshelf'` and a level `scene: 'study'`
- `src/renderer/src/levels`: levels as pure data
- `src/renderer/src/puzzles`: puzzle Web Components
- `src/renderer/src/screens`: menu, levels, game, result

## Checks

```
node scripts/verify-levels.mjs   # every campaign level's scripted solution wins
node scripts/verify-editor.mjs   # editor commands, .efroom packs, logic compiler, solvability checker
node scripts/verify-db.mjs       # SQLite store, ranking, achievements, suggestions, save/resume state
```

## Multiplayer

One player chooses **Multiplayer → Host a game** and tells the other the address shown in the lobby (for example `192.168.1.20:3737`); the other chooses **Join a game** and types it. Windows may ask to allow EscapeForge through the firewall the first time: allow it on *Private networks*.

- **Race**: both play the same room with the same puzzle boards; progress bars show how far each player is; first to escape wins.
- **Co-op**: one shared room. Every action is numbered by the host and applied on both machines in the same order, so the inventory and puzzles stay in sync; either player can press buttons in an open puzzle.

Data lives in the Electron user-data folder (`escapeforge.db`). Uses Node's built-in `node:sqlite` rather than better-sqlite3 (no native build step).
