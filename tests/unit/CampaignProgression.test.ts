import { describe, expect, it } from 'vitest';
import { CampaignProgression } from '../../src/campaign/CampaignProgression';
import type { CampaignLevel } from '../../src/campaign/CampaignTypes';

const levels: CampaignLevel[] = [
  { id: 'level-001', file: 'level-001.json', order: 1, title: 'One', chapterId: 'chapter-001' },
  { id: 'level-002', file: 'level-002.json', order: 2, title: 'Two', chapterId: 'chapter-001' },
  { id: 'level-003', file: 'level-003.json', order: 3, title: 'Three', chapterId: 'chapter-001' },
  { id: 'level-004', file: 'level-004.json', order: 4, title: 'Four', chapterId: 'chapter-002' },
];

describe('CampaignProgression', () => {
  const progression = new CampaignProgression(levels);

  it('unlocks only the first level for a new player', () => {
    expect(progression.isUnlocked('level-001', [])).toBe(true);
    expect(progression.isUnlocked('level-002', [])).toBe(false);
    expect(progression.isUnlocked('level-003', [])).toBe(false);
  });

  it('unlocks the next level after the previous one is completed', () => {
    expect(progression.isUnlocked('level-002', ['level-001'])).toBe(true);
    expect(progression.isUnlocked('level-003', ['level-001'])).toBe(false);
    expect(progression.isUnlocked('level-003', ['level-001', 'level-002'])).toBe(true);
  });

  it('keeps completed levels replayable without losing later unlocks', () => {
    const completed = ['level-001', 'level-002', 'level-003'];
    expect(progression.isUnlocked('level-001', completed)).toBe(true);
    expect(progression.isUnlocked('level-002', completed)).toBe(true);
    expect(progression.isUnlocked('level-004', completed)).toBe(true);
  });

  it('keeps a completed level replayable if an older save is missing a prior completion marker', () => {
    expect(progression.isUnlocked('level-003', ['level-003'])).toBe(true);
  });

  it('does not include the sandbox in campaign progression', () => {
    expect(progression.isUnlocked('physics-sandbox', ['level-001'])).toBe(false);
    expect(progression.next('physics-sandbox')).toBeNull();
  });

  it('resolves next levels and chapter boundaries from catalog order', () => {
    expect(progression.next('level-002')?.id).toBe('level-003');
    expect(progression.next('level-003')?.chapterId).toBe('chapter-002');
    expect(progression.chapterFor('level-004')).toBe('chapter-002');
    expect(progression.next('level-004')).toBeNull();
  });

  it('supports the full three-digit range through level 999', () => {
    const longCampaign = Array.from({ length: 999 }, (_, index): CampaignLevel => {
      const number = String(index + 1).padStart(3, '0');
      return { id: `level-${number}`, file: `level-${number}.json`, order: index + 1, title: number, chapterId: 'chapter-001' };
    });
    const fullProgression = new CampaignProgression(longCampaign);
    expect(fullProgression.next('level-998')?.id).toBe('level-999');
    expect(fullProgression.next('level-999')).toBeNull();
    expect(fullProgression.isUnlocked('level-999', longCampaign.slice(0, 998).map((level) => level.id))).toBe(true);
  });
});
