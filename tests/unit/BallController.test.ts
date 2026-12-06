import { describe, expect, it } from 'vitest';
import { createPhysicsConfig } from '../../src/config/physics.defaults';
import { GameClock } from '../../src/core/GameClock';
import type { PlayerAction } from '../../src/input/PlayerAction';
import { BallController } from '../../src/player/BallController';
import type { IPhysicsBody } from '../../src/physics/IPhysicsBody';
import type { IPhysicsWorld } from '../../src/physics/IPhysicsWorld';
import type { BallPhysicsOptions, BirdPhysicsOptions, BombPhysicsOptions, DemonPhysicsOptions, PlatformSwitchPhysicsOptions, VomitEnemyPhysicsOptions, MovableBoxOptions, PhysicsEvent, SensorOptions, StaticBoxOptions, StaticPolygonOptions, Vector2 } from '../../src/physics/PhysicsTypes';
import { polygonEdgeOutwardNormal } from '../../src/utils/GeometryUtils';

class FakeBody implements IPhysicsBody {
  position: Vector2;
  velocity: Vector2 = { x: 0, y: 0 };
  angle = 0;
  angularVelocity = 0;
  destroyed = false;
  isStatic = false;
  constructor(position: Vector2) { this.position = { ...position }; }
  getSnapshot() { return { position: { ...this.position }, velocity: { ...this.velocity }, angle: this.angle, angularVelocity: this.angularVelocity }; }
  setPosition(value: Vector2): void { this.position = { ...value }; }
  setVelocity(value: Vector2): void { this.velocity = { ...value }; }
  addVelocityDelta(value: Vector2): void { this.velocity.x += value.x; this.velocity.y += value.y; }
  setAngularVelocity(value: number): void { this.angularVelocity = value; }
  setAwake(): void {}
  setStatic(value: boolean): void { this.isStatic = value; }
  destroy(): void { this.destroyed = true; }
}

class FakeWorld implements IPhysicsWorld {
  body: FakeBody | null = null;
  private readonly listeners = new Set<(event: PhysicsEvent) => void>();
  step(): void {}
  createBall(position: Vector2, _options: BallPhysicsOptions): IPhysicsBody { this.body = new FakeBody(position); return this.body; }
  createStaticBox(_definition: StaticBoxOptions): void {}
  createStaticPolygon(_definition: StaticPolygonOptions): void {}
  createStatue(_definition: Parameters<IPhysicsWorld['createStatue']>[0]): void {}
  createRescueCage(_definition: Parameters<IPhysicsWorld['createRescueCage']>[0]): void {}
  createRocket(_definition: Parameters<IPhysicsWorld['createRocket']>[0]): void {}
  launchRocket(_id: string): void {}
  removeRocket(_id: string): void {}
  createSpikeSensor(_definition: Parameters<IPhysicsWorld['createSpikeSensor']>[0]): void {}
  createMovableBox(_definition: MovableBoxOptions): void {}
  createBot(): void {}
  createBird(_definition: BirdPhysicsOptions): void {}
  createBomb(_definition: BombPhysicsOptions): void {}
  createRollingObject(_definition: import('../../src/physics/PhysicsTypes').RollingObjectPhysicsOptions): void {}
  createCollectible(_definition: import('../../src/physics/PhysicsTypes').ResourceCollectiblePhysicsOptions): void {}
  getCollectibleSnapshots(): import('../../src/physics/PhysicsTypes').CollectibleBodySnapshot[] { return []; }
  applyBotPartyPopperImpulse(): import('../../src/physics/PhysicsTypes').PartyPopperLaunchResult | null { return null; }
  createVomitEnemy(_definition: VomitEnemyPhysicsOptions): void {}
  createRadioactiveEnemy(_definition: import('../../src/physics/PhysicsTypes').RadiationEnemyPhysicsOptions): void {}
  createArtilleryCannon(_definition: import('../../src/physics/PhysicsTypes').ArtilleryCannonPhysicsOptions): void {}
  createDemonEnemy(_definition: DemonPhysicsOptions): void {}
  createPlatformSwitch(_definition: PlatformSwitchPhysicsOptions): void {}
  removeTerrainBody(_id: string): void {}
  createSensor(_definition: SensorOptions): void {}
  removeSensor(_id: string): void {}
  removeLevelBodies(): void {}
  setGravity(): void {}
  setTimeScale(): void {}
  onPhysicsEvent(listener: (event: PhysicsEvent) => void): () => void { this.listeners.add(listener); return () => this.listeners.delete(listener); }
  emit(event: PhysicsEvent): void { for (const listener of this.listeners) listener(event); }
}

const action = (type: 'MOVE_LEFT' | 'MOVE_RIGHT', strength: number): PlayerAction => ({
  type, strength, source: 'keyboard', timestamp: 0,
});

describe('BallController', () => {
  it('freezes the body and ignores input until the spawn reveal is complete', () => {
    const world = new FakeWorld();
    const ball = new BallController(world, createPhysicsConfig(), new GameClock(), { x: 20, y: 20 });
    const body = world.body!;

    ball.setSpawnPaused(true);
    ball.stepBeforePhysics([action('MOVE_RIGHT', 1)]);
    ball.stepAfterPhysics();

    expect(ball.isSpawnPaused).toBe(true);
    expect(body.isStatic).toBe(true);
    expect(ball.snapshot.velocity).toEqual({ x: 0, y: 0 });

    ball.setSpawnPaused(false);
    expect(ball.isSpawnPaused).toBe(false);
    expect(body.isStatic).toBe(false);
    expect(ball.snapshot.position).toEqual({ x: 20, y: 20 });
    ball.dispose();
  });

  it('converts direction changes into additive horizontal momentum', () => {
    const world = new FakeWorld();
    const clock = new GameClock();
    const ball = new BallController(world, createPhysicsConfig(), clock, { x: 20, y: 20 });
    ball.state.grounded = true;
    ball.stepBeforePhysics([action('MOVE_RIGHT', 0.5)]);
    expect(ball.snapshot.velocity.x).toBeGreaterThan(0);
    clock.advance(100);
    ball.stepBeforePhysics([action('MOVE_LEFT', 1)]);
    expect(ball.snapshot.velocity.x).toBeLessThan(0);
    ball.dispose();
  });

  it('launches upward and boosts horizontally in the current travel direction without adding spin', () => {
    const world = new FakeWorld();
    const clock = new GameClock();
    const config = createPhysicsConfig();
    const ball = new BallController(world, config, clock, { x: 20, y: 20 });
    ball.currentBody.setVelocity({ x: 180, y: 260 });
    ball.currentBody.setAngularVelocity(0.12);
    ball.state.grounded = true;

    const result = ball.applyPartyPopperImpulse(700, 240);

    expect(result.direction).toBe(1);
    expect(ball.snapshot.velocity).toEqual({ x: 420, y: -700 });
    expect(ball.snapshot.angularVelocity).toBe(0.12);
    expect(ball.state.grounded).toBe(false);
    expect(ball.state.airBoostAvailable).toBe(true);
    expect(ball.state.takeoffAtMs).toBe(clock.nowMs);
    ball.dispose();
  });

  it('boosts to the left when the ball is travelling left and always redirects a fall upward', () => {
    const world = new FakeWorld();
    const ball = new BallController(world, createPhysicsConfig(), new GameClock(), { x: 20, y: 20 });
    ball.currentBody.setVelocity({ x: -130, y: 420 });

    const result = ball.applyPartyPopperImpulse(560, 300);

    expect(result.direction).toBe(-1);
    expect(ball.snapshot.velocity).toEqual({ x: -430, y: -560 });
    ball.dispose();
  });

  it('uses the last horizontal input when the ball has almost no horizontal speed', () => {
    const world = new FakeWorld();
    const ball = new BallController(world, createPhysicsConfig(), new GameClock(), { x: 20, y: 20 });
    ball.stepBeforePhysics([action('MOVE_LEFT', 0.6)]);
    ball.currentBody.setVelocity({ x: 0, y: 0 });

    const result = ball.applyPartyPopperImpulse(500, 180);

    expect(result.direction).toBe(-1);
    expect(ball.snapshot.velocity).toEqual({ x: -180, y: -500 });
    ball.dispose();
  });

  it('increases both linear speed and axial spin by the configured percentages', () => {
    const world = new FakeWorld();
    const config = createPhysicsConfig();
    const ball = new BallController(world, config, new GameClock(), { x: 20, y: 20 });
    ball.currentBody.setVelocity({ x: 240, y: -60 });
    ball.currentBody.setAngularVelocity(0.08);

    const result = ball.applySpeedSpinBoost(25, 50);

    expect(result.speedBefore).toBeCloseTo(Math.hypot(240, -60));
    expect(result.speedAfter).toBeCloseTo(result.speedBefore * 1.25);
    expect(ball.snapshot.velocity.x).toBeCloseTo(300);
    expect(ball.snapshot.velocity.y).toBeCloseTo(-75);
    expect(result.spinAfter).toBeCloseTo(0.12);
    expect(ball.snapshot.angularVelocity).toBeCloseTo(0.12);
    ball.dispose();
  });

  it('does not add spin when a pickup has a zero spin percentage', () => {
    const world = new FakeWorld();
    const ball = new BallController(world, createPhysicsConfig(), new GameClock(), { x: 20, y: 20 });
    ball.currentBody.setVelocity({ x: 300, y: 0 });

    const result = ball.applySpeedSpinBoost(20, 0);

    expect(result.speedAfter).toBeCloseTo(360);
    expect(result.spinAfter).toBe(0);
    ball.dispose();
  });

  it('seeds a gentle rolling spin when a moving ball has no current spin', () => {
    const world = new FakeWorld();
    const config = createPhysicsConfig();
    const ball = new BallController(world, config, new GameClock(), { x: 20, y: 20 });
    ball.currentBody.setVelocity({ x: 300, y: 0 });

    const result = ball.applySpeedSpinBoost(20, 50);

    expect(result.speedAfter).toBeCloseTo(360);
    expect(result.spinAfter).toBeGreaterThan(0);
    expect(result.spinAfter).toBeCloseTo((300 / config.ball.radiusPx / 60) * 1.5);
    ball.dispose();
  });

  it('launches a jump after receiving an upward terrain support contact', () => {
    const world = new FakeWorld();
    const clock = new GameClock();
    const ball = new BallController(world, createPhysicsConfig(), clock, { x: 20, y: 20 });
    world.emit({
      type: 'BALL_TERRAIN_CONTACT_ACTIVE',
      terrainId: 'floor',
      supportNormal: { x: 0, y: -1 },
      impactSpeed: 0,
    });
    ball.stepAfterPhysics();
    expect(ball.state.grounded).toBe(true);

    const jump: PlayerAction = { type: 'JUMP', strength: 1, source: 'keyboard', timestamp: 0 };
    clock.advance(1000 / 60);
    ball.stepBeforePhysics([jump]);
    let launched = false;
    for (let i = 0; i < 4; i += 1) {
      clock.advance(1000 / 60);
      launched = ball.stepBeforePhysics([]) || launched;
    }

    expect(launched).toBe(true);
    expect(ball.snapshot.velocity.y).toBeLessThan(0);
    expect(ball.state.airBoostAvailable).toBe(true);
    ball.dispose();
  });

  it('bounces away from a vertical wall while preserving part of the tangential speed', () => {
    const world = new FakeWorld();
    const clock = new GameClock();
    const config = createPhysicsConfig();
    const ball = new BallController(world, config, clock, { x: 20, y: 20 });
    ball.currentBody.setVelocity({ x: 600, y: 120 });

    world.emit({
      type: 'BALL_WALL_IMPACT',
      terrainId: 'wall',
      normal: { x: -1, y: 0 },
      incomingVelocity: { x: 600, y: 120 },
      contactPoint: { x: 118, y: 100 },
      impactSpeed: 600,
      penetrationDepth: 2,
    });
    ball.stepAfterPhysics();

    expect(ball.snapshot.velocity.x).toBeCloseTo(-600 * config.wallBounce.restitution);
    expect(ball.snapshot.velocity.y).toBeCloseTo(120 * config.wallBounce.tangentRetention);
    ball.dispose();
  });

  it('reverses the ball spin when it bounces off a vertical wall', () => {
    const world = new FakeWorld();
    const clock = new GameClock();
    const config = createPhysicsConfig();
    const ball = new BallController(world, config, clock, { x: 20, y: 20 });
    ball.currentBody.setVelocity({ x: 500, y: 0 });
    ball.currentBody.setAngularVelocity(8);

    world.emit({
      type: 'BALL_WALL_IMPACT',
      terrainId: 'wall',
      normal: { x: -1, y: 0 },
      incomingVelocity: { x: 500, y: 0 },
      contactPoint: { x: 118, y: 100 },
      impactSpeed: 500,
      penetrationDepth: 1,
    });
    ball.stepAfterPhysics();

    expect(ball.snapshot.angularVelocity).toBeCloseTo(-8 * config.wallBounce.spinRetention);
    ball.dispose();
  });

  it('performs three progressively smaller hops after landing from a jump', () => {
    const world = new FakeWorld();
    const clock = new GameClock();
    const config = createPhysicsConfig();
    const ball = new BallController(world, config, clock, { x: 20, y: 20 });
    ball.state.takeoffAtMs = 0;

    const landWithDownwardSpeed = (speed: number) => {
      ball.currentBody.setVelocity({ x: 0, y: speed });
      ball.stepBeforePhysics([]);
      // Matter's collision solver has stopped the inward velocity by the time
      // BallController processes the contact event.
      ball.currentBody.setVelocity({ x: 0, y: 0 });
      world.emit({
        type: 'BALL_TERRAIN_CONTACT_ACTIVE',
        terrainId: 'floor',
        supportNormal: { x: 0, y: -1 },
        impactSpeed: speed,
      });
      clock.advance(1000 / 60);
      return ball.stepAfterPhysics();
    };

    const firstLanding = landWithDownwardSpeed(500);
    const firstHopSpeed = Math.abs(ball.snapshot.velocity.y);
    expect(firstLanding.landed).toBe(true);
    expect(firstLanding.grounded).toBe(false);
    expect(ball.snapshot.velocity.y).toBeLessThan(0);

    // Matter may report one more active contact immediately after takeoff.
    // A separating (upward) frame must not consume or cancel the next hop.
    ball.currentBody.setVelocity({ x: 0, y: -firstHopSpeed });
    ball.stepBeforePhysics([]);
    world.emit({
      type: 'BALL_TERRAIN_CONTACT_ACTIVE', terrainId: 'floor',
      supportNormal: { x: 0, y: -1 }, impactSpeed: firstHopSpeed,
    });
    clock.advance(1000 / 60);
    const separatingContact = ball.stepAfterPhysics();
    expect(separatingContact.landed).toBe(false);
    expect(separatingContact.grounded).toBe(false);

    const secondLanding = landWithDownwardSpeed(firstHopSpeed);
    const secondHopSpeed = Math.abs(ball.snapshot.velocity.y);
    expect(secondLanding.landed).toBe(true);
    expect(secondHopSpeed).toBeLessThan(firstHopSpeed);

    const thirdLanding = landWithDownwardSpeed(secondHopSpeed);
    const thirdHopSpeed = Math.abs(ball.snapshot.velocity.y);
    expect(thirdLanding.landed).toBe(true);
    expect(thirdHopSpeed).toBeLessThan(secondHopSpeed);
    expect(thirdHopSpeed).toBeGreaterThan(config.landingBounce.minimumOutgoingSpeed);

    const finalLanding = landWithDownwardSpeed(thirdHopSpeed);
    expect(finalLanding.landed).toBe(true);
    expect(finalLanding.grounded).toBe(true);
    expect(ball.snapshot.velocity.y).toBeCloseTo(0);
    ball.dispose();
  });

  it('bounces along an inclined support normal after a jump landing', () => {
    const world = new FakeWorld();
    const clock = new GameClock();
    const ball = new BallController(world, createPhysicsConfig(), clock, { x: 20, y: 20 });
    const normal = { x: -0.4, y: -Math.sqrt(1 - 0.4 ** 2) };
    const incoming = { x: -normal.x * 400, y: -normal.y * 400 };
    ball.state.takeoffAtMs = 0;
    ball.currentBody.setVelocity(incoming);
    ball.stepBeforePhysics([]);
    ball.currentBody.setVelocity({ x: 0, y: 0 });
    world.emit({
      type: 'BALL_TERRAIN_CONTACT_ACTIVE',
      terrainId: 'ramp',
      supportNormal: normal,
      impactSpeed: 400,
    });
    clock.advance(1000 / 60);
    const result = ball.stepAfterPhysics();
    const outgoing = ball.snapshot.velocity;

    expect(result.landed).toBe(true);
    expect(outgoing.x * normal.x + outgoing.y * normal.y).toBeGreaterThan(0);
    expect(outgoing.y).toBeLessThan(0);
    ball.dispose();
  });

  it('rebounds from a steep incline without retaining a grounded contact', () => {
    const world = new FakeWorld();
    const ball = new BallController(world, createPhysicsConfig(), new GameClock(), { x: 20, y: 20 });
    const angle = 72 * Math.PI / 180;
    const normal = { x: -Math.sin(angle), y: -Math.cos(angle) };
    const incomingVelocity = { x: -normal.x * 520, y: -normal.y * 520 };
    ball.currentBody.setVelocity(incomingVelocity);

    world.emit({
      type: 'BALL_TERRAIN_CONTACT_ACTIVE',
      terrainId: 'steep-ramp',
      supportNormal: normal,
      impactSpeed: 520,
    });
    world.emit({
      type: 'BALL_WALL_IMPACT',
      terrainId: 'steep-ramp',
      normal,
      incomingVelocity,
      contactPoint: { x: 20, y: 20 },
      impactSpeed: 520,
      penetrationDepth: 2,
    });
    const result = ball.stepAfterPhysics();
    const outgoing = ball.snapshot.velocity;

    expect(outgoing.x * normal.x + outgoing.y * normal.y).toBeGreaterThan(0);
    expect(result.grounded).toBe(false);
    expect(ball.state.grounded).toBe(false);
    ball.dispose();
  });

  it('stays grounded when a released movable block carries the ball through the physics step', () => {
    const world = new FakeWorld();
    const clock = new GameClock();
    const ball = new BallController(world, createPhysicsConfig(), clock, { x: 20, y: 20 });
    const surfaceVelocity = { x: 0, y: 8 };

    // The pre-step velocity is still zero, but Matter transfers the block's
    // small downward motion to the ball while resolving the active contact.
    ball.currentBody.setVelocity({ x: 0, y: 0 });
    ball.stepBeforePhysics([]);
    ball.currentBody.setVelocity(surfaceVelocity);
    world.emit({
      type: 'BALL_TERRAIN_CONTACT_ACTIVE',
      terrainId: 'sandbox-movable-crate',
      supportNormal: { x: 0, y: -1 },
      surfaceVelocity,
      supportKind: 'movable',
      impactSpeed: 0,
    });
    clock.advance(1000 / 60);

    const firstContact = ball.stepAfterPhysics();
    expect(firstContact.landed).toBe(true);
    expect(firstContact.grounded).toBe(true);

    // A continuous contact must remain grounded rather than being interpreted
    // as another landing after each tiny vertical movement of the crate.
    clock.advance(1000 / 60);
    ball.stepBeforePhysics([]);
    ball.currentBody.setVelocity(surfaceVelocity);
    world.emit({
      type: 'BALL_TERRAIN_CONTACT_ACTIVE',
      terrainId: 'sandbox-movable-crate',
      supportNormal: { x: 0, y: -1 },
      surfaceVelocity,
      supportKind: 'movable',
      impactSpeed: 0,
    });
    const sustainedContact = ball.stepAfterPhysics();

    expect(sustainedContact.landed).toBe(false);
    expect(sustainedContact.grounded).toBe(true);
    expect(ball.snapshot.velocity.y).toBeCloseTo(surfaceVelocity.y, 6);

    // The grounded state must be usable by the manual jump controller too.
    ball.stepBeforePhysics([{
      type: 'JUMP', strength: 0.5, source: 'keyboard', timestamp: clock.nowMs,
    }]);
    clock.advance(createPhysicsConfig().jump.anticipationMs);
    ball.stepBeforePhysics([]);
    expect(ball.snapshot.velocity.y).toBeLessThan(0);
    expect(ball.snapshot.velocity.y).toBeCloseTo(-createPhysicsConfig().jump.baseVelocity + surfaceVelocity.y, 6);
    ball.dispose();
  });

  it('bounces away from a moving rolling stone using the stone velocity as the reference frame', () => {
    const world = new FakeWorld();
    const config = createPhysicsConfig();
    const ball = new BallController(world, config, new GameClock(), { x: 20, y: 20 });
    ball.currentBody.setVelocity({ x: 0, y: 0 });
    world.emit({
      type: 'BALL_TERRAIN_CONTACT_STARTED',
      terrainId: 'rolling-stone',
      supportNormal: { x: -1, y: 0 },
      surfaceVelocity: { x: -220, y: 0 },
      impactSpeed: 220,
    });
    world.emit({
      type: 'BALL_WALL_IMPACT',
      terrainId: 'rolling-stone',
      normal: { x: -1, y: 0 },
      incomingVelocity: { x: 0, y: 0 },
      surfaceVelocity: { x: -220, y: 0 },
      contactPoint: { x: 20, y: 20 },
      impactSpeed: 220,
      penetrationDepth: 2,
      reboundKind: 'rollingObject',
    });

    ball.stepAfterPhysics();
    expect(ball.snapshot.velocity.x).toBeLessThan(-220);
    expect(ball.state.grounded).toBe(false);
    ball.dispose();
  });

  it('dissipates a light side impact against a rolling stone relative to the stone', () => {
    const world = new FakeWorld();
    const ball = new BallController(world, createPhysicsConfig(), new GameClock(), { x: 20, y: 20 });
    ball.currentBody.setVelocity({ x: 0, y: 0 });
    world.emit({
      type: 'BALL_WALL_IMPACT',
      terrainId: 'rolling-stone',
      normal: { x: -1, y: 0 },
      incomingVelocity: { x: 0, y: 0 },
      surfaceVelocity: { x: -8, y: 0 },
      contactPoint: { x: 20, y: 20 },
      impactSpeed: 8,
      penetrationDepth: 1,
      reboundKind: 'rollingObject',
    });

    ball.stepAfterPhysics();
    const outgoingRelativeSpeed = Math.abs(ball.snapshot.velocity.x - (-8));
    expect(ball.snapshot.velocity.x).toBeCloseTo(-14.88, 5);
    expect(outgoingRelativeSpeed).toBeLessThan(8);
    expect(ball.state.grounded).toBe(false);
    ball.dispose();
  });

  it('gives a hard landing on a rolling stone a single controlled hop', () => {
    const world = new FakeWorld();
    const ball = new BallController(world, createPhysicsConfig(), new GameClock(), { x: 20, y: 20 });
    ball.currentBody.setVelocity({ x: 0, y: 100 });
    world.emit({
      type: 'BALL_TERRAIN_CONTACT_STARTED',
      terrainId: 'rolling-stone',
      supportNormal: { x: 0, y: -1 },
      surfaceVelocity: { x: 0, y: 0 },
      impactSpeed: 100,
    });

    const result = ball.stepAfterPhysics();
    expect(result.landed).toBe(true);
    expect(result.grounded).toBe(false);
    expect(ball.snapshot.velocity.y).toBeLessThan(-20);
    ball.dispose();
  });

  it('remains jumpable after a gentle landing on the top of a rolling stone', () => {
    const world = new FakeWorld();
    const clock = new GameClock();
    const config = createPhysicsConfig();
    const ball = new BallController(world, config, clock, { x: 20, y: 20 });
    ball.currentBody.setVelocity({ x: 0, y: 10 });
    world.emit({
      type: 'BALL_TERRAIN_CONTACT_ACTIVE',
      terrainId: 'rolling-stone',
      supportNormal: { x: 0, y: -1 },
      surfaceVelocity: { x: 0, y: 0 },
      impactSpeed: 10,
    });

    expect(ball.stepAfterPhysics().grounded).toBe(true);
    ball.stepBeforePhysics([{ type: 'JUMP', strength: 1, source: 'keyboard', timestamp: 0 }]);
    clock.advance(config.jump.anticipationMs);
    ball.stepBeforePhysics([]);
    expect(ball.snapshot.velocity.y).toBeLessThan(-config.jump.baseVelocity);
    ball.dispose();
  });

  it('can jump from the top of a moving rolling stone and inherits its surface velocity', () => {
    const world = new FakeWorld();
    const clock = new GameClock();
    const config = createPhysicsConfig();
    const ball = new BallController(world, config, clock, { x: 20, y: 20 });
    const surfaceVelocity = { x: 90, y: 12 };
    // Simulate Matter transferring the rock's motion during collision
    // resolution: the pre-step player velocity differs from the resolved one.
    ball.currentBody.setVelocity({ x: 0, y: 0 });
    world.emit({
      type: 'BALL_TERRAIN_CONTACT_ACTIVE',
      terrainId: 'rolling-stone',
      supportNormal: { x: 0, y: -1 },
      surfaceVelocity,
      impactSpeed: 0,
    });
    ball.stepBeforePhysics([]);
    ball.currentBody.setVelocity(surfaceVelocity);

    expect(ball.stepAfterPhysics().grounded).toBe(true);
    ball.stepBeforePhysics([{ type: 'JUMP', strength: 1, source: 'keyboard', timestamp: 0 }]);
    clock.advance(config.jump.anticipationMs);
    expect(ball.stepBeforePhysics([])).toBe(true);
    expect(Math.abs(ball.snapshot.velocity.x - surfaceVelocity.x)).toBeLessThan(3);
    expect(ball.snapshot.velocity.y).toBeLessThan(-config.jump.baseVelocity);
    expect(ball.state.grounded).toBe(false);
    ball.dispose();
  });

  it('keeps rolling motion and spin during a low-normal-speed slope contact', () => {
    const world = new FakeWorld();
    const ball = new BallController(world, createPhysicsConfig(), new GameClock(), { x: 20, y: 20 });
    const angle = 68 * Math.PI / 180;
    const normal = { x: -Math.sin(angle), y: -Math.cos(angle) };
    const tangent = { x: -normal.y, y: normal.x };
    const incomingVelocity = {
      x: tangent.x * 700 - normal.x * 4,
      y: tangent.y * 700 - normal.y * 4,
    };
    ball.currentBody.setVelocity(incomingVelocity);
    ball.currentBody.setAngularVelocity(2.4);

    world.emit({
      type: 'BALL_TERRAIN_CONTACT_ACTIVE',
      terrainId: 'rolling-ramp',
      supportNormal: normal,
      impactSpeed: 700,
    });
    world.emit({
      type: 'BALL_WALL_IMPACT',
      terrainId: 'rolling-ramp',
      normal,
      incomingVelocity,
      contactPoint: { x: 20, y: 20 },
      impactSpeed: 4,
      penetrationDepth: 0.2,
      reboundKind: 'incline',
    });

    const result = ball.stepAfterPhysics();
    expect(result.grounded).toBe(true);
    expect(ball.snapshot.velocity.x).toBeCloseTo(incomingVelocity.x);
    expect(ball.snapshot.velocity.y).toBeCloseTo(incomingVelocity.y);
    expect(ball.snapshot.angularVelocity).toBeCloseTo(2.4);
    ball.dispose();
  });

  it('rebounds from a genuine slope impact without reversing the rolling spin', () => {
    const world = new FakeWorld();
    const config = createPhysicsConfig();
    const ball = new BallController(world, config, new GameClock(), { x: 20, y: 20 });
    const angle = 65 * Math.PI / 180;
    const normal = { x: -Math.sin(angle), y: -Math.cos(angle) };
    const tangent = { x: -normal.y, y: normal.x };
    const incomingVelocity = {
      x: tangent.x * 220 - normal.x * 80,
      y: tangent.y * 220 - normal.y * 80,
    };
    ball.currentBody.setVelocity(incomingVelocity);
    ball.currentBody.setAngularVelocity(3.1);
    world.emit({
      type: 'BALL_TERRAIN_CONTACT_ACTIVE',
      terrainId: 'steep-ramp',
      supportNormal: normal,
      impactSpeed: 390,
    });
    world.emit({
      type: 'BALL_WALL_IMPACT',
      terrainId: 'steep-ramp',
      normal,
      incomingVelocity,
      contactPoint: { x: 20, y: 20 },
      impactSpeed: 80,
      penetrationDepth: 2,
      reboundKind: 'incline',
    });

    ball.stepAfterPhysics();
    const outgoing = ball.snapshot.velocity;
    expect(outgoing.x * normal.x + outgoing.y * normal.y).toBeCloseTo(
      80 * config.wallBounce.restitution,
      5,
    );
    expect(outgoing.x * normal.x + outgoing.y * normal.y).toBeLessThan(80);
    expect(ball.snapshot.angularVelocity).toBeCloseTo(3.1);
    ball.dispose();
  });


  it('rolls onto a steep uphill ramp from grounded terrain without rebounding and can jump from it', () => {
    const world = new FakeWorld();
    const clock = new GameClock();
    const config = createPhysicsConfig();
    const ball = new BallController(world, config, clock, { x: 20, y: 20 });
    const angle = 60 * Math.PI / 180;
    // The ramp rises to the right, so its outward normal points up-left.
    const normal = { x: -Math.sin(angle), y: -Math.cos(angle) };
    const incomingVelocity = { x: 320, y: 0 };

    world.emit({
      type: 'BALL_TERRAIN_CONTACT_ACTIVE',
      terrainId: 'approach-floor',
      supportNormal: { x: 0, y: -1 },
      impactSpeed: 0,
    });
    ball.stepAfterPhysics();
    expect(ball.state.grounded).toBe(true);
    // The ball has left the flat approach floor and is now acquiring the ramp.
    world.emit({ type: 'BALL_TERRAIN_CONTACT_ENDED', terrainId: 'approach-floor' });

    ball.currentBody.setVelocity(incomingVelocity);
    ball.currentBody.setAngularVelocity(4.2);
    world.emit({
      type: 'BALL_TERRAIN_CONTACT_ACTIVE',
      terrainId: 'steep-ramp',
      supportNormal: normal,
      impactSpeed: 0,
    });
    world.emit({
      type: 'BALL_WALL_IMPACT',
      terrainId: 'steep-ramp',
      normal,
      incomingVelocity,
      contactPoint: { x: 100, y: 100 },
      impactSpeed: -(incomingVelocity.x * normal.x),
      penetrationDepth: 2,
      reboundKind: 'incline',
    });

    const rampContact = ball.stepAfterPhysics();
    expect(rampContact.grounded).toBe(true);
    expect(ball.snapshot.velocity).toEqual(incomingVelocity);
    expect(ball.snapshot.angularVelocity).toBe(4.2);

    ball.stepBeforePhysics([{ type: 'JUMP', strength: 1, source: 'keyboard', timestamp: 0 }]);
    clock.advance(config.jump.anticipationMs);
    expect(ball.stepBeforePhysics([])).toBe(true);
    const jumpVelocity = ball.snapshot.velocity;
    expect(Math.abs(jumpVelocity.x * normal.y - jumpVelocity.y * normal.x)).toBeLessThan(1);
    expect(jumpVelocity.x * normal.x + jumpVelocity.y * normal.y).toBeGreaterThan(0);
    expect(ball.state.airBoostAvailable).toBe(true);
    ball.dispose();
  });

  it('does not suppress a genuine incline impact immediately after jumping away from support', () => {
    const world = new FakeWorld();
    const clock = new GameClock();
    const config = createPhysicsConfig();
    const ball = new BallController(world, config, clock, { x: 20, y: 20 });
    const angle = 60 * Math.PI / 180;
    const normal = { x: -Math.sin(angle), y: -Math.cos(angle) };

    world.emit({
      type: 'BALL_TERRAIN_CONTACT_ACTIVE',
      terrainId: 'takeoff-floor',
      supportNormal: { x: 0, y: -1 },
      impactSpeed: 0,
    });
    ball.stepAfterPhysics();
    ball.stepBeforePhysics([{ type: 'JUMP', strength: 1, source: 'keyboard', timestamp: 0 }]);
    clock.advance(config.jump.anticipationMs);
    expect(ball.stepBeforePhysics([])).toBe(true);
    expect(ball.state.takeoffAtMs).not.toBeNull();

    const incomingVelocity = { x: -normal.x * 500, y: -normal.y * 500 };
    ball.currentBody.setVelocity(incomingVelocity);
    world.emit({
      type: 'BALL_WALL_IMPACT',
      terrainId: 'airborne-after-takeoff-ramp',
      normal,
      incomingVelocity,
      contactPoint: { x: 100, y: 100 },
      impactSpeed: 500,
      penetrationDepth: 2,
      reboundKind: 'incline',
    });
    ball.stepAfterPhysics();

    const outgoing = ball.snapshot.velocity;
    expect(outgoing.x * normal.x + outgoing.y * normal.y).toBeGreaterThan(0);
    expect(ball.state.grounded).toBe(false);
    ball.dispose();
  });

  it('uses the ramp tangent for horizontal input so steep uphill control stays responsive in either direction', () => {
    const angle = 60 * Math.PI / 180;
    const cases = [
      {
        terrainId: 'ramp-rising-right',
        normal: { x: -Math.sin(angle), y: -Math.cos(angle) },
        uphillTangent: { x: Math.cos(angle), y: -Math.sin(angle) },
        action: action('MOVE_RIGHT', 1),
      },
      {
        terrainId: 'ramp-rising-left',
        normal: { x: Math.sin(angle), y: -Math.cos(angle) },
        uphillTangent: { x: -Math.cos(angle), y: -Math.sin(angle) },
        action: action('MOVE_LEFT', 1),
      },
    ];

    for (const ramp of cases) {
      const world = new FakeWorld();
      const ball = new BallController(world, createPhysicsConfig(), new GameClock(), { x: 20, y: 20 });
      world.emit({
        type: 'BALL_TERRAIN_CONTACT_ACTIVE',
        terrainId: ramp.terrainId,
        supportNormal: ramp.normal,
        impactSpeed: 0,
      });
      ball.stepAfterPhysics();
      ball.currentBody.setVelocity({ x: 0, y: 0 });

      ball.stepBeforePhysics([ramp.action]);
      const velocity = ball.snapshot.velocity;
      const uphillDrive = velocity.x * ramp.uphillTangent.x + velocity.y * ramp.uphillTangent.y;
      expect(uphillDrive).toBeGreaterThan(180);
      expect(velocity.x * Math.sign(ramp.action.type === 'MOVE_RIGHT' ? 1 : -1)).toBeGreaterThan(0);
      expect(velocity.y).toBeLessThan(0);
      ball.dispose();
    }
  });

  it('keeps a genuine airborne impact against an incline as a rebound', () => {
    const world = new FakeWorld();
    const config = createPhysicsConfig();
    const ball = new BallController(world, config, new GameClock(), { x: 20, y: 20 });
    const angle = 60 * Math.PI / 180;
    const normal = { x: -Math.sin(angle), y: -Math.cos(angle) };
    const incomingVelocity = { x: 0, y: 520 };
    ball.currentBody.setVelocity(incomingVelocity);

    world.emit({
      type: 'BALL_WALL_IMPACT',
      terrainId: 'airborne-ramp-impact',
      normal,
      incomingVelocity,
      contactPoint: { x: 100, y: 100 },
      impactSpeed: -(incomingVelocity.x * normal.x + incomingVelocity.y * normal.y),
      penetrationDepth: 2,
      reboundKind: 'incline',
    });
    ball.stepAfterPhysics();

    const outgoing = ball.snapshot.velocity;
    expect(outgoing.x * normal.x + outgoing.y * normal.y).toBeGreaterThan(0);
    expect(ball.state.grounded).toBe(false);
    ball.dispose();
  });

  it('passes the current steep support normal into the manual jump', () => {
    const world = new FakeWorld();
    const clock = new GameClock();
    const config = createPhysicsConfig();
    config.drag.airHorizontalDragPerSecond = 0;
    const ball = new BallController(world, config, clock, { x: 20, y: 20 });
    const angle = 70 * Math.PI / 180;
    const normal = { x: Math.sin(angle), y: -Math.cos(angle) };
    world.emit({
      type: 'BALL_TERRAIN_CONTACT_ACTIVE',
      terrainId: 'steep-ramp',
      supportNormal: normal,
      impactSpeed: 0,
    });
    ball.stepAfterPhysics();

    const jump: PlayerAction = { type: 'JUMP', strength: 1, source: 'keyboard', timestamp: 0 };
    ball.stepBeforePhysics([jump]);
    clock.advance(config.jump.anticipationMs);
    expect(ball.stepBeforePhysics([])).toBe(true);

    const velocity = ball.snapshot.velocity;
    expect(velocity.x * normal.y - velocity.y * normal.x).toBeCloseTo(0, 4);
    expect(velocity.x).toBeGreaterThan(0);
    expect(velocity.y).toBeLessThan(0);
    ball.dispose();
  });

  it('dissipates a low-speed wall touch instead of applying an artificial minimum kick', () => {
    const world = new FakeWorld();
    const clock = new GameClock();
    const config = createPhysicsConfig();
    const ball = new BallController(world, config, clock, { x: 20, y: 20 });
    ball.currentBody.setVelocity({ x: 70, y: 0 });

    world.emit({
      type: 'BALL_WALL_IMPACT',
      terrainId: 'wall',
      normal: { x: -1, y: 0 },
      incomingVelocity: { x: 70, y: 0 },
      contactPoint: { x: 118, y: 100 },
      impactSpeed: 70,
      penetrationDepth: 1,
    });
    ball.stepAfterPhysics();

    expect(ball.snapshot.velocity.x).toBeLessThan(0);
    expect(Math.abs(ball.snapshot.velocity.x)).toBeCloseTo(70 * config.wallBounce.restitution, 6);
    expect(Math.abs(ball.snapshot.velocity.x)).toBeLessThan(70);
    expect(ball.snapshot.position.x).toBeLessThan(20);
    ball.dispose();
  });

  it('clamps passive wall retention so invalid tuning cannot add kinetic energy', () => {
    const world = new FakeWorld();
    const config = createPhysicsConfig();
    config.wallBounce.restitution = 1.5;
    config.wallBounce.tangentRetention = 1.5;
    const ball = new BallController(world, config, new GameClock(), { x: 20, y: 20 });
    const incomingVelocity = { x: 70, y: 20 };
    ball.currentBody.setVelocity(incomingVelocity);

    world.emit({
      type: 'BALL_WALL_IMPACT',
      terrainId: 'wall',
      normal: { x: -1, y: 0 },
      incomingVelocity,
      contactPoint: { x: 20, y: 20 },
      impactSpeed: 70,
      penetrationDepth: 1,
    });
    ball.stepAfterPhysics();

    const outgoingSpeed = Math.hypot(ball.snapshot.velocity.x, ball.snapshot.velocity.y);
    const incomingSpeed = Math.hypot(incomingVelocity.x, incomingVelocity.y);
    expect(outgoingSpeed).toBeLessThanOrEqual(incomingSpeed);
    expect(ball.snapshot.velocity).toEqual({ x: -70, y: 20 });
    ball.dispose();
  });

  it('loses speed on every impact when bouncing repeatedly between two passive walls', () => {
    const world = new FakeWorld();
    const config = createPhysicsConfig();
    const ball = new BallController(world, config, new GameClock(), { x: 20, y: 20 });
    let velocity = { x: 100, y: 0 };
    const speeds: number[] = [];

    for (let index = 0; index < 6; index += 1) {
      const isRightWall = index % 2 === 0;
      const terrainId = isRightWall ? 'right-wall' : 'left-wall';
      const normal = isRightWall ? { x: -1, y: 0 } : { x: 1, y: 0 };
      const impactSpeed = Math.abs(velocity.x);
      ball.currentBody.setVelocity(velocity);
      world.emit({
        type: 'BALL_WALL_IMPACT',
        terrainId,
        normal,
        incomingVelocity: velocity,
        contactPoint: { x: 20, y: 20 },
        impactSpeed,
        penetrationDepth: 1,
      });
      ball.stepAfterPhysics();
      velocity = { ...ball.snapshot.velocity };
      speeds.push(Math.abs(velocity.x));
      // In an actual two-wall corridor Matter ends each pair after the ball
      // has separated, allowing that wall to register the next impact.
      world.emit({ type: 'BALL_TERRAIN_CONTACT_ENDED', terrainId });
    }

    for (let index = 1; index < speeds.length; index += 1) {
      expect(speeds[index]).toBeLessThan(speeds[index - 1]);
    }
    expect(speeds.at(-1)).toBeLessThan(100);
    expect(speeds[0]).toBeCloseTo(100 * config.wallBounce.restitution, 6);
    ball.dispose();
  });

  it('bounces only once while a wall contact remains active, then re-arms after separation', () => {
    const world = new FakeWorld();
    const clock = new GameClock();
    const config = createPhysicsConfig();
    const ball = new BallController(world, config, clock, { x: 20, y: 20 });
    const impact = {
      type: 'BALL_WALL_IMPACT' as const,
      terrainId: 'wall',
      normal: { x: -1, y: 0 },
      incomingVelocity: { x: 500, y: 0 },
      contactPoint: { x: 118, y: 100 },
      impactSpeed: 500,
      penetrationDepth: 1,
    };

    world.emit(impact);
    ball.stepAfterPhysics();
    const firstBounce = ball.snapshot.velocity.x;
    expect(firstBounce).toBeLessThan(0);

    ball.currentBody.setVelocity({ x: 300, y: 0 });
    world.emit(impact);
    ball.stepAfterPhysics();
    expect(ball.snapshot.velocity.x).toBe(300);

    world.emit({ type: 'BALL_TERRAIN_CONTACT_ENDED', terrainId: 'wall' });
    world.emit({ ...impact, incomingVelocity: { x: 300, y: 0 }, impactSpeed: 300 });
    ball.stepAfterPhysics();
    expect(ball.snapshot.velocity.x).toBeLessThan(0);
    ball.dispose();
  });

  it('clears velocity and transient jump state after a reset', () => {
    const world = new FakeWorld();
    const clock = new GameClock();
    const ball = new BallController(world, createPhysicsConfig(), clock, { x: 20, y: 20 });
    ball.currentBody.setVelocity({ x: 400, y: -200 });
    ball.state.takeoffAtMs = 50;
    ball.state.airBoostAvailable = true;
    ball.resetAt(300, 120);
    expect(ball.snapshot.position).toEqual({ x: 300, y: 120 });
    expect(ball.snapshot.velocity).toEqual({ x: 0, y: 0 });
    expect(ball.state.takeoffAtMs).toBe(null);
    expect(ball.state.airBoostAvailable).toBe(false);
    ball.dispose();
  });

  it('keeps the incoming direction while piercing a broken solid', () => {
    const world = new FakeWorld();
    const clock = new GameClock();
    const ball = new BallController(world, createPhysicsConfig(), clock, { x: 20, y: 20 });
    ball.currentBody.setPosition({ x: 120, y: 100 });
    ball.breakThroughTerrain({ x: 700, y: -120 }, { x: -1, y: 0 }, 0.7, 5);
    expect(ball.snapshot.position).toEqual({ x: 115, y: 100 });
    expect(ball.snapshot.velocity.x).toBeCloseTo(490, 10);
    expect(ball.snapshot.velocity.y).toBeCloseTo(-84, 10);
    ball.dispose();
  });


  it('applies a fixed spring launch speed while preserving tangential motion', () => {
    const world = new FakeWorld();
    const clock = new GameClock();
    const config = createPhysicsConfig();
    const ball = new BallController(world, config, clock, { x: 20, y: 20 });
    const springImpact = {
      type: 'BALL_SPRING_IMPACT' as const,
      terrainId: 'spring-floor',
      surfaceId: 'spring-floor:spring:top',
      normal: { x: 0, y: -1 },
      incomingVelocity: { x: 360, y: 0 },
      contactPoint: { x: 20, y: 2 },
      impactSpeed: 0,
      impulse: 640,
    };

    ball.state.takeoffAtMs = 10;
    ball.state.airBoostAvailable = true;
    ball.currentBody.setVelocity(springImpact.incomingVelocity);
    world.emit(springImpact);
    ball.stepAfterPhysics();
    expect(ball.snapshot.velocity.x).toBeCloseTo(360 * config.springSurface.tangentRetention);
    expect(ball.snapshot.velocity.y).toBe(-640);
    expect(ball.snapshot.position.y).toBeCloseTo(20 - config.springSurface.separationDistancePx);
    expect(ball.state.grounded).toBe(false);
    expect(ball.state.takeoffAtMs).toBe(null);
    expect(ball.state.airBoostAvailable).toBe(false);
    ball.dispose();
  });

  it('arms damped landing bounces after a spring launch onto a movable block', () => {
    const world = new FakeWorld();
    const clock = new GameClock();
    const config = createPhysicsConfig();
    const ball = new BallController(world, config, clock, { x: 20, y: 20 });

    ball.currentBody.setVelocity({ x: 140, y: 0 });
    world.emit({
      type: 'BALL_SPRING_IMPACT', terrainId: 'spring-step', surfaceId: 'spring-step:top',
      normal: { x: 0, y: -1 }, incomingVelocity: { x: 140, y: 0 },
      contactPoint: { x: 20, y: 2 }, impactSpeed: 0, impulse: 520,
    });
    ball.stepAfterPhysics();
    expect(ball.snapshot.velocity.y).toBe(-520);
    expect(ball.state.takeoffAtMs).toBeNull();

    // Simulate the falling ball touching the top of a movable crate. The
    // mapper reports movable tops as ordinary upward support contacts.
    ball.currentBody.setVelocity({ x: 140, y: 500 });
    ball.stepBeforePhysics([]);
    ball.currentBody.setVelocity({ x: 0, y: 0 });
    world.emit({
      type: 'BALL_TERRAIN_CONTACT_ACTIVE',
      terrainId: 'sandbox-movable-crate',
      supportNormal: { x: 0, y: -1 },
      impactSpeed: 500,
    });
    clock.advance(1000 / 60);
    const landing = ball.stepAfterPhysics();

    expect(landing.landed).toBe(true);
    expect(landing.grounded).toBe(false);
    expect(ball.snapshot.velocity.y).toBeCloseTo(-500 * config.landingBounce.restitution, 6);
    ball.dispose();
  });

  it('reverses spin on a vertical spring surface using wall spin retention', () => {
    const world = new FakeWorld();
    const config = createPhysicsConfig();
    const ball = new BallController(world, config, new GameClock(), { x: 20, y: 20 });
    ball.currentBody.setAngularVelocity(8);
    ball.currentBody.setVelocity({ x: -500, y: 0 });

    world.emit({
      type: 'BALL_SPRING_IMPACT', terrainId: 'spring-step', surfaceId: 'spring-step:right',
      normal: { x: 1, y: 0 }, incomingVelocity: { x: -500, y: 0 },
      contactPoint: { x: 30, y: 20 }, impactSpeed: 500, impulse: 440,
    });
    ball.stepAfterPhysics();

    expect(ball.snapshot.velocity.x).toBe(440);
    expect(ball.snapshot.angularVelocity).toBeCloseTo(-8 * config.wallBounce.spinRetention);
    ball.dispose();
  });

  it('reverses spin on an inclined spring surface', () => {
    const world = new FakeWorld();
    const config = createPhysicsConfig();
    const ball = new BallController(world, config, new GameClock(), { x: 20, y: 20 });
    const normal = { x: -0.6, y: -0.8 };
    ball.currentBody.setAngularVelocity(-6);
    ball.currentBody.setVelocity({ x: 300, y: 400 });

    world.emit({
      type: 'BALL_SPRING_IMPACT', terrainId: 'spring-ramp', surfaceId: 'spring-ramp:edge-1',
      normal, incomingVelocity: { x: 300, y: 400 },
      contactPoint: { x: 30, y: 20 }, impactSpeed: 500, impulse: 560,
    });
    ball.stepAfterPhysics();

    expect(ball.snapshot.angularVelocity).toBeCloseTo(6 * config.wallBounce.spinRetention);
    ball.dispose();
  });

  it('preserves spin on a horizontal spring surface', () => {
    const world = new FakeWorld();
    const ball = new BallController(world, createPhysicsConfig(), new GameClock(), { x: 20, y: 20 });
    ball.currentBody.setAngularVelocity(7);
    ball.currentBody.setVelocity({ x: 360, y: 0 });

    world.emit({
      type: 'BALL_SPRING_IMPACT', terrainId: 'spring-floor', surfaceId: 'spring-floor:top',
      normal: { x: 0, y: -1 }, incomingVelocity: { x: 360, y: 0 },
      contactPoint: { x: 20, y: 2 }, impactSpeed: 0, impulse: 640,
    });
    ball.stepAfterPhysics();

    expect(ball.snapshot.angularVelocity).toBe(7);
    ball.dispose();
  });

  it('repeats the same spring launch energy without accumulating it', () => {
    const world = new FakeWorld();
    const clock = new GameClock();
    const ball = new BallController(world, createPhysicsConfig(), clock, { x: 20, y: 20 });
    const impact = {
      type: 'BALL_SPRING_IMPACT' as const, terrainId: 'spring-pad', surfaceId: 'top',
      normal: { x: 0, y: -1 }, incomingVelocity: { x: 0, y: 0 },
      contactPoint: { x: 20, y: 2 }, impactSpeed: 0, impulse: 520,
    };

    world.emit(impact);
    ball.stepAfterPhysics();
    const firstLaunchSpeed = Math.abs(ball.snapshot.velocity.y);
    ball.currentBody.setVelocity({ x: 0, y: 0 });
    world.emit({ ...impact, incomingVelocity: { x: 0, y: 300 } });
    ball.stepAfterPhysics();

    expect(firstLaunchSpeed).toBe(520);
    expect(Math.abs(ball.snapshot.velocity.y)).toBe(520);
    ball.dispose();
  });


  it('allows jumping from either sloped side of the first-level stone triangle', () => {
    // Regression for level-001 triangle-ramp: atan(220 / 150) = 55.71 degrees.
    // Its two sloping faces must both qualify as ground support.
    const triangle = [
      { x: 2500, y: 850 },
      { x: 2650, y: 630 },
      { x: 2800, y: 850 },
    ];

    for (const edgeIndex of [0, 1]) {
      const world = new FakeWorld();
      const clock = new GameClock();
      const ball = new BallController(world, createPhysicsConfig(), clock, { x: 20, y: 20 });
      const normal = polygonEdgeOutwardNormal(triangle, edgeIndex);

      world.emit({
        type: 'BALL_TERRAIN_CONTACT_ACTIVE',
        terrainId: `triangle-ramp-edge-${edgeIndex}`,
        supportNormal: normal,
        impactSpeed: 0,
      });
      ball.stepAfterPhysics();
      expect(ball.state.grounded).toBe(true);

      const jump: PlayerAction = { type: 'JUMP', strength: 1, source: 'keyboard', timestamp: 0 };
      let launched = false;
      for (let frame = 0; frame < 6; frame += 1) {
        clock.advance(1000 / 60);
        launched = ball.stepBeforePhysics(frame === 0 ? [jump] : []) || launched;
      }

      expect(launched).toBe(true);
      expect(ball.snapshot.velocity.y).toBeLessThan(0);
      expect(ball.state.airBoostAvailable).toBe(true);
      ball.dispose();
    }
  });

});
