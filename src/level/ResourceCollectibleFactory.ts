import type { IPhysicsWorld } from '../physics/IPhysicsWorld';
import type { ResourceCollectibleDefinition } from './LevelTypes';
import type { Vector2 } from '../physics/PhysicsTypes';
import type { ResourceCollectibleRenderer } from '../rendering/ResourceCollectibleRenderer';
import { COLLECTIBLE_DEFAULTS } from '../config/collectible.defaults';

/** Creates physical level resources and hands their ghost flight to the renderer. */
export class ResourceCollectibleFactory {
  private readonly definitions = new Map<string, ResourceCollectibleDefinition>();

  constructor(private readonly world: IPhysicsWorld, private readonly renderer: ResourceCollectibleRenderer) {}

  build(definitions: ResourceCollectibleDefinition[], killPlaneY: number): void {
    this.clear();
    this.renderer.render(definitions);
    for (const definition of definitions) {
      const physics = COLLECTIBLE_DEFAULTS[definition.type];
      this.definitions.set(definition.id, definition);
      this.world.createCollectible({
        id: definition.id,
        type: definition.type,
        x: definition.x,
        y: definition.y,
        radius: physics.radiusPx,
        mass: physics.mass,
        restitution: physics.restitution,
        friction: physics.friction,
        frictionStatic: physics.frictionStatic,
        frictionAir: physics.frictionAir,
        movementRadius: definition.type === 'heliumBalloon'
          ? definition.movementRadius ?? COLLECTIBLE_DEFAULTS.heliumBalloon.movementRadiusPx
          : 0,
        killPlaneY,
      });
    }
  }

  update(): void {
    const snapshots = this.world.getCollectibleSnapshots();
    const activeIds = new Set(snapshots.map((snapshot) => snapshot.id));
    for (const id of this.definitions.keys()) {
      if (!activeIds.has(id)) this.definitions.delete(id);
    }
    this.renderer.update(snapshots);
  }

  startFlight(id: string, position: Vector2, angle: number, target: Vector2, onArrive: () => void): void {
    if (!this.definitions.has(id)) return;
    this.definitions.delete(id);
    this.renderer.collect(id, position, angle, target, onArrive);
  }

  setReducedMotion(enabled: boolean): void {
    this.renderer.setReducedMotion(enabled);
  }

  clear(): void {
    this.definitions.clear();
    this.renderer.clear();
  }

  destroy(): void { this.clear(); }
}
