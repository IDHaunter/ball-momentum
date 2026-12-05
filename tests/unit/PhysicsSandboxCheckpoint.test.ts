import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { LevelValidator } from '../../src/level/LevelValidator';
import { findCheckpointAtPoint } from '../../src/gameflow/CheckpointManager';
import type { LevelDefinition } from '../../src/level/LevelTypes';

describe('Physics Sandbox checkpoint', () => {
  it('places an initial checkpoint beside the sandbox spawn so the opening materialisation is lantern-powered', () => {
    const path = resolve(process.cwd(), 'public/levels/physics-sandbox.json');
    const level = new LevelValidator().validate(JSON.parse(readFileSync(path, 'utf8')) as LevelDefinition);
    const startCheckpoint = level.triggers.find((trigger) => trigger.id === 'sandbox-start-checkpoint');

    expect(level.spawn).toEqual({ x: 160, y: 682 });
    expect(startCheckpoint).toMatchObject({
      type: 'checkpoint',
      x: 75,
      y: 520,
      width: 70,
      height: 180,
      respawnX: 160,
      respawnY: 682,
    });
    expect(startCheckpoint).toBeDefined();
    expect(findCheckpointAtPoint(level.triggers, level.spawn, 18)?.id).toBe('sandbox-start-checkpoint');
  });

  it('places the respawn checkpoint just after the spike wall and before the lever and moving-platform pit', () => {
    const path = resolve(process.cwd(), 'public/levels/physics-sandbox.json');
    const level = JSON.parse(readFileSync(path, 'utf8')) as LevelDefinition;
    const validated = new LevelValidator().validate(level);
    const checkpoint = validated.triggers.find((trigger) => trigger.id === 'sandbox-checkpoint-switch-approach');
    const spikeWall = validated.solids.find((solid) => solid.id === 'sandbox-spike-finish-wall');
    const approachDeck = validated.solids.find((solid) => solid.id === 'sandbox-vomit-landing');
    const switchLandingDeck = validated.solids.find((solid) => solid.id === 'sandbox-switch-landing-deck');
    const finalRunoutFloor = validated.solids.find((solid) => solid.id === 'sandbox-rock-runout-floor');
    const switchMechanism = validated.platformSwitches?.find((item) => item.id === 'sandbox-rocket-bridge-switch');
    const goal = validated.triggers.find((trigger) => trigger.id === 'sandbox-goal');

    expect(checkpoint).toMatchObject({
      type: 'checkpoint',
      x: 7005,
      y: 748,
      width: 70,
      height: 132,
      respawnX: 7130,
      respawnY: 862,
    });
    expect(checkpoint).toBeDefined();
    expect(spikeWall?.type).toBe('box');
    expect(approachDeck?.type).toBe('box');
    expect(switchLandingDeck?.type).toBe('box');
    expect(finalRunoutFloor?.type).toBe('box');
    expect(switchMechanism).toBeDefined();
    expect(goal).toBeDefined();

    if (spikeWall?.type !== 'box' || approachDeck?.type !== 'box' || !checkpoint || !switchMechanism) {
      throw new Error('Expected sandbox checkpoint, spike wall, approach deck and lever mechanism');
    }
    expect(checkpoint.x).toBeGreaterThan(spikeWall.x + spikeWall.width);
    expect(checkpoint.x).toBeLessThan(switchMechanism.lever.x);
    expect(checkpoint.respawnX).toBeLessThan(switchMechanism.lever.x);
    expect(checkpoint.respawnX).toBeGreaterThanOrEqual(approachDeck.x);
    expect(checkpoint.respawnX).toBeLessThan(approachDeck.x + approachDeck.width);
    expect(checkpoint.respawnY).toBe(approachDeck.y - 18);
    expect(checkpoint.x).toBeLessThan(goal!.x);
    // The goal is at the end of the rolling-stone extension. Its visible/sensor
    // area must meet the top of that runout floor, not the earlier switch landing deck.
    if (finalRunoutFloor?.type !== 'box') throw new Error('Expected final rolling-stone runout floor');
    expect(goal!.y + goal!.height).toBe(finalRunoutFloor.y);
    expect(goal!.x).toBeGreaterThanOrEqual(finalRunoutFloor.x);
    expect(goal!.x + goal!.width).toBeLessThanOrEqual(finalRunoutFloor.x + finalRunoutFloor.width);
  });
});
