import { describe, expect, it } from 'vitest';
import { MatterPhysicsWorld } from '../../src/physics/MatterPhysicsWorld';
import { PhysicsAdapter } from '../../src/physics/PhysicsAdapter';
import { COLLISION_CATEGORIES } from '../../src/physics/CollisionCategories';
import type { MatterBodyLike, MatterGameObjectLike } from '../../src/physics/MatterPhysicsBody';
import type { CollisionEventLike } from '../../src/physics/MatterCollisionMapper';
import type { BallPhysicsOptions, Vector2 } from '../../src/physics/PhysicsTypes';

type TestBody = MatterBodyLike & {
  label?: string;
  options?: Record<string, unknown>;
  destroyed?: boolean;
  width?: number;
  height?: number;
  vertices?: Vector2[][];
};

function createHarness() {
  const handlers = new Map<string, (event: CollisionEventLike) => void>();
  const bodies: TestBody[] = [];
  let pendingPairs: CollisionEventLike['pairs'] = [];

  const makeBody = (x: number, y: number, options: Record<string, unknown> = {}): TestBody => {
    const body: TestBody = {
      position: { x, y }, velocity: { x: 0, y: 0 }, angle: 0, angularVelocity: 0,
      label: String(options.label ?? ''), options,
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
        step() {
          if (pendingPairs.length > 0) {
            handlers.get('collisionstart')?.({ pairs: pendingPairs });
            pendingPairs = [];
          }
        },
        setGravity() {},
      },
      add: {
        circle(x: number, y: number, radius: number, options: Record<string, unknown>) {
          const body = makeBody(x, y, options);
          body.circleRadius = radius;
          return body;
        },
        rectangle(x: number, y: number, width: number, height: number, options: Record<string, unknown>) {
          const body = makeBody(x, y, options);
          body.width = width;
          body.height = height;
          return body;
        },
        fromVertices(x: number, y: number, vertices: Vector2[][], options: Record<string, unknown>) {
          const body = makeBody(x, y, options);
          body.vertices = vertices.map((polygon) => polygon.map((point) => ({ ...point })));
          return body;
        },
        gameObject(_visual: object, body: MatterBodyLike): MatterGameObjectLike {
          return {
            body,
            setPosition(x: number, y: number) { body.position.x = x; body.position.y = y; return this; },
            setRotation(value: number) { body.angle = value; return this; },
            setVelocity(x: number, y: number) { body.velocity.x = x; body.velocity.y = y; return this; },
            setAngularVelocity(value: number) { body.angularVelocity = value; return this; },
            setAwake() { return this; },
            setStatic() { return this; },
            destroy() { (body as TestBody).destroyed = true; return this; },
          };
        },
      },
    },
  };
  const world = new MatterPhysicsWorld(scene as never);
  return {
    world,
    bodies,
    collide(ball: TestBody, button: TestBody) {
      pendingPairs = [{ bodyA: ball, bodyB: button, collision: { normal: { x: 0, y: 1 }, supports: [] } }];
    },
  };
}

const ballOptions: BallPhysicsOptions = {
  radiusPx: 18, mass: 1, restitution: 0.05, friction: 0.8,
  frictionStatic: 0.8, frictionAir: 0, fixedRotation: false,
};

function bodyFor(harness: ReturnType<typeof createHarness>, label: string): TestBody {
  const body = harness.bodies.find((item) => item.label === label);
  if (!body) throw new Error(`Missing body ${label}`);
  return body;
}

describe('MatterPhysicsWorld rocket launch button', () => {

  it('covers the full rocket silhouette with independently centred collision parts', () => {
    const harness = createHarness();
    harness.world.createRocket({ id: 'rocket-a', x: 320, y: 400, buttonX: 200, buttonY: 400 });

    const parts = harness.bodies.filter((body) => body.label?.startsWith('ROCKET:rocket-a'));
    expect(parts.map((body) => body.label)).toEqual(expect.arrayContaining([
      'ROCKET:rocket-a:nose',
      'ROCKET:rocket-a',
      'ROCKET:rocket-a:engine-base',
      'ROCKET:rocket-a:left-fin',
      'ROCKET:rocket-a:right-fin',
    ]));
    expect(parts).toHaveLength(5);
    for (const part of parts) {
      const filter = part.options?.collisionFilter as { category: number; mask: number } | undefined;
      expect(filter?.category).toBe(COLLISION_CATEGORIES.TERRAIN);
      expect((filter?.mask ?? 0) & COLLISION_CATEGORIES.BALL).toBe(COLLISION_CATEGORIES.BALL);
    }

    const nose = bodyFor(harness, 'ROCKET:rocket-a:nose');
    const nosePoints = (nose.vertices ?? []).flat().map((point) => ({
      x: point.x + nose.position.x,
      y: point.y + nose.position.y,
    }));
    expect(Math.min(...nosePoints.map((point) => point.y))).toBeCloseTo(253);
    expect(Math.max(...nosePoints.map((point) => point.y))).toBeCloseTo(297);

    const barrel = bodyFor(harness, 'ROCKET:rocket-a');
    expect(barrel.position.x).toBe(320);
    expect(barrel.position.y).toBe(339);
    expect(barrel.width).toBe(50);
    expect(barrel.height).toBe(84);

    const engineBase = bodyFor(harness, 'ROCKET:rocket-a:engine-base');
    const basePoints = (engineBase.vertices ?? []).flat().map((point) => ({
      x: point.x + engineBase.position.x,
      y: point.y + engineBase.position.y,
    }));
    expect(Math.max(...basePoints.map((point) => point.y))).toBeCloseTo(404);
    harness.world.dispose();
  });
  it('presses only when the ball lands from above with a deliberate downward impact', () => {
    const harness = createHarness();
    const events: Array<{ type: string; rocketId?: string }> = [];
    harness.world.onPhysicsEvent((event) => events.push(event));
    harness.world.createBall({ x: 200, y: 382 }, ballOptions);
    harness.world.createRocket({ id: 'rocket-a', x: 320, y: 400, buttonX: 200, buttonY: 400 });
    const ball = bodyFor(harness, 'BALL');
    const button = bodyFor(harness, 'ROCKET_BUTTON:rocket-a');

    ball.velocity = PhysicsAdapter.toMatterVelocity({ x: 0, y: 210 });
    harness.collide(ball, button);
    harness.world.step(16);
    expect(events.filter((event) => event.type === 'ROCKET_BUTTON_PRESSED')).toHaveLength(1);
    expect(events.find((event) => event.type === 'ROCKET_BUTTON_PRESSED')).toMatchObject({
      type: 'ROCKET_BUTTON_PRESSED', rocketId: 'rocket-a',
    });
    harness.world.dispose();
  });

  it('ignores side contacts and upward contacts', () => {
    const harness = createHarness();
    const events: Array<{ type: string }> = [];
    harness.world.onPhysicsEvent((event) => events.push(event));
    harness.world.createBall({ x: 200, y: 382 }, ballOptions);
    harness.world.createRocket({ id: 'rocket-a', x: 320, y: 400, buttonX: 200, buttonY: 400 });
    const ball = bodyFor(harness, 'BALL');
    const button = bodyFor(harness, 'ROCKET_BUTTON:rocket-a');

    ball.velocity = PhysicsAdapter.toMatterVelocity({ x: 0, y: -220 });
    harness.collide(ball, button);
    harness.world.step(16);
    expect(events.some((event) => event.type === 'ROCKET_BUTTON_PRESSED')).toBe(false);

    ball.position.x = button.position.x + 48;
    ball.position.y = button.position.y - 36 - 18;
    ball.velocity = PhysicsAdapter.toMatterVelocity({ x: -180, y: 220 });
    harness.collide(ball, button);
    harness.world.step(16);
    expect(events.some((event) => event.type === 'ROCKET_BUTTON_PRESSED')).toBe(false);
    harness.world.dispose();
  });

  it('includes rolling-object category in the launch button collision filter', () => {
    const harness = createHarness();
    harness.world.createRocket({ id: 'rocket-a', x: 320, y: 400, buttonX: 200, buttonY: 400 });
    const button = bodyFor(harness, 'ROCKET_BUTTON:rocket-a');
    const filter = button.options?.collisionFilter as { category: number; mask: number } | undefined;

    expect(filter?.category).toBe(COLLISION_CATEGORIES.TERRAIN);
    expect((filter?.mask ?? 0) & COLLISION_CATEGORIES.BALL).toBe(COLLISION_CATEGORIES.BALL);
    expect((filter?.mask ?? 0) & COLLISION_CATEGORIES.MOVABLE).toBe(COLLISION_CATEGORIES.MOVABLE);
    harness.world.dispose();
  });

  it('removes the rocket hull after launch but keeps the podium as a solid platform', () => {
    const harness = createHarness();
    const events: Array<{ type: string }> = [];
    harness.world.onPhysicsEvent((event) => events.push(event));
    harness.world.createBall({ x: 200, y: 382 }, ballOptions);
    harness.world.createRocket({ id: 'rocket-a', x: 320, y: 400, buttonX: 200, buttonY: 400 });
    const rocketParts = harness.bodies.filter((body) => body.label?.startsWith('ROCKET:rocket-a'));
    const button = bodyFor(harness, 'ROCKET_BUTTON:rocket-a');
    harness.world.launchRocket('rocket-a');
    expect(rocketParts).toHaveLength(5);
    expect(rocketParts.every((part) => part.destroyed)).toBe(true);
    expect(button.destroyed).not.toBe(true);

    const ball = bodyFor(harness, 'BALL');
    ball.velocity = PhysicsAdapter.toMatterVelocity({ x: 0, y: 0 });
    harness.collide(ball, button);
    harness.world.step(16);
    expect(events.some((event) => event.type === 'BALL_TERRAIN_CONTACT_STARTED')).toBe(true);
    expect(events.some((event) => event.type === 'ROCKET_BUTTON_PRESSED')).toBe(false);
    harness.world.dispose();
  });

  it('can remove both rocket and button bodies when an entire level is cleared', () => {
    const harness = createHarness();
    harness.world.createRocket({ id: 'rocket-a', x: 320, y: 400, buttonX: 200, buttonY: 400 });
    const rocketParts = harness.bodies.filter((body) => body.label?.startsWith('ROCKET:rocket-a'));
    const button = bodyFor(harness, 'ROCKET_BUTTON:rocket-a');
    harness.world.removeRocket('rocket-a');
    expect(rocketParts).toHaveLength(5);
    expect(rocketParts.every((part) => part.destroyed)).toBe(true);
    expect(button.destroyed).toBe(true);
    harness.world.dispose();
  });
});
