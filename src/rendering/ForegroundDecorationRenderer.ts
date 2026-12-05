import type Phaser from 'phaser';
import type { ForegroundDecorationDefinition } from '../level/LevelTypes';

/** Above world-space gameplay art (including the player and collectibles), below screen-space UI. */
export const FOREGROUND_DECORATION_DEPTH = 150;

interface DecorationRecord {
  root: Phaser.GameObjects.Container;
}

const BONE = 0xd8c9a8;
const BONE_LIGHT = 0xf2e5c7;
const BONE_SHADE = 0x8c795b;
const SOCKET = 0x302a24;

/** Renders visual-only foreground props. They never create Matter bodies or collision shapes. */
export class ForegroundDecorationRenderer {
  private readonly records: DecorationRecord[] = [];

  constructor(private readonly scene: Phaser.Scene) {}

  render(definitions: ForegroundDecorationDefinition[]): void {
    this.clear();
    for (const definition of definitions) this.records.push(this.create(definition));
  }

  clear(): void {
    for (const record of this.records) record.root.destroy(true);
    this.records.length = 0;
  }

  destroy(): void {
    this.clear();
  }

  private create(definition: ForegroundDecorationDefinition): DecorationRecord {
    const defaultOpacity = definition.type === 'hazardSign' ? 0.94 : 1;
    const root = this.scene.add.container(definition.x, definition.y)
      .setDepth(FOREGROUND_DECORATION_DEPTH)
      .setScale(definition.scale ?? 1)
      .setAlpha(definition.opacity ?? defaultOpacity)
      .setAngle(definition.rotation ?? (definition.type === 'hazardSign' ? -7 : 0));

    switch (definition.type) {
      case 'fossilBall': this.drawFossilBall(root); break;
      case 'fossilDragon': this.drawFossilDragon(root); break;
      case 'hazardSign': this.drawHazardSign(root); break;
    }

    return { root };
  }

  private drawFossilBall(root: Phaser.GameObjects.Container): void {
    const skull = this.scene.add.graphics();

    // Oversized, solid cranium: the two deep sockets and separate jaw make it
    // read as a fossil skull rather than a ball with a decorative outline.
    skull.fillStyle(BONE, 1).fillCircle(0, -14, 43);
    skull.fillStyle(BONE, 1).fillTriangle(-34, 3, 34, 3, 0, 43);
    skull.lineStyle(4.5, BONE_SHADE, 1).strokeCircle(0, -14, 43);
    skull.lineStyle(3.2, BONE_LIGHT, 1)
      .lineBetween(-34, -22, -24, -31)
      .lineBetween(-24, -31, -10, -34)
      .lineBetween(10, -34, 24, -31)
      .lineBetween(24, -31, 34, -22);

    // Two oversized empty eye sockets, each with a thick ivory orbital rim.
    skull.fillStyle(SOCKET, 1).fillEllipse(-16, -12, 24, 29).fillEllipse(16, -12, 24, 29);
    skull.lineStyle(3, BONE_LIGHT, 1)
      .strokeEllipse(-16, -12, 27, 32)
      .strokeEllipse(16, -12, 27, 32);
    skull.fillStyle(SOCKET, 1).fillTriangle(-6, 8, 6, 8, 0, 21);

    // Cheek bones and a clearly separated lower jaw with four little teeth.
    this.drawBone(skull, -30, 5, -23, 16, 5.2);
    this.drawBone(skull, 30, 5, 23, 16, 5.2);
    this.drawBone(skull, -23, 29, -13, 37, 5.5);
    this.drawBone(skull, -13, 37, 0, 40, 5.5);
    this.drawBone(skull, 0, 40, 13, 37, 5.5);
    this.drawBone(skull, 13, 37, 23, 29, 5.5);
    skull.lineStyle(2.6, BONE_LIGHT, 1)
      .lineBetween(-15, 24, -15, 32)
      .lineBetween(-5, 27, -5, 35)
      .lineBetween(5, 27, 5, 35)
      .lineBetween(15, 24, 15, 32);

    // Tiny, comically undersized arm bones grow directly from the skull.
    this.drawBone(skull, -36, 8, -49, 18, 5.5);
    this.drawBone(skull, -49, 18, -52, 29, 4.5);
    this.drawBone(skull, 36, 8, 48, 17, 5.5);
    this.drawBone(skull, 48, 17, 53, 27, 4.5);
    skull.fillStyle(BONE_LIGHT, 1)
      .fillCircle(-54, 31, 4)
      .fillCircle(55, 29, 4);

    // Two very short legs and little three-pronged fossil feet.
    this.drawBone(skull, -12, 42, -17, 53, 5.5);
    this.drawBone(skull, 12, 42, 17, 53, 5.5);
    this.drawBone(skull, -17, 53, -25, 57, 4);
    this.drawBone(skull, -17, 53, -12, 60, 3.2);
    this.drawBone(skull, 17, 53, 25, 57, 4);
    this.drawBone(skull, 17, 53, 12, 60, 3.2);

    // A few cracks keep the skull looking excavated without weakening its shape.
    skull.lineStyle(1.8, BONE_SHADE, 0.9)
      .lineBetween(-28, -42, -20, -35)
      .lineBetween(-20, -35, -22, -27)
      .lineBetween(29, -40, 22, -33)
      .lineBetween(22, -33, 24, -26);
    root.add(skull);
  }

  private drawFossilDragon(root: Phaser.GameObjects.Container): void {
    // Open skeletal wings: only bones and joints, with no translucent membrane.
    const wings = this.scene.add.graphics();
    this.drawBone(wings, -48, -1, -82, -31, 8);
    this.drawBone(wings, -82, -31, -123, -70, 6.5);
    this.drawBone(wings, -123, -70, -163, -62, 5.5);
    this.drawBone(wings, -123, -70, -155, -24, 5.2);
    this.drawBone(wings, -155, -24, -119, 8, 4.8);
    this.drawBone(wings, -82, -31, -91, 13, 5.2);
    this.drawBone(wings, -91, 13, -119, 8, 4.5);
    this.drawBone(wings, 48, -1, 82, -31, 8);
    this.drawBone(wings, 82, -31, 123, -70, 6.5);
    this.drawBone(wings, 123, -70, 163, -62, 5.5);
    this.drawBone(wings, 123, -70, 155, -24, 5.2);
    this.drawBone(wings, 155, -24, 119, 8, 4.8);
    this.drawBone(wings, 82, -31, 91, 13, 5.2);
    this.drawBone(wings, 91, 13, 119, 8, 4.5);
    root.add(wings);

    // A caterpillar-like backbone made from separate, substantial vertebrae.
    const spine = this.scene.add.graphics();
    this.drawBone(spine, -123, 25, -102, 18, 5.5);
    this.drawBone(spine, -102, 18, -78, 13, 5.5);
    this.drawBone(spine, -78, 13, -53, 11, 5.5);
    this.drawBone(spine, -53, 11, -28, 9, 5.5);
    this.drawBone(spine, -28, 9, -3, 6, 5.5);
    this.drawBone(spine, -3, 6, 22, 2, 5.5);
    this.drawBone(spine, 22, 2, 46, -3, 5.5);
    this.drawBone(spine, 46, -3, 69, -8, 5.2);

    const vertebrae = [
      [-115, 22, 7.5], [-96, 17, 8], [-76, 13, 8.5], [-55, 11, 9],
      [-33, 9, 9], [-11, 5, 9], [11, 3, 8.8], [33, -1, 8], [54, -5, 7.2], [73, -9, 6.2],
    ] as const;
    for (const [x, y, radius] of vertebrae) {
      spine.fillStyle(BONE, 1).fillEllipse(x, y, radius * 2, radius * 1.55);
      spine.lineStyle(1.8, BONE_SHADE, 1).strokeEllipse(x, y, radius * 2, radius * 1.55);
      spine.fillStyle(BONE_LIGHT, 1).fillCircle(x - 1.5, y - 1.5, 2.2);
    }

    // Short paired ribs, each visibly made from bone segments and joints.
    const ribStarts: Array<[number, number]> = [[-70, 12], [-43, 10], [-16, 5], [11, 2], [38, -2]];
    for (const [x, y] of ribStarts) {
      this.drawBone(spine, x, y, x - 7, y - 19, 3.8);
      this.drawBone(spine, x - 7, y - 19, x + 3, y - 27, 3.2);
      this.drawBone(spine, x, y, x - 6, y + 18, 3.8);
      this.drawBone(spine, x - 6, y + 18, x + 5, y + 25, 3.2);
    }

    // The tail tapers into a few small vertebrae rather than a solid point.
    this.drawBone(spine, -123, 25, -145, 34, 4.5);
    this.drawBone(spine, -145, 34, -164, 31, 3.8);
    spine.fillStyle(BONE, 1).fillCircle(-145, 34, 4.5).fillCircle(-164, 31, 3.5);
    spine.fillStyle(BONE_LIGHT, 1).fillTriangle(-177, 27, -166, 29, -175, 19);

    // Two tiny pairs of legs hang beneath the segmented body.
    for (const [hipX, hipY] of [[-47, 12], [34, -2]] as const) {
      this.drawBone(spine, hipX, hipY + 2, hipX - 3, hipY + 17, 5.2);
      this.drawBone(spine, hipX - 3, hipY + 17, hipX - 12, hipY + 25, 4.2);
      this.drawBone(spine, hipX - 12, hipY + 25, hipX - 17, hipY + 22, 2.7);
      this.drawBone(spine, hipX - 3, hipY + 17, hipX + 3, hipY + 26, 3.1);
    }
    root.add(spine);

    // A large, unmistakable dragon skull with two eye sockets, nostrils, teeth,
    // and a pair of small fossil horns.
    const skull = this.scene.add.graphics();
    skull.fillStyle(BONE, 1).fillEllipse(95, -14, 49, 39);
    skull.fillStyle(BONE, 1).fillEllipse(119, -4, 25, 18);
    skull.lineStyle(3.8, BONE_SHADE, 1)
      .strokeEllipse(95, -14, 49, 39)
      .strokeEllipse(119, -4, 25, 18);
    skull.fillStyle(SOCKET, 1).fillEllipse(87, -20, 12, 15).fillEllipse(105, -18, 10, 13);
    skull.lineStyle(2.1, BONE_LIGHT, 1)
      .strokeEllipse(87, -20, 14, 17)
      .strokeEllipse(105, -18, 12, 15);
    skull.fillStyle(SOCKET, 1).fillTriangle(123, -8, 132, -7, 128, -1);
    this.drawBone(skull, 80, -31, 70, -45, 4.8);
    this.drawBone(skull, 70, -45, 63, -45, 3.6);
    this.drawBone(skull, 101, -32, 106, -47, 4.8);
    this.drawBone(skull, 106, -47, 113, -50, 3.6);
    skull.lineStyle(2.4, BONE_LIGHT, 1)
      .lineBetween(111, 1, 111, 8)
      .lineBetween(119, 2, 119, 9)
      .lineBetween(127, 2, 127, 8);
    root.add(skull);
  }

  /** Draws a rounded, shaded bone shaft with visible knobby joints at both ends. */
  private drawBone(
    graphics: Phaser.GameObjects.Graphics,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    width: number,
  ): void {
    graphics.lineStyle(width + 2.2, BONE_SHADE, 1).lineBetween(x1, y1, x2, y2);
    graphics.lineStyle(Math.max(2, width * 0.58), BONE_LIGHT, 1).lineBetween(x1, y1, x2, y2);
    graphics.fillStyle(BONE, 1)
      .fillCircle(x1, y1, width * 0.62)
      .fillCircle(x2, y2, width * 0.62);
    graphics.fillStyle(BONE_LIGHT, 1)
      .fillCircle(x1 - 0.8, y1 - 0.8, width * 0.28)
      .fillCircle(x2 - 0.8, y2 - 0.8, width * 0.28);
  }

  private drawHazardSign(root: Phaser.GameObjects.Container): void {
    const pole = this.scene.add.graphics();
    pole.fillStyle(0x6a4830, 1).fillRoundedRect(-4, -113, 8, 113, 3);
    pole.fillStyle(0xb58a5d, 0.82).fillRoundedRect(-1.5, -108, 2, 97, 1);
    pole.lineStyle(2, 0x4d382b, 0.94).lineBetween(-13, -5, 13, -5);
    pole.fillStyle(0x4b382d, 0.92).fillTriangle(-18, 0, 18, 0, 0, -17);
    root.add(pole);

    const sign = this.scene.add.graphics();
    sign.fillStyle(0x493d2d, 0.98).fillTriangle(0, -190, -52, -101, 52, -101);
    sign.fillStyle(0xe0b44e, 1).fillTriangle(0, -181, -43, -108, 43, -108);
    sign.lineStyle(2, 0xf2d88e, 0.86).beginPath()
      .moveTo(0, -178)
      .lineTo(-40, -110)
      .lineTo(40, -110)
      .closePath()
      .strokePath();
    sign.lineStyle(7, 0x463a2b, 0.98).lineBetween(0, -159, 0, -132);
    sign.fillStyle(0x463a2b, 1).fillCircle(0, -121, 4.2);
    sign.fillStyle(0xf4d078, 0.52).fillCircle(-19, -158, 3.5).fillCircle(19, -116, 2.6);
    sign.lineStyle(1.6, 0xb27f37, 0.75).lineBetween(-24, -127, -18, -119);
    root.add(sign);

    const weathering = this.scene.add.graphics();
    weathering.lineStyle(1.6, 0x5a4932, 0.76)
      .lineBetween(-29, -106, -17, -116)
      .lineBetween(21, -161, 30, -151)
      .lineBetween(-3, -96, 7, -91);
    weathering.fillStyle(0x6f5735, 0.72).fillCircle(-31, -151, 2).fillCircle(27, -174, 1.7);
    root.add(weathering);
  }
}
