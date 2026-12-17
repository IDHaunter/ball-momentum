import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { NarrativePanelData } from '../../src/campaign/CampaignTypes';
import { createComicArtwork } from '../../src/ui/ComicArtwork';

function renderArtwork(art: string): string {
  const panel: NarrativePanelData = {
    id: `comic-art-${art}`,
    art,
    visualDescription: `Test artwork for ${art}`,
  };
  return createComicArtwork(panel).innerHTML;
}

describe('Red Signal Village comic artwork', () => {
  beforeEach(() => {
    vi.stubGlobal('document', {
      createElementNS: () => ({
        setAttribute: vi.fn(),
        innerHTML: '',
      }) as unknown as SVGSVGElement,
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('uses the signal lighthouse instead of the red flag in both opening village panels', () => {
    const village = renderArtwork('village');
    const patrol = renderArtwork('village-patrol');

    expect(village).toContain('class="signal-lighthouse"');
    expect(patrol).toContain('class="signal-lighthouse"');
    expect(village).not.toContain('fill="#df5f60"');
    expect(patrol).not.toContain('fill="#d95759"');
  });

  it('uses the in-game Glooper artwork without the unclear green arc', () => {
    const patrol = renderArtwork('village-patrol');

    expect(patrol).toContain('class="glooper"');
    expect(patrol).not.toContain('M 486 269 Q 497 283 512 271');
  });

  it('shows the bespectacled captive as a yellow ball', () => {
    const captive = renderArtwork('captive-cage');

    expect(captive).toContain('stop-color="#f4c65f"');
    expect(captive).toContain('stroke="#344456"');
  });

  it('shows several occupied prison cells with both red and demon guards', () => {
    const prison = renderArtwork('village-rescue-route');

    expect(prison).toContain('class="village-prison"');
    expect(prison.match(/class="holding-cell"/g)).toHaveLength(3);
    expect(prison).toContain('comic-comic-art-village-rescue-route-zap-imp-576-280-body');
    expect(prison).toContain('comic-patrol-68-282-shell');
  });
});
