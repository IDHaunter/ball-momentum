import { describe, expect, it } from 'vitest';
import { COLLECTIBLE_DEFAULTS, getStabilizedBalloonAngularVelocity } from '../../src/config/collectible.defaults';
import { LevelValidator } from '../../src/level/LevelValidator';
import { createCollectibleWanderState, updateCollectibleWanderVelocity } from '../../src/physics/CollectibleWander';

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
    expect(COLLECTIBLE_DEFAULTS.like.mass).toBe(0.075);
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
        { id: 'helium-a', type: 'heliumBalloon', x: 600, y: 120 },
      ],
    });
    expect(level.collectibles).toHaveLength(2);
  });


  it('accepts a custom helium balloon colour and movement radius', () => {
    const level = validator.validate({
      ...validLevel,
      collectibles: [{
        id: 'helium-custom', type: 'heliumBalloon', x: 700, y: 110,
        color: '#F06B8F', movementRadius: 44,
      }],
    });
    expect(level.collectibles?.[0]).toMatchObject({ color: '#F06B8F', movementRadius: 44 });
  });

  it('validates the full default balloon drift area against level solids', () => {
    expect(() => validator.validate({
      ...validLevel,
      collectibles: [{ id: 'helium-too-close', type: 'heliumBalloon', x: 600, y: 150 }],
    })).toThrow(/clearance overlaps solid "floor"/);
  });

  it('includes a per-balloon movement radius in placement clearance', () => {
    expect(() => validator.validate({
      ...validLevel,
      collectibles: [{
        id: 'helium-large-wander-area', type: 'heliumBalloon', x: 600, y: 130,
        movementRadius: 44,
      }],
    })).toThrow(/clearance overlaps solid "floor"/);
  });

  it('rejects malformed custom balloon colours and colour overrides on likes', () => {
    expect(() => validator.validate({
      ...validLevel,
      collectibles: [{ id: 'helium-bad-colour', type: 'heliumBalloon', x: 600, y: 100, color: 'blue' }],
    })).toThrow(/#RRGGBB/);
    expect(() => validator.validate({
      ...validLevel,
      collectibles: [{ id: 'like-colour', type: 'like', x: 300, y: 100, color: '#F06B8F' }],
    })).toThrow(/only supported by heliumBalloon/);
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


describe('helium balloon idle wander', () => {
  const settings = {
    radiusPx: 32,
    minimumTargetDurationMs: 2200,
    maximumTargetDurationMs: 4200,
    attractionPerSecond: 0.52,
    velocityResponsePerSecond: 1.35,
    maximumSpeed: 12,
  };

  it('moves smoothly and deterministically within its configured circular region', () => {
    const anchor = { x: 300, y: 180 };
    const first = createCollectibleWanderState('balloon-test', anchor);
    const second = createCollectibleWanderState('balloon-test', anchor);
    let position = { ...anchor };
    let velocity = { x: 0, y: 0 };
    let previousVelocity = { ...velocity };

    for (let index = 0; index < 600; index += 1) {
      velocity = updateCollectibleWanderVelocity(first, anchor, position, velocity, 16, settings);
      const secondVelocity = updateCollectibleWanderVelocity(second, anchor, position, previousVelocity, 16, settings);
      expect(velocity.x).toBeCloseTo(secondVelocity.x, 8);
      expect(velocity.y).toBeCloseTo(secondVelocity.y, 8);
      previousVelocity = secondVelocity;
      position = { x: position.x + velocity.x / 60, y: position.y + velocity.y / 60 };
      expect(Math.hypot(position.x - anchor.x, position.y - anchor.y)).toBeLessThan(40);
      expect(Math.hypot(velocity.x, velocity.y)).toBeLessThanOrEqual(settings.maximumSpeed + 0.001);
    }
    expect(Math.hypot(position.x - anchor.x, position.y - anchor.y)).toBeGreaterThan(0.5);
  });
});
