export function generateLevelManifest(projectRoot?: string): Promise<{
  schemaVersion: 1;
  chapters: Array<Record<string, unknown>>;
  levels: Array<Record<string, unknown>>;
}>;
