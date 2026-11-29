import { describe, expect, it } from 'vitest';
import { calculateBallisticIntercept, calculateBallisticLaunch, calculateBallisticLaunchAtAngle, calculateDirectFallbackVelocity, moveAngleTowards } from '../../src/physics/ArtilleryBallistics';
import type { Vector2 } from '../../src/physics/PhysicsTypes';

function positionAt(origin: Vector2, velocity: Vector2, gravityY: number, time: number): Vector2 {
  return {
    x: origin.x + velocity.x * time,
    y: origin.y + velocity.y * time + 0.5 * gravityY * time * time,
  };
}

describe('artillery fixed-trajectory ballistics', () => {
  it('solves a ballistic shot against a stationary target', () => {
    const origin = { x: 120, y: 310 };
    const target = { x: 520, y: 270 };
    const speed = 760;
    const gravity = 1000;

    const result = calculateBallisticIntercept(origin, target, { x: 0, y: 0 }, gravity, speed, 2.8);

    expect(result).not.toBeNull();
    if (!result) throw new Error('Expected a ballistic solution');
    const impact = positionAt(origin, result.velocity, gravity, result.flightTimeSeconds);
    expect(impact.x).toBeCloseTo(target.x, 3);
    expect(impact.y).toBeCloseTo(target.y, 3);
    expect(Math.hypot(result.velocity.x, result.velocity.y)).toBeCloseTo(speed, 1);
  });

  it('leads a moving target and freezes the solved launch velocity', () => {
    const origin = { x: 250, y: 520 };
    const target = { x: 680, y: 340 };
    const targetVelocity = { x: -135, y: 28 };
    const speed = 820;
    const gravity = 1000;

    const result = calculateBallisticIntercept(origin, target, targetVelocity, gravity, speed, 2.8);

    expect(result).not.toBeNull();
    if (!result) throw new Error('Expected a moving-target intercept');
    const projectileImpact = positionAt(origin, result.velocity, gravity, result.flightTimeSeconds);
    const targetImpact = {
      x: target.x + targetVelocity.x * result.flightTimeSeconds,
      y: target.y + targetVelocity.y * result.flightTimeSeconds,
    };
    expect(projectileImpact.x).toBeCloseTo(targetImpact.x, 3);
    expect(projectileImpact.y).toBeCloseTo(targetImpact.y, 3);
    expect(Math.hypot(result.velocity.x, result.velocity.y)).toBeCloseTo(speed, 1);
  });


  it('calculates only the impulse needed for the distance while respecting the maximum speed', () => {
    const origin = { x: 100, y: 400 };
    const nearTarget = { x: 200, y: 400 };
    const farTarget = { x: 700, y: 400 };
    const maximumSpeed = 1050;
    const gravity = 1000;
    const nearShot = calculateBallisticLaunch(origin, nearTarget, { x: 0, y: 0 }, gravity, maximumSpeed, 2.8);
    const farShot = calculateBallisticLaunch(origin, farTarget, { x: 0, y: 0 }, gravity, maximumSpeed, 2.8);

    expect(nearShot).not.toBeNull();
    expect(farShot).not.toBeNull();
    if (!nearShot || !farShot) throw new Error('Expected both launch solutions');
    const nearSpeed = Math.hypot(nearShot.velocity.x, nearShot.velocity.y);
    const farSpeed = Math.hypot(farShot.velocity.x, farShot.velocity.y);
    expect(nearSpeed).toBeLessThan(farSpeed);
    expect(farSpeed).toBeLessThanOrEqual(maximumSpeed);
    const nearImpact = positionAt(origin, nearShot.velocity, gravity, nearShot.flightTimeSeconds);
    const farImpact = positionAt(origin, farShot.velocity, gravity, farShot.flightTimeSeconds);
    expect(nearImpact.x).toBeCloseTo(nearTarget.x, 3);
    expect(nearImpact.y).toBeCloseTo(nearTarget.y, 3);
    expect(farImpact.x).toBeCloseTo(farTarget.x, 3);
    expect(farImpact.y).toBeCloseTo(farTarget.y, 3);
  });

  it('returns no intercept when the target cannot be reached inside the flight-time window', () => {
    expect(calculateBallisticIntercept(
      { x: 0, y: 0 }, { x: 1200, y: 0 }, { x: 0, y: 0 }, 1000, 400, 0.35,
    )).toBeNull();
  });

  it('provides a finite fixed-speed fallback when no exact intercept exists', () => {
    const speed = 620;
    const velocity = calculateDirectFallbackVelocity(
      { x: 10, y: 40 }, { x: 450, y: 180 }, { x: 70, y: -20 }, speed, 1000,
    );
    expect(Number.isFinite(velocity.x)).toBe(true);
    expect(Number.isFinite(velocity.y)).toBe(true);
    expect(Math.hypot(velocity.x, velocity.y)).toBeCloseTo(speed, 6);
  });

  it('solves a moving-target intercept along the barrel angle that has actually been reached', () => {
    const origin = { x: 120, y: 310 };
    const target = { x: 520, y: 270 };
    const targetVelocity = { x: -55, y: 18 };
    const gravity = 1000;
    const flightTime = 0.46;
    const targetAtImpact = {
      x: target.x + targetVelocity.x * flightTime,
      y: target.y + targetVelocity.y * flightTime,
    };
    const dx = targetAtImpact.x - origin.x;
    const dy = targetAtImpact.y - origin.y - 0.5 * gravity * flightTime ** 2;
    const horizontalSpeed = dx / flightTime;
    const verticalSpeed = dy / flightTime;
    const angle = Math.atan2(verticalSpeed, horizontalSpeed);

    const result = calculateBallisticLaunchAtAngle(
      origin, target, targetVelocity, gravity, angle, 1200, 2.8,
    );

    expect(result).not.toBeNull();
    if (!result) throw new Error('Expected a fixed-angle ballistic solution');
    const projectileImpact = positionAt(origin, result.velocity, gravity, result.flightTimeSeconds);
    expect(projectileImpact.x).toBeCloseTo(target.x + targetVelocity.x * result.flightTimeSeconds, 2);
    expect(projectileImpact.y).toBeCloseTo(target.y + targetVelocity.y * result.flightTimeSeconds, 2);
    expect(result.flightTimeSeconds).toBeCloseTo(flightTime, 2);
  });

  it('moves the barrel by a bounded amount and uses the shortest direction across angle wrapping', () => {
    expect(moveAngleTowards(0, 1, 0.2)).toBeCloseTo(0.2, 8);
    expect(moveAngleTowards(1, 0.4, 0.2)).toBeCloseTo(0.8, 8);
    expect(moveAngleTowards(3.1, -3.1, 0.1)).toBeCloseTo(3.183185307, 6);
    expect(moveAngleTowards(0.3, 0.2, 0.5)).toBeCloseTo(0.2, 8);
  });

});
