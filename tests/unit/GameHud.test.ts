import { describe, expect, it, vi } from 'vitest';
import { GameHud } from '../../src/ui/GameHud';

class FakeElement {
  className = '';
  textContent = '';
  hidden = false;
  title = '';
  type = '';
  dataset: Record<string, string> = {};
  children: FakeElement[] = [];
  attributes = new Map<string, string>();
  classList = { toggle: (_name: string, _force?: boolean) => undefined };

  append(...children: FakeElement[]): void { this.children.push(...children); }
  setAttribute(name: string, value: string): void { this.attributes.set(name, value); }
  addEventListener(_type: string, _listener: () => void): void {}
}

describe('GameHud statue progress indicator', () => {
  it('uses the Statue of Liberty emoji and a compact numeric count instead of a text label', () => {
    vi.stubGlobal('document', { createElement: () => new FakeElement() });
    try {
      const root = new FakeElement();
      const hud = new GameHud(root as unknown as HTMLElement, { pause: vi.fn(), restart: vi.fn() });
      hud.setStatueProgress({ completed: 2, total: 3, remaining: 1, complete: false });

      const panel = root.children[0];
      const left = panel?.children.find((child) => child.className === 'hud-left');
      const indicator = left?.children.find((child) => child.className === 'statue-indicator');
      expect(indicator?.hidden).toBe(false);
      expect(indicator?.children.map((child) => child.textContent)).toEqual(['🗽', '2 / 3']);
      expect(indicator?.attributes.get('aria-label')).toBe('Activated statues progress');
    } finally {
      vi.unstubAllGlobals();
    }
  });
});


describe('GameHud rocket objective progress', () => {
  it('shows the rocket counter and combines remaining statue and rocket requirements', () => {
    vi.stubGlobal('document', { createElement: () => new FakeElement() });
    try {
      const root = new FakeElement();
      const hud = new GameHud(root as unknown as HTMLElement, { pause: vi.fn(), restart: vi.fn() });
      hud.setStatueProgress({ completed: 1, total: 2, remaining: 1, complete: false });
      hud.setRocketProgress({ completed: 0, total: 1, remaining: 1, complete: false });
      const panel = root.children[0];
      const left = panel?.children.find((child) => child.className === 'hud-left');
      const indicator = left?.children.find((child) => child.className.includes('rocket-indicator'));
      expect(indicator?.hidden).toBe(false);
      expect(indicator?.children.map((child) => child.textContent)).toEqual(['🚀', '0 / 1']);

      const requirement = panel?.children.find((child) => child.className === 'portal-requirement');
      hud.showGoalBlocked({ completed: 1, total: 2, remaining: 1 });
      expect(requirement?.textContent).toBe('PORTAL LOCKED · ACTIVATE 1 STATUE · LAUNCH 1 ROCKET');
      hud.setStatueProgress({ completed: 2, total: 2, remaining: 0, complete: true });
      expect(requirement?.textContent).toBe('PORTAL LOCKED · LAUNCH 1 ROCKET');
      hud.setRocketProgress({ completed: 1, total: 1, remaining: 0, complete: true });
      expect(requirement?.hidden).toBe(true);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});


describe('GameHud level timer', () => {
  it('shows elapsed level time with tenths of a second and clamps invalid values', () => {
    vi.stubGlobal('document', { createElement: () => new FakeElement() });
    try {
      const root = new FakeElement();
      const hud = new GameHud(root as unknown as HTMLElement, { pause: vi.fn(), restart: vi.fn() });
      const panel = root.children[0];
      const left = panel?.children.find((child) => child.className === 'hud-left');
      const timer = left?.children.find((child) => child.className === 'hud-timer-indicator');

      hud.setElapsedTime(62_345);
      expect(timer?.textContent).toBe('⏱ 1:02.3');
      expect(timer?.attributes.get('aria-label')).toBe('Elapsed level time');

      hud.setElapsedTime(-500);
      expect(timer?.textContent).toBe('⏱ 0:00.0');
      hud.setElapsedTime(Number.NaN);
      expect(timer?.textContent).toBe('⏱ 0:00.0');
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
