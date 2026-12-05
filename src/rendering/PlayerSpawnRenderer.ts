import type Phaser from 'phaser';
import type { Vector2 } from '../physics/PhysicsTypes';

export const PLAYER_SPAWN_ANIMATION_DURATION_MS = 920;
export const PLAYER_SPAWN_REDUCED_MOTION_DURATION_MS = 240;

export interface PlayerSpawnAnimationFrame {
  progress: number;
  revealProgress: number;
  ballVisible: boolean;
  complete: boolean;
}

/** Pure timeline calculation, kept separate so the reveal timing is testable. */
export function getPlayerSpawnAnimationFrame(
  elapsedMs: number,
  durationMs = PLAYER_SPAWN_ANIMATION_DURATION_MS,
): PlayerSpawnAnimationFrame {
  const duration = Math.max(1, durationMs);
  const progress = Math.max(0, Math.min(1, elapsedMs / duration));
  const revealStart = 0.68;
  const revealProgress = Math.max(0, Math.min(1, (progress - revealStart) / (1 - revealStart)));
  return {
    progress,
    revealProgress,
    ballVisible: revealProgress > 0,
    complete: progress >= 1,
  };
}

/**
 * A compact electrical materialisation effect. With a checkpoint source it
 * draws a warm/cool energy arc from the lantern flame into the player; without
 * one, the same arcs assemble locally around the spawn point.
 */
export class PlayerSpawnRenderer {
  private readonly graphics: Phaser.GameObjects.Graphics;
  private target: Vector2 | null = null;
  private source: Vector2 | null = null;
  private elapsedMs = 0;
  private durationMs = PLAYER_SPAWN_ANIMATION_DURATION_MS;
  private active = false;
  private reducedMotion = false;
  private frame: PlayerSpawnAnimationFrame = getPlayerSpawnAnimationFrame(0);

  constructor(private readonly scene: Phaser.Scene) {
    this.graphics = scene.add.graphics().setDepth(12).setVisible(false);
  }

  start(target: Vector2, source: Vector2 | null, reducedMotion: boolean): void {
    this.target = { ...target };
    this.source = source ? { ...source } : null;
    this.elapsedMs = 0;
    this.reducedMotion = reducedMotion;
    this.durationMs = reducedMotion
      ? PLAYER_SPAWN_REDUCED_MOTION_DURATION_MS
      : PLAYER_SPAWN_ANIMATION_DURATION_MS;
    this.frame = getPlayerSpawnAnimationFrame(0, this.durationMs);
    this.active = true;
    this.graphics.clear().setVisible(true);
    this.draw();
  }

  update(deltaMs: number): boolean {
    if (!this.active) return false;
    this.elapsedMs = Math.min(this.durationMs, this.elapsedMs + Math.max(0, Math.min(100, deltaMs)));
    this.frame = getPlayerSpawnAnimationFrame(this.elapsedMs, this.durationMs);
    this.draw();
    if (!this.frame.complete) return false;
    this.active = false;
    this.graphics.clear().setVisible(false);
    return true;
  }

  setReducedMotion(enabled: boolean): void {
    if (this.reducedMotion === enabled) return;
    this.reducedMotion = enabled;
    if (!this.active) return;
    if (enabled) this.durationMs = Math.min(this.durationMs, this.elapsedMs + PLAYER_SPAWN_REDUCED_MOTION_DURATION_MS);
  }

  get isActive(): boolean { return this.active; }
  get revealProgress(): number { return this.frame.revealProgress; }
  get shouldShowBall(): boolean { return this.frame.ballVisible; }

  cancel(): void {
    this.active = false;
    this.target = null;
    this.source = null;
    this.elapsedMs = 0;
    this.frame = getPlayerSpawnAnimationFrame(PLAYER_SPAWN_ANIMATION_DURATION_MS);
    this.graphics.clear().setVisible(false);
  }

  destroy(): void {
    this.cancel();
    this.graphics.destroy();
  }

  private draw(): void {
    const target = this.target;
    if (!target) return;
    const graphics = this.graphics;
    const progress = this.frame.progress;
    const time = this.elapsedMs;
    const pulse = this.reducedMotion ? 1 : 0.78 + Math.sin(time * 0.035) * 0.22;
    graphics.clear();

    if (!this.reducedMotion) {
      if (this.source) this.drawCheckpointEnergy(this.source, target, progress, time, pulse);
      else this.drawFreeEnergy(target, progress, time, pulse);
    }

    this.drawAssemblyHalo(target, progress, time, pulse);
  }

  private drawCheckpointEnergy(source: Vector2, target: Vector2, progress: number, time: number, pulse: number): void {
    const graphics = this.graphics;
    const dx = target.x - source.x;
    const dy = target.y - source.y;
    const distance = Math.max(1, Math.hypot(dx, dy));
    const normalX = -dy / distance;
    const normalY = dx / distance;
    const beamProgress = Math.min(1, Math.max(0, (progress - 0.06) / 0.58));
    const beamFade = 1 - Math.max(0, Math.min(1, (progress - 0.66) / 0.16));
    const beamAlpha = Math.max(0, Math.min(1, (progress - 0.04) / 0.1)) * beamFade;

    graphics.fillStyle(0xffc56a, 0.12 * pulse).fillCircle(source.x, source.y, 23 + Math.sin(time * 0.025) * 3);
    graphics.fillStyle(0xffdf9a, 0.78 * pulse).fillCircle(source.x, source.y, 4.2);
    graphics.fillStyle(0xffffff, 0.8 * pulse).fillCircle(source.x - 1, source.y - 1, 1.8);

    if (beamProgress > 0 && beamAlpha > 0) {
      const branchCount = 3;
      const segments = 13;
      for (let branch = 0; branch < branchCount; branch += 1) {
        const branchOffset = (branch - 1) * 5.2;
        graphics.lineStyle(branch === 1 ? 2.2 : 1.15, branch === 1 ? 0xb9edff : 0xffd68a, beamAlpha * (branch === 1 ? 0.95 : 0.68));
        let previousX = source.x;
        let previousY = source.y;
        for (let segment = 1; segment <= segments; segment += 1) {
          const t = (segment / segments) * beamProgress;
          const envelope = Math.sin(t * Math.PI);
          const jitter = Math.sin(time * 0.031 + segment * 2.13 + branch * 1.9) * (5.5 + branch * 1.2) * envelope;
          const x = source.x + dx * t + normalX * (jitter + branchOffset * envelope);
          const y = source.y + dy * t + normalY * (jitter + branchOffset * envelope);
          graphics.lineBetween(previousX, previousY, x, y);
          previousX = x;
          previousY = y;
        }
      }

      const sparkT = Math.min(beamProgress, 0.88);
      const sparkX = source.x + dx * sparkT;
      const sparkY = source.y + dy * sparkT;
      graphics.fillStyle(0xdff8ff, 0.95 * beamAlpha).fillCircle(sparkX, sparkY, 3.2 * pulse);
      graphics.fillStyle(0xffe2a2, 0.76 * beamAlpha).fillCircle(sparkX - normalY * 2, sparkY + normalX * 2, 1.6);
    }

    if (progress > 0.35 && progress < 0.92) {
      const wispAlpha = 0.18 * (1 - progress) * pulse;
      for (let index = 0; index < 3; index += 1) {
        const drift = time * 0.012 + index * 2.1;
        const x = target.x - 10 + Math.sin(drift) * (8 + index * 2);
        const y = target.y - 8 - (progress - 0.35) * 45 - index * 6;
        graphics.fillStyle(0xcbd6df, wispAlpha).fillEllipse(x, y, 7 + index * 2, 12 + index * 2);
      }
    }
  }

  private drawFreeEnergy(target: Vector2, progress: number, time: number, pulse: number): void {
    const graphics = this.graphics;
    const radius = 27 + Math.sin(time * 0.027) * 4;
    const alpha = Math.max(0, 0.85 * (1 - progress * 0.8));
    for (let branch = 0; branch < 4; branch += 1) {
      const startAngle = branch * Math.PI / 2 + time * 0.004;
      const arcRadius = radius + branch * 3;
      graphics.lineStyle(branch % 2 === 0 ? 1.8 : 1.1, branch % 2 === 0 ? 0xbceeff : 0xffd58a, alpha * (branch % 2 === 0 ? 0.9 : 0.66));
      let previous: Vector2 | null = null;
      for (let index = 0; index <= 8; index += 1) {
        const angle = startAngle + (index / 8) * 0.92;
        const irregularity = Math.sin(time * 0.029 + index * 2.7 + branch) * 4;
        const point = {
          x: target.x + Math.cos(angle) * (arcRadius + irregularity),
          y: target.y + Math.sin(angle) * (arcRadius + irregularity),
        };
        if (previous) graphics.lineBetween(previous.x, previous.y, point.x, point.y);
        previous = point;
      }
    }
  }

  private drawAssemblyHalo(target: Vector2, progress: number, time: number, pulse: number): void {
    const graphics = this.graphics;
    const haloAlpha = Math.max(0, 0.46 * (1 - progress * 0.74));
    const ringRadius = this.reducedMotion ? 16 : 8 + Math.sin(progress * Math.PI) * 18;
    graphics.lineStyle(2.1, 0xc3efff, haloAlpha * pulse).strokeCircle(target.x, target.y, ringRadius);
    graphics.lineStyle(1.1, 0xffd58a, haloAlpha * 0.72).strokeCircle(target.x, target.y, ringRadius + 5);

    for (let index = 0; index < 8; index += 1) {
      const angle = index * Math.PI / 4 + (this.reducedMotion ? 0 : time * 0.0035);
      const particleRadius = this.reducedMotion ? 11 : (1 - progress * 0.82) * 34 + 4;
      const x = target.x + Math.cos(angle) * particleRadius;
      const y = target.y + Math.sin(angle) * particleRadius;
      const size = 1.2 + ((index % 3) * 0.45);
      const color = index % 2 === 0 ? 0xd9f6ff : 0xffd48c;
      graphics.fillStyle(color, haloAlpha * pulse).fillCircle(x, y, size);
    }

    if (progress > 0.68) {
      const reveal = this.frame.revealProgress;
      const flash = Math.max(0, 1 - reveal) * 0.3;
      graphics.fillStyle(0xffe4ae, flash).fillCircle(target.x, target.y, 18 + reveal * 12);
      graphics.fillStyle(0xffffff, flash * 0.7).fillCircle(target.x, target.y, 8 + reveal * 6);
    }
  }
}
