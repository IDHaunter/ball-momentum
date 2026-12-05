import type Phaser from 'phaser';

interface RescueCageVisual {
  id: string;
  x: number;
  y: number;
  backGraphics: Phaser.GameObjects.Graphics;
  frontGraphics: Phaser.GameObjects.Graphics;
  prisonerGraphics: Phaser.GameObjects.Graphics;
  torchGraphics: Phaser.GameObjects.Graphics;
  debrisGraphics: Phaser.GameObjects.Graphics;
  elapsedMs: number;
  flightMs: number;
  broken: boolean;
  prisonerVisible: boolean;
  debrisSettled: boolean;
}

// Match the long upward travel of the level rocket: the released captive must
// leave the visible world before fading, rather than disappearing near the cage.
const FLIGHT_DURATION_MS = 2750;
const FLIGHT_DISTANCE_PX = 1320;
const FLIGHT_FADE_START = 0.82;
const DEBRIS_DURATION_MS = 760;
const OUTLINE = 0x4a3023;
const WOOD_DARK = 0x75462c;
const WOOD = 0xa86d3e;
const WOOD_LIGHT = 0xd49a5d;
const WOOD_GRAIN = 0x67402b;
const GOLD = 0xd7a64d;
const TORCH_DARK = 0x674a36;
const SMOKE = 0xaebbb9;
const YELLOW = 0xffc72f;
const YELLOW_DARK = 0xb86e24;
const GLASSES = 0x493d3a;
const FLAME_ORANGE = 0xff922f;
const FLAME_GOLD = 0xffd95e;
const FLAME_HOT = 0xfff8bd;

function drawBeam(
  graphics: Phaser.GameObjects.Graphics,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  width: number,
  color = WOOD,
): void {
  graphics.lineStyle(width + 2.4, OUTLINE, 0.96).lineBetween(x1, y1, x2, y2);
  graphics.lineStyle(width, color, 1).lineBetween(x1, y1, x2, y2);
  const dx = x2 - x1;
  const dy = y2 - y1;
  const length = Math.hypot(dx, dy) || 1;
  const nx = -dy / length;
  const ny = dx / length;
  graphics.lineStyle(Math.max(1, width * 0.16), WOOD_LIGHT, 0.66)
    .lineBetween(x1 + nx * width * 0.22, y1 + ny * width * 0.22, x2 + nx * width * 0.22, y2 + ny * width * 0.22);
}

/** A breakable wooden cage with a sad bespectacled prisoner and its own dormant torch. */
export class RescueCageRenderer {
  private readonly cages = new Map<string, RescueCageVisual>();
  private reducedMotion = false;

  constructor(private readonly scene: Phaser.Scene) {}

  create(id: string, x: number, baseY: number): void {
    this.remove(id);
    const visual: RescueCageVisual = {
      id,
      x,
      y: baseY,
      backGraphics: this.scene.add.graphics().setDepth(6.11),
      frontGraphics: this.scene.add.graphics().setDepth(6.13),
      prisonerGraphics: this.scene.add.graphics().setDepth(6.12),
      torchGraphics: this.scene.add.graphics().setDepth(6.15),
      debrisGraphics: this.scene.add.graphics().setDepth(6.14),
      elapsedMs: 0,
      flightMs: 0,
      broken: false,
      prisonerVisible: true,
      debrisSettled: false,
    };
    this.cages.set(id, visual);
    this.drawCage(visual);
    this.drawPrisoner(visual);
    this.drawTorch(visual);
  }

  /** Starts the one-shot cage collapse, lights its torch and releases the nerd ball. */
  activate(id: string): boolean {
    const cage = this.cages.get(id);
    if (!cage || cage.broken) return false;
    cage.broken = true;
    cage.flightMs = 0;
    cage.backGraphics.clear();
    cage.frontGraphics.clear();
    if (this.reducedMotion) {
      cage.prisonerVisible = false;
      cage.prisonerGraphics.clear();
      cage.debrisSettled = true;
      this.drawDebris(cage);
    }
    this.drawTorch(cage);
    return true;
  }

  setReducedMotion(enabled: boolean): void {
    this.reducedMotion = enabled;
    if (!enabled) return;
    for (const cage of this.cages.values()) {
      if (!cage.broken) continue;
      cage.prisonerVisible = false;
      cage.prisonerGraphics.clear();
      cage.flightMs = FLIGHT_DURATION_MS;
      cage.debrisSettled = true;
      this.drawDebris(cage);
      this.drawTorch(cage);
    }
  }

  update(deltaMs: number): void {
    const safeDelta = Math.max(0, Math.min(100, Number.isFinite(deltaMs) ? deltaMs : 0));
    for (const cage of this.cages.values()) {
      cage.elapsedMs += safeDelta;
      if (cage.broken && !this.reducedMotion) {
        cage.flightMs = Math.min(FLIGHT_DURATION_MS, cage.flightMs + safeDelta);
        if (cage.flightMs >= FLIGHT_DURATION_MS) {
          cage.prisonerVisible = false;
          cage.prisonerGraphics.clear();
        }
        if (!cage.debrisSettled) {
          if (cage.flightMs >= DEBRIS_DURATION_MS) cage.debrisSettled = true;
          this.drawDebris(cage);
        }
      }
      if (cage.prisonerVisible) this.drawPrisoner(cage);
      this.drawTorch(cage);
    }
  }

  remove(id: string): void {
    const cage = this.cages.get(id);
    if (!cage) return;
    cage.backGraphics.destroy();
    cage.frontGraphics.destroy();
    cage.prisonerGraphics.destroy();
    cage.torchGraphics.destroy();
    cage.debrisGraphics.destroy();
    this.cages.delete(id);
  }

  clear(): void {
    for (const id of [...this.cages.keys()]) this.remove(id);
  }

  destroy(): void { this.clear(); }

  private drawCage(cage: RescueCageVisual): void {
    const g = cage.backGraphics;
    const { x, y } = cage;
    g.clear();

    // Rear frame and side posts. The warm grain highlights keep it readable as wood.
    drawBeam(g, x - 48, y - 99, x + 48, y - 99, 10, WOOD_DARK);
    drawBeam(g, x - 48, y - 4, x + 48, y - 4, 10, WOOD_DARK);
    drawBeam(g, x - 48, y - 99, x - 48, y - 4, 10, WOOD);
    drawBeam(g, x + 48, y - 99, x + 48, y - 4, 10, WOOD);

    // Simple nailed joints and knots make the frame feel hand-built.
    for (const point of [
      { x: x - 48, y: y - 99 }, { x: x + 48, y: y - 99 },
      { x: x - 48, y: y - 4 }, { x: x + 48, y: y - 4 },
    ]) {
      g.fillStyle(GOLD, 0.9).fillCircle(point.x, point.y, 2.1);
      g.lineStyle(0.8, OUTLINE, 0.8).strokeCircle(point.x, point.y, 2.1);
    }
    g.lineStyle(1.2, WOOD_GRAIN, 0.72)
      .lineBetween(x - 43, y - 76, x - 43, y - 50)
      .lineBetween(x + 43, y - 73, x + 43, y - 52);

    // The front bars sit over the captive, leaving its glasses and expression
    // visible through the narrow centre gap.
    const front = cage.frontGraphics;
    front.clear();
    drawBeam(front, x - 17, y - 91, x - 17, y - 12, 6, WOOD);
    drawBeam(front, x + 17, y - 91, x + 17, y - 12, 6, WOOD);
    // Keep the crossbar near the top rail: a bar through the captive's face
    // visually reads as a cut across the glasses and yellow ball.
    drawBeam(front, x - 47, y - 80, x + 47, y - 80, 5, WOOD_DARK);
  }

  private drawPrisoner(cage: RescueCageVisual): void {
    const g = cage.prisonerGraphics;
    g.clear();
    if (!cage.prisonerVisible) return;

    const idleMotion = this.reducedMotion ? 0 : 1;
    let ballX = cage.x + Math.sin(cage.elapsedMs * 0.0015) * 1.4 * idleMotion;
    // Keep the captive seated on the cage floor instead of hovering mid-frame.
    let ballY = cage.y - 28;
    let alpha = 1;
    if (cage.broken) {
      const progress = Math.min(1, cage.flightMs / FLIGHT_DURATION_MS);
      // First pop clear of the cage, then climb continuously with a broad, gentle
      // zigzag. The travel distance is deliberately comparable to the level rocket.
      const riseProgress = progress ** 1.22;
      ballX = cage.x + 18
        + Math.sin(progress * Math.PI * 5.2) * (24 * (1 - progress * 0.22))
        + progress * 16;
      ballY = cage.y - 28 - riseProgress * FLIGHT_DISTANCE_PX;

      // Keep the passenger fully visible through the world exit; only fade during
      // the final part of the high-altitude climb.
      alpha = progress < FLIGHT_FADE_START
        ? 1
        : Math.max(0, 1 - (progress - FLIGHT_FADE_START) / (1 - FLIGHT_FADE_START));
      g.setAlpha(alpha);
    }

    // A round yellow passenger matching the player ball's simple, warm silhouette.
    g.fillStyle(YELLOW, 1).fillCircle(ballX, ballY, 18);
    g.lineStyle(1.8, YELLOW_DARK, 0.9).strokeCircle(ballX, ballY, 18);
    g.fillStyle(0xfff2bd, 0.52).fillEllipse(ballX - 6, ballY - 9, 9.5, 4.5);

    // Worried eyes behind oversized round glasses.
    const eyeY = ballY - 3.2;
    for (const eyeX of [ballX - 6.3, ballX + 6.3]) {
      g.fillStyle(0xfffdf7, 1).fillCircle(eyeX, eyeY, 4.5);
      const pupilDrift = this.reducedMotion ? 0 : Math.sin(cage.elapsedMs * 0.0018) * 0.8;
      g.fillStyle(0x27232a, 1).fillCircle(eyeX + pupilDrift, eyeY + 0.6, 1.8);
      g.lineStyle(2.1, GLASSES, 1).strokeCircle(eyeX, eyeY, 6.2);
    }
    g.lineStyle(2, GLASSES, 1).lineBetween(ballX - 0.4, eyeY, ballX + 0.4, eyeY);
    g.lineStyle(1.2, GLASSES, 0.9)
      .lineBetween(ballX - 12.5, eyeY - 0.8, ballX - 16.5, eyeY - 2.2)
      .lineBetween(ballX + 12.5, eyeY - 0.8, ballX + 16.5, eyeY - 2.2);

    // The captive is sad in the cage and visibly smiles once it is free.
    g.lineStyle(1.8, 0x533527, 1).beginPath();
    if (cage.broken) {
      g.moveTo(ballX - 4.5, ballY + 7.5);
      g.lineTo(ballX - 2.2, ballY + 10.1);
      g.lineTo(ballX + 2.2, ballY + 10.1);
      g.lineTo(ballX + 4.5, ballY + 7.5);
    } else {
      g.moveTo(ballX - 4.2, ballY + 10.2);
      g.lineTo(ballX, ballY + 7.8);
      g.lineTo(ballX + 4.2, ballY + 10.2);
    }
    g.strokePath();

    if (cage.broken) this.drawPropeller(g, ballX, ballY, cage.flightMs);
    g.setAlpha(1);
  }

  private drawPropeller(g: Phaser.GameObjects.Graphics, x: number, y: number, elapsedMs: number): void {
    const motorY = y - 24;
    g.fillStyle(0x737b80, 1).fillRect(x - 4.5, motorY + 4, 9, 8);
    g.lineStyle(1.1, 0x313d44, 1).strokeRect(x - 4.5, motorY + 4, 9, 8);
    g.lineStyle(2, 0x626b72, 1).lineBetween(x, motorY + 4, x, motorY - 2);
    const angle = elapsedMs * 0.055;
    const dx = Math.cos(angle) * 17;
    const dy = Math.sin(angle) * 3.5;
    g.lineStyle(3.2, 0x3f515d, 1).lineBetween(x - dx, motorY - 3 - dy, x + dx, motorY - 3 + dy);
    g.lineStyle(1.1, 0xe6edf0, 0.85).lineBetween(x - dx * 0.72, motorY - 4 - dy * 0.72, x + dx * 0.72, motorY - 4 + dy * 0.72);
    g.fillStyle(0xdce3e5, 1).fillCircle(x, motorY - 3, 3.1);
  }

  private drawDebris(cage: RescueCageVisual): void {
    const g = cage.debrisGraphics;
    g.clear();
    const t = cage.debrisSettled ? 1 : Math.min(1, cage.flightMs / DEBRIS_DURATION_MS);
    const eased = 1 - (1 - t) ** 3;
    const { x, y } = cage;
    const pieces = [
      // The broken rails tumble into a compact pile immediately beside the torch.
      { x1: -48, y1: -98, x2: -45, y2: -4, tx1: 20, ty1: -15, tx2: 61, ty2: -10 },
      { x1: 48, y1: -98, x2: 45, y2: -4, tx1: 28, ty1: -9, tx2: 68, ty2: -4 },
      { x1: -49, y1: -99, x2: 49, y2: -95, tx1: 25, ty1: -24, tx2: 65, ty2: -16 },
      { x1: -48, y1: -5, x2: 48, y2: -8, tx1: 19, ty1: -4, tx2: 59, ty2: -3 },
      { x1: -17, y1: -88, x2: -16, y2: -14, tx1: 34, ty1: -14, tx2: 62, ty2: -25 },
      { x1: 17, y1: -88, x2: 16, y2: -14, tx1: 39, ty1: -8, tx2: 66, ty2: -18 },
    ];
    for (const piece of pieces) {
      const arc = cage.debrisSettled ? 0 : Math.sin(t * Math.PI) * 17;
      drawBeam(
        g,
        x + piece.x1 + (piece.tx1 - piece.x1) * eased,
        y + piece.y1 + (piece.ty1 - piece.y1) * eased - arc,
        x + piece.x2 + (piece.tx2 - piece.x2) * eased,
        y + piece.y2 + (piece.ty2 - piece.y2) * eased - arc * 0.55,
        6,
        WOOD,
      );
    }
    if (cage.debrisSettled) {
      // A couple of nail heads and splinters make the remains read as broken wood.
      g.fillStyle(GOLD, 0.92).fillCircle(x + 29, y - 10, 1.7);
      g.fillStyle(GOLD, 0.92).fillCircle(x + 58, y - 5, 1.7);
      g.lineStyle(2.2, WOOD_GRAIN, 0.92)
        .lineBetween(x + 23, y - 20, x + 31, y - 24)
        .lineBetween(x + 58, y - 18, x + 66, y - 21);
    }
  }

  private drawTorch(cage: RescueCageVisual): void {
    const g = cage.torchGraphics;
    g.clear();
    const x = cage.x + 73;
    const y = cage.y;
    drawBeam(g, x, y - 3, x + 2, y - 41, 5, TORCH_DARK);
    // Wide mouth at the top, narrow point below: the torch cup tapers downwards.
    g.fillStyle(0x776044, 1).beginPath().moveTo(x - 9, y - 51).lineTo(x + 10, y - 51).lineTo(x + 2, y - 41).closePath().fillPath();
    g.lineStyle(1.2, GOLD, 0.9).lineBetween(x - 9, y - 51, x + 10, y - 51);

    if (!cage.broken) {
      const drift = this.reducedMotion ? 0 : Math.sin(cage.elapsedMs * 0.0034) * 2.2;
      g.lineStyle(2.1, SMOKE, 0.55)
        .beginPath().moveTo(x + 1, y - 51)
        .lineTo(x - 2 + drift * 0.3, y - 57)
        .lineTo(x + 4 + drift, y - 63)
        .lineTo(x + 1 + drift, y - 70)
        .strokePath();
      g.lineStyle(1.5, 0xd1d7d2, 0.5)
        .beginPath().moveTo(x - 4, y - 51)
        .lineTo(x - 7 + drift * 0.5, y - 57)
        .lineTo(x - 4 + drift, y - 63)
        .strokePath();
      return;
    }

    const pulse = this.reducedMotion ? 1 : 0.96 + Math.sin(cage.elapsedMs * 0.015) * 0.05;
    g.fillStyle(FLAME_ORANGE, 0.15).fillEllipse(x + 1, y - 59, 23 * pulse, 29 * pulse);
    g.fillStyle(FLAME_ORANGE, 0.96).fillEllipse(x + 1, y - 59, 12 * pulse, 21 * pulse);
    g.fillStyle(FLAME_GOLD, 0.98).fillEllipse(x + 1, y - 57, 7.4 * pulse, 14 * pulse);
    g.fillStyle(FLAME_HOT, 1).fillEllipse(x, y - 54, 3.4 * pulse, 8.5 * pulse);
  }
}
