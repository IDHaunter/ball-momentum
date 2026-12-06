import { afterEach, describe, expect, it, vi } from 'vitest';
import { LocalStorageProgressRepository } from '../../src/platform/Storage/LocalStorageProgressRepository';

function installMemoryStorage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial));
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
    clear: () => values.clear(),
  };
  vi.stubGlobal('localStorage', storage);
  return values;
}

afterEach(() => vi.unstubAllGlobals());

describe('LocalStorageProgressRepository ball skin preferences', () => {
  it('defaults older saves without a ball skin to the smiley', () => {
    installMemoryStorage({
      'ball-momentum.preferences.v1': JSON.stringify({ soundEnabled: false, reducedMotion: true }),
    });
    const preferences = new LocalStorageProgressRepository().getPreferences();
    expect(preferences).toEqual({ soundEnabled: false, reducedMotion: true, ballSkin: 'smiley' });
  });

  it('restores a selected built-in skin', () => {
    installMemoryStorage({
      'ball-momentum.preferences.v1': JSON.stringify({ soundEnabled: true, reducedMotion: false, ballSkin: 'basketball' }),
    });
    expect(new LocalStorageProgressRepository().getPreferences().ballSkin).toBe('basketball');
  });

  it('falls back safely when stored skin data is unknown', () => {
    installMemoryStorage({
      'ball-momentum.preferences.v1': JSON.stringify({ soundEnabled: true, reducedMotion: false, ballSkin: 'not-a-real-skin' }),
    });
    expect(new LocalStorageProgressRepository().getPreferences().ballSkin).toBe('smiley');
  });

  it('persists the selected skin together with the other preferences', () => {
    const values = installMemoryStorage();
    const repository = new LocalStorageProgressRepository();
    repository.savePreferences({ soundEnabled: false, reducedMotion: true, ballSkin: 'eye' });
    expect(JSON.parse(values.get('ball-momentum.preferences.v1') ?? '{}')).toEqual({
      soundEnabled: false,
      reducedMotion: true,
      ballSkin: 'eye',
    });
  });
});

describe('LocalStorageProgressRepository campaign progress', () => {
  it('migrates completed level-01 and its best time to the three-digit ID', () => {
    const values = installMemoryStorage({
      'ball-momentum.progress.v1': JSON.stringify({
        completed: ['level-01'],
        bestTimes: { 'level-01': 12345 },
      }),
    });
    const repository = new LocalStorageProgressRepository();

    expect(repository.getCompletedLevelIds()).toEqual(['level-001']);
    expect(repository.getBestTimeMs('level-001')).toBe(12345);
    expect(JSON.parse(values.get('ball-momentum.progress.v3') ?? '{}')).toMatchObject({
      version: 3,
      completed: ['level-001'],
      bestTimes: { 'level-001': 12345 },
    });
  });

  it('stores the fastest completion time and the highest completed-run Like count independently', () => {
    installMemoryStorage();
    const repository = new LocalStorageProgressRepository();

    repository.markLevelCompleted('level-001', 42000, 3);
    repository.markLevelCompleted('level-001', 51000, 5);
    repository.markLevelCompleted('level-001', 39000, 2);

    expect(repository.getCampaignProgress()).toMatchObject({
      completedLevelIds: ['level-001'],
      bestTimes: { 'level-001': 39000 },
      bestLikes: { 'level-001': 5 },
    });
  });

  it('reads existing version 2 progress without Like records without losing the saved best time', () => {
    installMemoryStorage({
      'ball-momentum.progress.v2': JSON.stringify({
        version: 2,
        completed: ['level-001'],
        bestTimes: { 'level-001': 12345 },
        lastPlayedLevelId: null,
        seenNarratives: [],
      }),
    });
    const progress = new LocalStorageProgressRepository().getCampaignProgress();
    expect(progress.bestTimes).toEqual({ 'level-001': 12345 });
    expect(progress.bestLikes).toEqual({});
  });

  it('persists last played level and narrative views without marking the level complete', () => {
    installMemoryStorage();
    const repository = new LocalStorageProgressRepository();
    repository.setLastPlayedLevelId('level-010');
    repository.markNarrativeSeen('level-010');

    expect(repository.getLastPlayedLevelId()).toBe('level-010');
    expect(repository.hasSeenNarrative('level-010')).toBe(true);
    expect(repository.getCompletedLevelIds()).toEqual([]);
  });

  it('normalizes older one- and two-digit level IDs in completion and best-time records', () => {
    installMemoryStorage({
      'ball-momentum.progress.v2': JSON.stringify({
        version: 2,
        completed: ['level-1', 'level-02', 'level-002'],
        bestTimes: { 'level-1': 9000, 'level-02': 8000 },
        lastPlayedLevelId: 'level-3',
        seenNarratives: [],
      }),
    });
    const repository = new LocalStorageProgressRepository();
    expect(repository.getCompletedLevelIds()).toEqual(['level-001', 'level-002']);
    expect(repository.getBestTimeMs('level-001')).toBe(9000);
    expect(repository.getBestTimeMs('level-002')).toBe(8000);
    expect(repository.getLastPlayedLevelId()).toBe('level-003');
  });
});
