import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

describe('Physics sandbox background', () => {
  it('keeps the moving-platform pit transparent to the standard level background', () => {
    const path = resolve(process.cwd(), 'public/levels/physics-sandbox.json');
    const level = JSON.parse(readFileSync(path, 'utf8')) as {
      world: { backgroundColor?: string };
      decorations?: { id: string; type: string; color?: string }[];
      backgroundDecorations?: { id: string; type: string; x: number; y: number; opacity?: number }[];
    };

    expect(level.world.backgroundColor).toBe('#18212f');
    expect(level.decorations?.some((item) => item.id === 'sandbox-switch-pit-backdrop')).toBe(false);
    expect(level.backgroundDecorations?.length).toBeGreaterThanOrEqual(12);
    expect(new Set(level.backgroundDecorations?.map((item) => item.type))).toEqual(new Set([
      'pineTree', 'leafyTree', 'weirdHouse', 'planet', 'starCluster', 'meteorShower', 'snowman',
    ]));
    expect(level.backgroundDecorations?.every((item) => (item.opacity ?? 0.32) <= 0.7)).toBe(true);
    expect(level.backgroundDecorations?.find((item) => item.id === 'sky-meteor-shower-gallery')).toMatchObject({
      type: 'meteorShower', x: 6450, y: 245, opacity: 0.16,
    });
    expect(level.backgroundDecorations?.find((item) => item.id === 'ice-snowman')).toMatchObject({
      type: 'snowman', x: 1405, y: 880, scale: 0.78, opacity: 0.36,
    });
  });
});
