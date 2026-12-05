import type { Vector2 } from '../physics/PhysicsTypes';
import type { CannonGraphicsLike } from './ArtilleryCannonRenderer';

export interface CannonballImpactSceneLike {
  add: { graphics(): CannonGraphicsLike };
}

export type CannonballImpactStyle = 'player' | 'object';

type ImpactParticleKind = 'dust' | 'chip';

interface ImpactParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ageMs: number;
  lifeMs: number;
  radius: number;
  rotation: number;
  spin: number;
  color: number;
  kind: ImpactParticleKind;
}

interface ImpactBurst {
  x: number;
  y: number;
  ageMs: number;
  lifeMs: number;
  particles: ImpactParticle[];
  style: CannonballImpactStyle;
}

const PLAYER_DUST_COLORS = [0xe8d2a7, 0xc3b9a7, 0x9ca5a1, 0xf2e5c7] as const;
const OBJECT_DUST_COLORS = [0xc1aa8d, 0x968a78, 0x777a76, 0xd0b27f, 0x5d625f] as const;

/** A short dusty debris burst whenever a physical cannonball hits something. */
export class CannonballImpactRenderer {
  private readonly graphics: CannonGraphicsLike;
  private readonly bursts: ImpactBurst[] = [];
  private disposed = false;

  constructor(scene: CannonballImpactSceneLike) {
    this.graphics = scene.add.graphics().setDepth(15);
  }

  burst(position: Vector2, outwardNormal: Vector2, style: CannonballImpactStyle): void {
    if (this.disposed) return;

    const normalLength = Math.hypot(outwardNormal.x, outwardNormal.y) || 1;
    const normal = { x: outwardNormal.x / normalLength, y: outwardNormal.y / normalLength };
    const baseAngle = Math.atan2(normal.y, normal.x);
    const colors = style === 'player' ? PLAYER_DUST_COLORS : OBJECT_DUST_COLORS;
    const particles: ImpactParticle[] = [];
    const dustCount = style === 'player' ? 19 : 16;
    const chipCount = style === 'player' ? 7 : 10;

    // Fine dust is sent in a broad fan away from the surface, with enough
    // sideways spread to make the collision feel substantial at gameplay scale.
    for (let index = 0; index < dustCount; index += 1) {
      const ratio = dustCount <= 1 ? 0.5 : index / (dustCount - 1);
      const angle = baseAngle + (ratio - 0.5) * 2.85 + Math.sin(index * 2.3) * 0.12;
      const speed = 64 + (index % 5) * 24 + Math.abs(ratio - 0.5) * 34;
      particles.push({
        x: position.x + Math.cos(angle) * (index % 3),
        y: position.y + Math.sin(angle) * (index % 3),
        vx: Math.cos(angle) * speed + normal.x * 26,
        vy: Math.sin(angle) * speed + normal.y * 26 - 12,
        ageMs: 0,
        lifeMs: 330 + (index % 5) * 58,
        radius: 3.2 + (index % 4) * 1.65,
        rotation: angle,
        spin: (index % 2 === 0 ? 1 : -1) * (1.1 + (index % 3) * 0.65),
        color: colors[index % colors.length]!,
        kind: 'dust',
      });
    }

    // A few harder chips make the burst read as material scattering, not only smoke.
    for (let index = 0; index < chipCount; index += 1) {
      const ratio = chipCount <= 1 ? 0.5 : index / (chipCount - 1);
      const angle = baseAngle + (ratio - 0.5) * 2.15 + Math.cos(index * 1.8) * 0.16;
      const speed = 125 + (index % 4) * 37;
      particles.push({
        x: position.x,
        y: position.y,
        vx: Math.cos(angle) * speed + normal.x * 22,
        vy: Math.sin(angle) * speed + normal.y * 22 - 22,
        ageMs: 0,
        lifeMs: 250 + (index % 4) * 54,
        radius: 2.7 + (index % 3) * 1.2,
        rotation: angle + index * 0.8,
        spin: (index % 2 === 0 ? 1 : -1) * (4 + index % 4),
        color: colors[(index + 1) % colors.length]!,
        kind: 'chip',
      });
    }

    this.bursts.push({ x: position.x, y: position.y, ageMs: 0, lifeMs: 620, particles, style });
    if (this.bursts.length > 12) this.bursts.splice(0, this.bursts.length - 12);
  }

  update(deltaMs: number): void {
    if (this.disposed) return;
    const delta = Math.max(0, Math.min(80, deltaMs));
    const seconds = delta / 1000;
    this.graphics.clear();

    // Advance the simulation before drawing so an effect that expires on this
    // frame is removed without rendering one final transparent frame.
    for (const burst of this.bursts) {
      burst.ageMs += delta;

      for (const particle of burst.particles) {
        particle.ageMs += delta;
        const age = Math.min(1, particle.ageMs / particle.lifeMs);
        if (age >= 1) continue;

        particle.x += particle.vx * seconds;
        particle.y += particle.vy * seconds;
        particle.vy += (particle.kind === 'chip' ? 310 : 105) * seconds;
        particle.vx *= Math.max(0, 1 - seconds * (particle.kind === 'chip' ? 1.15 : 2.4));
        particle.vy *= Math.max(0, 1 - seconds * 0.55);
        particle.rotation += particle.spin * seconds;
      }
    }

    for (let index = this.bursts.length - 1; index >= 0; index -= 1) {
      const burst = this.bursts[index]!;
      if (burst.ageMs >= burst.lifeMs && burst.particles.every((particle) => particle.ageMs >= particle.lifeMs)) {
        this.bursts.splice(index, 1);
      }
    }

    for (const burst of this.bursts) {
      const burstProgress = Math.min(1, burst.ageMs / burst.lifeMs);
      const ringAlpha = Math.pow(1 - burstProgress, 1.7);
      const ringRadius = 4 + burstProgress * 27;
      this.graphics.lineStyle(1.8, burst.style === 'player' ? 0xe9d5a9 : 0xb9a58b, 0.42 * ringAlpha)
        .strokeCircle(burst.x, burst.y, ringRadius);

      for (const particle of burst.particles) {
        const age = Math.min(1, particle.ageMs / particle.lifeMs);
        if (age >= 1) continue;

        const fade = Math.pow(1 - age, particle.kind === 'chip' ? 1.15 : 1.5);
        if (particle.kind === 'dust') {
          const radius = particle.radius * (0.82 + age * 1.7);
          this.graphics.fillStyle(particle.color, 0.34 * fade).fillCircle(particle.x, particle.y, radius);
          this.graphics.lineStyle(0.85, 0xe9e1d2, 0.2 * fade)
            .strokeCircle(particle.x - particle.radius * 0.12, particle.y - particle.radius * 0.18, radius * 0.72);
        } else {
          const length = particle.radius * (1.4 - age * 0.25);
          const width = particle.radius * 0.62;
          const cos = Math.cos(particle.rotation);
          const sin = Math.sin(particle.rotation);
          const tip = { x: particle.x + cos * length, y: particle.y + sin * length };
          const backX = particle.x - cos * length * 0.72;
          const backY = particle.y - sin * length * 0.72;
          const left = { x: backX - sin * width, y: backY + cos * width };
          const right = { x: backX + sin * width, y: backY - cos * width };
          this.graphics.fillStyle(particle.color, 0.82 * fade).beginPath()
            .moveTo(tip.x, tip.y).lineTo(left.x, left.y).lineTo(right.x, right.y).closePath().fillPath();
          this.graphics.lineStyle(0.8, 0x51483e, 0.48 * fade).beginPath()
            .moveTo(tip.x, tip.y).lineTo(left.x, left.y).lineTo(right.x, right.y).closePath().strokePath();
        }
      }
    }
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.bursts.length = 0;
    this.graphics.destroy();
  }
}
