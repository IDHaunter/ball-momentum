/** Returns a usable optional pickup caption, suppressing missing and whitespace-only values. */
export function resolvePickupCaption(message?: string): string | null {
  const normalized = message?.trim();
  return normalized ? normalized : null;
}
