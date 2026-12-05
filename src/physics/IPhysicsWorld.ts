import type { BallPhysicsOptions, PhysicsEvent, SensorOptions, StaticBoxOptions, StaticPolygonOptions, MovableBoxOptions, BotPhysicsOptions, BirdPhysicsOptions, BombPhysicsOptions, StatuePhysicsOptions, RescueCagePhysicsOptions, VomitEnemyPhysicsOptions, RadiationEnemyPhysicsOptions, ArtilleryCannonPhysicsOptions, DemonPhysicsOptions, PlatformSwitchPhysicsOptions, RollingObjectPhysicsOptions, ResourceCollectiblePhysicsOptions, CollectibleBodySnapshot, SpikeSensorOptions, RocketPhysicsOptions, Vector2, PartyPopperLaunchResult } from './PhysicsTypes';
import type { IPhysicsBody } from './IPhysicsBody';

export interface IPhysicsWorld {
  step(fixedStepMs: number): void;
  createBall(position: Vector2, options: BallPhysicsOptions): IPhysicsBody;
  createStaticBox(definition: StaticBoxOptions): void;
  createStaticPolygon(definition: StaticPolygonOptions): void;
  createSpikeSensor(definition: SpikeSensorOptions): void;
  createMovableBox(definition: MovableBoxOptions): void;
  createBot(definition: BotPhysicsOptions): void;
  createBird(definition: BirdPhysicsOptions): void;
  createBomb(definition: BombPhysicsOptions): void;
  createStatue(definition: StatuePhysicsOptions): void;
  createRescueCage(definition: RescueCagePhysicsOptions): void;
  createRocket(definition: RocketPhysicsOptions): void;
  launchRocket(id: string): void;
  removeRocket(id: string): void;
  createRollingObject(definition: RollingObjectPhysicsOptions): void;
  createCollectible(definition: ResourceCollectiblePhysicsOptions): void;
  getCollectibleSnapshots(): CollectibleBodySnapshot[];
  applyBotPartyPopperImpulse(id: string, upwardLaunchSpeed: number, forwardBoost: number): PartyPopperLaunchResult | null;
  createVomitEnemy(definition: VomitEnemyPhysicsOptions): void;
  createRadioactiveEnemy(definition: RadiationEnemyPhysicsOptions): void;
  createArtilleryCannon(definition: ArtilleryCannonPhysicsOptions): void;
  createDemonEnemy(definition: DemonPhysicsOptions): void;
  createPlatformSwitch(definition: PlatformSwitchPhysicsOptions): void;
  removeTerrainBody(id: string): void;
  createSensor(definition: SensorOptions): void;
  removeSensor(id: string): void;
  removeLevelBodies(): void;
  setGravity(x: number, y: number, scale: number): void;
  setTimeScale(value: number): void;
  onPhysicsEvent(listener: (event: PhysicsEvent) => void): () => void;
}
