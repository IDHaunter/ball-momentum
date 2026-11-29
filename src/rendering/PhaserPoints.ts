import Phaser from 'phaser';

/** Creates Phaser Vector2 instances for Graphics.fillPoints, which requires concrete vectors. */
export function toPhaserPoints(points: readonly { x: number; y: number }[]): Phaser.Math.Vector2[] {
  return points.map(({ x, y }) => new Phaser.Math.Vector2(x, y));
}
