import { describe, expect, it } from 'vitest';
import { createEntityTemplate, EDITOR_TOOLS } from '../../src/editor/editorTypes';

describe('Acid League foreground sign editor tools', () => {
  it('offers tall and low sign tools that create the corresponding visual-only foreground types', () => {
    const tallTool = EDITOR_TOOLS.find((tool) => tool.id === 'acidLeagueSignTall');
    const lowTool = EDITOR_TOOLS.find((tool) => tool.id === 'acidLeagueSignShort');

    expect(tallTool).toMatchObject({ collection: 'foregroundDecorations', group: 'Decor' });
    expect(lowTool).toMatchObject({ collection: 'foregroundDecorations', group: 'Decor' });

    const nextId = (prefix: string): string => `${prefix}-1`;
    expect(createEntityTemplate(tallTool!, 420, 680, nextId)).toMatchObject({
      collection: 'foregroundDecorations',
      entity: { type: 'acidLeagueSignTall', x: 420, y: 680, scale: 0.9 },
    });
    expect(createEntityTemplate(lowTool!, 620, 680, nextId)).toMatchObject({
      collection: 'foregroundDecorations',
      entity: { type: 'acidLeagueSignShort', x: 620, y: 680, scale: 0.9 },
    });
  });
});
