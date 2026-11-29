import { describe, expect, it } from 'vitest';
import { COLLECTIBLE_DEFAULTS, getStabilizedBalloonAngularVelocity } from '../../src/config/collectible.defaults';
import { LevelValidator } from '../../src/level/LevelValidator';

const validLevel = {
  schemaVersion: 1,
  id: 'resource-test',
  title: 'Resource test',
  world: { width: 1000, height: 800, killPlaneY: 750 },
  spawn: { x: 50, y: 100 },
  solids: [{ id: 'floor', type: 'box', x: 0, y: 200, width: 1000, height: 500, material: 'normal' }],
  triggers: [{ id: 'goal', type: 'goal', x: 900, y: 100, width: 50, height: 100 }],
  materials: { normal: { friction: 0.3, frictionStatic: 0.5, restitution: 0 } },
};

describe('resource collectible physics defaults', () => {
  it('uses a single shared low mass for every like and a lower bounce for helium balloons', () => {
    expect(COLLECTIBLE_DEFAULTS.like.mass).toBeGreaterThan(0);
    expect(COLLECTIBLE_DEFAULTS.like.mass).toBeLessThan(0.1);
    expect(COLLECTIBLE_DEFAULTS.like.restitution).toBeGreaterThan(COLLECTIBLE_DEFAULTS.heliumBalloon.restitution);
    expect(COLLECTIBLE_DEFAULTS.interactionDurationMs).toBe(500);
  });

  it('damps balloon spin and applies a restoring correction toward the upright angle', () => {
    expect(getStabilizedBalloonAngularVelocity(0, 1)).toBeLessThan(1);
    expect(getStabilizedBalloonAngularVelocity(1, 0)).toBeLessThan(0);
    expect(getStabilizedBalloonAngularVelocity(-1, 0)).toBeGreaterThan(0);
  });
});

describe('LevelValidator resource placement', () => {
  const validator = new LevelValidator();

  it('accepts free-space likes and balloons', () => {
    const level = validator.validate({
      ...validLevel,
      collectibles: [
        { id: 'like-a', type: 'like', x: 300, y: 160 },
        { id: 'helium-a', type: 'heliumBalloon', x: 600, y: 160 },
      ],
    });
    expect(level.collectibles).toHaveLength(2);
  });

  it('rejects a resource whose physical clearance intersects a box surface', () => {
    expect(() => validator.validate({
      ...validLevel,
      collectibles: [{ id: 'like-a', type: 'like', x: 300, y: 190 }],
    })).toThrow(/clearance overlaps solid "floor"/);
  });

  it('rejects a balloon whose string and clearance would overlap a polygon surface', () => {
    const level = {
      ...validLevel,
      solids: [
        { id: 'triangle', type: 'polygon', vertices: [[400, 100], [500, 100], [450, 160]] },
      ],
      collectibles: [{ id: 'helium-a', type: 'heliumBalloon', x: 450, y: 180 }],
    };
    expect(() => validator.validate(level)).toThrow(/clearance overlaps solid "triangle"/);
  });

  it('rejects duplicate resource IDs', () => {
    expect(() => validator.validate({
      ...validLevel,
      collectibles: [
        { id: 'same', type: 'like', x: 300, y: 160 },
        { id: 'same', type: 'heliumBalloon', x: 600, y: 160 },
      ],
    })).toThrow(/duplicate ID/);
  });
});
