import { describe, expect, it } from 'vitest';
import {
  getPlayerSpawnAnimationFrame,
  PLAYER_SPAWN_ANIMATION_DURATION_MS,
  PLAYER_SPAWN_REDUCED_MOTION_DURATION_MS,
} from '../../src/rendering/PlayerSpawnRenderer';

describe('PlayerSpawnRenderer timeline', () => {
  it('keeps the player hidden while energy assembles, then reveals it near the end', () => {
    const early = getPlayerSpawnAnimationFrame(PLAYER_SPAWN_ANIMATION_DURATION_MS * 0.4);
    const reveal = getPlayerSpawnAnimationFrame(PLAYER_SPAWN_ANIMATION_DURATION_MS * 0.84);
    const complete = getPlayerSpawnAnimationFrame(PLAYER_SPAWN_ANIMATION_DURATION_MS);

    expect(early.ballVisible).toBe(false);
    expect(early.revealProgress).toBe(0);
    expect(reveal.ballVisible).toBe(true);
    expect(reveal.revealProgress).toBeGreaterThan(0.4);
    expect(complete.complete).toBe(true);
    expect(complete.revealProgress).toBe(1);
  });

  it('supports a shorter reveal duration for reduced motion', () => {
    const complete = getPlayerSpawnAnimationFrame(
      PLAYER_SPAWN_REDUCED_MOTION_DURATION_MS,
      PLAYER_SPAWN_REDUCED_MOTION_DURATION_MS,
    );
    expect(complete.complete).toBe(true);
    expect(complete.ballVisible).toBe(true);
  });
});
