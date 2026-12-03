# G1658 - OBSIDIAN ANEMOMETER

An HTML5 game project built with HTML5, CSS3, vanilla JavaScript, and the
Canvas API. The project includes a responsive canvas foundation, a main menu,
a procedurally rendered volcanic environment, and a configurable mechanical
anemometer with a deterministic wind simulation and an industrial tower with
live instrument gauges, plus a reusable wind-driven pressure-lock puzzle.
Phase 11 adds configurable keyboard input, player movement and jumping,
interaction controls, and pause/restart flow. Additional levels have not been
implemented.

## Project status

- **Current phase:** Phase 11 — Input and controls (complete)
- **Runtime dependencies:** None
- **Package installation:** Not required
- **Start command:** Open `index.html` in a modern browser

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
│   ├── environment.js
│   ├── input.js
│   ├── levels.js
│   ├── main.js
│   ├── obstacles.js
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
   ground collision, and camera follow.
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
12. **Obstacle and level data systems** — Define obstacle interactions and
    reusable level-layout data.
13. **Level one** — Create and tune the first playable level.
14. **Level two** — Create the second level and introduce its intended
    progression.
15. **Game states and flow** — Add menu, active play, pause, completion, and
    failure transitions.
16. **User interface and feedback** — Present controls, status, and gameplay
    feedback accessibly.
17. **Audio** — Add and balance sound effects and any selected music.
18. **Visual polish** — Refine effects, animation, transitions, and visual
    consistency.
19. **Accessibility and responsiveness** — Check usability across supported
    viewports, input methods, and accessibility needs.
20. **Testing, optimization, and release** — Validate gameplay, fix discovered
    defects, review performance, prepare the release, and update final
    documentation.

## Source file responsibilities

The JavaScript modules remain focused on their planned responsibilities. The
canvas foundation, main-menu state transitions, cached procedural environment
layers, rendered anemometer, wind simulation, telemetry gauges, and a reusable
wind-puzzle system are active.

- `js/main.js` — Canvas initialization, responsive rendering, game state, and
  animation lifecycle.
- `js/environment.js` — Procedural sky, volcanic ridges, foreground rocks,
  parallax layers, and animated lava.
- `js/anemometer.js` — Configurable four-blade rendering, delta-time rotation,
  acceleration, deceleration, and speed limits.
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
- `js/levels.js` — Future level selection and level lifecycle coordination.
- `js/obstacles.js` — Future obstacle definitions and interactions.
- `js/ui.js` — Menu, play, and pause screens; action routing; control
  instructions and feedback; focus handling; and motion settings.
- `levels/level1.js` — Future data and configuration for the first level.
- `levels/level2.js` — Future data and configuration for the second level.

## Development notes

Keep the project dependency-free unless a later phase establishes a concrete
need for additional tooling. Add game behavior only in its planned phase, and
keep asset files organized under the matching `assets/` subdirectory.
