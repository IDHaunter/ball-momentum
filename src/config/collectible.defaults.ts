/** Shared physics and presentation constants for collectible resources. */
export const COLLECTIBLE_DEFAULTS = {
  interactionDurationMs: 500,
  ghostFlightDurationMs: 680,
  like: {
    radiusPx: 15,
    placementClearancePx: 17,
    mass: 0.075,
    restitution: 0.88,
    friction: 0.025,
    frictionStatic: 0.035,
    frictionAir: 0.004,
  },
  heliumBalloon: {
    radiusPx: 16,
    placementClearancePx: 35,
    mass: 0.065,
    restitution: 0.32,
    friction: 0.018,
    frictionStatic: 0.025,
    frictionAir: 0.012,
    angularDamping: 0.72,
    uprightSpring: 0.025,
    movementRadiusPx: 32,
    wanderMinimumTargetDurationMs: 2200,
    wanderMaximumTargetDurationMs: 4200,
    wanderAttractionPerSecond: 0.52,
    wanderVelocityResponsePerSecond: 1.35,
    wanderMaximumSpeed: 12,
  },
} as const;

/**
 * A light restoring spring and strong angular damping give the helium balloon
 * the stabilising effect of a weighted keel without adding a snag-prone string
 * collider to the Matter body.
 */
export function getStabilizedBalloonAngularVelocity(angle: number, angularVelocity: number): number {
  const uprightError = Math.atan2(Math.sin(angle), Math.cos(angle));
  return angularVelocity * COLLECTIBLE_DEFAULTS.heliumBalloon.angularDamping
    - uprightError * COLLECTIBLE_DEFAULTS.heliumBalloon.uprightSpring;
}
