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
  const sceneTime = { now: 0 };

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
      const state = { alpha: 1, scaleX: 1, scaleY: 1 };
      let graphics: object;
      graphics = new Proxy(state, {
        get: (target, property) => {
          if (property === 'alpha') return target.alpha;
          if (property === 'scaleX') return target.scaleX;
          if (property === 'scaleY') return target.scaleY;
          if (property === 'setAlpha') {
            return (value: number) => { target.alpha = value; return graphics; };
          }
          if (property === 'setScale') {
            return (value: number) => {
              target.scaleX = value;
              target.scaleY = value;
              calls.push({ name: 'setScale', args: [value] });
              return graphics;
            };
          }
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
    time: sceneTime,
    tweens: {
      add: (config: Record<string, unknown>) => { tweenConfigs.push(config); return {}; },
      killTweensOf: (target: object) => { killedTargets.push(target); },
    },
  } as unknown as Phaser.Scene;

  return { scene, roots, graphicsRecords, tweenConfigs, killedTargets, sceneTime };
}

const definitions: BackgroundDecorationDefinition[] = [
  { id: 'pine', type: 'pineTree', x: 100, y: 280, scale: 0.9 },
  { id: 'leafy', type: 'leafyTree', x: 240, y: 280, palette: 'autumn' },
  { id: 'house', type: 'weirdHouse', x: 390, y: 280, opacity: 0.3 },
  { id: 'planet', type: 'planet', x: 540, y: 110, palette: 'alien' },
  { id: 'stars', type: 'starCluster', x: 720, y: 100 },
  { id: 'meteor-shower', type: 'meteorShower', x: 860, y: 150, opacity: 0.34 },
  { id: 'snowman', type: 'snowman', x: 940, y: 280, scale: 0.8, opacity: 0.36 },
  { id: 'distress-asteroid', type: 'signalAsteroid', x: 1040, y: 160, scale: 0.9, opacity: 0.38 },
];

describe('BackgroundDecorationRenderer', () => {
  it('creates every library item on a fixed background-only depth with gentle idle animations', () => {
    const harness = createHarness();
    const renderer = new BackgroundDecorationRenderer(harness.scene);

    renderer.render(definitions);

    const backgroundRoots = harness.roots.filter((root) => root.depth !== undefined);
    expect(backgroundRoots).toHaveLength(8);
    expect(backgroundRoots.map((root) => root.depth)).toEqual([-50, -50, -50, -50, -50, -50, -50, -50]);
    expect(backgroundRoots.every((root) => root.children.length > 0)).toBe(true);
    expect(harness.tweenConfigs.length).toBeGreaterThanOrEqual(12);
    expect(harness.tweenConfigs.filter((config) => config.yoyo === false
      && config.repeatDelay === 12500 && config.ease === 'Linear'
      && typeof config.onUpdate === 'function' && typeof config.onRepeat === 'function').length).toBe(4);
    expect(backgroundRoots.some((root) => root.depth === 0 || root.depth === 5)).toBe(false);
    renderer.destroy();
  });

  it('renders an upper-half village around a smaller blinking lighthouse on the signal asteroid', () => {
    const harness = createHarness();
    const renderer = new BackgroundDecorationRenderer(harness.scene);
    renderer.render(definitions);

    const asteroid = harness.roots.find((root) => root.x === 1040 && root.y === 160);
    expect(asteroid).toBeDefined();
    expect(asteroid?.depth).toBe(-50);
    expect(asteroid?.alpha).toBe(0.38);
    expect((asteroid?.children.length ?? 0)).toBeGreaterThanOrEqual(13);

    const settlementAnchors: Array<[number, number]> = [
      [-69, -12], [-82, -13], [-66, -1], [-41, -13], [-27, -7], [-15, -5],
      [19, -19], [42, -9], [58, -3], [73, -4], [-48, -25], [46, -25],
    ];
    const miniatureSettlement = harness.roots.filter((candidate) => settlementAnchors.some(
      ([x, y]) => candidate.x === x && candidate.y === y,
    ));
    expect(miniatureSettlement).toHaveLength(12);
    expect(miniatureSettlement.every((item) => item.scaleX <= 0.38 && item.children.length > 0)).toBe(true);
    expect(miniatureSettlement.filter((item) => item.children.length >= 5)).toHaveLength(7);
    expect(miniatureSettlement.every((item) => item.y < 0)).toBe(true);
    expect(miniatureSettlement.some((item) => item.x > -25 && item.x < 25)).toBe(true);
    expect(miniatureSettlement.some((item) => item.y > -8)).toBe(true);
    expect(miniatureSettlement.some((item) => item.y <= -19)).toBe(true);

    const asteroidDrawCalls = harness.graphicsRecords.flatMap((record) => record.calls);
    expect(asteroidDrawCalls.some((call) => call.name === 'lineTo'
      && call.args[0] === -37 && call.args[1] === -49)).toBe(true);
    expect(asteroidDrawCalls.some((call) => call.name === 'lineTo'
      && call.args[0] === 31 && call.args[1] === -43)).toBe(true);

    const lighthouse = asteroid!.children.find((child) => {
      const container = child as FakeContainer;
      return container.x === 0 && container.y === -15.9;
    }) as FakeContainer | undefined;
    expect(lighthouse).toBeDefined();
    expect(lighthouse?.scaleX).toBe(0.7);
    expect(lighthouse?.scaleY).toBe(0.7);
    expect(lighthouse?.children.length).toBe(7);

    const drawCalls = harness.graphicsRecords.flatMap((record) => record.calls);
    // The old lighthouse crossbar was removed; its tower is now a tapered silhouette.
    expect(drawCalls.some((call) => call.name === 'moveTo'
      && call.args[0] === -8 && call.args[1] === -99)).toBe(false);
    expect(drawCalls.some((call) => call.name === 'lineTo'
      && call.args[0] === 6.5 && call.args[1] === -101)).toBe(true);

    const blinkTweens = harness.tweenConfigs.filter((config) => config.alpha === 0.2 || config.alpha === 0.06 || config.alpha === 0.34);
    expect(blinkTweens.length).toBeGreaterThanOrEqual(4);
    expect(blinkTweens.every((config) => config.repeat === -1 && config.yoyo === true)).toBe(true);
    expect(blinkTweens.some((config) => config.duration === 360)).toBe(true);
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

  it('keeps meteors invisible before flight, uses a tiny dim trail, and flashes the star head before burn-out', () => {
    const harness = createHarness();
    const renderer = new BackgroundDecorationRenderer(harness.scene);
    renderer.render(definitions);

    const meteorRoot = harness.roots.find((root) => root.depth === -50 && root.children.length === 4
      && root.children.every((child) => (child as FakeContainer).children.length === 2));
    expect(meteorRoot).toBeDefined();
    expect(meteorRoot!.alpha).toBe(0.34);

    const meteors = meteorRoot!.children as FakeContainer[];
    expect(meteors.every((meteor) => meteor.alpha === 0)).toBe(true);
    expect(meteors.every((meteor) => meteor.children.every((child) => (child as FakeContainer).alpha === 0))).toBe(true);

    const flightTweens = harness.tweenConfigs.filter((config) => config.repeatDelay === 12500 && config.yoyo === false);
    expect(flightTweens).toHaveLength(4);
    expect(flightTweens.every((config) => typeof config.duration === 'number' && config.duration < 1800
      && config.ease === 'Linear' && config.alpha === undefined
      && typeof config.onUpdate === 'function' && typeof config.onRepeat === 'function')).toBe(true);
    expect(flightTweens.every((config) => Number(config.delay) < 2800)).toBe(true);
    expect(new Set(flightTweens.map((config) => config.x)).size).toBeGreaterThan(1);

    for (const config of flightTweens) {
      const target = config.targets as FakeContainer;
      expect(Number(config.y)).toBeGreaterThan(target.y);
      expect(target.angle).toBe(0);
    }

    const firstFlight = flightTweens[0];
    const firstMeteor = firstFlight.targets as FakeContainer;
    const trail = firstMeteor.children[0] as { alpha: number; setAlpha(value: number): unknown };
    const head = firstMeteor.children[1] as { alpha: number; scaleX: number; setAlpha(value: number): unknown; setScale(value: number): unknown };
    const updateMeteor = firstFlight.onUpdate as () => void;
    const initialY = firstMeteor.y;
    const endY = Number(firstFlight.y);
    const alphaAt = (progress: number): number => {
      firstMeteor.setY(initialY + (endY - initialY) * progress);
      updateMeteor();
      return head.alpha;
    };

    // Even if Phaser invokes onUpdate while a delayed tween is waiting, the
    // star and its trail must remain completely hidden at the start point.
    alphaAt(0);
    expect(firstMeteor.alpha).toBe(0);
    expect(trail.alpha).toBe(0);
    expect(head.alpha).toBe(0);

    const earlyBrightness = alphaAt(0.2);
    const laterBrightness = alphaAt(0.4);
    expect(laterBrightness / earlyBrightness).toBeCloseTo(4, 1);
    expect(trail.alpha).toBe(1);
    const trailRecord = harness.graphicsRecords.find((record) => record.object === trail);
    expect(trailRecord).toBeDefined();
    const currentTrailCalls = (): FakeDrawCall[] => {
      const lastClear = trailRecord!.calls.map((call) => call.name).lastIndexOf('clear');
      return trailRecord!.calls.slice(lastClear + 1);
    };
    const firstTrailStyles = currentTrailCalls().filter((call) => call.name === 'lineStyle').map((call) => call.args);
    expect(firstTrailStyles).toEqual([
      [2.2, 0x9ebdca, 0.15],
      [0.9, 0xd7e9ef, 0.09],
    ]);
    const firstTrailShape = currentTrailCalls().filter((call) => call.name === 'lineTo').map((call) => call.args);
    expect(firstTrailShape).toHaveLength(6);
    const trailEndPoints = firstTrailShape.map((point) => point as number[]);
    expect(Math.max(...trailEndPoints.map(([x]) => x)) - Math.min(...trailEndPoints.map(([x]) => x)))
      .toBeLessThan(13);

    harness.sceneTime.now = 420;
    alphaAt(0.4);
    const secondTrailShape = currentTrailCalls().filter((call) => call.name === 'lineTo').map((call) => call.args);
    expect(secondTrailShape).not.toEqual(firstTrailShape);
    expect(currentTrailCalls().filter((call) => call.name === 'lineStyle').map((call) => call.args))
      .toEqual(firstTrailStyles);

    const preFlashBrightness = alphaAt(0.92);
    const flashBrightness = alphaAt(0.94);
    expect(flashBrightness).toBe(1);
    expect(preFlashBrightness).toBeGreaterThan(0.9);
    expect(head.scaleX).toBe(1.35);
    const burnOutBrightness = alphaAt(0.99);
    expect(burnOutBrightness).toBeLessThan(0.2);
    expect(burnOutBrightness).toBeLessThan(flashBrightness);
    alphaAt(1);
    expect(firstMeteor.alpha).toBe(0);
    expect(trail.alpha).toBe(0);
    expect(head.alpha).toBe(0);
    expect(head.scaleX).toBe(1);

    const onRepeat = firstFlight.onRepeat as () => void;
    firstMeteor.setAlpha(1);
    trail.setAlpha(1);
    head.setAlpha(1);
    onRepeat();
    expect(firstMeteor.alpha).toBe(0);
    expect(trail.alpha).toBe(0);
    expect(head.alpha).toBe(0);
    expect(head.scaleX).toBe(1);
    renderer.destroy();
  });

  it('draws a goofy snowman with twig arms, a carrot nose, scarf, hat, and subtle idle motion', () => {
    const harness = createHarness();
    const renderer = new BackgroundDecorationRenderer(harness.scene);
    renderer.render(definitions);

    const snowmanRoot = harness.roots.find((root) => root.depth === -50 && root.x === 940);
    expect(snowmanRoot).toBeDefined();
    expect(snowmanRoot!.children.length).toBeGreaterThanOrEqual(6);

    const snowmanGraphics = snowmanRoot!.children
      .map((child) => harness.graphicsRecords.find((record) => record.object === child))
      .filter((record): record is FakeGraphicsRecord => record !== undefined);
    expect(snowmanGraphics.some((record) => record.calls.some((call) => call.name === 'fillCircle'
      && call.args[0] === 0 && call.args[1] === -29 && call.args[2] === 25.5))).toBe(true);
    const bodyGraphics = snowmanGraphics.find((record) => record.calls.some((call) => call.name === 'fillCircle'
      && call.args[0] === 0 && call.args[1] === -29));
    expect(bodyGraphics).toBeDefined();
    const snowballCircles = bodyGraphics!.calls.filter((call) => call.name === 'fillCircle').slice(0, 3);
    expect(snowballCircles).toHaveLength(3);
    for (let index = 0; index < snowballCircles.length - 1; index += 1) {
      const first = snowballCircles[index].args.map(Number);
      const second = snowballCircles[index + 1].args.map(Number);
      expect(Math.hypot(first[0] - second[0], first[1] - second[1]))
        .toBeGreaterThanOrEqual(first[2] + second[2]);
    }
    expect(snowmanGraphics.some((record) => record.calls.some((call) => call.name === 'lineTo'
      && call.args[0] === 35 && call.args[1] === -111))).toBe(true);
    expect(snowmanGraphics.every((record) => !record.calls.some((call) => call.name === 'fillCircle'
      && [-59, -43, -27].includes(Number(call.args[1]))))).toBe(true);

    const eyeContainers = snowmanRoot!.children.filter((child) => {
      const container = child as FakeContainer;
      return (container.x === -7 && container.y === -123) || (container.x === 7 && container.y === -121);
    }) as FakeContainer[];
    expect(eyeContainers).toHaveLength(2);
    expect(eyeContainers.every((eye) => eye.children.length === 2)).toBe(true);
    expect(snowmanRoot!.children.some((child) => (child as FakeContainer).children.length > 0)).toBe(true);
    const scarfRoot = harness.roots.find((item) => item.x === 0 && item.y === -96);
    expect(scarfRoot).toBeDefined();
    const scarfBandGraphics = harness.graphicsRecords.find((record) => record.object === scarfRoot!.children[0]);
    expect(scarfBandGraphics?.calls).toContainEqual({ name: 'fillRoundedRect', args: [-14, -3.5, 28, 7, 3.5] });
    expect(harness.tweenConfigs.some((config) => config.duration === 3000 && config.angle === 3.2)).toBe(true);
    expect(harness.tweenConfigs.some((config) => config.duration === 3600 && config.angle === -9.5)).toBe(true);

    const leftPupil = eyeContainers[0].children[1] as FakeContainer;
    const rightPupil = eyeContainers[1].children[1] as FakeContainer;
    renderer.updatePlayerPosition(1500, 280, 16);
    expect(leftPupil.x).toBeGreaterThan(0);
    expect(leftPupil.x).toBeLessThan(2.1);
    for (let frame = 0; frame < 20; frame += 1) renderer.updatePlayerPosition(1500, 280, 16);
    expect(leftPupil.x).toBeGreaterThan(1.9);
    expect(rightPupil.x).toBeGreaterThan(1.9);
    expect(Math.hypot(leftPupil.x, leftPupil.y)).toBeLessThanOrEqual(2.1);
    expect(Math.hypot(rightPupil.x, rightPupil.y)).toBeLessThanOrEqual(2.1);

    renderer.setReducedMotion(true);
    expect(leftPupil.x).toBe(0);
    expect(leftPupil.y).toBe(0);
    expect(rightPupil.x).toBe(0);
    expect(rightPupil.y).toBe(0);
    renderer.updatePlayerPosition(100, 280, 1000);
    expect(leftPupil.x).toBe(0);
    expect(rightPupil.x).toBe(0);
    renderer.destroy();
  });


  it('makes the snowman pupils smoothly follow the player without leaving the eyes', () => {
    const harness = createHarness();
    const renderer = new BackgroundDecorationRenderer(harness.scene);
    renderer.render(definitions);

    const snowmanRoot = harness.roots.find((root) => root.depth === -50 && root.x === 940);
    expect(snowmanRoot).toBeDefined();
    const eyes = snowmanRoot!.children.filter((child) => {
      const eye = child as FakeContainer;
      return eye.y < -115 && eye.y > -130 && Math.abs(eye.x) < 10 && eye.children.length === 2;
    }) as FakeContainer[];
    const pupils = eyes.map((eye) => eye.children[1] as FakeContainer);
    expect(pupils).toHaveLength(2);

    renderer.updatePlayerPosition(100, 0, 16);
    expect(pupils.every((pupil) => pupil.x < 0)).toBe(true);
    expect(pupils.every((pupil) => pupil.x > -2.1)).toBe(true);
    for (let frame = 0; frame < 20; frame += 1) renderer.updatePlayerPosition(100, 0, 16);
    expect(pupils.every((pupil) => pupil.x < -1.9)).toBe(true);
    expect(pupils.every((pupil) => Math.hypot(pupil.x, pupil.y) <= 2.1)).toBe(true);

    renderer.updatePlayerPosition(1500, 0, 250);
    expect(pupils.every((pupil) => pupil.x > 0)).toBe(true);
    expect(pupils.every((pupil) => Math.hypot(pupil.x, pupil.y) <= 2.1)).toBe(true);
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
