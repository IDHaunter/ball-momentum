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
  onUpdate?: () => void;
  ease?: string;
}

interface DecorationRecord {
  root: Phaser.GameObjects.Container;
  animations: AnimationSpec[];
  lookAtPlayer?: (playerX: number, playerY: number, deltaMs: number) => void;
  resetPlayerLook?: () => void;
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

  updatePlayerPosition(playerX: number, playerY: number, deltaMs: number): void {
    if (this.reducedMotion) return;
    for (const record of this.records) record.lookAtPlayer?.(playerX, playerY, deltaMs);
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
      case 'snowman': this.drawSnowman(root, record, definition.id); break;
      case 'signalAsteroid': this.drawSignalAsteroid(root, record, definition.id); break;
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
      { startX: -245, startY: -125, endX: 245, endY: 125, delay: 0, duration: 1450 },
      { startX: -235, startY: -35, endX: 235, endY: 140, delay: 520, duration: 1650 },
      { startX: -125, startY: -150, endX: 250, endY: 90, delay: 1180, duration: 1350 },
      // All meteors enter from above and burn out while continuing downwards.
      { startX: -235, startY: -115, endX: 205, endY: 110, delay: 1960, duration: 1550 },
    ];

    for (const [index, path] of paths.entries()) {
      // Keep every child fully transparent until its own flight begins. This
      // avoids visible star/trail artefacts during the long idle interval.
      const meteor = this.scene.add.container(path.startX, path.startY).setAlpha(0);
      const trail = this.scene.add.graphics().setAlpha(0);
      const head = this.scene.add.graphics().setAlpha(0);
      meteor.add(trail);
      meteor.add(head);
      root.add(meteor);

      const drawShortMeteorWisp = (phase: number): void => {
        trail.clear();
        // Keep the trail very short: just a faint trace immediately behind
        // the head, not a long comet tail. A tiny offset keeps it organic
        // without creating a conspicuous wavy silhouette.
        const points: Array<{ x: number; y: number }> = [];
        for (let step = 0; step <= 3; step += 1) {
          const t = step / 3;
          const wave = Math.sin(phase + t * 3.2) * 0.55;
          points.push({
            x: -14 + 12 * t,
            y: -7 + 6 * t + wave,
          });
        }

        // Both wisps have low, fixed alpha. Their opacity never follows the
        // meteor head's quadratic brightening or final flash.
        trail.lineStyle(2.2, 0x9ebdca, 0.15);
        trail.beginPath();
        points.forEach((point, pointIndex) => {
          if (pointIndex === 0) trail.moveTo(point.x, point.y);
          else trail.lineTo(point.x, point.y);
        });
        trail.strokePath();

        trail.lineStyle(0.9, 0xd7e9ef, 0.09);
        trail.beginPath();
        points.forEach((point, pointIndex) => {
          const x = point.x + Math.sin(phase + pointIndex * 0.7) * 0.25;
          const y = point.y - 0.45;
          if (pointIndex === 0) trail.moveTo(x, y);
          else trail.lineTo(x, y);
        });
        trail.strokePath();
      };

      drawStar(head, 7.4 + (index % 2) * 1.2, 0xeaf3f5);
      head.fillStyle(0xffffff, 0.86);
      head.fillCircle(-1.2, -1.6, 1.8);
      head.setScale(1);

      // The meteor keeps a linear path and constant travel speed. Only its
      // star head changes brightness: a quadratic build-up, sharp size flash
      // and rapid burn-out. The tiny trail stays dim and nearly still.
      const updateBurnBrightness = (): void => {
        const progress = Math.max(0, Math.min(1,
          (meteor.y - path.startY) / (path.endY - path.startY),
        ));
        if (progress <= 0 || progress >= 1) {
          meteor.setAlpha(0);
          trail.setAlpha(0);
          head.setAlpha(0);
          head.setScale(1);
          return;
        }

        meteor.setAlpha(1);
        trail.setAlpha(1);
        const phase = (this.scene.time?.now ?? 0) * 0.006 + index * 1.73;
        drawShortMeteorWisp(phase);

        let headBrightness: number;
        let headScale = 1;
        if (progress < 0.78) {
          headBrightness = 0.68 * (progress / 0.78) ** 2;
        } else if (progress < 0.93) {
          const buildUp = (progress - 0.78) / 0.15;
          headBrightness = 0.68 + 0.32 * buildUp ** 2;
        } else if (progress < 0.975) {
          // A short, sharp terminal flash: the star abruptly blooms before
          // its core burns away. The scale spike makes it read as a flare,
          // not merely a slow fade to full opacity.
          headBrightness = 1;
          headScale = 1.35;
        } else if (progress < 0.995) {
          const burnOutProgress = (progress - 0.975) / 0.02;
          headBrightness = 1 - burnOutProgress ** 0.55;
          headScale = 1.35 - 0.35 * burnOutProgress;
        } else {
          headBrightness = 0;
        }
        head.setAlpha(Math.max(0, Math.min(1, headBrightness)));
        head.setScale(headScale);
      };

      this.addAnimation(record, meteor, `${id}-meteor-${index}`, {
        xTo: path.endX,
        yTo: path.endY,
        onUpdate: updateBurnBrightness,
        onRepeat: () => {
          meteor.setAlpha(0);
          trail.setAlpha(0);
          head.setAlpha(0);
          head.setScale(1);
        },
        duration: path.duration,
        delay: 700 + path.delay,
        repeat: -1,
        repeatDelay: 12500,
        yoyo: false,
        ease: 'Linear',
      });
    }
  }

  private drawSignalAsteroid(root: Phaser.GameObjects.Container, record: DecorationRecord, id: string): void {
    // Floating rock silhouette: muted slate tones keep it atmospheric and
    // visually separate from foreground terrain and interactive objects.
    const shadow = this.scene.add.graphics();
    shadow.fillStyle(0x101b2a, 0.22);
    shadow.fillEllipse(0, 47, 166, 20);
    root.add(shadow);

    const rock = this.scene.add.graphics();
    rock.fillStyle(0x526c7c, 0.86);
    rock.beginPath();
    rock.moveTo(-92, 15);
    rock.lineTo(-82, -19);
    rock.lineTo(-57, -42);
    rock.lineTo(-20, -53);
    rock.lineTo(17, -48);
    rock.lineTo(57, -34);
    rock.lineTo(88, -7);
    rock.lineTo(91, 18);
    rock.lineTo(71, 39);
    rock.lineTo(38, 52);
    rock.lineTo(-3, 59);
    rock.lineTo(-45, 50);
    rock.lineTo(-78, 35);
    rock.closePath();
    rock.fillPath();
    rock.lineStyle(2, 0xa9bbc4, 0.32);
    rock.strokePath();
    root.add(rock);

    const facets = this.scene.add.graphics();
    facets.fillStyle(0x9aadb7, 0.25);
    facets.beginPath();
    facets.moveTo(-82, -19);
    facets.lineTo(-57, -42);
    facets.lineTo(-20, -53);
    facets.lineTo(11, -46);
    facets.lineTo(-17, -14);
    facets.lineTo(-64, -3);
    facets.closePath();
    facets.fillPath();
    facets.fillStyle(0x273f51, 0.2);
    facets.beginPath();
    facets.moveTo(15, -13);
    facets.lineTo(57, -34);
    facets.lineTo(88, -7);
    facets.lineTo(72, 15);
    facets.lineTo(34, 20);
    facets.closePath();
    facets.fillPath();
    facets.lineStyle(1.2, 0xb9c7ce, 0.23);
    facets.beginPath();
    facets.moveTo(-53, 26);
    facets.lineTo(-27, 38);
    facets.lineTo(1, 31);
    facets.moveTo(34, 39);
    facets.lineTo(59, 27);
    facets.strokePath();
    // Small shallow craters add asteroid character without making it look busy.
    facets.fillStyle(0x263e50, 0.28);
    facets.fillEllipse(-43, 16, 23, 10);
    facets.fillEllipse(41, 28, 17, 8);
    facets.lineStyle(1, 0xb4c4ca, 0.2);
    facets.strokeEllipse(-43, 14, 23, 9);
    facets.strokeEllipse(41, 26, 17, 7);
    root.add(facets);

    // A couple of uneven rocky outcrops break the asteroid's otherwise smooth,
    // almost symmetrical skyline. They sit beside the lighthouse, not behind
    // its lantern, and make the settlement feel built into a real little world.
    const outcrops = this.scene.add.graphics();
    outcrops.fillStyle(0x344e5e, 0.66);
    outcrops.beginPath();
    outcrops.moveTo(-57, 14);
    outcrops.lineTo(-53, -8);
    outcrops.lineTo(-45, -28);
    outcrops.lineTo(-37, -49);
    outcrops.lineTo(-29, -33);
    outcrops.lineTo(-22, -24);
    outcrops.lineTo(-17, -8);
    outcrops.closePath();
    outcrops.fillPath();
    outcrops.fillStyle(0x607a86, 0.48);
    outcrops.beginPath();
    outcrops.moveTo(-53, -8);
    outcrops.lineTo(-45, -28);
    outcrops.lineTo(-37, -49);
    outcrops.lineTo(-33, -19);
    outcrops.closePath();
    outcrops.fillPath();
    outcrops.fillStyle(0x2e4858, 0.68);
    outcrops.beginPath();
    outcrops.moveTo(18, 2);
    outcrops.lineTo(22, -18);
    outcrops.lineTo(31, -43);
    outcrops.lineTo(39, -30);
    outcrops.lineTo(48, -15);
    outcrops.lineTo(54, 6);
    outcrops.closePath();
    outcrops.fillPath();
    outcrops.fillStyle(0x81949a, 0.26);
    outcrops.beginPath();
    outcrops.moveTo(22, -18);
    outcrops.lineTo(31, -43);
    outcrops.lineTo(39, -30);
    outcrops.lineTo(34, -12);
    outcrops.closePath();
    outcrops.fillPath();
    outcrops.lineStyle(1.1, 0xb5c4c9, 0.2);
    outcrops.beginPath();
    outcrops.moveTo(-45, -28);
    outcrops.lineTo(-37, -49);
    outcrops.lineTo(-29, -33);
    outcrops.moveTo(22, -18);
    outcrops.lineTo(31, -43);
    outcrops.lineTo(39, -30);
    outcrops.strokePath();
    root.add(outcrops);

    // Houses and pines are deliberately scattered across the upper half:
    // some sit near the uneven rim, others nestle farther in around the rocks.
    // The spacing is intentionally irregular rather than a tidy perimeter ring.
    const settlement: Array<{
      kind: 'house' | 'pine' | 'watchtower';
      x: number;
      y: number;
      scale: number;
      angle: number;
      palette: DecorationPalette;
    }> = [
      { kind: 'watchtower', x: -69, y: -12, scale: 0.28, angle: -4, palette: PALETTES.alien },
      { kind: 'pine', x: -82, y: -13, scale: 0.092, angle: -7, palette: PALETTES.forest },
      { kind: 'house', x: -66, y: -1, scale: 0.092, angle: -5, palette: PALETTES.forest },
      { kind: 'house', x: -41, y: -13, scale: 0.078, angle: -2, palette: PALETTES.autumn },
      { kind: 'pine', x: -27, y: -7, scale: 0.082, angle: -4, palette: PALETTES.forest },
      { kind: 'house', x: -15, y: -5, scale: 0.071, angle: -1, palette: PALETTES.alien },
      { kind: 'house', x: 19, y: -19, scale: 0.075, angle: 2, palette: PALETTES.forest },
      { kind: 'pine', x: 42, y: -9, scale: 0.09, angle: 4, palette: PALETTES.forest },
      { kind: 'house', x: 58, y: -3, scale: 0.085, angle: 3, palette: PALETTES.autumn },
      { kind: 'house', x: 73, y: -4, scale: 0.088, angle: 6, palette: PALETTES.forest },
      { kind: 'pine', x: -48, y: -25, scale: 0.073, angle: -2, palette: PALETTES.forest },
      { kind: 'house', x: 46, y: -25, scale: 0.072, angle: 5, palette: PALETTES.alien },
    ];
    for (const [index, building] of settlement.entries()) {
      const miniature = this.scene.add.container(building.x, building.y)
        .setScale(building.scale)
        .setAngle(building.angle);
      root.add(miniature);
      if (building.kind === 'house') {
        this.drawWeirdHouse(miniature, record, building.palette, `${id}-village-house-${index}`);
      } else if (building.kind === 'pine') {
        this.drawPineTree(miniature, record, building.palette, `${id}-village-pine-${index}`);
      } else {
        this.drawSignalWatchtower(miniature);
      }
    }

    // Scale only the lighthouse to 70% of its previous size. The offset keeps
    // its footing anchored to the asteroid's upper surface at y=-53.
    const lighthouse = this.scene.add.container(0, -15.9).setScale(0.7);
    root.add(lighthouse);

    // Coastal-style lighthouse: a broad stone footing narrows into a tapered
    // tower, topped by a compact lantern room. There is intentionally no
    // crossbar or side arm, so its silhouette cannot read as a cross.
    const lighthouseBase = this.scene.add.graphics();
    lighthouseBase.fillStyle(0x354c5b, 0.82);
    lighthouseBase.fillRoundedRect(-15, -57, 30, 8, 3);
    lighthouseBase.lineStyle(1.2, 0xc3d0d5, 0.34);
    lighthouseBase.strokeRoundedRect(-15, -57, 30, 8, 3);
    lighthouse.add(lighthouseBase);

    const lighthouseTower = this.scene.add.graphics();
    lighthouseTower.fillStyle(0x82969c, 0.82);
    lighthouseTower.beginPath();
    lighthouseTower.moveTo(-12, -55);
    lighthouseTower.lineTo(12, -55);
    lighthouseTower.lineTo(6.5, -101);
    lighthouseTower.lineTo(-6.5, -101);
    lighthouseTower.closePath();
    lighthouseTower.fillPath();
    lighthouseTower.fillStyle(0x526b77, 0.48);
    lighthouseTower.beginPath();
    lighthouseTower.moveTo(-12, -55);
    lighthouseTower.lineTo(-6.5, -101);
    lighthouseTower.lineTo(0, -101);
    lighthouseTower.lineTo(0, -55);
    lighthouseTower.closePath();
    lighthouseTower.fillPath();
    lighthouseTower.lineStyle(1.4, 0xd1dadd, 0.42);
    lighthouseTower.beginPath();
    lighthouseTower.moveTo(-12, -55);
    lighthouseTower.lineTo(-6.5, -101);
    lighthouseTower.lineTo(6.5, -101);
    lighthouseTower.lineTo(12, -55);
    lighthouseTower.strokePath();
    // Two small tower windows add scale without creating another cross-like bar.
    lighthouseTower.fillStyle(0x263e4c, 0.66);
    lighthouseTower.fillRoundedRect(-4, -82, 3, 7, 1.2);
    lighthouseTower.fillRoundedRect(2, -82, 3, 7, 1.2);
    lighthouseTower.fillStyle(0xd5c18c, 0.42);
    lighthouseTower.fillRoundedRect(-3.3, -81, 1.1, 4, 0.5);
    lighthouseTower.fillRoundedRect(2.7, -81, 1.1, 4, 0.5);
    lighthouse.add(lighthouseTower);

    const lanternRoom = this.scene.add.graphics();
    lanternRoom.fillStyle(0x354d5c, 0.9);
    lanternRoom.fillRoundedRect(-10, -113, 20, 13, 3);
    lanternRoom.fillStyle(0x9db6bc, 0.62);
    lanternRoom.fillRect(-7.5, -111, 4.2, 8);
    lanternRoom.fillRect(3.3, -111, 4.2, 8);
    lanternRoom.fillStyle(0xffb16f, 0.35);
    lanternRoom.fillRect(-2.2, -111, 4.4, 8);
    lanternRoom.lineStyle(1.2, 0xd1dcde, 0.55);
    lanternRoom.strokeRoundedRect(-10, -113, 20, 13, 3);
    lanternRoom.fillStyle(0x536d78, 0.9);
    lanternRoom.beginPath();
    lanternRoom.moveTo(-12, -113);
    lanternRoom.lineTo(0, -122);
    lanternRoom.lineTo(12, -113);
    lanternRoom.closePath();
    lanternRoom.fillPath();
    lanternRoom.lineStyle(1, 0xc8d4d8, 0.42);
    lanternRoom.beginPath();
    lanternRoom.moveTo(-12, -113);
    lanternRoom.lineTo(0, -122);
    lanternRoom.lineTo(12, -113);
    lanternRoom.strokePath();
    lanternRoom.fillStyle(0xc9d5d9, 0.7);
    lanternRoom.fillCircle(0, -123, 1.8);
    lighthouse.add(lanternRoom);

    const glow = this.scene.add.container(0, -107);
    const glowGraphics = this.scene.add.graphics();
    glowGraphics.fillStyle(0xff716b, 0.16);
    glowGraphics.fillCircle(0, 0, 24);
    glowGraphics.fillStyle(0xff8274, 0.18);
    glowGraphics.fillCircle(0, 0, 15);
    glow.add(glowGraphics);
    lighthouse.add(glow);
    this.addAnimation(record, glow, `${id}-glow`, {
      alphaTo: 0.34,
      duration: 720,
      repeatDelay: 180,
    });

    // Two faint expanding radio-wave arcs pulse out from the lamp.
    for (const [index, radius] of [19, 31].entries()) {
      const wave = this.scene.add.container(0, -107);
      const waveGraphics = this.scene.add.graphics();
      waveGraphics.lineStyle(2, 0xff9a8d, index === 0 ? 0.58 : 0.38);
      waveGraphics.strokeCircle(0, 0, radius);
      wave.add(waveGraphics);
      lighthouse.add(wave);
      this.addAnimation(record, wave, `${id}-wave-${index}`, {
        alphaTo: 0.06,
        duration: 840 + index * 180,
        delay: index * 340,
        repeatDelay: 120,
      });
    }

    const lamp = this.scene.add.container(0, -107).setAlpha(0.96);
    const lampGraphics = this.scene.add.graphics();
    lampGraphics.fillStyle(0xff655f, 0.96);
    lampGraphics.fillCircle(0, 0, 6);
    lampGraphics.fillStyle(0xffe0aa, 0.88);
    lampGraphics.fillCircle(-1.5, -2, 2.2);
    lampGraphics.lineStyle(1, 0xffd0b6, 0.62);
    lampGraphics.strokeCircle(0, 0, 6);
    lamp.add(lampGraphics);
    lighthouse.add(lamp);
    this.addAnimation(record, lamp, `${id}-lamp`, {
      alphaTo: 0.2,
      duration: 360,
      repeatDelay: 260,
    });

  }

  private drawSignalWatchtower(root: Phaser.GameObjects.Container): void {
    const tower = this.scene.add.graphics();
    tower.fillStyle(0x596d80, 0.86);
    tower.beginPath();
    tower.moveTo(-9, 0);
    tower.lineTo(-6, -34);
    tower.lineTo(6, -34);
    tower.lineTo(9, 0);
    tower.closePath();
    tower.fillPath();
    tower.fillStyle(0x9aa9ae, 0.34);
    tower.beginPath();
    tower.moveTo(-9, 0);
    tower.lineTo(-6, -34);
    tower.lineTo(0, -34);
    tower.lineTo(0, 0);
    tower.closePath();
    tower.fillPath();
    tower.fillStyle(0x344958, 0.9);
    tower.fillRect(-8, -39, 16, 7);
    tower.fillStyle(0x8e7770, 0.92);
    tower.beginPath();
    tower.moveTo(-11, -39);
    tower.lineTo(0, -51);
    tower.lineTo(11, -39);
    tower.closePath();
    tower.fillPath();
    tower.fillStyle(0xffc27f, 0.68);
    tower.fillRoundedRect(-2, -31, 4, 6, 1);
    tower.fillRoundedRect(-2, -18, 4, 6, 1);
    tower.lineStyle(1, 0xc5d1d7, 0.36);
    tower.beginPath();
    tower.moveTo(-9, 0);
    tower.lineTo(-6, -34);
    tower.lineTo(0, -34);
    tower.lineTo(6, -34);
    tower.lineTo(9, 0);
    tower.strokePath();
    root.add(tower);
  }

  private drawSnowman(root: Phaser.GameObjects.Container, record: DecorationRecord, id: string): void {
    const shadow = this.scene.add.graphics();
    shadow.fillStyle(0x9bb7c8, 0.26);
    shadow.fillEllipse(0, -8, 82, 12);
    root.add(shadow);

    // Thin, uneven twig arms sit behind the snowballs so the mascot remains
    // readable without looking like a gameplay obstacle.
    const arms = this.scene.add.graphics();
    arms.lineStyle(5, 0x665848, 0.78);
    arms.beginPath();
    arms.moveTo(-17, -78);
    arms.lineTo(-43, -91);
    arms.lineTo(-54, -106);
    arms.moveTo(-43, -91);
    arms.lineTo(-59, -89);
    arms.moveTo(18, -80);
    arms.lineTo(43, -87);
    arms.lineTo(55, -101);
    arms.moveTo(43, -87);
    arms.lineTo(59, -84);
    arms.strokePath();
    root.add(arms);

    const body = this.scene.add.graphics();
    body.fillStyle(0xa9c5d3, 0.38);
    // Keep the three snowballs visually separate. Their edges nearly touch,
    // but no translucent fills overlap and create a darker waist band.
    body.fillCircle(0, -29, 25.5);
    body.fillCircle(-2, -78, 21.5);
    body.fillCircle(3, -118, 17.5);
    body.fillStyle(0xe4f0f3, 0.9);
    body.fillCircle(-3, -31, 23.5);
    body.fillCircle(-5, -79, 19.3);
    body.fillCircle(1, -118, 15.7);
    body.fillStyle(0xffffff, 0.42);
    body.fillEllipse(-12, -42, 17, 8.5);
    body.fillEllipse(-12, -87, 12, 6.5);
    body.fillEllipse(-5, -128, 8, 4);
    body.lineStyle(1.5, 0x9fb8c5, 0.5);
    body.strokeCircle(0, -29, 25.5);
    body.strokeCircle(-2, -78, 21.5);
    body.strokeCircle(3, -118, 17.5);
    root.add(body);

    // A compact neck band and a short, recognizable scarf tail. The band is
    // deliberately narrow so it does not read as a large patch on the torso.
    const scarf = this.scene.add.container(0, -96);
    const scarfBand = this.scene.add.graphics();
    scarfBand.fillStyle(0x9d675f, 0.82);
    scarfBand.fillRoundedRect(-14, -3.5, 28, 7, 3.5);
    scarfBand.lineStyle(1, 0xe4c6a9, 0.38);
    scarfBand.strokeRoundedRect(-14, -3.5, 28, 7, 3.5);
    scarf.add(scarfBand);
    const scarfTail = this.scene.add.container(9, 2);
    const tailGraphics = this.scene.add.graphics();
    tailGraphics.fillStyle(0x9d675f, 0.82);
    tailGraphics.beginPath();
    tailGraphics.moveTo(-1, -2);
    tailGraphics.lineTo(8, 0);
    tailGraphics.lineTo(12, 14);
    tailGraphics.lineTo(5, 10);
    tailGraphics.closePath();
    tailGraphics.fillPath();
    tailGraphics.lineStyle(1, 0xe4c6a9, 0.35);
    tailGraphics.beginPath();
    tailGraphics.moveTo(4, 3);
    tailGraphics.lineTo(7, 10);
    tailGraphics.strokePath();
    scarfTail.add(tailGraphics);
    scarf.add(scarfTail);
    root.add(scarf);
    this.addAnimation(record, scarfTail, `${id}-scarf`, { angleTo: 3.2, duration: 3000 });

    // Oversized, slightly mismatched googly eyes make the snowman look a bit
    // daft. Pupils are separate containers so they can follow the player.
    const createEye = (x: number, y: number, radius: number, pupilRadius: number) => {
      const eye = this.scene.add.container(x, y);
      const sclera = this.scene.add.graphics();
      sclera.fillStyle(0xf7fbf8, 0.96);
      sclera.fillCircle(0, 0, radius);
      sclera.lineStyle(1.1, 0x8ea7b3, 0.66);
      sclera.strokeCircle(0, 0, radius);
      sclera.fillStyle(0xffffff, 0.82);
      sclera.fillCircle(-radius * 0.32, -radius * 0.36, radius * 0.2);
      eye.add(sclera);

      const pupil = this.scene.add.container(0, 0);
      const pupilGraphics = this.scene.add.graphics();
      pupilGraphics.fillStyle(0x263640, 0.98);
      pupilGraphics.fillCircle(0, 0, pupilRadius);
      pupilGraphics.fillStyle(0xffffff, 0.9);
      pupilGraphics.fillCircle(-pupilRadius * 0.34, -pupilRadius * 0.4, Math.max(0.7, pupilRadius * 0.28));
      pupil.add(pupilGraphics);
      eye.add(pupil);
      root.add(eye);
      return pupil;
    };

    const leftPupil = createEye(-7, -123, 6.1, 2.8);
    const rightPupil = createEye(7, -121, 5.7, 2.6);
    let leftOffsetX = 0;
    let leftOffsetY = 0;
    let rightOffsetX = 0;
    let rightOffsetY = 0;
    const maxPupilTravel = 2.1;

    record.lookAtPlayer = (playerX, playerY, deltaMs) => {
      const smoothing = 1 - Math.exp(-Math.max(0, deltaMs) / 75);
      const getTargetOffset = (eyeX: number, eyeY: number): { x: number; y: number } => {
        const dx = playerX - (root.x + eyeX);
        const dy = playerY - (root.y + eyeY);
        const distance = Math.hypot(dx, dy);
        if (distance < 0.001) return { x: 0, y: 0 };
        const strength = Math.min(1, distance / 90);
        return {
          x: (dx / distance) * maxPupilTravel * strength,
          y: (dy / distance) * maxPupilTravel * strength,
        };
      };

      const leftTarget = getTargetOffset(-7, -123);
      leftOffsetX += (leftTarget.x - leftOffsetX) * smoothing;
      leftOffsetY += (leftTarget.y - leftOffsetY) * smoothing;
      leftPupil.setX(leftOffsetX);
      leftPupil.setY(leftOffsetY);

      const rightTarget = getTargetOffset(7, -121);
      rightOffsetX += (rightTarget.x - rightOffsetX) * smoothing;
      rightOffsetY += (rightTarget.y - rightOffsetY) * smoothing;
      rightPupil.setX(rightOffsetX);
      rightPupil.setY(rightOffsetY);
    };
    record.resetPlayerLook = () => {
      leftOffsetX = 0;
      leftOffsetY = 0;
      rightOffsetX = 0;
      rightOffsetY = 0;
      leftPupil.setX(0);
      leftPupil.setY(0);
      rightPupil.setX(0);
      rightPupil.setY(0);
    };

    const face = this.scene.add.graphics();
    // The carrot is deliberately too long and the crooked smile stays subtle.
    face.fillStyle(0xf0a15e, 0.92);
    face.beginPath();
    face.moveTo(14, -116);
    face.lineTo(35, -111);
    face.lineTo(14, -111);
    face.closePath();
    face.fillPath();
    face.lineStyle(2, 0x48525a, 0.8);
    face.beginPath();
    face.moveTo(-5, -108);
    face.lineTo(0, -105);
    face.lineTo(7, -107);
    face.strokePath();
    root.add(face);

    const hat = this.scene.add.container(-1, -132).setAngle(-7);
    const hatGraphics = this.scene.add.graphics();
    hatGraphics.fillStyle(0x465b68, 0.88);
    hatGraphics.fillRoundedRect(-19, -5, 38, 6, 3);
    hatGraphics.fillRoundedRect(-12, -25, 23, 21, 4);
    hatGraphics.fillStyle(0xd2a46f, 0.82);
    hatGraphics.fillRoundedRect(-12, -10, 23, 4, 2);
    hatGraphics.lineStyle(1.2, 0xdce9ec, 0.42);
    hatGraphics.strokeRoundedRect(-19, -5, 38, 6, 3);
    hat.add(hatGraphics);
    root.add(hat);
    this.addAnimation(record, hat, `${id}-hat`, { angleTo: -9.5, duration: 3600 });

    const details = this.scene.add.graphics();
    details.fillStyle(0x8cb1c2, 0.42);
    details.fillCircle(-25, -19, 3);
    details.fillCircle(22, -35, 2.5);
    details.fillStyle(0xffffff, 0.46);
    details.fillCircle(-33, -55, 2);
    root.add(details);
  }

  private addAnimation(
    record: DecorationRecord,
    target: Phaser.GameObjects.Container,
    id: string,
    options: { angleTo?: number; xTo?: number; yTo?: number; alphaTo?: number; duration: number; delay?: number; repeat?: number; repeatDelay?: number; yoyo?: boolean; onRepeat?: () => void; onUpdate?: () => void; ease?: string },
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
      onUpdate: options.onUpdate,
      ease: options.ease,
    });
  }

  private startAnimations(record: DecorationRecord): void {
    for (const animation of record.animations) {
      this.scene.tweens.killTweensOf(animation.target);
      const tween: Phaser.Types.Tweens.TweenBuilderConfig = {
        targets: animation.target,
        duration: animation.duration,
        delay: animation.delay,
        ease: animation.ease ?? 'Sine.InOut',
        repeat: animation.repeat ?? -1,
        yoyo: animation.yoyo ?? true,
      };
      if (animation.repeatDelay !== undefined) tween.repeatDelay = animation.repeatDelay;
      if (animation.onRepeat) tween.onRepeat = animation.onRepeat;
      if (animation.onUpdate) tween.onUpdate = animation.onUpdate;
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
      record.resetPlayerLook?.();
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
