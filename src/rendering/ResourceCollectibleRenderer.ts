import type Phaser from 'phaser';
import type { ResourceCollectibleDefinition } from '../level/LevelTypes';
import { COLLECTIBLE_DEFAULTS } from '../config/collectible.defaults';
import type { Vector2 } from '../physics/PhysicsTypes';

export interface CollectibleVisualSnapshot {
  id: string;
  position: Vector2;
  angle: number;
}

interface RenderedCollectible {
  definition: ResourceCollectibleDefinition;
  container: Phaser.GameObjects.Container;
}

/** Renders physical resource objects and their screen-space ghost collection flight. */
export class ResourceCollectibleRenderer {
  private readonly collectibles = new Map<string, RenderedCollectible>();
  private readonly flying = new Set<Phaser.GameObjects.Container>();
  private reducedMotion = false;

  constructor(private readonly scene: Phaser.Scene) {}

  render(definitions: ResourceCollectibleDefinition[]): void {
    this.clear();
    for (const definition of definitions) {
      const container = this.createVisual(definition);
      this.collectibles.set(definition.id, { definition, container });
    }
  }

  update(snapshots: CollectibleVisualSnapshot[]): void {
    const activeIds = new Set(snapshots.map((snapshot) => snapshot.id));
    for (const snapshot of snapshots) {
      const collectible = this.collectibles.get(snapshot.id);
      if (!collectible) continue;
      collectible.container.setPosition(snapshot.position.x, snapshot.position.y);
      collectible.container.setRotation(snapshot.angle);
    }
    for (const [id, collectible] of this.collectibles) {
      if (activeIds.has(id)) continue;
      collectible.container.destroy(true);
      this.collectibles.delete(id);
    }
  }

  collect(id: string, position: Vector2, angle: number, targetCanvasPosition: Vector2, onArrive: () => void): void {
    const collectible = this.collectibles.get(id);
    if (!collectible) return;
    this.collectibles.delete(id);

    const camera = this.scene.cameras.main;
    const canvasStartX = camera.x + (position.x - camera.scrollX) * camera.zoom;
    const canvasStartY = camera.y + (position.y - camera.scrollY) * camera.zoom;
    const localStartX = (canvasStartX - camera.x) / camera.zoom;
    const localStartY = (canvasStartY - camera.y) / camera.zoom;
    const localTargetX = (targetCanvasPosition.x - camera.x) / camera.zoom;
    const localTargetY = (targetCanvasPosition.y - camera.y) / camera.zoom;

    const container = collectible.container;
    container.setScrollFactor(0)
      .setPosition(localStartX, localStartY)
      .setRotation(angle)
      .setDepth(100)
      .setAlpha(0.82);
    this.flying.add(container);

    if (this.reducedMotion) {
      container.destroy(true);
      this.flying.delete(container);
      onArrive();
      return;
    }

    this.scene.tweens.add({
      targets: container,
      x: localTargetX,
      y: localTargetY,
      scaleX: 0.34,
      scaleY: 0.34,
      alpha: 0.08,
      angle: container.angle + (collectible.definition.type === 'like' ? 100 : 35),
      duration: COLLECTIBLE_DEFAULTS.ghostFlightDurationMs,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        this.flying.delete(container);
        container.destroy(true);
        onArrive();
      },
    });
  }

  setReducedMotion(enabled: boolean): void {
    this.reducedMotion = enabled;
  }

  clear(): void {
    for (const collectible of this.collectibles.values()) collectible.container.destroy(true);
    for (const container of this.flying) {
      this.scene.tweens.killTweensOf(container);
      container.destroy(true);
    }
    this.collectibles.clear();
    this.flying.clear();
  }

  destroy(): void { this.clear(); }

  private createVisual(definition: ResourceCollectibleDefinition): Phaser.GameObjects.Container {
    const children: Phaser.GameObjects.GameObject[] = [];
    if (definition.type === 'like') {
      // Keep the thumbs-up clean: no translucent disk/halo behind the emoji.
      const icon = this.scene.add.text(0, 0, '👍', {
        fontFamily: 'Arial, sans-serif, Apple Color Emoji, Segoe UI Emoji',
        fontSize: '31px',
        shadow: { offsetX: 0, offsetY: 2, color: '#53370d', blur: 5, fill: true },
      }).setOrigin(0.5);
      children.push(icon);
    } else {
      // Draw the complete balloon with Phaser Graphics rather than small text and
      // separate ellipse sprites. This keeps both the silhouette and He mark vector
      // rendered at the game's actual display resolution, with no low-res text atlas.
      const art = this.scene.add.graphics();

      art.fillStyle(0x07121d, 0.13).fillEllipse(2, 5, 25, 9);

      // Rounded helium envelope and its darker lower volume.
      art.fillStyle(0x238bb9, 1).fillEllipse(0, -1, 27, 35);
      art.fillStyle(0x55c9ef, 1).fillEllipse(-0.8, -3, 24.5, 32);
      art.lineStyle(1.5, 0x207da7, 1).strokeEllipse(-0.2, -2, 25.5, 33.5);
      art.fillStyle(0x258dbb, 0.2).fillEllipse(2, 5, 19, 22);

      // Crisp specular highlight and narrow reflected edge.
      art.fillStyle(0xe9fbff, 0.74).fillEllipse(-6.3, -8.2, 4.4, 12.5);
      art.lineStyle(1, 0xc5f4ff, 0.5)
        .beginPath().moveTo(-9.5, -12).lineTo(-10.2, -6).lineTo(-8.8, -2).strokePath();

      // Neck/knot under the envelope.
      art.fillStyle(0x2e9fc8, 1).fillPoints([
        { x: -3.4, y: 13.8 }, { x: 3.4, y: 13.8 }, { x: 0, y: 20.1 },
      ], true, true);
      art.lineStyle(0.8, 0x207da7, 0.95)
        .beginPath().moveTo(-3.4, 13.8).lineTo(0, 20.1).lineTo(3.4, 13.8).strokePath();

      // The helium symbol is outlined vector lettering, not a 9px raster font.
      art.lineStyle(2.4, 0x237da0, 0.95);
      art.beginPath()
        .moveTo(-5.4, -4.4).lineTo(-5.4, 3.6)
        .moveTo(-1.5, -4.4).lineTo(-1.5, 3.6)
        .moveTo(-5.4, -0.4).lineTo(-1.5, -0.4)
        .moveTo(2.1, -4.4).lineTo(5.5, -4.4)
        .moveTo(2.1, -4.4).lineTo(2.1, 3.6)
        .moveTo(2.1, -0.4).lineTo(5.1, -0.4)
        .moveTo(2.1, 3.6).lineTo(5.5, 3.6)
        .strokePath();
      art.lineStyle(1.25, 0xf4fdff, 1);
      art.beginPath()
        .moveTo(-5.4, -4.4).lineTo(-5.4, 3.6)
        .moveTo(-1.5, -4.4).lineTo(-1.5, 3.6)
        .moveTo(-5.4, -0.4).lineTo(-1.5, -0.4)
        .moveTo(2.1, -4.4).lineTo(5.5, -4.4)
        .moveTo(2.1, -4.4).lineTo(2.1, 3.6)
        .moveTo(2.1, -0.4).lineTo(5.1, -0.4)
        .moveTo(2.1, 3.6).lineTo(5.5, 3.6)
        .strokePath();

      // Light, clearly visible string with a small natural curve.
      art.lineStyle(1.45, 0xe9e0ca, 1);
      art.beginPath().moveTo(0, 19.2).lineTo(1.8, 23.8).lineTo(-1.3, 28.5).lineTo(0.8, 33.2).strokePath();
      children.push(art);
    }

    return this.scene.add.container(definition.x, definition.y, children)
      .setDepth(8);
  }
}
