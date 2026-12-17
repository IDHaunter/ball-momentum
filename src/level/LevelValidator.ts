import { LevelSchema } from './LevelSchema';
import type { LevelDefinition } from './LevelTypes';
import { isConvexPolygon } from '../utils/GeometryUtils';
import { ValidationErrors } from '../utils/ValidationErrors';
import { getDemonSpawnPoints } from './DemonSpawnSelector';
import { COLLECTIBLE_DEFAULTS } from '../config/collectible.defaults';
import { ROCKET_DEFAULTS } from '../config/rocket.defaults';


function distanceSquaredToSegment(point: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lengthSquared = dx * dx + dy * dy;
  const projection = lengthSquared === 0
    ? 0
    : Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / lengthSquared));
  const closestX = a.x + projection * dx;
  const closestY = a.y + projection * dy;
  return (point.x - closestX) ** 2 + (point.y - closestY) ** 2;
}

function pointInsidePolygon(point: { x: number; y: number }, vertices: { x: number; y: number }[]): boolean {
  let inside = false;
  for (let i = 0, j = vertices.length - 1; i < vertices.length; j = i, i += 1) {
    const a = vertices[i];
    const b = vertices[j];
    const crosses = (a.y > point.y) !== (b.y > point.y)
      && point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x;
    if (crosses) inside = !inside;
  }
  return inside;
}

function circleOverlapsSolid(
  x: number,
  y: number,
  radius: number,
  solid: LevelDefinition['solids'][number],
): boolean {
  if (solid.type === 'box') {
    const closestX = Math.max(solid.x, Math.min(x, solid.x + solid.width));
    const closestY = Math.max(solid.y, Math.min(y, solid.y + solid.height));
    return (x - closestX) ** 2 + (y - closestY) ** 2 < radius ** 2;
  }

  const vertices = solid.vertices.map(([vertexX, vertexY]) => ({ x: vertexX, y: vertexY }));
  const point = { x, y };
  if (pointInsidePolygon(point, vertices)) return true;
  for (let index = 0; index < vertices.length; index += 1) {
    const a = vertices[index];
    const b = vertices[(index + 1) % vertices.length];
    if (distanceSquaredToSegment(point, a, b) < radius ** 2) return true;
  }
  return false;
}

export class LevelValidator {
  validate(raw: unknown, sourceName = 'level'): LevelDefinition {
    const parsed = LevelSchema.safeParse(raw);
    if (!parsed.success) {
      const issues = parsed.error.issues.map((issue) => {
        // Zod's PropertyKey path can contain symbols (for example, in
        // unrecognized-key issues), so do not narrow it to string | number.
        const path = issue.path.map((segment) => String(segment)).join('.');
        return `${path || '<root>'}: ${issue.message}`;
      });
      throw new ValidationErrors(`Invalid ${sourceName}: ${issues.join('; ')}`, issues);
    }
    const level = parsed.data as LevelDefinition;
    const errors: string[] = [];
    const ids = new Set<string>();
    const addId = (id: string, path: string) => {
      if (ids.has(id)) errors.push(`${path}: duplicate ID "${id}"`);
      ids.add(id);
    };

    if (level.spawn.x < 0 || level.spawn.x > level.world.width || level.spawn.y < 0 || level.spawn.y > level.world.height) {
      errors.push('spawn: coordinates must be inside world bounds');
    }
    if (level.world.killPlaneY <= 0 || level.world.killPlaneY > level.world.height + 1000) {
      errors.push('world.killPlaneY: must be positive and reasonably close to the world bounds');
    }

    for (const solid of level.solids) {
      addId(solid.id, `solids.${solid.id}`);
      if (solid.material && !level.materials?.[solid.material]) errors.push(`solids.${solid.id}.material: unknown material "${solid.material}"`);
      if (solid.breakable && solid.material !== 'glass') errors.push(`solids.${solid.id}.breakable: breakable solids must use material "glass"`);
      if (solid.type === 'box' && solid.movable && solid.material === 'glass') {
        errors.push(`solids.${solid.id}.movable: movable boxes cannot use the glass material`);
      }
      if (solid.type === 'box' && solid.movable && solid.breakable) {
        errors.push(`solids.${solid.id}: a box cannot be both movable and breakable`);
      }
      if (solid.type === 'box' && solid.movable && solid.springSurfaces?.length) {
        errors.push(`solids.${solid.id}.springSurfaces: movable boxes cannot also define spring surfaces`);
      }
      // Glass is intentionally non-springy. Its spring assignments are
      // accepted for forward compatibility but ignored by TerrainFactory.
      if (solid.material !== 'glass' && solid.springSurfaces?.length) {
        const surfaceKeys = solid.type === 'box'
          ? solid.springSurfaces.map((surface) => surface.side)
          : solid.springSurfaces.map((surface) => String(surface.edge));
        if (new Set(surfaceKeys).size !== surfaceKeys.length) {
          errors.push(`solids.${solid.id}.springSurfaces: duplicate surface assignment`);
        }
        if (solid.type === 'polygon') {
          for (const surface of solid.springSurfaces) {
            if (surface.edge >= solid.vertices.length) {
              errors.push(`solids.${solid.id}.springSurfaces: edge ${surface.edge} is outside the polygon vertex range`);
            }
          }
        }
      }
      if (solid.type === 'polygon') {
        const borderEdges = (solid.borders ?? []).map((border) => border.edge);
        if (new Set(borderEdges).size !== borderEdges.length) {
          errors.push(`solids.${solid.id}.borders: duplicate edge assignment`);
        }
        for (const edge of borderEdges) {
          if (edge >= solid.vertices.length) {
            errors.push(`solids.${solid.id}.borders: edge ${edge} is outside the polygon vertex range`);
          }
        }
        const points = solid.vertices.map(([x, y]) => ({ x, y }));
        const unique = new Set(points.map((p) => `${p.x}:${p.y}`));
        if (unique.size !== points.length) errors.push(`solids.${solid.id}.vertices: duplicate vertices`);
        if (!isConvexPolygon(points)) errors.push(`solids.${solid.id}.vertices: polygon must be convex and have non-zero area`);
      }
    }

    for (const rollingObject of level.rollingObjects ?? []) {
      addId(rollingObject.id, `rollingObjects.${rollingObject.id}`);
      if (rollingObject.x - rollingObject.radius < 0 || rollingObject.x + rollingObject.radius > level.world.width
        || rollingObject.y - rollingObject.radius < 0 || rollingObject.y + rollingObject.radius > level.world.height) {
        errors.push(`rollingObjects.${rollingObject.id}: rolling object circle must be inside world bounds`);
      }
    }

    for (const collectible of level.collectibles ?? []) {
      addId(collectible.id, `collectibles.${collectible.id}`);
      const movementClearance = collectible.type === 'heliumBalloon'
        ? collectible.movementRadius ?? COLLECTIBLE_DEFAULTS.heliumBalloon.movementRadiusPx
        : 0;
      const clearance = COLLECTIBLE_DEFAULTS[collectible.type].placementClearancePx + movementClearance;
      if (collectible.x - clearance < 0 || collectible.x + clearance > level.world.width
        || collectible.y - clearance < 0 || collectible.y + clearance > level.world.height) {
        errors.push(`collectibles.${collectible.id}: resource must stay inside world bounds with its full visual clearance`);
      }
      const overlappingSolid = level.solids.find((solid) => circleOverlapsSolid(collectible.x, collectible.y, clearance, solid));
      if (overlappingSolid) {
        errors.push(`collectibles.${collectible.id}: resource clearance overlaps solid "${overlappingSolid.id}"`);
      }
    }

    for (const statue of level.statues ?? []) {
      addId(statue.id, `statues.${statue.id}`);
      if (statue.x < 80 || statue.x > level.world.width - 80
        || statue.y < 200 || statue.y > level.world.height) {
        errors.push(`statues.${statue.id}: statue must stay inside world bounds with room for its complete silhouette`);
      }
    }

    for (const cage of level.rescueCages ?? []) {
      addId(cage.id, `rescueCages.${cage.id}`);
      if (cage.x < 96 || cage.x > level.world.width - 96
        || cage.y < 120 || cage.y > level.world.height) {
        errors.push(`rescueCages.${cage.id}: cage and torch must stay inside world bounds`);
      }
      if (cage.destructionImpactEnergy <= 0 || cage.destructionImpactEnergy > 5_000_000) {
        errors.push(`rescueCages.${cage.id}.destructionImpactEnergy: impact energy must be positive and no greater than 5000000`);
      }
    }

    const rockets = level.rockets ?? [];
    for (const rocket of rockets) {
      addId(rocket.id, `rockets.${rocket.id}`);
      if (rocket.x < ROCKET_DEFAULTS.bodyWidthPx / 2 + 6 || rocket.x > level.world.width - ROCKET_DEFAULTS.bodyWidthPx / 2 - 6
        || rocket.y < 180 || rocket.y > level.world.height) {
        errors.push(`rockets.${rocket.id}: rocket must stay inside world bounds with room for its complete silhouette`);
      }
      if (rocket.button.x < ROCKET_DEFAULTS.buttonWidthPx / 2 || rocket.button.x > level.world.width - ROCKET_DEFAULTS.buttonWidthPx / 2
        || rocket.button.y < 0 || rocket.button.y + ROCKET_DEFAULTS.buttonHeightPx > level.world.height) {
        errors.push(`rockets.${rocket.id}.button: button platform must stay inside world bounds`);
      }
      if (Math.abs(rocket.button.x - rocket.x) < ROCKET_DEFAULTS.bodyWidthPx / 2 + ROCKET_DEFAULTS.buttonWidthPx / 2 + 2) {
        errors.push(`rockets.${rocket.id}.button: button must be placed beside the rocket with a visible gap`);
      }
      if (rocket.heliumSign) {
        const sign = rocket.heliumSign;
        if (sign.x < 54 || sign.x > level.world.width - 54 || sign.y < 85 || sign.y > level.world.height) {
          errors.push(`rockets.${rocket.id}.heliumSign: sign must stay inside world bounds with its complete post and board`);
        }
      }
    }
    const availableHelium = (level.collectibles ?? []).filter((item) => item.type === 'heliumBalloon').length;
    const totalHeliumRequirement = rockets.reduce((total, rocket) => total + rocket.requiredHelium, 0);
    if (totalHeliumRequirement > availableHelium) {
      errors.push(`rockets: ${totalHeliumRequirement} helium required in total, but only ${availableHelium} helium balloon pickup(s) are configured`);
    }

    for (const bomb of level.bombs ?? []) {
      addId(bomb.id, `bombs.${bomb.id}`);
      if (bomb.x - bomb.radius < 0 || bomb.x + bomb.radius > level.world.width
        || bomb.y - bomb.radius < 0 || bomb.y + bomb.radius > level.world.height) {
        errors.push(`bombs.${bomb.id}: bomb circle must be inside world bounds`);
      }
      if (bomb.explosionRadius <= bomb.radius) {
        errors.push(`bombs.${bomb.id}.explosionRadius: must be larger than the bomb radius`);
      }
    }

    for (const pickup of level.poopPickups ?? []) {
      addId(pickup.id, `poopPickups.${pickup.id}`);
      if (pickup.x - pickup.radius < 0 || pickup.x + pickup.radius > level.world.width
        || pickup.y - pickup.radius < 0 || pickup.y + pickup.radius > level.world.height) {
        errors.push(`poopPickups.${pickup.id}: pickup circle must be inside world bounds`);
      }
    }

    for (const popper of level.partyPoppers ?? []) {
      addId(popper.id, `partyPoppers.${popper.id}`);
      if (popper.x - popper.radius < 0 || popper.x + popper.radius > level.world.width
        || popper.y - popper.radius < 0 || popper.y + popper.radius > level.world.height) {
        errors.push(`partyPoppers.${popper.id}: pickup circle must be inside world bounds`);
      }
    }

    for (const enemy of level.vomitEnemies ?? []) {
      addId(enemy.id, `vomitEnemies.${enemy.id}`);
      if (enemy.x - enemy.radius < 0 || enemy.x + enemy.radius > level.world.width
        || enemy.y - enemy.radius < 0 || enemy.y + enemy.radius > level.world.height) {
        errors.push(`vomitEnemies.${enemy.id}: enemy circle must be inside world bounds`);
      }
    }

    for (const cannon of level.artilleryCannons ?? []) {
      addId(cannon.id, `artilleryCannons.${cannon.id}`);
      // The compact single-wheel body has a 24 px radius; keep extra clearance for the raised periscope.
      if (cannon.x < 72 || cannon.x > level.world.width - 72
        || cannon.y < 68 || cannon.y + 48 > level.world.height) {
        errors.push(`artilleryCannons.${cannon.id}: cannon must stay inside world bounds with room for its wheel and periscope`);
      }
    }

    for (const demon of level.demonEnemies ?? []) {
      addId(demon.id, `demonEnemies.${demon.id}`);
      const area = demon.spawnArea;
      if (area.minX < 0 || area.minY < 0 || area.maxX > level.world.width || area.maxY > level.world.height) {
        errors.push(`demonEnemies.${demon.id}.spawnArea: region must be inside world bounds`);
      }
      const spawnPoints = getDemonSpawnPoints(level.solids, area, demon.radius);
      if (spawnPoints.length === 0) {
        errors.push(`demonEnemies.${demon.id}.spawnArea: no safe upward-facing solid surface is available for spawning`);
      }
    }

    for (const mechanism of level.platformSwitches ?? []) {
      addId(mechanism.id, `platformSwitches.${mechanism.id}`);
      const { x, y } = mechanism.lever;
      const leverHeight = mechanism.lever.height ?? 48;
      const horizontalReach = Math.sin(0.5) * leverHeight + 10;
      if (x - horizontalReach < 0 || x + horizontalReach > level.world.width
        || y - leverHeight - 8 < 0 || y + 20 > level.world.height) {
        errors.push(`platformSwitches.${mechanism.id}.lever: complete lever must stay inside world bounds`);
      }
      for (const [index, point] of mechanism.platform.points.entries()) {
        if (point.x - mechanism.platform.width / 2 < 0
          || point.x + mechanism.platform.width / 2 > level.world.width
          || point.y - 20 < 0 || point.y + 38 > level.world.height) {
          errors.push(`platformSwitches.${mechanism.id}.platform.points.${index}: platform must stay inside world bounds`);
        }
        const previous = mechanism.platform.points[index - 1];
        if (previous && Math.hypot(point.x - previous.x, point.y - previous.y) < 1) {
          errors.push(`platformSwitches.${mechanism.id}.platform.points.${index}: consecutive route points must be distinct`);
        }
      }
    }

    for (const bot of level.bots ?? []) {
      addId(bot.id, `bots.${bot.id}`);
      if (bot.x - bot.radius < 0 || bot.x + bot.radius > level.world.width
        || bot.y - bot.radius < 0 || bot.y + bot.radius > level.world.height) {
        errors.push(`bots.${bot.id}: bot circle must be inside world bounds`);
      }
      if (bot.patrolRange) {
        if (bot.patrolRange.maxX - bot.patrolRange.minX < bot.radius * 2) {
          errors.push(`bots.${bot.id}.patrolRange: range must be at least the bot diameter`);
        }
        if (bot.patrolRange.minX < bot.radius || bot.patrolRange.maxX > level.world.width - bot.radius) {
          errors.push(`bots.${bot.id}.patrolRange: patrol bounds must leave room for the bot radius inside world bounds`);
        }
        if (bot.x < bot.patrolRange.minX || bot.x > bot.patrolRange.maxX) {
          errors.push(`bots.${bot.id}.x: starting position must be inside patrolRange`);
        }
      }
    }

    for (const bird of level.birds ?? []) {
      addId(bird.id, `birds.${bird.id}`);
      if (bird.x - bird.radius < 0 || bird.x + bird.radius > level.world.width
        || bird.y - bird.radius < 0 || bird.y + bird.radius > level.world.height) {
        errors.push(`birds.${bird.id}: bird circle must be inside world bounds`);
      }
      if (bird.patrolRange.maxX - bird.patrolRange.minX < bird.radius * 2) {
        errors.push(`birds.${bird.id}.patrolRange: range must be at least the bird diameter`);
      }
      if (bird.patrolRange.minX < bird.radius || bird.patrolRange.maxX > level.world.width - bird.radius) {
        errors.push(`birds.${bird.id}.patrolRange: patrol bounds must leave room for the bird radius inside world bounds`);
      }
      if (bird.x < bird.patrolRange.minX || bird.x > bird.patrolRange.maxX) {
        errors.push(`birds.${bird.id}.x: starting position must be inside patrolRange`);
      }
    }

    let goals = 0;
    for (const trigger of level.triggers) {
      addId(trigger.id, `triggers.${trigger.id}`);
      if (trigger.type === 'goal') goals += 1;
      if (trigger.type === 'checkpoint' && (trigger.respawnX === undefined || trigger.respawnY === undefined)) {
        errors.push(`triggers.${trigger.id}: checkpoint requires respawnX and respawnY`);
      }
      if (trigger.type === 'checkpoint' && trigger.respawnX !== undefined && trigger.respawnY !== undefined) {
        if (trigger.respawnX < 0 || trigger.respawnX > level.world.width || trigger.respawnY < 0 || trigger.respawnY > level.world.height) {
          errors.push(`triggers.${trigger.id}: checkpoint respawn coordinates must be inside world bounds`);
        }
      }
    }
    for (const decoration of level.decorations ?? []) addId(decoration.id, `decorations.${decoration.id}`);
    for (const decoration of level.backgroundDecorations ?? []) {
      addId(decoration.id, `backgroundDecorations.${decoration.id}`);
      const scale = decoration.scale ?? 1;
      const halfWidth = decoration.type === 'meteorShower' ? 280 : decoration.type === 'planet' ? 100
        : decoration.type === 'starCluster' ? 80 : decoration.type === 'snowman' ? 62
          : decoration.type === 'signalAsteroid' ? 118 : 72;
      const height = decoration.type === 'pineTree' ? 155 : decoration.type === 'leafyTree' ? 165
        : decoration.type === 'weirdHouse' ? 190 : decoration.type === 'snowman' ? 158
          : decoration.type === 'planet' ? 200 : decoration.type === 'meteorShower' ? 340
            : decoration.type === 'signalAsteroid' ? 190 : 100;
      const isGroundAnchored = decoration.type === 'pineTree' || decoration.type === 'leafyTree'
        || decoration.type === 'weirdHouse' || decoration.type === 'snowman';
      const top = decoration.type === 'signalAsteroid' ? decoration.y - 130 * scale
        : isGroundAnchored ? decoration.y - height * scale : decoration.y - (height * scale) / 2;
      const bottom = decoration.type === 'signalAsteroid' ? decoration.y + 60 * scale
        : isGroundAnchored ? decoration.y : decoration.y + (height * scale) / 2;
      if (decoration.x - halfWidth * scale < 0 || decoration.x + halfWidth * scale > level.world.width
        || top < 0 || bottom > level.world.height) {
        errors.push(`backgroundDecorations.${decoration.id}: complete visual must stay inside world bounds`);
      }
    }
    for (const decoration of level.foregroundDecorations ?? []) {
      addId(decoration.id, `foregroundDecorations.${decoration.id}`);
      const scale = decoration.scale ?? 1;
      const isTallAcidSign = decoration.type === 'acidLeagueSignTall';
      const isShortAcidSign = decoration.type === 'acidLeagueSignShort';
      const isAcidSign = isTallAcidSign || isShortAcidSign;
      const halfWidth = decoration.type === 'fossilDragon' ? 195
        : decoration.type === 'hazardSign' ? 70 : isAcidSign ? 55 : 72;
      const height = decoration.type === 'fossilDragon' ? 190
        : decoration.type === 'hazardSign' ? 190 : isTallAcidSign ? 156 : isShortAcidSign ? 98 : 125;
      const isGroundAnchored = decoration.type === 'hazardSign' || isAcidSign;
      const top = isGroundAnchored ? decoration.y - height * scale : decoration.y - (height * scale) / 2;
      const bottom = isAcidSign ? decoration.y + 8 * scale
        : isGroundAnchored ? decoration.y : decoration.y + (height * scale) / 2;
      if (decoration.x - halfWidth * scale < 0 || decoration.x + halfWidth * scale > level.world.width
        || top < 0 || bottom > level.world.height) {
        errors.push(`foregroundDecorations.${decoration.id}: complete visual must stay inside world bounds`);
      }
    }
    if (goals === 0) errors.push('triggers: at least one goal trigger is required');
    if (errors.length) throw new ValidationErrors(`Invalid ${sourceName}: ${errors.join('; ')}`, errors);
    return level;
  }
}
