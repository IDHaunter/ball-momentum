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
  { id: 'fossil-ball', type: 'fossilBall', x: 2100, y: 985, scale: 0.35, opacity: 0.7, rotation: -9 },
  { id: 'fossil-dragon', type: 'fossilDragon', x: 2380, y: 1020, scale: 0.92, opacity: 0.7, rotation: -3 },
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
    expect(harness.roots.map((root) => root.alpha)).toEqual([0.7, 0.7, 0.93]);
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

  it('renders tall and low Acid League signs with the same metal crown plaque and different posts', () => {
    const harness = createHarness();
    const renderer = new ForegroundDecorationRenderer(harness.scene);
    renderer.render([
      { id: 'acid-sign-tall', type: 'acidLeagueSignTall', x: 400, y: 600 },
      { id: 'acid-sign-low', type: 'acidLeagueSignShort', x: 600, y: 600 },
    ]);

    expect(harness.roots).toHaveLength(2);
    expect(harness.roots.map((root) => root.angle)).toEqual([0, 0]);
    expect(harness.roots.every((root) => root.children.length === 1)).toBe(true);

    const tallCalls = harness.graphicsCalls[0];
    const shortCalls = harness.graphicsCalls[1];
    expect(tallCalls).toContainEqual({ name: 'moveTo', args: [-5.5, -124] });
    expect(shortCalls).toContainEqual({ name: 'moveTo', args: [-5.5, -66] });
    for (const calls of [tallCalls, shortCalls]) {
      expect(calls.some((call) => call.name === 'strokeRoundedRect' && call.args[0] === -49)).toBe(true);
      expect(calls.filter((call) => call.name === 'fillGradientStyle').length).toBeGreaterThanOrEqual(2);
      expect(calls.filter((call) => call.name === 'lineTo').length).toBeGreaterThanOrEqual(20);
      expect(calls.filter((call) => call.name === 'fillTriangle').length).toBeGreaterThanOrEqual(5);
      expect(calls.filter((call) => call.name === 'fillEllipse').length).toBeGreaterThanOrEqual(4);
      expect(calls.some((call) => call.name === 'fillRoundedRect' && call.args[0] === -6)).toBe(false);
    }
    renderer.destroy();
  });

  it('places a small knight sword into the fossil ball skeleton’s right hand', () => {
    const harness = createHarness();
    const renderer = new ForegroundDecorationRenderer(harness.scene);
    renderer.render([{ id: 'armed-fossil', type: 'fossilBall', x: 200, y: 400 }]);

    const calls = harness.graphicsCalls[0];
    expect(calls.some((call) => call.name === 'fillTriangle' &&
      JSON.stringify(call.args) === JSON.stringify([87, -24, 60, 10, 69, 16]))).toBe(true);
    expect(calls.some((call) => call.name === 'lineBetween' &&
      JSON.stringify(call.args) === JSON.stringify([63, 15, 55, 29]))).toBe(true);
    expect(calls.some((call) => call.name === 'lineBetween' &&
      JSON.stringify(call.args) === JSON.stringify([57, 10, 72, 19]))).toBe(true);
    renderer.destroy();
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


  it('keeps both dragon wings swept backward and above the head', () => {
    const harness = createHarness();
    const renderer = new ForegroundDecorationRenderer(harness.scene);
    renderer.render([{ id: 'dragon', type: 'fossilDragon', x: 0, y: 0 }]);

    const wingSegments = harness.graphicsCalls[0].filter((call) => call.name === 'lineBetween');
    expect(wingSegments.length).toBeGreaterThanOrEqual(14);
    for (const segment of wingSegments) {
      const [x1, , x2] = segment.args as [number, number, number, number];
      expect(Math.max(x1, x2)).toBeLessThanOrEqual(12);
    }
    expect(wingSegments.some((segment) => Math.min(
      (segment.args as [number, number, number, number])[1],
      (segment.args as [number, number, number, number])[3],
    ) <= -120)).toBe(true);
    renderer.destroy();
  });

  it('separates the dragon mandible from the cranium and upper muzzle', () => {
    const harness = createHarness();
    const renderer = new ForegroundDecorationRenderer(harness.scene);
    renderer.render([{ id: 'dragon', type: 'fossilDragon', x: 0, y: 0 }]);

    const headCalls = harness.graphicsCalls[2];
    const ellipses = headCalls.filter((call) => call.name === 'fillEllipse');
    const [, , craniumWidth] = ellipses[0].args as [number, number, number, number];
    const [muzzleX, muzzleY, muzzleWidth, muzzleHeight] = ellipses[1].args as [number, number, number, number];
    const craniumRight = 88 + craniumWidth / 2;
    const muzzleLeft = muzzleX - muzzleWidth / 2;
    expect(muzzleLeft - craniumRight).toBeGreaterThanOrEqual(6);
    const muzzleBottom = muzzleY + muzzleHeight / 2;

    const mandibleSegments = headCalls
      .filter((call) => call.name === 'lineBetween')
      .filter((call) => {
        const [x1, y1, x2, y2] = call.args as [number, number, number, number];
        return x1 >= 116 && x2 >= 116 && y1 >= 0 && y2 >= 0;
      });
    expect(mandibleSegments.length).toBeGreaterThanOrEqual(3);
    const mandibleTop = Math.min(...mandibleSegments.flatMap((segment) => {
      const [, y1, , y2] = segment.args as [number, number, number, number];
      return [y1, y2];
    }));
    expect(mandibleTop).toBeGreaterThan(muzzleBottom);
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
