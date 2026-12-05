import { describe, expect, it } from 'vitest';
import { CannonballImpactRenderer } from '../../src/rendering/CannonballImpactRenderer';
import type { CannonGraphicsLike } from '../../src/rendering/ArtilleryCannonRenderer';

describe('CannonballImpactRenderer', () => {
  it('draws a dusty debris fan and clears it after the impact animation expires', () => {
    const calls: Array<{ name: string; args: unknown[] }> = [];
    let destroyed = false;
    const graphics: CannonGraphicsLike = {
      clear() { calls.push({ name: 'clear', args: [] }); return this; },
      setScale() { return this; }, setDepth() { return this; },
      fillStyle(color: number, alpha?: number) { calls.push({ name: 'fillStyle', args: [color, alpha] }); return this; },
      lineStyle(width: number, color: number, alpha?: number) { calls.push({ name: 'lineStyle', args: [width, color, alpha] }); return this; },
      fillCircle(x: number, y: number, radius: number) { calls.push({ name: 'fillCircle', args: [x, y, radius] }); return this; },
      strokeCircle(x: number, y: number, radius: number) { calls.push({ name: 'strokeCircle', args: [x, y, radius] }); return this; },
      fillRoundedRect() { return this; }, strokeRoundedRect() { return this; },
      lineBetween() { return this; }, beginPath() { return this; }, moveTo() { return this; },
      lineTo() { return this; }, closePath() { return this; }, fillPath() { return this; },
      strokePath() { return this; }, destroy() { destroyed = true; },
    };
    const renderer = new CannonballImpactRenderer({ add: { graphics: () => graphics } });

    renderer.burst({ x: 120, y: 80 }, { x: -1, y: 0 }, 'player');
    renderer.update(16);
    expect(calls.some((call) => call.name === 'fillCircle')).toBe(true);
    expect(calls.some((call) => call.name === 'strokeCircle')).toBe(true);

    // Check only the current frame, not drawing calls accumulated from all
    // previous frames. The debris particles expire first, while the shock ring
    // remains until the complete impact burst reaches its lifetime.
    for (let frame = 0; frame < 7; frame += 1) {
      calls.length = 0;
      renderer.update(80);
    }
    expect(calls.filter((call) => call.name === 'fillCircle')).toHaveLength(0);
    expect(calls.filter((call) => call.name === 'strokeCircle').length).toBeGreaterThan(0);

    calls.length = 0;
    renderer.update(80);
    expect(calls.filter((call) => call.name === 'fillCircle')).toHaveLength(0);
    expect(calls.filter((call) => call.name === 'strokeCircle')).toHaveLength(0);

    renderer.dispose();
    expect(destroyed).toBe(true);
  });
});
