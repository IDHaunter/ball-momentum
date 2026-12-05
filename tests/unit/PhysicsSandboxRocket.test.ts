import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { LevelValidator } from '../../src/level/LevelValidator';
import type { LevelDefinition } from '../../src/level/LevelTypes';
import { ROCKET_DEFAULTS } from '../../src/config/rocket.defaults';
import { StatueProgress } from '../../src/gameflow/StatueProgress';

describe('Physics Sandbox rocket objective', () => {
  it('places a helium-powered rocket with a separate configurable cost sign beside the final statue and portal', () => {
    const path = resolve(process.cwd(), 'public/levels/physics-sandbox.json');
    const raw = JSON.parse(readFileSync(path, 'utf8')) as LevelDefinition;
    const level = new LevelValidator().validate(raw);
    const rocket = level.rockets?.find((item) => item.id === 'sandbox-rocket-a');
    const statue = level.statues?.find((item) => item.id === 'sandbox-liberty-statue-b');
    const goal = level.triggers.find((item) => item.id === 'sandbox-goal');
    const floor = level.solids.find((item) => item.id === 'sandbox-rock-runout-floor');
    const heliumCount = level.collectibles?.filter((item) => item.type === 'heliumBalloon').length ?? 0;

    expect(rocket).toMatchObject({
      x: 10095, y: 920, requiredHelium: 3,
      button: { x: 9975, y: 884 }, heliumSign: { x: 9890, y: 920, angle: -4 },
      insufficientHeliumMessage: 'NEED MORE BALLOONS!',
    });
    expect(rocket).not.toHaveProperty('sign');
    expect(statue?.x).toBe(10330);
    expect(heliumCount).toBeGreaterThanOrEqual(3);
    expect(goal).toBeDefined();
    expect(floor?.type).toBe('box');
    if (!rocket || !goal || floor?.type !== 'box') throw new Error('Expected rocket, goal and final floor');
    expect(rocket.button.y + ROCKET_DEFAULTS.buttonHeightPx).toBe(floor.y);
    expect(rocket.x).toBeLessThan(statue!.x);
    expect(statue!.x).toBeLessThan(goal.x);
    expect(rocket.button.x).toBeLessThan(rocket.x);
  });
});


describe('Physics Sandbox Napoleonic cannon', () => {
  it('places a pushable cannon among the middle surface texture gallery examples', () => {
    const path = resolve(process.cwd(), 'public/levels/physics-sandbox.json');
    const raw = JSON.parse(readFileSync(path, 'utf8')) as LevelDefinition;
    const level = new LevelValidator().validate(raw);
    const cannon = level.artilleryCannons?.find((item) => item.id === 'sandbox-napoleonic-cannon');

    expect(cannon).toMatchObject({
      x: 5455, y: 736, mass: 12, fireIntervalSeconds: 2.7, aimSpeedRadiansPerSecond: 0.82,
      projectileSpeed: 1050, maximumRange: 980, destructionImpactEnergy: 270000,
    });
    expect(level.decorations?.some((item) => item.id === 'gallery-cannon-caption')).toBe(true);
  });
});


describe('Physics Sandbox rescue objectives', () => {
  it('contains two octopus statues and one impact-breakable nerd-ball cage', () => {
    const path = resolve(process.cwd(), 'public/levels/physics-sandbox.json');
    const raw = JSON.parse(readFileSync(path, 'utf8')) as LevelDefinition;
    const level = new LevelValidator().validate(raw);
    const statueIds = new Set((level.statues ?? []).map((item) => item.id));
    const cage = level.rescueCages?.find((item) => item.id === 'sandbox-nerd-rescue-cage');

    expect(level.statues).toHaveLength(2);
    expect(cage).toMatchObject({ x: 2030, y: 880, destructionImpactEnergy: 36000 });
    expect(cage!.x).toBeLessThan(level.world.width / 2);
    expect(level.solids.find((solid) => solid.id === 'sandbox-floor-c')).toMatchObject({
      type: 'box', x: 1800, y: 880, width: 800,
    });
    expect(statueIds.size + (level.rescueCages?.length ?? 0)).toBe(3);
    expect(level.solids.find((solid) => solid.id === 'sandbox-switch-landing-deck')).toMatchObject({
      type: 'box', x: 8290, y: 930, width: 510,
    });

    const progress = new StatueProgress([
      ...(level.statues ?? []).map((item) => item.id),
      ...(level.rescueCages ?? []).map((item) => item.id),
    ]);
    expect(progress.snapshot).toMatchObject({ completed: 0, total: 3, remaining: 3, complete: false });
    expect(progress.activate(cage!.id)).toBe(true);
    expect(progress.snapshot).toMatchObject({ completed: 1, total: 3, remaining: 2, complete: false });
  });
});
