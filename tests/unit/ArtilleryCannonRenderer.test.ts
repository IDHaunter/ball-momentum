import { describe, expect, it } from 'vitest';
import {
  ArtilleryCannonRenderer,
  type ArtilleryCannonSceneLike,
  type CannonContainerLike,
  type CannonGraphicsLike,
} from '../../src/rendering/ArtilleryCannonRenderer';

function createRendererHarness() {
  const containers: Array<{
    x: number; y: number; rotation: number; destroyed: boolean;
    add(child: object | object[]): unknown;
    setDepth(value: number): unknown;
    setPosition(x: number, y: number): unknown;
    setRotation(value: number): unknown;
    setScale(x: number, y?: number): unknown;
    destroy(): void;
  }> = [];
  const graphicsCalls: Array<Array<{ name: string; args: unknown[] }>> = [];

  const makeGraphics = (): CannonGraphicsLike => {
    const calls: Array<{ name: string; args: unknown[] }> = [];
    graphicsCalls.push(calls);
    const api: CannonGraphicsLike = {
      clear() { calls.push({ name: 'clear', args: [] }); return this; },
      setScale() { return this; }, setDepth() { return this; },
      fillStyle(color: number, alpha?: number) { calls.push({ name: 'fillStyle', args: [color, alpha] }); return this; },
      lineStyle(width: number, color: number, alpha?: number) { calls.push({ name: 'lineStyle', args: [width, color, alpha] }); return this; },
      fillCircle(x: number, y: number, radius: number) { calls.push({ name: 'fillCircle', args: [x, y, radius] }); return this; },
      strokeCircle(x: number, y: number, radius: number) { calls.push({ name: 'strokeCircle', args: [x, y, radius] }); return this; },
      fillRoundedRect(x: number, y: number, width: number, height: number, radius: number) { calls.push({ name: 'fillRoundedRect', args: [x, y, width, height, radius] }); return this; },
      strokeRoundedRect(x: number, y: number, width: number, height: number, radius: number) { calls.push({ name: 'strokeRoundedRect', args: [x, y, width, height, radius] }); return this; },
      lineBetween(x1: number, y1: number, x2: number, y2: number) { calls.push({ name: 'lineBetween', args: [x1, y1, x2, y2] }); return this; },
      beginPath() { calls.push({ name: 'beginPath', args: [] }); return this; },
      moveTo(x: number, y: number) { calls.push({ name: 'moveTo', args: [x, y] }); return this; },
      lineTo(x: number, y: number) { calls.push({ name: 'lineTo', args: [x, y] }); return this; },
      closePath() { calls.push({ name: 'closePath', args: [] }); return this; },
      fillPath() { calls.push({ name: 'fillPath', args: [] }); return this; },
      strokePath() { calls.push({ name: 'strokePath', args: [] }); return this; },
      destroy() {},
    };
    return api;
  };

  const makeContainer = (x: number, y: number): CannonContainerLike => {
    const item = {
      x, y, rotation: 0, destroyed: false,
      add(_child: object | object[]) { return this; },
      setDepth(_value: number) { return this; },
      setPosition(px: number, py: number) { this.x = px; this.y = py; return this; },
      setRotation(value: number) { this.rotation = value; return this; },
      setScale(_x: number, _y?: number) { return this; },
      destroy() { this.destroyed = true; },
    };
    containers.push(item);
    return item;
  };

  const scene: ArtilleryCannonSceneLike = {
    add: { container: makeContainer, graphics: makeGraphics },
  };
  return { renderer: new ArtilleryCannonRenderer(scene, 10, 20), containers, graphicsCalls };
}

describe('ArtilleryCannonRenderer', () => {
  it('keeps the periscope upright independently of the rolling wheel', () => {
    const harness = createRendererHarness();
    harness.renderer.update(16, { x: 180, y: 240 }, Math.PI * 0.92, -0.3);

    const wheelRoot = harness.containers[0]!;
    const eyeRoot = harness.containers[3]!;
    expect(wheelRoot.rotation).toBeCloseTo(Math.PI * 0.92);
    expect(eyeRoot.rotation).toBe(0);
    expect(eyeRoot.x).toBe(180);
    expect(eyeRoot.y).toBe(240);
    harness.renderer.dispose();
  });

  it('draws a lengthened tapered barrel without a spherical muzzle cap', () => {
    const harness = createRendererHarness();
    harness.renderer.update(16, { x: 0, y: 0 }, 0, 0);

    const barrelCalls = harness.graphicsCalls[0]!;
    expect(barrelCalls.some((call) => call.name === 'lineTo' && call.args[0] === 73)).toBe(true);
    expect(barrelCalls.some((call) => call.name === 'fillCircle'
      && call.args[0] === 53 && call.args[1] === 0 && call.args[2] === 9.2)).toBe(false);
    harness.renderer.dispose();
  });
});
