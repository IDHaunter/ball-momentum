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
