import { describe, expect, it } from 'vitest';
import { MatterPhysicsWorld } from '../../src/physics/MatterPhysicsWorld';
import { PhysicsAdapter } from '../../src/physics/PhysicsAdapter';
import type { MatterBodyLike, MatterGameObjectLike } from '../../src/physics/MatterPhysicsBody';
import type { CollisionEventLike } from '../../src/physics/MatterCollisionMapper';
import type { PhysicsEvent, Vector2 } from '../../src/physics/PhysicsTypes';

type TestBody = MatterBodyLike & {
  isStatic?: boolean;
  destroyed?: boolean;
  options?: Record<string, unknown>;
  width?: number;
  height?: number;
  collisionParts?: Vector2[][];
};

function createHarness() {
  const handlers = new Map<string, (event: CollisionEventLike) => void>();
  const bodies: TestBody[] = [];
  const makeBody = (
    x: number,
    y: number,
    label: string,
    options: Record<string, unknown> = {},
    width?: number,
    height?: number,
    collisionParts?: Vector2[][],
  ): TestBody => {
    const body: TestBody = {
      position: { x, y }, velocity: { x: 0, y: 0 }, angle: 0, angularVelocity: 0,
      label, isStatic: Boolean(options.isStatic), destroyed: false, options, width, height, collisionParts,
    };
    bodies.push(body);
    return body;
  };
  const scene = {
    add: { zone: () => ({}) },
    matter: {
      world: {
        autoUpdate: true,
        engine: { timing: { timeScale: 1 } },
        on(event: string, listener: (event: CollisionEventLike) => void) { handlers.set(event, listener); },
        off(event: string) { handlers.delete(event); },
        step() {},
        setGravity() {},
      },
      add: {
        circle(x: number, y: number, _radius: number, options: Record<string, unknown>) {
          return makeBody(x, y, String(options.label ?? ''), options);
        },
        rectangle(x: number, y: number, width: number, height: number, options: Record<string, unknown>) {
          return makeBody(x, y, String(options.label ?? ''), options, width, height);
        },
        fromVertices(x: number, y: number, vertices: Vector2[][], options: Record<string, unknown>) {
          const points = vertices.flat();
          const width = Math.max(...points.map((point) => point.x)) - Math.min(...points.map((point) => point.x));
          const height = Math.max(...points.map((point) => point.y)) - Math.min(...points.map((point) => point.y));
          return makeBody(x, y, String(options.label ?? ''), options, width, height, vertices);
        },
        gameObject(_visual: object, body: MatterBodyLike): MatterGameObjectLike {
          const target = body as TestBody;
          return {
            body,
            setPosition(x: number, y: number) { body.position.x = x; body.position.y = y; return this; },
            setVelocity(x: number, y: number) { body.velocity.x = x; body.velocity.y = y; return this; },
            setAngularVelocity(value: number) { body.angularVelocity = value; return this; },
            setAwake() { return this; },
            setStatic(value: boolean) { target.isStatic = value; return this; },
            destroy() { target.destroyed = true; return this; },
          } as MatterGameObjectLike;
        },
      },
    },
  };
  const world = new MatterPhysicsWorld(scene as never);
  const events: PhysicsEvent[] = [];
  world.onPhysicsEvent((event) => events.push(event));
  return { world, handlers, bodies, events };
}

const ballOptions = {
  radiusPx: 18, mass: 1, restitution: 0.05, friction: 0.8,
  frictionStatic: 0.8, frictionAir: 0, fixedRotation: false,
};
const cageOptions = { id: 'nerd-cage', x: 220, y: 300, destructionImpactEnergy: 36_000 };

describe('MatterPhysicsWorld rescue cages', () => {
  it('creates independent static colliders for every visible cage beam with no ball-sized entry gap', () => {
    const harness = createHarness();
    harness.world.createRescueCage(cageOptions);
    const cageBodies = harness.bodies.filter((body) => body.label?.startsWith('RESCUE_CAGE:nerd-cage:'));

    expect(cageBodies).toHaveLength(7);
    expect(cageBodies.every((body) => body.isStatic)).toBe(true);
    const bounds = cageBodies.map((body) => ({
      label: body.label?.split(':').at(-1),
      x: body.position.x,
      y: body.position.y,
      width: body.width,
      height: body.height,
    }));
    expect(bounds).toEqual([
      { label: 'left-post', x: 172, y: 248.5, width: 13, height: 107 },
      { label: 'right-post', x: 268, y: 248.5, width: 13, height: 107 },
      { label: 'top-rail', x: 220, y: 201, width: 108, height: 13 },
      { label: 'bottom-rail', x: 220, y: 296, width: 108, height: 13 },
      { label: 'front-left-slat', x: 203, y: 248.5, width: 9, height: 87 },
      { label: 'front-right-slat', x: 237, y: 248.5, width: 9, height: 87 },
      { label: 'front-crossbar', x: 220, y: 220, width: 94, height: 7.5 },
    ]);

    // Measure the actual openings from the created world-space colliders.
    // Every passage through the front face must remain narrower than the
    // player's 36px diameter; the ball therefore cannot enter the cage.
    const leftPost = cageBodies[0];
    const leftSlat = cageBodies[4];
    const rightSlat = cageBodies[5];
    const rightPost = cageBodies[1];
    const leftOpening = leftSlat.position.x - (leftSlat.width ?? 0) / 2
      - (leftPost.position.x + (leftPost.width ?? 0) / 2);
    const centreOpening = rightSlat.position.x - (rightSlat.width ?? 0) / 2
      - (leftSlat.position.x + (leftSlat.width ?? 0) / 2);
    const rightOpening = rightPost.position.x - (rightPost.width ?? 0) / 2
      - (rightSlat.position.x + (rightSlat.width ?? 0) / 2);
    expect(Math.max(leftOpening, centreOpening, rightOpening)).toBeLessThan(ballOptions.radiusPx * 2);
    const filters = cageBodies.map((body) => body.options?.collisionFilter as { category: number; mask: number });
    expect(filters.every((filter) => filter.category === 0x0002 && filter.mask === 0x0001)).toBe(true);
    harness.world.dispose();
  });

  it('does not break on a weak or separating contact', () => {
    const harness = createHarness();
    harness.world.createBall({ x: 150, y: 249 }, ballOptions);
    harness.world.createRescueCage(cageOptions);
    const ball = harness.bodies.find((body) => body.label === 'BALL')!;
    const cage = harness.bodies.find((body) => body.label === 'RESCUE_CAGE:nerd-cage:left-post')!;

    ball.velocity.x = PhysicsAdapter.toMatterVelocity({ x: 200, y: 0 }).x;
    const collision = { pairs: [{ bodyA: ball, bodyB: cage, collision: { normal: { x: -1, y: 0 } } }] } as CollisionEventLike;
    harness.handlers.get('collisionstart')?.(collision);
    expect(cage.destroyed).toBe(false);
    expect(harness.events.some((event) => event.type === 'RESCUE_CAGE_BROKEN')).toBe(false);

    ball.velocity.x = PhysicsAdapter.toMatterVelocity({ x: -320, y: 0 }).x;
    harness.handlers.get('collisionactive')?.(collision);
    expect(cage.destroyed).toBe(false);
    harness.world.dispose();
  });

  it('breaks only when the player delivers the configured normal impact energy and emits one objective event', () => {
    const harness = createHarness();
    harness.world.createBall({ x: 150, y: 249 }, ballOptions);
    harness.world.createRescueCage(cageOptions);
    const ball = harness.bodies.find((body) => body.label === 'BALL')!;
    const cage = harness.bodies.find((body) => body.label === 'RESCUE_CAGE:nerd-cage:left-post')!;

    ball.velocity.x = PhysicsAdapter.toMatterVelocity({ x: 300, y: 0 }).x;
    const collision = { pairs: [{ bodyA: cage, bodyB: ball, collision: { normal: { x: 1, y: 0 } } }] } as CollisionEventLike;
    harness.handlers.get('collisionstart')?.(collision);
    harness.handlers.get('collisionstart')?.(collision);

    expect(cage.destroyed).toBe(true);
    expect(harness.bodies.filter((body) => body.label?.startsWith('RESCUE_CAGE:nerd-cage:')).every((body) => body.destroyed)).toBe(true);
    expect(harness.events.filter((event) => event.type === 'RESCUE_CAGE_BROKEN')).toEqual([
      { type: 'RESCUE_CAGE_BROKEN', cageId: 'nerd-cage' },
    ]);
    harness.world.dispose();
  });
});
