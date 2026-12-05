/**
 * Filters out the tiny normal-velocity changes caused by rolling contact on a
 * ramp while still allowing genuine impacts at every supported slope angle.
 * The threshold grows with total speed so high-speed tangential rolling does
 * not turn solver noise into repeated hops.
 */
export const MIN_INCLINED_SURFACE_IMPACT_SPEED = 14;
export const INCLINED_SURFACE_IMPACT_SPEED_RATIO = 0.04;

export function isMeaningfulInclinedSurfaceImpact(
  normalImpactSpeed: number,
  incomingVelocity: { x: number; y: number },
): boolean {
  const incomingSpeed = Math.hypot(incomingVelocity.x, incomingVelocity.y);
  const threshold = Math.max(
    MIN_INCLINED_SURFACE_IMPACT_SPEED,
    incomingSpeed * INCLINED_SURFACE_IMPACT_SPEED_RATIO,
  );
  return Number.isFinite(normalImpactSpeed) && normalImpactSpeed >= threshold;
}


/**
 * A player who is already supported and moving uphill is entering a ramp,
 * not striking a wall. Let the physics solver settle the contact onto the
 * ramp instead of applying an outward rebound that would kick the ball back
 * down the slope and clear its grounded state.
 */
export function getUphillSurfaceTangent(
  normal: { x: number; y: number },
): { x: number; y: number } | null {
  const normalLength = Math.hypot(normal.x, normal.y);
  if (normalLength < 1e-6) return null;
  const nx = normal.x / normalLength;
  const ny = normal.y / normalLength;
  // Flat floors and near-vertical walls do not have a useful climb tangent.
  if (ny >= -0.05 || Math.abs(nx) < 0.001) return null;

  // Pick the surface tangent that points uphill (negative world Y).
  return nx < 0
    ? { x: -ny, y: nx }
    : { x: ny, y: -nx };
}

export function isGroundedUphillRampApproach(
  normal: { x: number; y: number },
  incomingVelocity: { x: number; y: number },
  hasRecentGroundSupport: boolean,
): boolean {
  if (!hasRecentGroundSupport) return false;
  const uphillTangent = getUphillSurfaceTangent(normal);
  if (!uphillTangent) return false;

  const uphillSpeed = incomingVelocity.x * uphillTangent.x
    + incomingVelocity.y * uphillTangent.y;
  const incomingSpeed = Math.hypot(incomingVelocity.x, incomingVelocity.y);
  const minimumUphillSpeed = Math.max(18, incomingSpeed * 0.05);
  return Number.isFinite(uphillSpeed) && uphillSpeed >= minimumUphillSpeed;
}
