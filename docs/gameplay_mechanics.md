# Gameplay mechanics and physical interactions

This is the technical reference for player-facing mechanisms, physical objects, pickups, objectives, and shared terrain behaviour. Enemy-specific behaviour is covered in [`enemies_and_interactions.md`](./enemies_and_interactions.md); procedural face textures and terrain patterns are in [`surface_textures.md`](./surface_textures.md).

The level JSON examples below are illustrative. The authoritative object types and validation rules are in `src/level/LevelTypes.ts` and `src/level/LevelSchema.ts`.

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

Levels can define physics-based time bombs in a top-level `bombs` array. A bomb starts as a static object and is activated only by an incoming impact from the player ball or an autonomous patrol bot; simply overlapping it or moving away from it does not start the fuse. On activation it becomes dynamic, receives the impact response, and starts its visible countdown. It can still be pushed while the fuse runs.

```json
{
  "bombs": [
    {
      "id": "bomb-a",
      "x": 1250,
      "y": 700,
      "radius": 22,
      "mass": 2.4,
      "fuseSeconds": 3.5,
      "explosionRadius": 260,
      "explosionEnergy": 180000
    }
  ]
}
```

Coordinates and `radius` are in world pixels. `mass` controls the bomb's physical response; `fuseSeconds` sets the countdown; `explosionRadius` and `explosionEnergy` define the blast. Optional `restitution` and `friction` tune its contacts. When the countdown expires, the bomb applies a quadratic radial blast: targets closer to the centre receive more energy. It can affect the player, patrol bots, movable blocks, rolling objects, and artillery cannons; sufficiently strong blasts can also release movable blocks and break nearby breakable terrain. Bombs that fall below the level kill plane are removed. A level can contain up to 24 bombs; the exact field limits are enforced by `bombSchema` in `src/level/LevelSchema.ts`.

For implementation details, inspect `BombDefinition` in `src/level/LevelTypes.ts`, `BombExplosion.ts` and the bomb creation/activation/detonation methods in `src/physics/MatterPhysicsWorld.ts`, plus `BombExplosion.test.ts` and `MatterPhysicsWorldBomb.test.ts`.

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

Boxes and polygons can customize each visible edge independently from their physics material and interior texture. Boxes use `borders: { top, right, bottom, left }`; polygons use a `borders` array with zero-based `{ edge, style }` entries. Built-in styles are `default`, `none`, `grass`, `pavers`, `stone`, `metal`, `ice`, `glass`, `brick`, `wood`, and `spikes`. The `glass` style uses a quiet, translucent graphite blue-grey rim that blends into the glass facets, with sparse soft oval reflections; unlike `ice`, it does not add snow, crystal chunks, or bright diagonal strokes. Most border styles are visual-only and do not change collision geometry or material physics. `spikes` is the intentional exception: it draws raised teeth and creates matching triangular sensor volumes (default height 28 px). Only contact with the protruding spike volume is lethal; touching the underlying solid outside those triangles is safe. The player respawns at the active checkpoint, while enemy characters are removed. Spring-enabled edges are rendered on top as wide black-and-yellow hazard tape. This section is the current border-style overview; the accepted style names are defined by `BorderStyle` in `src/level/LevelTypes.ts`.

## Physics tuning

Default physics values are defined in `src/config/physics.defaults.ts`. Use `?debug=1` in the game URL or press F3 while playing to open the developer panel. Runtime tuning is temporary and does not modify source files.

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

## In-game settings and safe return to menu

Settings are available from the main menu, the pause menu, and the level-complete panel. Opening Settings while playing keeps the game paused; saving or closing Settings returns to the menu it was opened from, so the current level, player position, checkpoint, and physics state are preserved. Choosing Main menu opens a confirmation dialog. Confirming discards the current run and clears level geometry, physics bodies, bots, movable blocks, ball visuals, and transient effects before showing the main menu. Previously completed level records and saved preferences are retained.

## Slope interaction

The player can rebound from genuine impacts on inclined terrain using the surface normal, including shallow ramps and near-vertical faces. Ordinary rolling contact is not treated as a wall collision: slope rebounds require a meaningful inward normal speed (at least 14 px/s and 4% of total incoming speed), and do not receive the wall's minimum-outgoing kick. When the player is already grounded and moving uphill, the first ramp contact is treated as a transition onto the slope rather than a wall impact; the solver keeps the tangential motion and spin instead of kicking the ball back down. Grounded left/right input follows the ramp tangent, so steep ramps remain controllable instead of losing most of the input to the contact normal. Airborne impacts still rebound, including immediately after takeoff. Incline rebounds preserve the current spin; near-vertical wall impacts retain the dedicated wall response. Upward-facing slopes up to 85 degrees remain valid support surfaces. Jumps from slopes steeper than 40 degrees launch perpendicular to the surface; launch strength gradually falls with steepness, reaching 58% at 85 degrees. Flat-ground jumps retain their usual vertical direction.

## Related implementation paths

- Level object definitions and validation: `src/level/LevelTypes.ts`, `src/level/LevelSchema.ts`.
- Terrain creation, borders, and breakable solids: `src/level/TerrainFactory.ts`, `src/level/BreakableTerrainManager.ts`, `src/rendering/SurfaceBorderRenderer.ts`.
- Pickups and collectible resources: `src/level/PoopPickupFactory.ts`, `src/level/PartyPopperFactory.ts`, `src/level/ResourceCollectibleFactory.ts`, with corresponding renderers in `src/rendering/`.
- Progress / completion objectives: `src/gameflow/CompletionManager.ts`, `StatueProgress.ts`, `RocketProgress.ts`, and `src/gameflow/GameFlowController.ts`.
- Physics adapter and engine integration: `src/physics/IPhysicsWorld.ts`, `src/physics/MatterPhysicsWorld.ts`.

For a change to any feature, check the schema, factory or manager, physics integration, renderer, and focused tests together. The README examples are not a replacement for schema validation.
