import type Phaser from 'phaser';
import type { RocketDefinition } from '../level/LevelTypes';

interface RocketVisualRecord {
  definition: RocketDefinition;
  rocketContainer: Phaser.GameObjects.Container;
  rocketGraphics: Phaser.GameObjects.Graphics;
  flameGraphics: Phaser.GameObjects.Graphics;
  buttonContainer: Phaser.GameObjects.Container;
  buttonGraphics: Phaser.GameObjects.Graphics;
  signContainer: Phaser.GameObjects.Container;
  signGraphics: Phaser.GameObjects.Graphics;
  signTitle: Phaser.GameObjects.Text;
  signSubtitle: Phaser.GameObjects.Text;
  elapsedMs: number;
  buttonPressMs: number;
  deniedMs: number;
  launched: boolean;
  visualFinished: boolean;
}

/** Draws a playful vector rocket, its physical launch pad and the helium-cost sign. */
export class RocketRenderer {
  private readonly rockets = new Map<string, RocketVisualRecord>();
  private reducedMotion = false;

  constructor(private readonly scene: Phaser.Scene) {}

  render(definitions: RocketDefinition[]): void {
    this.clear();
    for (const definition of definitions) this.create(definition);
  }

  update(deltaMs: number): void {
    const safeDelta = Math.max(0, Math.min(100, Number.isFinite(deltaMs) ? deltaMs : 0));
    for (const rocket of this.rockets.values()) {
      rocket.elapsedMs += safeDelta;
      rocket.buttonPressMs = Math.max(0, rocket.buttonPressMs - safeDelta);
      rocket.deniedMs = Math.max(0, rocket.deniedMs - safeDelta);
      if (!rocket.launched) this.drawButton(rocket);
      if (rocket.launched && !rocket.visualFinished) this.drawExhaust(rocket);
    }
  }

  setReducedMotion(enabled: boolean): void {
    this.reducedMotion = enabled;
  }

  /** A failed press visibly depresses and rebounds the red cap. */
  pressDenied(id: string): void {
    const rocket = this.rockets.get(id);
    if (!rocket || rocket.launched) return;
    rocket.buttonPressMs = 180;
    rocket.deniedMs = 560;
    this.drawButton(rocket);
  }

  /** Starts the launch animation. The caller removes both physical colliders. */
  launch(id: string): void {
    const rocket = this.rockets.get(id);
    if (!rocket || rocket.launched) return;
    rocket.launched = true;
    rocket.buttonPressMs = 190;
    rocket.signTitle.setText('LAUNCHED!').setColor('#a9f5c2');
    rocket.signSubtitle.setText('BON VOYAGE');
    this.drawButton(rocket);
    this.scene.tweens.add({
      targets: rocket.rocketContainer,
      y: rocket.definition.y - 1120,
      alpha: 0,
      scaleX: 0.88,
      scaleY: 0.88,
      angle: -3,
      duration: this.reducedMotion ? 480 : 1750,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        rocket.visualFinished = true;
        rocket.flameGraphics.clear();
        rocket.rocketContainer.destroy(true);
      },
    });
  }

  clear(): void {
    for (const rocket of this.rockets.values()) {
      this.scene.tweens.killTweensOf(rocket.rocketContainer);
      this.scene.tweens.killTweensOf(rocket.buttonContainer);
      this.scene.tweens.killTweensOf(rocket.signContainer);
      rocket.rocketContainer.destroy(true);
      rocket.buttonContainer.destroy(true);
      rocket.signContainer.destroy(true);
    }
    this.rockets.clear();
  }

  destroy(): void {
    this.clear();
  }

  private create(definition: RocketDefinition): void {
    const rocketGraphics = this.scene.add.graphics();
    const flameGraphics = this.scene.add.graphics();
    this.drawRocketBody(rocketGraphics);
    const rocketContainer = this.scene.add.container(definition.x, definition.y + 29, [flameGraphics, rocketGraphics])
      .setDepth(7.5);

    const buttonGraphics = this.scene.add.graphics();
    const buttonContainer = this.scene.add.container(definition.button.x, definition.button.y, [buttonGraphics])
      .setDepth(8);

    const defaultSign = {
      x: (definition.x + definition.button.x) / 2,
      y: Math.min(definition.y - 202, definition.button.y - 92),
    };
    const signPosition = definition.sign ?? defaultSign;
    const signGraphics = this.scene.add.graphics();
    const signTitle = this.scene.add.text(10, -8, `He × ${definition.requiredHelium}`, {
      fontFamily: 'Arial, sans-serif', fontSize: '15px', fontStyle: 'bold',
      color: '#ffffff', stroke: '#1b2b3d', strokeThickness: 2, align: 'center',
    }).setOrigin(0.5).setDepth(8.2);
    const signSubtitle = this.scene.add.text(10, 10, 'TO LAUNCH', {
      fontFamily: 'Arial, sans-serif', fontSize: '8px', fontStyle: 'bold',
      color: '#b7e9f9', letterSpacing: 1, align: 'center',
    }).setOrigin(0.5).setDepth(8.2);
    const signContainer = this.scene.add.container(signPosition.x, signPosition.y, [signGraphics, signTitle, signSubtitle])
      .setDepth(8.1);

    const record: RocketVisualRecord = {
      definition,
      rocketContainer,
      rocketGraphics,
      flameGraphics,
      buttonContainer,
      buttonGraphics,
      signContainer,
      signGraphics,
      signTitle,
      signSubtitle,
      elapsedMs: 0,
      buttonPressMs: 0,
      deniedMs: 0,
      launched: false,
      visualFinished: false,
    };
    this.drawButton(record);
    this.drawSign(record);
    this.rockets.set(definition.id, record);
  }

  private drawRocketBody(graphics: Phaser.GameObjects.Graphics): void {
    const g = graphics;
    const hull = [
      { x: 0, y: -174 }, { x: 17, y: -153 }, { x: 24, y: -132 },
      { x: 24, y: -48 }, { x: 18, y: -25 }, { x: -18, y: -25 },
      { x: -24, y: -48 }, { x: -24, y: -132 }, { x: -17, y: -153 },
    ];
    const leftFin = [
      { x: -19, y: -69 }, { x: -39, y: -29 }, { x: -15, y: -34 }, { x: -8, y: -58 },
    ];
    const rightFin = [
      { x: 19, y: -69 }, { x: 39, y: -29 }, { x: 15, y: -34 }, { x: 8, y: -58 },
    ];
    g.fillStyle(0x26394f, 1).fillPoints(leftFin, true, true).fillPoints(rightFin, true, true);
    g.fillStyle(0xfaf5eb, 1).fillPoints(hull, true, true);
    this.strokePolygon(g, hull, 0x23364b, 3);
    this.strokePolygon(g, leftFin, 0x23364b, 2.5);
    this.strokePolygon(g, rightFin, 0x23364b, 2.5);

    // Bright coral nose and small matching side panels give it a messenger-emoji feel.
    const nose = [
      { x: 0, y: -174 }, { x: 17, y: -153 }, { x: 24, y: -132 },
      { x: -24, y: -132 }, { x: -17, y: -153 },
    ];
    g.fillStyle(0xff536c, 1).fillPoints(nose, true, true);
    this.strokePolygon(g, nose, 0x23364b, 2.4);
    g.fillStyle(0xe8405b, 1).fillPoints([
      { x: -24, y: -69 }, { x: -39, y: -29 }, { x: -15, y: -34 }, { x: -14, y: -59 },
    ], true, true);
    g.fillStyle(0xe8405b, 1).fillPoints([
      { x: 24, y: -69 }, { x: 39, y: -29 }, { x: 15, y: -34 }, { x: 14, y: -59 },
    ], true, true);

    // Blue porthole, glossy highlight and cheerful turquoise body stripes.
    g.fillStyle(0x23364b, 1).fillCircle(0, -104, 13);
    g.fillStyle(0x55c9ef, 1).fillCircle(0, -104, 9.5);
    g.fillStyle(0xdff9ff, 0.92).fillCircle(-3.2, -108, 3.2);
    g.fillStyle(0x58c6df, 1).fillRect(-20, -76, 40, 7);
    g.fillStyle(0xff6a78, 1).fillRect(-21, -64, 42, 5);
    g.fillStyle(0x23364b, 1).fillRect(-13, -28, 26, 7);
    g.fillStyle(0x536d82, 1).fillRect(-8, -23, 16, 5);
    g.fillStyle(0xffffff, 0.72).fillPoints([
      { x: -15, y: -142 }, { x: -10, y: -156 }, { x: -5, y: -162 },
      { x: -8, y: -145 },
    ], true, true);
  }

  private drawExhaust(rocket: RocketVisualRecord): void {
    const g = rocket.flameGraphics;
    g.clear();
    const pulse = 0.78 + (Math.sin(rocket.elapsedMs * 0.035) + 1) * 0.11;
    const length = 25 + pulse * 17;
    g.fillStyle(0xff7048, 0.96).fillPoints([
      { x: -15, y: -25 }, { x: 15, y: -25 }, { x: 12, y: -9 },
      { x: 5, y: length - 26 }, { x: 0, y: length - 20 },
      { x: -7, y: length - 27 }, { x: -12, y: -9 },
    ], true, true);
    g.fillStyle(0xffd15e, 0.98).fillPoints([
      { x: -8, y: -24 }, { x: 8, y: -24 }, { x: 6, y: -8 },
      { x: 1, y: length - 30 }, { x: -4, y: length - 23 }, { x: -7, y: -8 },
    ], true, true);
  }

  private drawButton(rocket: RocketVisualRecord): void {
    const g = rocket.buttonGraphics;
    g.clear();
    const press = rocket.buttonPressMs > 0 ? Math.min(1, rocket.buttonPressMs / 180) : 0;
    const capY = press * 3.2;
    const statusColor = rocket.launched ? 0x63d88f : rocket.deniedMs > 0 ? 0xffc15a : 0xff5663;

    g.fillStyle(0x0b1522, 0.24).fillEllipse(0, 37, 76, 10);
    g.fillStyle(0x192a3d, 1).fillRect(-31, 8, 62, 28);
    g.fillStyle(0x4d6379, 1).fillRect(-28, 9, 56, 23);
    g.lineStyle(2, 0x172639, 1).strokeRect(-28, 9, 56, 23);
    g.fillStyle(0x9baebc, 1).fillRect(-23, 12, 46, 3);
    g.fillStyle(0x273b50, 1).fillRect(-22, 18, 44, 11);
    g.fillStyle(0x202c3b, 1).fillRect(-20, -1 + capY, 40, 15);
    g.fillStyle(statusColor, 1).fillRect(-18, capY, 36, 12);
    g.lineStyle(1.6, 0x6a2330, 1).strokeRect(-18, capY, 36, 12);
    g.fillStyle(0xffffff, 0.28).fillRect(-13, 1 + capY, 17, 2);
    g.fillStyle(0x111d2a, 1).fillCircle(0, 25, 3.2);
    g.fillStyle(statusColor, 1).fillCircle(0, 25, 1.8);
  }

  private drawSign(rocket: RocketVisualRecord): void {
    const g = rocket.signGraphics;
    g.clear();
    g.fillStyle(0x101d2b, 0.26).fillRect(-57, -22, 114, 50);
    g.fillStyle(0x263b50, 1).fillRect(-55, -26, 110, 50);
    g.lineStyle(2, 0x14263a, 1).strokeRect(-55, -26, 110, 50);
    g.fillStyle(0x3e6278, 1).fillRect(-51, -22, 102, 42);
    g.lineStyle(1, 0x85acc0, 0.65).strokeRect(-51, -22, 102, 42);
    g.fillStyle(0x66c7e9, 1).fillEllipse(-32, -1, 10, 14);
    g.fillStyle(0xdaf8ff, 0.9).fillEllipse(-34, -4, 3, 5);
    g.lineStyle(1.2, 0x9ccfdf, 0.9).lineBetween(-32, 6, -29, 13);
    g.fillStyle(0x9ccfdf, 1).fillCircle(-29, 13, 1.2);
  }

  private strokePolygon(
    graphics: Phaser.GameObjects.Graphics,
    points: Array<{ x: number; y: number }>,
    color: number,
    width: number,
  ): void {
    graphics.lineStyle(width, color, 1);
    for (let index = 0; index < points.length; index += 1) {
      const current = points[index];
      const next = points[(index + 1) % points.length];
      graphics.lineBetween(current.x, current.y, next.x, next.y);
    }
  }
}
