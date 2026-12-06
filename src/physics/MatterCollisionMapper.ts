import type { MatterBodyLike } from './MatterPhysicsBody';
import type { PatrolGeometry, PhysicsEvent, Vector2 } from './PhysicsTypes';
import { isMeaningfulInclinedSurfaceImpact, isMeaningfulRollingObjectImpact } from './InclinedSurfaceBounce';

export interface CollisionPairLike {
  bodyA: MatterBodyLike;
  bodyB: MatterBodyLike;
  collision: { normal: Vector2; depth?: number; supports?: Vector2[]; supportCount?: number };
}

export interface CollisionEventLike { pairs: CollisionPairLike[]; }

const MIN_INCLINED_SURFACE_NORMAL_X = 0.001;
const MIN_UPWARD_SLOPE_NORMAL_Y = -0.05;

export interface PhysicsBodyMetadata {
  kind: 'ball' | 'terrain' | 'trigger' | 'spike' | 'movable' | 'rollingObject' | 'bot' | 'bomb' | 'bird' | 'vomitEnemy' | 'demon' | 'radiationEnemy' | 'radiationFragment' | 'artilleryCannon' | 'cannonball' | 'lever' | 'statue' | 'rescueCage' | 'collectible' | 'rocketButton';
  id: string;
  mass?: number;
  minimumImpactEnergy?: number;
  triggerType?: 'hazard' | 'checkpoint' | 'goal' | 'poop' | 'partyPopper';
  spikeParentId?: string;
  breakable?: boolean;
  breakableThresholdEnergy?: number;
  breakableVelocityRetention?: number;
  springSurfaces?: Array<{ id: string; normal: Vector2; impulse: number }>;
  patrolGeometry?: PatrolGeometry;
  dynamic?: boolean;
}

export class MatterCollisionMapper {
  constructor(private readonly metadata: Map<MatterBodyLike, PhysicsBodyMetadata>) {}

  mapPair(
    pair: CollisionPairLike,
    phase: 'start' | 'active' | 'end',
    preStepBallVelocity?: Vector2 | null,
    preStepVelocities?: ReadonlyMap<MatterBodyLike, Vector2>,
    preStepAngularVelocities?: ReadonlyMap<MatterBodyLike, number>,
  ): PhysicsEvent[] {
    const bodyA = pair.bodyA.parent && pair.bodyA.parent !== pair.bodyA ? pair.bodyA.parent : pair.bodyA;
    const bodyB = pair.bodyB.parent && pair.bodyB.parent !== pair.bodyB ? pair.bodyB.parent : pair.bodyB;
    const metaA = this.metadata.get(bodyA);
    const metaB = this.metadata.get(bodyB);
    if (!metaA || !metaB) return [];

    // Raised spike triangles are sensors, not ordinary terrain. Any ball-like
    // character touching the raised volume is killed; merely touching the base
    // platform remains safe. The scene decides whether to respawn or remove it.
    const spikeIsA = metaA.kind === 'spike';
    const spikeMeta = spikeIsA ? metaA : metaB.kind === 'spike' ? metaB : null;
    const entityMeta = spikeIsA ? metaB : metaA;
    if (phase === 'start' && spikeMeta) {
      const entityKind = entityMeta.kind === 'ball' ? 'player'
        : entityMeta.kind === 'bot' ? 'bot'
          : entityMeta.kind === 'bird' ? 'bird'
            : entityMeta.kind === 'vomitEnemy' ? 'vomitEnemy'
              : entityMeta.kind === 'demon' ? 'demon'
                : entityMeta.kind === 'radiationEnemy' ? 'radiationEnemy'
                  : entityMeta.kind === 'artilleryCannon' ? 'artilleryCannon' : null;
      if (entityKind) {
        const entityBody = spikeIsA ? bodyB : bodyA;
        return [{
          type: 'SPIKE_ENTITY_HIT',
          spikeId: spikeMeta.id,
          entityKind,
          entityId: entityMeta.id,
          position: { x: entityBody.position.x, y: entityBody.position.y },
        }];
      }
    }

    // Enemy rolling characters can activate one-shot pickups too. Keep this event
    // separate from player trigger events so the scene can update the bot body.
    const botIsA = metaA.kind === 'bot';
    const botMeta = botIsA ? metaA : metaB.kind === 'bot' ? metaB : null;
    const botTriggerMeta = botIsA ? metaB : metaA;
    if (phase === 'start' && botMeta && botTriggerMeta.kind === 'trigger'
      && (botTriggerMeta.triggerType === 'poop' || botTriggerMeta.triggerType === 'partyPopper')) {
      return [{
        type: 'BOT_ENTERED_TRIGGER', botId: botMeta.id, triggerId: botTriggerMeta.id,
        triggerType: botTriggerMeta.triggerType,
      }];
    }

    const ballIsA = metaA.kind === 'ball';
    const ballMeta = ballIsA ? metaA : metaB;
    const otherMeta = ballIsA ? metaB : metaA;
    if (ballMeta.kind !== 'ball') return [];

    // A new contact with any rolling/flying enemy can trigger the player's
    // surprised-face response. Use pre-solver velocities before resolution.
    if (otherMeta.kind === 'bot' || otherMeta.kind === 'bird' || otherMeta.kind === 'vomitEnemy'
      || otherMeta.kind === 'demon' || otherMeta.kind === 'radiationEnemy' || otherMeta.kind === 'artilleryCannon') {
      if (phase !== 'start') return [];
      const ballBody = ballIsA ? bodyA : bodyB;
      const enemyBody = ballIsA ? bodyB : bodyA;
      const deltaX = ballBody.position.x - enemyBody.position.x;
      const deltaY = ballBody.position.y - enemyBody.position.y;
      const distance = Math.hypot(deltaX, deltaY);
      let normal = distance > 1e-6
        ? { x: deltaX / distance, y: deltaY / distance }
        : { x: (ballIsA ? -1 : 1) * pair.collision.normal.x, y: (ballIsA ? -1 : 1) * pair.collision.normal.y };
      const normalLength = Math.hypot(normal.x, normal.y) || 1;
      normal = { x: normal.x / normalLength, y: normal.y / normalLength };
      const ballVelocity = preStepVelocities?.get(ballBody)
        ?? preStepBallVelocity
        ?? { x: ballBody.velocity.x * 60, y: ballBody.velocity.y * 60 };
      const enemyVelocity = preStepVelocities?.get(enemyBody)
        ?? { x: enemyBody.velocity.x * 60, y: enemyBody.velocity.y * 60 };
      const relativeVelocity = { x: ballVelocity.x - enemyVelocity.x, y: ballVelocity.y - enemyVelocity.y };
      const impactSpeed = Math.max(0, -(relativeVelocity.x * normal.x + relativeVelocity.y * normal.y));
      const supports = pair.collision.supports ?? [];
      const activeSupports = supports.slice(0, pair.collision.supportCount ?? supports.length);
      const contactPoint = activeSupports.length > 0
        ? activeSupports.reduce((sum, point) => ({
          x: sum.x + point.x / activeSupports.length,
          y: sum.y + point.y / activeSupports.length,
        }), { x: 0, y: 0 })
        : {
          x: (ballBody.position.x + enemyBody.position.x) / 2,
          y: (ballBody.position.y + enemyBody.position.y) / 2,
        };
      if (otherMeta.kind === 'bot') {
        return [{ type: 'BALL_BOT_IMPACT', botId: otherMeta.id, normal, contactPoint, impactSpeed }];
      }
      return [{ type: 'BALL_ENEMY_IMPACT', enemyKind: otherMeta.kind, enemyId: otherMeta.id, normal, contactPoint, impactSpeed }];
    }

    if (otherMeta.kind === 'terrain' || otherMeta.kind === 'movable' || otherMeta.kind === 'statue' || otherMeta.kind === 'rescueCage' || otherMeta.kind === 'rocketButton' || otherMeta.kind === 'rollingObject') {
      if (phase === 'end') return [{ type: 'BALL_TERRAIN_CONTACT_ENDED', terrainId: otherMeta.id }];
      const n = pair.collision.normal;
      // Convert Matter's pair normal to the outward normal for the ball.
      const sign = ballIsA ? 1 : -1;
      const length = Math.hypot(n.x, n.y) || 1;
      let normalX = sign * n.x / length;
      let normalY = sign * n.y / length;
      const ballBody = ballIsA ? bodyA : bodyB;
      const terrainBody = ballIsA ? bodyB : bodyA;
      // Keep the normal pointing from the terrain toward the ball. This also
      // guards against body-order changes and reversed SAT normals.
      const centerDeltaX = ballBody.position.x - terrainBody.position.x;
      const centerDeltaY = ballBody.position.y - terrainBody.position.y;
      if (normalX * centerDeltaX + normalY * centerDeltaY < 0) {
        normalX *= -1;
        normalY *= -1;
      }
      const supportNormal = { x: normalX || 0, y: normalY || 0 };
      const supports = pair.collision.supports ?? [];
      const activeSupports = supports.slice(0, pair.collision.supportCount ?? supports.length);
      const contactPoint = activeSupports.length > 0
        ? activeSupports.reduce((sum, point) => ({
          x: sum.x + point.x / activeSupports.length,
          y: sum.y + point.y / activeSupports.length,
        }), { x: 0, y: 0 })
        : {
          x: ballBody.position.x - supportNormal.x * (ballBody.circleRadius ?? 0),
          y: ballBody.position.y - supportNormal.y * (ballBody.circleRadius ?? 0),
        };
      // Phaser/Matter body.velocity is the velocity at the start of the
      // current fixed step, before the solver can cancel the wall-directed
      // component. During a sustained contact, collisionActive needs this
      // pre-step sample too; reading velocity from the resolved contact would
      // incorrectly report zero and suppress the bounce.
      const incomingVelocity = preStepVelocities?.get(ballBody)
        ?? preStepBallVelocity
        ?? { x: ballBody.velocity.x * 60, y: ballBody.velocity.y * 60 };
      // Rolling objects and released movable blocks are moving support
      // surfaces, not static terrain. Include both their centre velocity and
      // angular velocity at the actual contact point. Without this, a ball
      // carried by a block (especially one bouncing slightly on an icy floor)
      // is measured in world space instead of the block's reference frame and
      // repeatedly loses its grounded state on tiny solver corrections.
      const isMovingSupport = otherMeta.kind === 'rollingObject'
        || (otherMeta.kind === 'movable' && otherMeta.dynamic === true);
      const surfaceCenterVelocity = isMovingSupport
        ? preStepVelocities?.get(terrainBody) ?? {
          x: terrainBody.velocity.x * 60,
          y: terrainBody.velocity.y * 60,
        }
        : { x: 0, y: 0 };
      const angularVelocity = isMovingSupport
        ? (preStepAngularVelocities?.get(terrainBody) ?? terrainBody.angularVelocity) * 60
        : 0;
      const contactOffsetX = contactPoint.x - terrainBody.position.x;
      const contactOffsetY = contactPoint.y - terrainBody.position.y;
      const surfaceVelocity = {
        x: surfaceCenterVelocity.x - angularVelocity * contactOffsetY,
        y: surfaceCenterVelocity.y + angularVelocity * contactOffsetX,
      };
      const relativeVelocity = {
        x: incomingVelocity.x - surfaceVelocity.x,
        y: incomingVelocity.y - surfaceVelocity.y,
      };
      const speed = Math.hypot(relativeVelocity.x, relativeVelocity.y);
      const events: PhysicsEvent[] = [{
        type: phase === 'start' ? 'BALL_TERRAIN_CONTACT_STARTED' : 'BALL_TERRAIN_CONTACT_ACTIVE',
        terrainId: otherMeta.id,
        supportNormal,
        impactSpeed: speed,
        ...(isMovingSupport ? {
          surfaceVelocity: { ...surfaceVelocity },
          supportKind: otherMeta.kind === 'rollingObject' ? 'rollingObject' as const : 'movable' as const,
        } : {}),
      }];

      // Movable blocks are only released by side impacts. A ball landing on
      // their top remains a normal support contact and can roll or jump from it.
      const normalImpactSpeed = -(
        relativeVelocity.x * supportNormal.x + relativeVelocity.y * supportNormal.y
      );
      if (otherMeta.kind === 'movable') {
        const ballMass = ballMeta.mass ?? 1;
        const impactEnergy = 0.5 * ballMass * Math.max(0, normalImpactSpeed) ** 2;
        const isSideImpact = Math.abs(supportNormal.x) >= 0.72;
        if (isSideImpact && normalImpactSpeed > 0.1
          && impactEnergy >= (otherMeta.minimumImpactEnergy ?? Number.POSITIVE_INFINITY)) {
          events.push({
            type: 'BALL_MOVABLE_IMPACT',
            movableId: otherMeta.id,
            normal: supportNormal,
            incomingVelocity,
            normalImpactSpeed,
            impactEnergy,
            ballMass,
          });
        }
      }

      // Impact energy is based on velocity along the contact normal. This
      // naturally makes glancing hits weaker than perpendicular hits.
      const matchedSpring = (otherMeta.springSurfaces ?? [])
        .map((surface) => ({ surface, alignment: surface.normal.x * supportNormal.x + surface.normal.y * supportNormal.y }))
        .filter((entry) => entry.alignment >= 0.94)
        .sort((a, b) => b.alignment - a.alignment)[0]?.surface;
      const incomingSpeed = Math.hypot(incomingVelocity.x, incomingVelocity.y);
      const velocityAwayFromSpring = matchedSpring
        ? incomingVelocity.x * matchedSpring.normal.x + incomingVelocity.y * matchedSpring.normal.y
        : 0;
      // A rolling ball can acquire a new top-surface contact with almost no
      // normal velocity. Trigger on a new pair if it is moving tangentially,
      // but never launch a ball that is already separating from the surface.
      const springCanActivate = phase === 'start'
        && Boolean(matchedSpring)
        && velocityAwayFromSpring <= 1
        && incomingSpeed >= 8;
      if (springCanActivate && matchedSpring) {
        events.push({
          type: 'BALL_SPRING_IMPACT',
          terrainId: otherMeta.id,
          surfaceId: matchedSpring.id,
          normal: { ...matchedSpring.normal },
          incomingVelocity,
          contactPoint,
          impactSpeed: Math.max(0, -velocityAwayFromSpring),
          impulse: matchedSpring.impulse,
        });
      }

      if (normalImpactSpeed > 0.1) {
        events.push({
          type: 'BALL_TERRAIN_IMPACT',
          terrainId: otherMeta.id,
          normal: supportNormal,
          incomingVelocity,
          contactPoint,
          impactSpeed: normalImpactSpeed,
          penetrationDepth: Math.max(0, pair.collision.depth ?? 0),
        });
      }

      // A sloped support is normally a rolling surface, not a wall. Only emit
      // a slope rebound for a meaningful velocity component into its normal;
      // tiny solver/gravity corrections during rolling must not kick the ball
      // into repeated micro-hops. Near-vertical walls retain the original
      // low-speed wall response.
      const isUpwardIncline = supportNormal.y < MIN_UPWARD_SLOPE_NORMAL_Y
        && Math.abs(supportNormal.x) >= MIN_INCLINED_SURFACE_NORMAL_X;
      const isNearVerticalWall = !isUpwardIncline && Math.abs(supportNormal.x) >= 0.72;
      const isMeaningfulSlopeImpact = isUpwardIncline
        && isMeaningfulInclinedSurfaceImpact(normalImpactSpeed, relativeVelocity);
      // The upper arc of a rolling stone is a support surface: landing there
      // should establish grounded state rather than being treated as a wall hit.
      // Side/lower-arc contacts are impacts and receive a rebound relative to the
      // stone's actual point velocity.
      const isRollingObjectSupport = otherMeta.kind === 'rollingObject'
        && supportNormal.y <= -Math.cos(85 * Math.PI / 180);
      const isRollingObjectSideImpact = otherMeta.kind === 'rollingObject'
        && !isRollingObjectSupport
        && isMeaningfulRollingObjectImpact(normalImpactSpeed, relativeVelocity);
      const movableImpactAccepted = otherMeta.kind === 'movable'
        && Math.abs(supportNormal.x) >= 0.72
        && normalImpactSpeed > 0.1
        && 0.5 * (ballMeta.mass ?? 1) * normalImpactSpeed ** 2 >= (otherMeta.minimumImpactEnergy ?? Number.POSITIVE_INFINITY);
      if (!springCanActivate && !movableImpactAccepted
        && (isNearVerticalWall && normalImpactSpeed > 0.1
          || isMeaningfulSlopeImpact || isRollingObjectSideImpact)) {
        events.push({
          type: 'BALL_WALL_IMPACT',
          terrainId: otherMeta.id,
          normal: supportNormal,
          incomingVelocity,
          ...(isMovingSupport ? { surfaceVelocity: { ...surfaceVelocity } } : {}),
          contactPoint,
          impactSpeed: normalImpactSpeed,
          penetrationDepth: Math.max(0, pair.collision.depth ?? 0),
          breakable: Boolean(otherMeta.breakable),
          ...(otherMeta.kind === 'rollingObject'
            ? { reboundKind: 'rollingObject' as const }
            : isUpwardIncline ? { reboundKind: 'incline' as const } : {}),
        });
      }
      return events;
    }

    if (otherMeta.kind === 'trigger') {
      if (phase === 'start' && otherMeta.triggerType) {
        return [{ type: 'BALL_ENTERED_TRIGGER', triggerId: otherMeta.id, triggerType: otherMeta.triggerType }];
      }
      if (phase === 'end') return [{ type: 'BALL_EXITED_TRIGGER', triggerId: otherMeta.id }];
    }
    return [];
  }
}
