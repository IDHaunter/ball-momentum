import type Phaser from 'phaser';
import { toPhaserPoints } from './PhaserPoints';
import { BallRenderer } from './BallRenderer';
import { DEFAULT_BALL_SKIN, type BallSkin } from '../player/BallSkin';
import type { RocketDefinition } from '../level/LevelTypes';
import { ROCKET_DEFAULTS } from '../config/rocket.defaults';

interface RocketVisualRecord {
  definition: RocketDefinition;
  rocketContainer: Phaser.GameObjects.Container;
  rocketGraphics: Phaser.GameObjects.Graphics;
  passengerBall: BallRenderer;
  windowGlassGraphics: Phaser.GameObjects.Graphics;
  flameGraphics: Phaser.GameObjects.Graphics;
  heliumCostText: Phaser.GameObjects.Text;
  buttonContainer: Phaser.GameObjects.Container;
  buttonGraphics: Phaser.GameObjects.Graphics;
  heliumSignContainer: Phaser.GameObjects.Container;
  elapsedMs: number;
  buttonPressMs: number;
  deniedMs: number;
  launched: boolean;
  visualFinished: boolean;
}

/** Draws a detailed helium rocket, its expressive passenger and rounded launch control. */
const BUTTON_GROUND_INSET_PX = 2;
const ROCKET_PASSENGER_SCALE = 1;
const ROCKET_PASSENGER_X = 0;
const ROCKET_PASSENGER_Y = -106;

export class RocketRenderer {
  private readonly rockets = new Map<string, RocketVisualRecord>();
  private reducedMotion = false;
  private passengerBallSkin: BallSkin = DEFAULT_BALL_SKIN;
  private passengerBallRadiusPx = 18;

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
      if (!rocket.launched) {
        this.drawButton(rocket);
        rocket.passengerBall.update(
          ROCKET_PASSENGER_X, ROCKET_PASSENGER_Y, 0,
          ROCKET_PASSENGER_SCALE, ROCKET_PASSENGER_SCALE, safeDelta / 1000, 0,
        );
      }
      if (rocket.launched && !rocket.visualFinished) this.drawExhaust(rocket);
    }
  }

  setReducedMotion(enabled: boolean): void {
    this.reducedMotion = enabled;
  }

  /** Keeps the cockpit passenger identical to the currently selected player ball. */
  setPassengerBallAppearance(skin: BallSkin, radiusPx: number): void {
    const safeRadius = Number.isFinite(radiusPx) ? Math.max(4, radiusPx) : 18;
    if (this.passengerBallSkin === skin && this.passengerBallRadiusPx === safeRadius) return;
    this.passengerBallSkin = skin;
    this.passengerBallRadiusPx = safeRadius;
    for (const rocket of this.rockets.values()) {
      rocket.passengerBall.destroy();
      rocket.passengerBall = this.createPassengerBall(rocket.rocketContainer);
    }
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
      rocket.rocketContainer.destroy(true);
      rocket.buttonContainer.destroy(true);
      rocket.heliumSignContainer.destroy(true);
    }
    this.rockets.clear();
  }

  destroy(): void {
    this.clear();
  }

  private create(definition: RocketDefinition): void {
    const rocketGraphics = this.scene.add.graphics();
    const windowGlassGraphics = this.scene.add.graphics();
    const flameGraphics = this.scene.add.graphics();
    this.drawRocketBody(rocketGraphics);
    this.drawWindowGlass(windowGlassGraphics);

    const heliumCostText = this.scene.add.text(5, -52, `×${definition.requiredHelium}`, {
      fontFamily: 'Arial, sans-serif',
      fontSize: '10px',
      fontStyle: 'bold',
      color: '#ffffff',
      stroke: '#183044',
      strokeThickness: 2,
      align: 'center',
    }).setOrigin(0.5);
    const rocketContainer = this.scene.add.container(
      definition.x,
      definition.y + 29,
      [flameGraphics, rocketGraphics, windowGlassGraphics, heliumCostText],
    ).setDepth(7.5);
    const passengerBall = this.createPassengerBall(rocketContainer);

    const buttonGraphics = this.scene.add.graphics();
    const buttonContainer = this.scene.add.container(
      definition.button.x, definition.button.y + BUTTON_GROUND_INSET_PX, [buttonGraphics],
    )
      .setDepth(8);

    // By default, put the sign on the side of the button opposite the rocket.
    // Explicit JSON coordinates use the sign's stake-to-ground point as the anchor.
    const signPosition = definition.heliumSign ?? {
      x: definition.button.x + (definition.button.x <= definition.x ? -82 : 82),
      y: definition.button.y + ROCKET_DEFAULTS.buttonHeightPx,
      angle: -4,
    };
    const heliumSignGraphics = this.scene.add.graphics();
    const signCostText = this.drawHeliumSign(heliumSignGraphics, definition.requiredHelium);
    const heliumSignContainer = this.scene.add.container(signPosition.x, signPosition.y, [heliumSignGraphics, signCostText])
      .setRotation(((signPosition.angle ?? -4) * Math.PI) / 180)
      .setDepth(8.2);

    const record: RocketVisualRecord = {
      definition,
      rocketContainer,
      rocketGraphics,
      passengerBall,
      windowGlassGraphics,
      flameGraphics,
      heliumCostText,
      buttonContainer,
      buttonGraphics,
      heliumSignContainer,
      elapsedMs: 0,
      buttonPressMs: 0,
      deniedMs: 0,
      launched: false,
      visualFinished: false,
    };
    this.drawButton(record);
    this.rockets.set(definition.id, record);
  }

  private drawRocketBody(graphics: Phaser.GameObjects.Graphics): void {
    const g = graphics;
    const hull = [
      { x: 0, y: -176 }, { x: 17, y: -154 }, { x: 25, y: -132 },
      { x: 25, y: -48 }, { x: 18, y: -25 }, { x: -18, y: -25 },
      { x: -25, y: -48 }, { x: -25, y: -132 }, { x: -17, y: -154 },
    ];
    const leftFin = [
      { x: -20, y: -70 }, { x: -42, y: -29 }, { x: -16, y: -34 }, { x: -9, y: -59 },
    ];
    const rightFin = [
      { x: 20, y: -70 }, { x: 42, y: -29 }, { x: 16, y: -34 }, { x: 9, y: -59 },
    ];

    // Soft shadow and two-tone fins make the rocket feel rounded rather than stamped from flat metal.
    g.fillStyle(0x142536, 0.22).fillEllipse(1, -28, 73, 13);
    g.fillStyle(0x172b3d, 1).fillPoints(toPhaserPoints(leftFin), true, true).fillPoints(toPhaserPoints(rightFin), true, true);
    g.fillStyle(0xe84f62, 1).fillPoints(toPhaserPoints([
      { x: -30, y: -49 }, { x: -42, y: -29 }, { x: -16, y: -34 }, { x: -20, y: -59 },
    ]), true, true);
    g.fillStyle(0xe84f62, 1).fillPoints(toPhaserPoints([
      { x: 30, y: -49 }, { x: 42, y: -29 }, { x: 16, y: -34 }, { x: 20, y: -59 },
    ]), true, true);
    g.fillStyle(0xfaf5eb, 1).fillPoints(toPhaserPoints(hull), true, true);
    this.strokePolygon(g, hull, 0x23364b, 3);
    this.strokePolygon(g, leftFin, 0x23364b, 2.5);
    this.strokePolygon(g, rightFin, 0x23364b, 2.5);

    // Coral nose cone with a soft highlight and a tiny signal beacon.
    const nose = [
      { x: 0, y: -176 }, { x: 17, y: -154 }, { x: 25, y: -132 },
      { x: -25, y: -132 }, { x: -17, y: -154 },
    ];
    g.fillStyle(0xff536c, 1).fillPoints(toPhaserPoints(nose), true, true);
    this.strokePolygon(g, nose, 0x23364b, 2.4);
    g.fillStyle(0xffd5d7, 0.88).fillEllipse(-5, -157, 8, 17);
    g.fillStyle(0xfff1bc, 1).fillCircle(0, -170, 3.2);

    // Oversized cockpit: the player's full-size ball sits inside this padded cabin.
    g.fillStyle(0x1e3448, 1).fillEllipse(0, -106, 56, 70);
    g.fillStyle(0x71899a, 1).fillEllipse(0, -106, 52, 66);
    g.fillStyle(0x16394f, 1).fillEllipse(0, -106, 47, 61);
    g.fillStyle(0x68c8e5, 0.24).fillEllipse(0, -106, 44, 58);
    g.lineStyle(1.1, 0xcdeff5, 0.7).strokeEllipse(0, -106, 47, 61);
    for (const y of [-81, -72]) {
      g.fillStyle(0x314d60, 1).fillCircle(-20, y, 1.7);
      g.fillStyle(0xe2edf0, 0.9).fillCircle(-20.45, y - 0.45, 0.65);
      g.fillStyle(0x314d60, 1).fillCircle(20, y, 1.7);
      g.fillStyle(0xe2edf0, 0.9).fillCircle(19.55, y - 0.45, 0.65);
    }

    // Turquoise belly stripe and coral accent are recessed into the shell below the cockpit.
    g.fillStyle(0x3c9eb5, 1).fillRect(-20, -76, 40, 6);
    g.fillStyle(0x83deea, 1).fillRect(-18, -75, 36, 1.5);
    g.fillStyle(0xff6a78, 1).fillRect(-21, -65, 42, 5);
    g.fillStyle(0xffc2bd, 0.8).fillRect(-17, -64, 34, 1.2);

    // The helium requirement is an integrated instrument badge on the rocket itself.
    g.fillStyle(0x1d3043, 1).fillEllipse(0, -48, 47, 19);
    g.fillStyle(0x426f83, 1).fillEllipse(0, -49, 42, 15);
    g.lineStyle(1, 0xa8d8e4, 0.82).strokeEllipse(0, -49, 42, 15);
    g.fillStyle(0x7bd8eb, 1).fillEllipse(-13, -50, 6, 8);
    g.fillStyle(0xe8fcff, 0.95).fillEllipse(-14.2, -52, 2, 3);
    g.fillStyle(0x7bd8eb, 1).fillPoints(toPhaserPoints([
      { x: -16, y: -46 }, { x: -10, y: -46 }, { x: -13, y: -42 },
    ]), true, true);
    g.lineStyle(1, 0xd8f7fb, 0.8).lineBetween(-13, -42, -12, -40);

    // Engine collar, vent slots and small fasteners add readable mechanical detail.
    g.fillStyle(0x23364b, 1).fillEllipse(0, -27, 35, 10);
    g.fillStyle(0x7e91a0, 1).fillEllipse(0, -28, 26, 6);
    g.fillStyle(0x26394d, 1).fillRect(-13, -24, 26, 5);
    g.fillStyle(0x526d82, 1).fillRect(-8, -20, 16, 3);
    for (const x of [-15, 15]) {
      g.fillStyle(0x344c61, 1).fillCircle(x, -60, 1.7);
      g.fillStyle(0xf3f6e9, 0.88).fillCircle(x - 0.4, -60.5, 0.65);
    }
    g.fillStyle(0xffffff, 0.7).fillPoints(toPhaserPoints([
      { x: -19, y: -141 }, { x: -12, y: -157 }, { x: -7, y: -163 },
      { x: -10, y: -145 },
    ]), true, true);

  }

  private createPassengerBall(rocketContainer: Phaser.GameObjects.Container): BallRenderer {
    const passenger = new BallRenderer(this.scene, this.passengerBallRadiusPx, this.passengerBallSkin);
    // Insert between the opaque hull and the translucent glass overlay.
    passenger.attachTo(rocketContainer, 2);
    passenger.update(
      ROCKET_PASSENGER_X, ROCKET_PASSENGER_Y, 0,
      ROCKET_PASSENGER_SCALE, ROCKET_PASSENGER_SCALE, 0, 0,
    );
    return passenger;
  }

  private drawWindowGlass(graphics: Phaser.GameObjects.Graphics): void {
    const g = graphics;
    g.clear();
    // A broad, nearly clear dome lets the complete player-ball face read through it.
    g.fillStyle(0x9eeaff, 0.075).fillEllipse(0, -106, 46, 60);
    g.lineStyle(2, 0xd9fbff, 0.86).strokeEllipse(0, -106, 52, 66);
    g.lineStyle(1, 0x4ca6c5, 0.4).strokeEllipse(0, -106, 47, 61);
    g.fillStyle(0xffffff, 0.45).fillEllipse(-14, -126, 5.2, 14);
    g.fillStyle(0xffffff, 0.28).fillEllipse(-8.5, -131, 2.6, 5.5);
    g.lineStyle(1.4, 0xf1ffff, 0.62).lineBetween(13, -127, 18, -119);
    g.lineStyle(1.1, 0x4ca6c5, 0.36).lineBetween(21, -103, 18, -93);
  }

  private drawExhaust(rocket: RocketVisualRecord): void {
    const g = rocket.flameGraphics;
    g.clear();
    const pulse = 0.78 + (Math.sin(rocket.elapsedMs * 0.035) + 1) * 0.11;
    const length = 25 + pulse * 17;
    g.fillStyle(0xff7048, 0.96).fillPoints(toPhaserPoints([
      { x: -15, y: -25 }, { x: 15, y: -25 }, { x: 12, y: -9 },
      { x: 5, y: length - 26 }, { x: 0, y: length - 20 },
      { x: -7, y: length - 27 }, { x: -12, y: -9 },
    ]), true, true);
    g.fillStyle(0xffd15e, 0.98).fillPoints(toPhaserPoints([
      { x: -8, y: -24 }, { x: 8, y: -24 }, { x: 6, y: -8 },
      { x: 1, y: length - 30 }, { x: -4, y: length - 23 }, { x: -7, y: -8 },
    ]), true, true);
  }

  /** Draws a lightly tilted planted sign showing the helium balloon launch cost. */
  private drawHeliumSign(graphics: Phaser.GameObjects.Graphics, requiredHelium: number): Phaser.GameObjects.Text {
    const g = graphics;
    g.clear();

    // Soft ground shadow and a tapered wooden stake that visibly enters the sign board.
    g.fillStyle(0x101a24, 0.18).fillEllipse(0, -1.5, 38, 5);
    g.fillStyle(0x49301f, 1).fillPoints(toPhaserPoints([
      { x: -3, y: -56 }, { x: 3, y: -56 }, { x: 4, y: -5 }, { x: 0, y: 0 }, { x: -4, y: -5 },
    ]), true, true);
    g.fillStyle(0xb17a4c, 0.86).fillPoints(toPhaserPoints([
      { x: -1.2, y: -52 }, { x: 0.4, y: -52 }, { x: 1.1, y: -7 }, { x: -0.8, y: -5 },
    ]), true, true);

    // One slim timber rim and a single inset face replace the heavy stacked borders.
    g.fillStyle(0x8d6241, 1).fillRoundedRect(-34, -77, 68, 43, 4);
    g.lineStyle(1, 0x49301f, 0.95).strokeRoundedRect(-34, -77, 68, 43, 4);
    g.fillStyle(0x28485c, 1).fillRoundedRect(-31, -74, 62, 37, 3);
    g.lineStyle(0.65, 0x6da0af, 0.48).lineBetween(-27, -71.5, 27, -71.5);

    // A front-facing wooden cleat overlaps the lower frame and stake, visibly fastening them together.
    g.fillStyle(0x68452d, 1).fillRoundedRect(-7, -40, 14, 8, 2);
    g.lineStyle(0.8, 0x3c2a20, 0.95).strokeRoundedRect(-7, -40, 14, 8, 2);
    g.fillStyle(0xd0a06a, 0.9).fillCircle(-3.8, -36.2, 0.9);
    g.fillStyle(0xd0a06a, 0.9).fillCircle(3.8, -36.2, 0.9);

    // Clean balloon silhouette: no bright outer stroke, just gentle shading and a small highlight.
    g.fillStyle(0x398eae, 0.34).fillEllipse(-14, -54.8, 14.5, 17.5);
    g.fillStyle(0x72d5f0, 1).fillEllipse(-14.5, -56, 13.5, 16.5);
    g.fillStyle(0x9be8f8, 0.42).fillEllipse(-17.1, -56.2, 4.2, 8.5);
    g.fillStyle(0xeaffff, 0.72).fillEllipse(-17.5, -59.3, 2.8, 4.6);
    g.fillStyle(0x59bddb, 1).fillPoints(toPhaserPoints([
      { x: -17.5, y: -47.8 }, { x: -11.5, y: -47.8 }, { x: -14.5, y: -43.8 },
    ]), true, true);
    g.lineStyle(0.8, 0x9bcbd3, 0.78).lineBetween(-14.5, -43.8, -13.1, -39.5);

    const cost = this.scene.add.text(7, -55, `×${requiredHelium}`, {
      fontFamily: 'Arial, sans-serif',
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#ffffff',
      stroke: '#142b3a',
      strokeThickness: 2,
      align: 'center',
    }).setOrigin(0.5);
    return cost;
  }

  private drawButton(rocket: RocketVisualRecord): void {
    const g = rocket.buttonGraphics;
    g.clear();
    const press = rocket.buttonPressMs > 0 ? Math.min(1, rocket.buttonPressMs / 180) : 0;
    const capY = press * 3.2;
    const statusColor = rocket.launched ? 0x63d88f : rocket.deniedMs > 0 ? 0xffb84f : 0xff5367;

    // Brushed-metal oval plinth, echoing the pedestal and pivot of the level switches.
    g.fillStyle(0x0b1522, 0.16).fillEllipse(0, 35, 70, 4);
    // A short, flat mounting lip visually embeds the base into the ground.
    g.fillStyle(0x142436, 1).fillRoundedRect(-27, 30, 54, 6, 2);
    g.lineStyle(1, 0x0b1725, 0.95).strokeRoundedRect(-27, 30, 54, 6, 2);
    g.fillStyle(0x172638, 1).fillEllipse(0, 26, 67, 21);
    g.fillStyle(0x526b7a, 1).fillEllipse(0, 23, 62, 18);
    g.lineStyle(1.8, 0x17283a, 1).strokeEllipse(0, 23, 62, 18);
    g.fillStyle(0xa9bbc4, 1).fillEllipse(0, 20, 48, 10);
    g.lineStyle(1, 0x344754, 0.84).strokeEllipse(0, 20, 48, 10);
    for (const x of [-21, 21]) {
      g.fillStyle(0x26394d, 1).fillCircle(x, 24, 2.1);
      g.fillStyle(0xd5e2e7, 0.85).fillCircle(x - 0.55, 23.3, 0.7);
    }

    // Short stem and rounded mushroom cap; only the cap moves when pressed.
    g.fillStyle(0x182b3e, 1).fillEllipse(0, 15 + capY, 30, 22);
    g.fillStyle(0x334a60, 1).fillEllipse(0, 13 + capY, 25, 18);
    g.fillStyle(0x263445, 1).fillEllipse(0, capY + 6, 52, 23);
    g.fillStyle(statusColor, 1).fillEllipse(0, capY + 4, 47, 21);
    g.lineStyle(1.7, rocket.deniedMs > 0 ? 0x8b5425 : 0x742b3c, 1)
      .strokeEllipse(0, capY + 4, 47, 21);
    g.fillStyle(0xffffff, 0.31).fillEllipse(-5, capY - 1, 24, 5);
    g.fillStyle(0xffe6e8, 0.25).fillEllipse(-13, capY + 2, 7, 4);
    g.fillStyle(0x26394d, 1).fillCircle(0, 25, 3.2);
    g.fillStyle(statusColor, 1).fillCircle(0, 25, 1.8);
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
