import { describe, expect, it } from 'vitest';
import type Phaser from 'phaser';
import { BackgroundDecorationRenderer } from '../../src/rendering/BackgroundDecorationRenderer';
import type { BackgroundDecorationDefinition } from '../../src/level/LevelTypes';

interface FakeContainer {
  x: number;
  y: number;
  angle: number;
  alpha: number;
  depth?: number;
  scaleX: number;
  scaleY: number;
  destroyed: boolean;
  children: unknown[];
  setDepth(value: number): FakeContainer;
  setScale(value: number): FakeContainer;
  setAlpha(value: number): FakeContainer;
  setAngle(value: number): FakeContainer;
  setX(value: number): FakeContainer;
  setY(value: number): FakeContainer;
  add(child: unknown): FakeContainer;
  destroy(fromScene?: boolean): void;
}

interface FakeDrawCall { name: string; args: unknown[] }
interface FakeGraphicsRecord { object: object; calls: FakeDrawCall[] }

function createHarness() {
  const roots: FakeContainer[] = [];
  const graphicsRecords: FakeGraphicsRecord[] = [];
  const tweenConfigs: Array<Record<string, unknown>> = [];
  const killedTargets: object[] = [];

  const add = {
    container: (x: number, y: number): FakeContainer => {
      const container: FakeContainer = {
        x, y, angle: 0, alpha: 1, scaleX: 1, scaleY: 1, destroyed: false, children: [],
        setDepth(value) { this.depth = value; return this; },
        setScale(value) { this.scaleX = value; this.scaleY = value; return this; },
        setAlpha(value) { this.alpha = value; return this; },
        setAngle(value) { this.angle = value; return this; },
        setX(value) { this.x = value; return this; },
        setY(value) { this.y = value; return this; },
        add(child) { this.children.push(child); return this; },
        destroy() { this.destroyed = true; },
      };
      roots.push(container);
      return container;
    },
    graphics: () => {
      const calls: FakeDrawCall[] = [];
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
      graphicsRecords.push({ object: graphics, calls });
      return graphics;
    },
  };

  const scene = {
    add,
    tweens: {
      add: (config: Record<string, unknown>) => { tweenConfigs.push(config); return {}; },
      killTweensOf: (target: object) => { killedTargets.push(target); },
    },
  } as unknown as Phaser.Scene;

  return { scene, roots, graphicsRecords, tweenConfigs, killedTargets };
}

const definitions: BackgroundDecorationDefinition[] = [
  { id: 'pine', type: 'pineTree', x: 100, y: 280, scale: 0.9 },
  { id: 'leafy', type: 'leafyTree', x: 240, y: 280, palette: 'autumn' },
  { id: 'house', type: 'weirdHouse', x: 390, y: 280, opacity: 0.3 },
  { id: 'planet', type: 'planet', x: 540, y: 110, palette: 'alien' },
  { id: 'stars', type: 'starCluster', x: 720, y: 100 },
  { id: 'meteor-shower', type: 'meteorShower', x: 860, y: 150, opacity: 0.16 },
];

describe('BackgroundDecorationRenderer', () => {
  it('creates every library item on a fixed background-only depth with gentle idle animations', () => {
    const harness = createHarness();
    const renderer = new BackgroundDecorationRenderer(harness.scene);

    renderer.render(definitions);

    const backgroundRoots = harness.roots.filter((root) => root.depth !== undefined);
    expect(backgroundRoots).toHaveLength(6);
    expect(backgroundRoots.map((root) => root.depth)).toEqual([-50, -50, -50, -50, -50, -50]);
    expect(backgroundRoots.every((root) => root.children.length > 0)).toBe(true);
    expect(harness.tweenConfigs.length).toBeGreaterThanOrEqual(12);
    expect(harness.tweenConfigs.filter((config) => config.yoyo === false
      && config.repeatDelay === 22500 && config.alpha === 0.24 && typeof config.onRepeat === 'function').length).toBe(4);
    expect(backgroundRoots.some((root) => root.depth === 0 || root.depth === 5)).toBe(false);
    renderer.destroy();
  });

  it('joins the roof and gabled wall edge-to-edge without translucent overlap', () => {
    const harness = createHarness();
    const renderer = new BackgroundDecorationRenderer(harness.scene);
    renderer.render(definitions);

    const houseRoot = harness.roots.find((root) => root.depth === -50 && root.children.length >= 5);
    expect(houseRoot).toBeDefined();
    const houseGraphics = houseRoot!.children
      .map((child) => harness.graphicsRecords.find((record) => record.object === child))
      .filter((record): record is FakeGraphicsRecord => record !== undefined);

    const wallIndex = houseGraphics.findIndex((record) => record.calls.some((call) => call.name === 'moveTo'
      && call.args[0] === -49 && call.args[1] === 0));
    const roofIndex = houseGraphics.findIndex((record) => record.calls.some((call) => call.name === 'moveTo'
      && call.args[0] === -61 && call.args[1] === -72));
    const detailsIndex = houseGraphics.findIndex((record) => record.calls.some((call) => call.name === 'fillRoundedRect'
      && call.args[0] === -35 && call.args[1] === -60));
    const wall = houseGraphics[wallIndex];
    const roof = houseGraphics[roofIndex];
    const details = houseGraphics[detailsIndex];

    expect(wallIndex).toBeGreaterThan(-1);
    expect(roofIndex).toBeGreaterThan(detailsIndex);
    expect(roofIndex).toBeGreaterThan(wallIndex);
    expect(wall.calls.some((call) => call.name === 'fillRoundedRect')).toBe(false);

    // The facade's gable follows the roof's inner edge exactly.
    const wallPoints = wall.calls
      .filter((call) => call.name === 'moveTo' || call.name === 'lineTo')
      .map((call) => call.args);
    expect(wallPoints).toContainEqual([-48, -63]);
    expect(wallPoints).toContainEqual([-4, -109]);
    expect(wallPoints).toContainEqual([47, -63]);
    expect(roof.calls.some((call) => call.name === 'lineTo'
      && call.args[0] === 47 && call.args[1] === -63)).toBe(true);
    expect(roof.calls.some((call) => call.name === 'lineTo'
      && call.args[0] === -4 && call.args[1] === -109)).toBe(true);
    expect(roof.calls.some((call) => call.name === 'lineTo'
      && call.args[0] === -48 && call.args[1] === -63)).toBe(true);

    const windowIndex = details.calls.findIndex((call) => call.name === 'fillRoundedRect'
      && call.args[0] === -35 && call.args[1] === -60);
    expect(details.calls[windowIndex - 1]).toMatchObject({ name: 'fillStyle', args: [0x20323b, 0.07] });
    renderer.destroy();
  });

  it('keeps the planet ring centred and layered behind and in front of the sphere', () => {
    const harness = createHarness();
    const renderer = new BackgroundDecorationRenderer(harness.scene);
    renderer.render(definitions);

    const planetRoot = harness.roots.find((root) => root.depth === -50 && root.children.length === 5);
    expect(planetRoot).toBeDefined();
    const rootChildren = planetRoot!.children;
    const bodyIndex = rootChildren.findIndex((child) => harness.graphicsRecords.some((record) => record.object === child
      && record.calls.some((call) => call.name === 'fillCircle' && call.args[0] === 0 && call.args[1] === 0 && call.args[2] === 55)));
    expect(bodyIndex).toBe(2);
    expect(rootChildren[1]).toHaveProperty('children');
    expect(rootChildren[3]).toHaveProperty('children');

    const backGraphics = harness.graphicsRecords.find((record) => record.object === (rootChildren[1] as FakeContainer).children[0]);
    const frontGraphics = harness.graphicsRecords.find((record) => record.object === (rootChildren[3] as FakeContainer).children[0]);
    expect(backGraphics).toBeDefined();
    expect(frontGraphics).toBeDefined();
    expect(backGraphics!.calls.some((call) => call.name === 'strokeEllipse')).toBe(false);
    expect(frontGraphics!.calls.some((call) => call.name === 'strokeEllipse')).toBe(false);
    expect(Number(backGraphics!.calls.find((call) => call.name === 'moveTo')?.args[0])).toBeCloseTo(-83);
    expect(Number(backGraphics!.calls.find((call) => call.name === 'moveTo')?.args[1])).toBeCloseTo(0);
    expect(Number(frontGraphics!.calls.find((call) => call.name === 'moveTo')?.args[0])).toBeCloseTo(83);
    expect(Number(frontGraphics!.calls.find((call) => call.name === 'moveTo')?.args[1])).toBeCloseTo(0);
    expect(harness.tweenConfigs.some((config) => config.duration === 12500)).toBe(false);
    expect(harness.tweenConfigs.some((config) => config.angle === 12)).toBe(false);
    renderer.destroy();
  });

  it('creates a quiet four-meteor shower with star heads and long gaps between passes', () => {
    const harness = createHarness();
    const renderer = new BackgroundDecorationRenderer(harness.scene);
    renderer.render(definitions);

    const meteorRoot = harness.roots.find((root) => root.depth === -50 && root.children.length === 4
      && root.children.every((child) => (child as FakeContainer).children.length === 2));
    expect(meteorRoot).toBeDefined();
    expect((meteorRoot!.children[3] as FakeContainer).angle).toBe(-50);
    const flightTweens = harness.tweenConfigs.filter((config) => config.repeatDelay === 22500 && config.yoyo === false);
    expect(flightTweens).toHaveLength(4);
    expect(flightTweens.every((config) => typeof config.duration === 'number' && config.duration < 1800
      && config.alpha === 0.24 && typeof config.onRepeat === 'function')).toBe(true);
    expect(new Set(flightTweens.map((config) => config.x)).size).toBeGreaterThan(1);
    renderer.destroy();
  });

  it('stops idle motion in Reduced Motion mode and resumes it when motion is enabled', () => {
    const harness = createHarness();
    const renderer = new BackgroundDecorationRenderer(harness.scene);
    renderer.render(definitions);
    const initialTweenCount = harness.tweenConfigs.length;

    renderer.setReducedMotion(true);
    expect(harness.killedTargets.length).toBeGreaterThan(0);
    expect(harness.roots.filter((root) => root.depth !== undefined).every((root) => !root.destroyed)).toBe(true);

    renderer.setReducedMotion(false);
    expect(harness.tweenConfigs.length).toBeGreaterThan(initialTweenCount);
    renderer.clear();
    expect(harness.roots.filter((root) => root.depth !== undefined).every((root) => root.destroyed)).toBe(true);
    renderer.destroy();
  });
});
