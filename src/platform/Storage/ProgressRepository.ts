import type { BallSkin } from '../../player/BallSkin';
import type { CampaignProgressSnapshot } from '../../campaign/CampaignTypes';

export interface PlayerPreferences {
  soundEnabled: boolean;
  reducedMotion: boolean;
  ballSkin: BallSkin;
}

export interface ProgressRepository {
  getCompletedLevelIds(): string[];
  markLevelCompleted(levelId: string, elapsedMs?: number, likesCollected?: number): void;
  getBestTimeMs(levelId: string): number | null;
  getLastPlayedLevelId(): string | null;
  setLastPlayedLevelId(levelId: string): void;
  hasSeenNarrative(narrativeId: string): boolean;
  markNarrativeSeen(narrativeId: string): void;
  getCampaignProgress(): CampaignProgressSnapshot;
  getPreferences(): PlayerPreferences;
  savePreferences(preferences: PlayerPreferences): void;
}
