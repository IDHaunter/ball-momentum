import type { TriggerDefinition } from '../level/LevelTypes';

export interface RespawnPoint { x: number; y: number; checkpointId: string | null; }

export class CheckpointManager {
  private checkpoint: RespawnPoint | null = null;
  constructor(private readonly spawn: { x: number; y: number }) {}

  activate(id: string, x: number, y: number): boolean {
    if (this.checkpoint?.checkpointId === id) return false;
    this.checkpoint = { x, y, checkpointId: id };
    return true;
  }

  getRespawnPoint(): RespawnPoint {
    return this.checkpoint ? { ...this.checkpoint } : { ...this.spawn, checkpointId: null };
  }

  get currentCheckpointId(): string | null { return this.checkpoint?.checkpointId ?? null; }
  reset(): void { this.checkpoint = null; }
}


/** Finds a checkpoint sensor intersecting the initial player circle. */
export function findCheckpointAtPoint(
  triggers: readonly TriggerDefinition[],
  point: { x: number; y: number },
  radius: number,
): TriggerDefinition | null {
  const candidates = triggers
    .filter((trigger) => trigger.type === 'checkpoint'
      && trigger.respawnX !== undefined
      && trigger.respawnY !== undefined)
    .map((trigger) => {
      const closestX = Math.max(trigger.x, Math.min(point.x, trigger.x + trigger.width));
      const closestY = Math.max(trigger.y, Math.min(point.y, trigger.y + trigger.height));
      const dx = point.x - closestX;
      const dy = point.y - closestY;
      return { trigger, distanceSquared: dx * dx + dy * dy };
    })
    .filter((candidate) => candidate.distanceSquared <= Math.max(0, radius) ** 2)
    .sort((left, right) => left.distanceSquared - right.distanceSquared);

  return candidates[0]?.trigger ?? null;
}
