import type { LevelDefinition, SolidDefinition } from '../level/LevelTypes';
import type { SurfaceTextureAssignment } from '../level/SurfaceTextureTypes';
import { drawBoxBorders, drawPolygonBorders, drawSpringTape, type BorderGraphicsLike } from '../rendering/SurfaceBorderRenderer';
import { drawSurfacePattern, normalizeSurfaceTexture } from '../rendering/SurfaceTextureGenerator';
import { hashSurfaceTextureSeed } from '../rendering/SurfaceTextureCatalog';
import { polygonEdgeOutwardNormal } from '../utils/GeometryUtils';
import { MATERIAL_COLORS, type EditorDocument, type EditorSelection } from './editorTypes';

export interface CanvasViewState {
  centerX: number;
  centerY: number;
  zoom: number;
  showGrid: boolean;
  gridSize: number;
  showBackgroundDecorations: boolean;
  showForegroundDecorations: boolean;
  showTriggers: boolean;
  showEntities: boolean;
}

export interface CanvasRenderState {
  level: EditorDocument;
  view: CanvasViewState;
  selection: EditorSelection | null;
  activeTool: string;
  polygonPreview: Array<{ x: number; y: number }>;
  dragPreview: { x: number; y: number; width: number; height: number } | null;
}

export interface CanvasHit {
  collection: string;
  index: number;
  anchor: { x: number; y: number };
}

const COLLECTION_ORDER = [
  'decorations', 'foregroundDecorations', 'backgroundDecorations', 'platformSwitches', 'rockets',
  'rescueCages', 'statues', 'rollingObjects', 'bombs', 'artilleryCannons', 'radiationEnemies',
  'demonEnemies', 'vomitEnemies', 'birds', 'bots', 'partyPoppers', 'poopPickups', 'collectibles', 'triggers', 'solids',
];

function asObject(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
}
function number(value: unknown, fallback = 0): number { return typeof value === 'number' && Number.isFinite(value) ? value : fallback; }
function array(value: unknown): unknown[] { return Array.isArray(value) ? value : []; }
function hexColor(color: number): string { return `#${Math.round(color).toString(16).padStart(6, '0')}`; }
function rgba(color: string, alpha: number): string {
  const normalized = color.startsWith('#') ? color.slice(1) : color;
  const value = Number.parseInt(normalized.length === 3 ? normalized.split('').map((part) => part + part).join('') : normalized, 16);
  if (!Number.isFinite(value)) return `rgba(255,255,255,${alpha})`;
  return `rgba(${(value >> 16) & 255},${(value >> 8) & 255},${value & 255},${alpha})`;
}

class CanvasBorderGraphics implements BorderGraphicsLike {
  private lineWidth = 1;
  private strokeColor = '#91a5bb';
  private strokeAlpha = 1;
  private fillColor = '#91a5bb';
  private fillAlpha = 1;
  constructor(private readonly context: CanvasRenderingContext2D) {}
  lineStyle(width: number, color: number, alpha = 1): unknown {
    this.lineWidth = width; this.strokeColor = hexColor(color); this.strokeAlpha = alpha; return this;
  }
  lineBetween(x1: number, y1: number, x2: number, y2: number): unknown {
    const ctx = this.context; ctx.save(); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
    ctx.strokeStyle = rgba(this.strokeColor, this.strokeAlpha); ctx.lineWidth = this.lineWidth; ctx.stroke(); ctx.restore(); return this;
  }
  fillStyle(color: number, alpha = 1): unknown { this.fillColor = hexColor(color); this.fillAlpha = alpha; return this; }
  fillEllipse(x: number, y: number, width: number, height: number): unknown {
    const ctx = this.context; ctx.save(); ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, width / 2), Math.max(0.1, height / 2), 0, 0, Math.PI * 2);
    ctx.fillStyle = rgba(this.fillColor, this.fillAlpha); ctx.fill(); ctx.restore(); return this;
  }
  strokeEllipse(x: number, y: number, width: number, height: number): unknown {
    const ctx = this.context; ctx.save(); ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, width / 2), Math.max(0.1, height / 2), 0, 0, Math.PI * 2);
    ctx.strokeStyle = rgba(this.strokeColor, this.strokeAlpha); ctx.lineWidth = this.lineWidth; ctx.stroke(); ctx.restore(); return this;
  }
  fillPoints(points: Array<{ x: number; y: number }>, closeShape = true, closePath = true): unknown {
    if (!points.length) return this;
    const ctx = this.context; ctx.save(); ctx.beginPath(); ctx.moveTo(points[0].x, points[0].y);
    for (let index = 1; index < points.length; index += 1) ctx.lineTo(points[index].x, points[index].y);
    if (closePath) ctx.closePath();
    if (closeShape) { ctx.fillStyle = rgba(this.fillColor, this.fillAlpha); ctx.fill(); }
    ctx.strokeStyle = rgba(this.strokeColor, this.strokeAlpha); ctx.lineWidth = this.lineWidth; ctx.stroke(); ctx.restore(); return this;
  }
}

export class LevelCanvas {
  readonly canvas: HTMLCanvasElement;
  private readonly context: CanvasRenderingContext2D;
  private width = 1;
  private height = 1;
  private pixelRatio = 1;
  private state: CanvasRenderState | null = null;
  private readonly textureCache = new Map<string, HTMLCanvasElement>();

  constructor(canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Your browser does not support the 2D canvas editor.');
    this.canvas = canvas;
    this.context = context;
    this.resize();
  }

  resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(1, rect.width);
    this.height = Math.max(1, rect.height);
    this.pixelRatio = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(this.width * this.pixelRatio);
    this.canvas.height = Math.round(this.height * this.pixelRatio);
    this.render();
  }

  setState(state: CanvasRenderState): void { this.state = state; this.render(); }

  screenToWorld(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    if (!this.state) return { x, y };
    const { centerX, centerY, zoom } = this.state.view;
    return { x: centerX + (x - this.width / 2) / zoom, y: centerY + (y - this.height / 2) / zoom };
  }

  screenDeltaToWorld(dx: number, dy: number): { x: number; y: number } {
    const zoom = this.state?.view.zoom ?? 1;
    return { x: dx / zoom, y: dy / zoom };
  }

  clientToCanvas(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    return { x: clientX - rect.left, y: clientY - rect.top };
  }

  hitTest(worldX: number, worldY: number, level: EditorDocument): CanvasHit | null {
    const point = { x: worldX, y: worldY };
    for (const collection of COLLECTION_ORDER) {
      const view = this.state?.view;
      if (collection === 'triggers' && view && !view.showTriggers) continue;
      if (collection === 'backgroundDecorations' && view && !view.showBackgroundDecorations) continue;
      if (collection === 'foregroundDecorations' && view && !view.showForegroundDecorations) continue;
      if (view && !view.showEntities && [
        'platformSwitches', 'rockets', 'rescueCages', 'statues', 'rollingObjects', 'bombs', 'artilleryCannons',
        'radiationEnemies', 'demonEnemies', 'vomitEnemies', 'birds', 'bots', 'partyPoppers', 'poopPickups', 'collectibles',
      ].includes(collection)) continue;
      const entries = array((level as unknown as Record<string, unknown>)[collection]);
      for (let index = entries.length - 1; index >= 0; index -= 1) {
        const item = asObject(entries[index]);
        if (collection === 'solids' && item.type === 'box') {
          const x = number(item.x); const y = number(item.y); const w = number(item.width); const h = number(item.height);
          if (worldX >= x && worldX <= x + w && worldY >= y && worldY <= y + h) return { collection, index, anchor: { x: x + w / 2, y: y + h / 2 } };
        } else if (collection === 'solids' && item.type === 'polygon') {
          const vertices = array(item.vertices).map((vertex) => Array.isArray(vertex) ? { x: number(vertex[0]), y: number(vertex[1]) } : { x: 0, y: 0 });
          if (pointInPolygon(point, vertices)) return { collection, index, anchor: polygonCenter(vertices) };
        } else if (collection === 'triggers') {
          const x = number(item.x); const y = number(item.y); const w = number(item.width); const h = number(item.height);
          if (worldX >= x && worldX <= x + w && worldY >= y && worldY <= y + h) return { collection, index, anchor: { x: x + w / 2, y: y + h / 2 } };
        } else {
          const anchor = getAnchor(item);
          const radius = getHitRadius(collection, item);
          if (collection === 'demonEnemies') {
            const area = asObject(item.spawnArea);
            if (worldX >= number(area.minX) && worldX <= number(area.maxX)
              && worldY >= number(area.minY) && worldY <= number(area.maxY)) return { collection, index, anchor };
          }
          if (collection === 'rockets') {
            const button = asObject(item.button);
            const sign = asObject(item.heliumSign);
            const bodyHit = Math.hypot(worldX - anchor.x, worldY - anchor.y) <= radius;
            const buttonHit = typeof button.x === 'number' && typeof button.y === 'number'
              && worldX >= number(button.x) - 42 && worldX <= number(button.x) + 42
              && worldY >= number(button.y) - 18 && worldY <= number(button.y) + 16;
            const signHit = typeof sign.x === 'number' && typeof sign.y === 'number'
              && Math.abs(worldX - number(sign.x)) <= 36
              && worldY >= number(sign.y) - 55 && worldY <= number(sign.y) + 10;
            if (bodyHit || buttonHit || signHit) return { collection, index, anchor };
          } else if (collection === 'platformSwitches') {
            if (Math.hypot(worldX - anchor.x, worldY - anchor.y) <= radius) return { collection, index, anchor };
            const platform = asObject(item.platform);
            const halfWidth = number(platform.width, 170) / 2;
            for (const routePoint of array(platform.points)) {
              const route = asObject(routePoint);
              const px = number(route.x); const py = number(route.y);
              if (Math.hypot(worldX - px, worldY - py) <= 25
                || (Math.abs(worldX - px) <= halfWidth && Math.abs(worldY - py) <= 16)) return { collection, index, anchor };
            }
          } else if (collection === 'decorations') {
            const type = String(item.type ?? 'circle');
            const x = number(item.x); const y = number(item.y);
            if (type === 'rectangle' && worldX >= x && worldX <= x + number(item.width, 40)
              && worldY >= y && worldY <= y + number(item.height, 30)) return { collection, index, anchor };
            if (type === 'line' && distanceToSegment(point, { x, y }, { x: x + number(item.width, 40), y: y + number(item.height, 0) }) <= 9) return { collection, index, anchor };
            if (type === 'text' && worldX >= x && worldX <= x + Math.max(24, String(item.text ?? '').length * 12)
              && worldY >= y - 22 && worldY <= y + 6) return { collection, index, anchor };
            if (type === 'circle' && Math.hypot(worldX - x, worldY - y) <= number(item.radius, 12) + 8) return { collection, index, anchor };
          } else if (Math.hypot(worldX - anchor.x, worldY - anchor.y) <= radius) {
            return { collection, index, anchor };
          }
        }
      }
    }
    return null;
  }

  render(): void {
    if (!this.state) return;
    const ctx = this.context;
    const state = this.state;
    const { level, view } = state;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.fillStyle = '#09111d'; ctx.fillRect(0, 0, this.width * this.pixelRatio, this.height * this.pixelRatio);
    ctx.setTransform(
      this.pixelRatio * view.zoom, 0, 0, this.pixelRatio * view.zoom,
      this.pixelRatio * (this.width / 2 - view.centerX * view.zoom),
      this.pixelRatio * (this.height / 2 - view.centerY * view.zoom),
    );
    this.drawWorldBackground(level);
    if (view.showGrid) this.drawGrid(view);
    if (view.showBackgroundDecorations) this.drawDecorations(array(level.backgroundDecorations), true);
    this.drawKillPlane(level);
    for (const solid of array(level.solids)) this.drawSolid(asSolid(solid), level);
    if (view.showTriggers) this.drawTriggers(array(level.triggers));
    if (view.showEntities) this.drawEntities(level);
    this.drawSpawn(level);
    if (view.showForegroundDecorations) this.drawDecorations(array(level.foregroundDecorations), false);
    this.drawGenericDecorations(array(level.decorations));
    this.drawWorldBorder(level);
    this.drawSelection(state);
    this.drawPlacementPreview(state);
  }

  private drawWorldBackground(level: EditorDocument): void {
    const ctx = this.context;
    const world = asObject(level.world);
    const width = number(world.width); const height = number(world.height);
    const background = typeof world.backgroundColor === 'string' ? world.backgroundColor : '#18212f';
    ctx.fillStyle = background; ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = 'rgba(37,54,76,0.55)';
    for (let index = 0; index < Math.ceil(width / 420); index += 1) {
      const x = index * 420 + 40;
      ctx.beginPath(); ctx.ellipse(x, 170 + (index % 3) * 48, 70 + (index % 2) * 25, 70 + (index % 2) * 25, 0, 0, Math.PI * 2); ctx.fill();
    }
  }

  private drawWorldBorder(level: EditorDocument): void {
    const world = asObject(level.world);
    const width = number(world.width); const height = number(world.height);
    const ctx = this.context;
    ctx.save(); ctx.strokeStyle = 'rgba(195,215,238,0.55)'; ctx.lineWidth = 2; ctx.setLineDash([12, 8]);
    ctx.strokeRect(0, 0, width, height); ctx.setLineDash([]); ctx.restore();
  }

  private drawGrid(view: CanvasViewState): void {
    const ctx = this.context;
    const minX = view.centerX - this.width / (2 * view.zoom);
    const maxX = view.centerX + this.width / (2 * view.zoom);
    const minY = view.centerY - this.height / (2 * view.zoom);
    const maxY = view.centerY + this.height / (2 * view.zoom);
    const step = view.zoom < 0.22 ? 200 : view.zoom < 0.45 ? 100 : 50;
    ctx.save(); ctx.lineWidth = 1 / view.zoom;
    ctx.strokeStyle = 'rgba(155,179,207,0.09)'; ctx.beginPath();
    for (let x = Math.floor(minX / step) * step; x <= maxX; x += step) { ctx.moveTo(x, minY); ctx.lineTo(x, maxY); }
    for (let y = Math.floor(minY / step) * step; y <= maxY; y += step) { ctx.moveTo(minX, y); ctx.lineTo(maxX, y); }
    ctx.stroke();
    const major = step * 4;
    ctx.strokeStyle = 'rgba(155,179,207,0.16)'; ctx.beginPath();
    for (let x = Math.floor(minX / major) * major; x <= maxX; x += major) { ctx.moveTo(x, minY); ctx.lineTo(x, maxY); }
    for (let y = Math.floor(minY / major) * major; y <= maxY; y += major) { ctx.moveTo(minX, y); ctx.lineTo(maxX, y); }
    ctx.stroke(); ctx.restore();
  }

  private drawKillPlane(level: EditorDocument): void {
    const world = asObject(level.world); const y = number(world.killPlaneY); const width = number(world.width);
    const ctx = this.context;
    ctx.save(); ctx.strokeStyle = 'rgba(238,91,103,0.75)'; ctx.lineWidth = 2; ctx.setLineDash([16, 8]);
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(238,91,103,0.9)'; ctx.font = 'bold 12px Inter, sans-serif'; ctx.textAlign = 'left'; ctx.fillText('KILL PLANE', 12, y - 9); ctx.restore();
  }

  private drawSolid(solid: SolidDefinition, level: EditorDocument): void {
    const ctx = this.context;
    const material = solid.material ?? 'normal';
    const movableBox = solid.type === 'box' && Boolean(solid.movable);
    const color = movableBox ? '#397f8d' : MATERIAL_COLORS[material] ?? MATERIAL_COLORS.normal;
    const isGlass = material === 'glass';
    ctx.save(); ctx.beginPath();
    if (solid.type === 'box') ctx.rect(solid.x, solid.y, solid.width, solid.height);
    else {
      if (!solid.vertices.length) { ctx.restore(); return; }
      ctx.moveTo(solid.vertices[0][0], solid.vertices[0][1]);
      for (let index = 1; index < solid.vertices.length; index += 1) ctx.lineTo(solid.vertices[index][0], solid.vertices[index][1]);
      ctx.closePath();
    }
    ctx.fillStyle = rgba(color, movableBox ? 0.98 : isGlass ? 0.26 : 1); ctx.fill();
    if (solid.texture) this.drawTexture(ctx, solid, level.id);
    ctx.restore();
    const borderGraphics = new CanvasBorderGraphics(ctx);
    const defaultBorderColor = movableBox ? 0xf0c66d : isGlass ? 0xc5f7ff : 0x91a5bb;
    if (solid.type === 'box') drawBoxBorders(borderGraphics, solid.x, solid.y, solid.width, solid.height, solid.borders, defaultBorderColor);
    else drawPolygonBorders(borderGraphics, solid.vertices, solid.borders, defaultBorderColor);
    if (solid.springSurfaces?.length && !isGlass) {
      if (solid.type === 'box') {
        const edges: Array<{ side: 'top' | 'right' | 'bottom' | 'left'; a: { x: number; y: number }; b: { x: number; y: number }; normal: { x: number; y: number } }> = [
          { side: 'top', a: { x: solid.x, y: solid.y }, b: { x: solid.x + solid.width, y: solid.y }, normal: { x: 0, y: -1 } },
          { side: 'right', a: { x: solid.x + solid.width, y: solid.y }, b: { x: solid.x + solid.width, y: solid.y + solid.height }, normal: { x: 1, y: 0 } },
          { side: 'bottom', a: { x: solid.x + solid.width, y: solid.y + solid.height }, b: { x: solid.x, y: solid.y + solid.height }, normal: { x: 0, y: 1 } },
          { side: 'left', a: { x: solid.x, y: solid.y + solid.height }, b: { x: solid.x, y: solid.y }, normal: { x: -1, y: 0 } },
        ];
        for (const spring of solid.springSurfaces) if ('side' in spring) {
          const edge = edges.find((entry) => entry.side === spring.side);
          if (edge) drawSpringTape(borderGraphics, { edge: 0, ...edge });
        }
      } else {
        for (const spring of solid.springSurfaces) if ('edge' in spring) {
          const index = spring.edge; const a = solid.vertices[index]; const b = solid.vertices[(index + 1) % solid.vertices.length];
          if (!a || !b) continue;
          const normal = polygonEdgeOutwardNormal(solid.vertices.map(([x, y]) => ({ x, y })), index);
          drawSpringTape(borderGraphics, { edge: index, a: { x: a[0], y: a[1] }, b: { x: b[0], y: b[1] }, normal });
        }
      }
    }
    if (solid.breakable) {
      const center = solid.type === 'box' ? { x: solid.x + solid.width / 2, y: solid.y + solid.height / 2 } : polygonCenter(solid.vertices.map(([x, y]) => ({ x, y })));
      this.drawTinyTag(center.x, center.y, 'BREAK', '#f3a5a9');
    }
  }

  private drawTexture(ctx: CanvasRenderingContext2D, solid: SolidDefinition, levelId: string): void {
    if (!solid.texture) return;
    let left: number; let top: number; let width: number; let height: number; let points: Array<{ x: number; y: number }>;
    if (solid.type === 'box') {
      left = solid.x; top = solid.y; width = solid.width; height = solid.height;
      points = [{ x: 0, y: 0 }, { x: width, y: 0 }, { x: width, y: height }, { x: 0, y: height }];
    } else {
      const xs = solid.vertices.map(([x]) => x); const ys = solid.vertices.map(([, y]) => y);
      left = Math.min(...xs); top = Math.min(...ys); width = Math.max(1, Math.max(...xs) - left); height = Math.max(1, Math.max(...ys) - top);
      points = solid.vertices.map(([x, y]) => ({ x: x - left, y: y - top }));
    }
    const cacheKey = `${levelId}:${solid.id}:${width}:${height}:${JSON.stringify(solid.texture)}:${JSON.stringify(points)}`;
    let textureCanvas = this.textureCache.get(cacheKey);
    if (!textureCanvas) {
      const resolution = Math.min(2, 1536 / Math.max(width, height, 1));
      textureCanvas = document.createElement('canvas');
      textureCanvas.width = Math.max(8, Math.ceil(width * resolution));
      textureCanvas.height = Math.max(8, Math.ceil(height * resolution));
      const textureContext = textureCanvas.getContext('2d');
      if (!textureContext) return;
      textureContext.scale(textureCanvas.width / width, textureCanvas.height / height);
      textureContext.beginPath(); textureContext.moveTo(points[0].x, points[0].y);
      for (let index = 1; index < points.length; index += 1) textureContext.lineTo(points[index].x, points[index].y);
      textureContext.closePath(); textureContext.clip();
      const fallbackSeed = hashSurfaceTextureSeed(solid.type === 'box' && solid.movable ? `movable:${solid.id}` : `${levelId}:${solid.id}`);
      drawSurfacePattern(textureContext, width, height, normalizeSurfaceTexture(solid.texture as SurfaceTextureAssignment, fallbackSeed));
      if (this.textureCache.size > 120) this.textureCache.clear();
      this.textureCache.set(cacheKey, textureCanvas);
    }
    ctx.drawImage(textureCanvas, left, top, width, height);
  }

  private drawTriggers(triggers: unknown[]): void {
    const ctx = this.context;
    for (const raw of triggers) {
      const trigger = asObject(raw); const x = number(trigger.x); const y = number(trigger.y); const w = number(trigger.width); const h = number(trigger.height);
      const type = String(trigger.type ?? 'hazard');
      const color = type === 'checkpoint' ? '#61d8a1' : type === 'goal' ? '#bd8bff' : '#f06e77';
      ctx.save(); ctx.fillStyle = rgba(color, 0.11); ctx.strokeStyle = rgba(color, 0.95); ctx.lineWidth = 2; ctx.setLineDash([8, 5]);
      ctx.fillRect(x, y, w, h); ctx.strokeRect(x, y, w, h); ctx.setLineDash([]);
      ctx.fillStyle = color; ctx.font = 'bold 11px Inter, sans-serif'; ctx.textAlign = 'left'; ctx.fillText(type.toUpperCase(), x + 5, y - 7); ctx.restore();
      if (type === 'checkpoint' && typeof trigger.respawnX === 'number' && typeof trigger.respawnY === 'number') {
        ctx.save(); ctx.strokeStyle = 'rgba(97,216,161,0.45)'; ctx.lineWidth = 1.5; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(x + w / 2, y + h / 2); ctx.lineTo(trigger.respawnX, trigger.respawnY); ctx.stroke(); ctx.restore();
      }
    }
  }

  private drawEntities(level: EditorDocument): void {
    for (const collection of COLLECTION_ORDER) {
      if (collection === 'solids' || collection === 'triggers' || collection === 'decorations' || collection === 'backgroundDecorations' || collection === 'foregroundDecorations') continue;
      for (const item of array((level as unknown as Record<string, unknown>)[collection])) this.drawEntity(collection, asObject(item));
    }
  }

  private drawEntity(collection: string, item: Record<string, unknown>): void {
    const ctx = this.context;
    const anchor = getAnchor(item); const x = anchor.x; const y = anchor.y;
    const radius = getHitRadius(collection, item);
    ctx.save(); ctx.lineWidth = 2;
    switch (collection) {
      case 'bots': this.drawFace(x, y, radius, '#d95b61', '#371e2c'); this.drawPatrol(item, y + radius + 14); break;
      case 'birds':
        ctx.fillStyle = '#f2d47b'; ctx.beginPath(); ctx.ellipse(x, y, radius * 1.12, radius * 0.7, -0.15, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#d7e5ee'; ctx.beginPath(); ctx.ellipse(x - radius * 0.5, y - radius * 0.05, radius * 0.55, radius * 0.38, -0.6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x + 5, y - 4, 4, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#263446'; ctx.beginPath(); ctx.arc(x + 6, y - 4, 2, 0, Math.PI * 2); ctx.fill();
        this.drawPatrol(item, y + radius + 14); break;
      case 'radiationEnemies': this.drawFace(x, y, radius, '#e3d54b', '#453c19', '☢'); this.drawPatrol(item, y + radius + 14); break;
      case 'vomitEnemies': this.drawFace(x, y, radius, '#60bb74', '#1d442f'); this.drawCircle(x + radius * 0.84, y + radius * 0.42, 5, '#a8e77d'); break;
      case 'demonEnemies': {
        const area = asObject(item.spawnArea); const ax = number(area.minX); const ay = number(area.minY); const aw = number(area.maxX) - ax; const ah = number(area.maxY) - ay;
        ctx.strokeStyle = 'rgba(190,122,255,0.65)'; ctx.fillStyle = 'rgba(177,111,255,0.08)'; ctx.setLineDash([7, 5]); ctx.fillRect(ax, ay, aw, ah); ctx.strokeRect(ax, ay, aw, ah); ctx.setLineDash([]);
        this.drawFace(x, y, radius, '#9360ce', '#2c1b42', '😈'); break;
      }
      case 'bombs':
        this.drawCircle(x, y, radius, '#303c4b', '#a8b7c8');
        ctx.strokeStyle = '#efb954'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x + radius * 0.2, y - radius * 0.8); ctx.quadraticCurveTo(x + radius * 0.9, y - radius * 1.45, x + radius * 1.1, y - radius * 1.2); ctx.stroke();
        ctx.fillStyle = '#f3d37e'; ctx.beginPath(); ctx.arc(x + radius * 1.12, y - radius * 1.2, 3.5, 0, Math.PI * 2); ctx.fill(); break;
      case 'artilleryCannons':
        ctx.fillStyle = '#6f7b88'; ctx.strokeStyle = '#1c2a38'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y + 7, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#c1cbd2'; ctx.fillRect(x - 9, y - 18, 54, 13); ctx.strokeRect(x - 9, y - 18, 54, 13);
        ctx.fillStyle = '#293441'; ctx.beginPath(); ctx.arc(x, y + 7, 8, 0, Math.PI * 2); ctx.fill(); break;
      case 'statues':
        ctx.fillStyle = '#a08a55'; ctx.fillRect(x - 25, y - 9, 50, 9); ctx.fillStyle = '#758b83'; ctx.fillRect(x - 16, y - 52, 32, 43); this.drawFace(x, y - 68, 17, '#839b8d', '#2e3c40', '☹'); this.drawLabel(x, y + 18, 'STATUE', '#e3d29a'); break;
      case 'rescueCages':
        ctx.fillStyle = '#94613c'; ctx.fillRect(x - 24, y - 50, 48, 44); ctx.strokeStyle = '#d0a16c'; ctx.lineWidth = 4; ctx.strokeRect(x - 24, y - 50, 48, 44);
        for (const dx of [-12, 0, 12]) { ctx.beginPath(); ctx.moveTo(x + dx, y - 49); ctx.lineTo(x + dx, y - 6); ctx.stroke(); }
        this.drawFace(x, y - 25, 9, '#e4c34d', '#3c3030', '☹'); this.drawLabel(x, y + 15, 'CAGE', '#d2ad7b'); break;
      case 'rockets': this.drawRocket(item); break;
      case 'rollingObjects':
        this.drawCircle(x, y, radius, item.appearance === 'snow' ? '#e5f4fb' : '#788593', item.appearance === 'snow' ? '#a8c5d3' : '#354452');
        ctx.strokeStyle = item.appearance === 'snow' ? 'rgba(255,255,255,.65)' : 'rgba(35,47,59,.55)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, radius * 0.7, -2.3, 0.7); ctx.stroke();
        break;
      case 'collectibles':
        if (item.type === 'heliumBalloon') {
          const balloonColor = typeof item.color === 'string' ? item.color : '#55bce9';
          ctx.fillStyle = balloonColor; ctx.strokeStyle = '#d6f5ff'; ctx.beginPath(); ctx.ellipse(x, y - 5, 11, 15, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x, y + 10); ctx.bezierCurveTo(x - 5, y + 23, x + 5, y + 26, x, y + 36); ctx.stroke();
        } else { this.drawFace(x, y, 16, '#f4c64e', '#513d1b', '♥'); }
        break;
      case 'poopPickups': this.drawPoop(x, y, radius); break;
      case 'partyPoppers':
        ctx.fillStyle = '#f0d47a'; ctx.strokeStyle = '#8b5a29'; ctx.beginPath(); ctx.moveTo(x - 11, y + 12); ctx.lineTo(x - 3, y - 15); ctx.lineTo(x + 13, y + 8); ctx.closePath(); ctx.fill(); ctx.stroke();
        for (const [dx, dy, c] of [[-17, -17, '#ec6873'], [2, -24, '#78d1a2'], [20, -14, '#6aaee3']] as Array<[number, number, string]>) this.drawCircle(x + dx, y + dy, 3, c);
        break;
      case 'platformSwitches': this.drawPlatformSwitch(item); break;
    }
    this.drawLabel(x, y + radius + 23, shortId(String(item.id ?? collection)), '#afc0d3');
    ctx.restore();
  }

  private drawRocket(item: Record<string, unknown>): void {
    const ctx = this.context; const x = number(item.x); const y = number(item.y);
    ctx.fillStyle = '#d5dfe6'; ctx.strokeStyle = '#384959'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(x, y - 95); ctx.quadraticCurveTo(x + 23, y - 73, x + 20, y - 22); ctx.lineTo(x + 15, y); ctx.lineTo(x - 15, y); ctx.lineTo(x - 20, y - 22); ctx.quadraticCurveTo(x - 23, y - 73, x, y - 95); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#e85e62'; ctx.beginPath(); ctx.moveTo(x - 17, y - 28); ctx.lineTo(x - 31, y - 3); ctx.lineTo(x - 12, y - 8); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + 17, y - 28); ctx.lineTo(x + 31, y - 3); ctx.lineTo(x + 12, y - 8); ctx.closePath(); ctx.fill();
    this.drawCircle(x, y - 57, 8, '#5cbce6', '#344c60');
    const button = asObject(item.button); const bx = number(button.x, x - 115); const by = number(button.y, y - 36);
    ctx.fillStyle = '#616f7c'; ctx.fillRect(bx - 34, by, 68, 12); ctx.fillStyle = '#e95c58'; ctx.beginPath(); ctx.arc(bx, by - 7, 9, 0, Math.PI * 2); ctx.fill();
    const sign = asObject(item.heliumSign);
    if (typeof sign.x === 'number' && typeof sign.y === 'number') {
      ctx.save(); ctx.translate(number(sign.x), number(sign.y) - 25); ctx.rotate(number(sign.angle) * Math.PI / 180);
      ctx.fillStyle = '#b88b4c'; ctx.fillRect(-2, 0, 4, 27); ctx.fillStyle = '#e7c56e'; ctx.fillRect(-23, -24, 46, 22); ctx.fillStyle = '#3e3326'; ctx.font = 'bold 10px Inter'; ctx.textAlign = 'center'; ctx.fillText(`${number(item.requiredHelium, 3)} ♥`, 0, -9); ctx.restore();
    }
  }

  private drawPlatformSwitch(item: Record<string, unknown>): void {
    const ctx = this.context; const lever = asObject(item.lever); const platform = asObject(item.platform);
    const points = array(platform.points).map((point) => asObject(point));
    const leverX = number(lever.x); const leverY = number(lever.y); const first = points[0] ?? { x: leverX + 200, y: leverY + 100 };
    ctx.strokeStyle = 'rgba(221,184,81,0.7)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(leverX, leverY); ctx.lineTo(leverX + 18, leverY - 33); ctx.stroke();
    this.drawCircle(leverX, leverY, 8, '#c7a35c', '#564329');
    ctx.strokeStyle = 'rgba(112,191,218,0.82)'; ctx.lineWidth = 2; ctx.setLineDash([7, 5]); ctx.beginPath();
    points.forEach((point, index) => { if (index === 0) ctx.moveTo(number(point.x), number(point.y)); else ctx.lineTo(number(point.x), number(point.y)); }); ctx.stroke(); ctx.setLineDash([]);
    for (const point of points) this.drawCircle(number(point.x), number(point.y), 5, '#7bc6dc');
    const width = number(platform.width, 170); const px = number(first.x); const py = number(first.y);
    ctx.fillStyle = '#6b8294'; ctx.fillRect(px - width / 2, py - 7, width, 14); ctx.strokeStyle = '#c3d6e4'; ctx.strokeRect(px - width / 2, py - 7, width, 14);
  }

  private drawPatrol(item: Record<string, unknown>, lineY: number): void {
    const ctx = this.context; const range = asObject(item.patrolRange);
    if (typeof range.minX !== 'number' || typeof range.maxX !== 'number') return;
    ctx.save(); ctx.strokeStyle = 'rgba(221,229,238,0.55)'; ctx.lineWidth = 1.4; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(number(range.minX), lineY); ctx.lineTo(number(range.maxX), lineY); ctx.stroke(); ctx.setLineDash([]);
    this.drawCircle(number(range.minX), lineY, 3, '#d2dce8'); this.drawCircle(number(range.maxX), lineY, 3, '#d2dce8'); ctx.restore();
  }

  private drawPoop(x: number, y: number, radius: number): void {
    const ctx = this.context; ctx.fillStyle = '#8d5b39'; ctx.strokeStyle = '#503724'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - radius * 0.9, y + radius * 0.7); ctx.bezierCurveTo(x - radius, y + radius * 0.1, x - radius * 0.45, y - radius * 0.25, x - radius * 0.2, y - radius * 0.6);
    ctx.bezierCurveTo(x - radius * 0.12, y - radius * 1.18, x + radius * 0.3, y - radius * 0.9, x + radius * 0.25, y - radius * 0.45);
    ctx.bezierCurveTo(x + radius * 0.88, y - radius * 0.58, x + radius * 0.9, y + radius * 0.1, x + radius, y + radius * 0.7); ctx.closePath(); ctx.fill(); ctx.stroke();
    this.drawCircle(x - 5, y, 2.2, '#fff'); this.drawCircle(x + 4, y, 2.2, '#fff');
  }

  private drawFace(x: number, y: number, radius: number, fill: string, stroke: string, symbol?: string): void {
    this.drawCircle(x, y, radius, fill, stroke);
    const ctx = this.context;
    if (symbol) { ctx.save(); ctx.fillStyle = '#332d29'; ctx.font = `bold ${Math.max(11, radius * 0.9)}px Inter`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(symbol, x, y + 1); ctx.restore(); return; }
    ctx.save(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - radius * 0.34, y - radius * 0.15, Math.max(2, radius * 0.18), 0, Math.PI * 2); ctx.arc(x + radius * 0.34, y - radius * 0.15, Math.max(2, radius * 0.18), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1e2935'; ctx.beginPath(); ctx.arc(x - radius * 0.31, y - radius * 0.1, Math.max(1.5, radius * 0.09), 0, Math.PI * 2); ctx.arc(x + radius * 0.37, y - radius * 0.1, Math.max(1.5, radius * 0.09), 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3b2e2a'; ctx.lineWidth = Math.max(1.5, radius * 0.09); ctx.beginPath(); ctx.arc(x, y + radius * 0.03, radius * 0.38, 0.2, Math.PI - 0.2); ctx.stroke(); ctx.restore();
  }

  private drawCircle(x: number, y: number, radius: number, fill: string, stroke?: string): void {
    const ctx = this.context; ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
  }

  private drawLabel(x: number, y: number, text: string, color: string): void {
    const ctx = this.context; ctx.save(); ctx.font = '10px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const width = ctx.measureText(text).width + 9; ctx.fillStyle = 'rgba(10,18,29,0.72)'; ctx.fillRect(x - width / 2, y - 7, width, 14);
    ctx.fillStyle = color; ctx.fillText(text, x, y); ctx.restore();
  }
  private drawTinyTag(x: number, y: number, text: string, color: string): void { this.drawLabel(x, y, text, color); }

  private drawDecorations(items: unknown[], background: boolean): void {
    const ctx = this.context;
    for (const raw of items) {
      const item = asObject(raw); const x = number(item.x); const y = number(item.y); const scale = number(item.scale, 1); const opacity = number(item.opacity, background ? 0.32 : 1);
      const type = String(item.type ?? '');
      ctx.save(); ctx.translate(x, y); ctx.rotate(number(item.rotation) * Math.PI / 180); ctx.scale(scale, scale); ctx.globalAlpha = opacity;
      if (background) {
        const palette = String(item.palette ?? 'forest');
        if (type === 'pineTree') {
          ctx.fillStyle = palette === 'autumn' ? '#70533d' : '#4d7561'; ctx.fillRect(-5, -34, 10, 34);
          for (let row = 0; row < 3; row += 1) { ctx.beginPath(); ctx.moveTo(0, -150 + row * 37); ctx.lineTo(-40 + row * 7, -73 + row * 36); ctx.lineTo(40 - row * 7, -73 + row * 36); ctx.closePath(); ctx.fillStyle = palette === 'autumn' ? ['#a8794e', '#9c7548', '#7f6947'][row] : ['#47745f', '#3d6957', '#315a4c'][row]; ctx.fill(); }
        } else if (type === 'leafyTree') {
          ctx.fillStyle = '#69543e'; ctx.fillRect(-6, -60, 12, 60); ctx.fillStyle = palette === 'autumn' ? '#ad8052' : '#547e61';
          for (const [cx, cy, r] of [[-25, -108, 30], [7, -126, 36], [34, -95, 29], [-9, -80, 31]] as Array<[number, number, number]>) { ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); }
        } else if (type === 'weirdHouse') {
          ctx.fillStyle = '#9b7253'; ctx.fillRect(-46, -100, 92, 100); ctx.fillStyle = '#715447'; ctx.beginPath(); ctx.moveTo(-58, -98); ctx.lineTo(4, -166); ctx.lineTo(58, -97); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#e5c777'; ctx.fillRect(-27, -72, 22, 27); ctx.fillRect(12, -72, 22, 27); ctx.fillStyle = '#4d5b68'; ctx.fillRect(-8, -43, 19, 43);
        } else if (type === 'planet') {
          ctx.strokeStyle = '#c39a68'; ctx.lineWidth = 13; ctx.beginPath(); ctx.ellipse(0, 0, 85, 23, -0.25, 0, Math.PI * 2); ctx.stroke(); ctx.fillStyle = '#bd9067'; ctx.beginPath(); ctx.arc(0, 0, 47, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#d6b083'; ctx.beginPath(); ctx.arc(-12, -11, 19, 0, Math.PI * 2); ctx.fill();
        } else if (type === 'starCluster') {
          ctx.fillStyle = '#f0d889'; for (let i = 0; i < 7; i += 1) { const sx = Math.sin(i * 7.4) * 54; const sy = Math.cos(i * 4.7) * 34; this.drawStar(ctx, sx, sy, 3 + (i % 3)); }
        } else if (type === 'meteorShower') {
          for (let i = 0; i < 4; i += 1) { const mx = -210 + i * 120; const my = -120 + (i % 2) * 70; ctx.strokeStyle = 'rgba(173,190,211,0.5)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(mx - 22, my - 18); ctx.lineTo(mx, my); ctx.stroke(); this.drawStar(ctx, mx, my, 5); }
          ctx.strokeStyle = 'rgba(190,204,220,0.25)'; ctx.setLineDash([5, 7]); ctx.strokeRect(-280, -170, 560, 340); ctx.setLineDash([]);
        } else if (type === 'snowman') {
          ctx.fillStyle = '#dcecf2'; for (const [cy, r] of [[-28, 29], [-79, 22], [-119, 15]] as Array<[number, number]>) { ctx.beginPath(); ctx.arc(0, cy, r, 0, Math.PI * 2); ctx.fill(); }
          ctx.fillStyle = '#263343'; ctx.fillRect(-17, -143, 34, 5); ctx.fillRect(-12, -163, 24, 22); ctx.fillStyle = '#e28c50'; ctx.beginPath(); ctx.moveTo(0, -118); ctx.lineTo(21, -112); ctx.lineTo(0, -108); ctx.fill();
        } else if (type === 'signalAsteroid') {
          ctx.fillStyle = 'rgba(86,112,132,0.82)';
          ctx.beginPath(); ctx.moveTo(-92, 15); ctx.lineTo(-81, -20); ctx.lineTo(-52, -45); ctx.lineTo(-17, -51); ctx.lineTo(23, -43); ctx.lineTo(66, -28); ctx.lineTo(91, 1); ctx.lineTo(80, 31); ctx.lineTo(45, 50); ctx.lineTo(4, 57); ctx.lineTo(-43, 49); ctx.lineTo(-78, 35); ctx.closePath(); ctx.fill();
          ctx.fillStyle = 'rgba(153,177,190,0.30)'; ctx.beginPath(); ctx.moveTo(-81, -20); ctx.lineTo(-52, -45); ctx.lineTo(-17, -51); ctx.lineTo(12, -41); ctx.lineTo(-15, -12); ctx.lineTo(-63, -2); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = 'rgba(185,205,214,0.35)'; ctx.lineWidth = 2; ctx.stroke();
          ctx.fillStyle = 'rgba(36,55,72,0.32)'; ctx.beginPath(); ctx.ellipse(-42, 18, 12, 6, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.ellipse(39, 27, 9, 5, 0.25, 0, Math.PI * 2); ctx.fill();
          const drawMiniHouse = (hx: number, hy: number, size: number, wall: string, roof: string, shape: 'gable' | 'round' = 'gable'): void => {
            ctx.save(); ctx.translate(hx, hy); ctx.rotate((hx < 0 ? -1 : 1) * 0.035); ctx.scale(size, size);
            ctx.fillStyle = wall;
            if (shape === 'round') {
              ctx.beginPath(); ctx.moveTo(-43, 0); ctx.lineTo(-43, -66); ctx.quadraticCurveTo(-43, -105, 0, -105); ctx.quadraticCurveTo(43, -105, 43, -66); ctx.lineTo(43, 0); ctx.closePath(); ctx.fill();
              ctx.fillStyle = roof; ctx.beginPath(); ctx.ellipse(0, -92, 48, 23, 0, Math.PI, Math.PI * 2); ctx.fill();
              ctx.fillStyle = 'rgba(237,211,143,0.72)'; ctx.fillRect(-28, -62, 16, 23); ctx.fillRect(12, -62, 16, 23);
            } else {
              ctx.fillRect(-46, -100, 92, 100); ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(-58, -98); ctx.lineTo(4, -166); ctx.lineTo(58, -97); ctx.closePath(); ctx.fill();
              ctx.fillStyle = 'rgba(237,211,143,0.72)'; ctx.fillRect(-27, -72, 22, 27); ctx.fillRect(12, -72, 22, 27);
            }
            ctx.fillStyle = 'rgba(47,58,66,0.82)'; ctx.fillRect(-8, -43, 19, 43);
            ctx.restore();
          };
          const drawMiniPine = (tx: number, ty: number, size: number): void => {
            ctx.save(); ctx.translate(tx, ty); ctx.scale(size, size);
            ctx.fillStyle = 'rgba(112,91,67,0.88)'; ctx.fillRect(-5, -34, 10, 34);
            for (let row = 0; row < 3; row += 1) {
              ctx.beginPath(); ctx.moveTo(0, -150 + row * 37); ctx.lineTo(-40 + row * 7, -73 + row * 36); ctx.lineTo(40 - row * 7, -73 + row * 36); ctx.closePath();
              ctx.fillStyle = ['rgba(58,96,79,0.95)', 'rgba(69,111,88,0.95)', 'rgba(49,83,70,0.95)'][row]; ctx.fill();
            }
            ctx.restore();
          };
          // Irregular rocky shoulders around the beacon give the asteroid a
          // less symmetrical silhouette. They remain part of the background art.
          ctx.fillStyle = 'rgba(52,78,94,0.66)'; ctx.beginPath();
          ctx.moveTo(-57, 14); ctx.lineTo(-53, -8); ctx.lineTo(-45, -28); ctx.lineTo(-37, -49);
          ctx.lineTo(-29, -33); ctx.lineTo(-22, -24); ctx.lineTo(-17, -8); ctx.closePath(); ctx.fill();
          ctx.fillStyle = 'rgba(96,122,134,0.35)'; ctx.beginPath();
          ctx.moveTo(-53, -8); ctx.lineTo(-45, -28); ctx.lineTo(-37, -49); ctx.lineTo(-33, -19); ctx.closePath(); ctx.fill();
          ctx.fillStyle = 'rgba(46,72,88,0.68)'; ctx.beginPath();
          ctx.moveTo(18, 2); ctx.lineTo(22, -18); ctx.lineTo(31, -43); ctx.lineTo(39, -30); ctx.lineTo(48, -15); ctx.lineTo(54, 6); ctx.closePath(); ctx.fill();
          ctx.fillStyle = 'rgba(129,148,154,0.23)'; ctx.beginPath();
          ctx.moveTo(22, -18); ctx.lineTo(31, -43); ctx.lineTo(39, -30); ctx.lineTo(34, -12); ctx.closePath(); ctx.fill();
          // Homes and pines occupy a loose cluster across the upper half:
          // some near the rim, some tucked farther in beside the rocky peaks.
          drawMiniPine(-82, -13, 0.092);
          drawMiniHouse(-66, -1, 0.092, 'rgba(105,123,125,0.94)', 'rgba(139,128,96,0.96)');
          drawMiniHouse(-41, -13, 0.078, 'rgba(125,103,87,0.94)', 'rgba(160,111,77,0.96)');
          drawMiniPine(-27, -7, 0.082);
          drawMiniHouse(-15, -5, 0.071, 'rgba(92,105,131,0.94)', 'rgba(130,113,157,0.96)', 'round');
          drawMiniHouse(19, -19, 0.075, 'rgba(105,123,125,0.94)', 'rgba(139,128,96,0.96)');
          drawMiniPine(42, -9, 0.09);
          drawMiniHouse(58, -3, 0.085, 'rgba(125,103,87,0.94)', 'rgba(160,111,77,0.96)', 'round');
          drawMiniHouse(73, -4, 0.088, 'rgba(105,123,125,0.94)', 'rgba(139,128,96,0.96)');
          drawMiniPine(-48, -25, 0.073);
          drawMiniHouse(46, -25, 0.072, 'rgba(92,105,131,0.94)', 'rgba(130,113,157,0.96)');
          // A little watchtower adds a different skyline silhouette.
          ctx.save(); ctx.translate(-69, -12); ctx.scale(0.28, 0.28);
          ctx.fillStyle = 'rgba(89,109,128,0.86)'; ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(-6, -34); ctx.lineTo(6, -34); ctx.lineTo(9, 0); ctx.closePath(); ctx.fill();
          ctx.fillStyle = 'rgba(52,73,88,0.9)'; ctx.fillRect(-8, -39, 16, 7);
          ctx.fillStyle = 'rgba(142,119,112,0.92)'; ctx.beginPath(); ctx.moveTo(-11, -39); ctx.lineTo(0, -51); ctx.lineTo(11, -39); ctx.closePath(); ctx.fill();
          ctx.fillStyle = 'rgba(255,194,127,0.68)'; ctx.fillRect(-2, -31, 4, 6); ctx.fillRect(-2, -18, 4, 6);
          ctx.restore();
          // The lighthouse is 30% smaller, with its footing kept on the rock.
          ctx.save(); ctx.translate(0, -15.9); ctx.scale(0.7, 0.7);
          ctx.fillStyle = 'rgba(53,76,91,0.82)'; ctx.fillRect(-15, -57, 30, 8);
          ctx.fillStyle = 'rgba(130,150,156,0.82)'; ctx.beginPath(); ctx.moveTo(-12, -55); ctx.lineTo(12, -55); ctx.lineTo(6.5, -101); ctx.lineTo(-6.5, -101); ctx.closePath(); ctx.fill();
          ctx.fillStyle = 'rgba(38,62,76,0.66)'; ctx.fillRect(-4, -82, 3, 7); ctx.fillRect(2, -82, 3, 7);
          ctx.fillStyle = 'rgba(53,77,92,0.9)'; ctx.fillRect(-10, -113, 20, 13);
          ctx.fillStyle = 'rgba(157,182,188,0.62)'; ctx.fillRect(-7.5, -111, 4.2, 8); ctx.fillRect(3.3, -111, 4.2, 8);
          ctx.fillStyle = 'rgba(83,109,120,0.9)'; ctx.beginPath(); ctx.moveTo(-12, -113); ctx.lineTo(0, -122); ctx.lineTo(12, -113); ctx.closePath(); ctx.fill();
          ctx.fillStyle = 'rgba(255,111,104,0.30)'; ctx.beginPath(); ctx.arc(0, -107, 24, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = 'rgba(255,157,137,0.52)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -107, 19, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
          ctx.fillStyle = 'rgba(255,126,113,0.9)'; ctx.beginPath(); ctx.arc(0, -107, 6, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      } else {
        ctx.strokeStyle = '#d9d4c7'; ctx.fillStyle = '#d9d4c7'; ctx.lineWidth = 7; ctx.lineCap = 'round';
        if (type === 'fossilBall') {
          ctx.beginPath(); ctx.arc(0, 0, 38, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-28, 0); ctx.lineTo(28, 0); ctx.stroke();
          for (let i = 0; i < 6; i += 1) { const angle = i * Math.PI / 3; ctx.beginPath(); ctx.moveTo(Math.cos(angle) * 26, Math.sin(angle) * 26); ctx.lineTo(Math.cos(angle) * 53, Math.sin(angle) * 53); ctx.stroke(); }
        } else if (type === 'fossilDragon') {
          ctx.beginPath(); ctx.moveTo(-170, 45); ctx.lineTo(-90, -15); ctx.lineTo(-20, 35); ctx.lineTo(65, -38); ctx.lineTo(170, 40); ctx.stroke();
          for (let i = -4; i <= 4; i += 1) { ctx.beginPath(); ctx.moveTo(i * 24, 18); ctx.lineTo(i * 24 - 17, -6); ctx.stroke(); }
          ctx.beginPath(); ctx.arc(155, 10, 27, 0, Math.PI * 2); ctx.stroke();
        } else if (type === 'hazardSign') {
          ctx.fillStyle = '#9b7143'; ctx.fillRect(-3, -120, 6, 120); ctx.fillStyle = '#edc85d'; ctx.fillRect(-45, -155, 90, 43); ctx.strokeStyle = '#543e2b'; ctx.lineWidth = 3; ctx.strokeRect(-45, -155, 90, 43); ctx.fillStyle = '#513d2c'; ctx.font = 'bold 20px Inter'; ctx.textAlign = 'center'; ctx.fillText('!', 0, -124);
        } else if (type === 'acidLeagueSignTall' || type === 'acidLeagueSignShort') {
          this.drawAcidLeagueSign(ctx, type);
        }
      }
      ctx.restore();
    }
  }

  private drawAcidLeagueSign(ctx: CanvasRenderingContext2D, type: string): void {
    const postHeight = type === 'acidLeagueSignTall' ? 132 : 74;
    const plateTop = -postHeight - 17;
    const plateBottom = plateTop + 73;
    const crownY = -postHeight + 13;

    // Soft shadow under one continuous, flared cast-metal standard.
    ctx.fillStyle = 'rgba(7,19,33,0.3)';
    ctx.beginPath(); ctx.ellipse(1, 4, 48, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-5.5, -postHeight + 8); ctx.lineTo(5.5, -postHeight + 8);
    ctx.lineTo(7.5, -22); ctx.lineTo(11, -14); ctx.lineTo(18, -5);
    ctx.lineTo(18, -1); ctx.lineTo(-18, -1); ctx.lineTo(-18, -5);
    ctx.lineTo(-11, -14); ctx.lineTo(-7.5, -22); ctx.closePath();
    const mastGradient = ctx.createLinearGradient(-18, 0, 18, 0);
    mastGradient.addColorStop(0, '#243c40'); mastGradient.addColorStop(0.24, '#6c8580');
    mastGradient.addColorStop(0.48, '#b7c8bc'); mastGradient.addColorStop(0.68, '#526b69');
    mastGradient.addColorStop(1, '#1b3036');
    ctx.fillStyle = mastGradient; ctx.fill();
    ctx.strokeStyle = '#17272c'; ctx.lineWidth = 1.7; ctx.stroke();

    // Tapered bevels, a polished centre flute, and a small machined collar.
    ctx.fillStyle = 'rgba(205,222,210,0.36)'; ctx.beginPath();
    ctx.moveTo(-4.7, -postHeight + 11); ctx.lineTo(-1.9, -postHeight + 11);
    ctx.lineTo(-2.2, -23); ctx.lineTo(-10.5, -10); ctx.lineTo(-15, -4);
    ctx.lineTo(-17, -4); ctx.lineTo(-10.8, -14); ctx.lineTo(-7, -22); ctx.closePath(); ctx.fill();
    const fluteGradient = ctx.createLinearGradient(-2, 0, 2, 0);
    fluteGradient.addColorStop(0, '#758f8a'); fluteGradient.addColorStop(0.5, '#d6e1d3'); fluteGradient.addColorStop(1, '#435c5d');
    ctx.fillStyle = fluteGradient; ctx.fillRect(-1.7, -postHeight + 12, 3.4, Math.max(12, postHeight - 37));
    ctx.strokeStyle = 'rgba(222,235,219,0.7)'; ctx.lineWidth = 1; ctx.beginPath();
    ctx.moveTo(-4.2, -postHeight + 16); ctx.lineTo(-7, -25); ctx.stroke();

    const collarY = Math.round(-postHeight * 0.52);
    const collarGradient = ctx.createLinearGradient(-8, collarY, 8, collarY + 5);
    collarGradient.addColorStop(0, '#9eafa3'); collarGradient.addColorStop(0.48, '#41595b'); collarGradient.addColorStop(1, '#223a3f');
    ctx.fillStyle = collarGradient; ctx.beginPath(); ctx.roundRect(-8.5, collarY - 3, 17, 6, 2); ctx.fill();
    ctx.strokeStyle = 'rgba(198,214,199,0.75)'; ctx.lineWidth = 1; ctx.beginPath();
    ctx.moveTo(-5.5, collarY - 1); ctx.lineTo(5.5, collarY - 1); ctx.stroke();

    // Two small gusset braces visually tie the plaque into the mast.
    ctx.fillStyle = '#1b2e34'; ctx.beginPath();
    ctx.moveTo(-34, plateBottom - 1); ctx.lineTo(-6, plateBottom + 1); ctx.lineTo(-8, plateBottom + 18); ctx.closePath(); ctx.fill();
    ctx.moveTo(34, plateBottom - 1); ctx.lineTo(6, plateBottom + 1); ctx.lineTo(8, plateBottom + 18); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#6b8580'; ctx.beginPath();
    ctx.moveTo(-31, plateBottom + 1); ctx.lineTo(-9, plateBottom + 3); ctx.lineTo(-9, plateBottom + 13); ctx.closePath(); ctx.fill();
    ctx.moveTo(31, plateBottom + 1); ctx.lineTo(9, plateBottom + 3); ctx.lineTo(9, plateBottom + 13); ctx.closePath(); ctx.fill();

    // The lower shoe is one sculpted casting, with chamfered shoulders and fixing bolts.
    ctx.beginPath(); ctx.moveTo(-18, -3); ctx.lineTo(-16, -8); ctx.lineTo(-10, -12);
    ctx.lineTo(-7, -19); ctx.lineTo(7, -19); ctx.lineTo(10, -12);
    ctx.lineTo(16, -8); ctx.lineTo(18, -3); ctx.closePath();
    ctx.fillStyle = '#40585a'; ctx.fill(); ctx.strokeStyle = '#253b40'; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.strokeStyle = 'rgba(196,214,201,0.72)'; ctx.beginPath();
    ctx.moveTo(-16, -7); ctx.lineTo(-10, -11); ctx.lineTo(-7, -18);
    ctx.lineTo(7, -18); ctx.lineTo(10, -11); ctx.lineTo(16, -7); ctx.stroke();
    ctx.strokeStyle = 'rgba(184,201,189,0.76)'; ctx.lineWidth = 1.25; ctx.beginPath();
    ctx.moveTo(-12, -5.5); ctx.lineTo(12, -5.5); ctx.stroke();
    for (const boltX of [-11, 11]) {
      ctx.fillStyle = '#14252a'; ctx.beginPath(); ctx.arc(boltX, -5, 2.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#c3d1c4'; ctx.beginPath(); ctx.arc(boltX - 0.65, -5.8, 0.85, 0, Math.PI * 2); ctx.fill();
    }

    // Preserve the familiar plaque, crown, acid drops and four corner rivets.
    ctx.fillStyle = '#26373b'; ctx.fillRect(-49, plateTop, 98, 73); ctx.strokeStyle = '#18272c'; ctx.lineWidth = 3; ctx.strokeRect(-49, plateTop, 98, 73);
    ctx.fillStyle = '#71817c'; ctx.fillRect(-44, plateTop + 5, 88, 63); ctx.strokeStyle = '#b5c2b9'; ctx.lineWidth = 2; ctx.strokeRect(-44, plateTop + 5, 88, 63);
    ctx.fillStyle = '#33474a';
    for (const [bx, by] of [[-37, plateTop + 14], [37, plateTop + 14], [-37, plateTop + 59], [37, plateTop + 59]]) {
      ctx.beginPath(); ctx.arc(bx, by, 2.8, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#a6e34e'; ctx.strokeStyle = '#345b31'; ctx.lineWidth = 2.7; ctx.beginPath();
    ctx.moveTo(-24, crownY + 7); ctx.lineTo(-20, crownY - 13); ctx.lineTo(-8, crownY - 3); ctx.lineTo(0, crownY - 18);
    ctx.lineTo(8, crownY - 3); ctx.lineTo(20, crownY - 13); ctx.lineTo(24, crownY + 7); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#ddff8b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-17, crownY + 3); ctx.lineTo(16, crownY + 3); ctx.stroke();
    for (const [dx, width, height] of [[-13, 5, 8], [0, 6, 11], [13, 5, 8]]) {
      ctx.fillStyle = '#9bdc43'; ctx.beginPath(); ctx.moveTo(dx, crownY + 9); ctx.lineTo(dx - width / 2, crownY + 14); ctx.lineTo(dx + width / 2, crownY + 14); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.ellipse(dx, crownY + 17 + height / 3, width / 2, height / 2, 0, 0, Math.PI * 2); ctx.fill();
    }
  }

  private drawGenericDecorations(items: unknown[]): void {
    const ctx = this.context;
    for (const raw of items) {
      const item = asObject(raw); const x = number(item.x); const y = number(item.y); const color = String(item.color ?? '#f5c451');
      const type = String(item.type ?? 'circle'); ctx.save(); ctx.fillStyle = color; ctx.strokeStyle = color;
      if (type === 'text') { ctx.font = 'bold 20px Inter, sans-serif'; ctx.textAlign = 'left'; ctx.fillText(String(item.text ?? ''), x, y); }
      else if (type === 'rectangle') ctx.fillRect(x, y, number(item.width, 40), number(item.height, 30));
      else if (type === 'line') { ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + number(item.width, 40), y + number(item.height, 0)); ctx.stroke(); }
      else { ctx.beginPath(); ctx.arc(x, y, number(item.radius, 12), 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    }
  }

  private drawStar(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number): void {
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) { const angle = -Math.PI / 2 + i * Math.PI / 5; const r = i % 2 ? radius * 0.42 : radius; const px = x + Math.cos(angle) * r; const py = y + Math.sin(angle) * r; if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
    ctx.closePath(); ctx.fill();
  }

  private drawSpawn(level: EditorDocument): void {
    const spawn = level.spawn as unknown as Record<string, unknown>; const x = number(spawn.x); const y = number(spawn.y); const ctx = this.context;
    ctx.save(); ctx.strokeStyle = '#f4c64e'; ctx.fillStyle = 'rgba(244,198,78,0.16)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(x, y, 26, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 36, y); ctx.lineTo(x + 36, y); ctx.moveTo(x, y - 36); ctx.lineTo(x, y + 36); ctx.stroke();
    ctx.fillStyle = '#f4c64e'; ctx.font = 'bold 11px Inter'; ctx.textAlign = 'center'; ctx.fillText('SPAWN', x, y - 39); this.drawFace(x, y, 15, '#f4c64e', '#60491c'); ctx.restore();
  }

  private drawSelection(state: CanvasRenderState): void {
    const selection = state.selection; if (!selection) return;
    const items = array((state.level as unknown as Record<string, unknown>)[selection.collection]); const item = asObject(items[selection.index]);
    if (selection.collection === '__spawn') {
      const spawn = asObject(state.level.spawn); this.drawSelectionRect(number(spawn.x) - 32, number(spawn.y) - 32, 64, 64); return;
    }
    if (!item.id && !items[selection.index]) return;
    if (selection.collection === 'solids' && item.type === 'box') this.drawSelectionRect(number(item.x), number(item.y), number(item.width), number(item.height));
    else if (selection.collection === 'demonEnemies' && item.spawnArea) {
      const area = asObject(item.spawnArea);
      this.drawSelectionRect(number(area.minX), number(area.minY), number(area.maxX) - number(area.minX), number(area.maxY) - number(area.minY));
    } else if (selection.collection === 'solids' && item.type === 'polygon') {
      const vertices = array(item.vertices).map((entry) => Array.isArray(entry) ? { x: number(entry[0]), y: number(entry[1]) } : { x: 0, y: 0 });
      this.drawSelectionPolygon(vertices);
    } else if (selection.collection === 'triggers') this.drawSelectionRect(number(item.x), number(item.y), number(item.width), number(item.height));
    else if (selection.collection === 'foregroundDecorations'
      && (item.type === 'acidLeagueSignTall' || item.type === 'acidLeagueSignShort')) {
      const x = number(item.x); const y = number(item.y); const scale = Math.max(0.25, number(item.scale, 1));
      const height = item.type === 'acidLeagueSignTall' ? 156 : 98;
      this.drawSelectionRect(x - 55 * scale - 8, y - height * scale - 8, 110 * scale + 16, (height + 8) * scale + 16);
    } else {
      const a = getAnchor(item); const r = getHitRadius(selection.collection, item) + 10; this.drawSelectionRect(a.x - r, a.y - r, r * 2, r * 2);
      if (selection.collection === 'platformSwitches') {
        const platform = asObject(item.platform);
        for (const [index, raw] of array(platform.points).entries()) { const point = asObject(raw); this.drawHandle(number(point.x), number(point.y), `P${index + 1}`); }
      }
    }
  }

  private drawSelectionRect(x: number, y: number, width: number, height: number): void {
    const ctx = this.context; ctx.save(); ctx.strokeStyle = '#f4c64e'; ctx.lineWidth = 2 / (this.state?.view.zoom ?? 1); ctx.setLineDash([7, 4]); ctx.strokeRect(x, y, width, height); ctx.setLineDash([]);
    ctx.fillStyle = '#f4c64e'; ctx.fillRect(x + width - 5, y + height - 5, 10, 10); ctx.restore();
  }

  private drawSelectionPolygon(vertices: Array<{ x: number; y: number }>): void {
    const ctx = this.context; if (!vertices.length) return;
    ctx.save(); ctx.strokeStyle = '#f4c64e'; ctx.lineWidth = 2 / (this.state?.view.zoom ?? 1); ctx.setLineDash([7, 4]); ctx.beginPath(); ctx.moveTo(vertices[0].x, vertices[0].y); for (const point of vertices.slice(1)) ctx.lineTo(point.x, point.y); ctx.closePath(); ctx.stroke(); ctx.setLineDash([]);
    vertices.forEach((point, index) => this.drawHandle(point.x, point.y, String(index + 1))); ctx.restore();
  }

  private drawHandle(x: number, y: number, label: string): void {
    const ctx = this.context; const r = 5 / (this.state?.view.zoom ?? 1); ctx.save(); ctx.fillStyle = '#f4c64e'; ctx.strokeStyle = '#253347'; ctx.lineWidth = 1.5 / (this.state?.view.zoom ?? 1); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f4c64e'; ctx.font = `bold ${9 / (this.state?.view.zoom ?? 1)}px Inter`; ctx.textAlign = 'center'; ctx.fillText(label, x, y - r - 4 / (this.state?.view.zoom ?? 1)); ctx.restore();
  }

  private drawPlacementPreview(state: CanvasRenderState): void {
    const ctx = this.context; const zoom = state.view.zoom;
    if (state.polygonPreview.length) {
      ctx.save(); ctx.strokeStyle = '#eec45a'; ctx.fillStyle = 'rgba(238,196,90,0.12)'; ctx.lineWidth = 2 / zoom; ctx.setLineDash([6 / zoom, 4 / zoom]);
      ctx.beginPath(); ctx.moveTo(state.polygonPreview[0].x, state.polygonPreview[0].y); for (const point of state.polygonPreview.slice(1)) ctx.lineTo(point.x, point.y);
      if (state.polygonPreview.length >= 3) { ctx.closePath(); ctx.fill(); }
      ctx.stroke(); ctx.setLineDash([]); state.polygonPreview.forEach((point, index) => this.drawHandle(point.x, point.y, String(index + 1))); ctx.restore();
    }
    if (state.dragPreview) {
      ctx.save(); ctx.fillStyle = 'rgba(121,188,225,0.14)'; ctx.strokeStyle = '#81c3e6'; ctx.lineWidth = 2 / zoom; ctx.setLineDash([7 / zoom, 4 / zoom]);
      ctx.fillRect(state.dragPreview.x, state.dragPreview.y, state.dragPreview.width, state.dragPreview.height); ctx.strokeRect(state.dragPreview.x, state.dragPreview.y, state.dragPreview.width, state.dragPreview.height); ctx.restore();
    }
  }
}

function asSolid(value: unknown): SolidDefinition {
  return value as SolidDefinition;
}
function pointInPolygon(point: { x: number; y: number }, vertices: Array<{ x: number; y: number }>): boolean {
  let inside = false;
  for (let i = 0, j = vertices.length - 1; i < vertices.length; j = i, i += 1) {
    const a = vertices[i]; const b = vertices[j];
    if ((a.y > point.y) !== (b.y > point.y) && point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}
function polygonCenter(vertices: Array<{ x: number; y: number }>): { x: number; y: number } {
  if (!vertices.length) return { x: 0, y: 0 };
  return { x: vertices.reduce((sum, p) => sum + p.x, 0) / vertices.length, y: vertices.reduce((sum, p) => sum + p.y, 0) / vertices.length };
}
function getAnchor(item: Record<string, unknown>): { x: number; y: number } {
  if (item.lever && typeof item.lever === 'object') { const lever = item.lever as Record<string, unknown>; return { x: number(lever.x), y: number(lever.y) }; }
  if (item.spawnArea && typeof item.spawnArea === 'object') { const area = item.spawnArea as Record<string, unknown>; return { x: (number(area.minX) + number(area.maxX)) / 2, y: (number(area.minY) + number(area.maxY)) / 2 }; }
  return { x: number(item.x), y: number(item.y) };
}
function getHitRadius(collection: string, item: Record<string, unknown>): number {
  if (collection === 'rockets') return 102;
  if (collection === 'artilleryCannons') return 54;
  if (collection === 'rescueCages') return 58;
  if (collection === 'statues') return 80;
  if (collection === 'platformSwitches') return 40;
  if (collection === 'backgroundDecorations') {
    const scale = number(item.scale, 1);
    const type = String(item.type ?? 'pineTree');
    const height = type === 'signalAsteroid' ? 190 : type === 'snowman' ? 174 : type === 'starCluster' ? 72 : type === 'planet' ? 105 : type === 'meteorShower' ? 300 : 176;
    return height * scale;
  }
  if (collection === 'foregroundDecorations') {
    const scale = number(item.scale, 1);
    const type = String(item.type ?? 'fossilBall');
    return (type === 'fossilDragon' ? 190 : type === 'hazardSign' ? 170
      : type === 'acidLeagueSignTall' ? 150 : type === 'acidLeagueSignShort' ? 100 : 60) * scale;
  }
  if (collection === 'decorations') return Math.max(22, number(item.radius, 16), number(item.width, 40) / 2);
  if (collection === 'bombs') return number(item.radius, 20) * 1.55;
  if (collection === 'partyPoppers') return Math.max(28, number(item.radius, 19) * 1.35);
  return Math.max(16, number(item.radius, 20));
}
function distanceToSegment(point: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }): number {
  const dx = b.x - a.x; const dy = b.y - a.y;
  const lengthSquared = dx * dx + dy * dy;
  const projection = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / lengthSquared));
  return Math.hypot(point.x - (a.x + projection * dx), point.y - (a.y + projection * dy));
}
function shortId(value: string): string {
  return value.length > 22 ? `${value.slice(0, 19)}…` : value;
}
