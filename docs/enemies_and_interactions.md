# Enemies and interactions

This document is the technical reference for implemented enemy, guardian, and hostile-emplacement behaviour: AI, physics interactions, attacks, collision responses, and enemy-related level design. Chapter 1 character identities and story constraints are defined only in [`chapter_01_the_smiley_belt.md`](./chapter_01_the_smiley_belt.md).

## Scope and design rules

- The current enemy roster is implemented through existing level object types: `bots`, `birds`, `vomitEnemies`, `radiationEnemies`, `demonEnemies`, and `artilleryCannons`. Prefer configuring and combining these systems over introducing a new enemy type.
- Use the Chapter 1 narrative brief as the sole source for the story portrayal of birds, enemy identities, and non-lethal tone; do not copy those story rules into this technical reference.
- The documented enemy bodies and their physics behaviour are implementation facts. Do not infer extra capabilities from a character's narrative name or visual accessories.

## Interaction summary

| Entity | Player interaction | Other relevant interactions |
|---|---|---|
| Patrol bots | Physical collision; momentum transfer | Collide with terrain, movable blocks, and other bots; can collect poop speed-and-spin pickups; may activate bombs. |
| Bird guardians | Physical patrol contact; aggressive birds can intercept and strike the ball | Attack impulse is applied as an equal-and-opposite impulse; collisions emit feather particles. |
| Green vomit enemies | Repeated outward pulse while the ball is in range; physical, pushable body | Can be knocked off a ledge; slime particles are visual only. |
| Radioactive hunters | Proximity starts a fuse; explosion and six fragments threaten the player | Explosion uses radial falloff and can break nearby breakable terrain; fragments home directly toward the player's current position after arming. |
| Purple teleporting demons | Telegraph a spawn, materialise, then perform one ranged zap when close enough | Physical ramming applies collision knockback; meaningful impact can disrupt the teleport cycle and leave the demon pushable. |
| Artillery cannons | Track and fire physical cannonballs at the player | Carriage can be pushed / rolled and destroyed by sufficiently strong impact, spikes, or the kill plane. |

Spikes are a shared interaction: contact with a raised spike sensor respawns the player at the active checkpoint and removes enemy characters. Contact with the underlying solid outside the raised spike triangles is safe. See [Gameplay mechanics — Surface borders](./gameplay_mechanics.md#surface-borders).

## Enemy systems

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

## Implementation map

Use these paths as the first places to inspect before changing a system:

| Concern | Source files |
|---|---|
| Level object types and JSON validation | `src/level/LevelTypes.ts`, `src/level/LevelSchema.ts`, `src/physics/PhysicsTypes.ts` |
| Physics integration and enemy lifecycle | `src/physics/MatterPhysicsWorld.ts` |
| Patrol geometry and direction helpers | `src/physics/BotPatrol.ts`, `src/physics/BirdPatrol.ts` |
| Radiation fragment launch / homing | `src/physics/RadiationFragmentGuidance.ts` |
| Demon spawn placement | `src/level/DemonSpawnSelector.ts` |
| Artillery aiming / ballistics | `src/physics/ArtilleryBallistics.ts` |
| Enemy visuals | `src/rendering/BirdRenderer.ts`, `VomitEnemyRenderer.ts`, `RadiationEnemyRenderer.ts`, `DemonRenderer.ts`, `ArtilleryCannonRenderer.ts` |
| Focused tests | `tests/unit/BotPatrol.test.ts`, `BirdPatrol.test.ts`, `RadiationFragmentGuidance.test.ts`, `ArtilleryBallistics.test.ts`, plus the matching `MatterPhysicsWorld*` and renderer tests in `tests/unit/` |

`MatterPhysicsWorld.ts` is the integration point for several enemy types. Before changing behaviour, inspect both the relevant pure helper and the world integration, then update the matching unit tests. Do not infer the full JSON schema from the examples in this document; verify the authoritative definitions in `LevelTypes.ts` and `LevelSchema.ts`.
