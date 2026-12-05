import { describe, expect, it } from 'vitest';
import { MatterPhysicsWorld } from '../../src/physics/MatterPhysicsWorld';
import { COLLISION_CATEGORIES } from '../../src/physics/CollisionCategories';
import type { MatterBodyLike, MatterGameObjectLike } from '../../src/physics/MatterPhysicsBody';
import type { CollisionEventLike, CollisionPairLike } from '../../src/physics/MatterCollisionMapper';
import type { ArtilleryCannonPhysicsOptions, Vector2 } from '../../src/physics/PhysicsTypes';
import type { CannonGraphicsLike } from '../../src/rendering/ArtilleryCannonRenderer';

type TestBody = MatterBodyLike & {
  isStatic?: boolean;
  destroyed?: boolean;
  mass?: number;
  options?: Record<string, unknown>;
  collisionFilter?: { category: number; mask: number; group?: number };
};

function createHarness() {
  const handlers = new Map<string, (event: CollisionEventLike) => void>();
  const bodies: TestBody[] = [];
  const graphicsRecords: Array<{ depth: number | null; fillCircleCount: number; strokeCircleCount: number }> = [];
  let pendingCollision: CollisionEventLike | null = null;
  let afterCollisionHook: (() => void) | null = null;

  const makeGraphics = (): CannonGraphicsLike => {
    const record = { depth: null as number | null, fillCircleCount: 0, strokeCircleCount: 0 };
    graphicsRecords.push(record);
    const api: CannonGraphicsLike = {
      clear() { record.fillCircleCount = 0; record.strokeCircleCount = 0; return this; },
      setDepth(value) { record.depth = value; return this; }, setScale() { return this; },
      fillStyle() { return this; }, lineStyle() { return this; },
      fillCircle() { record.fillCircleCount += 1; return this; },
      strokeCircle() { record.strokeCircleCount += 1; return this; },
      fillRoundedRect() { return this; }, strokeRoundedRect() { return this; },
      lineBetween() { return this; }, beginPath() { return this; },
      moveTo() { return this; }, lineTo() { return this; }, closePath() { return this; },
      fillPath() { return this; }, strokePath() { return this; }, destroy() {},
    };
    return api;
  };

  const makeBody = (x: number, y: number, label: string, options: Record<string, unknown> = {}): TestBody => {
    const body: TestBody = {
      position: { x, y }, velocity: { x: 0, y: 0 }, angle: 0, angularVelocity: 0,
      label, isStatic: Boolean(options.isStatic), destroyed: false,
      mass: typeof options.mass === 'number' ? options.mass : 1,
      options,
      collisionFilter: options.collisionFilter as { category: number; mask: number; group?: number } | undefined,
    };
    bodies.push(body);
    return body;
  };

  const makeVisual = () => ({
    setStrokeStyle() { return this; }, setDepth() { return this; },
    setPosition() { return this; }, setRotation() { return this; },
    setScale() { return this; }, setAlpha() { return this; }, setVisible() { return this; },
    destroy() {},
  });

  const scene = {
    add: {
      zone: () => ({ kind: 'zone' }),
      circle: () => makeVisual(),
      container: () => ({
        add() { return this; }, setDepth() { return this; }, setPosition() { return this; },
        setRotation() { return this; }, setScale() { return this; }, destroy() {},
      }),
      graphics: makeGraphics,
    },
    matter: {
      world: {
        autoUpdate: true,
        engine: { timing: { timeScale: 1 }, gravity: { x: 0, y: 1, scale: 0.001 } },
        on(event: string, listener: (event: CollisionEventLike) => void) { handlers.set(event, listener); },
        off(event: string) { handlers.delete(event); },
        step() {
          if (!pendingCollision) return;
          const collision = pendingCollision;
          pendingCollision = null;
          handlers.get('collisionstart')?.(collision);
          afterCollisionHook?.();
        },
        setGravity() {},
      },
      add: {
        circle(x: number, y: number, radius: number, options: Record<string, unknown>) {
          return makeBody(x, y, String(options.label ?? ''), { ...options, circleRadius: radius });
        },
        rectangle(x: number, y: number, _width: number, _height: number, options: Record<string, unknown>) {
          return makeBody(x, y, String(options.label ?? ''), options);
        },
        fromVertices(x: number, y: number, _vertices: Vector2[][], options: Record<string, unknown>) {
          return makeBody(x, y, String(options.label ?? ''), options);
        },
        gameObject(_visual: object, body: MatterBodyLike): MatterGameObjectLike {
          const target = body as TestBody;
          return {
            body,
            setPosition(px: number, py: number) { body.position.x = px; body.position.y = py; return this; },
            setVelocity(vx: number, vy: number) { body.velocity.x = vx; body.velocity.y = vy; return this; },
            setAngularVelocity(value: number) { body.angularVelocity = value; return this; },
            setAwake() { return this; },
            setStatic(value: boolean) { target.isStatic = value; return this; },
            destroy() { target.destroyed = true; return this; },
          };
        },
      },
    },
  };

  const world = new MatterPhysicsWorld(scene as never);
  const queueCollision = (pair: CollisionPairLike) => { pendingCollision = { pairs: [pair] }; };
  const setAfterCollisionHook = (hook: (() => void) | null) => { afterCollisionHook = hook; };
  return { world, bodies, graphicsRecords, queueCollision, setAfterCollisionHook };
}

const cannonDefinition: ArtilleryCannonPhysicsOptions = {
  id: 'napoleonic-cannon', x: 300, y: 180, mass: 12,
  fireIntervalSeconds: 2.7, projectileSpeed: 1050,
  projectileRadius: 8, projectileMass: 1.15,
  maximumRange: 980, maximumFlightTimeSeconds: 2.8,
  destructionImpactEnergy: 270000, restitution: 0.18, friction: 0.64,
  killPlaneY: 800,
};

const ballOptions = {
  radiusPx: 18, mass: 1, restitution: 0.05, friction: 0.8,
  frictionStatic: 0.8, frictionAir: 0, fixedRotation: false,
};

function findBody(harness: ReturnType<typeof createHarness>, label: string): TestBody {
  const found = harness.bodies.find((body) => body.label === label);
  if (!found) throw new Error(`Missing Matter body ${label}`);
  return found;
}

describe('MatterPhysicsWorld Napoleonic artillery cannon', () => {
  it('creates a compact dynamic one-wheel cannon that can enter spike sensors', () => {
    const harness = createHarness();
    harness.world.createArtilleryCannon(cannonDefinition);
    harness.world.createSpikeSensor({
      id: 'spike-floor', parentTerrainId: 'spiked-platform',
      vertices: [{ x: 100, y: 200 }, { x: 150, y: 150 }, { x: 200, y: 200 }],
    });

    const cannon = findBody(harness, 'ARTILLERY_CANNON:napoleonic-cannon');
    const spike = findBody(harness, 'SPIKE:spike-floor');
    expect(cannon.isStatic).toBe(false);
    expect(cannon.options?.circleRadius).toBe(24);
    expect(cannon.collisionFilter?.category).toBe(COLLISION_CATEGORIES.MOVABLE);
    expect(cannon.collisionFilter!.mask & COLLISION_CATEGORIES.BALL).toBeTruthy();
    expect(cannon.collisionFilter!.mask & COLLISION_CATEGORIES.TRIGGER).toBeTruthy();
    expect(spike.collisionFilter!.mask & COLLISION_CATEGORIES.MOVABLE).toBeTruthy();

    const events: Array<{ type: string; entityKind?: string }> = [];
    harness.world.onPhysicsEvent((event) => events.push(event));
    harness.queueCollision({ bodyA: cannon, bodyB: spike, collision: { normal: { x: 0, y: -1 } } });
    harness.world.step(16);
    expect(events).toContainEqual(expect.objectContaining({ type: 'SPIKE_ENTITY_HIT', entityKind: 'artilleryCannon' }));

    harness.world.removeEnemyAfterSpikeHit('artilleryCannon', cannonDefinition.id);
    expect(cannon.destroyed).toBe(true);
    harness.world.dispose();
  });

  it('fires a physical cannonball on a timer and never steers it after launch', () => {
    const harness = createHarness();
    harness.world.createBall({ x: 600, y: 260 }, ballOptions);
    harness.world.createArtilleryCannon(cannonDefinition);

    for (let frame = 0; frame < 60; frame += 1) harness.world.step(16);
    const cannonball = harness.bodies.find((body) => body.label?.startsWith('CANNONBALL:'));
    expect(cannonball).toBeDefined();
    if (!cannonball) throw new Error('Expected the cannon to fire');
    expect(cannonball.collisionFilter?.category).toBe(COLLISION_CATEGORIES.BOMB);
    const cannonballMask = cannonball.collisionFilter?.mask ?? 0;
    expect(cannonballMask).toBe(
      COLLISION_CATEGORIES.BALL | COLLISION_CATEGORIES.TERRAIN | COLLISION_CATEGORIES.MOVABLE
        | COLLISION_CATEGORIES.BOT | COLLISION_CATEGORIES.BOMB | COLLISION_CATEGORIES.BIRD
        | COLLISION_CATEGORIES.VOMIT_ENEMY | COLLISION_CATEGORIES.DEMON_ENEMY
        | COLLISION_CATEGORIES.RADIATION_ENEMY | COLLISION_CATEGORIES.RADIATION_FRAGMENT
        | COLLISION_CATEGORIES.COLLECTIBLE,
    );
    const cannon = findBody(harness, 'ARTILLERY_CANNON:napoleonic-cannon');
    expect(cannonballMask & COLLISION_CATEGORIES.MOVABLE).toBeTruthy();
    expect(cannonball.collisionFilter?.group).toBe(cannon.collisionFilter?.group);
    expect(cannon.collisionFilter?.group).toBeLessThan(0);
    const launchVelocity = { ...cannonball.velocity };

    const player = findBody(harness, 'BALL');
    player.position.x = 900;
    player.position.y = 100;
    player.velocity.x = -12;
    player.velocity.y = 4;
    harness.world.step(16);

    expect(cannonball.velocity).toEqual(launchVelocity);
    harness.world.dispose();
  });


  it('removes a cannonball only after Matter has resolved its impact contact', () => {
    const harness = createHarness();
    harness.world.createBall({ x: 600, y: 260 }, ballOptions);
    harness.world.createArtilleryCannon(cannonDefinition);
    for (let frame = 0; frame < 60; frame += 1) harness.world.step(16);
    const cannonball = harness.bodies.find((body) => body.label?.startsWith('CANNONBALL:'));
    if (!cannonball) throw new Error('Expected the cannon to fire');
    const player = findBody(harness, 'BALL');
    let shellSurvivedCollisionCallback = false;
    harness.setAfterCollisionHook(() => { shellSurvivedCollisionCallback = !cannonball.destroyed; });
    harness.queueCollision({ bodyA: cannonball, bodyB: player, collision: { normal: { x: 1, y: 0 } } });

    harness.world.step(16);

    expect(shellSurvivedCollisionCallback).toBe(true);
    expect(cannonball.destroyed).toBe(true);
    const impactGraphics = harness.graphicsRecords.find((record) => record.depth === 15);
    expect(impactGraphics).toBeDefined();
    expect(impactGraphics?.fillCircleCount).toBeGreaterThan(0);
    expect(impactGraphics?.strokeCircleCount).toBeGreaterThan(0);
    harness.world.dispose();
  });

  it('plays the impact burst when a cannonball strikes level geometry', () => {
    const harness = createHarness();
    harness.world.createBall({ x: 600, y: 260 }, ballOptions);
    harness.world.createArtilleryCannon(cannonDefinition);
    for (let frame = 0; frame < 60; frame += 1) harness.world.step(16);
    const cannonball = harness.bodies.find((body) => body.label?.startsWith('CANNONBALL:'));
    if (!cannonball) throw new Error('Expected the cannon to fire');

    harness.world.createStaticBox({
      id: 'impact-wall', x: 760, y: 160, width: 60, height: 90,
      friction: 0.6, frictionStatic: 0.7, restitution: 0.1,
    });
    const wall = findBody(harness, 'impact-wall');
    harness.queueCollision({
      bodyA: cannonball,
      bodyB: wall,
      collision: { normal: { x: -1, y: 0 }, supports: [{ x: 756, y: 195 }, { x: 756, y: 205 }], supportCount: 2 },
    });

    harness.world.step(16);

    const impactGraphics = harness.graphicsRecords.find((record) => record.depth === 15);
    expect(cannonball.destroyed).toBe(true);
    expect(impactGraphics?.fillCircleCount).toBeGreaterThan(0);
    expect(impactGraphics?.strokeCircleCount).toBeGreaterThan(0);
    harness.world.dispose();
  });

  it('does not break from a contact that is already separating', () => {
    const harness = createHarness();
    harness.world.createBall({ x: 240, y: 180 }, ballOptions);
    harness.world.createArtilleryCannon({ ...cannonDefinition, destructionImpactEnergy: 1000 });
    const player = findBody(harness, 'BALL');
    const cannon = findBody(harness, 'ARTILLERY_CANNON:napoleonic-cannon');
    player.velocity.x = -18; // Moving away from the cannon despite the overlap.

    harness.queueCollision({ bodyA: player, bodyB: cannon, collision: { normal: { x: 1, y: 0 } } });
    harness.world.step(16);

    expect(cannon.destroyed).toBe(false);
    harness.world.dispose();
  });


  it('breaks apart after falling below the world kill plane', () => {
    const harness = createHarness();
    harness.world.createArtilleryCannon(cannonDefinition);
    const cannon = findBody(harness, 'ARTILLERY_CANNON:napoleonic-cannon');
    cannon.position.y = cannonDefinition.killPlaneY + 1;

    harness.world.step(16);

    expect(cannon.destroyed).toBe(true);
    harness.world.dispose();
  });

  it('breaks apart when struck with an impact above the configured critical energy', () => {
    const harness = createHarness();
    harness.world.createBall({ x: 240, y: 180 }, ballOptions);
    harness.world.createArtilleryCannon({ ...cannonDefinition, destructionImpactEnergy: 1000 });
    const player = findBody(harness, 'BALL');
    const cannon = findBody(harness, 'ARTILLERY_CANNON:napoleonic-cannon');
    player.velocity.x = 18; // 1080 px/s in the physics adapter's units.

    harness.queueCollision({ bodyA: player, bodyB: cannon, collision: { normal: { x: 1, y: 0 } } });
    harness.world.step(16);

    expect(cannon.destroyed).toBe(true);
    // The main cannon renderer is replaced by flying debris, not left visible.
    harness.world.step(900);
    harness.world.dispose();
  });
});
