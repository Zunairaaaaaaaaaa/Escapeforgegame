# EscapeForge: Project Context for Writing the Final Report

Give this whole file to Claude together with your report pattern. It describes what was actually built, so the report matches the real project. Rules for the writer:
- Use only facts in this file. Do not invent features, numbers, survey results, or references. Where a fact is missing it is marked **[FILL IN]**.
- Section 12 lists what was NOT built or NOT tested. The report must say so honestly (put it under Scope and Limitations, Challenges, and Future Work).
- Screenshots and diagrams must be made from the running app (`npm run dev`); this file gives the content for each.

---

## 0. Title page details
- **Project title:** EscapeForge: Play the Room, Build the Room
- **Subtitle / tagline:** A desktop escape room platform with campaign levels, a visual logic builder, a room editor and LAN multiplayer
- **Team name:** CodeCanvas
- **Students:** zunaira (09-131242-095), Manahil Naeem (09-131242-43)
- **Course:** Visual Programming (proposal header says "Visual Programming · Project Proposal")
- **Supervisor / institution / submission date:** **[FILL IN]**

## 1. Abstract material
EscapeForge is a Windows desktop escape-room game and creation platform written in JavaScript with Electron. Players work through a 10-level campaign in three themed chapters (Library, Laboratory, Haunted Mansion), exploring illustrated 2D rooms, collecting and combining items, reading clues and solving six types of puzzle against a countdown timer. Beyond the game, users can design their own rooms in a drag-and-drop editor with undo/redo, define room rules with a node-graph logic builder, and verify that a room can be finished using an automatic solvability checker. Accounts, progress, leaderboards, achievements and statistics are stored in SQLite, and two players on the same network can race or cooperate through a Socket.IO lobby. The project demonstrates event-driven programming, hit-testing, custom controls, animation, data binding, graph-based logic, database connectivity, networking and data visualisation. Verification consisted of automated test scripts (all levels, editor logic, database, multiplayer server) and manual/automated runs of the real application.

## 2. Introduction material
**Problem statement.** Most student projects are management systems built from forms and tables. The team wanted an interactive, creative application that people can play, design for and share, while applying core Visual Programming concepts. Existing escape-room games are fixed content: players cannot create their own rooms, and creators of puzzle games get little help checking that a room is actually solvable.

**Objectives (all from the proposal).**
1. Build a playable campaign of themed levels with items, combining, puzzles, timer, hints, scoring, sound and animation.
2. Build a room editor and a visual logic builder so non-programmers can create rooms.
3. Verify room solvability automatically.
4. Store accounts, progress, leaderboards and statistics in a database and visualise them.
5. Support two-player LAN play (race and co-op).

**Scope.** Desktop (Windows), single computer for the game, two computers on one LAN for multiplayer, English UI with partial Urdu.
**Limitations.** See section 12 (honest list).
**Significance.** A teaching-quality demonstration of many Visual Programming topics in one coherent product, and a platform where rooms can be shared as `.efroom` files.

## 3. System analysis
### 3.1 Functional requirements (what the system does)
- FR1 Play a room: click objects, hover highlights, collect items into an inventory.
- FR2 Drag an item onto an object to use it, or onto another item to combine them.
- FR3 Solve six puzzle types: keypad, sliding tiles, wire board, Lights Out, cipher wheel, memory sequence.
- FR4 Campaign of 10 levels in 3 chapters, with locked/unlocked progression, a tutorial level and Easy/Normal/Hard modes.
- FR5 Countdown timer, three staged hints that cost time, 1-3 star score from time, hints and wrong attempts.
- FR6 Clue notebook: every clue is stored and shown in a pop-up, the 📓 button and inside puzzle windows.
- FR7 Sound effects with volume and mute; optional ambient/own-playlist music (off by default).
- FR8 Room editor: toolbox of illustrated objects, canvas, property panel, grid snapping, multi-select, copy/paste, zoom/pan, undo/redo.
- FR9 Logic builder: triggers, conditions and actions as a node graph; compiled to game rules.
- FR10 Solvability checker and creator suggestions (missing exit, unused key, unreachable object, dead end, loops).
- FR11 Test-play a room being built; export/import `.efroom` packs.
- FR12 Accounts (sign up, log in), guest mode, autosave and resume, leaderboards, achievements, statistics dashboard, player suggestions.
- FR13 Settings: language (English/Urdu), three themes, volume, default difficulty.
- FR14 LAN multiplayer: lobby, race mode with progress bars, co-op with shared inventory and synchronised puzzles, chat.

### 3.2 Non-functional requirements
- **Security:** passwords stored only as bcrypt hashes; login throttle (5 failures/min per name); the signed-in user is kept in the Electron main process so the UI cannot request another user's data; imported `.efroom` files are validated and clamped; user text is HTML-escaped; multiplayer server validates and rate-limits every message (max 40/s) and allows two players.
- **Usability:** instructions in-game, clue pop-ups, hint button, Lights Out helper button, tabs and error banners on the sign-in screen.
- **Performance:** rooms animate at about 30 fps on a Konva canvas; solvability check explores up to 20,000 states.
- **Portability:** Windows desktop via Electron; no native build steps (SQLite uses Node's built-in `node:sqlite`).
- **Maintainability:** levels are pure data; modular folders; test scripts.
- **Accessibility:** colour-blind-friendly theme; text size and full keyboard navigation are NOT implemented.

### 3.3 Feasibility
- **Technical:** all libraries are free, mature and run on Windows; the whole system was built and run on a standard laptop.
- **Operational:** no installation of servers; one player hosts multiplayer from inside the app.
- **Financial:** zero licence cost (open-source libraries: MIT/ISC/Apache style).

### 3.4 Actors and use cases (for the Use Case Diagram)
Actors: **Guest**, **Registered Player**, **Room Creator** (a player using the editor), **Host Player**, **Guest Player (multiplayer)**.
Use cases: Sign up; Log in; Play campaign level; Use/combine items; Solve puzzle; Use hint; Read clue notebook; Resume saved game; View leaderboard; View statistics and achievements; Practise a puzzle; Change settings; Create/edit room; Edit logic graph; Check solvability; Test-play room; Export/Import `.efroom`; Host game; Join game; Chat; Play race; Play co-op.

### 3.5 Main classes (for the Class Diagram)
- `Emitter` (event base) ← `Game` (state, rules engine) and `RoomModel`, `History`, `Net`.
- `Game`: level, flags, inventory, hidden objects, timeLeft, hintsUsed, wrongAttempts, notebook; methods click(), useItem(), combine(), puzzleSolved(), nextHint(), stars(), exportState(), importState().
- `RoomView` (Konva room drawing), `EditorView` (editor canvas), `LogicView` (Drawflow wrapper).
- Commands: `AddCmd`, `RemoveCmd`, `SetPropsCmd`, `MetaCmd`, `GraphCmd` (Command pattern) used by `History`.
- Puzzle custom elements (Web Components): `KeypadPuzzle`, `SlidingPuzzle`, `WirePuzzle`, `LightsPuzzle`, `CipherPuzzle`, `MemoryPuzzle`.
- Server: `createLanServer()` (Socket.IO); `createStore()` (SQLite access).

## 4. System design
### 4.1 Architecture (for the Architecture diagram)
Three Electron layers:
1. **Main process** (`src/main`): window, SQLite database (`db.js`, `ipc.js`), LAN server (`lanServer.js`, `lan.js`), file dialogs, optional music playlist (`music.js`).
2. **Preload** (`src/preload`): safe bridge exposing `window.api` (saveFile/openFile, db, lan, music) through `contextBridge`.
3. **Renderer** (`src/renderer/src`): the UI. Sub-folders: `core` (screens state machine, audio, i18n, settings, store, net, suggestions), `game` (rules engine, Konva room view, vector `art`), `levels` (10 levels as pure data), `puzzles` (Web Components), `editor` (model, commands, logic, analysis, packs), `screens` (14 screens).

Patterns used: **state machine** for screen flow (menu → levels → game → result, plus others); **Command pattern** for undo/redo; **event emitter** observer pattern; **data-driven rules** (trigger → conditions → actions) shared by the engine, the logic builder and the solvability checker; **Web Components** for puzzles; **client-side game logic with a relay server** for multiplayer.

Game-flow state diagram (screens): Account → Menu → {Levels → Game → Result, Rooms → Editor → (Test play) Game, Leaderboard, Dashboard, Settings, Multiplayer → Lobby → Game → MP Result}.

### 4.2 Rules engine
A rule is `{ on: {type, target, item}, if: [conditions], do: [actions], once }`. Event types: click, useItem, combine, solved. Conditions: flag set/not set, player has item. Actions: say, setFlag, giveItem, takeItem, show, hide, clue, puzzle, win. The first matching rule fires. The editor's graph compiles to the same format.

### 4.3 Database design (SQLite, real schema)
File: `%APPDATA%\escapeforge\escapeforge.db` (a copy is in `database/escapeforge.db`).
- **users**(id PK autoinc, username UNIQUE NOCASE, pass_hash, settings JSON, created_at)
- **runs**(id PK, user_id FK→users, level_id, mode, won, stars, time0, time_used, hints, wrong, created_at); indexes `runs_level(level_id, won, time_used)` and `runs_user(user_id, created_at)`
- **run_puzzles**(run_id FK→runs, kind, opened, solved, wrong, ms)
- **saves**(user_id FK, level_id, state JSON, updated_at; PK(user_id, level_id))
- **achievements**(user_id FK, key, unlocked_at; PK(user_id, key))
Relationships (ER diagram): users 1—N runs; runs 1—N run_puzzles; users 1—N saves; users 1—N achievements. Foreign keys use ON DELETE CASCADE.
Leaderboard = each player's fastest winning run per level (SQL window function `ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY time_used)`).

### 4.4 User interface design
Dark "night" theme by default, plus Parchment and colour-blind-friendly themes. Screens: sign-in (Log in / Sign up tabs), main menu, campaign/levels with suggestions, game (HUD with timer, 📓 clues, mute/volume, hint; illustrated Konva room; inventory bar; puzzle modal), result, My Rooms, editor (Room / Logic / Check tabs), leaderboard, stats dashboard (5 Chart.js charts with table view), settings, multiplayer hub, lobby. Each of the 10 rooms has its own scene (walls, floor, lighting, animated effects) and vector-drawn objects that react to game state (e.g. drawer opens, lights switch on, door swings open on escape). Dark rooms (Mansion chapter) use a flashlight that follows the mouse.

## 5. Implementation
### 5.1 Languages and tools
JavaScript (ES modules), HTML5, CSS3; Electron 44; electron-vite / Vite 8 (build); VS Code. Libraries: Konva 10 (canvas, hit-testing, drag, zoom/pan), GSAP 3 (animation), Drawflow 0.0.60 (node graph), Chart.js 4 (charts), JSZip 3 (`.efroom` packs), Socket.IO 4 (multiplayer), bcryptjs 3 (password hashing), Node `node:sqlite` (SQLite).

### 5.2 Size (counted from the source)
Main process 657 lines (6 files); preload 31; renderer core 810 (12 files); game engine/view 367; art 1,224 (6 files); levels 677 (7 files); puzzles 362 (8 files); screens 1,583 (14 files); editor 1,193 (9 files); test scripts 450 (6 files). Roughly 7,000 lines of JavaScript in total plus CSS.

### 5.3 Modules
- **Engine** (`game/engine.js`): rules, timer, hints (time penalty: Easy 0, Normal 15 s × hint number, Hard 25 s × hint number), stars (3 minus 1 for ≥2 hints, minus 1 for >3 wrong attempts, minus 1 if under 40% time left; minimum 1), save/restore state.
- **Difficulty:** time multiplier Easy ×1.5, Normal ×1, Hard ×0.7; Hard also makes some puzzles larger/longer.
- **Levels:** Library (The Study [tutorial], Reading Room, The Archive, Grand Library), Laboratory (Chemistry Lab, Server Room, Reactor Core), Haunted Mansion (The Foyer, The Cellar, The Last Room). Each has hints and a scripted solution used by tests.
- **Puzzles:** keypad; sliding tiles (shuffled by legal moves so always solvable); wire board; Lights Out (generated solvable; includes a GF(2) linear-algebra solver for a "show which to press" helper); cipher wheel; memory sequence. Puzzles accept a seed so both multiplayer players get identical boards.
- **Editor:** drag/drop, marquee select, multi-select, grid snap, copy/paste/duplicate, arrow-key nudge, zoom/pan, autosave, undo/redo via the Command pattern.
- **Logic builder + compiler** (`editor/logic.js`): 3 trigger types, 3 condition types, 9 action types incl. "Open puzzle"; compiled to rules with warnings (missing fields, loops, unconnected nodes).
- **Solvability checker** (`editor/analysis.js`): breadth-first search over game states using the real engine; puzzles assumed solvable; reports solvable/unsolvable, shortest walkthrough, dead ends, never-given items, hidden-never-revealed objects, rules that can never fire, missing exit. Limit 20,000 states.
- **Persistence:** accounts, runs, per-puzzle statistics, saves, achievements; 11 achievements; leaderboard; statistics dashboard.
- **Suggestions (players):** next room, puzzle type to practise (from wrong-attempt rate or slow solve time), difficulty advice; plus a practice screen.
- **Multiplayer:** Socket.IO server in the host's app (default port 3737). Host token proves the local window is the host; lobby with ready flags; **race** relays progress % and the first finisher wins; **co-op** numbers every action on the host and broadcasts it to both so both apply identical events in identical order; chat; 3-2-1 countdown.
- **Sound:** short synthesised effects (Web Audio). Ambient nature sounds and an optional "My playlist" of the player's own files exist but are **off by default**.
- **Internationalisation:** English and Urdu strings with right-to-left layout.

### 5.4 Algorithms worth a snippet in the report
1. Rules engine `#matches/#dispatch` (trigger/condition/action).
2. Solvability BFS over `snapshot()/restore()` states.
3. Lights Out solver (Gaussian elimination over GF(2)).
4. Co-op action sequencing (host numbers actions; all clients apply in order).
5. Command pattern `History` (do/undo stacks).
6. Leaderboard SQL with `ROW_NUMBER()`.

## 6. Testing and results (real evidence)
Automated scripts (run with `node scripts/<name>.mjs`):
- `verify-levels.mjs`: plays each level's scripted solution through the real engine: all 10 levels end in a win; also checks 180 random Lights Out boards (3×3, 4×4, 5×5) are all solved by the solver.
- `verify-editor.mjs`: undo/redo returns to the exact start state; `.efroom` export/import round trip; malicious input is clamped/rejected; logic graph compiles; solvability checker finds all 10 campaign levels solvable and detects a missing key, missing exit, hidden unrevealed object, dead end and logic loop.
- `verify-db.mjs`: accounts, throttle, ranking, achievements, saves, statistics, settings, suggestions, save/resume state (including prototype-key attacks).
- `verify-lan.mjs`: real Socket.IO server with real clients: lobby rules, ordering of co-op actions, race result, disconnects, validation, id patterns of every real level.
Manual/automated runs of the real app: two Electron windows played a race and a co-op game end to end (chat, shared inventory, mirrored puzzle state, victory); every level screenshotted; sign-up, login, resume, leaderboard, dashboard, settings (Urdu/RTL) exercised.
Current database (demo data): 4 users, 19 runs, 25 puzzle-statistics rows, 4 saves, 20 achievements.

**Bugs found by testing (good "Challenges" material).**
- Objects invisible after an animation change (only the first object drew).
- Co-op stalled because the server only accepted lowercase ids while levels use camelCase ids (e.g. `drawerLock`).
- `__proto__` accepted as a key in two places (imported room theme; saved inventory): fixed with own-property checks.
- Solvability checker did not count "winning" as a new state, so every level looked unsolvable.
- Editor tabs all visible at once (canvas squeezed to 25%).
- Logic-builder nodes stacking on top of each other.
- Sign-up errors were easy to miss; usernames with spaces were rejected.
- Player confusion about clues led to the clue notebook and clues shown inside puzzles.
- better-sqlite3 (native module) avoided in favour of built-in `node:sqlite`.

## 7. Comparison with existing solutions (write cautiously, no invented facts)
General comparison only: typical commercial/mobile escape-room games ship fixed content and do not let players build rooms; typical level editors do not verify solvability. EscapeForge's differences are the in-app editor, the node-graph logic builder, automatic solvability analysis, `.efroom` sharing and LAN co-op. Do not name specific products' features unless the student supplies verified information **[FILL IN if required]**.

## 8. Differences from the proposal
- Sound uses the browser's Web Audio API instead of Howler.js.
- Database uses Node's built-in SQLite instead of better-sqlite3 (same SQLite format).
- Smart suggestions, charts, Urdu, etc. were done as proposed; see section 12 for not-done items.

## 9. Future work (from real gaps)
Zoomed inspection views; hints that can cost stars; daily challenge; random room generator (using the solvability checker); PDF completion certificate via Electron print-to-PDF; run replay; adjustable text size and keyboard shortcuts in the game; Urdu for room content and the editor; multiplayer for editor-made rooms; Windows installer (`npm run build:win`); test multiplayer across two physical computers.

## 10. Figures and tables to generate (for the List of Figures)
Use case diagram; class diagram; architecture diagram (3 Electron layers); screen-flow/state diagram; ER diagram (section 4.3); rules-engine flowchart; co-op action-sequence diagram; solvability-checker flowchart. Screenshots: sign-in, menu, campaign, each of the 3 chapters' rooms, puzzle windows, clue notebook, editor (Room/Logic/Check), leaderboard, dashboard, settings, lobby, race, co-op, DB Browser showing tables. Tables: requirements, technology stack, database tables, test results, proposal vs implementation, feature status.

## 11. References (only real, verifiable sources; the writer must NOT invent any)
Documentation of the libraries used: Electron, Konva, GSAP, Drawflow, Chart.js, Socket.IO, JSZip, bcryptjs, SQLite, Node.js `node:sqlite`, Vite/electron-vite, MDN Web Components and Web Audio API. Add textbook/course references from the student **[FILL IN]**. Ask the student to confirm each URL/title before citing.

## 12. Honest status (must appear in the report)
**Done:** all of Tier 1 except the items below; all of Tier 2; all of Tier 3; all of Tier 4; clue notebook; colour-blind theme.
**Not done:** zoomed inspection views; hints costing stars (hints cost time only); daily challenge; random room generator; PDF completion certificate; run replay; adjustable text size; in-game keyboard shortcuts; Windows installer.
**Partly done:** Urdu (menus, settings, dashboard, multiplayer screens only); ambient music exists but is off by default (the user asked for no background music).
**Not tested:** multiplayer between two separate physical computers (tested with two windows on one PC and with automated clients); window sizes/DPI scaling variations.
**Limits:** multiplayer works with the 10 campaign rooms only; co-op trusts both players (meant for friends); race progress is the share of milestones reached.
