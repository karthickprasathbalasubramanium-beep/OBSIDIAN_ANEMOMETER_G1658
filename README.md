# G1658 - OBSIDIAN ANEMOMETER

An HTML5 game project built with HTML5, CSS3, vanilla JavaScript, and the
Canvas API. The project includes a responsive canvas foundation, a main menu,
a procedurally rendered volcanic environment, and a configurable mechanical
anemometer with a deterministic wind simulation and an industrial tower with
live instrument gauges, plus a reusable wind-driven pressure-lock puzzle.
Phase 11 adds configurable keyboard input, player movement and jumping,
interaction controls, and pause/restart flow. Phase 12 adds the first
configurable, playable level, including platforms, lava hazards, checkpoints,
and a tower restoration objective. Phase 13 adds victory and game-over flows,
completion statistics, and browser-local progress. Phase 14 adds a distinct
second level, THE STORM ENGINE, with stronger winds, moving platforms, a
multi-mechanism puzzle, checkpoints, and unlock-based progression.
Phase 15 adds cached Canvas fog and lava glow, drifting smoke, embers, a subtle
vignette, and a user-adjustable atmosphere intensity shared by both levels.
Phase 16 adds configurable falling rocks, timed mechanical and wind barriers,
rotating hazards, and collision-driven checkpoint respawns to both levels.
Phase 17 adds original Web Audio music, wind and rotor ambience, player and
interaction effects, outcome cues, and accessible volume and mute settings.
No audio files or external packages are required; synthesized placeholders
keep the game playable if Web Audio is unavailable.
Phase 18 completes the pause flow with a paused-game settings route, resumable
state, current-level restart, menu return, keyboard shortcut handling, and
reduced-motion-aware screen transitions.

## Project status

- **Current phase:** Phase 20 — Final release prepared (deployment awaits approval)
- **Runtime dependencies:** None
- **Package installation:** Not required
- **Start command:** Open `index.html` in a modern browser

## Game instructions

Start with **Play** and follow the level and puzzle objectives shown on screen.
Build and manage wind pressure, operate the mechanisms, avoid timed hazards,
and reach the beacon to complete each level. Completing THE BROKEN WIND TOWER
unlocks THE STORM ENGINE. Puzzle switches can be operated from the on-screen
controls or by moving near a switch and using the interact key.

| Action | Keys |
| --- | --- |
| Move | `A` / `D` or `←` / `→` |
| Jump | `W`, `↑`, or `Space` |
| Interact with a nearby switch | `E` |
| Toggle anemometer inspection | `F` |
| Pause or resume | `Escape` or `P` |
| Restart the current level | `R` |

Use the **Settings** screen to adjust atmosphere and audio. Puzzle switches and
menu actions are also available by clicking their on-screen controls.

## Release build and deployment

This is a static HTML/CSS/JavaScript game. The production build is the project
root: open `index.html` locally or serve the root directory as static files.
There is no bundling, build command, package install, or generated `dist/`
directory. The page uses relative stylesheet and script paths; no external
assets or third-party runtime services are required.

The release smoke test ran in the embedded Chromium browser available in the
development environment. Canvas 2D and `requestAnimationFrame` are required;
Web Audio is optional and has a graceful unsupported-browser path. Firefox and
Safari were not available for direct compatibility testing.

### GitHub Pages setup

The configured repository is
`karthickprasathbalasubramanium-beep/OBSIDIAN_ANEMOMETER_G1658`. Deployment has
not been enabled or published. After reviewing and approving the release:

1. Push the approved source and documentation to the repository's `main`
   branch.
2. On GitHub, open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select branch **main** and folder **/(root)**, then save.
5. Wait for the Pages deployment to complete and open
   `https://karthickprasathbalasubramanium-beep.github.io/OBSIDIAN_ANEMOMETER_G1658/`.
   Verify the menu, controls, and both levels from the published URL.

No publishing workflow was added, and no push or Pages configuration was
performed as part of this preparation.

## Project structure

```text
G1658-OBSIDIAN-ANEMOMETER/
├── assets/
│   ├── fonts/
│   ├── images/
│   ├── sounds/
│   └── sprites/
├── js/
│   ├── anemometer.js
│   ├── audio.js
│   ├── environment.js
│   ├── input.js
│   ├── levels.js
│   ├── main.js
│   ├── obstacles.js
│   ├── progress.js
│   ├── physics.js
│   ├── player.js
│   ├── puzzles.js
│   ├── tower.js
│   └── ui.js
├── levels/
│   ├── level1.js
│   └── level2.js
├── .gitignore
├── index.html
├── README.md
└── style.css
```

The asset directories contain `.gitkeep` files so their empty structure is
preserved by Git.

## Development phases

1. **Project foundation and structure** — Create the repository scaffold,
   entry page, stylesheet, asset directories, source-file placeholders, and
   project documentation. *(Complete.)*
2. **Canvas game foundation** — Set up the responsive canvas, rendering loop,
   loading presentation, and aspect-ratio handling. *(Complete.)*
3. **Main menu** — Present the title, menu navigation, settings, credits, and
   a clear transition into the initial game state. *(Complete.)*
4. **Environment background** — Render a layered volcanic landscape with
   parallax, lava lighting, and ambient motion. *(Complete.)*
5. **Player and camera** — Implement the player entity, movement, animation,
   ground collision, and camera follow. *(Player controller complete; camera
   follow remains unimplemented.)*
6. **Anemometer system** — Build and render the configurable mechanical
   anemometer. *(Complete.)*
7. **Rotor rotation** — Add delta-time-based rotation with acceleration,
    deceleration, direction, and speed limits. *(Complete.)*
8. **Wind physics** — Connect environmental wind forces to the anemometer and
   world simulation, with gusts, resistance, direction indicators, and visual
   wind particles. *(Complete.)*
9. **Tower and gauges** — Build the industrial support tower and live wind,
   direction, rotor-speed, and pressure instruments. *(Complete.)*
10. **Puzzle mechanics** — Create reusable wind-driven puzzles with switches,
    pressure, rotating mechanisms, objectives, and outcomes. *(Complete.)*
11. **Input handling** — Add configurable keyboard controls, movement and jump
    input, puzzle interaction, anemometer inspection, pause, and restart.
    *(Complete.)*
12. **Level one** — Create the first playable level with configurable layout,
    platforms, lava hazards, checkpoints, spawn, boundaries, and completion
    objective. *(Complete.)*
13. **Win and lose system** — Detect deaths, hazards, puzzle failures, and
    completion; add outcome screens, statistics, and locally saved progress.
    *(Complete.)*
14. **Level two** — Create THE STORM ENGINE with stronger wind, moving
    platforms, advanced wind puzzles, hazards, checkpoints, and progression.
    *(Complete.)*
15. **Atmospheric effects** — Add layered fog, smoke, embers, lava lighting,
    screen treatment, and configurable intensity. *(Complete.)*
16. **Obstacles and hazards** — Add reusable falling rocks, barriers, rotating
    obstacles, pressure hazards, and level-specific collision behavior.
    *(Complete.)*
17. **Audio system** — Add original background music, environmental ambience,
    gameplay feedback, browser audio handling, and volume controls.
    *(Complete.)*
18. **Pause and restart** — Add pause, resume, current-level restart, settings,
    menu return, keyboard handling, and smooth screen transitions. *(Complete.)*
19. **Accessibility, testing, and optimization** — Check supported viewports
    and input methods, validate gameplay, and review performance. *(Complete;
    see QA record below.)*
20. **Release preparation** — Package the build, update release documentation,
    and prepare the final delivery. *(Prepared; publication awaits approval.)*

## Phase 19 QA record

The game was exercised in a local browser across startup, menu navigation,
keyboard movement and jumping, wind and rotor updates, puzzle controls,
checkpoints, both level outcomes, progression, pause/retry, and audio-enabled
play. Hazard checks covered lava, falling rocks, mechanical barriers, rotating
obstacles, pressure vents, and level-boundary falls. Lava edge overlap was
verified against the player's full collision bounds and now respawns correctly.
No browser console or page errors occurred during these checks.
Node.js was unavailable for a standalone syntax-check command; reloading the
game in the browser parsed and initialized its scripts without errors.

Viewport checks at 320×568, 390×844, 1280×720, and 1920×1080 preserved the
scene aspect ratio without horizontal page overflow. In one 1280×720 browser
run, 120 consecutive gameplay frames produced 120 renders; measured render
time averaged 1.59 ms, with a 2.10 ms 95th percentile and 2.60 ms maximum.
These timings are environment-specific. The browser's heap metric was
coarsened to the same 10 MB reading before and after the sample, so it does not
provide a reliable memory-growth measurement.

**Known limitation:** camera follow from Phase 5 is not implemented. Both
levels currently fit the fixed 1600×900 game scene; the renderer scales that
scene to the viewport rather than scrolling a camera.

## Phase 20 release check

- The repository contains 23 tracked project files. All 15 deferred JavaScript
  scripts and the stylesheet referenced by `index.html` exist at their
  relative paths, and the expected game globals and Canvas context initialize.
- All source files were retained. No unused source files were identified;
  empty asset folders intentionally contain only `.gitkeep` placeholders.
- No external runtime assets, build output, package installation, or publishing
  workflow is required. Canvas rendering caps device-pixel ratio at 2.
- The project was smoke-tested in the available Chromium environment. Other
  browser engines were not available for direct release testing.
- The configured Git remote matches the repository listed above. No commit,
  push, or deployment was performed during release preparation.

## Source file responsibilities

The JavaScript modules remain focused on their planned responsibilities. The
canvas foundation, main-menu state transitions, cached procedural environment
layers, rendered anemometer, wind simulation, telemetry gauges, reusable
wind-puzzle system, and procedural audio system are active.

- `js/main.js` — Canvas initialization, responsive rendering, pause and restart
  state transitions, outcomes, and animation lifecycle.
- `js/environment.js` — Procedural sky, parallax ridges, cached fog and lava
  glow, animated smoke, ember sprites, and subtle screen effects.
- `js/anemometer.js` — Configurable four-blade rendering, delta-time rotation,
  acceleration, deceleration, and speed limits.
- `js/audio.js` — Original synthesized music and game effects, wind and rotor
  ambience, browser gesture unlocking, and configurable audio buses.
- `js/player.js` — Procedural player character with bounded horizontal movement,
  jumping, gravity, ground collision, and movement animation.
- `js/input.js` — Configurable keyboard bindings, keydown/keyup state,
  one-shot actions, focus handling, and game-state-aware shortcut prevention.
- `js/physics.js` — Configurable deterministic wind speed, direction, force,
  rotor coupling, and Canvas wind visuals.
- `js/puzzles.js` — Reusable wind-puzzle configuration, pressure and mechanism
  state, success/failure conditions, switch feedback, and procedural rendering.
- `js/tower.js` — Responsive industrial tower structure and smoothed wind,
  direction, rotor-speed, and pressure gauges.
- `js/levels.js` — Configurable level loading, boundaries, obstacle updates,
  checkpoints, objectives, death/respawn events, and completion state.
- `js/progress.js` — Validated level completion records, unlock progression,
  and best statistics stored in browser local storage.
- `js/obstacles.js` — Reusable platforms, falling rocks, timed mechanical and
  wind barriers, rotating hazards, lava, collision queries, and animations.
- `js/ui.js` — Menu, play, pause, victory, and game-over screens; action
  routing; level status, outcome statistics, saved-progress feedback, control
  instructions, focus handling, screen transitions, and motion, atmosphere,
  volume, and mute settings.
- `levels/level1.js` — The Broken Wind Tower layout, player spawn, puzzle and
  tower placements, platforms, configured hazards, checkpoints, and exit
  objective.
- `levels/level2.js` — THE STORM ENGINE layout, stronger wind, moving
  platforms, configured hazards, checkpoints, and the engine-release objective.

## Development notes

Keep the project dependency-free unless a later phase establishes a concrete
need for additional tooling. Add game behavior only in its planned phase, and
keep asset files organized under the matching `assets/` subdirectory.
