import { describe, expect, it } from 'vitest';
import { PHYSICS_DEFAULTS } from '../../src/config/physics.defaults';
import { createBallState } from '../../src/player/BallModel';
import { JumpController } from '../../src/player/JumpController';
import type { IPhysicsBody } from '../../src/physics/IPhysicsBody';

class FakeBody implements IPhysicsBody {
  velocity = { x: 0, y: 0 };
  getSnapshot() { return { position: { x: 10, y: 20 }, velocity: { ...this.velocity }, angle: 0, angularVelocity: 0 }; }
  setPosition(): void {}
  setVelocity(value: { x: number; y: number }): void { this.velocity = { ...value }; }
  addVelocityDelta(value: { x: number; y: number }): void { this.velocity.x += value.x; this.velocity.y += value.y; }
  setAngularVelocity(): void {}
  setAwake(): void {}
  destroy(): void {}
}

describe('JumpController', () => {
  it('waits for the anticipation window before launching', () => {
    const state = createBallState();
    state.grounded = true;
    const controller = new JumpController(PHYSICS_DEFAULTS, state);
    const body = new FakeBody();
    controller.requestJump(1, 100);
    expect(controller.updateBeforePhysics(159, body)).toBe(false);
    expect(controller.updateBeforePhysics(160, body)).toBe(true);
    expect(body.velocity.y).toBe(-PHYSICS_DEFAULTS.jump.baseVelocity * PHYSICS_DEFAULTS.jump.maxStrengthMultiplier);
    expect(state.takeoffAtMs).toBe(160);
    expect(state.airBoostAvailable).toBe(true);
  });

  it('launches perpendicular to steep slopes and weakens the jump as the slope gets steeper', () => {
    const launchAtAngle = (angleDegrees: number) => {
      const state = createBallState();
      state.grounded = true;
      const controller = new JumpController(PHYSICS_DEFAULTS, state);
      const body = new FakeBody();
      const radians = angleDegrees * Math.PI / 180;
      const normal = { x: -Math.sin(radians), y: -Math.cos(radians) };
      controller.requestJump(1, 100, normal);
      expect(controller.updateBeforePhysics(160, body)).toBe(true);
      return { velocity: body.velocity, normal };
    };

    const moderate = launchAtAngle(50);
    const steep = launchAtAngle(80);
    const moderateSpeed = Math.hypot(moderate.velocity.x, moderate.velocity.y);
    const steepSpeed = Math.hypot(steep.velocity.x, steep.velocity.y);

    expect(moderate.velocity.x).toBeLessThan(0);
    expect(moderate.velocity.y).toBeLessThan(0);
    expect(moderate.velocity.x * moderate.normal.y - moderate.velocity.y * moderate.normal.x).toBeCloseTo(0, 5);
    expect(steep.velocity.x * steep.normal.y - steep.velocity.y * steep.normal.x).toBeCloseTo(0, 5);
    expect(steepSpeed).toBeLessThan(moderateSpeed);
    expect(steepSpeed).toBeGreaterThan(0);
  });

  it('uses the landing slope normal for an early buffered jump', () => {
    const state = createBallState();
    const controller = new JumpController(PHYSICS_DEFAULTS, state);
    const body = new FakeBody();
    const angle = 68 * Math.PI / 180;
    const normal = { x: Math.sin(angle), y: -Math.cos(angle) };

    controller.requestJump(1, 100);
    controller.onLanding(180, normal);
    expect(controller.updateBeforePhysics(240, body)).toBe(true);
    expect(body.velocity.x).toBeGreaterThan(0);
    expect(body.velocity.y).toBeLessThan(0);
    expect(body.velocity.x * normal.y - body.velocity.y * normal.x).toBeCloseTo(0, 5);
  });

  it('inherits the velocity of a moving support when jumping from a rolling stone', () => {
    const state = createBallState();
    state.grounded = true;
    const controller = new JumpController(PHYSICS_DEFAULTS, state);
    const body = new FakeBody();
    const surfaceVelocity = { x: 125, y: 18 };
    body.setVelocity(surfaceVelocity);

    controller.requestJump(1, 100, { x: 0, y: -1 }, surfaceVelocity);
    expect(controller.updateBeforePhysics(160, body)).toBe(true);
    expect(body.velocity.x).toBeCloseTo(surfaceVelocity.x, 5);
    expect(body.velocity.y).toBeCloseTo(
      surfaceVelocity.y - PHYSICS_DEFAULTS.jump.baseVelocity * PHYSICS_DEFAULTS.jump.maxStrengthMultiplier,
      5,
    );
  });

  it('accepts a jump during coyote time', () => {
    const state = createBallState();
    state.lastGroundedAtMs = 1000;
    const controller = new JumpController(PHYSICS_DEFAULTS, state);
    controller.requestJump(0.5, 1050);
    const body = new FakeBody();
    expect(controller.updateBeforePhysics(1110, body)).toBe(true);
  });

  it('buffers an early airborne jump until landing', () => {
    const state = createBallState();
    const controller = new JumpController(PHYSICS_DEFAULTS, state);
    const body = new FakeBody();
    controller.requestJump(1, 100);
    expect(state.pendingJumpUntilMs).toBe(220);
    controller.onLanding(180);
    expect(controller.updateBeforePhysics(240, body)).toBe(true);
    expect(body.velocity.y).toBe(-PHYSICS_DEFAULTS.jump.baseVelocity * PHYSICS_DEFAULTS.jump.maxStrengthMultiplier);
    expect(state.pendingJumpUntilMs).toBe(null);
  });
});
