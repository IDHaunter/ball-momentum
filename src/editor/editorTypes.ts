import type { LevelDefinition } from '../level/LevelTypes';

export type EditorDocument = LevelDefinition & Record<string, unknown>;
export type EditorRecord = Record<string, unknown>;

export interface EditorSelection {
  collection: string;
  index: number;
}

export interface EditorTool {
  id: string;
  label: string;
  icon: string;
  group: string;
  collection?: string;
  subtype?: string;
  description?: string;
}

export const EDITOR_TOOLS: EditorTool[] = [
  { id: 'select', label: 'Select & move', icon: '↖', group: 'Basics', description: 'Select objects, drag to move, use the inspector to edit exact values.' },
  { id: 'spawn', label: 'Player spawn', icon: '🙂', group: 'Basics', description: 'Click to move the player starting point.' },
  { id: 'box', label: 'Box terrain', icon: '▰', group: 'Terrain', description: 'Click and drag to create a rectangular solid.' },
  { id: 'polygon', label: 'Polygon terrain', icon: '⬠', group: 'Terrain', description: 'Click to add vertices; press Enter to finish a convex polygon.' },
  { id: 'hazard', label: 'Hazard zone', icon: '☠', group: 'Triggers', collection: 'triggers', subtype: 'hazard' },
  { id: 'checkpoint', label: 'Checkpoint', icon: '⚑', group: 'Triggers', collection: 'triggers', subtype: 'checkpoint' },
  { id: 'goal', label: 'Goal portal', icon: '◎', group: 'Triggers', collection: 'triggers', subtype: 'goal' },
  { id: 'bot', label: 'Patrol bot', icon: '🔴', group: 'Enemies', collection: 'bots' },
  { id: 'bird', label: 'Guardian bird', icon: '🐦', group: 'Enemies', collection: 'birds' },
  { id: 'radiation', label: 'Radiation enemy', icon: '☢', group: 'Enemies', collection: 'radiationEnemies' },
  { id: 'cannon', label: 'Artillery cannon', icon: '💣', group: 'Enemies', collection: 'artilleryCannons' },
  { id: 'vomit', label: 'Vomit enemy', icon: '🤢', group: 'Enemies', collection: 'vomitEnemies' },
  { id: 'demon', label: 'Teleporting demon', icon: '😈', group: 'Enemies', collection: 'demonEnemies' },
  { id: 'bomb', label: 'Time bomb', icon: '💣', group: 'Objects', collection: 'bombs' },
  { id: 'rollingStone', label: 'Rolling object', icon: '🪨', group: 'Objects', collection: 'rollingObjects' },
  { id: 'statue', label: 'Octopus statue', icon: '🗽', group: 'Objects', collection: 'statues' },
  { id: 'cage', label: 'Rescue cage', icon: '🪵', group: 'Objects', collection: 'rescueCages' },
  { id: 'rocket', label: 'Rocket', icon: '🚀', group: 'Objects', collection: 'rockets' },
  { id: 'platformSwitch', label: 'Lever & moving platform', icon: '↔', group: 'Objects', collection: 'platformSwitches' },
  { id: 'poop', label: 'Speed / spin pickup', icon: '💩', group: 'Pickups', collection: 'poopPickups' },
  { id: 'partyPopper', label: 'Party popper', icon: '🎉', group: 'Pickups', collection: 'partyPoppers' },
  { id: 'like', label: 'Like collectible', icon: '👍', group: 'Pickups', collection: 'collectibles', subtype: 'like' },
  { id: 'balloon', label: 'Helium balloon', icon: '🎈', group: 'Pickups', collection: 'collectibles', subtype: 'heliumBalloon' },
  { id: 'background', label: 'Background scenery', icon: '🌲', group: 'Decor', collection: 'backgroundDecorations' },
  { id: 'foreground', label: 'Foreground prop', icon: '🦴', group: 'Decor', collection: 'foregroundDecorations' },
  { id: 'acidLeagueSignTall', label: 'Acid League sign · tall', icon: '👑', group: 'Decor', collection: 'foregroundDecorations', description: 'Place the tall metal Acid League crown sign with its post base on the ground.' },
  { id: 'acidLeagueSignShort', label: 'Acid League sign · low', icon: '👑', group: 'Decor', collection: 'foregroundDecorations', description: 'Place the low metal Acid League crown sign with its short post base on the ground.' },
  { id: 'label', label: 'Text label', icon: 'T', group: 'Decor', collection: 'decorations', subtype: 'text' },
];

export const COLLECTION_LABELS: Record<string, string> = {
  solids: 'Terrain solids',
  triggers: 'Triggers',
  bots: 'Patrol bots',
  birds: 'Guardian birds',
  radiationEnemies: 'Radiation enemies',
  artilleryCannons: 'Artillery cannons',
  bombs: 'Bombs',
  statues: 'Statues',
  rescueCages: 'Rescue cages',
  rockets: 'Rockets',
  rollingObjects: 'Rolling objects',
  collectibles: 'Collectibles',
  poopPickups: 'Speed pickups',
  partyPoppers: 'Party poppers',
  vomitEnemies: 'Vomit enemies',
  demonEnemies: 'Demons',
  platformSwitches: 'Platform switches',
  decorations: 'Decorations',
  backgroundDecorations: 'Background scenery',
  foregroundDecorations: 'Foreground props',
};

export const MATERIAL_COLORS: Record<string, string> = {
  normal: '#52647b',
  ice: '#6fc9e8',
  rubber: '#8f6ad8',
  stone: '#7a899a',
  glass: '#72d8ea',
  wood: '#9b704d',
  sand: '#c5a46b',
  brick: '#b9684b',
};

export const DEFAULT_MATERIALS = {
  normal: { friction: 0.35, frictionStatic: 0.55, restitution: 0.02 },
  ice: { friction: 0.02, frictionStatic: 0.05, restitution: 0 },
  rubber: { friction: 0.7, frictionStatic: 0.9, restitution: 0.12 },
  stone: { friction: 0.45, frictionStatic: 0.65, restitution: 0.01 },
  glass: { friction: 0.08, frictionStatic: 0.12, restitution: 0.34 },
  brick: { friction: 0.7, frictionStatic: 0.9, restitution: 0.12 },
  wood: { friction: 0.45, frictionStatic: 0.65, restitution: 0.01 },
};

export function createBlankLevel(): EditorDocument {
  return {
    schemaVersion: 1,
    id: 'new-level',
    title: 'New Level',
    description: 'A new Ball Momentum level.',
    world: { width: 2400, height: 1100, killPlaneY: 1050, backgroundColor: '#18212f' },
    spawn: { x: 160, y: 680 },
    solids: [
      { id: 'ground-start', type: 'box', x: 0, y: 760, width: 900, height: 340, material: 'normal', borders: { top: 'grass', right: 'none', bottom: 'none', left: 'none' } },
    ],
    triggers: [
      { id: 'start-checkpoint', type: 'checkpoint', x: 80, y: 580, width: 64, height: 180, respawnX: 160, respawnY: 680 },
      { id: 'level-goal', type: 'goal', x: 2100, y: 580, width: 70, height: 180 },
    ],
    materials: structuredClone(DEFAULT_MATERIALS),
    camera: { followOffsetX: 0.35, smoothing: 0.08 },
  } as EditorDocument;
}

export function createEntityTemplate(tool: EditorTool, x: number, y: number, nextId: (prefix: string) => string): { collection: string; entity: EditorRecord } | null {
  if (!tool.collection) return null;
  const id = nextId(tool.collection.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`).replace(/s$/, ''));
  const common = { id, x, y };
  switch (tool.id) {
    case 'hazard': case 'checkpoint': case 'goal':
      return { collection: 'triggers', entity: {
        id, type: tool.subtype ?? 'hazard', x: x - 40, y: y - 90, width: 80, height: 180,
        ...(tool.subtype === 'checkpoint' ? { respawnX: x, respawnY: y } : {}),
      } };
    case 'bot':
      return { collection: 'bots', entity: { ...common, radius: 20, mass: 1.15, speed: 125, direction: 1, restitution: 0.82, friction: 0.015, patrolRange: { minX: x - 100, maxX: x + 100 } } };
    case 'bird':
      return { collection: 'birds', entity: { ...common, radius: 30, mass: 1.35, patrolSpeed: 95, attackSpeed: 360, aggressive: true, detectionRadius: 160, attackImpulse: 150, direction: 1, restitution: 0.48, friction: 0.02, patrolRange: { minX: x - 130, maxX: x + 130 } } };
    case 'radiation':
      return { collection: 'radiationEnemies', entity: { ...common, radius: 19, mass: 1.25, speed: 82, direction: 1, detectionRadius: 210, fuseSeconds: 1.6, explosionRadius: 250, explosionEnergy: 175000, fragmentRadius: 5, fragmentLaunchSpeed: 205, fragmentSpeed: 315, fragmentArmingDelaySeconds: 0.24, fragmentLifetimeSeconds: 2.3, fragmentHitImpulse: 270, restitution: 0.38, friction: 0.045, patrolRange: { minX: x - 130, maxX: x + 130 } } };
    case 'cannon':
      return { collection: 'artilleryCannons', entity: { ...common, mass: 12, fireIntervalSeconds: 2.7, aimSpeedRadiansPerSecond: 0.82, projectileSpeed: 1050, projectileRadius: 8, projectileMass: 1.15, maximumRange: 980, maximumFlightTimeSeconds: 2.8, destructionImpactEnergy: 270000, restitution: 0.18, friction: 0.64 } };
    case 'vomit':
      return { collection: 'vomitEnemies', entity: { ...common, radius: 20, mass: 1.15, detectionRadius: 245, pulseImpulse: 170, pulseIntervalSeconds: 0.88, restitution: 0.16, friction: 0.58 } };
    case 'demon':
      return { collection: 'demonEnemies', entity: { id, spawnArea: { minX: x - 160, minY: y - 130, maxX: x + 160, maxY: y + 130 }, radius: 18, mass: 1.35, respawnIntervalSeconds: 3.8, telegraphSeconds: 1, attackDelaySeconds: 0.5, activeSeconds: 4, attackRadius: 270, lightningImpulse: 235, collisionImpulse: 520, restitution: 0.14, friction: 0.48 } };
    case 'bomb':
      return { collection: 'bombs', entity: { ...common, radius: 20, mass: 1.5, fuseSeconds: 3, explosionRadius: 360, explosionEnergy: 300000, restitution: 0.58, friction: 0.08 } };
    case 'rollingStone':
      return { collection: 'rollingObjects', entity: { ...common, radius: 38, mass: 10, appearance: 'stone', friction: 0.05, restitution: 0.08 } };
    case 'statue':
      return { collection: 'statues', entity: common };
    case 'cage':
      return { collection: 'rescueCages', entity: { ...common, destructionImpactEnergy: 36000 } };
    case 'rocket':
      return { collection: 'rockets', entity: { ...common, requiredHelium: 3, button: { x: x - 125, y: y - 36 }, heliumSign: { x: x - 205, y, angle: -4 }, insufficientHeliumMessage: 'NEED MORE BALLOONS!' } };
    case 'platformSwitch':
      return { collection: 'platformSwitches', entity: { id, lever: { x, y, minimumImpactSpeed: 245, initialState: 'off', height: 52 }, platform: { width: 170, surface: 'metal', speed: 110, points: [{ x: x + 210, y: y + 90 }, { x: x + 500, y: y + 90 }] } } };
    case 'poop':
      return { collection: 'poopPickups', entity: { ...common, radius: 19, speedBoostPercent: 25, spinBoostPercent: 45, message: 'Oops!' } };
    case 'partyPopper':
      return { collection: 'partyPoppers', entity: { ...common, radius: 19, upwardLaunchSpeed: 700, forwardBoost: 240, message: 'Yay!' } };
    case 'like': case 'balloon':
      return { collection: 'collectibles', entity: { ...common, type: tool.subtype ?? 'like', ...(tool.subtype === 'heliumBalloon' ? { color: '#58bce9', movementRadius: 0 } : {}) } };
    case 'background': {
      const type = 'pineTree';
      return { collection: 'backgroundDecorations', entity: { ...common, type, scale: 0.9, opacity: 0.36, palette: 'forest' } };
    }
    case 'foreground':
      return { collection: 'foregroundDecorations', entity: { ...common, type: 'fossilBall', scale: 0.6, opacity: 0.8 } };
    case 'acidLeagueSignTall':
    case 'acidLeagueSignShort':
      return { collection: 'foregroundDecorations', entity: { ...common, type: tool.id, scale: 0.9 } };
    case 'label':
      return { collection: 'decorations', entity: { ...common, type: 'text', text: 'SECTION LABEL', color: '#f5c451', depth: 2 } };
    default:
      return null;
  }
}

export function makeEditorDocument(value: unknown): EditorDocument {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('The JSON root must be a level object.');
  const document = structuredClone(value) as EditorDocument;
  if (!Array.isArray(document.solids)) document.solids = [];
  if (!Array.isArray(document.triggers)) document.triggers = [];
  if (!document.world || typeof document.world !== 'object') throw new Error('The level is missing the world settings.');
  if (!document.spawn || typeof document.spawn !== 'object') throw new Error('The level is missing the player spawn position.');
  return document;
}
