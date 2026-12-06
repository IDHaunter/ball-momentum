import type { NarrativeDefinition } from './CampaignTypes';

/** Narrative documents are optional and intentionally independent from physics level JSON. */
export class NarrativeRepository {
  async load(fileName: string): Promise<NarrativeDefinition | null> {
    if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]*\.json$/.test(fileName)) {
      throw new Error('Invalid narrative file name.');
    }
    const url = `${import.meta.env.BASE_URL}narrative/${encodeURIComponent(fileName)}`;
    const response = await fetch(url, { cache: 'no-cache' });
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`Unable to load narrative "${fileName}" (${response.status}).`);
    const raw: unknown = await response.json();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error(`Invalid narrative "${fileName}".`);
    const value = raw as Record<string, unknown>;
    if (value.schemaVersion !== 1 || typeof value.id !== 'string' || typeof value.title !== 'string'
      || !Array.isArray(value.panels) || value.panels.length === 0) {
      throw new Error(`Invalid narrative "${fileName}": required fields are missing.`);
    }
    if (value.endCard !== undefined) {
      if (!value.endCard || typeof value.endCard !== 'object' || Array.isArray(value.endCard)
        || typeof (value.endCard as Record<string, unknown>).title !== 'string'
        || ((value.endCard as Record<string, unknown>).buttonLabel !== undefined
          && typeof (value.endCard as Record<string, unknown>).buttonLabel !== 'string')) {
        throw new Error(`Invalid narrative \"${fileName}\": endCard must have a title and an optional buttonLabel.`);
      }
    }
    for (const [index, panel] of value.panels.entries()) {
      if (!panel || typeof panel !== 'object' || Array.isArray(panel)) {
        throw new Error(`Invalid narrative "${fileName}": panel ${index + 1} is malformed.`);
      }
      const item = panel as Record<string, unknown>;
      const hasArt = typeof item.art === 'string' && item.art.length > 0;
      const hasImage = typeof item.image === 'string' && item.image.length > 0;
      if (typeof item.id !== 'string' || typeof item.visualDescription !== 'string' || (!hasArt && !hasImage)) {
        throw new Error(`Invalid narrative "${fileName}": panel ${index + 1} needs id, visualDescription, and either art or image.`);
      }
      if (hasImage) {
        const imagePath = item.image as string;
        const segments = imagePath.split('/');
        if (segments.length < 2 || segments[0] !== 'images'
          || segments.some((segment) => !segment || segment === '.' || segment === '..')
          || !/\.(?:png|webp|jpe?g|avif)$/i.test(imagePath)) {
          throw new Error(`Invalid narrative "${fileName}": panel ${index + 1} image must be a safe file path under images/.`);
        }
      }
    }
    return value as unknown as NarrativeDefinition;
  }
}
