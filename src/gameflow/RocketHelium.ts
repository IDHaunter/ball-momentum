/** Returns the remaining helium after a successful rocket launch, or null when unaffordable. */
export function getRemainingHeliumAfterRocketLaunch(available: number, required: number): number | null {
  if (!Number.isFinite(available) || !Number.isFinite(required)) return null;
  const safeAvailable = Math.max(0, Math.floor(available));
  const safeRequired = Math.max(1, Math.floor(required));
  return safeAvailable < safeRequired ? null : safeAvailable - safeRequired;
}
