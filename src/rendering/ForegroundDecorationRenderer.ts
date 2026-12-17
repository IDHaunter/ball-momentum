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
      case 'acidLeagueSignTall': this.drawAcidLeagueSign(root, 132); break;
      case 'acidLeagueSignShort': this.drawAcidLeagueSign(root, 74); break;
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

    // A little knight's sword is tucked into the right hand. The blade points
    // diagonally upward, while the grip finishes exactly at the bony hand.
    // Draw it before the arm so the hand and forearm sit naturally over the hilt.
    skull.fillStyle(0x9aa6ad, 1).fillTriangle(87, -24, 60, 10, 69, 16);
    skull.lineStyle(2.5, 0x4c5860, 1)
      .lineBetween(87, -24, 60, 10)
      .lineBetween(87, -24, 69, 16);
    skull.lineStyle(1.5, 0xe4e8e7, 0.96).lineBetween(82, -18, 64, 9);

    // A short bronze crossguard separates the blade from the wrapped grip.
    skull.lineStyle(6.6, 0x705235, 1).lineBetween(57, 10, 72, 19);
    skull.lineStyle(2.1, 0xd5b47a, 1).lineBetween(58, 9, 72, 18);
    skull.lineStyle(5.4, 0x59402f, 1).lineBetween(63, 15, 55, 29);
    skull.lineStyle(1.4, 0xc49a65, 1)
      .lineBetween(61, 18, 66, 21)
      .lineBetween(58, 23, 63, 26);
    skull.fillStyle(0x987344, 1).fillCircle(54, 30, 4.7);
    skull.fillStyle(0xe0c18a, 1).fillCircle(53, 29, 1.7);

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
    // Both wings sweep backward and upward, safely behind the dragon's head.
    // The nearer wing trails low; the far wing rises more vertically above the spine.
    const wings = this.scene.add.graphics();

    // Rear/near wing: a long backward sweep with a slightly ragged fossil outline.
    this.drawBone(wings, -48, -2, -78, -37, 7.6);
    this.drawBone(wings, -78, -37, -119, -91, 6.1);
    this.drawBone(wings, -119, -91, -165, -108, 5.0);
    this.drawBone(wings, -119, -91, -157, -64, 4.8);
    this.drawBone(wings, -157, -64, -126, -19, 4.4);
    this.drawBone(wings, -78, -37, -88, -78, 4.7);
    this.drawBone(wings, -88, -78, -126, -95, 4.1);

    // Far wing: lifted higher and tucked behind the middle of the backbone.
    // All wing tips stay to the left of the skull, leaving its face unobstructed.
    this.drawBone(wings, 12, -5, -2, -49, 6.8);
    this.drawBone(wings, -2, -49, -19, -104, 5.7);
    this.drawBone(wings, -19, -104, -55, -127, 4.7);
    this.drawBone(wings, -19, -104, -63, -88, 4.3);
    this.drawBone(wings, -63, -88, -45, -48, 3.9);
    this.drawBone(wings, -2, -49, -38, -81, 4.1);
    this.drawBone(wings, -38, -81, -45, -48, 3.7);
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

    // Dragon head facing right. The cranium and upper muzzle meet edge-to-edge,
    // while the lower mandible is drawn separately below with a visible gap.
    const skull = this.scene.add.graphics();
    skull.fillStyle(BONE, 1).fillEllipse(88, -20, 44, 38);
    skull.lineStyle(3.8, BONE_SHADE, 1).strokeEllipse(88, -20, 44, 38);

    // Compact upper muzzle is separated from the cranium; two slim bone bridges
    // connect the pieces without stacking their thick outlines on top of each other.
    skull.fillStyle(BONE, 1).fillEllipse(127, -14, 22, 12);
    skull.lineStyle(3.2, BONE_SHADE, 1).strokeEllipse(127, -14, 22, 12);
    this.drawBone(skull, 107, -17, 116, -17, 2.7);
    this.drawBone(skull, 108, -12, 116, -12, 2.4);

    // Two clear eye sockets sit fully inside the round cranium.
    skull.fillStyle(SOCKET, 1).fillEllipse(80, -23, 10, 14).fillEllipse(96, -22, 9, 13);
    skull.lineStyle(2.1, BONE_LIGHT, 1)
      .strokeEllipse(80, -23, 12, 16)
      .strokeEllipse(96, -22, 11, 15);
    skull.fillStyle(SOCKET, 1)
      .fillCircle(132, -17, 1.8)
      .fillCircle(132, -11, 1.6);

    // Small paired horns grow upward from the rear of the skull.
    this.drawBone(skull, 76, -36, 68, -49, 4.6);
    this.drawBone(skull, 68, -49, 62, -49, 3.5);
    this.drawBone(skull, 98, -36, 103, -49, 4.6);
    this.drawBone(skull, 103, -49, 110, -52, 3.5);

    // Tiny upper teeth point into the open mouth; they do not touch the mandible.
    skull.lineStyle(2.2, BONE_LIGHT, 1)
      .lineBetween(120, -8, 120, -4)
      .lineBetween(128, -8, 128, -4)
      .lineBetween(135, -8, 135, -5);

    // Separate U-shaped lower jaw. Its first point sits beyond the cranium edge,
    // and the whole jaw stays below the muzzle instead of crossing the face.
    this.drawBone(skull, 116, 0, 120, 6, 3.8);
    this.drawBone(skull, 120, 6, 135, 6, 3.8);
    this.drawBone(skull, 135, 6, 140, 0, 3.8);
    skull.lineStyle(2, BONE_LIGHT, 1)
      .lineBetween(123, 6, 123, 3)
      .lineBetween(132, 6, 132, 3);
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

  /** Draws the Acid League emblem on a sculpted, flag-like metal standard. */
  private drawAcidLeagueSign(root: Phaser.GameObjects.Container, postHeight: number): void {
    const sign = this.scene.add.graphics();
    const plateTop = -postHeight - 17;
    const plateBottom = plateTop + 73;
    const crownY = -postHeight + 13;

    // Soft ground shadow and a single flared casting replace the old stacked blocks.
    sign.fillStyle(0x071321, 0.3).fillEllipse(1, 4, 48, 10);
    sign.fillStyle(0x18272d, 1).beginPath()
      .moveTo(-5.5, -postHeight + 8)
      .lineTo(5.5, -postHeight + 8)
      .lineTo(7.5, -22)
      .lineTo(11, -14)
      .lineTo(18, -5)
      .lineTo(18, -1)
      .lineTo(-18, -1)
      .lineTo(-18, -5)
      .lineTo(-11, -14)
      .lineTo(-7.5, -22)
      .closePath()
      .fillPath();
    sign.lineStyle(1.7, 0x101d23, 1).beginPath()
      .moveTo(-5.5, -postHeight + 8)
      .lineTo(5.5, -postHeight + 8)
      .lineTo(7.5, -22)
      .lineTo(11, -14)
      .lineTo(18, -5)
      .lineTo(18, -1)
      .lineTo(-18, -1)
      .lineTo(-18, -5)
      .lineTo(-11, -14)
      .lineTo(-7.5, -22)
      .closePath()
      .strokePath();

    // Tapered steel facets give the mast a polished, cast-metal finish.
    sign.fillStyle(0x607a77, 1).beginPath()
      .moveTo(-4.7, -postHeight + 11)
      .lineTo(-1.9, -postHeight + 11)
      .lineTo(-2.2, -23)
      .lineTo(-10.5, -10)
      .lineTo(-15, -4)
      .lineTo(-17, -4)
      .lineTo(-10.8, -14)
      .lineTo(-7, -22)
      .closePath()
      .fillPath();
    sign.fillGradientStyle(0xd7e3d8, 0x6f8985, 0xa8beb4, 0x344e50, 1)
      .fillRoundedRect(-1.7, -postHeight + 12, 3.4, Math.max(12, postHeight - 37), 1.5);
    sign.fillStyle(0x263f43, 1).beginPath()
      .moveTo(2, -postHeight + 11)
      .lineTo(5.2, -postHeight + 11)
      .lineTo(7, -22)
      .lineTo(10.8, -14)
      .lineTo(16.5, -4)
      .lineTo(14.5, -4)
      .lineTo(5.8, -22)
      .lineTo(2.2, -23)
      .closePath()
      .fillPath();
    sign.lineStyle(1, 0xc1d1c5, 0.72).lineBetween(-4.2, -postHeight + 16, -7, -25);
    sign.lineStyle(1, 0x101f25, 0.62).lineBetween(4.5, -postHeight + 17, 7.5, -26);

    // A slim machined collar and twin gussets make the plaque feel mounted like a flag.
    const collarY = Math.round(-postHeight * 0.52);
    sign.fillStyle(0x25383d, 1).fillRoundedRect(-8.5, collarY - 3, 17, 6, 2);
    sign.fillGradientStyle(0x9cad9f, 0x3e5557, 0x6e8580, 0x263c40, 1)
      .fillRoundedRect(-6.5, collarY - 2, 13, 3, 1);
    sign.lineStyle(1, 0xb7c7ba, 0.8).lineBetween(-5.5, collarY - 1, 5.5, collarY - 1);

    sign.fillStyle(0x1b2e34, 1).fillTriangle(-34, plateBottom - 1, -6, plateBottom + 1, -8, plateBottom + 18);
    sign.fillStyle(0x6b8580, 1).fillTriangle(-31, plateBottom + 1, -9, plateBottom + 3, -9, plateBottom + 13);
    sign.fillStyle(0x1b2e34, 1).fillTriangle(34, plateBottom - 1, 6, plateBottom + 1, 8, plateBottom + 18);
    sign.fillStyle(0x6b8580, 1).fillTriangle(31, plateBottom + 1, 9, plateBottom + 3, 9, plateBottom + 13);

    // A low-profile cast foot has sloped shoulders, bevels, and real fixing bolts.
    sign.fillStyle(0x263b40, 1).beginPath()
      .moveTo(-18, -3)
      .lineTo(-16, -8)
      .lineTo(-10, -12)
      .lineTo(-7, -19)
      .lineTo(7, -19)
      .lineTo(10, -12)
      .lineTo(16, -8)
      .lineTo(18, -3)
      .closePath()
      .fillPath();
    sign.lineStyle(1.4, 0x9bada3, 0.86).beginPath()
      .moveTo(-16, -7)
      .lineTo(-10, -11)
      .lineTo(-7, -18)
      .lineTo(7, -18)
      .lineTo(10, -11)
      .lineTo(16, -7)
      .strokePath();
    sign.lineStyle(1.25, 0xb8c9bd, 0.76).lineBetween(-12, -5.5, 12, -5.5);
    for (const x of [-11, 11]) {
      sign.fillStyle(0x14252a, 1).fillCircle(x, -5, 2.4);
      sign.fillStyle(0xc3d1c4, 0.94).fillCircle(x - 0.65, -5.8, 0.85);
    }

    // The plaque stays unchanged: the crown, acid drops, bevel and rivets are familiar.
    sign.fillStyle(0x26373b, 1).fillRoundedRect(-49, plateTop, 98, 73, 6);
    sign.lineStyle(3, 0x18272c, 1).strokeRoundedRect(-49, plateTop, 98, 73, 6);
    sign.fillStyle(0x71817c, 1).fillRoundedRect(-44, plateTop + 5, 88, 63, 4);
    sign.lineStyle(2, 0xb5c2b9, 0.92).strokeRoundedRect(-44, plateTop + 5, 88, 63, 4);
    sign.lineStyle(1.2, 0x465b59, 0.8).strokeRoundedRect(-39, plateTop + 10, 78, 53, 3);

    for (const [x, y] of [[-37, plateTop + 14], [37, plateTop + 14], [-37, plateTop + 59], [37, plateTop + 59]] as const) {
      sign.fillStyle(0x33474a, 1).fillCircle(x, y, 3.2);
      sign.fillStyle(0xd0d8c8, 0.92).fillCircle(x - 0.8, y - 0.8, 1.15);
    }

    sign.fillStyle(0xa6e34e, 1).beginPath()
      .moveTo(-24, crownY + 7)
      .lineTo(-20, crownY - 13)
      .lineTo(-8, crownY - 3)
      .lineTo(0, crownY - 18)
      .lineTo(8, crownY - 3)
      .lineTo(20, crownY - 13)
      .lineTo(24, crownY + 7)
      .closePath()
      .fillPath();
    sign.lineStyle(2.7, 0x345b31, 1).beginPath()
      .moveTo(-24, crownY + 7)
      .lineTo(-20, crownY - 13)
      .lineTo(-8, crownY - 3)
      .lineTo(0, crownY - 18)
      .lineTo(8, crownY - 3)
      .lineTo(20, crownY - 13)
      .lineTo(24, crownY + 7)
      .closePath()
      .strokePath();
    sign.lineStyle(2, 0xddff8b, 0.95).lineBetween(-17, crownY + 3, 16, crownY + 3);

    for (const [x, width, height] of [[-13, 5, 8], [0, 6, 11], [13, 5, 8]] as const) {
      sign.fillStyle(0x9bdc43, 1).fillTriangle(x, crownY + 9, x - width / 2, crownY + 14, x + width / 2, crownY + 14);
      sign.fillStyle(0x9bdc43, 1).fillEllipse(x, crownY + 17 + height / 3, width, height);
      sign.lineStyle(1, 0x4c7934, 1).strokeEllipse(x, crownY + 17 + height / 3, width, height);
      sign.fillStyle(0xd7ff85, 0.82).fillCircle(x - 1, crownY + 17, 1.1);
    }

    root.add(sign);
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
