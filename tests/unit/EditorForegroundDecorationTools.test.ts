import { describe, expect, it } from 'vitest';
import { createEntityTemplate, EDITOR_TOOLS, FOREGROUND_DECORATION_TYPES } from '../../src/editor/editorTypes';

describe('Acid League foreground sign editor selection', () => {
  it('keeps foreground props as one toolbox tool and offers both Acid League signs as type variants', () => {
    const foregroundTool = EDITOR_TOOLS.find((tool) => tool.id === 'foreground');

    expect(foregroundTool).toMatchObject({
      collection: 'foregroundDecorations',
      group: 'Decor',
      label: 'Foreground prop',
    });
    expect(EDITOR_TOOLS.some((tool) => tool.id === 'acidLeagueSignTall')).toBe(false);
    expect(EDITOR_TOOLS.some((tool) => tool.id === 'acidLeagueSignShort')).toBe(false);
    expect(FOREGROUND_DECORATION_TYPES).toContain('acidLeagueSignTall');
    expect(FOREGROUND_DECORATION_TYPES).toContain('acidLeagueSignShort');

    const nextId = (prefix: string): string => `${prefix}-1`;
    expect(createEntityTemplate(foregroundTool!, 420, 680, nextId)).toMatchObject({
      collection: 'foregroundDecorations',
      entity: { type: 'fossilBall', x: 420, y: 680, scale: 0.6 },
    });
  });
});
