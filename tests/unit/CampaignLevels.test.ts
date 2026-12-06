import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LevelValidator } from '../../src/level/LevelValidator';

const projectRoot = process.cwd();
const levelDirectory = resolve(projectRoot, 'public/levels');
const narrativeDirectory = resolve(projectRoot, 'public/narrative');
const validator = new LevelValidator();

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, 'utf8')) as unknown;
}

describe('Chapter 1 campaign content', () => {
  const manifest = readJson(resolve(levelDirectory, 'manifest.json')) as {
    chapters: Array<{ id: string; levelStart: number; levelEnd: number }>;
    levels: Array<{ id: string; file: string; narrativeFile?: string; chapterId: string }>;
  };

  it('contains ten sequential campaign levels and excludes the physics sandbox', () => {
    expect(manifest.levels).toHaveLength(10);
    expect(manifest.levels[0]?.id).toBe('level-001');
    expect(manifest.levels[9]?.id).toBe('level-010');
    expect(manifest.levels.every((level, index) => level.id === `level-${String(index + 1).padStart(3, '0')}`)).toBe(true);
    expect(manifest.levels.some((level) => level.id === 'physics-sandbox')).toBe(false);
    expect(manifest.chapters).toHaveLength(2);
    expect(manifest.levels.every((level) => level.chapterId === 'chapter-001')).toBe(true);
    expect(manifest.chapters[0]).toMatchObject({ id: 'chapter-001', levelStart: 1, levelEnd: 10 });
    expect(manifest.chapters[1]).toMatchObject({ id: 'chapter-002', title: 'The Acid Empire', levelStart: 11, levelEnd: 999 });
  });

  it('validates every campaign level against the actual game level validator', () => {
    for (const entry of manifest.levels) {
      const level = validator.validate(readJson(resolve(levelDirectory, entry.file)), entry.file);
      expect(level.id).toBe(entry.id);
    }
  });

  it('has the six-panel global intro and the specified one-page comic for each level', () => {
    const intro = readJson(resolve(narrativeDirectory, 'level-000.json')) as { id: string; panels: unknown[] };
    expect(intro.id).toBe('level-000');
    expect(intro.panels).toHaveLength(6);
    expect(readJson(resolve(narrativeDirectory, 'level-000.json'))).toMatchObject({
      endCard: { title: 'BALL MOMENTUM — THE SMILEY BELT', buttonLabel: "LET'S ROLL" },
    });
    const expectedPanelCounts = [3, 4, 4, 4, 4, 4, 4, 4, 5, 5];

    for (const [index, entry] of manifest.levels.entries()) {
      expect(entry.narrativeFile).toBe(`${entry.id}.json`);
      const story = readJson(resolve(narrativeDirectory, entry.narrativeFile!)) as {
        id: string;
        panels: Array<{ id: string; art: string; visualDescription: string }>;
      };
      expect(story.id).toBe(entry.id);
      expect(story.panels).toHaveLength(expectedPanelCounts[index]);
      expect(story.panels.every((panel) => Boolean(panel.id && panel.art && panel.visualDescription))).toBe(true);
    }
  });

  it('uses the existing cast and gameplay object groups for the first chapter', () => {
    const readLevel = (id: string) => readJson(resolve(levelDirectory, `${id}.json`)) as Record<string, unknown>;
    expect(readLevel('level-001')).not.toHaveProperty('bots');
    expect(readLevel('level-002')).toHaveProperty('bots');
    expect(readLevel('level-002')).toHaveProperty('vomitEnemies');
    expect(readLevel('level-002')).toHaveProperty('rescueCages');
    expect(readLevel('level-003')).toHaveProperty('birds');
    expect(readLevel('level-003')).toHaveProperty('platformSwitches');
    expect(readLevel('level-004')).toHaveProperty('vomitEnemies');
    expect(readLevel('level-005')).toHaveProperty('rockets');
    expect(readLevel('level-006')).toHaveProperty('demonEnemies');
    expect(readLevel('level-007')).toHaveProperty('statues');
    expect(readLevel('level-008')).toHaveProperty('artilleryCannons');
    expect(readLevel('level-009')).toHaveProperty('radiationEnemies');
    expect(readLevel('level-010')).toHaveProperty('rockets');
    const outpost = readLevel('level-010') as { decorations?: Array<{ id: string }> };
    expect(outpost.decorations?.map((decoration) => decoration.id)).toEqual(expect.arrayContaining([
      'outpost-king-monitor-frame', 'outpost-king-portrait', 'outpost-king-crown',
    ]));
  });

  it('uses the animated signal asteroid as the Home Rock distress beacon background', () => {
    const home = readJson(resolve(levelDirectory, 'level-001.json')) as {
      decorations?: Array<{ id: string }>;
      backgroundDecorations?: Array<{ id: string; type: string; x: number; y: number; opacity?: number }>;
    };
    expect(home.decorations?.some((item) => item.id === 'home-distress-beacon-glow'
      || item.id === 'home-distress-beacon-core')).toBe(false);
    expect(home.backgroundDecorations?.find((item) => item.id === 'home-distress-signal-asteroid')).toMatchObject({
      type: 'signalAsteroid', x: 4070, y: 420, opacity: 0.38,
    });
  });

  it('does not retain an old level-01 JSON alongside the new three-digit files', () => {
    const files = readdirSync(levelDirectory);
    expect(files).not.toContain('level-01.json');
    expect(files).toContain('level-001.json');
    expect(files).toContain('physics-sandbox.json');
  });
});
