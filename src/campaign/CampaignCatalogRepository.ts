import type { CampaignCatalog, CampaignChapter, CampaignLevel } from './CampaignTypes';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Loads the build-generated campaign index, keeping browser code independent of filesystem access. */
export class CampaignCatalogRepository {
  private cached: CampaignCatalog | null = null;

  async load(forceRefresh = false): Promise<CampaignCatalog> {
    if (this.cached && !forceRefresh) return this.cached;
    const url = `${import.meta.env.BASE_URL}levels/manifest.json`;
    const response = await fetch(url, { cache: forceRefresh ? 'no-store' : 'no-cache' });
    if (!response.ok) {
      throw new Error(`Unable to load campaign catalog (${response.status} ${response.statusText}).`);
    }

    const raw: unknown = await response.json();
    this.cached = this.validate(raw);
    return this.cached;
  }

  clearCache(): void {
    this.cached = null;
  }

  private validate(raw: unknown): CampaignCatalog {
    if (!isRecord(raw) || raw.schemaVersion !== 1 || !Array.isArray(raw.chapters) || raw.chapters.length === 0
      || !Array.isArray(raw.levels) || raw.levels.length === 0) {
      throw new Error('Invalid campaign manifest: expected schemaVersion 1, chapters, and levels.');
    }

    const chapters = raw.chapters.map((item, index): CampaignChapter => {
      if (!isRecord(item)
        || typeof item.id !== 'string'
        || typeof item.title !== 'string'
        || typeof item.description !== 'string'
        || !Number.isInteger(item.order)
        || !Number.isInteger(item.levelStart)
        || !Number.isInteger(item.levelEnd)
        || Number(item.levelStart) < 1
        || Number(item.levelEnd) > 999
        || Number(item.levelEnd) < Number(item.levelStart)) {
        throw new Error(`Invalid campaign manifest: chapter ${index + 1} is malformed.`);
      }
      return {
        id: item.id,
        title: item.title,
        description: item.description,
        order: Number(item.order),
        levelStart: Number(item.levelStart),
        levelEnd: Number(item.levelEnd),
      };
    });

    const chapterIds = new Set(chapters.map((chapter) => chapter.id));
    for (let index = 0; index < chapters.length; index += 1) {
      const chapter = chapters[index]!;
      const expectedStart = index === 0 ? 1 : chapters[index - 1]!.levelEnd + 1;
      if (chapter.order !== index + 1 || chapter.levelStart !== expectedStart) {
        throw new Error(`Invalid campaign manifest: chapter ranges must be consecutive; ${chapter.id} should start at level-${String(expectedStart).padStart(3, '0')}.`);
      }
    }
    if (chapters[chapters.length - 1]!.levelEnd !== 999) {
      throw new Error('Invalid campaign manifest: chapter ranges must cover the campaign through level-999.');
    }

    const levels = raw.levels.map((item, index): CampaignLevel => {
      if (!isRecord(item)
        || typeof item.id !== 'string'
        || !/^level-\d{3}$/.test(item.id)
        || item.file !== `${item.id}.json`
        || typeof item.title !== 'string'
        || typeof item.chapterId !== 'string'
        || !chapterIds.has(item.chapterId)
        || !Number.isInteger(item.order)
        || (item.description !== undefined && typeof item.description !== 'string')
        || (item.narrativeFile !== undefined && typeof item.narrativeFile !== 'string')) {
        throw new Error(`Invalid campaign manifest: level entry ${index + 1} is malformed.`);
      }
      return {
        id: item.id,
        file: item.file,
        title: item.title,
        order: Number(item.order),
        chapterId: item.chapterId,
        ...(typeof item.description === 'string' ? { description: item.description } : {}),
        ...(typeof item.narrativeFile === 'string' ? { narrativeFile: item.narrativeFile } : {}),
      };
    });

    const ids = new Set<string>();
    for (const [index, level] of levels.entries()) {
      const levelNumber = Number(level.id.slice(-3));
      if (ids.has(level.id)) throw new Error(`Invalid campaign manifest: duplicate level ${level.id}.`);
      if (level.order !== levelNumber || level.order !== index + 1) {
        throw new Error(`Invalid campaign manifest: ${level.id} has an incorrect order value; expected ${index + 1}.`);
      }
      if (index > 0 && level.order !== levels[index - 1]!.order + 1) {
        throw new Error('Invalid campaign manifest: levels must be contiguous and in ascending order.');
      }
      const chapter = chapters.find((item) => item.id === level.chapterId);
      if (!chapter || levelNumber < chapter.levelStart || levelNumber > chapter.levelEnd) {
        throw new Error(`Invalid campaign manifest: ${level.id} is outside the configured range for ${level.chapterId}.`);
      }
      ids.add(level.id);
    }

    return {
      schemaVersion: 1,
      chapters: chapters.sort((a, b) => a.order - b.order),
      levels: levels.sort((a, b) => a.order - b.order),
    };
  }
}
