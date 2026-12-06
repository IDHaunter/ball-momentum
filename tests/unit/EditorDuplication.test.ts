import { describe, expect, it } from 'vitest';
import type { EditorDocument, EditorRecord } from '../../src/editor/editorTypes';
import { findFreeDuplicateOffset, getEditorEntityBounds, translateEditorEntity } from '../../src/editor/EditorDuplication';

function makeLevel(overrides: Record<string, unknown> = {}): EditorDocument {
  return {
    schemaVersion: 1,
    id: 'editor-duplicate-test',
    title: 'Editor duplicate test',
    description: '',
    world: { width: 1200, height: 900, killPlaneY: 850, backgroundColor: '#18212f' },
    spawn: { x: 50, y: 50 },
    solids: [],
    triggers: [],
    materials: {},
    ...overrides,
  } as unknown as EditorDocument;
}

describe('level editor duplication placement', () => {
  it('places a duplicated terrain solid beside the original without overlapping another solid', () => {
    const level = makeLevel({
      solids: [
        { id: 'ground-a', type: 'box', x: 100, y: 100, width: 100, height: 60 },
        { id: 'ground-blocker', type: 'box', x: 220, y: 100, width: 100, height: 60 },
      ],
    });
    const source = level.solids[0] as unknown as EditorRecord;

    const offset = findFreeDuplicateOffset(level, 'solids', 0, source);

    expect(offset).not.toBeNull();
    const duplicate = translateEditorEntity(source, offset!.dx, offset!.dy);
    const duplicateBounds = getEditorEntityBounds('solids', duplicate);
    const blockerBounds = getEditorEntityBounds('solids', level.solids[1] as unknown as EditorRecord);
    expect(duplicateBounds.right <= blockerBounds.left || duplicateBounds.left >= blockerBounds.right
      || duplicateBounds.bottom <= blockerBounds.top || duplicateBounds.top >= blockerBounds.bottom).toBe(true);
  });

  it('allows gameplay pickups to be duplicated on top of terrain while avoiding nearby pickups', () => {
    const level = makeLevel({
      solids: [{ id: 'floor', type: 'box', x: 0, y: 100, width: 1100, height: 700 }],
      collectibles: [
        { id: 'like-a', type: 'like', x: 100, y: 80 },
        { id: 'like-blocker', type: 'like', x: 172, y: 80 },
      ],
    });
    const source = level.collectibles![0] as unknown as EditorRecord;

    const offset = findFreeDuplicateOffset(level, 'collectibles', 0, source);

    expect(offset).not.toBeNull();
    expect(offset!.dx).toBe(-64);
    expect(offset!.dy).toBe(0);
  });

  it('translates all nested coordinates for composite objects such as moving platforms', () => {
    const source: EditorRecord = {
      id: 'switch-a',
      lever: { x: 100, y: 200 },
      platform: {
        width: 160,
        points: [{ x: 300, y: 240 }, { x: 520, y: 260 }],
      },
    };

    const copy = translateEditorEntity(source, 200, -50);

    expect(copy).toEqual({
      id: 'switch-a',
      lever: { x: 300, y: 150 },
      platform: {
        width: 160,
        points: [{ x: 500, y: 190 }, { x: 720, y: 210 }],
      },
    });
    expect(source).toEqual({
      id: 'switch-a',
      lever: { x: 100, y: 200 },
      platform: { width: 160, points: [{ x: 300, y: 240 }, { x: 520, y: 260 }] },
    });
  });

  it('returns null when no in-bounds duplicate location can be found', () => {
    const level = makeLevel({
      world: { width: 120, height: 120, killPlaneY: 110, backgroundColor: '#18212f' },
      solids: [{ id: 'huge', type: 'box', x: 0, y: 0, width: 120, height: 120 }],
    });
    const source = level.solids[0] as unknown as EditorRecord;

    expect(findFreeDuplicateOffset(level, 'solids', 0, source, 2)).toBeNull();
  });
});
