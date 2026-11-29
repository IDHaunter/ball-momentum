import { describe, expect, it } from 'vitest';
import { CannonballTrailRenderer, type CannonballTrailGraphicsLike } from '../../src/rendering/CannonballTrailRenderer';

function createGraphics() {
  const calls = { fills: 0, rings: 0, lines: 0, destroyed: false, depth: 0 };
  const graphics: CannonballTrailGraphicsLike = {
    clear() { calls.fills = 0; calls.rings = 0; calls.lines = 0; return this; },
    setDepth(depth) { calls.depth = depth; return this; },
    fillStyle() { return this; },
    lineStyle() { return this; },
    fillCircle() { calls.fills += 1; return this; },
    strokeCircle() { calls.rings += 1; return this; },
    lineBetween() { calls.lines += 1; return this; },
    destroy() { calls.destroyed = true; },
  };
  return { graphics, calls };
}

describe('CannonballTrailRenderer', () => {
  it('draws a visible swirling wake and glow while the projectile is moving', () => {
    const { graphics, calls } = createGraphics();
    const trail = new CannonballTrailRenderer(graphics, 8);

    trail.update(110, { x: 200, y: 120 }, { x: 820, y: -120 });

    expect(calls.depth).toBe(9);
    expect(calls.fills).toBeGreaterThan(3);
    expect(calls.rings).toBeGreaterThan(0);
    expect(calls.lines).toBeGreaterThan(0);
    trail.dispose();
    expect(calls.destroyed).toBe(true);
  });

  it('fades all smoke particles after the projectile has left the area', () => {
    const { graphics, calls } = createGraphics();
    const trail = new CannonballTrailRenderer(graphics, 8);
    trail.update(110, { x: 200, y: 120 }, { x: 820, y: 0 });
    for (let frame = 0; frame < 5; frame += 1) {
      trail.update(80, { x: 610 + frame * 20, y: 120 }, { x: 0, y: 0 });
    }

    // Only the two live core glow circles remain after the particle lifetime.
    expect(calls.fills).toBe(2);
    expect(calls.rings).toBe(0);
    trail.dispose();
  });
});
