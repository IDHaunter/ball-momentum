import type { Vector2 } from './PhysicsTypes';

export interface BallisticIntercept {
  velocity: Vector2;
  flightTimeSeconds: number;
}

/**
 * Finds a fixed launch velocity that intercepts a target moving at constant
 * velocity under uniform vertical gravity. The returned velocity is frozen at
 * launch time; callers must not steer the projectile afterwards.
 */
export function calculateBallisticIntercept(
  origin: Vector2,
  target: Vector2,
  targetVelocity: Vector2,
  gravityY: number,
  projectileSpeed: number,
  maximumFlightTimeSeconds = 2.8,
): BallisticIntercept | null {
  if (!Number.isFinite(projectileSpeed) || projectileSpeed <= 0 || maximumFlightTimeSeconds <= 0) return null;

  const residual = (time: number): number => {
    const dx = target.x + targetVelocity.x * time - origin.x;
    const dy = target.y + targetVelocity.y * time - origin.y - 0.5 * gravityY * time * time;
    return Math.hypot(dx, dy) - projectileSpeed * time;
  };

  const minimumTime = 0.055;
  const scanStep = 0.015;
  let previousTime = minimumTime;
  let previousResidual = residual(previousTime);

  for (let time = minimumTime + scanStep; time <= maximumFlightTimeSeconds + 1e-9; time += scanStep) {
    const currentResidual = residual(time);
    if (previousResidual >= 0 && currentResidual <= 0) {
      let low = previousTime;
      let high = time;
      for (let iteration = 0; iteration < 32; iteration += 1) {
        const middle = (low + high) / 2;
        if (residual(middle) > 0) low = middle;
        else high = middle;
      }
      const flightTimeSeconds = (low + high) / 2;
      const dx = target.x + targetVelocity.x * flightTimeSeconds - origin.x;
      const dy = target.y + targetVelocity.y * flightTimeSeconds - origin.y
        - 0.5 * gravityY * flightTimeSeconds * flightTimeSeconds;
      const velocity = { x: dx / flightTimeSeconds, y: dy / flightTimeSeconds };
      const speed = Math.hypot(velocity.x, velocity.y);
      if (!Number.isFinite(speed) || Math.abs(speed - projectileSpeed) > Math.max(2, projectileSpeed * 0.015)) return null;
      return { velocity, flightTimeSeconds };
    }
    previousTime = time;
    previousResidual = currentResidual;
  }
  return null;
}


/**
 * Calculates the launch velocity needed for an intercept while keeping the
 * projectile below a configured maximum speed. Shorter shots use less impulse;
 * difficult/long shots may use the full speed budget.
 */
export function calculateBallisticLaunch(
  origin: Vector2,
  target: Vector2,
  targetVelocity: Vector2,
  gravityY: number,
  maximumSpeed: number,
  maximumFlightTimeSeconds = 2.8,
): BallisticIntercept | null {
  if (!Number.isFinite(maximumSpeed) || maximumSpeed <= 0
    || !Number.isFinite(maximumFlightTimeSeconds) || maximumFlightTimeSeconds <= 0) return null;

  const minimumTime = Math.min(0.22, maximumFlightTimeSeconds);
  const distance = Math.hypot(target.x - origin.x, target.y - origin.y);
  const preferredTime = Math.min(
    maximumFlightTimeSeconds,
    Math.max(minimumTime, distance / (maximumSpeed * 0.55)),
  );
  const velocityAt = (time: number): Vector2 => ({
    x: (target.x + targetVelocity.x * time - origin.x) / time,
    y: (target.y + targetVelocity.y * time - origin.y - 0.5 * gravityY * time * time) / time,
  });
  const getCandidate = (time: number): BallisticIntercept => ({
    velocity: velocityAt(time),
    flightTimeSeconds: time,
  });
  const withinSpeedBudget = (candidate: BallisticIntercept): boolean => {
    const speed = Math.hypot(candidate.velocity.x, candidate.velocity.y);
    return Number.isFinite(speed) && speed <= maximumSpeed * 0.999;
  };

  const preferred = getCandidate(preferredTime);
  if (withinSpeedBudget(preferred)) return preferred;

  // If a target is elevated or moving quickly, a longer flight may need less
  // initial speed. Select the earliest later time that stays within the cap.
  const scanStep = 0.025;
  for (let time = preferredTime + scanStep; time <= maximumFlightTimeSeconds + 1e-9; time += scanStep) {
    const candidate = getCandidate(Math.min(time, maximumFlightTimeSeconds));
    if (withinSpeedBudget(candidate)) return candidate;
  }

  // At some geometries no slower exact shot exists. Use the maximum-speed
  // ballistic solution if one is reachable, otherwise let the caller use its
  // direct fixed-speed fallback.
  return calculateBallisticIntercept(
    origin, target, targetVelocity, gravityY, maximumSpeed, maximumFlightTimeSeconds,
  );
}

/** Returns a safe direct-shot fallback when a moving target has no ballistic intercept. */
export function calculateDirectFallbackVelocity(
  origin: Vector2,
  target: Vector2,
  targetVelocity: Vector2,
  projectileSpeed: number,
  gravityY: number,
): Vector2 {
  const distance = Math.hypot(target.x - origin.x, target.y - origin.y);
  const flightTime = Math.max(0.18, Math.min(1.4, distance / projectileSpeed));
  const predicted = {
    x: target.x + targetVelocity.x * flightTime,
    y: target.y + targetVelocity.y * flightTime,
  };
  const dx = predicted.x - origin.x;
  const dy = predicted.y - origin.y - 0.5 * gravityY * flightTime * flightTime;
  const length = Math.hypot(dx, dy) || 1;
  return { x: dx / length * projectileSpeed, y: dy / length * projectileSpeed };
}


/**
 * Solves a ballistic intercept while keeping the launch direction fixed.
 * This lets a slowly traversing cannon fire along the direction its barrel
 * has actually reached instead of snapping to the latest ideal solution.
 */
export function calculateBallisticLaunchAtAngle(
  origin: Vector2,
  target: Vector2,
  targetVelocity: Vector2,
  gravityY: number,
  angle: number,
  maximumSpeed: number,
  maximumFlightTimeSeconds = 2.8,
): BallisticIntercept | null {
  if (!Number.isFinite(angle) || !Number.isFinite(maximumSpeed) || maximumSpeed <= 0
    || !Number.isFinite(maximumFlightTimeSeconds) || maximumFlightTimeSeconds <= 0) return null;

  const cos = Math.cos(angle);
  if (Math.abs(cos) < 0.035) return null;
  const tan = Math.tan(angle);
  const dx = target.x - origin.x;
  const dy = target.y - origin.y;
  const a = 0.5 * gravityY;
  const b = targetVelocity.x * tan - targetVelocity.y;
  const c = dx * tan - dy;
  const candidates: number[] = [];

  if (Math.abs(a) < 1e-8) {
    if (Math.abs(b) < 1e-8) return null;
    candidates.push(-c / b);
  } else {
    const discriminant = b * b - 4 * a * c;
    if (discriminant < 0) return null;
    const root = Math.sqrt(discriminant);
    candidates.push((-b - root) / (2 * a), (-b + root) / (2 * a));
  }

  const valid = candidates
    .filter((time) => Number.isFinite(time) && time >= 0.055 && time <= maximumFlightTimeSeconds)
    .sort((left, right) => left - right);

  for (const flightTimeSeconds of valid) {
    const speed = (dx / flightTimeSeconds + targetVelocity.x) / cos;
    if (!Number.isFinite(speed) || speed <= 0 || speed > maximumSpeed * 1.001) continue;
    const velocity = { x: cos * speed, y: Math.sin(angle) * speed };
    const impact = {
      x: origin.x + velocity.x * flightTimeSeconds,
      y: origin.y + velocity.y * flightTimeSeconds + 0.5 * gravityY * flightTimeSeconds ** 2,
    };
    const targetImpact = {
      x: target.x + targetVelocity.x * flightTimeSeconds,
      y: target.y + targetVelocity.y * flightTimeSeconds,
    };
    if (Math.hypot(impact.x - targetImpact.x, impact.y - targetImpact.y) > 0.05) continue;
    return { velocity, flightTimeSeconds };
  }
  return null;
}

/** Advances an angle by a bounded amount along the shortest rotational path. */
export function moveAngleTowards(current: number, target: number, maximumStep: number): number {
  const rawDifference = target - current;
  const difference = Math.atan2(Math.sin(rawDifference), Math.cos(rawDifference));
  const step = Math.max(0, maximumStep);
  if (Math.abs(difference) <= step) return current + difference;
  return current + Math.sign(difference) * step;
}
