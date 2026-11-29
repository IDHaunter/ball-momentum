import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { LevelValidator } from '../../src/level/LevelValidator';
import type { LevelDefinition } from '../../src/level/LevelTypes';
import { ROCKET_DEFAULTS } from '../../src/config/rocket.defaults';

describe('Physics Sandbox rocket objective', () => {
  it('places a helium-powered rocket with an inline cost and configurable denial message beside the final statue and portal', () => {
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
      x: 5455, y: 718, mass: 12, fireIntervalSeconds: 2.7, aimSpeedRadiansPerSecond: 0.82,
      projectileSpeed: 1050, maximumRange: 980, destructionImpactEnergy: 270000,
    });
    expect(level.decorations?.some((item) => item.id === 'gallery-cannon-caption')).toBe(true);
  });
});
