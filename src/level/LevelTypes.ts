import type { SurfaceTextureAssignment } from './SurfaceTextureTypes';

export interface TerrainMaterialDefinition {
  friction: number;
  frictionStatic: number;
  restitution: number;
}

export type BoxSurfaceSide = 'top' | 'right' | 'bottom' | 'left';

/** Visual-only style applied to one exposed shape edge. */
export type BorderStyle = 'default' | 'none' | 'grass' | 'pavers' | 'stone' | 'metal' | 'ice' | 'glass' | 'brick' | 'wood' | 'spikes';
export type BoxBorderStyles = Partial<Record<BoxSurfaceSide, BorderStyle>>;
export interface PolygonBorderDefinition { edge: number; style: BorderStyle; }

/** Fixed outgoing normal speed (px/s) applied when the ball hits this surface. */
export interface BoxSpringSurfaceDefinition { side: BoxSurfaceSide; impulse: number; }

/** Polygon edge index refers to vertices[edge] -> vertices[(edge + 1) % length]. */
export interface PolygonSpringSurfaceDefinition { edge: number; impulse: number; }

export interface BreakableDefinition {
  /** Required impact energy measured as 0.5 * ballMass * normalImpactSpeed^2. */
  thresholdEnergy: number;
  /** Fraction of incoming velocity retained after the solid is pierced. */
  velocityRetention?: number;
}

export interface MovableDefinition {
  /** Mass of the movable block in Matter world units. */
  mass: number;
  /** Minimum normal impact energy (0.5 * ballMass * normalSpeed^2) required to release it. */
  minimumImpactEnergy: number;
}


export type ResourceCollectibleType = 'like' | 'heliumBalloon';

/** A physics-driven level resource. Its mass, radius and interaction window are global constants. */
export interface ResourceCollectibleDefinition {
  id: string;
  type: ResourceCollectibleType;
  x: number;
  y: number;
  /** Optional #RRGGBB envelope colour; omitted helium balloons use the default blue. */
  color?: string;
  /** Optional free-space wander radius in px; omitted balloons use the shared default. */
  movementRadius?: number;
}

export type RollingObjectAppearance = 'stone' | 'snow';

/** Passive dynamic round object that rolls, collides, and can shatter glass. */
export interface RollingObjectDefinition {
  id: string;
  x: number;
  y: number;
  radius: number;
  mass: number;
  appearance?: RollingObjectAppearance;
  friction?: number;
  restitution?: number;
}

/** Stationary Liberty-inspired objective that changes from dislike to like after the ball hits it. */
export interface StatueDefinition {
  id: string;
  /** Horizontal centre in world pixels. */
  x: number;
  /** Ground/base position in world pixels. */
  y: number;
}

/** Wooden rescue cage objective; it breaks when the player delivers the configured normal impact energy. */
export interface RescueCageDefinition {
  id: string;
  /** Horizontal centre in world pixels. */
  x: number;
  /** Ground/base position in world pixels. */
  y: number;
  /** Required player-ball impact energy: 0.5 * ball mass * normal speed squared. */
  destructionImpactEnergy: number;
}

/** A launchable level objective powered by the player's collected helium. */
export interface RocketDefinition {
  id: string;
  /** Horizontal centre of the rocket; y is its ground/base position. */
  x: number;
  y: number;
  /** Number of collected helium balloons consumed by a successful launch. */
  requiredHelium: number;
  /** Top-left-independent button anchor: x is its centre and y is its top surface. */
  button: { x: number; y: number };
  /** Optional sign position; x is its centre, y is the stake's ground point, and angle is a visual tilt in degrees. */
  heliumSign?: { x: number; y: number; angle?: number };
  /** Optional short caption shown briefly when the player cannot afford the launch. */
  insufficientHeliumMessage?: string;
}

export interface BombDefinition {
  id: string;
  x: number;
  y: number;
  radius: number;
  mass: number;
  fuseSeconds: number;
  explosionRadius: number;
  explosionEnergy: number;
  restitution?: number;
  friction?: number;
}

export interface BotPatrolRangeDefinition { minX: number; maxX: number; }

export interface BirdPatrolRangeDefinition { minX: number; maxX: number; }

/** Autonomous rolling character. Speed is expressed in pixels per second. */
export interface BotDefinition {
  id: string;
  x: number;
  y: number;
  radius: number;
  mass: number;
  speed: number;
  direction?: -1 | 1;
  restitution?: number;
  friction?: number;
  patrolRange?: BotPatrolRangeDefinition;
}


export interface RadiationEnemyPatrolRangeDefinition { minX: number; maxX: number; }

/** Yellow radiation-symbol patrol enemy that detonates and launches six guided shards. */
export interface RadiationEnemyDefinition {
  id: string; x: number; y: number; radius: number; mass: number; speed: number; direction?: -1 | 1;
  detectionRadius: number; fuseSeconds: number; explosionRadius: number; explosionEnergy: number;
  fragmentRadius: number; fragmentLaunchSpeed: number; fragmentSpeed: number;
  fragmentArmingDelaySeconds: number; fragmentLifetimeSeconds: number; fragmentHitImpulse: number;
  restitution?: number; friction?: number; patrolRange?: RadiationEnemyPatrolRangeDefinition;
}

/** Pushable Napoleonic cannon that periodically fires a fixed ballistic shot at the player. */
export interface ArtilleryCannonDefinition {
  id: string;
  /** Centre of the single-wheel cannon body in world pixels. */
  x: number;
  y: number;
  mass: number;
  fireIntervalSeconds: number;
  /** Maximum barrel traverse speed in radians per second. Defaults to a deliberate, smooth 0.82. */
  aimSpeedRadiansPerSecond?: number;
  projectileSpeed: number;
  projectileRadius?: number;
  projectileMass?: number;
  maximumRange?: number;
  maximumFlightTimeSeconds?: number;
  /** Critical normal collision energy required to break the cannon. */
  destructionImpactEnergy: number;
  restitution?: number;
  friction?: number;
}

/** Flying guardian that patrols a horizontal segment and defends its rectangular territory. */
export interface BirdDefinition {
  id: string;
  x: number;
  y: number;
  radius: number;
  mass: number;
  patrolSpeed: number;
  attackSpeed: number;
  aggressive?: boolean;
  detectionRadius: number;
  /** Additional momentum impulse (mass * px/s) applied on a successful attack hit. */
  attackImpulse: number;
  direction?: -1 | 1;
  restitution?: number;
  friction?: number;
  patrolRange: BirdPatrolRangeDefinition;
}

/** One-shot pickup that multiplies the ball's current linear and angular velocity. */
export interface PoopPickupDefinition {
  id: string;
  x: number;
  y: number;
  radius: number;
  speedBoostPercent: number;
  spinBoostPercent: number;
  /** Optional floating comic caption shown when the pickup is collected. */
  message?: string;
}

/** One-shot party popper that launches the player or a rolling enemy upward and forward on contact. */
export interface PartyPopperDefinition {
  id: string;
  x: number;
  y: number;
  radius: number;
  /** Minimum upward launch speed in px/s; the popper always sends a rolling ball upward. */
  upwardLaunchSpeed: number;
  /** Additional horizontal speed in px/s, applied in the character's current travel direction. */
  forwardBoost: number;
  /** Optional floating comic caption shown when the popper bursts. */
  message?: string;
}

/** Pushable green character that repeatedly vomits impulses at the player inside its detection radius. */
export interface VomitEnemyDefinition {
  id: string;
  x: number;
  y: number;
  radius: number;
  mass: number;
  detectionRadius: number;
  pulseImpulse: number;
  pulseIntervalSeconds: number;
  restitution?: number;
  friction?: number;
}

/** Rectangular world region containing valid surfaces where a teleporting demon may materialize. */
export interface DemonSpawnAreaDefinition {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

/** Purple demon that periodically teleports onto a surface and zaps the player. */
export interface DemonDefinition {
  id: string;
  spawnArea: DemonSpawnAreaDefinition;
  radius: number;
  mass: number;
  /** Time between the end of one appearance and the next warning lightning. */
  respawnIntervalSeconds: number;
  /** Visible lightning warning before materialization. Defaults to one second. */
  telegraphSeconds?: number;
  /** Delay between materialization and the strike. Defaults to 0.5 seconds. */
  attackDelaySeconds?: number;
  /** Time remaining visible after appearing. Defaults to 4 seconds. */
  activeSeconds?: number;
  /** Player-centre distance required for the zap to connect. */
  attackRadius: number;
  /** Momentum impulse applied to the player during a successful zap. */
  lightningImpulse: number;
  /** Equal-and-opposite momentum applied when the ball physically touches the demon. Defaults to 520. */
  collisionImpulse?: number;
  restitution?: number;
  friction?: number;
}

export type MovingPlatformSurface = 'stone' | 'glass' | 'metal' | 'grass';

/** A paired mechanism: the lever is the only control for its moving platform. */
export interface PlatformSwitchDefinition {
  id: string;
  lever: {
    /** Hinge position; y is the top surface the lever is mounted on. */
    x: number;
    y: number;
    /** Physical and visual rod length in pixels. Defaults to 48. */
    height?: number;
    /** Required horizontal ball speed in px/s to move the lever. */
    minimumImpactSpeed: number;
    initialState?: 'on' | 'off';
  };
  platform: {
    width: number;
    surface: MovingPlatformSurface;
    /** Constant travel speed along the waypoint path, in px/s. */
    speed: number;
    /** Platform centre positions. The platform loops through these points. */
    points: { x: number; y: number }[];
  };
}

export interface BoxSolidDefinition {
  id: string; type: 'box'; x: number; y: number; width: number; height: number; material?: string;
  breakable?: BreakableDefinition; springSurfaces?: BoxSpringSurfaceDefinition[]; movable?: MovableDefinition; texture?: SurfaceTextureAssignment; borders?: BoxBorderStyles;
}

export interface PolygonSolidDefinition {
  id: string; type: 'polygon'; vertices: [number, number][]; material?: string; breakable?: BreakableDefinition; springSurfaces?: PolygonSpringSurfaceDefinition[]; texture?: SurfaceTextureAssignment; borders?: PolygonBorderDefinition[];
}

export type SolidDefinition = BoxSolidDefinition | PolygonSolidDefinition;
export type BreakableSolidDefinition = SolidDefinition & { breakable: BreakableDefinition };
export type TriggerType = 'hazard' | 'checkpoint' | 'goal';

export interface TriggerDefinition {
  id: string; type: TriggerType; x: number; y: number; width: number; height: number;
  respawnX?: number; respawnY?: number;
}

export interface DecorationDefinition {
  id: string; type: 'circle' | 'rectangle' | 'line' | 'text';
  x: number; y: number; width?: number; height?: number; radius?: number;
  color?: string; text?: string; depth?: number;
}

export type BackgroundDecorationType = 'pineTree' | 'leafyTree' | 'weirdHouse' | 'planet' | 'starCluster' | 'meteorShower' | 'snowman' | 'signalAsteroid';
export type BackgroundDecorationPalette = 'forest' | 'autumn' | 'alien';

/** Vector scenery drawn behind all gameplay objects. Trees/houses/snowmen use a ground anchor; celestial objects and the signal asteroid use a centre anchor. */
export interface BackgroundDecorationDefinition {
  id: string;
  type: BackgroundDecorationType;
  x: number;
  y: number;
  /** Uniform visual scale. Defaults to 1. */
  scale?: number;
  /** Overall opacity; deliberately capped to keep scenery atmospheric. Defaults to 0.32. */
  opacity?: number;
  /** Optional visual tilt in degrees. */
  rotation?: number;
  palette?: BackgroundDecorationPalette;
}

export type ForegroundDecorationType = 'fossilBall' | 'fossilDragon' | 'hazardSign' | 'acidLeagueSignTall' | 'acidLeagueSignShort';

/** Decorative vector art rendered above the complete gameplay scene. It is never physical. */
export interface ForegroundDecorationDefinition {
  id: string;
  type: ForegroundDecorationType;
  x: number;
  y: number;
  /** Uniform visual scale. Defaults to 1. */
  scale?: number;
  /** Overall opacity. Fossils and Acid League signs default to 1; the warning sign defaults to 0.94. */
  opacity?: number;
  /** Optional visual tilt in degrees. */
  rotation?: number;
}

export interface LevelDefinition {
  schemaVersion: 1;
  id: string;
  title: string;
  description?: string;
  world: { width: number; height: number; killPlaneY: number; backgroundColor?: string };
  spawn: { x: number; y: number };
  solids: SolidDefinition[];
  triggers: TriggerDefinition[];
  bots?: BotDefinition[];
  birds?: BirdDefinition[];
  radiationEnemies?: RadiationEnemyDefinition[];
  artilleryCannons?: ArtilleryCannonDefinition[];
  bombs?: BombDefinition[];
  statues?: StatueDefinition[];
  rescueCages?: RescueCageDefinition[];
  rockets?: RocketDefinition[];
  rollingObjects?: RollingObjectDefinition[];
  collectibles?: ResourceCollectibleDefinition[];
  poopPickups?: PoopPickupDefinition[];
  partyPoppers?: PartyPopperDefinition[];
  vomitEnemies?: VomitEnemyDefinition[];
  demonEnemies?: DemonDefinition[];
  platformSwitches?: PlatformSwitchDefinition[];
  materials?: Record<string, TerrainMaterialDefinition>;
  decorations?: DecorationDefinition[];
  backgroundDecorations?: BackgroundDecorationDefinition[];
  foregroundDecorations?: ForegroundDecorationDefinition[];
  camera?: { followOffsetX?: number; smoothing?: number; minX?: number; maxX?: number };
}
