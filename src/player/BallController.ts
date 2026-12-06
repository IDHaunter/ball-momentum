import type { PhysicsConfig } from '../config/config.types';
import type { GameClock } from '../core/GameClock';
import type { PlayerAction } from '../input/PlayerAction';
import type { IPhysicsBody } from '../physics/IPhysicsBody';
import type { IPhysicsWorld } from '../physics/IPhysicsWorld';
import type { PhysicsEvent } from '../physics/PhysicsTypes';
import { GroundContactTracker } from '../physics/GroundContactTracker';
import { getUphillSurfaceTangent, isGroundedUphillRampApproach, isMeaningfulInclinedSurfaceImpact, isMeaningfulRollingObjectImpact, MIN_ROLLING_OBJECT_LANDING_IMPACT_SPEED } from '../physics/InclinedSurfaceBounce';
import { clamp, exponentialDecay, isFiniteVector, lerp } from '../utils/MathUtils';
import { FIXED_STEP_SECONDS } from '../utils/TimeUtils';
import { AirBoostController } from './AirBoostController';
import { createBallState, type BallState } from './BallModel';
import { JumpController } from './JumpController';

export class BallController {
  readonly state: BallState = createBallState();
  private body: IPhysicsBody;
  private readonly contacts: GroundContactTracker;
  private readonly jump: JumpController;
  private readonly airBoost: AirBoostController;
  private lastGrounded = false;
  private pendingWallImpact: Extract<PhysicsEvent, { type: 'BALL_WALL_IMPACT' }> | null = null;
  private pendingSpringImpact: Extract<PhysicsEvent, { type: 'BALL_SPRING_IMPACT' }> | null = null;
  private readonly wallBounceContacts = new Set<string>();
  private readonly rollingSupportBounceContacts = new Set<string>();
  private prePhysicsVelocity: { x: number; y: number } | null = null;
  private landingBouncesRemaining = 0;
  private lastHorizontalDirection: -1 | 1 = 1;
  private lastSupportNormal: { x: number; y: number } | null = null;
  private lastSupportVelocity: { x: number; y: number } | null = null;
  private spawnPaused = false;
  private readonly unsubscribePhysicsEvents: () => void;

  constructor(
    private readonly world: IPhysicsWorld,
    private readonly config: PhysicsConfig,
    private readonly clock: GameClock,
    spawn: { x: number; y: number },
  ) {
    this.contacts = new GroundContactTracker(config);
    this.unsubscribePhysicsEvents = this.world.onPhysicsEvent((event) => {
      this.contacts.handle(event, this.clock.nowMs);
      if (event.type === 'BALL_TERRAIN_CONTACT_ENDED') {
        this.wallBounceContacts.delete(event.terrainId);
        this.rollingSupportBounceContacts.delete(event.terrainId);
      }
      if (event.type === 'BALL_SPRING_IMPACT') {
        if (!this.pendingSpringImpact || event.impulse > this.pendingSpringImpact.impulse) this.pendingSpringImpact = event;
      }
      if (event.type === 'BALL_WALL_IMPACT') {
        const hasRecentGroundSupport = this.state.takeoffAtMs === null
          && (this.lastGrounded
            || this.state.grounded
            || this.clock.nowMs - this.state.lastGroundedAtMs <= this.config.jump.coyoteTimeMs);
        const isClimbingOntoRamp = event.reboundKind === 'incline'
          && isGroundedUphillRampApproach(event.normal, event.incomingVelocity, hasRecentGroundSupport);

        // Preserve the rolling transition when the player drives uphill from
        // an existing support surface. Matter resolves the inward normal
        // velocity and keeps the tangential motion; a custom rebound here
        // would launch the ball back down the ramp and make jumping impossible.
        if (isClimbingOntoRamp) {
          if (this.pendingWallImpact?.terrainId === event.terrainId) this.pendingWallImpact = null;
          this.wallBounceContacts.delete(event.terrainId);
        } else if (!this.wallBounceContacts.has(event.terrainId)
          && (event.reboundKind === 'incline'
            ? isMeaningfulInclinedSurfaceImpact(event.impactSpeed, event.incomingVelocity)
            : event.reboundKind === 'rollingObject'
              ? isMeaningfulRollingObjectImpact(event.impactSpeed, {
                x: event.incomingVelocity.x - (event.surfaceVelocity?.x ?? 0),
                y: event.incomingVelocity.y - (event.surfaceVelocity?.y ?? 0),
              })
              : event.impactSpeed >= this.config.wallBounce.minimumImpactSpeed)) {
          this.pendingWallImpact = event;
          this.wallBounceContacts.add(event.terrainId);
        }
      }
    });
    this.jump = new JumpController(config, this.state);
    this.airBoost = new AirBoostController(config, this.state);
    this.body = this.createBody(spawn);
  }

  get snapshot() { return this.body.getSnapshot(); }
  get currentBody(): IPhysicsBody { return this.body; }
  get isSpawnPaused(): boolean { return this.spawnPaused; }

  /** Freeze the player body during its materialisation animation. */
  setSpawnPaused(paused: boolean): void {
    if (this.spawnPaused === paused) return;
    this.spawnPaused = paused;
    if (paused) {
      this.body.setVelocity({ x: 0, y: 0 });
      this.body.setAngularVelocity(0);
      this.body.setStatic?.(true);
      this.contacts.clear();
      this.lastSupportNormal = null;
      this.lastSupportVelocity = null;
      this.prePhysicsVelocity = null;
      this.lastGrounded = false;
      this.state.grounded = false;
      return;
    }

    const position = this.body.getSnapshot().position;
    this.body.setStatic?.(false);
    this.resetAt(position.x, position.y);
  }

  stepBeforePhysics(actions: PlayerAction[]): boolean {
    if (this.spawnPaused) return false;
    const now = this.clock.nowMs;
    for (const action of actions) {
      if (action.type === 'MOVE_LEFT' || action.type === 'MOVE_RIGHT') this.applyHorizontal(action, now);
      else if (action.type === 'JUMP') {
        this.jump.requestJump(
          action.strength,
          now,
          this.contacts.getSupportNormal(now) ?? this.lastSupportNormal,
          this.contacts.getSupportVelocity(now) ?? this.lastSupportVelocity,
        );
      }
      else if (action.type === 'AIR_BOOST') this.airBoost.apply(action.strength, now, this.body);
    }

    const launched = this.jump.updateBeforePhysics(now, this.body);
    if (launched) {
      this.contacts.clear();
      this.lastSupportNormal = null;
      this.lastSupportVelocity = null;
      this.landingBouncesRemaining = 0;
    }

    const snapshot = this.body.getSnapshot();
    const drag = this.state.grounded
      ? this.config.drag.groundHorizontalDragPerSecond
      : this.config.drag.airHorizontalDragPerSecond;
    const decay = exponentialDecay(drag, FIXED_STEP_SECONDS);
    let vx = snapshot.velocity.x * decay;
    if (Math.sign(vx) !== Math.sign(snapshot.velocity.x)) vx = 0;
    const vy = clamp(snapshot.velocity.y, -this.config.limits.maxUpwardSpeed, this.config.limits.maxDownwardSpeed);
    vx = clamp(vx, -this.config.limits.maxHorizontalSpeed, this.config.limits.maxHorizontalSpeed);
    if (!isFiniteVector({ x: vx, y: vy }) || !isFiniteVector(snapshot.position)) {
      this.resetAt(snapshot.position.x || 0, snapshot.position.y || 0);
      return launched;
    }
    this.prePhysicsVelocity = { x: vx, y: vy };
    this.body.setVelocity({ x: vx, y: vy });
    return launched;
  }

  stepAfterPhysics(): { landed: boolean; grounded: boolean } {
    if (this.spawnPaused) return { landed: false, grounded: false };
    const springApplied = this.applyPendingSpringImpulse();
    if (springApplied) this.pendingWallImpact = null;
    const wallBounceApplied = !springApplied && this.applyPendingWallBounce();
    if (wallBounceApplied) {
      this.contacts.clear();
      this.lastSupportNormal = null;
      this.lastSupportVelocity = null;
    }
    const now = this.clock.nowMs;
    const contactGrounded = this.contacts.isGrounded(now);
    const supportNormal = contactGrounded ? this.contacts.getSupportNormal(now) : null;
    const supportSurfaceVelocity = contactGrounded
      ? this.contacts.getSupportVelocity(now) ?? { x: 0, y: 0 }
      : { x: 0, y: 0 };
    const resolvedVelocity = this.body.getSnapshot().velocity;
    const impactIncomingVelocity = this.prePhysicsVelocity ?? resolvedVelocity;
    // Matter's solver transfers motion from a moving support (rolling stone or
    // released movable block) during the step. Use the resolved player
    // velocity to decide whether the player is still carried by that surface;
    // the pre-step sample remains correct for measuring the landing impact.
    const supportVelocitySample = this.contacts.hasMovingSupport(now)
      ? resolvedVelocity
      : impactIncomingVelocity;
    const relativeSupportVelocity = {
      x: supportVelocitySample.x - supportSurfaceVelocity.x,
      y: supportVelocitySample.y - supportSurfaceVelocity.y,
    };
    const relativeImpactVelocity = {
      x: impactIncomingVelocity.x - supportSurfaceVelocity.x,
      y: impactIncomingVelocity.y - supportSurfaceVelocity.y,
    };
    const supportVelocity = supportNormal
      ? relativeSupportVelocity.x * supportNormal.x + relativeSupportVelocity.y * supportNormal.y
      : 0;
    // Matter can keep a pair active for a frame after we have kicked the ball
    // away from the surface. Do not mistake that separating contact for a new
    // landing, otherwise the solver cancels the next hop in the sequence.
    let grounded = contactGrounded && supportVelocity <= 2;
    const landed = grounded && !this.lastGrounded;

    if (landed) {
      // Only a jump landing starts a new hop sequence. The following smaller
      // contacts consume the remaining count even though takeoffAtMs is reset.
      if (this.state.takeoffAtMs !== null) {
        this.landingBouncesRemaining = this.config.landingBounce.maxBounces;
      }
      const hasLandingBounceSequence = this.landingBouncesRemaining > 0;
      const rollingSupportId = this.contacts.getRollingObjectSupportId(now);
      const rollingStoneLandingSpeed = supportNormal
        ? -(
          relativeImpactVelocity.x * supportNormal.x
          + relativeImpactVelocity.y * supportNormal.y
        )
        : 0;
      const canBounceFromRollingStone = rollingSupportId !== null
        && !this.rollingSupportBounceContacts.has(rollingSupportId)
        && rollingStoneLandingSpeed >= MIN_ROLLING_OBJECT_LANDING_IMPACT_SPEED;
      let bounced = supportNormal !== null
        && hasLandingBounceSequence
        && this.applyLandingBounce(supportNormal, supportSurfaceVelocity);
      if (!bounced && supportNormal && canBounceFromRollingStone) {
        bounced = this.applyRollingObjectLandingBounce(supportNormal, supportSurfaceVelocity);
      }
      if (bounced) {
        if (rollingSupportId) this.rollingSupportBounceContacts.add(rollingSupportId);
        if (hasLandingBounceSequence) this.landingBouncesRemaining -= 1;
        this.contacts.clear();
        this.lastSupportNormal = null;
        this.lastSupportVelocity = null;
        grounded = false;
      } else {
        this.landingBouncesRemaining = 0;
      }
      this.jump.onLanding(now, supportNormal, supportSurfaceVelocity);
    } else if (grounded) {
      this.state.lastGroundedAtMs = now;
    }
    if (grounded && supportNormal) {
      this.lastSupportNormal = { ...supportNormal };
      this.lastSupportVelocity = { ...supportSurfaceVelocity };
    }

    this.state.grounded = grounded;
    if (!grounded && this.state.pendingJumpUntilMs !== null && this.state.pendingJumpUntilMs < now) {
      this.state.pendingJumpUntilMs = null;
      this.state.pendingJumpStrength = 0.5;
    }
    const snapshot = this.body.getSnapshot();
    const capped = {
      x: clamp(snapshot.velocity.x, -this.config.limits.maxHorizontalSpeed, this.config.limits.maxHorizontalSpeed),
      y: clamp(snapshot.velocity.y, -this.config.limits.maxUpwardSpeed, this.config.limits.maxDownwardSpeed),
    };
    if (capped.x !== snapshot.velocity.x || capped.y !== snapshot.velocity.y) this.body.setVelocity(capped);
    this.lastGrounded = grounded;
    this.prePhysicsVelocity = null;
    return { landed, grounded };
  }

  /** Apply a one-shot percentage boost while preserving the ball's travel direction. */
  applySpeedSpinBoost(speedBoostPercent: number, spinBoostPercent: number): {
    speedBefore: number; speedAfter: number; spinBefore: number; spinAfter: number;
  } {
    const snapshot = this.body.getSnapshot();
    const speedBefore = Math.hypot(snapshot.velocity.x, snapshot.velocity.y);
    const speedFactor = 1 + clamp(speedBoostPercent, 0, 200) / 100;
    const velocity = {
      x: clamp(snapshot.velocity.x * speedFactor, -this.config.limits.maxHorizontalSpeed, this.config.limits.maxHorizontalSpeed),
      y: clamp(snapshot.velocity.y * speedFactor, -this.config.limits.maxUpwardSpeed, this.config.limits.maxDownwardSpeed),
    };
    this.body.setVelocity(velocity);

    const spinBefore = snapshot.angularVelocity;
    const spinPercent = clamp(spinBoostPercent, 0, 300);
    const spinFactor = 1 + spinPercent / 100;
    // If the ball is moving but has almost no spin yet (for example, just after
    // leaving a spring), seed a gentle rolling spin so the pickup is still felt.
    const rollingSpin = spinPercent > 0 && speedBefore > 1
      ? Math.sign(snapshot.velocity.x || snapshot.velocity.y || 1)
        * (speedBefore / Math.max(1, this.config.ball.radiusPx)) * FIXED_STEP_SECONDS
      : 0;
    const spinBase = Math.abs(spinBefore) > 0.0001 ? spinBefore : rollingSpin;
    const spinAfter = spinBase * spinFactor;
    this.body.setAngularVelocity(spinAfter);
    this.body.setAwake();

    return {
      speedBefore,
      speedAfter: Math.hypot(velocity.x, velocity.y),
      spinBefore,
      spinAfter,
    };
  }

  /** Launches the ball upward and adds forward speed without applying extra spin. */
  applyPartyPopperImpulse(upwardLaunchSpeed: number, forwardBoost: number): {
    direction: -1 | 1;
    speedBefore: number;
    speedAfter: number;
  } {
    const snapshot = this.body.getSnapshot();
    const speedBefore = Math.hypot(snapshot.velocity.x, snapshot.velocity.y);
    const direction: -1 | 1 = Math.abs(snapshot.velocity.x) > 5
      ? (snapshot.velocity.x > 0 ? 1 : -1)
      : this.lastHorizontalDirection;
    this.lastHorizontalDirection = direction;
    this.pendingWallImpact = null;
    this.pendingSpringImpact = null;
    const velocity = {
      x: clamp(
        snapshot.velocity.x + direction * Math.max(0, forwardBoost),
        -this.config.limits.maxHorizontalSpeed,
        this.config.limits.maxHorizontalSpeed,
      ),
      y: clamp(
        Math.min(snapshot.velocity.y, -Math.max(0, upwardLaunchSpeed)),
        -this.config.limits.maxUpwardSpeed,
        this.config.limits.maxDownwardSpeed,
      ),
    };
    this.body.setVelocity(velocity);
    this.body.setAwake();

    // Treat this as a real takeoff so ground contacts and air-boost state do
    // not remain latched from the frame in which the popper was collected.
    this.contacts.clear();
    this.lastSupportNormal = null;
    this.lastSupportVelocity = null;
    this.lastGrounded = false;
    this.state.grounded = false;
    this.state.lastGroundedAtMs = -Infinity;
    this.jump.reset();
    this.state.takeoffAtMs = this.clock.nowMs;
    this.state.airBoostAvailable = true;
    this.state.airBoostUsed = false;
    this.landingBouncesRemaining = this.config.landingBounce.maxBounces;

    return {
      direction,
      speedBefore,
      speedAfter: Math.hypot(velocity.x, velocity.y),
    };
  }

  /** Pierce a removed breakable solid, retaining the incoming direction. */
  breakThroughTerrain(
    incomingVelocity: { x: number; y: number },
    normal: { x: number; y: number },
    velocityRetention: number,
    separationDistancePx = 5,
  ): void {
    const normalSpeed = incomingVelocity.x * normal.x + incomingVelocity.y * normal.y;
    if (normalSpeed >= 0) return;
    const position = this.body.getSnapshot().position;
    this.body.setPosition({
      x: position.x + normal.x * separationDistancePx,
      y: position.y + normal.y * separationDistancePx,
    });
    this.body.setVelocity({
      x: incomingVelocity.x * velocityRetention,
      y: incomingVelocity.y * velocityRetention,
    });
    this.body.setAwake();
    this.contacts.clear();
    this.lastSupportNormal = null;
    this.lastSupportVelocity = null;
    this.lastGrounded = false;
    this.state.grounded = false;
  }

  resetAt(x: number, y: number): void {
    this.body.setPosition({ x, y });
    this.body.setVelocity({ x: 0, y: 0 });
    this.body.setAngularVelocity(0);
    this.body.setAwake();
    this.contacts.clear();
    this.lastSupportNormal = null;
    this.lastSupportVelocity = null;
    this.pendingWallImpact = null;
    this.pendingSpringImpact = null;
    this.wallBounceContacts.clear();
    this.rollingSupportBounceContacts.clear();
    this.prePhysicsVelocity = null;
    this.landingBouncesRemaining = 0;
    this.jump.reset();
    this.state.grounded = false;
    this.state.lastGroundedAtMs = -Infinity;
    this.state.horizontalActionReadyAtMs = this.clock.nowMs;
    this.lastGrounded = false;
  }

  rebuildBody(radiusPx: number): void {
    const current = this.body.getSnapshot();
    this.body.destroy();
    this.body = this.createBody(current.position, radiusPx);
    if (this.spawnPaused) this.body.setStatic?.(true);
    this.body.setVelocity(current.velocity);
    this.body.setAngularVelocity(current.angularVelocity);
  }

  dispose(): void { this.unsubscribePhysicsEvents(); this.body.destroy(); this.contacts.clear(); }

  private applyPendingSpringImpulse(): boolean {
    const impact = this.pendingSpringImpact;
    this.pendingSpringImpact = null;
    if (!impact || impact.impulse <= 0) return false;

    const normalVelocity = impact.incomingVelocity.x * impact.normal.x
      + impact.incomingVelocity.y * impact.normal.y;
    // The mapper only emits spring impacts for a new contact while moving
    // toward or tangentially across the selected surface.
    if (normalVelocity > 1) return false;

    const normalX = normalVelocity * impact.normal.x;
    const normalY = normalVelocity * impact.normal.y;
    const tangentX = impact.incomingVelocity.x - normalX;
    const tangentY = impact.incomingVelocity.y - normalY;
    const position = this.body.getSnapshot().position;
    this.body.setPosition({
      x: position.x + impact.normal.x * this.config.springSurface.separationDistancePx,
      y: position.y + impact.normal.y * this.config.springSurface.separationDistancePx,
    });
    // `impulse` is a fixed outgoing speed along the surface normal, not an
    // additive velocity delta. Repeated contacts therefore reproduce the
    // same launch energy instead of accumulating energy on every bounce.
    this.body.setVelocity({
      x: tangentX * this.config.springSurface.tangentRetention + impact.normal.x * impact.impulse,
      y: tangentY * this.config.springSurface.tangentRetention + impact.normal.y * impact.impulse,
    });

    // Horizontal spring surfaces (top/bottom) preserve the current roll.
    // Side and inclined surfaces reverse spin exactly like a solid wall.
    // A small tolerance avoids reacting to floating-point noise in an otherwise
    // horizontal normal; the retention is shared with ordinary wall impacts.
    if (Math.abs(impact.normal.x) > 0.05) {
      const angularVelocity = this.body.getSnapshot().angularVelocity;
      this.body.setAngularVelocity(-angularVelocity * this.config.wallBounce.spinRetention);
    }

    this.body.setAwake();
    this.contacts.clear();
    this.lastSupportNormal = null;
    this.lastSupportVelocity = null;
    this.lastGrounded = false;
    this.state.grounded = false;
    this.state.lastGroundedAtMs = -Infinity;
    this.jump.reset();
    // A spring launch is an airborne takeoff too. Arm the same finite sequence
    // of damped landing hops used after a manual jump, including when the ball
    // later lands on a dynamic/movable block.
    this.landingBouncesRemaining = this.config.landingBounce.maxBounces;
    return true;
  }

  private applyPendingWallBounce(): boolean {
    const impact = this.pendingWallImpact;
    this.pendingWallImpact = null;
    if (!impact) return false;
    const surfaceVelocity = impact.surfaceVelocity ?? { x: 0, y: 0 };
    const relativeIncomingVelocity = {
      x: impact.incomingVelocity.x - surfaceVelocity.x,
      y: impact.incomingVelocity.y - surfaceVelocity.y,
    };
    if (impact.reboundKind === 'incline'
      ? !isMeaningfulInclinedSurfaceImpact(impact.impactSpeed, impact.incomingVelocity)
      : impact.reboundKind === 'rollingObject'
        ? !isMeaningfulRollingObjectImpact(impact.impactSpeed, relativeIncomingVelocity)
        : impact.impactSpeed < this.config.wallBounce.minimumImpactSpeed) return false;

    const normalLength = Math.hypot(impact.normal.x, impact.normal.y);
    if (!Number.isFinite(normalLength) || normalLength < 1e-6) return false;
    const nx = impact.normal.x / normalLength;
    const ny = impact.normal.y / normalLength;
    const incoming = {
      x: impact.incomingVelocity.x - surfaceVelocity.x,
      y: impact.incomingVelocity.y - surfaceVelocity.y,
    };
    const normalVelocity = incoming.x * nx + incoming.y * ny;
    if (normalVelocity >= 0) return false;

    const normalX = normalVelocity * nx;
    const normalY = normalVelocity * ny;
    const tangentX = incoming.x - normalX;
    const tangentY = incoming.y - normalY;
    // Ordinary terrain is passive: restitution may retain part of the
    // incoming normal speed, but it must never impose a minimum kick. A fixed
    // outgoing-speed floor turns gentle contacts into energy sources and can
    // make a ball accelerate forever between two nearby surfaces.
    const normalRestitution = clamp(this.config.wallBounce.restitution, 0, 1);
    const tangentRetention = clamp(this.config.wallBounce.tangentRetention, 0, 1);
    const outgoingNormalSpeed = Math.max(0, -normalVelocity) * normalRestitution;

    // Move a few pixels away from the contact manifold. Without this small
    // separation, Matter can keep the ball in the same active pair and its
    // solver may cancel the rebound on the next frame.
    const position = this.body.getSnapshot().position;
    const separation = Math.max(
      this.config.wallBounce.separationDistancePx,
      Math.min(8, impact.penetrationDepth + this.config.wallBounce.separationDistancePx),
    );
    this.body.setPosition({ x: position.x + nx * separation, y: position.y + ny * separation });
    this.body.setVelocity({
      x: tangentX * tangentRetention + nx * outgoingNormalSpeed + surfaceVelocity.x,
      y: tangentY * tangentRetention + ny * outgoingNormalSpeed + surfaceVelocity.y,
    });
    // True wall impacts reverse the spin. A rebound from an inclined running
    // surface preserves the current roll so the ball does not lose its rolling
    // motion when it briefly leaves the slope.
    if (impact.reboundKind !== 'incline') {
      const angularVelocity = this.body.getSnapshot().angularVelocity;
      this.body.setAngularVelocity(-angularVelocity * this.config.wallBounce.spinRetention);
    }
    this.body.setAwake();
    this.lastGrounded = false;
    this.state.grounded = false;
    this.state.lastGroundedAtMs = -Infinity;
    return true;
  }

  private applyRollingObjectLandingBounce(
    normal: { x: number; y: number },
    surfaceVelocity: { x: number; y: number },
  ): boolean {
    const absoluteIncoming = this.prePhysicsVelocity ?? this.body.getSnapshot().velocity;
    const relativeIncoming = {
      x: absoluteIncoming.x - surfaceVelocity.x,
      y: absoluteIncoming.y - surfaceVelocity.y,
    };
    const normalVelocity = relativeIncoming.x * normal.x + relativeIncoming.y * normal.y;
    const impactSpeed = -normalVelocity;
    if (impactSpeed < MIN_ROLLING_OBJECT_LANDING_IMPACT_SPEED) return false;

    // The rolling object can transfer energy through its motion, but the
    // rebound relative to that surface must remain dissipative. Do not impose
    // a minimum outgoing speed on this passive contact.
    const outgoingNormalSpeed = impactSpeed * clamp(this.config.landingBounce.restitution, 0, 1);
    const tangentRetention = clamp(this.config.landingBounce.tangentRetention, 0, 1);
    const tangentX = relativeIncoming.x - normalVelocity * normal.x;
    const tangentY = relativeIncoming.y - normalVelocity * normal.y;
    const position = this.body.getSnapshot().position;
    this.body.setPosition({
      x: position.x + normal.x * Math.max(3, this.config.landingBounce.separationDistancePx),
      y: position.y + normal.y * Math.max(3, this.config.landingBounce.separationDistancePx),
    });
    this.body.setVelocity({
      x: tangentX * tangentRetention + normal.x * outgoingNormalSpeed + surfaceVelocity.x,
      y: tangentY * tangentRetention + normal.y * outgoingNormalSpeed + surfaceVelocity.y,
    });
    this.body.setAwake();
    return true;
  }

  private applyLandingBounce(
    normal: { x: number; y: number },
    surfaceVelocity: { x: number; y: number } = { x: 0, y: 0 },
  ): boolean {
    const absoluteIncoming = this.prePhysicsVelocity ?? this.body.getSnapshot().velocity;
    const incoming = {
      x: absoluteIncoming.x - surfaceVelocity.x,
      y: absoluteIncoming.y - surfaceVelocity.y,
    };
    const normalVelocity = incoming.x * normal.x + incoming.y * normal.y;
    const impactSpeed = -normalVelocity;
    if (impactSpeed < this.config.landingBounce.minimumImpactSpeed) return false;

    const outgoingNormalSpeed = impactSpeed * clamp(this.config.landingBounce.restitution, 0, 1);
    const tangentRetention = clamp(this.config.landingBounce.tangentRetention, 0, 1);
    if (outgoingNormalSpeed < this.config.landingBounce.minimumOutgoingSpeed) return false;

    const normalX = normalVelocity * normal.x;
    const normalY = normalVelocity * normal.y;
    const tangentX = incoming.x - normalX;
    const tangentY = incoming.y - normalY;
    const position = this.body.getSnapshot().position;
    this.body.setPosition({
      x: position.x + normal.x * this.config.landingBounce.separationDistancePx,
      y: position.y + normal.y * this.config.landingBounce.separationDistancePx,
    });
    this.body.setVelocity({
      x: tangentX * tangentRetention + normal.x * outgoingNormalSpeed + surfaceVelocity.x,
      y: tangentY * tangentRetention + normal.y * outgoingNormalSpeed + surfaceVelocity.y,
    });
    this.body.setAwake();
    return true;
  }

  private applyHorizontal(action: Extract<PlayerAction, { type: 'MOVE_LEFT' | 'MOVE_RIGHT' }>, nowMs: number): void {
    if (nowMs < this.state.horizontalActionReadyAtMs) return;
    const amount = lerp(
      this.config.horizontalControl.minVelocityDelta,
      this.config.horizontalControl.maxVelocityDelta,
      clamp(action.strength, 0, 1),
    );
    const airMultiplier = this.state.grounded ? 1 : this.config.horizontalControl.airControlMultiplier;
    const direction = action.type === 'MOVE_RIGHT' ? 1 : -1;
    this.lastHorizontalDirection = direction;
    const current = this.body.getSnapshot().velocity;
    const supportNormal = this.state.grounded
      ? this.contacts.getSupportNormal(nowMs) ?? this.lastSupportNormal
      : null;
    const uphillTangent = supportNormal ? getUphillSurfaceTangent(supportNormal) : null;
    let deltaX = direction * amount * airMultiplier;
    let deltaY = 0;

    if (uphillTangent && supportNormal) {
      // Directional input follows the ramp tangent while grounded. On a steep
      // ramp a purely horizontal velocity delta is mostly removed by the
      // collision solver, which makes uphill control feel unresponsive. Apply
      // the intended drive along the surface instead, in either direction.
      const tangent = uphillTangent.x * direction >= 0
        ? uphillTangent
        : { x: -uphillTangent.x, y: -uphillTangent.y };
      const supportNormalLength = Math.hypot(supportNormal.x, supportNormal.y) || 1;
      const slopeAngleDegrees = Math.acos(
        clamp(-supportNormal.y / supportNormalLength, -1, 1),
      ) * 180 / Math.PI;
      const slopeDriveMultiplier = 1 + clamp((slopeAngleDegrees - 20) / 65, 0, 1) * 0.2;
      const tangentDelta = amount * airMultiplier * slopeDriveMultiplier;
      deltaX = tangent.x * tangentDelta;
      deltaY = tangent.y * tangentDelta;
    }

    const nextX = clamp(
      current.x + deltaX,
      -this.config.horizontalControl.maxHorizontalSpeed,
      this.config.horizontalControl.maxHorizontalSpeed,
    );
    const nextY = clamp(
      current.y + deltaY,
      -this.config.limits.maxUpwardSpeed,
      this.config.limits.maxDownwardSpeed,
    );
    this.body.setVelocity({ x: nextX, y: nextY });
    this.body.setAwake();
    this.state.horizontalActionReadyAtMs = nowMs + this.config.horizontalControl.actionCooldownMs;
  }

  private createBody(position: { x: number; y: number }, radiusPx = this.config.ball.radiusPx): IPhysicsBody {
    return this.world.createBall(position, {
      radiusPx, mass: this.config.ball.mass, restitution: this.config.ball.restitution,
      friction: this.config.ball.friction, frictionStatic: this.config.ball.frictionStatic,
      frictionAir: this.config.ball.frictionAir, fixedRotation: this.config.ball.fixedRotation,
    });
  }
}
