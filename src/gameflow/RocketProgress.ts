export interface RocketProgressSnapshot {
  completed: number;
  total: number;
  remaining: number;
  complete: boolean;
}

/** Tracks one-shot rocket launch objectives for the currently loaded level. */
export class RocketProgress {
  private readonly requiredIds: Set<string>;
  private readonly launchedIds = new Set<string>();

  constructor(rocketIds: readonly string[] = []) {
    this.requiredIds = new Set(rocketIds);
  }

  launch(id: string): boolean {
    if (!this.requiredIds.has(id) || this.launchedIds.has(id)) return false;
    this.launchedIds.add(id);
    return true;
  }

  isLaunched(id: string): boolean {
    return this.launchedIds.has(id);
  }

  get snapshot(): RocketProgressSnapshot {
    const total = this.requiredIds.size;
    const completed = this.launchedIds.size;
    return {
      completed,
      total,
      remaining: Math.max(0, total - completed),
      complete: completed === total,
    };
  }
}
