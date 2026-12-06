import type { CampaignLevel } from './CampaignTypes';

/** Pure unlock rules for the ordered campaign. Sandbox entries never belong here. */
export class CampaignProgression {
  constructor(private readonly levels: CampaignLevel[]) {}

  isUnlocked(levelId: string, completedLevelIds: readonly string[]): boolean {
    const index = this.levels.findIndex((level) => level.id === levelId);
    if (index < 0) return false;
    // A completed level always remains replayable, even if an older or partially
    // repaired save is missing one of its earlier completion markers.
    if (completedLevelIds.includes(levelId)) return true;
    if (index === 0) return true;
    return completedLevelIds.includes(this.levels[index - 1]!.id);
  }

  next(levelId: string): CampaignLevel | null {
    const index = this.levels.findIndex((level) => level.id === levelId);
    return index >= 0 ? this.levels[index + 1] ?? null : null;
  }

  chapterFor(levelId: string): string | null {
    return this.levels.find((level) => level.id === levelId)?.chapterId ?? null;
  }
}
