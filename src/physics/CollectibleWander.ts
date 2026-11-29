import type { Vector2 } from './PhysicsTypes';

/** Mutable, deterministic wander state for one idle helium balloon. */
export interface CollectibleWanderState {
  target: Vector2;
  targetRemainingMs: number;
  randomState: number;
}

export interface CollectibleWanderSettings {
  radiusPx: number;
  minimumTargetDurationMs: number;
  maximumTargetDurationMs: number;
  attractionPerSecond: number;
  velocityResponsePerSecond: number;
  maximumSpeed: number;
}

/** Stable FNV-1a seed: level reloads produce the same gentle motion per item. */
export function createCollectibleWanderState(id: string, anchor: Vector2): CollectibleWanderState {
  let seed = 2166136261;
  for (let index = 0; index < id.length; index += 1) {
    seed ^= id.charCodeAt(index);
    seed = Math.imul(seed, 16777619);
  }
  return {
    target: { ...anchor },
    targetRemainingMs: 0,
    randomState: seed >>> 0 || 1,
  };
}

function nextRandom(state: CollectibleWanderState): number {
  state.randomState = (Math.imul(state.randomState, 1664525) + 1013904223) >>> 0;
  return state.randomState / 0x100000000;
}

function chooseTarget(state: CollectibleWanderState, anchor: Vector2, radius: number, settings: CollectibleWanderSettings): void {
  const angle = nextRandom(state) * Math.PI * 2;
  // sqrt(random) distributes targets evenly over the disk instead of clustering
  // them near its centre. Keeping a little margin avoids constant edge correction.
  const distance = Math.sqrt(nextRandom(state)) * radius * 0.78;
  state.target = {
    x: anchor.x + Math.cos(angle) * distance,
    y: anchor.y + Math.sin(angle) * distance,
  };
  state.targetRemainingMs = settings.minimumTargetDurationMs
    + nextRandom(state) * (settings.maximumTargetDurationMs - settings.minimumTargetDurationMs);
}

/**
 * Produce a low-speed, smoothly changing velocity toward an occasional random
 * waypoint inside the assigned circular movement area.
 */
export function updateCollectibleWanderVelocity(
  state: CollectibleWanderState,
  anchor: Vector2,
  position: Vector2,
  currentVelocity: Vector2,
  deltaMs: number,
  settings: CollectibleWanderSettings,
): Vector2 {
  const deltaSeconds = Math.max(0, Math.min(deltaMs, 50)) / 1000;
  if (deltaSeconds === 0 || settings.radiusPx <= 0) return { x: 0, y: 0 };

  state.targetRemainingMs -= deltaMs;
  if (state.targetRemainingMs <= 0) chooseTarget(state, anchor, settings.radiusPx, settings);

  const fromAnchor = { x: position.x - anchor.x, y: position.y - anchor.y };
  const distanceFromAnchor = Math.hypot(fromAnchor.x, fromAnchor.y);
  let target = state.target;
  if (distanceFromAnchor > settings.radiusPx * 0.88) {
    // If a collision pushed the balloon toward the edge, guide it gently inward.
    target = anchor;
  }

  const offsetX = target.x - position.x;
  const offsetY = target.y - position.y;
  let desiredX = offsetX * settings.attractionPerSecond;
  let desiredY = offsetY * settings.attractionPerSecond;

  const desiredSpeed = Math.hypot(desiredX, desiredY);
  if (desiredSpeed > settings.maximumSpeed) {
    const factor = settings.maximumSpeed / desiredSpeed;
    desiredX *= factor;
    desiredY *= factor;
  }

  // Softly reduce any outward velocity near the edge; no teleporting or hard orbit.
  if (distanceFromAnchor > settings.radiusPx * 0.82 && distanceFromAnchor > 0) {
    const normalX = fromAnchor.x / distanceFromAnchor;
    const normalY = fromAnchor.y / distanceFromAnchor;
    const outwardSpeed = currentVelocity.x * normalX + currentVelocity.y * normalY;
    if (outwardSpeed > 0) {
      desiredX -= normalX * outwardSpeed * 1.15;
      desiredY -= normalY * outwardSpeed * 1.15;
    }
  }

  const response = Math.min(1, deltaSeconds * settings.velocityResponsePerSecond);
  let nextX = currentVelocity.x + (desiredX - currentVelocity.x) * response;
  let nextY = currentVelocity.y + (desiredY - currentVelocity.y) * response;
  const nextSpeed = Math.hypot(nextX, nextY);
  if (nextSpeed > settings.maximumSpeed) {
    const factor = settings.maximumSpeed / nextSpeed;
    nextX *= factor;
    nextY *= factor;
  }
  return { x: nextX, y: nextY };
}
