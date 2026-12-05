import { describe, expect, it } from 'vitest';
import type Phaser from 'phaser';
import { ForegroundDecorationRenderer, FOREGROUND_DECORATION_DEPTH } from '../../src/rendering/ForegroundDecorationRenderer';
import type { ForegroundDecorationDefinition } from '../../src/level/LevelTypes';

interface FakeContainer {
  x: number;
  y: number;
  depth?: number;
  alpha: number;
  angle: number;
  scale: number;
  children: unknown[];
  destroyed: boolean;
  setDepth(value: number): FakeContainer;
  setScale(value: number): FakeContainer;
  setAlpha(value: number): FakeContainer;
  setAngle(value: number): FakeContainer;
  add(child: unknown): FakeContainer;
  destroy(fromScene?: boolean): void;
}

interface DrawCall { name: string; args: unknown[] }

function createHarness() {
  const roots: FakeContainer[] = [];
  const graphicsCalls: DrawCall[][] = [];
  const add = {
    container: (x: number, y: number): FakeContainer => {
      const container: FakeContainer = {
        x, y, alpha: 1, angle: 0, scale: 1, children: [], destroyed: false,
        setDepth(value) { this.depth = value; return this; },
        setScale(value) { this.scale = value; return this; },
        setAlpha(value) { this.alpha = value; return this; },
        setAngle(value) { this.angle = value; return this; },
        add(child) { this.children.push(child); return this; },
        destroy() { this.destroyed = true; },
      };
      roots.push(container);
      return container;
    },
    graphics: () => {
      const calls: DrawCall[] = [];
      graphicsCalls.push(calls);
      let graphics: object;
      graphics = new Proxy({}, {
        get: (_target, property) => {
          if (typeof property !== 'string') return undefined;
          return (...args: unknown[]) => {
            calls.push({ name: property, args });
            return graphics;
          };
        },
      });
      return graphics;
    },
  };
  const scene = { add } as unknown as Phaser.Scene;
  return { scene, roots, graphicsCalls };
}

const definitions: ForegroundDecorationDefinition[] = [
  { id: 'fossil-ball', type: 'fossilBall', x: 455, y: 1055, scale: 0.92, opacity: 1, rotation: -9 },
  { id: 'fossil-dragon', type: 'fossilDragon', x: 2380, y: 1120, scale: 0.92, opacity: 1, rotation: -3 },
  { id: 'hazard-sign', type: 'hazardSign', x: 3100, y: 880, scale: 0.4, opacity: 0.93, rotation: -9 },
];

describe('ForegroundDecorationRenderer', () => {
  it('creates all foreground props above gameplay layers with vector graphics', () => {
    const harness = createHarness();
    const renderer = new ForegroundDecorationRenderer(harness.scene);
    renderer.render(definitions);

    expect(harness.roots).toHaveLength(3);
    expect(harness.roots.map((root) => root.depth)).toEqual([
      FOREGROUND_DECORATION_DEPTH,
      FOREGROUND_DECORATION_DEPTH,
      FOREGROUND_DECORATION_DEPTH,
    ]);
    expect(harness.roots.map((root) => root.alpha)).toEqual([1, 1, 0.93]);
    expect(harness.roots.every((root) => root.children.length > 0)).toBe(true);
    expect(harness.roots[2].scale).toBe(0.4);
    expect(harness.graphicsCalls[0].filter((call) => call.name === 'fillEllipse')).toHaveLength(2);
    expect(harness.graphicsCalls[2].filter((call) => call.name === 'fillEllipse').length).toBeGreaterThanOrEqual(10);
    expect(harness.graphicsCalls.flat().some((call) => call.name === 'strokeCircle')).toBe(true);
    expect(harness.graphicsCalls.flat().some((call) => call.name === 'lineBetween')).toBe(true);
    expect(harness.graphicsCalls.flat().some((call) => call.name === 'fillTriangle')).toBe(true);
    renderer.destroy();
    expect(harness.roots.every((root) => root.destroyed)).toBe(true);
  });

  it('renders fossils as solid bones by default and supports a reduced sign size', () => {
    const harness = createHarness();
    const renderer = new ForegroundDecorationRenderer(harness.scene);
    renderer.render([
      { id: 'solid-skull', type: 'fossilBall', x: 200, y: 400 },
      { id: 'small-sign', type: 'hazardSign', x: 500, y: 500, scale: 0.4 },
    ]);

    expect(harness.roots[0].alpha).toBe(1);
    expect(harness.roots[1].scale).toBe(0.4);
    renderer.destroy();
  });

  it('uses a crooked tilt by default for a warning sign and keeps it static', () => {
    const harness = createHarness();
    const renderer = new ForegroundDecorationRenderer(harness.scene);
    renderer.render([{ id: 'sign', type: 'hazardSign', x: 300, y: 500 }]);

    expect(harness.roots[0].angle).toBe(-7);
    expect(harness.roots[0].scale).toBe(1);
    expect(harness.roots[0].depth).toBeGreaterThan(100);
    renderer.clear();
    expect(harness.roots[0].destroyed).toBe(true);
  });
});
