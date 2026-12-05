import { describe, expect, it } from 'vitest';
import type Phaser from 'phaser';
import { RescueCageRenderer } from '../../src/rendering/RescueCageRenderer';

interface GraphicsCall { objectId: number; name: string; args: unknown[]; }

function createHarness() {
  const calls: GraphicsCall[] = [];
  const destroyed: number[] = [];
  let nextId = 0;
  const add = {
    graphics: () => {
      const objectId = nextId++;
      let graphics: Phaser.GameObjects.Graphics;
      graphics = new Proxy({}, {
        get: (_target, property) => (...args: unknown[]) => {
          calls.push({ objectId, name: String(property), args });
          if (property === 'destroy') destroyed.push(objectId);
          return graphics;
        },
      }) as Phaser.GameObjects.Graphics;
      return graphics;
    },
  };
  return { scene: { add } as unknown as Phaser.Scene, calls, destroyed };
}

describe('RescueCageRenderer', () => {
  it('draws a sad bespectacled prisoner, a wooden cage and a smoking torch before release', () => {
    const harness = createHarness();
    const renderer = new RescueCageRenderer(harness.scene);
    renderer.create('cage-a', 500, 700);

    expect(harness.calls.some((call) => call.objectId === 0 && call.name === 'lineBetween')).toBe(true);
    expect(harness.calls.filter((call) => call.objectId === 2 && call.name === 'strokeCircle').length).toBeGreaterThanOrEqual(2);
    expect(harness.calls.some((call) => call.objectId === 2 && call.name === 'strokePath')).toBe(true);
    expect(harness.calls.some((call) => call.objectId === 3 && call.name === 'strokePath')).toBe(true);
    const prisonerBall = harness.calls.find((call) => call.objectId === 2 && call.name === 'fillCircle' && call.args[2] === 18);
    expect(prisonerBall?.args.slice(0, 3)).toEqual([500, 672, 18]);

    const torchPathStart = harness.calls.findIndex((call) => call.objectId === 3 && call.name === 'moveTo');
    const torchPath = harness.calls.slice(torchPathStart, torchPathStart + 3);
    expect(torchPath.map((call) => [call.name, ...call.args])).toEqual([
      ['moveTo', 564, 649],
      ['lineTo', 583, 649],
      ['lineTo', 575, 659],
    ]);
    // The front crossbar sits below the top rail, not across the captive's face.
    expect(harness.calls.some((call) => call.objectId === 1 && call.name === 'lineBetween'
      && call.args[1] === 620 && call.args[3] === 620)).toBe(true);

    renderer.destroy();
    expect(harness.destroyed).toHaveLength(5);
  });

  it('lights the adjacent torch and sends the nerd ball upward with a spinning propeller', () => {
    const harness = createHarness();
    const renderer = new RescueCageRenderer(harness.scene);
    renderer.create('cage-a', 500, 700);
    expect(renderer.activate('cage-a')).toBe(true);
    expect(renderer.activate('cage-a')).toBe(false);

    renderer.update(120);
    expect(harness.calls.some((call) => call.objectId === 3 && call.name === 'fillStyle' && call.args[0] === 0xff922f)).toBe(true);
    expect(harness.calls.some((call) => call.objectId === 2 && call.name === 'fillRect')).toBe(true);
    const initialPrisonerX = harness.calls.find((call) => call.objectId === 2 && call.name === 'fillCircle')?.args[0];
    renderer.update(400);
    const laterPrisonerCalls = harness.calls.filter((call) => call.objectId === 2 && call.name === 'fillCircle');
    expect(laterPrisonerCalls.at(-1)?.args[0]).not.toBe(initialPrisonerX);

    for (let frame = 0; frame < 27; frame += 1) renderer.update(100);

    const latestPrisonerClear = harness.calls.map((call, index) => ({ call, index }))
      .filter(({ call }) => call.objectId === 2 && call.name === 'clear').at(-1)?.index ?? 0;
    expect(harness.calls.slice(latestPrisonerClear + 1).some((call) => call.objectId === 2 && call.name === 'fillCircle')).toBe(false);
    renderer.destroy();
  });

  it('keeps the propeller passenger visible while it climbs well above the world before fading', () => {
    const harness = createHarness();
    const renderer = new RescueCageRenderer(harness.scene);
    renderer.create('cage-a', 500, 700);
    renderer.activate('cage-a');

    for (let frame = 0; frame < 21; frame += 1) renderer.update(100);
    const prisonerCalls = harness.calls.filter((call) => call.objectId === 2);
    const latestClear = prisonerCalls.map((call) => call.name).lastIndexOf('clear');
    const visibleFlightCalls = prisonerCalls.slice(latestClear + 1);
    const lastBall = visibleFlightCalls.filter((call) => call.name === 'fillCircle' && call.args[2] === 18).at(-1);
    expect(Number(lastBall?.args[1])).toBeLessThan(0);
    expect(visibleFlightCalls.some((call) => call.name === 'fillRect')).toBe(true);
    expect(visibleFlightCalls.some((call) => call.name === 'setAlpha' && call.args[0] === 1)).toBe(true);

    for (let frame = 0; frame < 7; frame += 1) renderer.update(100);
    const finalPrisonerCalls = harness.calls.filter((call) => call.objectId === 2);
    const finalClear = finalPrisonerCalls.map((call) => call.name).lastIndexOf('clear');
    expect(finalPrisonerCalls.slice(finalClear + 1).some((call) => call.name === 'fillCircle')).toBe(false);
    renderer.destroy();
  });

  it('changes the captive from a sad face to a smile during the propeller escape', () => {
    const harness = createHarness();
    const renderer = new RescueCageRenderer(harness.scene);
    renderer.create('cage-a', 500, 700);

    const sadMouth = harness.calls.filter((call) => call.objectId === 2 && call.name === 'lineTo').slice(-2);
    expect(sadMouth.map((call) => call.args[1])).toEqual([679.8, 682.2]);

    expect(renderer.activate('cage-a')).toBe(true);
    renderer.update(100);
    const happyMouth = harness.calls.filter((call) => call.objectId === 2 && call.name === 'lineTo').slice(-3);
    expect(happyMouth.map((call) => call.args[1])).toEqual([expect.any(Number), expect.any(Number), expect.any(Number)]);
    expect(Number(happyMouth[0].args[1])).toBeGreaterThan(Number(happyMouth[2].args[1]));
    expect(Number(happyMouth[1].args[1])).toBeGreaterThan(Number(happyMouth[2].args[1]));
    renderer.destroy();
  });

  it('leaves a settled pile of broken planks beside the torch after the collapse animation', () => {
    const harness = createHarness();
    const renderer = new RescueCageRenderer(harness.scene);
    renderer.create('cage-a', 500, 700);
    renderer.activate('cage-a');

    for (let frame = 0; frame < 8; frame += 1) renderer.update(100);
    const settledPileCalls = harness.calls.filter((call) => call.objectId === 4);
    expect(settledPileCalls.some((call) => call.name === 'lineBetween')).toBe(true);
    expect(settledPileCalls.some((call) => call.name === 'fillCircle')).toBe(true);

    renderer.update(100);
    expect(harness.calls.filter((call) => call.objectId === 4)).toHaveLength(settledPileCalls.length);
    renderer.destroy();
  });

  it('keeps the captive still when Reduced Motion is enabled', () => {
    const harness = createHarness();
    const renderer = new RescueCageRenderer(harness.scene);
    renderer.create('cage-a', 500, 700);
    renderer.setReducedMotion(true);
    renderer.update(1000);

    const prisonerLayer = harness.calls.filter((call) => call.objectId === 2);
    const latestClear = prisonerLayer.map((call) => call.name).lastIndexOf('clear');
    const firstBall = prisonerLayer.slice(latestClear + 1)
      .find((call) => call.name === 'fillCircle' && call.args[2] === 18);
    expect(firstBall?.args.slice(0, 2)).toEqual([500, 672]);
    renderer.destroy();
  });

  it('hides the prisoner immediately after release when Reduced Motion is enabled', () => {
    const harness = createHarness();
    const renderer = new RescueCageRenderer(harness.scene);
    renderer.create('cage-a', 500, 700);
    renderer.setReducedMotion(true);
    expect(renderer.activate('cage-a')).toBe(true);
    renderer.update(1000);
    const prisonerLayer = harness.calls.filter((call) => call.objectId === 2);
    const latestClear = prisonerLayer.map((call) => call.name).lastIndexOf('clear');
    expect(prisonerLayer.slice(latestClear + 1).some((call) => call.name === 'fillCircle')).toBe(false);
    expect(harness.calls.some((call) => call.objectId === 3 && call.name === 'fillStyle' && call.args[0] === 0xff922f)).toBe(true);
    renderer.destroy();
  });
});
