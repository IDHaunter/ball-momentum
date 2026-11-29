import { describe, expect, it } from 'vitest';
import { MatterPhysicsWorld } from '../../src/physics/MatterPhysicsWorld';
import type { MatterBodyLike, MatterGameObjectLike } from '../../src/physics/MatterPhysicsBody';
import type { CollisionEventLike } from '../../src/physics/MatterCollisionMapper';
import type { BallPhysicsOptions, ResourceCollectiblePhysicsOptions } from '../../src/physics/PhysicsTypes';

const TEST_GRAVITY_SCALE = 0.001;

interface TestBody extends MatterBodyLike {
  mass: number;
  force: { x: number; y: number };
  label?: string;
}

function createHarness() {
  const handlers = new Map<string, (event: CollisionEventLike) => void>();
  const bodies: TestBody[] = [];
  const observedCollectibleForces: Array<{ x: number; y: number }> = [];
  const gravity = { x: 0, y: 1, scale: TEST_GRAVITY_SCALE };

  const makeBody = (x: number, y: number, options: Record<string, unknown> = {}): TestBody => {
    const body: TestBody = {
      position: { x, y },
      velocity: { x: 0, y: 0 },
      angle: 0,
      angularVelocity: 0,
      mass: Number(options.mass ?? 1),
      force: { x: 0, y: 0 },
      label: String(options.label ?? ''),
    };
    bodies.push(body);
    return body;
  };

  const scene = {
    add: { zone: () => ({}) },
    matter: {
      world: {
        autoUpdate: false,
        engine: { timing: { timeScale: 1 }, gravity },
        on(event: string, listener: (event: CollisionEventLike) => void) { handlers.set(event, listener); },
        off(event: string) { handlers.delete(event); },
        step() {
          const collectible = bodies.find((body) => typeof body.label === 'string' && body.label.startsWith('COLLECTIBLE:'));
          if (collectible) {
            observedCollectibleForces.push({ ...collectible.force });
            // Matter clears the body's force accumulator after every engine step.
            collectible.force.x = 0;
            collectible.force.y = 0;
          }
        },
        setGravity(x: number, y: number, scale = 0.001) {
          gravity.x = x;
          gravity.y = y;
          gravity.scale = scale;
        },
      },
      add: {
        circle(x: number, y: number, _radius: number, options: Record<string, unknown>) {
          return makeBody(x, y, options);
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
            destroy() { return this; },
          };
        },
      },
    },
  };

  return {
    world: new MatterPhysicsWorld(scene as never),
    bodies,
    observedCollectibleForces,
    emitCollision(ball: TestBody, collectible: TestBody) {
      handlers.get('collisionstart')?.({
        pairs: [{ bodyA: ball, bodyB: collectible, collision: { normal: { x: -1, y: 0 }, supports: [] } }],
      });
    },
  };
}

const ballOptions: BallPhysicsOptions = {
  radiusPx: 18, mass: 1, restitution: 0.05, friction: 0.8,
  frictionStatic: 0.8, frictionAir: 0, fixedRotation: false,
};

const likeOptions: ResourceCollectiblePhysicsOptions = {
  id: 'suspended-like', type: 'like', x: 200, y: 150, radius: 15, mass: 0.075,
  restitution: 0.88, friction: 0.025, frictionStatic: 0.035, frictionAir: 0.004,
  movementRadius: 0, killPlaneY: 1000,
};

describe('MatterPhysicsWorld collectible suspension', () => {
  it('cancels gravity while the resource is idle, then restores gravity after player contact', () => {
    const harness = createHarness();
    harness.world.createBall({ x: 100, y: 150 }, ballOptions);
    harness.world.createCollectible(likeOptions);
    const ball = harness.bodies.find((body) => body.label === 'BALL');
    const collectible = harness.bodies.find((body) => body.label === 'COLLECTIBLE:suspended-like');
    if (!ball || !collectible) throw new Error('Expected player ball and resource body');

    harness.world.step(16);
    expect(harness.observedCollectibleForces[0]?.x).toBe(0);
    expect(harness.observedCollectibleForces[0]?.y).toBeCloseTo(-0.000075, 10);
    expect(harness.world.getCollectibleSnapshots()[0]?.impactCount).toBe(0);

    harness.emitCollision(ball, collectible);
    expect(harness.world.getCollectibleSnapshots()[0]?.impactCount).toBe(1);
    harness.world.step(16);
    expect(harness.observedCollectibleForces[1]).toEqual({ x: 0, y: 0 });

    harness.world.dispose();
  });

  it('gives idle helium balloons slow drift, then stops steering after player contact', () => {
    const harness = createHarness();
    harness.world.createBall({ x: 100, y: 150 }, ballOptions);
    harness.world.createCollectible({
      ...likeOptions,
      id: 'wandering-balloon',
      type: 'heliumBalloon',
      movementRadius: 32,
    });
    const ball = harness.bodies.find((body) => body.label === 'BALL');
    const balloon = harness.bodies.find((body) => body.label === 'COLLECTIBLE:wandering-balloon');
    if (!ball || !balloon) throw new Error('Expected player ball and helium balloon');

    harness.world.step(16);
    const idleVelocity = { ...balloon.velocity };
    expect(Math.hypot(idleVelocity.x, idleVelocity.y)).toBeGreaterThan(0);

    harness.emitCollision(ball, balloon);
    harness.world.step(16);
    expect(balloon.velocity).toEqual(idleVelocity);
    // The balloon keeps its buoyancy after impact, while its idle wander
    // controller is stopped. Collision impulses remain free to move it.
    expect(harness.observedCollectibleForces[1]?.x).toBe(0);
    expect(harness.observedCollectibleForces[1]?.y).toBeCloseTo(-balloon.mass * TEST_GRAVITY_SCALE, 10);

    harness.world.dispose();
  });

});
