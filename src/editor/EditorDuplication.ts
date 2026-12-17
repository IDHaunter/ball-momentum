import type { EditorDocument, EditorRecord } from './editorTypes';

export interface EditorBounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface DuplicateOffset {
  dx: number;
  dy: number;
}

const INTERACTIVE_COLLECTIONS = [
  'triggers', 'bots', 'birds', 'radiationEnemies', 'artilleryCannons', 'bombs', 'statues',
  'rescueCages', 'rockets', 'rollingObjects', 'collectibles', 'poopPickups', 'partyPoppers',
  'vomitEnemies', 'demonEnemies', 'platformSwitches',
] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function number(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function entries(level: EditorDocument, collection: string): unknown[] {
  const value = (level as unknown as Record<string, unknown>)[collection];
  return Array.isArray(value) ? value : [];
}

function boundsFromPoints(points: Array<{ x: number; y: number }>, padding = 0): EditorBounds {
  if (!points.length) return { left: 0, top: 0, right: 0, bottom: 0 };
  return {
    left: Math.min(...points.map((point) => point.x)) - padding,
    top: Math.min(...points.map((point) => point.y)) - padding,
    right: Math.max(...points.map((point) => point.x)) + padding,
    bottom: Math.max(...points.map((point) => point.y)) + padding,
  };
}

function mergeBounds(bounds: EditorBounds, next: EditorBounds): EditorBounds {
  return {
    left: Math.min(bounds.left, next.left),
    top: Math.min(bounds.top, next.top),
    right: Math.max(bounds.right, next.right),
    bottom: Math.max(bounds.bottom, next.bottom),
  };
}

function centeredBounds(x: number, y: number, halfWidth: number, halfHeight = halfWidth): EditorBounds {
  return { left: x - halfWidth, top: y - halfHeight, right: x + halfWidth, bottom: y + halfHeight };
}

export function getEditorEntityBounds(collection: string, object: EditorRecord): EditorBounds {
  if (collection === 'solids' && object.type === 'box') {
    const x = number(object.x);
    const y = number(object.y);
    return { left: x, top: y, right: x + Math.max(1, number(object.width, 1)), bottom: y + Math.max(1, number(object.height, 1)) };
  }

  if (collection === 'solids' && object.type === 'polygon' && Array.isArray(object.vertices)) {
    const vertices = object.vertices.filter((point): point is [number, number] =>
      Array.isArray(point) && typeof point[0] === 'number' && typeof point[1] === 'number');
    return boundsFromPoints(vertices.map(([x, y]) => ({ x, y })));
  }

  if (collection === 'triggers') {
    const x = number(object.x);
    const y = number(object.y);
    return { left: x, top: y, right: x + Math.max(1, number(object.width, 1)), bottom: y + Math.max(1, number(object.height, 1)) };
  }

  if (collection === 'platformSwitches') {
    const lever = isRecord(object.lever) ? object.lever : {};
    const platform = isRecord(object.platform) ? object.platform : {};
    const halfWidth = Math.max(20, number(platform.width, 170) / 2);
    const points = [
      { x: number(lever.x), y: number(lever.y) },
      ...((Array.isArray(platform.points) ? platform.points : [])
        .filter(isRecord)
        .map((point) => ({ x: number(point.x), y: number(point.y) }))),
    ];
    const route = boundsFromPoints(points, 28);
    return {
      left: Math.min(route.left, ...points.map((point) => point.x - halfWidth)),
      top: route.top,
      right: Math.max(route.right, ...points.map((point) => point.x + halfWidth)),
      bottom: route.bottom,
    };
  }

  if (collection === 'rockets') {
    const x = number(object.x);
    const y = number(object.y);
    let result = centeredBounds(x, y, 62, 92);
    if (isRecord(object.button) && typeof object.button.x === 'number' && typeof object.button.y === 'number') {
      result = mergeBounds(result, centeredBounds(number(object.button.x), number(object.button.y), 48, 28));
    }
    if (isRecord(object.heliumSign) && typeof object.heliumSign.x === 'number' && typeof object.heliumSign.y === 'number') {
      result = mergeBounds(result, centeredBounds(number(object.heliumSign.x), number(object.heliumSign.y), 46, 60));
    }
    return result;
  }

  if (collection === 'demonEnemies' && isRecord(object.spawnArea)) {
    const area = object.spawnArea;
    return {
      left: number(area.minX),
      top: number(area.minY),
      right: number(area.maxX),
      bottom: number(area.maxY),
    };
  }

  if (collection === 'decorations') {
    const x = number(object.x);
    const y = number(object.y);
    const type = String(object.type ?? 'text');
    if (type === 'rectangle') return { left: x, top: y, right: x + Math.max(1, number(object.width, 40)), bottom: y + Math.max(1, number(object.height, 30)) };
    if (type === 'line') return boundsFromPoints([{ x, y }, { x: x + number(object.width, 40), y: y + number(object.height) }], 10);
    if (type === 'circle') return centeredBounds(x, y, Math.max(12, number(object.radius, 12)));
    return { left: x, top: y - 28, right: x + Math.max(36, String(object.text ?? '').length * 13), bottom: y + 10 };
  }

  const x = number(object.x);
  const y = number(object.y);
  if (collection === 'foregroundDecorations') {
    const type = String(object.type ?? 'fossilBall');
    const scale = Math.max(0.25, number(object.scale, 1));
    if (type === 'acidLeagueSignTall') {
      return { left: x - 55 * scale, top: y - 156 * scale, right: x + 55 * scale, bottom: y + 8 * scale };
    }
    if (type === 'acidLeagueSignShort') {
      return { left: x - 55 * scale, top: y - 98 * scale, right: x + 55 * scale, bottom: y + 8 * scale };
    }
    if (type === 'hazardSign') {
      return { left: x - 70 * scale, top: y - 190 * scale, right: x + 70 * scale, bottom: y };
    }
  }
  if (typeof object.width === 'number' && typeof object.height === 'number') {
    return { left: x, top: y, right: x + Math.max(1, object.width), bottom: y + Math.max(1, object.height) };
  }

  const scale = Math.max(0.25, number(object.scale, 1));
  let radius = Math.max(20, number(object.radius, 0));
  if (!radius) {
    if (collection === 'backgroundDecorations') {
      const type = String(object.type ?? '');
      radius = type === 'signalAsteroid' ? 250 : type === 'weirdHouse' ? 100 : type.includes('Tree') ? 85 : 110;
    } else if (collection === 'foregroundDecorations') radius = 72;
    else if (collection === 'artilleryCannons') radius = 75;
    else if (collection === 'statues') radius = 68;
    else if (collection === 'rescueCages') radius = 52;
    else if (collection === 'rollingObjects') radius = 52;
    else if (collection === 'collectibles') radius = 24;
    else if (collection === 'bots' || collection === 'birds' || collection === 'vomitEnemies' || collection === 'demonEnemies' || collection === 'radiationEnemies') radius = 38;
    else radius = 32;
  }
  return centeredBounds(x, y, radius * scale, radius * scale);
}

export function translateEditorEntity<T extends EditorRecord>(source: T, dx: number, dy: number): T {
  const copy = structuredClone(source) as T;
  return translateCoordinateRecord(copy, dx, dy) as T;
}

export function translateCoordinateRecord<T>(source: T, dx: number, dy: number): T {
  if (Array.isArray(source)) {
    if (source.length === 2 && typeof source[0] === 'number' && typeof source[1] === 'number') {
      return [source[0] + dx, source[1] + dy] as T;
    }
    return source.map((entry) => translateCoordinateRecord(entry, dx, dy)) as T;
  }

  if (source && typeof source === 'object') {
    const record = source as Record<string, unknown>;
    if (typeof record.x === 'number' && typeof record.y === 'number') {
      record.x += dx;
      record.y += dy;
    }
    if (typeof record.respawnX === 'number') record.respawnX += dx;
    if (typeof record.respawnY === 'number') record.respawnY += dy;
    if (typeof record.minX === 'number' && typeof record.maxX === 'number') {
      record.minX += dx;
      record.maxX += dx;
    }
    if (typeof record.minY === 'number' && typeof record.maxY === 'number') {
      record.minY += dy;
      record.maxY += dy;
    }
    for (const [key, value] of Object.entries(record)) {
      if (value && typeof value === 'object') record[key] = translateCoordinateRecord(value, dx, dy);
    }
  }
  return source;
}

function overlaps(left: EditorBounds, right: EditorBounds, gap: number): boolean {
  return left.left < right.right + gap
    && left.right > right.left - gap
    && left.top < right.bottom + gap
    && left.bottom > right.top - gap;
}

function getObstructionCollections(sourceCollection: string): string[] {
  if (sourceCollection === 'solids') return ['solids'];
  if (sourceCollection === 'triggers') return ['triggers'];
  if (sourceCollection === 'decorations') return ['decorations'];
  if (sourceCollection === 'backgroundDecorations') return ['backgroundDecorations'];
  if (sourceCollection === 'foregroundDecorations') return ['foregroundDecorations'];
  return [...INTERACTIVE_COLLECTIONS];
}

/** Find a nearby in-bounds placement that does not overlap another peer object. */
export function findFreeDuplicateOffset(
  level: EditorDocument,
  collection: string,
  sourceIndex: number,
  source: EditorRecord,
  maxRings = 16,
): DuplicateOffset | null {
  const sourceBounds = getEditorEntityBounds(collection, source);
  const width = Math.max(24, sourceBounds.right - sourceBounds.left);
  const height = Math.max(24, sourceBounds.bottom - sourceBounds.top);
  const stepX = width + 24;
  const stepY = height + 24;
  const directions: Array<[number, number]> = [
    [1, 0], [-1, 0], [0, 1], [0, -1],
    [1, 1], [-1, 1], [1, -1], [-1, -1],
  ];
  const obstructionCollections = getObstructionCollections(collection);
  const world = level.world as unknown as Record<string, unknown>;
  const worldWidth = number(world.width, Number.POSITIVE_INFINITY);
  const worldHeight = number(world.height, Number.POSITIVE_INFINITY);

  for (let ring = 1; ring <= maxRings; ring += 1) {
    for (const [directionX, directionY] of directions) {
      const dx = directionX * stepX * ring;
      const dy = directionY * stepY * ring;
      const candidate = translateEditorEntity(source, dx, dy);
      const candidateBounds = getEditorEntityBounds(collection, candidate);
      if (candidateBounds.left < 0 || candidateBounds.top < 0
        || candidateBounds.right > worldWidth || candidateBounds.bottom > worldHeight) continue;

      let blocked = false;
      for (const obstructionCollection of obstructionCollections) {
        const objects = entries(level, obstructionCollection);
        for (let index = 0; index < objects.length; index += 1) {
          if (obstructionCollection === collection && index === sourceIndex) continue;
          const object = objects[index];
          if (!isRecord(object)) continue;
          const otherBounds = getEditorEntityBounds(obstructionCollection, object);
          if (overlaps(candidateBounds, otherBounds, 8)) {
            blocked = true;
            break;
          }
        }
        if (blocked) break;
      }

      if (!blocked) return { dx, dy };
    }
  }

  return null;
}
