# G1658 - OBSIDIAN ANEMOMETER

An HTML5 game project built with HTML5, CSS3, vanilla JavaScript, and the
Canvas API. The project includes a responsive canvas foundation, a main menu,
a procedurally rendered volcanic environment, and a configurable mechanical
anemometer display. Wind physics and gameplay mechanics have not been
implemented.

## Project status

- **Current phase:** Phase 06 — Anemometer system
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
│   ├── levels.js
│   ├── main.js
│   ├── obstacles.js
│   ├── physics.js
│   ├── player.js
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
   anemometer. *(Current; complete. Wind physics is not included.)*
7. **Wind physics** — Connect environmental wind forces to the anemometer and
   world simulation.
8. **Input handling** — Add and validate keyboard, pointer, or other selected
   control input.
9. **Obstacle system** — Define obstacle behavior, placement, and interactions.
10. **Level data format** — Specify how level layouts and parameters are
    represented.
11. **Level one** — Create and tune the first playable level.
12. **Level two** — Create the second level and introduce its intended
    progression.
13. **Game states and flow** — Add the menu, active play, pause, completion,
    and failure transitions.
14. **User interface and feedback** — Present controls, status, and gameplay
    feedback accessibly.
15. **Audio** — Add and balance sound effects and any selected music.
16. **Visual polish** — Refine effects, animation, transitions, and visual
    consistency.
17. **Accessibility and responsiveness** — Check usability across supported
    viewports, input methods, and accessibility needs.
18. **Testing and balancing** — Validate gameplay, browser behavior, and
    difficulty; fix discovered defects.
19. **Optimization and release preparation** — Review performance, asset
    loading, and release packaging.
20. **Final verification and documentation** — Verify the release build and
    update player-facing and developer documentation.

## Source file responsibilities

The JavaScript modules remain focused on their planned responsibilities. The
canvas foundation, main-menu state transitions, cached procedural environment
layers, and rendered anemometer are active; wind physics is not included.

- `js/main.js` — Canvas initialization, responsive rendering, game state, and
  animation lifecycle.
- `js/environment.js` — Procedural sky, volcanic ridges, foreground rocks,
  parallax layers, and animated lava.
- `js/anemometer.js` — Configurable four-blade anemometer rendering and rotation
  state, without wind simulation.
- `js/player.js` — Future player entity state and behavior.
- `js/physics.js` — Future movement, forces, and collision calculations.
- `js/levels.js` — Future level selection and level lifecycle coordination.
- `js/obstacles.js` — Future obstacle definitions and interactions.
- `js/ui.js` — Main-menu screens, action routing, focus handling, and motion
  settings.
- `levels/level1.js` — Future data and configuration for the first level.
- `levels/level2.js` — Future data and configuration for the second level.

## Development notes

Keep the project dependency-free unless a later phase establishes a concrete
need for additional tooling. Add game behavior only in its planned phase, and
keep asset files organized under the matching `assets/` subdirectory.
