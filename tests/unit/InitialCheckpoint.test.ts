import { describe, expect, it } from 'vitest';
import { findCheckpointAtPoint } from '../../src/gameflow/CheckpointManager';
import type { TriggerDefinition } from '../../src/level/LevelTypes';

const checkpoint: TriggerDefinition = {
  id: 'start-lamp',
  type: 'checkpoint',
  x: 75,
  y: 520,
  width: 70,
  height: 180,
  respawnX: 160,
  respawnY: 682,
};

describe('initial checkpoint selection', () => {
  it('recognises a lantern whose sensor intersects the initial player circle', () => {
    expect(findCheckpointAtPoint([checkpoint], { x: 160, y: 682 }, 18)).toBe(checkpoint);
  });

  it('leaves a free initial spawn when no checkpoint is nearby', () => {
    expect(findCheckpointAtPoint([checkpoint], { x: 220, y: 682 }, 18)).toBeNull();
  });

  it('ignores checkpoint markers without respawn coordinates', () => {
    expect(findCheckpointAtPoint([{ ...checkpoint, respawnX: undefined }], { x: 160, y: 682 }, 18)).toBeNull();
  });
});
