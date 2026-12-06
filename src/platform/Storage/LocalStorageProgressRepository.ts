import type { ProgressRepository, PlayerPreferences } from './ProgressRepository';
import type { CampaignProgressSnapshot } from '../../campaign/CampaignTypes';
import { DEFAULT_BALL_SKIN, normalizeBallSkin } from '../../player/BallSkin';

const PROGRESS_KEY_V3 = 'ball-momentum.progress.v3';
const LEGACY_PROGRESS_KEY_V2 = 'ball-momentum.progress.v2';
const LEGACY_PROGRESS_KEY_V1 = 'ball-momentum.progress.v1';
const PREFERENCES_KEY = 'ball-momentum.preferences.v1';

interface ProgressDataV3 {
  version: 3;
  completed: string[];
  bestTimes: Record<string, number>;
  bestLikes: Record<string, number>;
  lastPlayedLevelId: string | null;
  seenNarratives: string[];
}

interface LegacyProgressDataV2 {
  version?: 2;
  completed?: string[];
  bestTimes?: Record<string, number>;
  bestLikes?: Record<string, number>;
  lastPlayedLevelId?: string | null;
  seenNarratives?: string[];
}
interface LegacyProgressDataV1 { completed?: string[]; bestTimes?: Record<string, number>; bestLikes?: Record<string, number>; }

function normalizeLevelId(id: string): string {
  if (id === 'level-01') return 'level-001';
  const match = /^level-(\d{1,2})$/.exec(id);
  return match ? `level-${match[1]!.padStart(3, '0')}` : id;
}

function uniqueStrings(values: unknown): string[] {
  return Array.isArray(values)
    ? [...new Set(values.filter((value): value is string => typeof value === 'string').map(normalizeLevelId))]
    : [];
}

export class LocalStorageProgressRepository implements ProgressRepository {
  getCompletedLevelIds(): string[] { return this.readProgress().completed; }

  markLevelCompleted(levelId: string, elapsedMs?: number, likesCollected?: number): void {
    const progress = this.readProgress();
    const normalizedId = normalizeLevelId(levelId);
    if (!progress.completed.includes(normalizedId)) progress.completed.push(normalizedId);
    if (elapsedMs !== undefined && Number.isFinite(elapsedMs) && elapsedMs >= 0) {
      const previous = progress.bestTimes[normalizedId];
      if (previous === undefined || elapsedMs < previous) progress.bestTimes[normalizedId] = elapsedMs;
    }
    if (likesCollected !== undefined && Number.isFinite(likesCollected) && likesCollected >= 0) {
      const likes = Math.floor(likesCollected);
      const previous = progress.bestLikes[normalizedId];
      if (previous === undefined || likes > previous) progress.bestLikes[normalizedId] = likes;
    }
    this.writeProgress(progress);
  }

  getBestTimeMs(levelId: string): number | null {
    return this.readProgress().bestTimes[normalizeLevelId(levelId)] ?? null;
  }

  getLastPlayedLevelId(): string | null { return this.readProgress().lastPlayedLevelId; }

  setLastPlayedLevelId(levelId: string): void {
    const progress = this.readProgress();
    progress.lastPlayedLevelId = normalizeLevelId(levelId);
    this.writeProgress(progress);
  }

  hasSeenNarrative(narrativeId: string): boolean {
    return this.readProgress().seenNarratives.includes(narrativeId);
  }

  markNarrativeSeen(narrativeId: string): void {
    const progress = this.readProgress();
    if (!progress.seenNarratives.includes(narrativeId)) {
      progress.seenNarratives.push(narrativeId);
      this.writeProgress(progress);
    }
  }

  getCampaignProgress(): CampaignProgressSnapshot {
    const progress = this.readProgress();
    return {
      completedLevelIds: [...progress.completed],
      bestTimes: { ...progress.bestTimes },
      bestLikes: { ...progress.bestLikes },
      lastPlayedLevelId: progress.lastPlayedLevelId,
      seenNarrativeIds: [...progress.seenNarratives],
    };
  }

  getPreferences(): PlayerPreferences {
    const stored = this.read<Partial<PlayerPreferences>>(PREFERENCES_KEY);
    return {
      soundEnabled: stored?.soundEnabled ?? true,
      reducedMotion: stored?.reducedMotion ?? false,
      ballSkin: normalizeBallSkin(stored?.ballSkin ?? DEFAULT_BALL_SKIN),
    };
  }

  savePreferences(preferences: PlayerPreferences): void { this.write(PREFERENCES_KEY, preferences); }

  private readProgress(): ProgressDataV3 {
    const current = this.read<Partial<ProgressDataV3>>(PROGRESS_KEY_V3);
    if (current && current.version === 3) {
      return {
        version: 3,
        completed: uniqueStrings(current.completed),
        bestTimes: this.normalizeBestTimes(current.bestTimes),
        bestLikes: this.normalizeBestLikes(current.bestLikes),
        lastPlayedLevelId: typeof current.lastPlayedLevelId === 'string' ? normalizeLevelId(current.lastPlayedLevelId) : null,
        seenNarratives: Array.isArray(current.seenNarratives)
          ? current.seenNarratives.filter((item): item is string => typeof item === 'string')
          : [],
      };
    }

    const previousV2 = this.read<LegacyProgressDataV2>(LEGACY_PROGRESS_KEY_V2);
    const previousV1 = previousV2 ? null : this.read<LegacyProgressDataV1>(LEGACY_PROGRESS_KEY_V1);
    const legacy = previousV2 ?? previousV1;
    const migrated: ProgressDataV3 = {
      version: 3,
      completed: uniqueStrings(legacy?.completed),
      bestTimes: this.normalizeBestTimes(legacy?.bestTimes),
      bestLikes: this.normalizeBestLikes(legacy?.bestLikes),
      lastPlayedLevelId: typeof previousV2?.lastPlayedLevelId === 'string'
        ? normalizeLevelId(previousV2.lastPlayedLevelId)
        : null,
      seenNarratives: Array.isArray(previousV2?.seenNarratives)
        ? previousV2.seenNarratives.filter((item): item is string => typeof item === 'string')
        : [],
    };
    if (legacy) this.writeProgress(migrated);
    return migrated;
  }

  private normalizeBestTimes(value: unknown): Record<string, number> {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    const result: Record<string, number> = {};
    for (const [id, time] of Object.entries(value)) {
      if (typeof time === 'number' && Number.isFinite(time) && time >= 0) result[normalizeLevelId(id)] = time;
    }
    return result;
  }

  private normalizeBestLikes(value: unknown): Record<string, number> {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
    const result: Record<string, number> = {};
    for (const [id, likes] of Object.entries(value)) {
      if (typeof likes === 'number' && Number.isFinite(likes) && likes >= 0) {
        result[normalizeLevelId(id)] = Math.floor(likes);
      }
    }
    return result;
  }

  private read<T>(key: string): T | null {
    try {
      const value = localStorage.getItem(key);
      return value ? JSON.parse(value) as T : null;
    } catch { return null; }
  }

  private writeProgress(value: ProgressDataV3): void { this.write(PROGRESS_KEY_V3, value); }

  private write(key: string, value: unknown): void {
    try { localStorage.setItem(key, JSON.stringify(value)); }
    catch { /* Storage can be unavailable in private or restricted browsing modes. */ }
  }
}
