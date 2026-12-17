# Level authoring and editor

Use this document when creating or editing level layouts, working with the visual editor, or placing visual-only scenery. Physical systems and interactive objects are described in [Gameplay mechanics](./gameplay_mechanics.md); enemy placement and behaviour are covered by [Enemies and interactions](./enemies_and_interactions.md).

## Level-file locations

- Campaign levels: `public/levels/level-001.json` through the current sequential campaign range.
- Free-play physics sandbox: `public/levels/physics-sandbox.json`.
- Chapter metadata: `public/levels/chapters.json`.
- Generated campaign index: `public/levels/manifest.json` (do not hand-edit; see [`campaign_runtime.md`](./campaign_runtime.md) for generation rules).

## Background decoration library

Levels can place optional vector-drawn scenery in a dedicated `backgroundDecorations` array. These items are visual-only: they do not create Matter bodies, sensors, collision shapes, or gameplay interactions. The renderer keeps them at a fixed background depth behind terrain, the player, enemies, pickups, and effects; their depth cannot be changed through JSON.

The built-in library contains:

- `pineTree` — layered, softly swaying evergreen silhouette.
- `leafyTree` — rounded canopy with a gentle wind sway.
- `weirdHouse` — a crooked little house with a gabled facade that meets the roof edge-to-edge (no stacked translucent roof/wall fills) and slowly drifting chimney smoke.
- `planet` — a softly glowing planet with a correctly layered, centred ring and a gently drifting moon. The ring has only a subtle breathing shimmer.
- `starCluster` — small stars that gently twinkle.
- `meteorShower` — a quiet sky zone with four small star-headed meteors. They enter from above and always move downwards at a constant speed, gradually brightening before a short flare and rapid burn-out; groups remain separated by roughly 13–16 seconds.
- `snowman` — a lopsided, slightly silly snowman with separated snowballs, twig arms, oversized googly eyes that smoothly follow the player, a long carrot nose, a crooked hat, and a compact softly fluttering scarf. Body buttons are intentionally omitted so they cannot be mistaken for facial features.
- `signalAsteroid` — a floating inhabited asteroid with a small coastal lighthouse, blinking red beacon and radio-wave rings, plus an irregular settlement of miniature houses, pine trees, and a watchtower. It is visual-only and adds no physics bodies or collision shapes.

Example:

```json
{
  "backgroundDecorations": [
    { "id": "pine-west", "type": "pineTree", "x": 220, "y": 700, "scale": 0.9, "opacity": 0.34 },
    { "id": "odd-house", "type": "weirdHouse", "x": 820, "y": 700, "palette": "autumn" },
    { "id": "planet", "type": "planet", "x": 1450, "y": 230, "scale": 0.8, "palette": "alien" },
    { "id": "stars", "type": "starCluster", "x": 1710, "y": 260 },
    { "id": "meteor-shower", "type": "meteorShower", "x": 2050, "y": 520, "scale": 0.8, "opacity": 0.34 },
    { "id": "snowman", "type": "snowman", "x": 2280, "y": 700, "scale": 0.8, "opacity": 0.36 },
    { "id": "distress-signal", "type": "signalAsteroid", "x": 2800, "y": 360, "scale": 0.9, "opacity": 0.38 }
  ]
}
```

`x`/`y` are world pixels. Trees, houses, and snowmen use a bottom-centre ground anchor; planets, star clusters, meteor shower zones, and `signalAsteroid` use their visual centre. A meteor shower zone spans roughly 560 × 340 px at scale 1; four small star-headed meteors use separate descending diagonal paths, linear movement and long staggered repeat delays, so the sky stays quiet between brief groups. Each meteor and its trail are fully hidden while waiting. During flight, a subdued smoky tail ripples gently at steady opacity while only the star head brightens quadratically, briefly flares, and burns out quickly without slowing down. Keep zones inside the camera's visible sky band; avoid placing them too close to the world top when the camera follows a ground-level player. Meteors and their child graphics start fully transparent and remain invisible throughout their staggered idle delays. During a pass, the dim smoke-like tail keeps a steady opacity while softly wavering; only the star head brightens on a quadratic curve, flares briefly, and burns out almost immediately. All of this remains modulated by the parent zone opacity; use a moderate group opacity (around 0.3–0.4) to keep the shower visible without overpowering the background. `scale` is uniform (0.25–3, default 1), `opacity` is capped at 0.7 (default 0.32) to keep scenery subdued, `rotation` is an optional visual tilt in degrees, and `palette` can be `forest`, `autumn`, or `alien`. The gentle idle animation and player-following eye motion respect the game's Reduced Motion preference. The Physics Sandbox currently demonstrates the seven background-decoration types used there. `signalAsteroid` is demonstrated by the Home Rock campaign level rather than the Sandbox. Existing `decorations` remain available for foreground labels and simple generic markers; use `backgroundDecorations` for atmospheric scenery behind gameplay, and `foregroundDecorations` for visual-only vector props that must appear above the world objects.

## Visual level editor

The project includes a standalone visual level editor that works with the game's existing level JSON format. It shares the level schema, gameplay validator, procedural surface texture generator, and exact terrain border painter with the game. The editor does not introduce a second level format.

See the root [`README.md`](../README.md) for the editor launch command and URL. The editor is also included in the production build as `editor.html`.

### Workflow

- Choose **Box terrain** and drag on the canvas to create a platform. Choose **Polygon terrain**, click its vertices in order, then press Enter or double-click to finish. Polygon outlines must be convex, matching the game's physics validator.
- Click **New** to start with a clean template, or open either included example. Pick an object from the Toolbox and click in the world to place it. This includes enemies, bombs, pickups, rockets, statues, rescue cages, platform switches, triggers, and background / foreground decorations.
- Select an item to move it, or edit its exact values in the inspector. Drag the numbered `P1`, `P2`, … handles to reshape a moving platform route. Nested controls expose patrol ranges, spawn areas, rocket button and sign positions, moving-platform waypoints, polygon vertices, spring surfaces, and other JSON properties.
- Terrain properties preserve the game's separation between physical material, procedural face texture, decorative edge styles, spring behavior, and special properties such as breakability or movable mass. Every surface texture exposes its pattern, pattern scale (`density`), opacity, and deterministic seed in the inspector, whether the JSON originally used the short string form or the options-object form.
- The **Open level** dropdown is populated from every JSON file in `public/levels`. **Refresh levels** rereads the folder if JSON files are added outside the editor.
- The file path bar shows the current project file, for example `public/levels/physics-sandbox.json`. Click the path to open that JSON file in a browser tab.
- **Save JSON** writes directly to the currently opened project file. It does not create a Downloads copy. `Ctrl+S` / `Cmd+S` is also supported.
- For a new level, open **Level settings → Project file → File name** and choose the filename. The path preview updates immediately; saving creates the new JSON in `public/levels/`.
- Changing the target filename does not rename or delete the previously opened file. If the chosen filename already exists, the editor asks before overwriting it.
- Use **Open JSON** to import a level from elsewhere. Save JSON copies it into this project's `public/levels/` folder under the displayed filename.
- The editor runs both schema and gameplay validation before saving. Any validation error blocks saving completely; the validation panel lists the issues that need to be fixed first.
- Direct writing into the project folder is enabled only by the local Vite development server. In a static build or preview without this local API, Save JSON downloads a copy and warns that the project file was not updated.
- The world settings inspector edits level metadata, dimensions, kill plane, background colour, spawn position, camera values, and physical material coefficients.

### Canvas controls

| Action | Control |
|---|---|
| Select / move | Select tool, then drag an object |
| Pan | Hold Space and drag, or drag with the middle mouse button |
| Zoom | Mouse wheel, or the + / − buttons |
| Add a box | Box terrain tool, click and drag |
| Add a polygon | Polygon tool, click vertices, Enter to finish |
| Change player spawn | Player spawn tool, click a position |
| Delete / duplicate | Delete / Backspace, Ctrl+D (Cmd+D on macOS) |
| Undo / redo | Ctrl+Z / Ctrl+Y (Cmd+Z / Cmd+Y on macOS) |
| Nudge selection | Arrow keys; hold Shift for 10 px |
| Cancel current action | Escape |

Grid snapping is enabled by default and can be disabled or adjusted from the canvas toolbar. **Fit world** frames the complete world; the mouse wheel zooms around the cursor.

Campaign level files and the Physics Sandbox use the locations listed in the root README and the campaign runtime reference.

## Editing levels directly

Levels can still be edited manually in `public/levels/`. The browser validates each file before building collision bodies. Reload the game after changing a level.

## Foreground decorations

Levels can define optional vector props in a top-level `foregroundDecorations` array. Unlike `backgroundDecorations`, these objects are drawn at a fixed foreground world depth above terrain, the player, enemies, pickups, and other world objects (but below screen-space UI). They are visual-only: they do not create Matter bodies, sensors, collision shapes, or gameplay interactions. The player and other objects can pass through them freely.

The library currently includes:

- `fossilBall` — a solid ivory fossil skull with two oversized empty eye sockets, a separate jaw and teeth, comically tiny arm and leg bones, and a small knight's sword tucked into one hand.
- `fossilDragon` — a solid bone-white prehistoric dragon skeleton: individual vertebrae, short paired ribs, tiny stick-bone legs, a two-socket skull, and open skeletal wings.
- `hazardSign` — a crooked roadside warning sign with a chunky exclamation mark and weathered details.
- `acidLeagueSignTall` — the Acid League's acid-green crown-and-drips emblem on a bolted metal plaque with a tall steel post.
- `acidLeagueSignShort` — the same metal plaque and emblem on a shorter, squat post.

Example:

```json
{
  "foregroundDecorations": [
    { "id": "fossil-ball-below-ground", "type": "fossilBall", "x": 2100, "y": 985, "scale": 0.35, "opacity": 0.7 },
    { "id": "ancient-dragon-below-pyramid", "type": "fossilDragon", "x": 2380, "y": 1020, "scale": 0.92, "opacity": 0.7 },
    { "id": "crooked-hazard-sign", "type": "hazardSign", "x": 3100, "y": 880, "scale": 0.4, "opacity": 0.93, "rotation": -9 },
    { "id": "acid-league-outpost-sign", "type": "acidLeagueSignTall", "x": 3400, "y": 880 },
    { "id": "acid-league-road-sign", "type": "acidLeagueSignShort", "x": 3650, "y": 880 }
  ]
}
```

Coordinates are world pixels. Fossil objects use their visual centre as the anchor; `hazardSign`, `acidLeagueSignTall`, and `acidLeagueSignShort` use the bottom of their post as the anchor. The two Acid League sign variants share the same metal plaque and crown-with-acid-drops emblem; only the post height changes. `scale` is uniform (0.25–3, default 1), `opacity` is configurable from 0.08 to 1 (fossils and Acid League signs default to 1; the warning sign defaults to 0.94), and `rotation` is an optional visual tilt in degrees. Place the fossils within the ground thickness so they read as exposed archaeological finds; place signs on the road as needed. The Physics Sandbox places the smaller ball skull at x=2100/y=985, the winged dragon skeleton beneath the brick pyramid at x=2380/y=1020, and a crooked warning sign at x=3100/y=880. The dragon wings sweep backward and upward, clear of its head; its separate lower jaw is spaced below the cranium and muzzle.

## Duplicating objects in the level editor

With the Select tool active, right-click any placed object on the canvas and choose **Duplicate**. The editor creates a copy with a unique ID and searches nearby positions for an in-bounds placement that does not overlap peer objects. Composite objects such as moving-platform switches and rockets have all nested coordinates translated together. The existing `Ctrl+D` / `Cmd+D` shortcut performs the same action for the currently selected object; duplication is also undoable with `Ctrl+Z` / `Cmd+Z`.

## Main-menu wordmark

The main-menu `BALL MOMENTUM` wordmark uses two centred lines and replaces the `O` in `MOMENTUM` with an inline Smiley. The Smiley matches the in-game ball palette and facial proportions; its pupils gently look around and its smile subtly moves. Both animations respect `prefers-reduced-motion`.

## Source paths

- Editor entry point: `editor.html`.
- Editor implementation: `src/editor/` and `src/ui/DeveloperPanel.ts`.
- Shared level types and validation: `src/level/LevelTypes.ts`, `src/level/LevelSchema.ts`, `src/level/LevelValidator.ts`.
