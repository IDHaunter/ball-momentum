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

Open the local URL printed by Vite. The main-menu `BALL MOMENTUM` wordmark uses two centered lines and replaces the `O` in `MOMENTUM` with an inline Smiley matching the in-game ball palette and facial proportions. Its pupils gently look around and its smile subtly moves; both animations respect `prefers-reduced-motion`.

## Validation

```bash
npm run typecheck
npm run test
npm run build
npm run test:e2e
```

Playwright browser tests require the Chromium browser to be installed (`npx playwright install chromium`).

## Movable blocks

A rectangular solid can be released by a sufficiently strong side impact. The box remains fixed until the ball reaches its configured normal-impact energy threshold; then it becomes a dynamic Matter body and can be pushed, rotate, collide with terrain, and fall below the level kill plane. Landing on its top does not release it.

Example level definition:

```json
{
  "id": "pushable-crate",
  "type": "box",
  "x": 1530,
  "y": 830,
  "width": 70,
  "height": 50,
  "material": "stone",
  "movable": {
    "mass": 4,
    "minimumImpactEnergy": 32000
  }
}
```

`minimumImpactEnergy` is measured as `0.5 * ballMass * normalImpactSpeed²`; glancing impacts therefore transfer less energy than direct side hits. The material supplies friction and restitution. Movable boxes cannot also be glass breakables.

## Rolling objects

Levels can define passive dynamic round bodies in a top-level `rollingObjects` array. They are active immediately, respond to gravity, roll with angular motion, and collide with terrain, the player, movable crates, bombs, enemies, and other rolling objects. Player contacts use the rolling body's linear and angular velocity at the contact point: side impacts rebound relative to the moving stone, while its upper arc acts as a jumpable support and can produce one controlled hop on a firm landing. `appearance` currently supports `stone` and `snow`; it changes only the canvas texture, while the same circular Matter body and physics parameters are used for both. A sufficiently energetic impact against breakable glass uses the rolling object's own mass and incoming speed along the collision normal, then removes the glass and lets the object continue with the configured velocity retention.

```json
{
  "rollingObjects": [
    {
      "id": "rolling-stone",
      "x": 9122,
      "y": 722,
      "radius": 38,
      "mass": 7.5,
      "appearance": "stone",
      "friction": 0.56,
      "restitution": 0.08
    }
  ]
}
```

`radius` is in pixels and `mass` is a Matter mass value. `friction` and `restitution` are optional contact properties. Objects are removed when they fall below the level kill plane. The Physics Sandbox's final section includes a stone ramp and a breakable glass wall to test rolling momentum and glass impacts.

## Time bombs

Levels can define timed bombs in a top-level `bombs` array. Bombs are activated by the player ball or autonomous bots, can be pushed during their countdown, and apply a quadratic radial blast to dynamic objects and breakable glass. See `TIME_BOMB_FEATURE.md` for the JSON fields and physics model.

## Party poppers

Levels can place small one-shot party poppers in a top-level `partyPoppers` array. Touching one immediately launches the player upward and adds horizontal speed in the current travel direction. Unlike the poop boost, the popper does not multiply spin; unlike a bomb, it does not apply a radial physics blast. Its visual burst sends a dense fan of colorful paper ribbons and confetti across a wider area. Both poppers and poop pickups support an optional JSON `message` caption; when omitted (or left blank), no floating text is shown.

```json
{
  "partyPoppers": [
    {
      "id": "party-popper-a",
      "x": 790,
      "y": 681,
      "radius": 19,
      "upwardLaunchSpeed": 700,
      "forwardBoost": 240,
      "message": "Yay!"
    }
  ]
}
```

`x`/`y` and `radius` use the same placement convention as poop pickups. `upwardLaunchSpeed` is the minimum upward player speed in px/s; the popper always sends the ball upward, including if it was falling. `forwardBoost` is an additional horizontal speed in px/s, applied to the right or left according to the ball's current movement direction (or its last horizontal input when nearly stationary). Both values are configurable per instance. The optional `message` field (up to 80 characters) displays a short floating comic caption when the popper bursts. If it is omitted or blank, only the visual burst is shown. The Physics Sandbox contains three poppers on separate platforms, including both captioned and silent examples.

## Collectible resources: likes and helium balloons

Levels can define physics-driven resources in a top-level `collectibles` array. Use `type: "like"` for the yellow thumbs-up and `type: "heliumBalloon"` for the helium balloon with its visible stabilising string and `He` mark:

```json
{
  "collectibles": [
    { "id": "like-a", "type": "like", "x": 420, "y": 560 },
    { "id": "helium-a", "type": "heliumBalloon", "x": 700, "y": 480 },
    { "id": "helium-b", "type": "heliumBalloon", "x": 920, "y": 420, "color": "#F06B8F", "movementRadius": 44 }
  ]
}
```

Both resources are real Matter bodies with shared global physics constants per type. Likes now use a slightly increased default mass (0.075) so their collisions transfer a more noticeable impulse to the player while remaining much lighter than the player ball. They hover without falling until the player first touches them; from that impact they become fully gravity-driven for the 500 ms interaction window. Mass, physical radius and the interaction window are not configurable per instance. Helium balloons gently wander around their authored position using smooth, non-patrolling waypoint changes inside a circular movement area. The default movement radius is 32 px; `movementRadius` can override it per balloon (0 disables idle drift). Omitted `color` uses the default blue `#55C9EF`; custom balloon colours use six-digit `#RRGGBB` values and tint the vector-rendered envelope, shading, outline and knot. Likes briefly pop slightly larger and emit a small visual impact burst when hit. Initial placement validation includes the balloon's full movement radius and string clearance, so its idle movement area remains free of level solids. On the first collision with the player, each resource remains fully physical for 500 ms, so it can rebound from the ball and level surfaces. Likes use a higher restitution; balloons rebound less and have an angular restoring/damping response that behaves like a keel, keeping the balloon approximately upright without locking its rotation.

After the 500 ms interaction window, the Matter body is removed. The visual becomes translucent, ignores level geometry and flies to its matching HUD counter. The count increments when the ghost reaches the counter. Counts are level-local and reset when a level is restarted or changed. The Physics Sandbox contains five of each resource, spread across several open areas for testing.

## Paired lever switches and moving platforms

Levels can define a `platformSwitches` array. Each entry is one paired mechanism: it always creates both a physical lever and its moving platform, so neither can be configured independently. The lever shaft is a solid collider, so the ball rebounds from it instead of passing through a sensor. A sufficiently fast rightward impact from the left switches the lever ON and starts the platform; a sufficiently fast leftward impact from the right switches it OFF and stops the platform at its current position. Direction is read from the ball velocity immediately before collision resolution. Weak and mostly vertical impacts are ignored. The lever shows a green/red state lamp and tilts to match its state; its physical and visual rod length can be configured with `lever.height` (24–100 px, default 48).

The platform follows its `points` array at a constant configured speed, loops back to the first point, and can be stopped anywhere along the route. Its chassis and animated rocket exhaust stay consistent; `surface` changes only the top treatment (`stone`, `glass`, `metal`, or `grass`). Example:

```json
{
  "platformSwitches": [
    {
      "id": "rocket-bridge",
      "lever": {
        "x": 7550,
        "y": 760,
        "height": 52,
        "minimumImpactSpeed": 245,
        "initialState": "off"
      },
      "platform": {
        "width": 170,
        "surface": "metal",
        "speed": 155,
        "points": [
          { "x": 7900, "y": 880 },
          { "x": 8205, "y": 880 }
        ]
      }
    }
  ]
}
```

`minimumImpactSpeed` is measured in px/s from the ball's incoming horizontal velocity. `height` controls the lever shaft length in pixels. `speed` is the platform travel speed in px/s. Each path point is the centre of the platform, and the platform height is fixed by the renderer/physics implementation.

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

Example:

```json
{
  "backgroundDecorations": [
    { "id": "pine-west", "type": "pineTree", "x": 220, "y": 700, "scale": 0.9, "opacity": 0.34 },
    { "id": "odd-house", "type": "weirdHouse", "x": 820, "y": 700, "palette": "autumn" },
    { "id": "planet", "type": "planet", "x": 1450, "y": 230, "scale": 0.8, "palette": "alien" },
    { "id": "stars", "type": "starCluster", "x": 1710, "y": 260 },
    { "id": "meteor-shower", "type": "meteorShower", "x": 2050, "y": 520, "scale": 0.8, "opacity": 0.34 },
    { "id": "snowman", "type": "snowman", "x": 2280, "y": 700, "scale": 0.8, "opacity": 0.36 }
  ]
}
```

`x`/`y` are world pixels. Trees, houses, and snowmen use a bottom-centre ground anchor; planets, star clusters, and meteor shower zones use their visual centre. A meteor shower zone spans roughly 560 × 340 px at scale 1; four small star-headed meteors use separate descending diagonal paths, linear movement and long staggered repeat delays, so the sky stays quiet between brief groups. Each meteor and its trail are fully hidden while waiting. During flight, a subdued smoky tail ripples gently at steady opacity while only the star head brightens quadratically, briefly flares, and burns out quickly without slowing down. Keep zones inside the camera's visible sky band; avoid placing them too close to the world top when the camera follows a ground-level player. Meteors and their child graphics start fully transparent and remain invisible throughout their staggered idle delays. During a pass, the dim smoke-like tail keeps a steady opacity while softly wavering; only the star head brightens on a quadratic curve, flares briefly, and burns out almost immediately. All of this remains modulated by the parent zone opacity; use a moderate group opacity (around 0.3–0.4) to keep the shower visible without overpowering the background. `scale` is uniform (0.25–3, default 1), `opacity` is capped at 0.7 (default 0.32) to keep scenery subdued, `rotation` is an optional visual tilt in degrees, and `palette` can be `forest`, `autumn`, or `alien`. The gentle idle animation and player-following eye motion respect the game's Reduced Motion preference. The Physics Sandbox contains examples of all seven library items across its course. Existing `decorations` remain available for foreground labels and simple generic markers; use `backgroundDecorations` for atmospheric scenery behind gameplay, and `foregroundDecorations` for visual-only vector props that must appear above the world objects.

## Visual level editor

The project includes a standalone visual level editor that works with the game's existing level JSON format. It shares the level schema, gameplay validator, procedural surface texture generator, and exact terrain border painter with the game. The editor does not introduce a second level format.

### Run the editor

```bash
npm install
npm run editor
```

Open `http://localhost:5173/editor.html` if the browser does not open automatically. To use the normal Vite development server and open the editor manually, run `npm run dev` and visit `/editor.html`. The editor is also included in the production build as `editor.html`.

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
- Direct writing into the project folder is enabled by the local Vite development server (`npm run editor`). In a static build or preview without this local API, Save JSON downloads a copy and warns that the project file was not updated.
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

The first campaign level is `public/levels/level-001.json`. Campaign levels use three-digit IDs (`level-001.json` through `level-999.json`), while `public/levels/physics-sandbox.json` remains a separate free-play mode. The game's normal entry point is still `index.html`; the editor runs separately at `editor.html`.

## Editing levels directly

Levels can still be edited manually in `public/levels/`. The browser validates each file before building collision bodies. Reload the game after changing a level.

## Octopus statues

Levels can define stationary Liberty-inspired octopus mascots in a top-level `statues` array. The compact mascot has a large round smiley head, a chunky purple punk mohawk over a gold circlet, six lower tentacles that fan out like a robe, a raised tentacle holding a brass torch, and a bold standalone thumb silhouette on the other side. Before activation, the torch releases a few soft animated smoke wisps; once the statue is activated, the smoke immediately gives way to the same layered orange, gold and pale-hot flame inspired by the checkpoint lantern, which then flickers gently. The gesture is a horizontal, messaging-app-style fist extending away from the head: its gold cuff attaches at the head-side wrist, while the thumb points vertically. Before activation the octopus has a sad face and a clearly visible thumbs-down. After the first player-ball collision, the same compact fist remains in place and flips only by vertical mirroring (rather than rotating) into a thumbs-up, while the face becomes a closed crescent smile with two small teeth over 720 ms. The hand uses the octopus's patina palette with a gold wrist cuff so the gesture remains readable at gameplay scale. Its face is rendered on a lightweight independent layer: pupils gently glance around and the eyes blink periodically, while all cheek blush marks are omitted. Further contacts do not reactivate it. The six lower tentacles sway slowly and independently of activation, while Reduced Motion freezes their motion and the smoke/flame animation. A tiny round, goofy bird sits on the plinth beneath the tentacles; it has no physics body or collision of its own and flaps away on the first player-ball contact, then disappears. The lower central part of the tentacle collision shape is open around the bird, while the upper mantle, narrow outer tentacle tips, plinth, head, fist and wrist remain solid. Reduced Motion hides the bird immediately on activation. The physical body uses a compound contour rather than a broad rectangle, avoiding contacts in empty corners and leaving the bird's perch free of hidden collision geometry.

```json
{
  "statues": [
    { "id": "liberty-statue-a", "x": 8405, "y": 930 },
    { "id": "liberty-statue-b", "x": 8610, "y": 930 }
  ]
}
```

`x` is the statue centre and `y` is the ground/base position, both in world pixels. A level with statues shows a compact `🗽 completed / total` HUD counter. The goal portal remains locked until every configured statue has been activated and every configured rocket has launched; entering it early displays all remaining requirements on the portal and in the HUD. Levels without statues or rockets retain their previous completion behavior. The Physics Sandbox contains two statues immediately before its final rocky section.

The same statue-style progress counter also accepts optional `rescueCages` objectives. A rescue cage is seven independent static rectangle colliders that follow each visible frame beam, with a configurable `destructionImpactEnergy` threshold. Only a direct player-ball impact with sufficient normal energy breaks it; weak taps and glancing contacts leave it intact. The cage contains a non-physical sad smiley prisoner wearing round glasses, seated on the wooden floor, and a small torch beside it smokes until the cage breaks. Its collision outline uses separate static bodies for the complete outer frame, both front vertical slats, and the upper crossbar. The front openings are narrower than the player ball, preventing it from rolling through the cage into the captive. On release the torch lights, broken planks collapse into a small persistent pile beside it, and the captive changes to a happy expression, starts a little propeller, and climbs in a broad zigzag for about 2.75 seconds. It travels roughly 1320 world pixels upward, remains visible until it has passed above the world, then fades smoothly during the final part of the ascent. Breaking a cage counts exactly like touching an octopus statue, so both types contribute to the same `🗽 completed / total` counter and portal requirement.

```json
{
  "rescueCages": [
    { "id": "nerd-cage", "x": 8640, "y": 930, "destructionImpactEnergy": 36000 }
  ]
}
```

`x` is the cage centre and `y` is its ground/base position. `destructionImpactEnergy` uses the normal player-ball impact energy formula `0.5 * ballMass * normalImpactSpeed²`. The Physics Sandbox now contains two octopus statues and one rescue cage, for three total statue-style rescue objectives.

## Helium-powered rockets

A level can add one or more launchable rockets through the optional top-level `rockets` array. Each rocket is a static physical obstacle with a separate rounded red mushroom button on a brushed-metal podium. Its helium cost is shown on an integrated badge on the rocket body and on a separate planted sign showing a balloon icon and `×N`; the sign can be positioned independently in JSON. A small balloon passenger is visible through the large translucent cockpit window. The player must land on the button from above with a deliberate downward impact; touching the rocket or the side of the button does not activate it.

```json
{
  "rockets": [
    {
      "id": "rocket-a",
      "x": 4200,
      "y": 880,
      "requiredHelium": 3,
      "button": { "x": 4080, "y": 844 },
      "heliumSign": { "x": 3995, "y": 880 },
      "insufficientHeliumMessage": "NEED MORE BALLOONS!"
    }
  ]
}
```

The rocket hull collision follows the complete visible silhouette: nose, main cabin, engine base, and both side fins use independently centred static collision shapes. All hull sections are removed together when the rocket launches; the launch podium remains solid.

`x` is the rocket centre and `y` is its ground/base position. `requiredHelium` is the number of helium balloons consumed by a successful launch. Optional `heliumSign.x` is the sign centre and `heliumSign.y` is the point where its stake meets the ground; if omitted, the sign is placed beside the button on the side away from the rocket. If the player has too few balloons, the rocket button briefly flashes and displays `insufficientHeliumMessage`; this optional JSON string is limited to 80 characters and defaults to `NEED MORE BALLOONS!`. The warning fades automatically, and the rocket remains available to try again. On a successful launch, the required balloons are deducted from the resource counter and a short balloon-spend animation plays. `button.x` is the button centre and `button.y` is its top surface; the podium bottom should meet the level floor. Every configured rocket must be launched and every configured statue activated before a goal portal can complete the level. Levels without rockets keep their previous objective behavior. The Physics Sandbox includes a rocket with a cost of three helium balloons and five helium balloon pickups to collect along the course.

## Checkpoints

Checkpoint triggers remain non-physical sensor volumes. Their visual marker is a slim brushed-metal lamp post with a borderless, radially shaded glass globe and floating `Z` marks. If a checkpoint sensor overlaps the configured level spawn point, that checkpoint is activated immediately and becomes the initial respawn point; levels without a checkpoint at spawn keep the free-air initial spawn. Player materialisation takes about one second: an active checkpoint lantern sends a short electrical arc into the player, while an unanchored spawn forms locally around the ball. The player body is held still and ignores input until the reveal finishes. The same lantern-to-player effect is used on checkpoint respawns. Reaching one wakes the bulb, opens its face into dark sunglasses, and turns on a broad, feather-soft amber light pool that gently flickers without visible concentric rings. The active checkpoint remains the respawn location after death. Checkpoint placement and respawn coordinates are configured with the usual `triggers` entry (`type: "checkpoint"`, `x`, `y`, `width`, `height`, `respawnX`, and `respawnY`). The lamp is decorative only and does not push or stop the player. Reduced Motion keeps the bulb and ambient glow steadily lit without the continuous animation.

## Surface borders

Boxes and polygons can customize each visible edge independently from their physics material and interior texture. Boxes use `borders: { top, right, bottom, left }`; polygons use a `borders` array with zero-based `{ edge, style }` entries. Built-in styles are `default`, `none`, `grass`, `pavers`, `stone`, `metal`, `ice`, `glass`, `brick`, `wood`, and `spikes`. The `glass` style uses a quiet, translucent graphite blue-grey rim that blends into the glass facets, with sparse soft oval reflections; unlike `ice`, it does not add snow, crystal chunks, or bright diagonal strokes. Most border styles are visual-only and do not change collision geometry or material physics. `spikes` is the intentional exception: it draws raised teeth and creates matching triangular sensor volumes (default height 28 px). Only contact with the protruding spike volume is lethal; touching the underlying solid outside those triangles is safe. The player respawns at the active checkpoint, while enemy characters are removed. Spring-enabled edges are rendered on top as wide black-and-yellow hazard tape. See `SURFACE_BORDERS.md` for examples and the complete style reference.

## Physics tuning

Defaults live in `src/config/physics.defaults.ts`. Use `?debug=1` or press F3 while playing to open the developer panel. Runtime tuning is temporary and does not modify source files.

## Breakable glass

The Physics Sandbox includes a vertical glass wall, an angled glass triangle, and a two-piece glass stack. Each breakable solid uses a per-shape energy threshold and can override the velocity retained by the ball after piercing:

```json
{
  "material": "glass",
  "breakable": { "thresholdEnergy": 140000, "velocityRetention": 0.72 }
}
```

Impact energy is evaluated from the velocity component perpendicular to the contact face: `0.5 * ballMass * normalImpactSpeed^2`. This makes direct hits more effective than glancing hits at the same overall speed. A failed break leaves the glass intact; a successful break removes its collider and plays a shard animation. Stacked breakable glass pieces resting on a broken lower piece shatter as a cascade. Shards are cosmetic effects, not separate physics bodies; the current cascade tracks breakable glass pieces rather than arbitrary non-breakable rigid bodies.

- Vertical wall impacts reverse both horizontal movement and the ball's angular spin.
- A jump landing produces up to three damped follow-up hops, with each hop smaller than the previous one. Rebounds follow the contacted surface normal, including slopes.
- Glass solids can be marked with `breakable: { thresholdEnergy, velocityRetention }` in level JSON. The impact check uses the square of the velocity component perpendicular to the contacted face, so glancing hits are harder to break than direct hits. Breakable glass stacks cascade when their lower support is destroyed.

## Architecture boundaries

- Input adapters produce `PlayerAction` values only.
- Ball gameplay code depends on `IPhysicsWorld` / `IPhysicsBody`, never Matter classes.
- `MatterPhysicsWorld` and `MatterPhysicsBody` contain all Phaser Matter calls and velocity-unit conversion.
- Level-specific geometry is JSON, not Scene code.
- Physics advances at a fixed 60 Hz independent of rendering cadence.

The web build is intentionally platform-neutral and can later be wrapped with Capacitor without creating a second gameplay implementation.

## Spring surfaces

Any non-glass terrain solid can expose one or more spring surfaces. A spring surface launches the ball along that surface's outward normal while preserving most of its tangential velocity. The configured `impulse` is a fixed outgoing normal speed in pixels per second, not an additive velocity delta; repeated contacts therefore reproduce the same launch energy rather than compounding it.

For boxes, use `side` values `top`, `right`, `bottom`, or `left`. For polygons, `edge` is the zero-based index of the first vertex of the edge (`vertices[edge]` to `vertices[(edge + 1) % vertices.length]`). Each assignment requires a positive `impulse` value up to 3000 px/s. A spring fires once when the ball acquires a new contact with that face; it is armed again after separation. The impulse sets a fixed outgoing normal speed, so repeated contacts do not accumulate more normal energy. Most tangential velocity is preserved. Horizontal spring faces preserve the ball's spin; vertical and inclined spring faces reverse spin using the same retention coefficient as ordinary wall impacts.

```json
{
  "id": "spring-platform",
  "type": "box",
  "x": 600,
  "y": 700,
  "width": 220,
  "height": 80,
  "material": "normal",
  "springSurfaces": [
    { "side": "top", "impulse": 650 },
    { "side": "right", "impulse": 420 }
  ]
}
```

Polygon example:

```json
{
  "id": "spring-ramp",
  "type": "polygon",
  "vertices": [[900, 700], [1050, 620], [1200, 700]],
  "material": "rubber",
  "springSurfaces": [{ "edge": 0, "impulse": 560 }]
}
```

Glass solids ignore `springSurfaces` even if the property is present. Their breakable behavior remains unchanged. The Physics Sandbox includes spring-enabled box sides, polygon slopes, and a horizontal spring floor for testing.

## Movable blocks

A box can be configured as a movable block. It starts as a fixed obstacle and is released by a sufficiently energetic side impact from the ball. A hit from above is treated as an ordinary landing and does not release it.

```json
{
  "id": "pushable-crate",
  "type": "box",
  "x": 1530,
  "y": 830,
  "width": 70,
  "height": 50,
  "material": "stone",
  "movable": {
    "mass": 4,
    "minimumImpactEnergy": 32000
  }
}
```

`mass` is the block's Matter mass; the ball-to-block collision transfers momentum according to both masses and the material restitution. `minimumImpactEnergy` is the minimum normal impact energy required to release the block, calculated as `0.5 * ballMass * normalImpactSpeed^2`. This makes glancing hits less effective than direct side hits. The selected material controls friction after the block starts moving. Once released, it can be pushed again by further collisions and it falls under gravity; blocks are removed after their centre passes the level's `world.killPlaneY`. A movable box cannot use glass, also be breakable, or define spring surfaces; these behaviors are intentionally configured independently.

The Physics Sandbox includes a teal, arrow-marked crate before a 150 px pit. Push it sideways repeatedly to move it toward the gap. Landing on its top does not release it; a sufficiently strong side impact does.

## Ball skins

Open **Settings** from the main menu to choose a ball appearance. The built-in skins are Happy face, Football, Basketball, Googly eye, and Tiny alien. The selected skin is stored with the player's local preferences and restored on the next visit. Existing saves that do not contain a `ballSkin` preference automatically use the Happy face skin. The Happy face skin has procedural eye glances, offset double-blinks, expressive eyebrows, a gently changing grin, and pulsing cheek blush. Its facial animation follows the rolling ball and pauses when **Reduce motion** is enabled.

## Autonomous patrol bots

Levels can define up to 24 autonomous rolling bots in the optional top-level `bots` array. Each bot is a dynamic circular Matter body with its own mass, radius, horizontal patrol speed, initial direction, restitution, and friction. Bots collide physically with the player ball, terrain, movable blocks, and other bots. They do not consume player input or ordinary level triggers; poop speed-and-spin pickups are a special collectible that can boost either the player or a bot.

```json
{
  "bots": [
    {
      "id": "patrol-bot-a",
      "x": 1687,
      "y": 736,
      "radius": 14,
      "mass": 1.15,
      "speed": 125,
      "direction": 1,
      "restitution": 0.82,
      "friction": 0.015
    }
  ]
}
```

`speed` is in pixels per second; `mass` is the Matter body mass. `direction` is `1` (right) or `-1` (left). If `patrolRange: { minX, maxX }` is present, the bot reverses at those horizontal limits. Otherwise, it detects the supporting terrain ahead and reverses before walking off a platform; horizontal collisions with walls also make it turn around. Two bots turn away from one another on contact. A player-ball collision is resolved by Matter using both bodies' masses and restitution; the bot briefly preserves its physical separation velocity before resuming patrol in the direction it was pushed. Bots fall naturally into pits and are removed after crossing `world.killPlaneY`.

The Physics Sandbox includes a small island over a pit with two differently weighted patrol bots, useful for testing edge turnaround, bot-to-bot contact, and player-to-bot impacts.

## In-game settings and safe return to menu

Settings are available from the main menu, the pause menu, and the level-complete panel. Opening Settings while playing keeps the game paused; saving or closing Settings returns to the menu it was opened from, so the current level, player position, checkpoint, and physics state are preserved. Choosing Main menu opens a confirmation dialog. Confirming discards the current run and clears level geometry, physics bodies, bots, movable blocks, ball visuals, and transient effects before showing the main menu. Previously completed level records and saved preferences are retained.

## Surface textures

Level solids can optionally define a procedural `texture` independently of their physics `material`. See [`SURFACE_TEXTURES.md`](./SURFACE_TEXTURES.md) for the built-in catalog, per-solid options (`density`, `opacity`, `seed`), and JSON examples. Textures are CanvasTexture overlays clipped to each box or polygon; the movable-block overlay follows its physics body.

## Poop speed-and-spin pickups

Levels can define optional one-shot cartoon poop collectibles in the top-level `poopPickups` array. The character body stays still while its oversized pupils glance around independently; the old floating motion and decorative yellow sparkle are intentionally absent. When the player ball or an autonomous rolling bot touches one, the pickup disappears in a sticky splat: small brown droplets flick outward, stretch into drips, run down briefly, and fade. The touching character's linear speed and axial spin are multiplied by the configured percentages. For bots, the boosted patrol speed is retained by their patrol controller, so it is not overwritten on the next physics step. If a character is moving but has almost no spin at collection time, the pickup seeds a gentle rolling spin before applying the spin multiplier. Each pickup is one-shot and can be collected by only one character; whichever arrives first consumes it.

```json
{
  "poopPickups": [
    {
      "id": "sandbox-poop-boost",
      "x": 4050,
      "y": 861,
      "radius": 19,
      "speedBoostPercent": 25,
      "spinBoostPercent": 45,
      "message": "Oops!"
    }
  ]
}
```

`x` and `y` are the center coordinates of the pickup sensor. Its lower edge (`y + radius`) is treated as the surface contact line, and the visual character is bottom-aligned to that line. To place a pickup on a horizontal surface at `surfaceY`, set `y` to `surfaceY - radius`. `radius` controls the square sensor bounds and scales the character proportionally. `speedBoostPercent` accepts 0–200 and `spinBoostPercent` accepts 0–300. The optional `message` field (up to 80 characters) displays a floating comic caption when collected; when omitted or blank, no text appears. Pickups are collected once and reset when the level is restarted. The Physics Sandbox includes both captioned and silent examples.

## Flying bird guardians

Levels may define flying birds in the optional `birds` array. Each bird patrols a horizontal segment at its initial `y` coordinate, turns around at the configured ends or when terrain blocks its forward corridor, and keeps its patrol altitude while flying.

```json
{
  "id": "nest-guardian",
  "x": 1910,
  "y": 478,
  "radius": 18,
  "mass": 1.35,
  "patrolSpeed": 95,
  "attackSpeed": 260,
  "aggressive": true,
  "detectionRadius": 135,
  "attackImpulse": 150,
  "direction": 1,
  "patrolRange": { "minX": 1760, "maxX": 2060 }
}
```

`patrolRange` and the bird's `y` coordinate define a horizontal patrol line. `detectionRadius` expands that line into a protected rectangle (the patrol interval extended by the radius at each end and vertically by the same radius) and is also the bird's local detection distance. Set `aggressive: true` to enable guarding; passive birds simply patrol and still behave as physical bodies. An aggressive bird attacks only while the ball is both inside this rectangle and within `detectionRadius` of the bird. It flies to an intercept point on the inner side of the ball so an impact sends the ball toward the nearer horizontal end of the patrol lane (rather than into the nest platform).

The Matter body uses the configured `mass`; ordinary patrol collisions transfer momentum through the physics solver. On an attack hit, `attackImpulse` adds a configurable equal-and-opposite impulse to the ball and bird. The bird is briefly allowed to recoil, then resumes its patrol and returns toward its original flight line. `attackImpulse` is expressed as mass × px/s and may be zero to disable the extra attack impulse while retaining the physical collision.

Bird guardians use a procedural cartoon renderer rather than a platform-dependent emoji. Their rounded teal-and-gold bodies, oversized googly eyes, beak, crest, feet and two independently flapping feathered wings are redrawn on each fixed physics step. Wing cadence increases during an attack, while the bird leans forward and opens its beak.

A bird/ball collision emits a deterministic, short-lived burst of colored feathers. Each feather has its own velocity, gravity, rotation and fade-out, and the particle layer is disposed with the bird. The circular Matter body, patrol behavior, attack detection and configured impulse are unchanged by this visual upgrade.

## Green vomit enemies

Levels may define optional `vomitEnemies` entries. A green enemy is a dynamic, pushable circular body. When the main ball enters its detection radius, it emits an immediate outward pulse, then repeats at `pulseIntervalSeconds` while the ball remains in range. The pulse adds `pulseImpulse / ballMass` to the ball's velocity in the direction from the green enemy toward the ball. The velocity change is applied through the Phaser Matter GameObject setter so Matter synchronizes its previous-position state and preserves the impulse during integration. The gagging animation emits a deterministic cone of individual slime droplets; no continuous beam is drawn. The enemy can be knocked from its ledge and is removed after falling below the level kill plane. Its Sandbox radius matches the player smiley radius (18 px).

Example:

```json
{
  "id": "green-gremlin",
  "x": 6282,
  "y": 862,
  "radius": 18,
  "mass": 1.15,
  "detectionRadius": 245,
  "pulseImpulse": 170,
  "pulseIntervalSeconds": 0.88,
  "restitution": 0.16,
  "friction": 0.58
}
```

The Physics Sandbox includes a slime-guarded ledge beside a pit after the texture gallery. Try jumping past its repeated pulses, then push the gremlin into the gap.

## Radioactive hunter enemies

Levels may define optional `radiationEnemies` entries. A radioactive hunter is a dynamic circular enemy that patrols its platform, reverses at its configured `patrolRange`, at an unsupported edge, or when it collides with terrain or another solid body. When the main ball enters `detectionRadius`, the enemy activates: the radiation symbol flashes, its core pulses, and a countdown appears in the center. Two animated snail-like eyestalks protrude from its top; their flexible stems sway, their pupils independently scan around, and they blink occasionally. The eyes remain upright even while the body rolls. Leaving the radius does not disarm it. When `fuseSeconds` expires, it detonates using the same quadratic radial energy falloff as a time bomb and can break nearby breakable terrain.

Each detonation spawns exactly six triangular fragments. They first scatter at `fragmentLaunchSpeed` (with a small random ±18% speed variation) across the half-space facing away from the surface the enemy was last touching. Their spawn positions are offset beyond the enemy's silhouette, so a grounded enemy does not create fragments inside the floor. After `fragmentArmingDelaySeconds`, each fragment simply points directly at the player's current position and travels at `fragmentSpeed`. There is no path planning or steering intelligence beyond this direct homing rule. A fragment that reaches the ball adds `fragmentHitImpulse / ballMass` to its velocity. Fragments disappear when they hit terrain or a movable body, when they hit the player, or when `fragmentLifetimeSeconds` expires. A short orange/yellow exhaust makes the shards read visually as tiny rockets. The enemy and fragment bodies are removed when the level is unloaded.

All speeds are in pixels per second. `explosionEnergy` and `fragmentHitImpulse` are impulse-like mass × px/s values; `explosionRadius` and `detectionRadius` are pixels. `patrolRange` is optional: without it, the enemy turns at platform edges and physical obstacles. `direction` accepts `1` (right) or `-1` (left).

Example:

```json
{
  "id": "radioactive-hunter",
  "x": 7140,
  "y": 862,
  "radius": 19,
  "mass": 1.25,
  "speed": 82,
  "direction": -1,
  "detectionRadius": 210,
  "fuseSeconds": 1.6,
  "explosionRadius": 250,
  "explosionEnergy": 175000,
  "fragmentRadius": 5,
  "fragmentLaunchSpeed": 205,
  "fragmentSpeed": 315,
  "fragmentArmingDelaySeconds": 0.24,
  "fragmentLifetimeSeconds": 2.3,
  "fragmentHitImpulse": 270,
  "restitution": 0.38,
  "friction": 0.045,
  "patrolRange": { "minX": 6990, "maxX": 7280 }
}
```

The Physics Sandbox includes a radioactive hunter on the ledge to the right of the spike wall. Approach its detection radius, then try to escape the six homing shards before their short lifetime expires.

## Patrol bot appearance

The red patrol bots in the Physics Sandbox use the same 18 px radius as the default player smiley and are positioned so their lower edge rests on the patrol island. Their oversized eyes retain the manic pupils; the mouth follows its own lower-face track instead of orbiting with the eyes as the body rolls. The circular body outline is a restrained 1.1 px dark burgundy stroke rather than a thick bright pink rim.

A substantial player impact (at least 260 px/s along the contact normal) now triggers a brief surprised expression: the eyes enlarge and the smile crossfades to an open O mouth for about 0.62 seconds. This applies to terrain, walls, springs, movable blocks, patrol bots, birds and green vomit enemies. Small contacts do not change the expression, and collision impacts no longer squash or stretch the player's body.

## Teleporting purple demons

Levels may define optional `demonEnemies`. A demon selects the nearest safe candidate relative to the player from upward-facing solid surfaces inside its `spawnArea`. Box tops and upward-facing polygon slopes are supported; subsequent choices avoid the previous location when possible. Surface edges marked `spikes` are never used as spawn locations. Candidate points are sampled with a radius margin so the circular body is fully supported by the selected surface. Keep the spawn region over static, intact platforms; movable and breakable solids are excluded because spawn positions are derived from level geometry when the level is built.

```json
{
  "demonEnemies": [
    {
      "id": "purple-devil",
      "spawnArea": { "minX": 6100, "minY": 700, "maxX": 6880, "maxY": 900 },
      "radius": 18,
      "mass": 1.35,
      "respawnIntervalSeconds": 3.8,
      "telegraphSeconds": 1.0,
      "attackDelaySeconds": 0.5,
      "activeSeconds": 4.0,
      "attackRadius": 270,
      "lightningImpulse": 235,
      "collisionImpulse": 520,
      "restitution": 0.14,
      "friction": 0.48
    }
  ]
}
```

Before each appearance, jagged teleport lightning marks the selected location for `telegraphSeconds`. The location is checked against the player's current position: the demon will not materialize within the combined body radii plus a small safety margin. If every configured point is occupied, it waits and retries until the player moves away; if the player rolls into the marked point during the warning, the marker relocates and the full warning period starts again. The demon then materializes as a dynamic Matter circle, waits `attackDelaySeconds`, and keeps the zap armed until the clear gap between the ball and demon circles is within `attackRadius` (the check includes both collision radii); it then zaps the ball exactly once. `lightningImpulse` controls the added player momentum; `collisionImpulse` (default 520, in mass × px/s) controls the equal-and-opposite knockback applied to the ball and demon on physical contact, with a bright branching electrical burst at the contact point; set it to 0 to disable the extra collision knockback while keeping the visual burst. The value can be tuned per demon in the level JSON; each body receives a velocity change based on its own mass. The ranged `lightningImpulse` is converted using the player's mass. The strike still produces a deterministic knockback when the ball and demon centers coincide, rather than silently dropping the impulse. Unless physically disrupted, the demon remains visible and physical for `activeSeconds` (4 seconds by default), then vanishes and waits `respawnIntervalSeconds` before choosing another surface point. A meaningful physical impact by a character disrupts the teleport cycle and leaves the demon as a normal pushable body, so it can be knocked into pits or onto spikes; the pending zap remains armed during the active window and is not cancelled by the ram. The enemy is also removed when it crosses `world.killPlaneY`. Its horns, bat wings, trident and expression are procedural Phaser graphics in a standalone world-space display object, separate from the invisible Matter Zone that owns the circular collision body. The body graphics are positioned directly from the current Matter body position each step, without depending on a nested Container. This keeps rendering visible when Matter switches the body between dormant/static and active/dynamic states. Teleport arcs and the zap are separate world-space graphics.


## Foreground decorations

Levels can define optional vector props in a top-level `foregroundDecorations` array. Unlike `backgroundDecorations`, these objects are drawn at a fixed foreground world depth above terrain, the player, enemies, pickups, and other world objects (but below screen-space UI). They are visual-only: they do not create Matter bodies, sensors, collision shapes, or gameplay interactions. The player and other objects can pass through them freely.

The library currently includes:

- `fossilBall` — a solid ivory fossil skull with two oversized empty eye sockets, a separate jaw and teeth, comically tiny arm and leg bones, and a small knight's sword tucked into one hand.
- `fossilDragon` — a solid bone-white prehistoric dragon skeleton: individual vertebrae, short paired ribs, tiny stick-bone legs, a two-socket skull, and open skeletal wings.
- `hazardSign` — a crooked roadside warning sign with a chunky exclamation mark and weathered details.

Example:

```json
{
  "foregroundDecorations": [
    { "id": "fossil-ball-below-ground", "type": "fossilBall", "x": 2100, "y": 985, "scale": 0.35, "opacity": 0.7 },
    { "id": "ancient-dragon-below-pyramid", "type": "fossilDragon", "x": 2380, "y": 1020, "scale": 0.92, "opacity": 0.7 },
    { "id": "crooked-hazard-sign", "type": "hazardSign", "x": 3100, "y": 880, "scale": 0.4, "opacity": 0.93, "rotation": -9 }
  ]
}
```

Coordinates are world pixels. Fossil objects use their visual centre as the anchor; `hazardSign` uses its pole base as the anchor. `scale` is uniform (0.25–3, default 1), `opacity` is configurable from 0.08 to 1 (fossils default to solid ivory at 1; the warning sign defaults to 0.94), and `rotation` is an optional visual tilt in degrees. Place the fossils within the ground thickness so they read as exposed archaeological finds; place signs on the road as needed. The Physics Sandbox places the smaller ball skull at x=2100/y=985, the winged dragon skeleton beneath the brick pyramid at x=2380/y=1020, and a crooked warning sign at x=3100/y=880. The dragon wings sweep backward and upward, clear of its head; its separate lower jaw is spaced below the cranium and muzzle.

## Napoleonic artillery cannons

Levels may define optional `artilleryCannons`. Each cannon is a dynamic, pushable single-wheel artillery carriage with a long, tapered Napoleonic barrel, reinforcing bands and an open muzzle. A large blinking periscope eye follows the player while staying upright above the wheel as it rolls, like a weighted matryoshka. The barrel traverses at a configurable angular speed; it waits until the barrel is nearly aligned, then solves the required launch impulse for that actual direction and fires a physical cannonball with a fixed launch velocity. The visible metal shell has a bright brass rim and a short animated, swirling smoke wake. The shell follows gravity and never changes its aim after launch. On impact with the player, terrain, crates or other collidable objects, the shell produces a brief outward burst of dust and small debris before disappearing; it is also removed when its lifetime or kill-plane limit is reached.

The wheel body can be pushed and rotated by the player, rolling stones and other movable objects. A sufficiently strong incoming impact (measured along the collision normal) breaks it into flying wooden and metal pieces. Spike sensors and the world kill plane also destroy it.

```json
{
  "artilleryCannons": [
    {
      "id": "napoleonic-cannon",
      "x": 5455,
      "y": 718,
      "mass": 12,
      "fireIntervalSeconds": 2.7,
      "aimSpeedRadiansPerSecond": 0.82,
      "projectileSpeed": 1050,
      "projectileRadius": 8,
      "projectileMass": 1.15,
      "maximumRange": 980,
      "maximumFlightTimeSeconds": 2.8,
      "destructionImpactEnergy": 270000,
      "restitution": 0.18,
      "friction": 0.64
    }
  ]
}
```

Coordinates are the wheel-body centre in world pixels. `fireIntervalSeconds` controls the firing cadence; `aimSpeedRadiansPerSecond` limits the barrel traverse speed (defaults to 0.82 rad/s), so fast-moving targets can outrun the cannon's aim; `projectileSpeed` is the maximum launch speed in pixels per second; the aiming solver calculates the required launch velocity (and therefore the needed impulse for the configured projectile mass) for each shot. `maximumRange` and `maximumFlightTimeSeconds` limit the aiming solver. `destructionImpactEnergy` is the critical normal impact energy; higher values make the cannon harder to break. `mass`, `restitution` and `friction` tune how it rolls and responds to impacts. The Physics Sandbox includes a cannon on the central surface-texture gallery.


## Slope interaction

The player can rebound from genuine impacts on inclined terrain using the surface normal, including shallow ramps and near-vertical faces. Ordinary rolling contact is not treated as a wall collision: slope rebounds require a meaningful inward normal speed (at least 14 px/s and 4% of total incoming speed), and do not receive the wall's minimum-outgoing kick. When the player is already grounded and moving uphill, the first ramp contact is treated as a transition onto the slope rather than a wall impact; the solver keeps the tangential motion and spin instead of kicking the ball back down. Grounded left/right input follows the ramp tangent, so steep ramps remain controllable instead of losing most of the input to the contact normal. Airborne impacts still rebound, including immediately after takeoff. Incline rebounds preserve the current spin; near-vertical wall impacts retain the dedicated wall response. Upward-facing slopes up to 85 degrees remain valid support surfaces. Jumps from slopes steeper than 40 degrees launch perpendicular to the surface; launch strength gradually falls with steepness, reaching 58% at 85 degrees. Flat-ground jumps retain their usual vertical direction.


# Campaign mode and chapters

The main menu separates **Start game** (Campaign Mode) from **Physics Sandbox**. Campaign Mode reads the build-generated `public/levels/manifest.json`; the sandbox is deliberately excluded from the campaign catalogue and never changes campaign completion or unlock state.

Campaign level files use matching three-digit filenames and IDs:

- `public/levels/level-001.json` … `public/levels/level-999.json`
- `public/levels/physics-sandbox.json` (standalone Sandbox)
- `public/levels/chapters.json` (chapter ranges and titles)
- `public/levels/manifest.json` (generated level catalogue; do not edit by hand)

The manifest is generated by `npm run generate:level-manifest` and automatically refreshed before development/build/editor commands. The numbered campaign files must be contiguous from `001`; a missing number is reported instead of silently creating a broken sequence. Each level must have an ID matching its filename and must belong to exactly one non-overlapping chapter range in `chapters.json`. To add a level in a new chapter, first add/update the chapter range in `chapters.json`, then create the next sequential `level-NNN.json` file. The editor's project-level API regenerates the manifest when numbered levels are saved.

Campaign progress is stored locally in the browser. The first level is available to a new player; completing a level unlocks the next one. Completed levels remain replayable, and replaying an earlier level does not remove later unlocks. The old `level-01` completion and best-time records migrate to `level-001`; sandbox completion is not saved as campaign progress.

Every playable level displays a live elapsed-time counter in the HUD. It advances with the game clock, pauses while the game is paused, includes time spent in respawn/retry sequences, and stops when the level is completed. Campaign completion records the fastest successful time and the highest Like count achieved on any successful run as separate personal-best metrics. The selection cards show both values where available (`BEST 1:02.3 · 👍 5`). Progress is now stored under `ball-momentum.progress.v3`; existing V1/V2 saves migrate automatically, retaining completed levels, best times, last-played level, and seen narratives. Existing saves do not have historical Like counts, so the Like record starts the first time a level is completed after this update.

## Narrative and comic content

Narrative is separate from physics JSON and is optional per level:

- `public/narrative/level-000.json` — the global six-panel intro, **A Little Light in the Belt**.
- `public/narrative/level-001.json` … `level-999.json` — optional mission comics for their matching campaign levels.
- `public/narrative/images/` — reserved for illustrated panel images when they are ready.

The current viewer uses original vector comic artwork keyed by each panel's `art` property, so the first ten stories work without external image assets. All panels are shown together as one scrollable comic page: two columns on desktop and one column on mobile. Narrative JSON contains the title and ordered panels, including visual descriptions, captions, and dialogue. A panel can use a built-in `art` key or an optional image path such as `images/level-001-01.webp`; the viewer falls back to the vector illustration if an image is unavailable. A missing story file never prevents a level from loading. The global intro is shown the first time Campaign Mode is entered; each mission comic is shown on that level's first launch. Both can be replayed through **Story** / **Mission story** controls, and the player can close a comic without starting the level.

The `signalAsteroid` background decoration renders a small settlement with an irregular mix of homes, pines, a watchtower, and rock outcrops around a reduced coastal lighthouse. The buildings are intentionally scattered between the upper rim and inner surface rather than arranged as a uniform perimeter ring. Its red beacon and radio-wave rings are animated; the entire decoration is visual-only and does not create physics bodies.

The supplied narrative source is preserved at `docs/THE_SMILEY_BELT_CHAPTER_1_SOURCE.md` for future story, art, and level-layout work.

## Chapter 1 — The First Spark of Goodwill

The first ten prototypes implement the supplied *The Smiley Belt* narrative brief using the existing gameplay object types only:

| Level | Title | Existing mechanics used |
|---:|---|---|
| 001 | First Momentum | Safe tutorial terrain, checkpoint, goal, optional Likes / helium |
| 002 | Red Signal Village | Red Patrols (`bots`), Gloopers (`vomitEnemies`), rescue cage, Likes |
| 003 | Nestline Pass | Territorial birds, lever and moving platform, optional collectibles |
| 004 | The Sourworks | Gloopers, Red Patrols, breakable glass, movable crate, industrial scenery |
| 005 | The Old Launchpad | Helium balloons, rocket with a three-balloon cost, party popper |
| 006 | Static Ridge | Existing purple teleporting demons (Zap Imps), Red Patrols, moving platform |
| 007 | The Beacon Garden | Two Liberty Beacons, rescue cage, Likes and helium |
| 008 | The Cannon Relay | Existing artillery cannons, movable cover, breakable glass, optional bomb |
| 009 | The Six-Shard Hunter | Existing radioactive hunter (General Rad), using its six-fragment behaviour |
| 010 | The Last Outpost | Red Patrols, Zap Imp, two beacons, rescue cages, four-helium rocket |

No new enemy physics classes, acid-pool mechanics, boss health system, bird capture, or enemy-death mechanics are introduced. The Acid King appears only as a comic/screen portrait in Chapter 1. Birds are territorial wildlife, Likes remain optional collectibles, and only helium fuels rockets.

Run the game with `npm run dev`. The visual level editor remains available separately with `npm run editor`.

### Signal asteroid background decoration

The background decoration library includes `signalAsteroid`, a non-physical floating asteroid with a small distress beacon. The rock uses muted semi-transparent vector shading and a tiny, deliberately whimsical settlement made from miniature houses and pine trees reused from the existing background-art library. The beacon lamp, glow, and radio-wave rings blink/pulse through the normal background-decoration tween system; standalone directional streaks are intentionally omitted. It can be placed in any level through `backgroundDecorations` and remains behind all gameplay objects. The Home Rock level uses it as the visual distress signal instead of the former generic circle markers.

Horizontal and vertical `decorations` lines may use a zero height or width respectively. Degenerate lines with both dimensions zero remain invalid; rectangles still require positive dimensions.


## Signal Asteroid village refinement

The Home Rock `signalAsteroid` background decoration uses a coastal lighthouse silhouette with a tapered stone tower and a compact lantern room. The lighthouse is rendered at 70% of its previous size while its footing remains anchored to the asteroid surface. The old mid-height crossbar/side arm has been removed. Seven miniature houses, four pine trees, and a small watchtower are scattered irregularly across the upper half of the rock to make the asteroid feel inhabited without competing with the beacon. These are decorative-only vector elements; they do not add physics bodies or change the level layout. The level-editor canvas preview mirrors the updated composition.

## Duplicating objects in the level editor

With the Select tool active, right-click any placed object on the canvas and choose **Duplicate**. The editor creates a copy with a unique ID and searches nearby positions for an in-bounds placement that does not overlap peer objects. Composite objects such as moving-platform switches and rockets have all nested coordinates translated together. The existing `Ctrl+D` / `Cmd+D` shortcut performs the same action for the currently selected object; duplication is also undoable with `Ctrl+Z` / `Cmd+Z`.
