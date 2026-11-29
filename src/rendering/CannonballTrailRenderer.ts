import type { Vector2 } from '../physics/PhysicsTypes';

export interface CannonballTrailGraphicsLike {
  clear(): this;
  setDepth(depth: number): this;
  fillStyle(color: number, alpha?: number): this;
  lineStyle(width: number, color: number, alpha?: number): this;
  fillCircle(x: number, y: number, radius: number): this;
  strokeCircle(x: number, y: number, radius: number): this;
  lineBetween(x1: number, y1: number, x2: number, y2: number): this;
  destroy(): void;
}

interface TrailPuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ageMs: number;
  lifeMs: number;
  radius: number;
  spin: number;
  phase: number;
}

/** A short-lived, swirling smoke wake that makes a fast dark cannonball readable. */
export class CannonballTrailRenderer {
  private readonly graphics: CannonballTrailGraphicsLike;
  private readonly puffs: TrailPuff[] = [];
  private elapsedMs = 0;
  private emissionMs = 0;
  private disposed = false;

  constructor(graphics: CannonballTrailGraphicsLike, private readonly radius: number) {
    this.graphics = graphics.setDepth(9);
  }

  update(deltaMs: number, position: Vector2, velocity: Vector2): void {
    if (this.disposed) return;
    const delta = Math.max(0, Math.min(80, deltaMs));
    const seconds = delta / 1000;
    this.elapsedMs += delta;
    this.emissionMs += delta;

    const speed = Math.hypot(velocity.x, velocity.y);
    if (speed > 30) {
      const directionX = velocity.x / speed;
      const directionY = velocity.y / speed;
      const perpendicularX = -directionY;
      const perpendicularY = directionX;
      while (this.emissionMs >= 22) {
        this.emissionMs -= 22;
        const phase = this.elapsedMs * 0.018;
        for (const side of [-1, 1] as const) {
          const lateral = side * (2.5 + (Math.sin(phase + side) + 1) * 2.2);
          const drift = 26 + (this.puffs.length % 4) * 7;
          this.puffs.push({
            x: position.x - directionX * (this.radius + 3) + perpendicularX * lateral,
            y: position.y - directionY * (this.radius + 3) + perpendicularY * lateral,
            vx: -directionX * drift + perpendicularX * side * (17 + Math.cos(phase) * 5),
            vy: -directionY * drift + perpendicularY * side * (17 + Math.cos(phase) * 5),
            ageMs: 0,
            lifeMs: 230 + (this.puffs.length % 5) * 24,
            radius: 2.1 + (this.puffs.length % 4) * 0.72,
            spin: side * (3.4 + (this.puffs.length % 3) * 0.7),
            phase,
          });
        }
      }
    }

    this.graphics.clear();
    // The amber/blue-grey glow keeps the metal core legible on dark and light terrain.
    this.graphics.fillStyle(0xffc66b, 0.12).fillCircle(position.x, position.y, this.radius * 2.45);
    this.graphics.fillStyle(0x9ec2d0, 0.13).fillCircle(position.x, position.y, this.radius * 1.75);

    for (const puff of this.puffs) {
      puff.ageMs += delta;
      puff.x += puff.vx * seconds;
      puff.y += puff.vy * seconds;
      puff.vx *= Math.max(0, 1 - seconds * 2.2);
      puff.vy *= Math.max(0, 1 - seconds * 2.2);
      const progress = Math.min(1, puff.ageMs / puff.lifeMs);
      if (progress >= 1) continue;
      const fade = Math.pow(1 - progress, 1.65);
      const radius = puff.radius * (0.8 + progress * 1.8);
      const swirl = puff.phase + puff.spin * seconds * (puff.ageMs / 80 + 1);
      const offsetX = Math.cos(swirl) * radius * 0.8;
      const offsetY = Math.sin(swirl) * radius * 0.8;
      this.graphics.fillStyle(0xb9c9cd, 0.22 * fade).fillCircle(puff.x, puff.y, radius);
      this.graphics.lineStyle(1.05, 0xe7d2a4, 0.34 * fade)
        .strokeCircle(puff.x + offsetX * 0.22, puff.y + offsetY * 0.22, radius * 0.72);
      this.graphics.lineStyle(1.1, 0xd8e3e3, 0.22 * fade)
        .lineBetween(puff.x - offsetX, puff.y - offsetY, puff.x + offsetX, puff.y + offsetY);
    }

    for (let index = this.puffs.length - 1; index >= 0; index -= 1) {
      if (this.puffs[index]!.ageMs >= this.puffs[index]!.lifeMs) this.puffs.splice(index, 1);
    }
    if (this.puffs.length > 96) this.puffs.splice(0, this.puffs.length - 96);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.puffs.length = 0;
    this.graphics.destroy();
  }
}
