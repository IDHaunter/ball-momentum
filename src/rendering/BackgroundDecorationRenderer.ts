import type Phaser from 'phaser';
import type { BackgroundDecorationDefinition } from '../level/LevelTypes';

const BACKGROUND_DECORATION_DEPTH = -50;

type PaletteName = NonNullable<BackgroundDecorationDefinition['palette']>;

interface DecorationPalette {
  foliageDark: number;
  foliage: number;
  foliageLight: number;
  trunk: number;
  houseWall: number;
  houseRoof: number;
  planet: number;
  planetHighlight: number;
  ring: number;
}

interface AnimationSpec {
  target: Phaser.GameObjects.Container;
  duration: number;
  delay: number;
  repeat?: number;
  yoyo?: boolean;
  angleTo?: number;
  xTo?: number;
  yTo?: number;
  alphaTo?: number;
  baseAngle: number;
  baseX: number;
  baseY: number;
  baseAlpha: number;
  repeatDelay?: number;
  onRepeat?: () => void;
}

interface DecorationRecord {
  root: Phaser.GameObjects.Container;
  animations: AnimationSpec[];
}

const PALETTES: Record<PaletteName, DecorationPalette> = {
  forest: {
    foliageDark: 0x294b48,
    foliage: 0x3e6c5e,
    foliageLight: 0x69917a,
    trunk: 0x75604d,
    houseWall: 0x526a72,
    houseRoof: 0x8a6158,
    planet: 0x596d8e,
    planetHighlight: 0x91a9bc,
    ring: 0xd5b879,
  },
  autumn: {
    foliageDark: 0x624b49,
    foliage: 0x94644f,
    foliageLight: 0xc18a5c,
    trunk: 0x76513f,
    houseWall: 0x746052,
    houseRoof: 0xa76e4d,
    planet: 0x946c67,
    planetHighlight: 0xc69b7d,
    ring: 0xe0b978,
  },
  alien: {
    foliageDark: 0x394b72,
    foliage: 0x526a91,
    foliageLight: 0x8e9dc0,
    trunk: 0x5d5a78,
    houseWall: 0x4f5c80,
    houseRoof: 0x816e9f,
    planet: 0x655f9b,
    planetHighlight: 0xa7a0d4,
    ring: 0x9fe0dd,
  },
};

/**
 * Renders purely visual, vector-drawn scenery behind every gameplay object.
 * These objects never create physics bodies or participate in collision checks.
 */
export class BackgroundDecorationRenderer {
  private readonly records: DecorationRecord[] = [];
  private reducedMotion = false;

  constructor(private readonly scene: Phaser.Scene) {}

  render(definitions: BackgroundDecorationDefinition[]): void {
    this.clear();
    for (const definition of definitions) this.records.push(this.create(definition));
    if (this.reducedMotion) this.applyReducedMotion();
  }

  setReducedMotion(enabled: boolean): void {
    if (this.reducedMotion === enabled) return;
    this.reducedMotion = enabled;
    if (enabled) this.applyReducedMotion();
    else for (const record of this.records) this.startAnimations(record);
  }

  clear(): void {
    for (const record of this.records) {
      for (const animation of record.animations) this.scene.tweens.killTweensOf(animation.target);
      record.root.destroy(true);
    }
    this.records.length = 0;
  }

  destroy(): void {
    this.clear();
  }

  private create(definition: BackgroundDecorationDefinition): DecorationRecord {
    const palette = PALETTES[definition.palette ?? 'forest'];
    const root = this.scene.add.container(definition.x, definition.y)
      .setDepth(BACKGROUND_DECORATION_DEPTH)
      .setScale(definition.scale ?? 1)
      .setAlpha(definition.opacity ?? 0.32)
      .setAngle(definition.rotation ?? 0);
    const record: DecorationRecord = { root, animations: [] };

    switch (definition.type) {
      case 'pineTree': this.drawPineTree(root, record, palette, definition.id); break;
      case 'leafyTree': this.drawLeafyTree(root, record, palette, definition.id); break;
      case 'weirdHouse': this.drawWeirdHouse(root, record, palette, definition.id); break;
      case 'planet': this.drawPlanet(root, record, palette, definition.id); break;
      case 'starCluster': this.drawStarCluster(root, record, definition.id); break;
      case 'meteorShower': this.drawMeteorShower(root, record, definition.id); break;
    }

    if (!this.reducedMotion) this.startAnimations(record);
    return record;
  }

  private drawPineTree(
    root: Phaser.GameObjects.Container,
    record: DecorationRecord,
    palette: DecorationPalette,
    id: string,
  ): void {
    const trunk = this.scene.add.graphics();
    trunk.fillStyle(palette.trunk, 0.9);
    trunk.fillRoundedRect(-6, -45, 12, 49, 3);
    trunk.fillStyle(0x9b8060, 0.36);
    trunk.fillRect(-2, -40, 2, 34);
    root.add(trunk);

    const canopy = this.scene.add.container(0, -72);
    const foliage = this.scene.add.graphics();
    foliage.fillStyle(palette.foliageDark, 0.96);
    foliage.fillTriangle(0, -78, -47, 12, 47, 12);
    foliage.fillStyle(palette.foliage, 0.98);
    foliage.fillTriangle(0, -58, -43, 28, 43, 28);
    foliage.fillStyle(palette.foliageDark, 0.96);
    foliage.fillTriangle(0, -28, -38, 43, 38, 43);
    foliage.fillStyle(palette.foliageLight, 0.5);
    foliage.fillTriangle(-5, -63, -32, -2, -4, 1);
    foliage.fillTriangle(-3, -27, -27, 24, -2, 26);
    foliage.fillStyle(0xf0d58b, 0.45);
    foliage.fillCircle(17, -17, 3);
    foliage.fillCircle(-19, 16, 2.5);
    canopy.add(foliage);
    root.add(canopy);
    this.addAnimation(record, canopy, id, { angleTo: 1.7, duration: 2600 });
  }

  private drawLeafyTree(
    root: Phaser.GameObjects.Container,
    record: DecorationRecord,
    palette: DecorationPalette,
    id: string,
  ): void {
    const trunk = this.scene.add.graphics();
    trunk.fillStyle(palette.trunk, 0.94);
    trunk.beginPath();
    trunk.moveTo(-7, 0);
    trunk.lineTo(-4, -93);
    trunk.lineTo(3, -111);
    trunk.lineTo(8, -110);
    trunk.lineTo(4, -88);
    trunk.lineTo(8, 0);
    trunk.closePath();
    trunk.fillPath();
    trunk.lineStyle(5, palette.trunk, 0.88);
    trunk.beginPath();
    trunk.moveTo(0, -72);
    trunk.lineTo(-25, -101);
    trunk.moveTo(2, -82);
    trunk.lineTo(26, -111);
    trunk.strokePath();
    root.add(trunk);

    const canopy = this.scene.add.container(0, -105);
    const leaves = this.scene.add.graphics();
    leaves.fillStyle(palette.foliageDark, 0.96);
    leaves.fillCircle(-27, 4, 31);
    leaves.fillCircle(20, 2, 34);
    leaves.fillCircle(-3, -19, 37);
    leaves.fillCircle(43, -15, 23);
    leaves.fillCircle(-47, -18, 22);
    leaves.fillStyle(palette.foliage, 0.96);
    leaves.fillCircle(-18, 0, 24);
    leaves.fillCircle(21, -6, 27);
    leaves.fillCircle(-1, -22, 24);
    leaves.fillStyle(palette.foliageLight, 0.52);
    leaves.fillCircle(-11, -32, 10);
    leaves.fillCircle(30, -20, 8);
    leaves.fillCircle(-37, -2, 7);
    leaves.fillStyle(0xe4bd72, 0.72);
    leaves.fillCircle(15, 18, 3.5);
    leaves.fillCircle(-35, -24, 3);
    canopy.add(leaves);
    root.add(canopy);
    this.addAnimation(record, canopy, id, { angleTo: -1.6, duration: 3100 });
  }

  private drawWeirdHouse(
    root: Phaser.GameObjects.Container,
    record: DecorationRecord,
    palette: DecorationPalette,
    id: string,
  ): void {
    const shadow = this.scene.add.graphics();
    shadow.fillStyle(0x273c4d, 0.3);
    shadow.fillEllipse(0, -2, 124, 17);
    root.add(shadow);

    // The chimney stops exactly at the outer roof slope. This keeps the two
    // translucent shapes edge-to-edge instead of darkening their overlap.
    const chimney = this.scene.add.graphics();
    chimney.fillStyle(0x344452, 0.72);
    chimney.beginPath();
    chimney.moveTo(23, -129);
    chimney.lineTo(36, -129);
    chimney.lineTo(36, -91.8);
    chimney.lineTo(23, -103.2);
    chimney.closePath();
    chimney.fillPath();
    chimney.lineStyle(3, 0xa6b1b8, 0.24);
    chimney.beginPath();
    chimney.moveTo(26, -126);
    chimney.lineTo(26, -104);
    chimney.strokePath();
    root.add(chimney);

    // Shape the facade to the roof's inner edge. The wall and roof now share
    // one exact seam, so their semi-transparent fills never stack on top of
    // each other and create a darker band.
    const wall = this.scene.add.graphics();
    wall.fillStyle(palette.houseWall, 0.72);
    wall.beginPath();
    wall.moveTo(-49, 0);
    wall.lineTo(-49, -62);
    wall.lineTo(-48, -63);
    wall.lineTo(-4, -109);
    wall.lineTo(47, -63);
    wall.lineTo(49, -62);
    wall.lineTo(49, 0);
    wall.closePath();
    wall.fillPath();
    wall.lineStyle(2, 0xd9c49a, 0.25);
    wall.strokePath();
    root.add(wall);

    const details = this.scene.add.graphics();
    // The window is an aperture: it stays much more transparent than the wall.
    details.fillStyle(0x20323b, 0.07);
    details.fillRoundedRect(-35, -60, 25, 26, 4);
    details.lineStyle(1.5, 0xd5d9c9, 0.15);
    details.strokeRoundedRect(-35, -60, 25, 26, 4);
    details.fillStyle(0x344657, 0.62);
    details.fillRoundedRect(9, -42, 23, 42, 8);
    details.fillStyle(0xd0b27a, 0.38);
    details.fillCircle(26, -21, 2.3);
    root.add(details);

    // Keep the original chunky roof silhouette. Its inner edge matches the
    // gabled wall outline exactly, avoiding any translucent overlap.
    const roof = this.scene.add.graphics();
    roof.fillStyle(palette.houseRoof, 0.86);
    roof.beginPath();
    roof.moveTo(-61, -72);
    roof.lineTo(-3, -126);
    roof.lineTo(62, -69);
    roof.lineTo(47, -63);
    roof.lineTo(-4, -109);
    roof.lineTo(-48, -63);
    roof.closePath();
    roof.fillPath();
    roof.lineStyle(2, 0x3e4c57, 0.3);
    roof.beginPath();
    roof.moveTo(-61, -72);
    roof.lineTo(-3, -126);
    roof.lineTo(62, -69);
    roof.strokePath();
    root.add(roof);

    const smoke = this.scene.add.container(30, -137);
    const smokeGraphics = this.scene.add.graphics();
    smokeGraphics.fillStyle(0x9daebd, 0.32);
    smokeGraphics.fillCircle(-4, 0, 7);
    smokeGraphics.fillCircle(5, -9, 6);
    smokeGraphics.fillCircle(-1, -18, 5);
    smoke.add(smokeGraphics);
    root.add(smoke);
    this.addAnimation(record, smoke, id, { yTo: -159, alphaTo: 0.12, duration: 3100 });
  }

  private drawPlanet(
    root: Phaser.GameObjects.Container,
    record: DecorationRecord,
    palette: DecorationPalette,
    id: string,
  ): void {
    const halo = this.scene.add.container(0, 0);
    const haloGraphics = this.scene.add.graphics();
    haloGraphics.fillStyle(palette.planetHighlight, 0.07);
    haloGraphics.fillCircle(0, 0, 94);
    haloGraphics.fillStyle(palette.planetHighlight, 0.06);
    haloGraphics.fillCircle(0, 0, 78);
    halo.add(haloGraphics);
    root.add(halo);

    // Only the far (upper) half is drawn behind the planet. Keeping this as an
    // actual arc avoids the offset full ellipse that produced a second loose ring.
    const ringBack = this.scene.add.container(0, 0);
    const ringBackGraphics = this.scene.add.graphics();
    drawEllipseArc(ringBackGraphics, 83, 22, Math.PI, Math.PI * 2, palette.ring, 0.48, 5);
    drawEllipseArc(ringBackGraphics, 83, 22, Math.PI, Math.PI * 2, 0xffe6af, 0.22, 1.5);
    ringBack.add(ringBackGraphics);
    root.add(ringBack);

    const body = this.scene.add.graphics();
    body.fillStyle(palette.planet, 0.98);
    body.fillCircle(0, 0, 55);
    body.fillStyle(palette.planetHighlight, 0.43);
    body.fillEllipse(-16, -24, 52, 23);
    body.fillStyle(palette.foliageDark, 0.25);
    body.fillEllipse(17, 14, 37, 19);
    body.fillStyle(0xf6d68d, 0.42);
    body.fillCircle(-29, 13, 4);
    body.fillCircle(21, -18, 3);
    body.lineStyle(2, 0xdbe8ed, 0.3);
    body.strokeCircle(0, 0, 55);
    root.add(body);

    // The near (lower) half uses exactly the same centre and radii, completing
    // one continuous ring while correctly passing in front of the sphere.
    const ringFront = this.scene.add.container(0, 0);
    const ringFrontGraphics = this.scene.add.graphics();
    drawEllipseArc(ringFrontGraphics, 83, 22, 0, Math.PI, palette.ring, 0.58, 5);
    drawEllipseArc(ringFrontGraphics, 83, 22, 0, Math.PI, 0xffe6af, 0.26, 1.5);
    ringFront.add(ringFrontGraphics);
    root.add(ringFront);

    const moonOrbit = this.scene.add.container(0, 0);
    const moon = this.scene.add.container(76, -57);
    const moonGraphics = this.scene.add.graphics();
    moonGraphics.fillStyle(palette.planetHighlight, 0.78);
    moonGraphics.fillCircle(0, 0, 9);
    moonGraphics.fillStyle(palette.planet, 0.34);
    moonGraphics.fillCircle(4, -3, 3.5);
    moon.add(moonGraphics);
    moonOrbit.add(moon);
    root.add(moonOrbit);

    // Keep the ring completely still: only the halo and small moon have gentle motion.
    this.addAnimation(record, halo, `${id}-halo`, { alphaTo: 0.82, duration: 16000 });
    this.addAnimation(record, moonOrbit, `${id}-moon`, { angleTo: 1.8, duration: 18000 });
  }

  private drawStarCluster(root: Phaser.GameObjects.Container, record: DecorationRecord, id: string): void {
    const stars = [
      { x: -47, y: -7, radius: 11, delay: 0, color: 0xf3d891 },
      { x: 4, y: -30, radius: 8, delay: 420, color: 0xd7e6ea },
      { x: 46, y: 12, radius: 10, delay: 760, color: 0xf0c77e },
      { x: -9, y: 26, radius: 6, delay: 220, color: 0xc3dce2 },
    ];
    for (const [index, star] of stars.entries()) {
      const starRoot = this.scene.add.container(star.x, star.y);
      const graphic = this.scene.add.graphics();
      drawStar(graphic, star.radius, star.color);
      starRoot.add(graphic);
      root.add(starRoot);
      this.addAnimation(record, starRoot, `${id}-${index}`, {
        alphaTo: 0.38,
        angleTo: index % 2 === 0 ? 9 : -9,
        duration: 1700 + index * 190,
        delay: star.delay,
      });
    }

    const dots = this.scene.add.graphics();
    dots.fillStyle(0xc7d7e4, 0.58);
    dots.fillCircle(27, -35, 2.5);
    dots.fillCircle(-65, 24, 2);
    dots.fillCircle(67, -27, 2);
    root.add(dots);
  }

  private drawMeteorShower(root: Phaser.GameObjects.Container, record: DecorationRecord, id: string): void {
    const paths = [
      { startX: -245, startY: -125, endX: 245, endY: 125, delay: 0, duration: 1450, angle: 0 },
      { startX: -235, startY: -35, endX: 235, endY: 140, delay: 520, duration: 1650, angle: 0 },
      { startX: -125, startY: -150, endX: 250, endY: 90, delay: 1180, duration: 1350, angle: 0 },
      { startX: -235, startY: 90, endX: 205, endY: -115, delay: 1960, duration: 1550, angle: -50 },
    ];

    for (const [index, path] of paths.entries()) {
      const meteor = this.scene.add.container(path.startX, path.startY).setAlpha(0).setAngle(path.angle ?? 0);
      const trail = this.scene.add.graphics();
      trail.lineStyle(5, 0xa9c5d2, 0.1);
      trail.beginPath();
      trail.moveTo(-31, -15);
      trail.lineTo(-5, -2);
      trail.strokePath();
      trail.lineStyle(2, 0xc3d8df, 0.24);
      trail.beginPath();
      trail.moveTo(-27, -13);
      trail.lineTo(-4, -2);
      trail.strokePath();
      meteor.add(trail);

      const head = this.scene.add.graphics();
      drawStar(head, 6.5 + (index % 2) * 1.2, 0xe7edf0);
      head.fillStyle(0xffffff, 0.42);
      head.fillCircle(-1.2, -1.6, 1.4);
      meteor.add(head);
      root.add(meteor);

      this.addAnimation(record, meteor, `${id}-meteor-${index}`, {
        xTo: path.endX,
        yTo: path.endY,
        alphaTo: 0.24,
        onRepeat: () => meteor.setAlpha(0),
        duration: path.duration,
        delay: 900 + path.delay + stableDelay(`${id}-${index}`),
        repeat: -1,
        repeatDelay: 22500,
        yoyo: false,
      });
    }
  }

  private addAnimation(
    record: DecorationRecord,
    target: Phaser.GameObjects.Container,
    id: string,
    options: { angleTo?: number; xTo?: number; yTo?: number; alphaTo?: number; duration: number; delay?: number; repeat?: number; repeatDelay?: number; yoyo?: boolean; onRepeat?: () => void },
  ): void {
    record.animations.push({
      target,
      duration: options.duration,
      delay: options.delay ?? stableDelay(id),
      angleTo: options.angleTo,
      xTo: options.xTo,
      yTo: options.yTo,
      alphaTo: options.alphaTo,
      baseAngle: target.angle,
      baseX: target.x,
      baseY: target.y,
      baseAlpha: target.alpha,
      yoyo: options.yoyo,
      repeat: options.repeat,
      repeatDelay: options.repeatDelay,
      onRepeat: options.onRepeat,
    });
  }

  private startAnimations(record: DecorationRecord): void {
    for (const animation of record.animations) {
      this.scene.tweens.killTweensOf(animation.target);
      const tween: Phaser.Types.Tweens.TweenBuilderConfig = {
        targets: animation.target,
        duration: animation.duration,
        delay: animation.delay,
        ease: 'Sine.InOut',
        repeat: animation.repeat ?? -1,
        yoyo: animation.yoyo ?? true,
      };
      if (animation.repeatDelay !== undefined) tween.repeatDelay = animation.repeatDelay;
      if (animation.onRepeat) tween.onRepeat = animation.onRepeat;
      if (animation.angleTo !== undefined) tween.angle = animation.angleTo;
      if (animation.xTo !== undefined) tween.x = animation.xTo;
      if (animation.yTo !== undefined) tween.y = animation.yTo;
      if (animation.alphaTo !== undefined) tween.alpha = animation.alphaTo;
      this.scene.tweens.add(tween);
    }
  }

  private applyReducedMotion(): void {
    for (const record of this.records) {
      for (const animation of record.animations) {
        this.scene.tweens.killTweensOf(animation.target);
        animation.target.setAngle(animation.baseAngle);
        animation.target.setX(animation.baseX);
        animation.target.setY(animation.baseY);
        animation.target.setAlpha(animation.baseAlpha);
      }
    }
  }
}

function drawEllipseArc(
  graphics: Phaser.GameObjects.Graphics,
  radiusX: number,
  radiusY: number,
  startAngle: number,
  endAngle: number,
  color: number,
  alpha: number,
  width: number,
): void {
  graphics.lineStyle(width, color, alpha);
  graphics.beginPath();
  const segments = 36;
  for (let step = 0; step <= segments; step += 1) {
    const angle = startAngle + ((endAngle - startAngle) * step) / segments;
    const x = Math.cos(angle) * radiusX;
    const y = Math.sin(angle) * radiusY;
    if (step === 0) graphics.moveTo(x, y);
    else graphics.lineTo(x, y);
  }
  graphics.strokePath();
}

function drawStar(graphics: Phaser.GameObjects.Graphics, radius: number, color: number): void {
  graphics.fillStyle(color, 0.9);
  graphics.beginPath();
  for (let point = 0; point < 10; point += 1) {
    const angle = -Math.PI / 2 + (point * Math.PI) / 5;
    const distance = point % 2 === 0 ? radius : radius * 0.42;
    const x = Math.cos(angle) * distance;
    const y = Math.sin(angle) * distance;
    if (point === 0) graphics.moveTo(x, y);
    else graphics.lineTo(x, y);
  }
  graphics.closePath();
  graphics.fillPath();
}

function stableDelay(value: string): number {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) hash = (hash * 31 + value.charCodeAt(index)) | 0;
  return Math.abs(hash % 900);
}
