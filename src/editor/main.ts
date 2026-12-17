import './editor.css';
import { LevelCanvas } from './LevelCanvas';
import { findFreeDuplicateOffset } from './EditorDuplication';
import { EDITOR_TOOLS, COLLECTION_LABELS, DEFAULT_MATERIALS, createBlankLevel, createEntityTemplate, makeEditorDocument, type EditorDocument, type EditorRecord, type EditorSelection, type EditorTool } from './editorTypes';
import { LevelSchema } from '../level/LevelSchema';
import { LevelValidator } from '../level/LevelValidator';
import { SURFACE_TEXTURE_NAMES, type SurfaceTextureAssignment, type SurfaceTextureOptions, type SurfaceTexturePattern } from '../level/SurfaceTextureTypes';
import { SURFACE_TEXTURE_CATALOG, hashSurfaceTextureSeed } from '../rendering/SurfaceTextureCatalog';
import { normalizeSurfaceTexture } from '../rendering/SurfaceTextureGenerator';
import { ValidationErrors } from '../utils/ValidationErrors';

const COLLECTION_KEYS = Object.keys(COLLECTION_LABELS);
const BORDER_STYLES = ['default', 'none', 'grass', 'pavers', 'stone', 'metal', 'ice', 'glass', 'brick', 'wood', 'spikes'];
const BACKGROUND_TYPES = ['pineTree', 'leafyTree', 'weirdHouse', 'planet', 'starCluster', 'meteorShower', 'snowman', 'signalAsteroid'];
const FOREGROUND_TYPES = ['fossilBall', 'fossilDragon', 'hazardSign', 'acidLeagueSignTall', 'acidLeagueSignShort'];
const input = <T extends HTMLElement>(id: string): T => {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing editor element #${id}`);
  return element as T;
};
const create = <K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
};
const isRecord = (value: unknown): value is EditorRecord => Boolean(value && typeof value === 'object' && !Array.isArray(value));
const toArray = (value: unknown): unknown[] => Array.isArray(value) ? value : [];
const toNumber = (value: unknown, fallback = 0): number => typeof value === 'number' && Number.isFinite(value) ? value : fallback;
const clone = <T>(value: T): T => structuredClone(value);

type HistoryEntry = { past: EditorDocument[]; future: EditorDocument[] };
type DragState = { collection: string; index: number; start: { x: number; y: number }; original: EditorRecord; moved: boolean; resize?: boolean; vertexIndex?: number; pathPointIndex?: number };
type BoxDraft = { start: { x: number; y: number }; current: { x: number; y: number } };

class BallMomentumLevelEditor {
  private readonly canvas: LevelCanvas;
  private readonly contextMenu = create('div', 'editor-context-menu');
  private level = createBlankLevel();
  private activeTool = 'select';
  private selection: EditorSelection | null = null;
  private readonly view = { centerX: 440, centerY: 620, zoom: 0.8, showGrid: true, gridSize: 10, showBackgroundDecorations: true, showForegroundDecorations: true, showTriggers: true, showEntities: true };
  private readonly history: HistoryEntry = { past: [], future: [] };
  private dirty = false;
  private fileName = 'new-level.json';
  private savedFileName: string | null = null;
  private fileExistsInProject = false;
  private fileSource: 'project' | 'new' | 'import' = 'new';
  private projectApiAvailable = false;
  private projectFileNames: string[] = [];
  private keyCounter = 1;
  private spaceDown = false;
  private pointerDown = false;
  private panning = false;
  private panStart: { x: number; y: number; centerX: number; centerY: number } | null = null;
  private dragState: DragState | null = null;
  private boxDraft: BoxDraft | null = null;
  private polygonPoints: Array<{ x: number; y: number }> = [];
  private currentPointer = { x: 0, y: 0 };
  private readonly toolList = input<HTMLDivElement>('tool-list');
  private readonly inspector = input<HTMLDivElement>('inspector-content');
  private readonly status = input<HTMLSpanElement>('status-message');
  private readonly counts = input<HTMLSpanElement>('status-counts');
  private readonly title = input<HTMLSpanElement>('project-title');
  private readonly dirtyIndicator = input<HTMLSpanElement>('dirty-indicator');
  private readonly help = input<HTMLDivElement>('tool-help');
  private readonly canvasHint = input<HTMLDivElement>('canvas-hint');
  private readonly validator = new LevelValidator();

  constructor() {
    this.canvas = new LevelCanvas(input<HTMLCanvasElement>('level-canvas'));
    this.initializeContextMenu();
    this.renderToolbox();
    this.bindToolbar();
    this.bindCanvas();
    this.bindKeyboard();
    this.updateAll();
    const observer = new ResizeObserver(() => this.canvas.resize());
    observer.observe(input<HTMLDivElement>('canvas-wrap'));
    void this.initialize();
  }

  private async initialize(): Promise<void> {
    await this.refreshProjectLevels(false);
    const preferred = this.projectFileNames.includes('physics-sandbox.json')
      ? 'physics-sandbox.json'
      : this.projectFileNames[0] ?? 'physics-sandbox.json';
    await this.loadExample(preferred);
  }

  private async refreshProjectLevels(showStatus = true): Promise<boolean> {
    try {
      const response = await fetch('/__level-editor/levels', { cache: 'no-store' });
      if (!response.ok) throw new Error(`Project levels API returned ${response.status}.`);
      const payload: unknown = await response.json();
      if (!isRecord(payload) || !Array.isArray(payload.files)) throw new Error('Invalid project levels response.');
      this.projectApiAvailable = true;
      this.projectFileNames = payload.files.filter((name): name is string => typeof name === 'string' && name.toLowerCase().endsWith('.json'));
      this.populateExampleSelector();
      if (showStatus) this.setStatus(`Found ${this.projectFileNames.length} project level${this.projectFileNames.length === 1 ? '' : 's'} in public/levels.`);
      return true;
    } catch {
      this.projectApiAvailable = false;
      return false;
    }
  }

  private populateExampleSelector(): void {
    const selector = input<HTMLSelectElement>('examples-select');
    const selected = selector.value || this.fileName;
    selector.replaceChildren();
    const placeholder = create('option'); placeholder.value = ''; placeholder.textContent = 'Open level…'; selector.append(placeholder);
    for (const fileName of this.projectFileNames) {
      const option = create('option'); option.value = fileName; option.textContent = fileName; selector.append(option);
    }
    selector.value = this.projectFileNames.includes(selected) ? selected : '';
  }

  private async loadExample(fileName: string): Promise<void> {
    if (this.dirty && !window.confirm('Discard unsaved level changes and open this project file?')) {
      input<HTMLSelectElement>('examples-select').value = this.projectFileNames.includes(this.fileName) ? this.fileName : '';
      return;
    }
    const safeName = fileName.toLowerCase().endsWith('.json') ? fileName : `${fileName}.json`;
    try {
      let response = await fetch(`/__level-editor/levels/${encodeURIComponent(safeName)}`, { cache: 'no-store' });
      let loadedFromProjectApi = response.ok;
      if (!response.ok) {
        const id = safeName.replace(/\.json$/i, '');
        response = await fetch(new URL(`./levels/${encodeURIComponent(id)}.json`, window.location.href), { cache: 'no-cache' });
      }
      if (!response.ok) throw new Error(`Cannot load ${safeName} (${response.status}).`);
      const raw: unknown = await response.json();
      this.replaceLevel(makeEditorDocument(raw), safeName, true, 'project');
      input<HTMLSelectElement>('examples-select').value = safeName;
      this.setStatus(loadedFromProjectApi ? `Opened project file public/levels/${safeName}` : `Opened ${safeName} (read-only project preview).`);
    } catch (error) {
      this.setStatus(error instanceof Error ? error.message : 'Failed to load the project level.');
    }
  }

  private newLevel(): void {
    if (this.dirty && !window.confirm('Discard unsaved level changes and create a new level?')) return;
    this.replaceLevel(createBlankLevel(), 'new-level.json', false, 'new');
    input<HTMLSelectElement>('examples-select').value = '';
    this.fitWorld();
    this.setStatus('Created a new blank level.');
  }

  private renderToolbox(): void {
    this.toolList.replaceChildren();
    const groups = [...new Set(EDITOR_TOOLS.map((tool) => tool.group))];
    for (const group of groups) {
      const section = create('section', 'tool-group');
      section.append(create('div', 'tool-group-title', group));
      for (const tool of EDITOR_TOOLS.filter((entry) => entry.group === group)) {
        const button = create('button', `tool-button${tool.id === this.activeTool ? ' active' : ''}`);
        button.type = 'button'; button.dataset.tool = tool.id;
        const icon = create('span', 'tool-icon', tool.icon);
        const label = create('span', '', tool.label);
        button.append(icon, label);
        button.addEventListener('click', () => this.setTool(tool.id));
        section.append(button);
      }
      this.toolList.append(section);
    }
  }

  private bindToolbar(): void {
    input<HTMLButtonElement>('new-button').addEventListener('click', () => this.newLevel());
    input<HTMLButtonElement>('open-button').addEventListener('click', () => input<HTMLInputElement>('file-input').click());
    input<HTMLInputElement>('file-input').addEventListener('change', (event) => void this.openFile(event));
    input<HTMLButtonElement>('save-button').addEventListener('click', () => void this.saveLevel());
    input<HTMLButtonElement>('refresh-levels').addEventListener('click', () => void this.refreshProjectLevels(true));
    input<HTMLSelectElement>('examples-select').addEventListener('change', (event) => {
      const id = (event.currentTarget as HTMLSelectElement).value;
      if (id) void this.loadExample(id);
    });
    input<HTMLButtonElement>('undo-button').addEventListener('click', () => this.undo());
    input<HTMLButtonElement>('redo-button').addEventListener('click', () => this.redo());
    input<HTMLButtonElement>('fit-button').addEventListener('click', () => this.fitWorld());
    input<HTMLButtonElement>('validate-button').addEventListener('click', () => this.validateLevel());
    input<HTMLButtonElement>('delete-selected').addEventListener('click', () => this.deleteSelection());
    input<HTMLButtonElement>('select-tool-button').addEventListener('click', () => this.setTool('select'));
    input<HTMLButtonElement>('grid-toggle').addEventListener('click', () => { this.view.showGrid = !this.view.showGrid; this.updateCanvas(); this.updateToolbarState(); });
    input<HTMLInputElement>('snap-toggle').addEventListener('change', () => this.setStatus(input<HTMLInputElement>('snap-toggle').checked ? 'Grid snapping enabled' : 'Grid snapping disabled'));
    input<HTMLSelectElement>('snap-size').addEventListener('change', (event) => { this.view.gridSize = Number((event.currentTarget as HTMLSelectElement).value) || 10; });
    input<HTMLInputElement>('show-triggers').addEventListener('change', (event) => { this.view.showTriggers = (event.currentTarget as HTMLInputElement).checked; this.updateCanvas(); });
    input<HTMLInputElement>('show-entities').addEventListener('change', (event) => { this.view.showEntities = (event.currentTarget as HTMLInputElement).checked; this.updateCanvas(); });
    input<HTMLInputElement>('show-scenery').addEventListener('change', (event) => { const checked = (event.currentTarget as HTMLInputElement).checked; this.view.showBackgroundDecorations = checked; this.view.showForegroundDecorations = checked; this.updateCanvas(); });
    input<HTMLButtonElement>('zoom-out').addEventListener('click', () => this.setZoom(this.view.zoom / 1.2));
    input<HTMLButtonElement>('zoom-in').addEventListener('click', () => this.setZoom(this.view.zoom * 1.2));
    input<HTMLButtonElement>('center-selection').addEventListener('click', () => this.centerSelection());
  }

  private initializeContextMenu(): void {
    this.contextMenu.hidden = true;
    this.contextMenu.setAttribute('role', 'menu');
    this.contextMenu.setAttribute('aria-label', 'Object actions');
    this.contextMenu.addEventListener('contextmenu', (event) => event.preventDefault());
    const duplicateButton = create('button', 'editor-context-menu-item', 'Duplicate');
    duplicateButton.type = 'button';
    duplicateButton.setAttribute('role', 'menuitem');
    const shortcut = create('span', 'editor-context-menu-shortcut', /Mac|iPhone|iPad/i.test(navigator.platform) ? '⌘D' : 'Ctrl+D');
    duplicateButton.append(shortcut);
    duplicateButton.addEventListener('click', () => {
      this.hideContextMenu();
      this.duplicateSelection();
    });
    this.contextMenu.append(duplicateButton);
    document.body.append(this.contextMenu);
  }

  private openContextMenu(event: MouseEvent): void {
    this.hideContextMenu();
    const world = this.canvas.screenToWorld(event.clientX, event.clientY);
    if (nearSpawn(world, this.level)) {
      this.setStatus('The player spawn marker cannot be duplicated.');
      return;
    }
    const hit = this.canvas.hitTest(world.x, world.y, this.level);
    if (hit) this.selection = { collection: hit.collection, index: hit.index };
    else if (!this.selection || this.selection.collection === '__spawn') return;

    this.updateInspector();
    this.updateCanvas();
    this.updateToolbarState();

    const selected = this.getSelectedObject();
    if (!selected || !this.selection) return;

    this.contextMenu.hidden = false;
    this.contextMenu.style.left = '0px';
    this.contextMenu.style.top = '0px';
    const menuRect = this.contextMenu.getBoundingClientRect();
    const left = Math.max(8, Math.min(event.clientX, window.innerWidth - menuRect.width - 8));
    const top = Math.max(8, Math.min(event.clientY, window.innerHeight - menuRect.height - 8));
    this.contextMenu.style.left = `${left}px`;
    this.contextMenu.style.top = `${top}px`;
    this.setStatus(`Selected ${COLLECTION_LABELS[this.selection.collection] ?? this.selection.collection}. Choose Duplicate.`);
  }

  private hideContextMenu(): void {
    this.contextMenu.hidden = true;
  }

  private bindCanvas(): void {
    const canvas = this.canvas.canvas;
    canvas.addEventListener('contextmenu', (event) => { event.preventDefault(); this.openContextMenu(event); });
    document.addEventListener('pointerdown', (event) => {
      if (!this.contextMenu.contains(event.target as Node)) this.hideContextMenu();
    });
    window.addEventListener('resize', () => this.hideContextMenu());
    window.addEventListener('scroll', () => this.hideContextMenu(), true);
    canvas.addEventListener('pointerdown', (event) => this.onPointerDown(event));
    canvas.addEventListener('pointermove', (event) => this.onPointerMove(event));
    canvas.addEventListener('pointerup', (event) => this.onPointerUp(event));
    canvas.addEventListener('pointercancel', (event) => this.onPointerUp(event));
    canvas.addEventListener('wheel', (event) => this.onWheel(event), { passive: false });
    canvas.addEventListener('dblclick', (event) => {
      if (this.activeTool === 'polygon' && this.polygonPoints.length >= 3) { event.preventDefault(); this.finishPolygon(); }
    });
  }

  private bindKeyboard(): void {
    window.addEventListener('keydown', (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') { event.preventDefault(); void this.saveLevel(); return; }
      if (isTypingTarget(event.target)) return;
      if (event.code === 'Space') { this.spaceDown = true; this.canvas.canvas.classList.add('pan-mode'); event.preventDefault(); }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') { event.preventDefault(); if (event.shiftKey) this.redo(); else this.undo(); return; }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y') { event.preventDefault(); this.redo(); return; }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'd') { event.preventDefault(); this.duplicateSelection(); return; }
      if (event.key === 'Delete' || event.key === 'Backspace') { event.preventDefault(); this.deleteSelection(); return; }
      if (event.key === 'Escape') {
        if (!this.contextMenu.hidden) { this.hideContextMenu(); return; }
        this.cancelCurrentAction(); return;
      }
      if (event.key === 'Enter' && this.activeTool === 'polygon') { event.preventDefault(); this.finishPolygon(); return; }
      if (event.key.toLowerCase() === 'v') this.setTool('select');
      if (event.key === '+' || event.key === '=') this.setZoom(this.view.zoom * 1.15);
      if (event.key === '-') this.setZoom(this.view.zoom / 1.15);
      if (this.selection && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
        event.preventDefault(); const amount = event.shiftKey ? 10 : 1;
        this.nudgeSelection(event.key === 'ArrowLeft' ? -amount : event.key === 'ArrowRight' ? amount : 0, event.key === 'ArrowUp' ? -amount : event.key === 'ArrowDown' ? amount : 0);
      }
    });
    window.addEventListener('keyup', (event) => {
      if (event.code === 'Space') { this.spaceDown = false; this.canvas.canvas.classList.remove('pan-mode'); }
    });
    window.addEventListener('blur', () => { this.spaceDown = false; this.panning = false; this.pointerDown = false; this.canvas.canvas.classList.remove('panning', 'pan-mode'); });
    window.addEventListener('beforeunload', (event) => { if (!this.dirty) return; event.preventDefault(); event.returnValue = ''; });
  }

  private onPointerDown(event: PointerEvent): void {
    if (event.button !== 0 && event.button !== 1) return;
    this.canvas.canvas.focus();
    this.pointerDown = true;
    this.canvas.canvas.setPointerCapture(event.pointerId);
    const world = this.snapPoint(this.canvas.screenToWorld(event.clientX, event.clientY));
    this.currentPointer = world;
    if (event.button === 1 || this.spaceDown) {
      this.startPan(event.clientX, event.clientY); return;
    }
    if (this.activeTool === 'box') {
      this.boxDraft = { start: world, current: world }; this.updateCanvas(); return;
    }
    if (this.activeTool === 'polygon') {
      const previous = this.polygonPoints.at(-1);
      if (previous && Math.hypot(previous.x - world.x, previous.y - world.y) < 1) { this.finishPolygon(); return; }
      this.polygonPoints.push(world); this.setStatus(`Polygon: ${this.polygonPoints.length} vertices. Press Enter or double-click to finish.`); this.updateCanvas(); return;
    }
    if (this.activeTool === 'select') {
      // The spawn marker is an explicit editing target and should stay selectable
      // even when it sits on top of a terrain solid or another object.
      if (nearSpawn(world, this.level)) {
        this.selection = { collection: '__spawn', index: 0 };
        this.dragState = { collection: '__spawn', index: 0, start: world, original: clone(this.level.spawn) as unknown as EditorRecord, moved: false };
        this.updateInspector(); this.updateCanvas(); this.updateToolbarState();
        return;
      }
      const previouslySelected = this.getSelectedObject();
      if (this.selection && previouslySelected && this.selection.collection === 'platformSwitches' && isRecord(previouslySelected.platform)) {
        const routePoints = Array.isArray(previouslySelected.platform.points) ? previouslySelected.platform.points as Array<Record<string, unknown>> : [];
        const routePointIndex = routePoints.findIndex((point) => Math.hypot(world.x - toNumber(point.x), world.y - toNumber(point.y)) <= 14 / this.view.zoom);
        if (routePointIndex >= 0) {
          this.dragState = { collection: this.selection.collection, index: this.selection.index, start: world, original: clone(previouslySelected), moved: false, pathPointIndex: routePointIndex };
          return;
        }
      }
      if (this.selection && previouslySelected && this.selection.collection === 'solids' && previouslySelected.type === 'polygon' && Array.isArray(previouslySelected.vertices)) {
        const vertices = previouslySelected.vertices as Array<[number, number]>;
        const vertexIndex = vertices.findIndex(([x, y]) => Math.hypot(world.x - x, world.y - y) <= 14 / this.view.zoom);
        if (vertexIndex >= 0) {
          this.dragState = { collection: this.selection.collection, index: this.selection.index, start: world, original: clone(previouslySelected), moved: false, vertexIndex };
          return;
        }
      }
      const hit = this.canvas.hitTest(world.x, world.y, this.level);
      if (hit) {
        this.selection = { collection: hit.collection, index: hit.index };
        const selected = this.getSelectedObject();
        if (selected) {
          const isRect = (hit.collection === 'solids' && selected.type === 'box') || hit.collection === 'triggers';
          const bottomRightX = toNumber(selected.x) + toNumber(selected.width);
          const bottomRightY = toNumber(selected.y) + toNumber(selected.height);
          const resize = isRect && Math.hypot(world.x - bottomRightX, world.y - bottomRightY) <= 14 / this.view.zoom;
          this.dragState = { collection: hit.collection, index: hit.index, start: world, original: clone(selected), moved: false, ...(resize ? { resize: true } : {}) };
        }
      } else {
        this.selection = null;
      }
      this.updateInspector(); this.updateCanvas(); this.updateToolbarState();
      return;
    }
    this.placeAt(world);
  }

  private onPointerMove(event: PointerEvent): void {
    const screen = this.canvas.clientToCanvas(event.clientX, event.clientY);
    const world = this.canvas.screenToWorld(event.clientX, event.clientY);
    this.currentPointer = this.snapPoint(world);
    input<HTMLDivElement>('canvas-coordinates').textContent = `x: ${Math.round(world.x)} · y: ${Math.round(world.y)}`;
    if (this.panning && this.panStart) {
      const delta = this.canvas.screenDeltaToWorld(screen.x - this.panStart.x, screen.y - this.panStart.y);
      this.view.centerX = this.panStart.centerX - delta.x; this.view.centerY = this.panStart.centerY - delta.y;
      this.updateCanvas(); return;
    }
    if (this.boxDraft) {
      this.boxDraft.current = this.currentPointer; this.updateCanvas(); return;
    }
    if (this.dragState && this.pointerDown && this.activeTool === 'select') {
      const dx = this.currentPointer.x - this.dragState.start.x; const dy = this.currentPointer.y - this.dragState.start.y;
      if (!this.dragState.moved && Math.hypot(dx, dy) > 1) { this.pushHistory(); this.dragState.moved = true; }
      if (this.dragState.moved) {
        if (this.dragState.collection === '__spawn') this.level.spawn = translateCoordinateRecord(clone(this.dragState.original), dx, dy) as unknown as EditorDocument['spawn'];
        else if (this.dragState.resize) {
          const resized = clone(this.dragState.original);
          resized.width = Math.max(8, toNumber(this.dragState.original.width) + dx);
          resized.height = Math.max(8, toNumber(this.dragState.original.height) + dy);
          this.setCollectionItem(this.dragState.collection, this.dragState.index, resized);
        } else if (this.dragState.vertexIndex !== undefined) {
          const edited = clone(this.dragState.original);
          const vertices = edited.vertices as Array<[number, number]>;
          const originalVertex = (this.dragState.original.vertices as Array<[number, number]>)[this.dragState.vertexIndex];
          vertices[this.dragState.vertexIndex] = [originalVertex[0] + dx, originalVertex[1] + dy];
          this.setCollectionItem(this.dragState.collection, this.dragState.index, edited);
        } else if (this.dragState.pathPointIndex !== undefined) {
          const edited = clone(this.dragState.original);
          const originalPlatform = edited.platform as EditorRecord;
          const originalPoints = originalPlatform.points as Array<EditorRecord>;
          const sourcePlatform = this.dragState.original.platform as EditorRecord;
          const sourcePoints = sourcePlatform.points as Array<EditorRecord>;
          const sourcePoint = sourcePoints[this.dragState.pathPointIndex];
          originalPoints[this.dragState.pathPointIndex] = { ...sourcePoint, x: toNumber(sourcePoint.x) + dx, y: toNumber(sourcePoint.y) + dy };
          this.setCollectionItem(this.dragState.collection, this.dragState.index, edited);
        } else this.setCollectionItem(this.dragState.collection, this.dragState.index, translateEntity(this.dragState.original, dx, dy));
        this.updateCanvas();
      }
      return;
    }
    if (this.activeTool === 'polygon' && this.polygonPoints.length) this.updateCanvas();
  }

  private onPointerUp(event: PointerEvent): void {
    this.pointerDown = false;
    if (this.panning) { this.panning = false; this.panStart = null; this.canvas.canvas.classList.remove('panning'); this.updateCanvas(); return; }
    if (this.boxDraft) { this.commitBoxDraft(); this.boxDraft = null; }
    if (this.dragState) {
      if (this.dragState.moved) { this.updateInspector(); this.setDirty(); this.setStatus('Object moved.'); }
      this.dragState = null;
    }
    try { this.canvas.canvas.releasePointerCapture(event.pointerId); } catch { /* the pointer may already have been released */ }
  }

  private onWheel(event: WheelEvent): void {
    event.preventDefault();
    const cursor = this.canvas.screenToWorld(event.clientX, event.clientY);
    const factor = event.deltaY < 0 ? 1.12 : 1 / 1.12;
    const nextZoom = clamp(this.view.zoom * factor, 0.08, 3.5);
    const rect = this.canvas.canvas.getBoundingClientRect();
    const px = event.clientX - rect.left; const py = event.clientY - rect.top;
    const dx = (px - rect.width / 2) / this.view.zoom; const dy = (py - rect.height / 2) / this.view.zoom;
    this.view.centerX = cursor.x - dx * (this.view.zoom / nextZoom);
    this.view.centerY = cursor.y - dy * (this.view.zoom / nextZoom);
    this.view.zoom = nextZoom; this.updateCanvas(); this.updateZoomLabel();
  }

  private startPan(clientX: number, clientY: number): void {
    const point = this.canvas.clientToCanvas(clientX, clientY);
    this.panning = true; this.panStart = { x: point.x, y: point.y, centerX: this.view.centerX, centerY: this.view.centerY };
    this.canvas.canvas.classList.add('panning');
  }

  private placeAt(point: { x: number; y: number }): void {
    if (this.activeTool === 'spawn') {
      this.pushHistory(); this.level.spawn = { x: point.x, y: point.y }; this.selection = { collection: '__spawn', index: 0 }; this.setDirty(); this.updateAll(); this.setStatus('Player spawn repositioned.'); return;
    }
    const tool = EDITOR_TOOLS.find((entry) => entry.id === this.activeTool);
    if (!tool) return;
    const result = createEntityTemplate(tool, point.x, point.y, (prefix) => this.nextId(prefix));
    if (!result) return;
    this.pushHistory();
    const collection = this.ensureCollection(result.collection);
    const entity = result.entity;
    if (result.collection === 'solids') return;
    collection.push(entity);
    this.selection = { collection: result.collection, index: collection.length - 1 };
    this.setDirty(); this.updateAll(); this.setStatus(`Added ${tool.label.toLowerCase()}.`);
  }

  private commitBoxDraft(): void {
    if (!this.boxDraft) return;
    const x = Math.min(this.boxDraft.start.x, this.boxDraft.current.x);
    const y = Math.min(this.boxDraft.start.y, this.boxDraft.current.y);
    const width = Math.abs(this.boxDraft.current.x - this.boxDraft.start.x);
    const height = Math.abs(this.boxDraft.current.y - this.boxDraft.start.y);
    if (width < 8 || height < 8) { this.updateCanvas(); return; }
    this.pushHistory();
    const solid: EditorRecord = { id: this.nextId('solid'), type: 'box', x, y, width, height, material: 'normal', borders: { top: 'default', right: 'default', bottom: 'default', left: 'default' } };
    this.level.solids.push(solid as unknown as EditorDocument['solids'][number]);
    this.selection = { collection: 'solids', index: this.level.solids.length - 1 };
    this.setDirty(); this.updateAll(); this.setStatus(`Created terrain box ${Math.round(width)} × ${Math.round(height)}.`);
  }

  private finishPolygon(): void {
    if (this.polygonPoints.length < 3) { this.setStatus('A polygon needs at least three vertices.'); return; }
    const vertices = this.polygonPoints.map((point) => [point.x, point.y] as [number, number]);
    if (!isConvex(vertices)) { this.setStatus('Polygon is not convex. Add points in order around its outline without crossing edges.'); return; }
    this.pushHistory();
    const solid: EditorRecord = { id: this.nextId('solid-polygon'), type: 'polygon', vertices, material: 'normal', borders: vertices.map((_, edge) => ({ edge, style: 'default' })) };
    this.level.solids.push(solid as unknown as EditorDocument['solids'][number]);
    this.selection = { collection: 'solids', index: this.level.solids.length - 1 };
    this.polygonPoints = []; this.setDirty(); this.setTool('select'); this.updateAll(); this.setStatus('Created polygon terrain.');
  }

  private setTool(toolId: string): void {
    if (this.polygonPoints.length >= 3 && toolId !== 'polygon') {
      this.finishPolygon();
      // An invalid polygon remains available while the Polygon tool is active,
      // but switching tools cancels that unfinished shape.
      if (this.polygonPoints.length) this.polygonPoints = [];
    } else if (this.polygonPoints.length) this.polygonPoints = [];
    this.activeTool = toolId;
    for (const button of this.toolList.querySelectorAll<HTMLButtonElement>('.tool-button')) button.classList.toggle('active', button.dataset.tool === toolId);
    input<HTMLButtonElement>('select-tool-button').classList.toggle('active', toolId === 'select');
    const tool = EDITOR_TOOLS.find((entry) => entry.id === toolId);
    input<HTMLCanvasElement>('level-canvas').classList.toggle('select-mode', toolId === 'select');
    input<HTMLCanvasElement>('level-canvas').classList.toggle('pan-mode', this.spaceDown);
    input<HTMLDivElement>('canvas-hint').textContent = tool?.description ?? 'Click in the world to place an object.';
    this.help.replaceChildren(create('b', '', tool?.label ?? 'Tool'), create('span', '', tool?.description ?? 'Click in the world to place an object.'));
    this.updateCanvas();
  }

  private cancelCurrentAction(): void {
    this.polygonPoints = []; this.boxDraft = null; this.dragState = null; this.pointerDown = false; this.panning = false; this.panStart = null;
    this.setTool('select'); this.setStatus('Action cancelled.');
  }

  private snapPoint(point: { x: number; y: number }): { x: number; y: number } {
    if (!input<HTMLInputElement>('snap-toggle').checked) return { x: Math.round(point.x), y: Math.round(point.y) };
    const size = this.view.gridSize;
    return { x: Math.round(point.x / size) * size, y: Math.round(point.y / size) * size };
  }

  private ensureCollection(key: string): EditorRecord[] {
    const level = this.level as unknown as Record<string, unknown>;
    if (!Array.isArray(level[key])) level[key] = [];
    return level[key] as EditorRecord[];
  }

  private setCollectionItem(collection: string, index: number, item: EditorRecord): void {
    const entries = this.ensureCollection(collection);
    entries[index] = item;
    if (collection === 'solids') this.level.solids = entries as unknown as EditorDocument['solids'];
  }

  private getSelectedObject(): EditorRecord | null {
    if (!this.selection || this.selection.collection === '__spawn') return null;
    const entries = toArray((this.level as unknown as Record<string, unknown>)[this.selection.collection]);
    const item = entries[this.selection.index];
    return isRecord(item) ? item : null;
  }

  private deleteSelection(): void {
    if (!this.selection || this.selection.collection === '__spawn') return;
    const key = this.selection.collection; const index = this.selection.index;
    this.pushHistory(); this.ensureCollection(key).splice(index, 1); this.selection = null; this.setDirty(); this.updateAll(); this.setStatus('Object deleted.');
  }

  private duplicateSelection(): void {
    if (!this.selection || this.selection.collection === '__spawn') return;
    const source = this.getSelectedObject();
    if (!source) return;
    const offset = findFreeDuplicateOffset(this.level, this.selection.collection, this.selection.index, source);
    if (!offset) {
      this.setStatus('No free space found nearby. Move nearby objects or enlarge the world before duplicating.');
      return;
    }

    this.pushHistory();
    const copy = translateEntity(source, offset.dx, offset.dy);
    copy.id = this.nextId(String(copy.id ?? 'object'));
    const collection = this.ensureCollection(this.selection.collection);
    collection.push(copy);
    this.selection.index = collection.length - 1;
    this.setDirty();
    this.updateAll();
    this.setStatus(`Object duplicated ${offset.dx >= 0 ? 'right' : 'left'} ${Math.abs(offset.dx)} px, ${offset.dy >= 0 ? 'down' : 'up'} ${Math.abs(offset.dy)} px.`);
  }

  private nudgeSelection(dx: number, dy: number): void {
    if (!this.selection) return;
    this.pushHistory();
    if (this.selection.collection === '__spawn') this.level.spawn = { x: this.level.spawn.x + dx, y: this.level.spawn.y + dy };
    else {
      const object = this.getSelectedObject(); if (!object) return;
      this.setCollectionItem(this.selection.collection, this.selection.index, translateEntity(object, dx, dy));
    }
    this.setDirty(); this.updateAll();
  }

  private nextId(prefix: string): string {
    const clean = prefix.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '') || 'object';
    const existing = new Set<string>();
    for (const key of COLLECTION_KEYS) for (const item of toArray((this.level as unknown as Record<string, unknown>)[key])) if (isRecord(item) && typeof item.id === 'string') existing.add(item.id);
    let candidate = '';
    do { candidate = `${clean}-${this.keyCounter++}`; } while (existing.has(candidate));
    return candidate;
  }

  private pushHistory(): void {
    this.history.past.push(clone(this.level));
    if (this.history.past.length > 80) this.history.past.shift();
    this.history.future.length = 0;
    this.updateHistoryButtons();
  }

  private undo(): void {
    const previous = this.history.past.pop(); if (!previous) return;
    this.history.future.push(clone(this.level)); this.level = previous; this.selection = null; this.setDirty(); this.updateAll(); this.updateHistoryButtons(); this.setStatus('Undo.');
  }
  private redo(): void {
    const next = this.history.future.pop(); if (!next) return;
    this.history.past.push(clone(this.level)); this.level = next; this.selection = null; this.setDirty(); this.updateAll(); this.updateHistoryButtons(); this.setStatus('Redo.');
  }

  private updateAll(): void { this.updateProjectHeader(); this.updateInspector(); this.updateCanvas(); this.updateStatusCounts(); this.updateToolbarState(); this.updateZoomLabel(); this.updateHistoryButtons(); }
  private updateCanvas(): void {
    this.canvas.setState({ level: this.level, view: this.view, selection: this.selection, activeTool: this.activeTool, polygonPreview: this.polygonPoints, dragPreview: this.boxDraft ? rectFromPoints(this.boxDraft.start, this.boxDraft.current) : null });
  }

  private updateProjectHeader(): void {
    this.title.textContent = this.level.title || this.level.id;
    this.dirtyIndicator.hidden = !this.dirty;
    this.updateFileLocation();
  }

  private updateFileLocation(): void {
    const link = input<HTMLAnchorElement>('file-path-link');
    const state = input<HTMLSpanElement>('file-location-state');
    link.textContent = `public/levels/${this.fileName}`;
    if (this.fileExistsInProject) {
      link.href = `/levels/${encodeURIComponent(this.fileName)}`;
      link.classList.remove('not-yet-saved');
      link.title = 'Open this level JSON file';
    } else {
      link.removeAttribute('href');
      link.classList.add('not-yet-saved');
      link.title = 'This file will be created when you save the level';
    }
    if (this.dirty) state.textContent = this.fileExistsInProject ? 'Changes pending · will overwrite this file' : 'New save target · not saved yet';
    else if (this.fileExistsInProject) state.textContent = 'Project file · saved';
    else if (this.fileSource === 'import') state.textContent = 'Imported JSON · save will copy into project';
    else state.textContent = 'New level · file will be created on Save';
  }
  private setDirty(): void { this.dirty = true; this.updateProjectHeader(); }
  private setStatus(message: string): void { this.status.textContent = message; }

  private updateStatusCounts(): void {
    let count = 0;
    for (const key of COLLECTION_KEYS) count += toArray((this.level as unknown as Record<string, unknown>)[key]).length;
    this.counts.textContent = `${count} objects · ${this.level.solids.length} terrain`;
  }

  private updateToolbarState(): void {
    input<HTMLButtonElement>('grid-toggle').classList.toggle('active', this.view.showGrid);
    input<HTMLButtonElement>('select-tool-button').classList.toggle('active', this.activeTool === 'select');
    input<HTMLButtonElement>('delete-selected').disabled = !this.selection || this.selection.collection === '__spawn';
  }
  private updateZoomLabel(): void { input<HTMLSpanElement>('zoom-label').textContent = `${Math.round(this.view.zoom * 100)}%`; }
  private updateHistoryButtons(): void { input<HTMLButtonElement>('undo-button').disabled = this.history.past.length === 0; input<HTMLButtonElement>('redo-button').disabled = this.history.future.length === 0; }

  private replaceLevel(level: EditorDocument, fileName: string, fileExistsInProject = false, fileSource: 'project' | 'new' | 'import' = 'new'): void {
    this.level = level; this.fileName = fileName; this.savedFileName = fileExistsInProject ? fileName : null; this.fileExistsInProject = fileExistsInProject; this.fileSource = fileSource; this.selection = null; this.dirty = false; this.history.past.length = 0; this.history.future.length = 0; this.polygonPoints = [];
    this.view.centerX = toNumber(level.spawn.x, 160) + 360; this.view.centerY = toNumber(level.spawn.y, 680) - 70; this.view.zoom = 0.72;
    this.setTool('select');
    this.updateAll(); this.validateLevel();
  }

  private async openFile(event: Event): Promise<void> {
    const picker = event.currentTarget as HTMLInputElement;
    const file = picker.files?.[0];
    if (!file) return;
    // Reset before the confirmation prompt so the same file can be selected again
    // after cancelling or after a failed import.
    picker.value = '';
    if (this.dirty && !window.confirm('Discard unsaved level changes and open this file?')) return;
    try {
      const raw: unknown = JSON.parse(await file.text());
      const level = makeEditorDocument(raw);
      const parsed = LevelSchema.safeParse(level);
      if (!parsed.success) throw new Error(`JSON does not match the Ball Momentum level schema: ${parsed.error.issues.slice(0, 5).map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('; ')}`);
      const importedName = normalizeLevelFileName(file.name) ?? 'imported-level.json';
      this.replaceLevel(level, importedName, false, 'import');
      input<HTMLSelectElement>('examples-select').value = '';
      this.setStatus(`Imported ${file.name}. Save JSON will place it in public/levels/${importedName}.`);
    } catch (error) {
      this.setStatus(error instanceof Error ? error.message : 'Could not open level JSON.');
      this.showValidation('Import failed', error instanceof Error ? error.message : 'Invalid JSON.', 'error');
    }
  }

  private async saveLevel(): Promise<void> {
    if (!this.validateLevel()) return;
    if (!isSafeLevelFileName(this.fileName)) {
      this.showValidation('Invalid file name', 'Use letters, numbers, dots, dashes or underscores, and keep the .json extension.', 'error');
      this.setStatus('Save stopped: the project file name is invalid.');
      return;
    }

    if (!this.projectApiAvailable) {
      this.downloadLevelCopy();
      this.setStatus(`Project saving is available when running npm run editor. Downloaded a copy; public/levels/${this.fileName} was not changed.`);
      this.showValidation('Downloaded copy only', 'This browser session cannot write to the project folder. Run the editor with npm run editor to save directly into public/levels.', 'error');
      return;
    }

    const nameAlreadyExists = this.projectFileNames.includes(this.fileName) && this.savedFileName !== this.fileName;
    if (nameAlreadyExists && !window.confirm(`A file named ${this.fileName} already exists in public/levels. Overwrite it?`)) return;

    try {
      const response = await fetch(`/__level-editor/levels/${encodeURIComponent(this.fileName)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: `${JSON.stringify(this.level, null, 2)}\n`,
      });
      const result: unknown = await response.json().catch(() => null);
      if (!response.ok) {
        const message = isRecord(result) && typeof result.error === 'string' ? result.error : `Save request failed (${response.status}).`;
        throw new Error(message);
      }
      this.savedFileName = this.fileName;
      this.fileExistsInProject = true;
      this.fileSource = 'project';
      this.dirty = false;
      this.updateProjectHeader();
      await this.refreshProjectLevels(false);
      input<HTMLSelectElement>('examples-select').value = this.fileName;
      this.showValidation('Level is valid', 'The level passed the game schema and gameplay checks.', 'ok');
      this.setStatus(`Saved public/levels/${this.fileName}`);
    } catch (error) {
      this.showValidation('Save failed', error instanceof Error ? error.message : 'Could not save this level.', 'error');
      this.setStatus(error instanceof Error ? error.message : 'Could not save this level.');
    }
  }

  private downloadLevelCopy(): void {
    const content = `${JSON.stringify(this.level, null, 2)}\n`;
    const blob = new Blob([content], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = create('a'); anchor.href = url; anchor.download = this.fileName; document.body.append(anchor); anchor.click(); anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  private getValidationIssues(): string[] {
    try {
      this.validator.validate(this.level, this.fileName);
      return [];
    } catch (error) {
      if (error instanceof ValidationErrors && error.issues.length > 0) return error.issues;
      return [error instanceof Error ? error.message : 'Unknown level validation error.'];
    }
  }

  private validateLevel(): boolean {
    const issues = this.getValidationIssues();
    if (issues.length > 0) {
      const visibleIssues = issues.slice(0, 18).map((issue) => `• ${issue}`);
      if (issues.length > visibleIssues.length) visibleIssues.push(`…and ${issues.length - visibleIssues.length} more issue(s).`);
      this.showValidation('Validation failed · saving blocked', `Fix these issues before saving:\n${visibleIssues.join('\n')}`, 'error');
      this.setStatus(`Validation failed: ${issues.length} issue(s) must be fixed before saving.`);
      return false;
    }
    this.showValidation('Level is valid', 'The level passed the game schema and gameplay checks. Saving is enabled.', 'ok');
    this.setStatus('Level validation passed.');
    return true;
  }

  private showValidation(state: string, message: string, kind: 'ok' | 'error'): void {
    const stateElement = input<HTMLSpanElement>('validation-state'); stateElement.textContent = state; stateElement.className = `validation-state ${kind}`;
    const messageElement = input<HTMLParagraphElement>('validation-message'); messageElement.textContent = message; messageElement.classList.toggle('validation-errors', kind === 'error');
  }

  private fitWorld(): void {
    const world = this.level.world;
    const rect = input<HTMLDivElement>('canvas-wrap').getBoundingClientRect();
    this.view.centerX = world.width / 2; this.view.centerY = world.height / 2;
    this.view.zoom = clamp(Math.min((rect.width - 90) / world.width, (rect.height - 90) / world.height), 0.08, 2.5);
    this.updateCanvas(); this.updateZoomLabel(); this.setStatus('Showing the complete world.');
  }

  private setZoom(zoom: number): void { this.view.zoom = clamp(zoom, 0.08, 3.5); this.updateCanvas(); this.updateZoomLabel(); }
  private centerSelection(): void {
    if (!this.selection) return this.fitWorld();
    if (this.selection.collection === '__spawn') { this.view.centerX = this.level.spawn.x; this.view.centerY = this.level.spawn.y; }
    else {
      const item = this.getSelectedObject(); if (!item) return;
      const anchor = getObjectAnchor(item); this.view.centerX = anchor.x; this.view.centerY = anchor.y;
    }
    this.updateCanvas();
  }

  private updateInspector(): void {
    this.inspector.replaceChildren();
    if (!this.selection) {
      input<HTMLHeadingElement>('inspector-title').textContent = 'Level settings';
      this.renderLevelSettings(); return;
    }
    if (this.selection.collection === '__spawn') {
      input<HTMLHeadingElement>('inspector-title').textContent = 'Player spawn';
      const section = this.section('Spawn position');
      this.renderFields(section, this.level.spawn as unknown as EditorRecord, [], 'spawn');
      this.inspector.append(section); return;
    }
    const object = this.getSelectedObject();
    if (!object) { this.selection = null; this.updateInspector(); return; }
    const collectionLabel = COLLECTION_LABELS[this.selection.collection] ?? this.selection.collection;
    input<HTMLHeadingElement>('inspector-title').textContent = typeof object.id === 'string' ? object.id : collectionLabel;
    const root = this.section(collectionLabel);
    this.renderFields(root, object, [], this.selection.collection, this.selection.collection === 'solids' ? ['type'] : []);
    this.inspector.append(root);
    if (this.selection.collection === 'solids') this.renderSolidActions(object);
  }

  private renderLevelSettings(): void {
    const sections: Array<{ title: string; value: EditorRecord; context: string; path?: Array<string | number> }> = [
      { title: 'Level identity', value: this.level as unknown as EditorRecord, context: 'level' },
      { title: 'World bounds', value: this.level.world as unknown as EditorRecord, context: 'world', path: ['world'] },
      { title: 'Player spawn', value: this.level.spawn as unknown as EditorRecord, context: 'spawn', path: ['spawn'] },
    ];
    if (this.level.camera) sections.push({ title: 'Camera', value: this.level.camera as unknown as EditorRecord, context: 'camera', path: ['camera'] });
    sections.push({ title: 'Physics materials', value: (this.level.materials ?? {}) as unknown as EditorRecord, context: 'materials', path: ['materials'] });
    for (const sectionData of sections) {
      const section = this.section(sectionData.title);
      const hidden = sectionData.context === 'level'
        ? ['schemaVersion', 'world', 'spawn', 'materials', 'camera', ...COLLECTION_KEYS]
        : [];
      this.renderFields(section, sectionData.value, sectionData.path ?? [], sectionData.context, hidden);
      if (sectionData.context === 'materials') {
        const existing = this.level.materials ?? {};
        const missing = Object.keys(DEFAULT_MATERIALS).filter((name) => !(name in existing));
        if (missing.length) {
          const addPresets = this.actionButton(`Add missing game materials (${missing.join(', ')})`, () => {
            this.pushHistory();
            this.level.materials = { ...structuredClone(DEFAULT_MATERIALS), ...this.level.materials };
            this.setDirty(); this.updateInspector(); this.updateCanvas();
          });
          section.append(addPresets);
        }
      }
      this.inspector.append(section);
      if (sectionData.context === 'level') this.renderProjectFileSettings();
    }
    const tip = create('div', 'inspector-empty', 'Tip: choose a toolbox item and click in the world to add it. The selected object can be moved on the canvas or edited here.');
    this.inspector.append(tip);
  }

  private renderProjectFileSettings(): void {
    const section = this.section('Project file');
    const row = create('div', 'field-row');
    const label = create('label', '', 'File name');
    const control = create('input', 'field-input');
    control.type = 'text';
    control.value = this.fileName;
    control.spellcheck = false;
    control.autocomplete = 'off';
    control.addEventListener('change', () => {
      const nextName = normalizeLevelFileName(control.value);
      if (!nextName) {
        control.value = this.fileName;
        this.setStatus('File name must use letters, numbers, dots, dashes or underscores.');
        return;
      }
      control.value = nextName;
      if (nextName === this.fileName) return;
      this.fileName = nextName;
      this.fileExistsInProject = this.savedFileName === nextName;
      this.setDirty();
      this.setStatus(`Save target changed to public/levels/${this.fileName}`);
    });
    row.append(label, control);
    section.append(row);
    section.append(create('p', 'file-note', 'The level is saved inside this project’s public/levels folder. Existing project levels are overwritten in place; a new name creates a new JSON file.'));
    this.inspector.append(section);
  }

  private section(title: string): HTMLElement {
    const section = create('section', 'inspector-section'); section.append(create('div', 'inspector-section-title', title)); return section;
  }

  private renderFields(container: HTMLElement, object: EditorRecord, path: Array<string | number>, context: string, hidden: string[] = [], depth = 0): void {
    for (const [key, value] of Object.entries(object)) {
      if (hidden.includes(key) || key.startsWith('_')) continue;
      const nextPath = [...path, key];
      if (value === undefined) continue;
      if (key === 'texture' && context === 'solids') {
        this.renderSurfaceTextureField(container, value as SurfaceTextureAssignment, nextPath, object);
        continue;
      }
      if (Array.isArray(value)) {
        this.renderArrayField(container, key, value, nextPath, context, depth); continue;
      }
      if (isRecord(value)) {
        const card = create('div', 'nested-card');
        const head = create('div', 'nested-card-head', prettify(key)); card.append(head);
        this.renderFields(card, value, nextPath, `${context}.${key}`, [], depth + 1);
        container.append(card); continue;
      }
      this.renderPrimitiveField(container, key, value, nextPath, context);
    }
  }

  private renderSurfaceTextureField(container: HTMLElement, assignment: SurfaceTextureAssignment, path: Array<string | number>, solid: EditorRecord): void {
    const textureCard = create('div', 'nested-card texture-editor-card');
    textureCard.append(create('div', 'nested-card-head', 'Surface texture'));

    const fallbackSeed = solid.type === 'box' && solid.movable
      ? hashSurfaceTextureSeed(`movable:${String(solid.id ?? 'surface')}`)
      : hashSurfaceTextureSeed(`${this.level.id}:${String(solid.id ?? 'surface')}`);
    const normalized = normalizeSurfaceTexture(assignment, fallbackSeed);
    let options: Required<SurfaceTextureOptions> = { ...normalized };

    const commit = (next: Required<SurfaceTextureOptions>): void => {
      options = next;
      this.updateValue(path, { ...options });
    };

    const patternRow = create('div', 'field-row');
    const patternLabel = create('label', '', 'Pattern');
    const patternSelect = create('select', 'field-select');
    for (const pattern of SURFACE_TEXTURE_NAMES) {
      const option = create('option');
      option.value = pattern;
      option.textContent = SURFACE_TEXTURE_CATALOG[pattern].label;
      patternSelect.append(option);
    }
    patternSelect.value = options.pattern;
    patternSelect.addEventListener('change', () => commit({ ...options, pattern: patternSelect.value as SurfaceTexturePattern }));
    patternRow.append(patternLabel, patternSelect);
    textureCard.append(patternRow);

    const addNumberField = (labelText: string, key: 'density' | 'opacity' | 'seed', min: number | undefined, max: number | undefined, step: number): void => {
      const row = create('div', 'field-row');
      const label = create('label', '', labelText);
      const field = create('input', 'field-input');
      field.type = 'number';
      field.value = String(options[key]);
      field.step = String(step);
      if (min !== undefined) field.min = String(min);
      if (max !== undefined) field.max = String(max);
      field.addEventListener('change', () => {
        const nextValue = Number(field.value);
        if (!Number.isFinite(nextValue) || (min !== undefined && nextValue < min) || (max !== undefined && nextValue > max)) {
          field.value = String(options[key]);
          return;
        }
        commit({ ...options, [key]: key === 'seed' ? Math.trunc(nextValue) : nextValue });
      });
      row.append(label, field);
      textureCard.append(row);
    };

    addNumberField('Pattern scale / density', 'density', 0.25, 3, 0.05);
    textureCard.append(create('p', 'texture-field-note', 'Stored as density in JSON. Lower values make the texture motifs larger; higher values make them smaller and more frequent.'));
    addNumberField('Opacity', 'opacity', 0.05, 1, 0.05);
    addNumberField('Seed', 'seed', undefined, undefined, 1);
    container.append(textureCard);
  }

  private renderPrimitiveField(container: HTMLElement, key: string, value: unknown, path: Array<string | number>, context: string): void {
    const row = create('div', 'field-row');
    const label = create('label', '', prettify(key));
    const pathText = path.map(String).join('.');
    if (typeof value === 'boolean') {
      const checkWrap = create('label', 'field-check'); const checkbox = create('input'); checkbox.type = 'checkbox'; checkbox.checked = value;
      checkbox.addEventListener('change', () => this.updateValue(path, checkbox.checked)); checkWrap.append(checkbox, create('span', '', value ? 'Enabled' : 'Disabled'));
      row.append(label, checkWrap); container.append(row); return;
    }
    const options = this.optionsFor(key, context);
    let control: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
    if (options) {
      const select = create('select', 'field-select');
      for (const option of options) { const opt = create('option'); opt.value = String(option.value); opt.textContent = option.label; select.append(opt); }
      select.value = String(value); control = select;
    } else if (key.toLowerCase().includes('color') && typeof value === 'string' && /^#[0-9a-f]{6}$/i.test(value)) {
      const color = create('input', 'field-input color-input'); color.type = 'color'; color.value = value; control = color;
    } else if (typeof value === 'number') {
      const numberInput = create('input', 'field-input'); numberInput.type = 'number'; numberInput.value = String(value); numberInput.step = key.toLowerCase().includes('angle') || key.toLowerCase().includes('rotation') || key.toLowerCase().includes('speed') || key.toLowerCase().includes('friction') ? '0.01' : '1';
      control = numberInput;
    } else if (typeof value === 'string' && (key === 'description' || key === 'message' || key.toLowerCase().includes('caption'))) {
      const textarea = create('textarea', 'field-textarea'); textarea.value = value; control = textarea;
    } else {
      const textInput = create('input', 'field-input'); textInput.type = 'text'; textInput.value = String(value); control = textInput;
    }
    control.addEventListener('change', () => {
      let next: unknown = control.value;
      if (typeof value === 'number') next = Number(control.value);
      if (typeof value === 'boolean') next = control.value === 'true';
      if (typeof value === 'number' && !Number.isFinite(next as number)) return;
      this.updateValue(path, next);
    });
    row.append(label, control); container.append(row);
  }

  private renderArrayField(container: HTMLElement, key: string, values: unknown[], path: Array<string | number>, context: string, depth: number): void {
    const card = create('div', 'nested-card');
    const head = create('div', 'nested-card-head'); head.append(create('span', '', `${prettify(key)} · ${values.length}`)); card.append(head);
    if (key === 'vertices' && values.every((entry) => Array.isArray(entry))) {
      values.forEach((point, index) => {
        const pair = point as unknown[]; const row = create('div', 'point-pair');
        const x = create('input'); x.type = 'number'; x.value = String(pair[0] ?? 0); x.title = `Vertex ${index + 1} X`;
        const y = create('input'); y.type = 'number'; y.value = String(pair[1] ?? 0); y.title = `Vertex ${index + 1} Y`;
        const remove = create('button', 'tiny-button', '×'); remove.title = 'Remove vertex';
        x.addEventListener('change', () => this.updateValue([...path, index, 0], Number(x.value)));
        y.addEventListener('change', () => this.updateValue([...path, index, 1], Number(y.value)));
        remove.addEventListener('click', () => this.removeArrayItem(path, index));
        row.append(x, y, remove); card.append(row);
      });
    } else {
      values.forEach((entry, index) => {
        const itemCard = create('div', 'nested-card');
        const itemHead = create('div', 'nested-card-head'); itemHead.append(create('span', '', `${prettify(key)} ${index + 1}`));
        const remove = create('button', 'tiny-button', 'Remove'); remove.addEventListener('click', () => this.removeArrayItem(path, index)); itemHead.append(remove); itemCard.append(itemHead);
        if (Array.isArray(entry) && entry.length >= 2 && typeof entry[0] === 'number' && typeof entry[1] === 'number') {
          const pair = create('div', 'point-pair');
          for (let coordinate = 0; coordinate < 2; coordinate += 1) {
            const field = create('input'); field.type = 'number'; field.value = String(entry[coordinate]);
            field.addEventListener('change', () => this.updateValue([...path, index, coordinate], Number(field.value))); pair.append(field);
          }
          itemCard.append(pair);
        } else if (isRecord(entry)) this.renderFields(itemCard, entry, [...path, index], `${context}.${key}`, [], depth + 1);
        else {
          const field = create('input', 'field-input'); field.value = String(entry ?? '');
          field.addEventListener('change', () => this.updateValue([...path, index], field.value)); itemCard.append(field);
        }
        card.append(itemCard);
      });
    }
    const add = create('button', 'add-item-button', `+ Add ${singularize(key)}`);
    add.addEventListener('click', () => this.addArrayItem(path, key, values, context)); card.append(add); container.append(card);
  }

  private optionsFor(key: string, context: string): Array<{ value: string | number; label: string }> | null {
    const availableMaterials = Object.keys(this.level.materials ?? {});
    if (!availableMaterials.includes('normal')) availableMaterials.unshift('normal');
    const map: Record<string, Array<string | number>> = {
      material: availableMaterials,
      texture: [...SURFACE_TEXTURE_NAMES],
      pattern: [...SURFACE_TEXTURE_NAMES],
      style: BORDER_STYLES,
      side: ['top', 'right', 'bottom', 'left'],
      top: BORDER_STYLES,
      right: BORDER_STYLES,
      bottom: BORDER_STYLES,
      left: BORDER_STYLES,
      surface: ['stone', 'glass', 'metal', 'grass'],
      appearance: ['stone', 'snow'],
      palette: ['forest', 'autumn', 'alien'],
      initialState: ['on', 'off'],
      direction: [-1, 1],
      type: context === 'triggers' ? ['hazard', 'checkpoint', 'goal'] : context === 'collectibles' ? ['like', 'heliumBalloon'] : context === 'backgroundDecorations' ? BACKGROUND_TYPES : context === 'foregroundDecorations' ? FOREGROUND_TYPES : context === 'decorations' ? ['circle', 'rectangle', 'line', 'text'] : [],
    };
    const values = map[key];
    if (!values || values.length === 0) return null;
    return values.map((value) => ({ value, label: typeof value === 'string' ? prettify(value) : String(value) }));
  }

  private updateValue(path: Array<string | number>, value: unknown): void {
    this.pushHistory();
    if (this.selection && this.selection.collection !== '__spawn') {
      const object = this.getSelectedObject(); if (!object) return;
      setAtPath(object, path, value);
      if (this.selection.collection === 'collectibles' && path.length === 1 && path[0] === 'type') {
        if (value === 'like') {
          delete object.color;
          delete object.movementRadius;
        } else if (value === 'heliumBalloon') {
          object.color ??= '#58bce9';
          object.movementRadius ??= 0;
        }
      }
    } else if (this.selection?.collection === '__spawn') setAtPath(this.level.spawn as unknown as EditorRecord, path, value);
    else if (path[0] === 'world') setAtPath(this.level.world as unknown as EditorRecord, path.slice(1), value);
    else if (path[0] === 'spawn') setAtPath(this.level.spawn as unknown as EditorRecord, path.slice(1), value);
    else if (path[0] === 'camera') { this.level.camera ??= {}; setAtPath(this.level.camera as unknown as EditorRecord, path.slice(1), value); }
    else if (path[0] === 'materials') setAtPath(this.level.materials as unknown as EditorRecord, path.slice(1), value);
    else setAtPath(this.level as unknown as EditorRecord, path, value);
    this.setDirty(); this.updateInspector(); this.updateCanvas(); this.updateStatusCounts();
  }

  private addArrayItem(path: Array<string | number>, key: string, current: unknown[], context: string): void {
    const next = defaultArrayItem(key, current, context);
    if (next === null) return;
    this.pushHistory();
    const target = this.resolvePathTarget(path);
    if (!Array.isArray(target)) return;
    target.push(next); this.setDirty(); this.updateInspector(); this.updateCanvas();
  }

  private removeArrayItem(path: Array<string | number>, index: number): void {
    this.pushHistory(); const target = this.resolvePathTarget(path); if (!Array.isArray(target)) return;
    target.splice(index, 1); this.setDirty(); this.updateInspector(); this.updateCanvas();
  }

  private resolvePathTarget(path: Array<string | number>): unknown[] | null {
    let root: unknown;
    if (this.selection && this.selection.collection !== '__spawn') root = this.getSelectedObject();
    else if (this.selection?.collection === '__spawn') root = this.level.spawn;
    else root = this.level;
    const value = getAtPath(root, path);
    return Array.isArray(value) ? value : null;
  }

  private renderSolidActions(object: EditorRecord): void {
    const actions = this.section('Terrain features');
    const type = object.type;
    const isGlass = object.material === 'glass';
    const isMovable = Boolean(object.movable);
    const isBreakable = Boolean(object.breakable);
    if (!object.texture) actions.append(this.actionButton('Add texture', () => {
      const pattern: SurfaceTexturePattern = 'concrete-grain';
      const preset = SURFACE_TEXTURE_CATALOG[pattern];
      const seed = type === 'box' && object.movable
        ? hashSurfaceTextureSeed(`movable:${String(object.id ?? 'surface')}`)
        : hashSurfaceTextureSeed(`${this.level.id}:${String(object.id ?? 'surface')}`);
      this.updateSelectedField('texture', { pattern, density: preset.defaultDensity, opacity: preset.defaultOpacity, seed });
    }));
    if (!object.borders) actions.append(this.actionButton('Add edge styles', () => this.updateSelectedField('borders', type === 'box' ? { top: 'default', right: 'default', bottom: 'default', left: 'default' } : [])));
    if (!object.springSurfaces && !isGlass && !(type === 'box' && isMovable)) actions.append(this.actionButton('Add spring surface', () => this.updateSelectedField('springSurfaces', type === 'box' ? [{ side: 'top', impulse: 650 }] : [{ edge: 0, impulse: 650 }])));
    if (!isBreakable && isGlass && !isMovable) actions.append(this.actionButton('Make breakable', () => this.updateSelectedField('breakable', { thresholdEnergy: 120000, velocityRetention: 0.62 })));
    if (type === 'box' && !isMovable && !isBreakable && !isGlass) actions.append(this.actionButton('Make movable', () => this.updateSelectedField('movable', { mass: 8, minimumImpactEnergy: 40000 })));
    if (object.texture) actions.append(this.actionButton('Remove texture', () => this.updateSelectedField('texture', undefined)));
    if (object.breakable) actions.append(this.actionButton('Remove breakable', () => this.updateSelectedField('breakable', undefined)));
    if (object.movable) actions.append(this.actionButton('Remove movable', () => this.updateSelectedField('movable', undefined)));
    if (object.springSurfaces) actions.append(this.actionButton('Remove spring surfaces', () => this.updateSelectedField('springSurfaces', undefined)));
    this.inspector.append(actions);
  }

  private actionButton(label: string, action: () => void): HTMLButtonElement {
    const button = create('button', 'add-item-button', `+ ${label}`); button.addEventListener('click', action); return button;
  }
  private updateSelectedField(key: string, value: unknown): void {
    const object = this.getSelectedObject(); if (!object) return;
    this.pushHistory(); if (value === undefined) delete object[key]; else object[key] = value;
    this.setDirty(); this.updateInspector(); this.updateCanvas();
  }
}

function normalizeLevelFileName(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const withoutExtension = trimmed.replace(/\.json$/i, '');
  const safeBase = withoutExtension
    .replace(/\s+/g, '-')
    .replace(/[^a-zA-Z0-9._-]/g, '-')
    .replace(/\.{2,}/g, '.')
    .replace(/^[.-]+|[.-]+$/g, '');
  return safeBase ? `${safeBase}.json` : null;
}
function isSafeLevelFileName(value: string): boolean {
  return /^[a-zA-Z0-9][a-zA-Z0-9._-]*\.json$/i.test(value) && !value.includes('..');
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}
function clamp(value: number, min: number, max: number): number { return Math.min(max, Math.max(min, value)); }
function prettify(value: string): string { return value.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/[_-]/g, ' ').replace(/^./, (letter) => letter.toUpperCase()); }
function singularize(value: string): string { return value.endsWith('ies') ? `${value.slice(0, -3)}y` : value.endsWith('s') ? value.slice(0, -1) : value; }
function setAtPath(target: unknown, path: Array<string | number>, value: unknown): void {
  if (!path.length || !target || typeof target !== 'object') return;
  let current = target as Record<string | number, unknown>;
  for (const part of path.slice(0, -1)) {
    const next = current[part]; if (!next || typeof next !== 'object') return; current = next as Record<string | number, unknown>;
  }
  const last = path[path.length - 1]; if (last !== undefined) { if (value === undefined && !Array.isArray(current)) delete current[last]; else current[last] = value; }
}
function getAtPath(target: unknown, path: Array<string | number>): unknown {
  let current = target;
  for (const part of path) { if (!current || typeof current !== 'object') return undefined; current = (current as Record<string | number, unknown>)[part]; }
  return current;
}
function defaultArrayItem(key: string, current: unknown[], context: string): unknown {
  if (key === 'vertices') {
    const last = current.at(-1); if (Array.isArray(last)) return [toNumber(last[0]) + 80, toNumber(last[1])];
    return [100, 100];
  }
  if (key === 'points') {
    const last = current.at(-1); const point = isRecord(last) ? last : { x: 100, y: 100 };
    return { x: toNumber(point.x) + 120, y: toNumber(point.y) };
  }
  if (key === 'springSurfaces') return context === 'solids' ? { side: 'top', impulse: 650 } : { edge: 0, impulse: 650 };
  if (key === 'borders') return { edge: current.length, style: 'default' };
  if (key === 'waypoints') return { x: 100, y: 100 };
  return {};
}
function rectFromPoints(a: { x: number; y: number }, b: { x: number; y: number }): { x: number; y: number; width: number; height: number } {
  return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), width: Math.abs(b.x - a.x), height: Math.abs(b.y - a.y) };
}
function nearSpawn(point: { x: number; y: number }, level: EditorDocument): boolean { return Math.hypot(point.x - level.spawn.x, point.y - level.spawn.y) < 35; }
function translateEntity(source: EditorRecord, dx: number, dy: number): EditorRecord { return translateCoordinateRecord(clone(source), dx, dy) as EditorRecord; }
function translateCoordinateRecord<T>(source: T, dx: number, dy: number): T {
  if (Array.isArray(source)) {
    if (source.length === 2 && typeof source[0] === 'number' && typeof source[1] === 'number') return [source[0] + dx, source[1] + dy] as T;
    return source.map((entry) => translateCoordinateRecord(entry, dx, dy)) as T;
  }
  if (source && typeof source === 'object') {
    const record = source as Record<string, unknown>;
    if (typeof record.x === 'number' && typeof record.y === 'number') { record.x += dx; record.y += dy; }
    // Checkpoint triggers keep an explicit respawn location alongside their
    // rectangular trigger bounds; translate both together when dragged.
    if (typeof record.respawnX === 'number') record.respawnX += dx;
    if (typeof record.respawnY === 'number') record.respawnY += dy;
    if (typeof record.minX === 'number' && typeof record.maxX === 'number') { record.minX += dx; record.maxX += dx; }
    if (typeof record.minY === 'number' && typeof record.maxY === 'number') { record.minY += dy; record.maxY += dy; }
    for (const [key, value] of Object.entries(record)) if (value && typeof value === 'object') record[key] = translateCoordinateRecord(value, dx, dy);
  }
  return source;
}
function getObjectAnchor(object: EditorRecord): { x: number; y: number } {
  if (isRecord(object.lever)) return { x: toNumber(object.lever.x), y: toNumber(object.lever.y) };
  if (isRecord(object.spawnArea)) return { x: (toNumber(object.spawnArea.minX) + toNumber(object.spawnArea.maxX)) / 2, y: (toNumber(object.spawnArea.minY) + toNumber(object.spawnArea.maxY)) / 2 };
  if (object.type === 'box') return { x: toNumber(object.x) + toNumber(object.width) / 2, y: toNumber(object.y) + toNumber(object.height) / 2 };
  if (object.type === 'polygon' && Array.isArray(object.vertices)) {
    const vertices = object.vertices as unknown[][]; return { x: vertices.reduce((sum, point) => sum + toNumber(point[0]), 0) / vertices.length, y: vertices.reduce((sum, point) => sum + toNumber(point[1]), 0) / vertices.length };
  }
  return { x: toNumber(object.x), y: toNumber(object.y) };
}
function isConvex(vertices: Array<[number, number]>): boolean {
  if (vertices.length < 3) return false;
  let sign = 0;
  for (let index = 0; index < vertices.length; index += 1) {
    const a = vertices[index]; const b = vertices[(index + 1) % vertices.length]; const c = vertices[(index + 2) % vertices.length];
    const cross = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    if (Math.abs(cross) < 0.001) continue;
    const nextSign = Math.sign(cross); if (sign && nextSign !== sign) return false; sign = nextSign;
  }
  return sign !== 0;
}

new BallMomentumLevelEditor();
