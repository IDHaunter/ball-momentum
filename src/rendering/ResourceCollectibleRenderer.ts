import type Phaser from 'phaser';
import { toPhaserPoints } from './PhaserPoints';
import type { ResourceCollectibleDefinition } from '../level/LevelTypes';
import { COLLECTIBLE_DEFAULTS } from '../config/collectible.defaults';
import type { Vector2 } from '../physics/PhysicsTypes';

export interface CollectibleVisualSnapshot {
  id: string;
  position: Vector2;
  angle: number;
  impactCount: number;
}

interface RenderedCollectible {
  definition: ResourceCollectibleDefinition;
  container: Phaser.GameObjects.Container;
  impactCount: number;
  impactFx: Phaser.GameObjects.Graphics | null;
}


function parseHexColor(value: string): number {
  return Number.parseInt(value.slice(1), 16);
}

function blendColor(from: number, to: number, amount: number): number {
  const mix = (shift: number) => {
    const start = (from >> shift) & 0xff;
    const end = (to >> shift) & 0xff;
    return Math.round(start + (end - start) * amount);
  };
  return (mix(16) << 16) | (mix(8) << 8) | mix(0);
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
      const visual = this.createVisual(definition);
      this.collectibles.set(definition.id, {
        definition, container: visual.container, impactCount: 0, impactFx: visual.impactFx,
      });
    }
  }

  update(snapshots: CollectibleVisualSnapshot[]): void {
    const activeIds = new Set(snapshots.map((snapshot) => snapshot.id));
    for (const snapshot of snapshots) {
      const collectible = this.collectibles.get(snapshot.id);
      if (!collectible) continue;
      collectible.container.setPosition(snapshot.position.x, snapshot.position.y);
      collectible.container.setRotation(snapshot.angle);
      if (snapshot.impactCount > collectible.impactCount) {
        collectible.impactCount = snapshot.impactCount;
        if (collectible.definition.type === 'like') this.animateLikeImpact(collectible);
      }
    }
    for (const [id, collectible] of this.collectibles) {
      if (activeIds.has(id)) continue;
      this.scene.tweens.killTweensOf(collectible.container);
      if (collectible.impactFx) this.scene.tweens.killTweensOf(collectible.impactFx);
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
    this.scene.tweens.killTweensOf(container);
    if (collectible.impactFx) {
      this.scene.tweens.killTweensOf(collectible.impactFx);
      collectible.impactFx.setAlpha(0).setScale(1);
    }
    container.setScale(1);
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
    for (const collectible of this.collectibles.values()) {
      this.scene.tweens.killTweensOf(collectible.container);
      if (collectible.impactFx) this.scene.tweens.killTweensOf(collectible.impactFx);
      collectible.container.destroy(true);
    }
    for (const container of this.flying) {
      this.scene.tweens.killTweensOf(container);
      container.destroy(true);
    }
    this.collectibles.clear();
    this.flying.clear();
  }

  destroy(): void { this.clear(); }

  private animateLikeImpact(collectible: RenderedCollectible): void {
    if (this.reducedMotion) return;
    const container = collectible.container;
    this.scene.tweens.killTweensOf(container);
    container.setScale(1);
    this.scene.tweens.add({
      targets: container,
      scaleX: 1.16,
      scaleY: 1.16,
      duration: 82,
      hold: 18,
      yoyo: true,
      ease: 'Sine.easeOut',
    });

    const burst = collectible.impactFx;
    if (!burst) return;
    this.scene.tweens.killTweensOf(burst);
    burst.setAlpha(0.9).setScale(0.72);
    this.scene.tweens.add({
      targets: burst,
      alpha: 0,
      scaleX: 1.45,
      scaleY: 1.45,
      duration: 185,
      ease: 'Cubic.easeOut',
    });
  }

  private createVisual(definition: ResourceCollectibleDefinition): {
    container: Phaser.GameObjects.Container;
    impactFx: Phaser.GameObjects.Graphics | null;
  } {
    const children: Phaser.GameObjects.GameObject[] = [];
    let impactFx: Phaser.GameObjects.Graphics | null = null;
    if (definition.type === 'like') {
      // A restrained burst sits behind the thumb and appears only on first impact.
      impactFx = this.scene.add.graphics().setAlpha(0);
      impactFx.lineStyle(2, 0xf3c54b, 0.95);
      const rayAngles = [-145, -105, -62, -18, 38, 145].map((degrees) => degrees * Math.PI / 180);
      for (const angle of rayAngles) {
        const inner = 17;
        const outer = 23;
        impactFx.beginPath()
          .moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner)
          .lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer)
          .strokePath();
      }
      children.push(impactFx);

      const icon = this.scene.add.text(0, 0, '👍', {
        fontFamily: 'Arial, sans-serif, Apple Color Emoji, Segoe UI Emoji',
        fontSize: '31px',
        shadow: { offsetX: 0, offsetY: 2, color: '#53370d', blur: 5, fill: true },
      }).setOrigin(0.5);
      children.push(icon);
    } else {
      // Draw the complete balloon as crisp vector Graphics. The configurable
      // envelope colour drives the body, outline, shaded volume and knot.
      const art = this.scene.add.graphics();
      const mainColor = parseHexColor(definition.color ?? '#55C9EF');
      const darkColor = blendColor(mainColor, 0x000000, 0.26);
      const outlineColor = blendColor(mainColor, 0x000000, 0.43);
      const lightColor = blendColor(mainColor, 0xffffff, 0.28);
      const reflectionColor = blendColor(mainColor, 0xffffff, 0.72);

      art.fillStyle(0x07121d, 0.13).fillEllipse(2, 5, 25, 9);

      // Rounded helium envelope and its darker lower volume. Keep the dark
      // base exactly within the outline bounds so no extra crescent protrudes
      // below the oval before the knot and string begin.
      art.fillStyle(darkColor, 1).fillEllipse(-0.2, -2, 25.5, 33.5);
      art.fillStyle(mainColor, 1).fillEllipse(-0.8, -3, 24.5, 32);

      // Keep the translucent lower-volume shading well inside the envelope.
      // It is drawn before the outline so it cannot wash over or extend beyond
      // the dark silhouette at the bottom of the balloon.
      art.fillStyle(darkColor, 0.16).fillEllipse(1.5, 2.8, 16, 17.5);

      // Crisp specular highlight and narrow reflected edge.
      art.fillStyle(reflectionColor, 0.74).fillEllipse(-6.3, -8.2, 4.4, 12.5);
      art.lineStyle(1, lightColor, 0.72)
        .beginPath().moveTo(-9.5, -12).lineTo(-10.2, -6).lineTo(-8.8, -2).strokePath();

      // Draw the dark silhouette edge last so all shading remains neatly inside.
      art.lineStyle(1.5, outlineColor, 1).strokeEllipse(-0.2, -2, 25.5, 33.5);

      // Neck/knot under the envelope.
      art.fillStyle(blendColor(mainColor, 0x000000, 0.12), 1).fillPoints(toPhaserPoints([
        { x: -3.4, y: 13.8 }, { x: 3.4, y: 13.8 }, { x: 0, y: 20.1 },
      ]), true, true);
      art.lineStyle(0.8, outlineColor, 0.95)
        .beginPath().moveTo(-3.4, 13.8).lineTo(0, 20.1).lineTo(3.4, 13.8).strokePath();

      // The helium symbol is outlined vector lettering, not a raster font.
      art.lineStyle(2.4, outlineColor, 0.98);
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

    const container = this.scene.add.container(definition.x, definition.y, children)
      .setDepth(8);
    return { container, impactFx };
  }

}
