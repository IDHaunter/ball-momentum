# Ball Momentum

A 2D swipe-driven physics platform game built with TypeScript, Phaser 4.2.1, Phaser Matter Physics, Vite, and Zod.

## Requirements

- Node.js 22.12 or newer
- npm 10 or newer

## Run locally

```bash
npm install
npm run dev
```

### Level editor

```bash
npm run editor
```

This launches the Vite development server and opens the standalone editor page at `/editor.html`. The editor reads and writes the same level JSON format used by the game. Direct project-file saving is available through the local development server; a static preview/build cannot write back into the project directory.

## Tests

```bash
npm run typecheck
npm run test
npm run test:e2e
```

## Build

```bash
npm run build
```

This regenerates the campaign manifest, runs the typecheck, and creates the production build for both `index.html` and `editor.html`.

## Architecture

### Runtime flow

1. `index.html` loads `src/main.ts`.
2. `src/main.ts` creates `GameApplication`, which owns the browser UI panels, campaign/story flow, preferences, and the Phaser application lifecycle.
3. `GameApplication` calls `createGame()` to create the Phaser game and its `GameRegistry`. Phaser starts `BootScene` and then `GameplayScene`.
4. `GameplayScene` coordinates player input, level loading/building, camera, fixed-step simulation, checkpoints, objectives, respawn, and level completion.

### Main code areas

| Area | Source | Responsibility |
|---|---|---|
| Application shell | `src/main.ts`, `src/app/` | Browser entry point, application lifecycle, registry, and UI/game wiring. |
| Scenes | `src/scenes/` | Boot and gameplay scene lifecycle; top-level gameplay orchestration lives in `GameplayScene.ts`. |
| Input and player | `src/input/`, `src/player/` | Pointer/keyboard adapters, gesture recognition, queued player actions, ball control, jumping, and skins. |
| Level pipeline | `src/level/` | Level JSON loading, Zod schema/validation, terrain and object factories, and level construction. |
| Physics | `src/physics/` | Engine-independent physics interfaces plus the Phaser Matter implementation and specialized physics systems. |
| Rendering | `src/rendering/` | Terrain, surface borders/textures, characters, decorations, pickups, UI-world effects, and other visual renderers. |
| Game flow and campaign | `src/gameflow/`, `src/campaign/` | Checkpoints, respawn, completion objectives, campaign catalogue/progression, and narrative loading. |
| Browser persistence | `src/platform/` | Local progress/preferences storage and browser lifecycle integration. |
| UI and editor | `src/ui/`, `src/editor/`, `editor.html` | DOM-based menus/HUD/story panels and the standalone visual level editor. |
| Configuration | `src/config/` | Default gameplay, physics, input, rendering, and collectible tuning values. |

### Important architecture boundaries

- **Level content is data-driven.** The game loads level JSON from `public/levels/`, validates it, and builds the world from the validated definition. The editor uses the same level schema and validation path; it does not define a second level format.
- **The physics boundary is explicit.** Player/gameplay logic uses `IPhysicsWorld` / `IPhysicsBody` contracts. `MatterPhysicsWorld` and `MatterPhysicsBody` contain the Phaser Matter-specific implementation.
- **Physics uses a fixed timestep.** `GameplayScene` advances the Matter world manually at 60 Hz with an accumulator; Phaser Matter automatic stepping is disabled.
- **UI is a browser layer around the Phaser canvas.** `GameApplication` creates DOM-based menu, HUD, pause, completion, settings, and narrative panels and connects them to the gameplay scene through the registry/event flow.
- **Campaign data is separate from physics levels.** A generated manifest indexes numbered level JSON files; optional comic JSON files are loaded separately. Player progress and preferences are stored locally in the browser.

## Project data locations

- `public/levels/` — campaign level JSON, Physics Sandbox JSON, chapter definitions, and the generated campaign manifest.
- `public/narrative/` — optional global intro and per-level story-comic JSON; optional panel images belong under `public/narrative/images/`.
- `src/` — TypeScript application, gameplay, physics, rendering, editor, and UI implementation.
- `tests/unit/` and `tests/e2e/` — Vitest unit tests and Playwright browser tests.
- `docs/` — focused implementation references and the Chapter 1 narrative design source.

## Documentation guide

Read the one focused document needed for the task.

| Task | Read |
|---|---|
| Add, tune, or debug enemy AI, attacks, or enemy interactions | [`docs/enemies_and_interactions.md`](./docs/enemies_and_interactions.md) |
| Change gameplay mechanisms, physical objects (including time bombs), collectibles, objectives, or terrain behaviour | [`docs/gameplay_mechanics.md`](./docs/gameplay_mechanics.md) |
| Change procedural surface textures or terrain edge appearance | [`docs/surface_textures.md`](./docs/surface_textures.md) |
| Create/edit levels, use editor tools, or add visual decorations | [`docs/level_authoring.md`](./docs/level_authoring.md) |
| Change campaign catalogue, progression, local progress records, or runtime comic JSON | [`docs/campaign_runtime.md`](./docs/campaign_runtime.md) |
| Work on the world, characters, tone, story continuity, or narrative design for Levels 001–010 | [`docs/chapter_01_the_smiley_belt.md`](./docs/chapter_01_the_smiley_belt.md) |

## Source-of-truth rule for agents

When documenting or changing behaviour, inspect the relevant implementation and tests. The code and `src/level/LevelTypes.ts` / `src/level/LevelSchema.ts` define what the game currently accepts and does. The files under `public/levels/` define the current level layouts; the files under `public/narrative/` define the comic copy actually shown in-game.

Do not copy the same detailed facts into multiple documents: update the one document that owns the subject and link to it from elsewhere.
