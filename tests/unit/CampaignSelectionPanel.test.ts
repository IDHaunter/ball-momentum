import { afterEach, describe, expect, it, vi } from 'vitest';
import { CampaignSelectionPanel } from '../../src/ui/CampaignSelectionPanel';

class FakeElement {
  className = '';
  textContent = '';
  hidden = false;
  title = '';
  type = '';
  disabled = false;
  style: Record<string, string> = {};
  children: FakeElement[] = [];
  attributes = new Map<string, string>();
  append(...children: FakeElement[]): void { this.children.push(...children); }
  replaceChildren(...children: FakeElement[]): void { this.children = [...children]; }
  setAttribute(name: string, value: string): void { this.attributes.set(name, value); }
  addEventListener(_type: string, _listener: () => void): void {}
}

afterEach(() => vi.unstubAllGlobals());

describe('CampaignSelectionPanel result records', () => {
  it('shows both the personal-best time and Like record on a completed level card', () => {
    vi.stubGlobal('document', { createElement: () => new FakeElement() });
    try {
      const root = new FakeElement();
      const panel = new CampaignSelectionPanel(root as unknown as HTMLElement, {
        back: vi.fn(), play: vi.fn(), story: vi.fn(),
      });
      panel.show({
        schemaVersion: 1,
        chapters: [{ id: 'chapter-001', order: 1, title: 'Chapter One', description: 'First chapter', levelStart: 1, levelEnd: 1 }],
        levels: [{ id: 'level-001', file: 'level-001.json', order: 1, title: 'First Level', chapterId: 'chapter-001' }],
      }, {
        completedLevelIds: ['level-001'],
        bestTimes: { 'level-001': 62_345 },
        bestLikes: { 'level-001': 4 },
        lastPlayedLevelId: 'level-001',
        seenNarrativeIds: [],
      });

      const findByClass = (node: FakeElement, className: string): FakeElement | undefined => {
        if (node.className === className) return node;
        for (const child of node.children) {
          const found = findByClass(child, className);
          if (found) return found;
        }
        return undefined;
      };
      const metadata = findByClass(root, 'campaign-level-best-time');
      expect(metadata?.textContent).toBe('BEST 1:02.3  ·  👍 4');
      expect(metadata?.title).toContain('Records are tracked independently');
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
