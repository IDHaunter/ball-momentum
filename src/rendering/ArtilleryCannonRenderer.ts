import type { Vector2 } from '../physics/PhysicsTypes';

export interface CannonGraphicsLike {
  clear(): this;
  setScale(scaleX: number, scaleY?: number): this;
  setDepth(depth: number): this;
  fillStyle(color: number, alpha?: number): this;
  lineStyle(width: number, color: number, alpha?: number): this;
  fillCircle(x: number, y: number, radius: number): this;
  strokeCircle(x: number, y: number, radius: number): this;
  fillRoundedRect(x: number, y: number, width: number, height: number, radius: number): this;
  strokeRoundedRect(x: number, y: number, width: number, height: number, radius: number): this;
  lineBetween(x1: number, y1: number, x2: number, y2: number): this;
  beginPath(): this;
  moveTo(x: number, y: number): this;
  lineTo(x: number, y: number): this;
  closePath(): this;
  fillPath(): this;
  strokePath(): this;
  destroy(): void;
}

export interface CannonContainerLike {
  add(child: object | object[]): this;
  setDepth(depth: number): this;
  setPosition(x: number, y: number): this;
  setRotation(value: number): this;
  setScale(scaleX: number, scaleY?: number): this;
  destroy(): void;
}

export interface ArtilleryCannonSceneLike {
  add: {
    container(x: number, y: number): CannonContainerLike;
    graphics(): CannonGraphicsLike;
  };
}

export const ARTILLERY_CANNON_RENDER_SCALE = 24 / 42;
export const ARTILLERY_CANNON_MUZZLE_OFFSET = 72;

interface SmokeParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ageMs: number;
  lifeMs: number;
  radius: number;
}

interface DebrisParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation: number;
  spin: number;
  ageMs: number;
  lifeMs: number;
  type: 'wheel' | 'beam' | 'splinter' | 'hub';
}

/** A comic one-wheel artillery ball with a short barrel and a single periscope eye. */
export class ArtilleryCannonRenderer {
  private readonly root: CannonContainerLike;
  private readonly barrelPivot: CannonContainerLike;
  private readonly wheelContainer: CannonContainerLike;
  private readonly eyeRoot: CannonContainerLike;
  private readonly wheelGraphics: CannonGraphicsLike;
  private readonly mountGraphics: CannonGraphicsLike;
  private readonly barrelGraphics: CannonGraphicsLike;
  private readonly eyeGraphics: CannonGraphicsLike;
  private readonly effectGraphics: CannonGraphicsLike;
  private readonly smoke: SmokeParticle[] = [];
  private readonly debris: DebrisParticle[] = [];
  private elapsedMs = 0;
  private recoilMs = 0;
  private flashMs = 0;
  private lastAimAngle = 0;
  private lastBodyAngle = 0;
  private broken = false;
  private disposed = false;

  constructor(scene: ArtilleryCannonSceneLike, x: number, y: number) {
    this.root = scene.add.container(x, y).setDepth(9).setScale(ARTILLERY_CANNON_RENDER_SCALE);
    this.barrelPivot = scene.add.container(5, -17);
    this.barrelGraphics = scene.add.graphics();
    this.barrelPivot.add(this.barrelGraphics);
    this.root.add(this.barrelPivot);

    this.wheelContainer = scene.add.container(0, 0);
    this.wheelGraphics = scene.add.graphics();
    this.wheelContainer.add(this.wheelGraphics);
    this.root.add(this.wheelContainer);
    this.drawWheel();

    this.mountGraphics = scene.add.graphics();
    this.root.add(this.mountGraphics);
    this.drawMount();

    // The periscope has its own upright transform. The wheel may roll freely,
    // while the eye behaves like a weighted matryoshka and stays above it.
    this.eyeRoot = scene.add.container(x, y).setDepth(10).setScale(ARTILLERY_CANNON_RENDER_SCALE);
    this.eyeGraphics = scene.add.graphics().setScale(1.45);
    this.eyeRoot.add(this.eyeGraphics);
    this.effectGraphics = scene.add.graphics().setDepth(14);
    this.drawEyes();
  }

  update(deltaMs: number, position: Vector2, bodyAngle: number, aimAngle: number): void {
    if (this.disposed || this.broken) return;
    const delta = Math.max(0, Math.min(80, deltaMs));
    this.elapsedMs += delta;
    this.recoilMs = Math.max(0, this.recoilMs - delta);
    this.flashMs = Math.max(0, this.flashMs - delta);
    this.lastAimAngle = aimAngle;
    this.lastBodyAngle = bodyAngle;

    this.root.setPosition(position.x, position.y).setRotation(bodyAngle);
    this.eyeRoot.setPosition(position.x, position.y).setRotation(0);
    this.barrelPivot.setPosition(5 - this.getRecoilOffset(), -17).setRotation(aimAngle - bodyAngle);
    // The single wheel follows the dynamic Matter body rotation.
    this.drawEyes();
    this.drawBarrel();
    this.updateSmoke(delta);
  }

  /** Starts the recoil, flash and drifting smoke for one locked ballistic shot. */
  fire(muzzle: Vector2, aimAngle: number): void {
    if (this.disposed || this.broken) return;
    this.recoilMs = 185;
    this.flashMs = 105;
    for (let index = 0; index < 8; index += 1) {
      const spread = (index - 3.5) * 0.17;
      const speed = 28 + (index % 3) * 13;
      this.smoke.push({
        x: muzzle.x,
        y: muzzle.y,
        vx: Math.cos(aimAngle) * speed * 0.36 + Math.cos(aimAngle + Math.PI / 2) * spread * 32,
        vy: Math.sin(aimAngle) * speed * 0.36 - 19 - (index % 3) * 8,
        ageMs: 0,
        lifeMs: 350 + (index % 3) * 85,
        radius: 3.3 + (index % 4) * 1.7,
      });
    }
    this.drawBarrel();
  }

  /** Replaces the cannon with one large wheel and flying barrel/wood fragments. */
  breakApart(position: Vector2, bodyAngle: number): void {
    if (this.disposed || this.broken) return;
    this.broken = true;
    this.root.destroy();
    this.eyeRoot.destroy();
    this.smoke.length = 0;
    const pieces: Array<Pick<DebrisParticle, 'type' | 'vx' | 'vy' | 'spin' | 'lifeMs'>> = [
      { type: 'wheel', vx: 195, vy: -255, spin: 7.8, lifeMs: 1050 },
      { type: 'beam', vx: -110, vy: -345, spin: -5.2, lifeMs: 850 },
      { type: 'splinter', vx: -265, vy: -185, spin: -10, lifeMs: 620 },
      { type: 'splinter', vx: 265, vy: -210, spin: 9, lifeMs: 620 },
      { type: 'splinter', vx: -45, vy: -410, spin: 12, lifeMs: 700 },
      { type: 'hub', vx: 60, vy: -470, spin: 3, lifeMs: 740 },
    ];
    pieces.forEach((piece, index) => {
      const localX = (index % 2 === 0 ? -1 : 1) * (8 + (index % 3) * 9) * ARTILLERY_CANNON_RENDER_SCALE;
      const localY = (-8 + (index % 4) * 8) * ARTILLERY_CANNON_RENDER_SCALE;
      const cos = Math.cos(bodyAngle);
      const sin = Math.sin(bodyAngle);
      this.debris.push({
        x: position.x + localX * cos - localY * sin,
        y: position.y + localX * sin + localY * cos,
        vx: piece.vx,
        vy: piece.vy,
        rotation: bodyAngle + index * 0.4,
        spin: piece.spin,
        ageMs: 0,
        lifeMs: piece.lifeMs,
        type: piece.type,
      });
    });
  }

  /** Returns true when every destruction fragment has faded out. */
  updateDebris(deltaMs: number): boolean {
    if (!this.broken || this.disposed) return true;
    const delta = Math.max(0, Math.min(80, deltaMs));
    const seconds = delta / 1000;
    this.effectGraphics.clear();
    for (const fragment of this.debris) {
      fragment.ageMs += delta;
      fragment.vy += 940 * seconds;
      fragment.x += fragment.vx * seconds;
      fragment.y += fragment.vy * seconds;
      fragment.rotation += fragment.spin * seconds;
      const alpha = Math.max(0, 1 - fragment.ageMs / fragment.lifeMs);
      this.drawDebrisPiece(fragment, alpha);
    }
    for (let index = this.debris.length - 1; index >= 0; index -= 1) {
      if (this.debris[index]!.ageMs >= this.debris[index]!.lifeMs) this.debris.splice(index, 1);
    }
    return this.debris.length === 0;
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (!this.broken) {
      this.root.destroy();
      this.eyeRoot.destroy();
    }
    this.effectGraphics.destroy();
    this.smoke.length = 0;
    this.debris.length = 0;
  }

  /** One compact spoked wheel forms the cannon's round character-like body. */
  private drawWheel(): void {
    const g = this.wheelGraphics;
    g.fillStyle(0x252b30, 1).fillCircle(0, 0, 42);
    g.lineStyle(3.2, 0x11171b, 1).strokeCircle(0, 0, 40.7);
    g.fillStyle(0x8c542f, 1).fillCircle(0, 0, 36.5);
    g.lineStyle(2.2, 0xd1a05a, 1).strokeCircle(0, 0, 36.2);
    g.fillStyle(0xb77843, 1).fillCircle(-1, -1.5, 31.7);
    g.fillStyle(0xd19a58, 0.42).fillCircle(-7, -10, 21);
    g.lineStyle(4.2, 0x653a25, 1);
    for (let spoke = 0; spoke < 10; spoke += 1) {
      const angle = spoke * Math.PI / 5 + Math.PI / 10;
      g.lineBetween(Math.cos(angle) * 9, Math.sin(angle) * 9, Math.cos(angle) * 29, Math.sin(angle) * 29);
    }
    g.lineStyle(1.2, 0xe0b476, 0.78).strokeCircle(0, 0, 29.8);
    g.fillStyle(0x543322, 1).fillCircle(0, 0, 12.5);
    g.fillStyle(0xd7ad69, 1).fillCircle(0, 0, 9.5);
    g.lineStyle(1.8, 0x684326, 1).strokeCircle(0, 0, 9.5);
    g.fillStyle(0xf0cd88, 0.85).fillCircle(-2.4, -3, 2.4);
    for (let bolt = 0; bolt < 8; bolt += 1) {
      const angle = bolt * Math.PI / 4;
      g.fillStyle(0xe3bd79, 1).fillCircle(Math.cos(angle) * 34, Math.sin(angle) * 34, 1.45);
    }
  }

  /** A rounded trunnion and rivets join the barrel to the wheel without a rectangular plate. */
  private drawMount(): void {
    const g = this.mountGraphics;
    // A compact round trunnion replaces the old rectangular block on the wheel.
    // It visually joins the barrel to the wheel without introducing a boxy artifact.
    g.fillStyle(0x3c2a20, 1).fillCircle(10, -18, 10.2);
    g.lineStyle(1.8, 0x211c19, 1).strokeCircle(10, -18, 9.4);
    g.fillStyle(0xb98549, 1).fillCircle(10, -18, 7.1);
    g.lineStyle(1.2, 0xf0c77d, 0.9).strokeCircle(10, -18, 6.1);
    g.fillStyle(0x503425, 1).fillCircle(10, -18, 3.2);
    g.fillStyle(0xf0cd88, 0.92).fillCircle(8.2, -20, 1.35);
    // Two small round lugs sit either side of the trunnion instead of a plate.
    g.fillStyle(0x68472c, 1).fillCircle(1.2, -18, 3.1);
    g.fillStyle(0x68472c, 1).fillCircle(18.8, -18, 3.1);
    g.fillStyle(0xd0a361, 1).fillCircle(1.2, -18, 1.35);
    g.fillStyle(0xd0a361, 1).fillCircle(18.8, -18, 1.35);
  }

  private drawBarrel(): void {
    const g = this.barrelGraphics;
    g.clear();

    // A longer, slightly tapered bronze-and-iron tube, based on a period field
    // cannon. The muzzle is an open, narrow end rather than a round cap/ball.
    g.fillStyle(0x151c1e, 1).beginPath()
      .moveTo(-8, -10.8).lineTo(51, -8.2).lineTo(69, -9.5).lineTo(73, -7.5)
      .lineTo(73, 7.5).lineTo(69, 9.5).lineTo(51, 8.2).lineTo(-8, 10.8)
      .closePath().fillPath();
    g.fillStyle(0x40584d, 1).beginPath()
      .moveTo(-5, -8.1).lineTo(50, -6.4).lineTo(68, -7.3).lineTo(70, -5.8)
      .lineTo(70, 5.8).lineTo(68, 7.3).lineTo(50, 6.4).lineTo(-5, 8.1)
      .closePath().fillPath();
    g.lineStyle(1.6, 0x17221e, 1).beginPath()
      .moveTo(-5, -8.1).lineTo(50, -6.4).lineTo(68, -7.3).lineTo(70, -5.8)
      .lineTo(70, 5.8).lineTo(68, 7.3).lineTo(50, 6.4).lineTo(-5, 8.1)
      .closePath().strokePath();
    g.fillStyle(0x82968a, 0.88).beginPath()
      .moveTo(3, -6.4).lineTo(39, -5.2).lineTo(45, -5.1).lineTo(11, -4.1)
      .closePath().fillPath();

    // Reinforcing bronze rings around the breech and the muzzle are structural
    // bands, not decorative spherical fittings.
    g.fillStyle(0xb88e50, 1).fillRoundedRect(6, -10.4, 5, 20.8, 1.6);
    g.fillStyle(0xd0a361, 1).fillRoundedRect(58, -9.9, 7, 19.8, 1.8);
    g.lineStyle(1, 0x553b27, 0.9).lineBetween(60, -8.8, 60, 8.8);
    g.lineStyle(1.6, 0xe2bc76, 0.95).lineBetween(67.5, -7.8, 67.5, 7.8);
    // The bore is a slim dark opening at the very end of the tube. No ball-like
    // muzzle ornament is drawn, so the barrel reads as an actual cannon barrel.
    g.fillStyle(0x080d0f, 1).fillRoundedRect(70.2, -4.4, 2.4, 8.8, 1);
    g.lineStyle(0.9, 0x26302d, 1).lineBetween(72.5, -5.4, 72.5, 5.4);

    if (this.flashMs > 0) {
      const pulse = 0.65 + 0.35 * Math.sin(this.elapsedMs * 0.08);
      g.fillStyle(0xff9d36, 0.34 + pulse * 0.18).fillCircle(82, 0, 14 * pulse);
      g.fillStyle(0xffe6a1, 0.92).fillCircle(79, 0, 7.5 * pulse);
      g.fillStyle(0xffffff, 0.88).fillCircle(77, 0, 3.2);
    }
  }

  /** A single raised periscope eye follows the target and keeps its blink animation. */
  private drawEyes(): void {
    const g = this.eyeGraphics;
    g.clear();
    // The eye remains world-upright, so its gaze follows the world-space aim angle.
    const facing = Math.cos(this.lastAimAngle) >= 0 ? 1 : -1;
    const wave = Math.sin(this.elapsedMs * 0.0032);
    const bob = wave * 2.2;
    const eyeX = -13 + facing * (1.4 + Math.sin(this.elapsedMs * 0.002) * 1.7);
    // Raised higher than before so the periscope is clearly visible above the wheel.
    const eyeY = -69 + bob;
    const blinkPhase = (this.elapsedMs + 1100) % 3900;
    const blink = blinkPhase > 3440 && blinkPhase < 3560
      ? Math.sin(((blinkPhase - 3440) / 120) * Math.PI)
      : 0;
    const pupilX = eyeX + Math.max(-4.2, Math.min(4.2, Math.cos(this.lastAimAngle) * 4.2));
    const pupilY = eyeY + Math.max(-2.8, Math.min(2.8, Math.sin(this.lastAimAngle) * 2.8));

    // Two overlapping, thick tube sections make this read as a telescoping periscope,
    // rather than a thin stalk. The collars subtly suggest that it can extend/retract.
    g.lineStyle(10.5, 0x302a25, 1).lineBetween(-12, -24, -12.5, -47);
    g.lineStyle(7.5, 0x6b5942, 1).lineBetween(-12, -24, -12.5, -47);
    g.lineStyle(2, 0xd7b67b, 0.82).lineBetween(-13.1, -27, -13.1, -43);
    g.lineStyle(9.2, 0x302a25, 1).lineBetween(-12.5, -46, eyeX, eyeY + 7.5);
    g.lineStyle(6.6, 0x92754c, 1).lineBetween(-12.5, -46, eyeX, eyeY + 7.5);
    g.lineStyle(1.8, 0xe1c48b, 0.86).lineBetween(-11.5, -48, eyeX - 1.8, eyeY + 8.5);
    // Sliding collars and a small lower socket articulate the telescopic tube.
    g.fillStyle(0x332820, 1).fillCircle(-12.2, -45.8, 6.1);
    g.fillStyle(0xc49b5c, 1).fillCircle(-12.2, -45.8, 4.4);
    g.fillStyle(0x5e4932, 1).fillCircle(-12.2, -45.8, 2.4);
    g.fillStyle(0x332820, 1).fillCircle(-12.1, -27.8, 5.6);
    g.fillStyle(0xd2ab6e, 1).fillCircle(-12.1, -27.8, 3.9);
    g.fillStyle(0x4c3828, 1).fillCircle(-12.1, -27.8, 2.1);

    // A large single eye sits on the raised tube and keeps the existing blink/pupil animation.
    g.fillStyle(0x3d2c22, 1).fillCircle(eyeX, eyeY, 12.6);
    g.fillStyle(0xd6ad6b, 1).fillCircle(eyeX, eyeY, 11.5);
    g.fillStyle(0xfdf8e8, 1).fillCircle(eyeX, eyeY - 0.3, 9.5);
    g.lineStyle(1.2, 0x6a4b35, 1).strokeCircle(eyeX, eyeY - 0.3, 9.5);
    if (blink > 0.78) {
      g.lineStyle(3, 0x533b2a, 1).lineBetween(eyeX - 7, eyeY, eyeX + 7, eyeY);
      g.lineStyle(1.4, 0xd6ad6b, 1).lineBetween(eyeX - 6, eyeY - 1.5, eyeX + 6, eyeY - 1.5);
    } else {
      g.fillStyle(0x23526a, 1).fillCircle(pupilX, pupilY, 5.1);
      g.fillStyle(0x101b23, 1).fillCircle(pupilX + facing * 0.7, pupilY + 0.3, 3.3);
      g.fillStyle(0xffffff, 0.98).fillCircle(pupilX - 1.8, pupilY - 2, 1.8);
      g.fillStyle(0xffffff, 0.65).fillCircle(pupilX + 2.1, pupilY + 1.8, 0.8);
    }
    g.lineStyle(2.2, 0x533b2a, 0.95).lineBetween(eyeX - 7.5, eyeY - 10.5, eyeX + 5.5, eyeY - 11.7 + wave * 0.6);
  }

  private updateSmoke(deltaMs: number): void {
    const seconds = deltaMs / 1000;
    this.effectGraphics.clear();
    for (const particle of this.smoke) {
      particle.ageMs += deltaMs;
      particle.x += particle.vx * seconds;
      particle.y += particle.vy * seconds;
      particle.vy -= 14 * seconds;
      const progress = particle.ageMs / particle.lifeMs;
      const alpha = Math.max(0, (1 - progress) * 0.34);
      const radius = particle.radius * (1 + progress * 1.6);
      this.effectGraphics.fillStyle(0x9ba5a1, alpha).fillCircle(particle.x, particle.y, radius);
      this.effectGraphics.lineStyle(0.7, 0x5c6865, alpha * 0.38).strokeCircle(particle.x, particle.y, radius);
    }
    for (let index = this.smoke.length - 1; index >= 0; index -= 1) {
      if (this.smoke[index]!.ageMs >= this.smoke[index]!.lifeMs) this.smoke.splice(index, 1);
    }
  }

  private getRecoilOffset(): number {
    if (this.recoilMs <= 0) return 0;
    const progress = this.recoilMs / 185;
    return Math.sin((1 - progress) * Math.PI) * 7.5;
  }

  private drawDebrisPiece(fragment: DebrisParticle, alpha: number): void {
    const g = this.effectGraphics;
    if (fragment.type === 'wheel') {
      g.fillStyle(0x252b30, alpha).fillCircle(fragment.x, fragment.y, 21);
      g.lineStyle(3, 0x9a6034, alpha).strokeCircle(fragment.x, fragment.y, 18);
      for (let index = 0; index < 8; index += 1) {
        const angle = fragment.rotation + index * Math.PI / 4;
        g.lineStyle(3, 0xd0a75c, alpha).lineBetween(
          fragment.x + Math.cos(angle) * 3.5, fragment.y + Math.sin(angle) * 3.5,
          fragment.x + Math.cos(angle) * 17, fragment.y + Math.sin(angle) * 17,
        );
      }
      g.fillStyle(0xd0a75c, alpha).fillCircle(fragment.x, fragment.y, 4.8);
    } else if (fragment.type === 'beam') {
      g.fillStyle(0x455b52, alpha).fillRoundedRect(fragment.x - 25, fragment.y - 7, 50, 14, 4);
      g.lineStyle(1.5, 0xc49b5b, alpha).strokeRoundedRect(fragment.x - 25, fragment.y - 7, 50, 14, 4);
    } else if (fragment.type === 'hub') {
      g.fillStyle(0xd0a75c, alpha).fillCircle(fragment.x, fragment.y, 7);
      g.fillStyle(0x453126, alpha).fillCircle(fragment.x, fragment.y, 3);
    } else {
      g.lineStyle(3.2, 0x9a6034, alpha).lineBetween(
        fragment.x - Math.cos(fragment.rotation) * 9, fragment.y - Math.sin(fragment.rotation) * 9,
        fragment.x + Math.cos(fragment.rotation) * 9, fragment.y + Math.sin(fragment.rotation) * 9,
      );
    }
  }
}
