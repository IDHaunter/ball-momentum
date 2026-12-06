import type { PhysicsConfig } from '../config/config.types';
import type { PhysicsEvent, Vector2 } from './PhysicsTypes';

interface Contact { normal: Vector2; surfaceVelocity: Vector2; isMovingSupport: boolean; isRollingObject: boolean; lastSeenAtMs: number; }

export class GroundContactTracker {
  private contacts = new Map<string, Contact>();
  private readonly minimumSupportNormalY: number;

  constructor(private readonly config: PhysicsConfig) {
    this.minimumSupportNormalY = -Math.cos(config.groundContact.maxGroundAngleDegrees * Math.PI / 180);
  }

  handle(event: PhysicsEvent, nowMs: number): void {
    if (event.type === 'BALL_TERRAIN_CONTACT_ENDED') {
      this.contacts.delete(event.terrainId);
    } else if (event.type === 'BALL_TERRAIN_CONTACT_STARTED' || event.type === 'BALL_TERRAIN_CONTACT_ACTIVE') {
      if (event.supportNormal.y <= this.minimumSupportNormalY) {
        this.contacts.set(event.terrainId, {
          normal: { ...event.supportNormal },
          surfaceVelocity: event.surfaceVelocity ? { ...event.surfaceVelocity } : { x: 0, y: 0 },
          isMovingSupport: event.surfaceVelocity !== undefined,
          // Older/hand-authored physics events predate supportKind. Preserve
          // their rolling-object behaviour while distinguishing dynamic crates.
          isRollingObject: event.supportKind === 'rollingObject'
            || (event.supportKind === undefined && event.surfaceVelocity !== undefined),
          lastSeenAtMs: nowMs,
        });
      }
    }
  }

  isGrounded(nowMs: number): boolean {
    for (const contact of this.contacts.values()) {
      if (contact.normal.y <= this.minimumSupportNormalY && nowMs - contact.lastSeenAtMs <= this.config.groundContact.supportGraceMs) return true;
    }
    return false;
  }

  getSupportNormal(nowMs: number): Vector2 | null {
    let x = 0;
    let y = 0;
    let count = 0;
    for (const contact of this.contacts.values()) {
      if (contact.normal.y > this.minimumSupportNormalY || nowMs - contact.lastSeenAtMs > this.config.groundContact.supportGraceMs) continue;
      x += contact.normal.x;
      y += contact.normal.y;
      count += 1;
    }
    if (count === 0) return null;
    const length = Math.hypot(x, y);
    if (length < 1e-6) return { x: 0, y: -1 };
    return { x: x / length, y: y / length };
  }

  getRollingObjectSupportId(nowMs: number): string | null {
    for (const [terrainId, contact] of this.contacts.entries()) {
      if (contact.isRollingObject
        && contact.normal.y <= this.minimumSupportNormalY
        && nowMs - contact.lastSeenAtMs <= this.config.groundContact.supportGraceMs) return terrainId;
    }
    return null;
  }

  hasRollingObjectSupport(nowMs: number): boolean {
    return this.getRollingObjectSupportId(nowMs) !== null;
  }

  hasMovingSupport(nowMs: number): boolean {
    for (const contact of this.contacts.values()) {
      if (contact.isMovingSupport
        && contact.normal.y <= this.minimumSupportNormalY
        && nowMs - contact.lastSeenAtMs <= this.config.groundContact.supportGraceMs) return true;
    }
    return false;
  }

  getSupportVelocity(nowMs: number): Vector2 | null {
    let x = 0;
    let y = 0;
    let count = 0;
    for (const contact of this.contacts.values()) {
      if (contact.normal.y > this.minimumSupportNormalY || nowMs - contact.lastSeenAtMs > this.config.groundContact.supportGraceMs) continue;
      x += contact.surfaceVelocity.x;
      y += contact.surfaceVelocity.y;
      count += 1;
    }
    return count > 0 ? { x: x / count, y: y / count } : null;
  }

  forget(terrainId: string): void { this.contacts.delete(terrainId); }

  clear(): void { this.contacts.clear(); }
}
