import Phaser from 'phaser';
import { GAME_DEFAULTS } from '../config/game.defaults';
import { INPUT_DEFAULTS } from '../config/input.defaults';
import { createPhysicsConfig } from '../config/physics.defaults';
import { RENDER_DEFAULTS } from '../config/render.defaults';
import type { PhysicsConfig } from '../config/config.types';
import { GameClock } from '../core/GameClock';
import type { PlayerAction } from '../input/PlayerAction';
import { InputQueue } from '../input/InputQueue';
import { InputManager } from '../input/InputManager';
import type { KeyboardShortcut } from '../input/KeyboardInputAdapter';
import { BallController } from '../player/BallController';
import { BallRenderer } from '../rendering/BallRenderer';
import { PlayerSpawnRenderer } from '../rendering/PlayerSpawnRenderer';
import type { BallSkin } from '../player/BallSkin';
import { BallVisualController } from '../player/BallVisualController';
import { EffectsRenderer } from '../rendering/EffectsRenderer';
import { DebugRenderer } from '../rendering/DebugRenderer';
import { MatterPhysicsWorld } from '../physics/MatterPhysicsWorld';
import type { PhysicsEvent } from '../physics/PhysicsTypes';
import { LevelManager } from '../level/LevelManager';
import type { LevelDefinition } from '../level/LevelTypes';
import { LevelBuilder } from '../level/LevelBuilder';
import { FollowCameraController } from '../camera/FollowCameraController';
import { CheckpointManager, findCheckpointAtPoint } from '../gameflow/CheckpointManager';
import { RespawnManager } from '../gameflow/RespawnManager';
import { CompletionManager } from '../gameflow/CompletionManager';
import { StatueProgress } from '../gameflow/StatueProgress';
import { RocketProgress } from '../gameflow/RocketProgress';
import { getRemainingHeliumAfterRocketLaunch } from '../gameflow/RocketHelium';
import { LocalStorageProgressRepository } from '../platform/Storage/LocalStorageProgressRepository';
import { CampaignCatalogRepository } from '../campaign/CampaignCatalogRepository';
import { CampaignProgression } from '../campaign/CampaignProgression';
import type { CampaignCatalog } from '../campaign/CampaignTypes';
import type { GameRegistry } from '../app/GameRegistry';
import type { GameState } from '../core/GameState';
import { FIXED_STEP_MS } from '../utils/TimeUtils';
import { calculateNormalImpactEnergy } from '../physics/ImpactEnergy';

export class GameplayScene extends Phaser.Scene {
  private readonly gameRegistry: GameRegistry;
  private readonly physicsConfig: PhysicsConfig = createPhysicsConfig();
  private readonly clock = new GameClock();
  private readonly inputQueue = new InputQueue();
  private readonly levelManager = new LevelManager();
  private readonly progress = new LocalStorageProgressRepository();
  private readonly campaignCatalogRepository = new CampaignCatalogRepository();
  private readonly respawn = new RespawnManager();
  private readonly completion = new CompletionManager();
  private statueProgress = new StatueProgress();
  private rocketProgress = new RocketProgress();
  private collectedLikes = 0;
  private pendingCollectedLikes = 0;
  private collectedHelium = 0;
  private readonly blockedGoalIds = new Set<string>();
  private campaignCatalog: CampaignCatalog | null = null;
  private physicsWorld!: MatterPhysicsWorld;
  private levelBuilder!: LevelBuilder;
  private cameraController!: FollowCameraController;
  private debugRenderer!: DebugRenderer;
  private effects!: EffectsRenderer;
  private inputManager!: InputManager;
  private ball: BallController | null = null;
  private ballRenderer: BallRenderer | null = null;
  private playerSpawnRenderer: PlayerSpawnRenderer | null = null;
  private ballVisual: BallVisualController | null = null;
  private checkpoint: CheckpointManager | null = null;
  private level: LevelDefinition | null = null;
  private currentLevelId = GAME_DEFAULTS.initialLevelId;
  private physicsEvents: PhysicsEvent[] = [];
  private accumulator = 0;
  private lastSubsteps = 0;
  private debugEnabled = new URLSearchParams(window.location.search).get('debug') === '1';
  private levelStartedAtMs = 0;
  private lastTimerTenths = -1;
  private autoPaused = false;
  private menuOverlayActive = false;
  private lastBoostIndicator = '';
  private resolveSceneReady!: () => void;
  private readonly sceneReady = new Promise<void>((resolve) => { this.resolveSceneReady = resolve; });

  get activeLevelId(): string { return this.currentLevelId; }

  configureCampaignCatalog(catalog: CampaignCatalog): void {
    this.campaignCatalog = catalog;
  }

  constructor(registry: GameRegistry) {
    super({ key: 'GameplayScene' });
    this.gameRegistry = registry;
    this.gameRegistry.gameplayScene = this;
  }

  create(): void {
    this.physicsWorld = new MatterPhysicsWorld(this);
    this.physicsWorld.onPhysicsEvent((event) => this.physicsEvents.push(event));
    this.physicsWorld.setGravity(this.physicsConfig.world.gravityX, this.physicsConfig.world.gravityY, this.physicsConfig.world.gravityScale);
    this.physicsWorld.setTimeScale(this.physicsConfig.world.timeScale);
    this.levelBuilder = new LevelBuilder(this, this.physicsWorld);
    this.cameraController = new FollowCameraController(this.cameras.main, RENDER_DEFAULTS);
    this.debugRenderer = new DebugRenderer(this);
    this.effects = new EffectsRenderer(this, this.progress.getPreferences().reducedMotion);
    this.playerSpawnRenderer = new PlayerSpawnRenderer(this);
    this.inputManager = new InputManager(
      this.game.canvas,
      INPUT_DEFAULTS,
      (action) => this.inputQueue.push(action),
      (shortcut) => this.handleShortcut(shortcut),
      () => this.gameRegistry.flow.state === 'PLAYING',
    );
    this.debugRenderer.setVisible(this.debugEnabled);
    if (this.gameRegistry.flow.state === 'BOOT') this.gameRegistry.flow.transition('MAIN_MENU');
    if (this.debugEnabled) this.gameRegistry.events.emit('debugChanged', { enabled: true });
    this.resolveSceneReady();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.shutdown());
  }

  async startLevel(id: string): Promise<void> {
    await this.sceneReady;
    const isCampaignLevel = /^level-\d{3}$/.test(id);
    if (isCampaignLevel) {
      try {
        this.campaignCatalog ??= await this.campaignCatalogRepository.load();
        const entry = this.campaignCatalog.levels.find((level) => level.id === id);
        const progression = new CampaignProgression(this.campaignCatalog.levels);
        if (!entry || !progression.isUnlocked(id, this.progress.getCompletedLevelIds())) {
          this.gameRegistry.events.emit('error', { message: `Level ${id} is locked. Complete the previous level first.` });
          return;
        }
        this.progress.setLastPlayedLevelId(id);
      } catch (error) {
        this.gameRegistry.events.emit('error', {
          message: error instanceof Error ? error.message : 'Unable to verify campaign progression.',
        });
        return;
      }
    }
    let currentState = this.gameRegistry.flow.state;
    if (currentState === 'BOOT') { this.gameRegistry.flow.transition('MAIN_MENU'); currentState = 'MAIN_MENU'; }
    if (currentState !== 'LOADING_LEVEL') this.gameRegistry.flow.transition('LOADING_LEVEL');
    this.currentLevelId = id;
    this.blockedGoalIds.clear();
    this.debugRenderer?.setVisible(this.debugEnabled);
    this.accumulator = 0;
    this.inputManager?.clear();
    this.inputQueue.clear();
    this.playerSpawnRenderer?.cancel();
    this.respawn.reset();
    this.completion.reset();
    this.ball?.dispose();
    this.ball = null;
    this.ballRenderer?.destroy();
    this.ballRenderer = null;
    this.ballVisual = null;
    this.physicsWorld?.removeLevelBodies();
    this.levelBuilder?.clear();

    try {
      const level = await this.levelManager.load(id);
      this.level = level;
      this.statueProgress = new StatueProgress([
        ...(level.statues ?? []).map((statue) => statue.id),
        ...(level.rescueCages ?? []).map((cage) => cage.id),
      ]);
      this.rocketProgress = new RocketProgress((level.rockets ?? []).map((rocket) => rocket.id));
      this.collectedLikes = 0;
      this.pendingCollectedLikes = 0;
      this.collectedHelium = 0;
      this.clock.reset();
      this.physicsEvents = [];
      this.physicsWorld.setGravity(this.physicsConfig.world.gravityX, this.physicsConfig.world.gravityY, this.physicsConfig.world.gravityScale);
      this.physicsWorld.setTimeScale(this.physicsConfig.world.timeScale);
      const preferences = this.progress.getPreferences();
      this.levelBuilder.setReducedMotion(preferences.reducedMotion);
      this.levelBuilder.setPassengerBallAppearance(preferences.ballSkin, this.physicsConfig.ball.radiusPx);
      this.levelBuilder.build(level);
      this.checkpoint = new CheckpointManager(level.spawn);
      this.effects.setReducedMotion(preferences.reducedMotion);
      this.ball = new BallController(this.physicsWorld, this.physicsConfig, this.clock, level.spawn);
      this.ballRenderer = new BallRenderer(this, this.physicsConfig.ball.radiusPx, preferences.ballSkin);
      this.ballVisual = new BallVisualController(this.ballRenderer, preferences.reducedMotion);

      // A checkpoint sensor overlapping the configured spawn point becomes the
      // initial checkpoint immediately; a level without one keeps its free spawn.
      const initialCheckpoint = findCheckpointAtPoint(
        level.triggers,
        level.spawn,
        this.physicsConfig.ball.radiusPx,
      );
      if (initialCheckpoint && this.checkpoint.activate(
        initialCheckpoint.id,
        initialCheckpoint.respawnX!,
        initialCheckpoint.respawnY!,
      )) {
        this.levelBuilder.activateCheckpoint(initialCheckpoint.id);
        this.gameRegistry.events.emit('checkpoint', { id: initialCheckpoint.id });
      }
      this.startPlayerSpawn(level.spawn, initialCheckpoint?.id ?? null);
      this.emitBoostState();
      this.cameraController.configure(level);
      this.cameraController.snap(level.spawn.x, level.spawn.y);
      this.levelStartedAtMs = this.clock.nowMs;
      this.lastTimerTenths = -1;
      this.gameRegistry.events.emit('levelLoaded', { id: level.id, title: level.title });
      this.gameRegistry.events.emit('statuesChanged', this.statueProgress.snapshot);
      this.gameRegistry.events.emit('rocketsChanged', this.rocketProgress.snapshot);
      this.gameRegistry.events.emit('resourcesChanged', { likes: this.collectedLikes, helium: this.collectedHelium });
      this.gameRegistry.flow.transition('PLAYING');
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.gameRegistry.events.emit('error', { message });
      this.gameRegistry.flow.transition('MAIN_MENU');
    }
  }

  pauseGame(): void {
    if (this.gameRegistry.flow.state !== 'PLAYING') return;
    this.gameRegistry.flow.transition('PAUSED');
    this.inputManager.clear();
    this.inputQueue.clear();
    this.accumulator = 0;
  }

  resumeGame(): void {
    if (this.gameRegistry.flow.state !== 'PAUSED') return;
    this.gameRegistry.flow.transition('PLAYING');
    this.inputManager.clear();
    this.accumulator = 0;
  }

  togglePause(): void {
    if (this.gameRegistry.flow.state === 'PLAYING') this.pauseGame();
    else if (this.gameRegistry.flow.state === 'PAUSED') this.resumeGame();
  }

  async restartLevel(): Promise<void> {
    if (this.level) await this.startLevel(this.currentLevelId);
  }

  async nextLevel(): Promise<void> {
    if (this.currentLevelId === GAME_DEFAULTS.sandboxLevelId) {
      this.returnToMenu();
      return;
    }
    const next = this.campaignCatalog
      ? new CampaignProgression(this.campaignCatalog.levels).next(this.currentLevelId)
      : null;
    if (next) await this.startLevel(next.id);
    else this.returnToMenu();
  }

  returnToMenu(): void {
    if (this.gameRegistry.flow.state === 'MAIN_MENU') return;
    this.clearCurrentLevel();
    this.menuOverlayActive = false;
    this.gameRegistry.flow.transition('MAIN_MENU');
  }

  get isMenuOverlayActive(): boolean { return this.menuOverlayActive; }

  setMenuOverlayActive(active: boolean): void {
    this.menuOverlayActive = active;
    if (active) {
      this.inputManager?.clear();
      this.inputQueue.clear();
    }
  }

  setReducedMotion(enabled: boolean): void {
    this.effects?.setReducedMotion(enabled);
    this.playerSpawnRenderer?.setReducedMotion(enabled);
    this.ballVisual?.setReducedMotion(enabled);
    this.levelBuilder?.setReducedMotion(enabled);
  }

  toggleDebug(): void {
    this.debugEnabled = !this.debugEnabled;
    this.debugRenderer.setVisible(this.debugEnabled);
    this.gameRegistry.events.emit('debugChanged', { enabled: this.debugEnabled });
  }

  update(_time: number, delta: number): void {
    const state = this.gameRegistry.flow.state;
    if (state !== 'PAUSED' && this.playerSpawnRenderer?.isActive) {
      const complete = this.playerSpawnRenderer.update(delta);
      this.ballRenderer?.setSpawnReveal(this.playerSpawnRenderer.revealProgress);
      if (this.playerSpawnRenderer.shouldShowBall) this.ballRenderer?.setVisible(true);
      if (complete) this.finishPlayerSpawn();
    }
    if (state === 'PLAYING' || state === 'LEVEL_COMPLETE') this.levelBuilder?.update(delta);
    if (state !== 'PLAYING' && state !== 'RESPAWNING') {
      this.accumulator = 0;
      return;
    }

    this.accumulator += Math.min(delta, this.physicsConfig.timestep.maxFrameDeltaMs);
    let steps = 0;
    const stepMs = 1000 / this.physicsConfig.timestep.hz;
    while (this.accumulator >= stepMs && steps < this.physicsConfig.timestep.maxSubStepsPerFrame) {
      this.clock.advance(stepMs);
      if (this.gameRegistry.flow.state === 'PLAYING') this.simulatePlayingStep(stepMs);
      else if (this.gameRegistry.flow.state === 'RESPAWNING') this.simulateRespawnStep(stepMs);
      this.accumulator -= stepMs;
      steps += 1;
    }
    if (steps >= this.physicsConfig.timestep.maxSubStepsPerFrame) this.accumulator = Math.min(this.accumulator, stepMs);
    this.lastSubsteps = steps;
    this.emitLevelTimerIfChanged();

    if (this.ball) {
      const snapshot = this.ball.snapshot;
      const speedPxPerSecond = Math.hypot(snapshot.velocity.x, snapshot.velocity.y);
      this.ballVisual?.update(delta / 1000, snapshot.position.x, snapshot.position.y, snapshot.angle, speedPxPerSecond);
      this.levelBuilder?.updateBackgroundDecorationPlayerPosition(snapshot.position, delta);
      this.cameraController.update(snapshot.position.x, snapshot.position.y);
    }
    this.debugRenderer.update(this.gameRegistry.flow.state, this.currentLevelId, this.ball, stepMs, this.lastSubsteps);
  }

  private emitLevelTimerIfChanged(): void {
    const elapsedMs = Math.max(0, this.clock.nowMs - this.levelStartedAtMs);
    const tenths = Math.floor(elapsedMs / 100);
    if (tenths === this.lastTimerTenths) return;
    this.lastTimerTenths = tenths;
    this.gameRegistry.events.emit('levelTimerChanged', { elapsedMs });
  }

  applyDebugSetting(path: string, value: number): void {
    const [section, property] = path.split('.') as [keyof PhysicsConfig, string];
    const group = this.physicsConfig[section] as unknown as Record<string, number>;
    if (!group || !(property in group) || !Number.isFinite(value)) return;
    group[property] = value;

    if (section === 'world') {
      this.physicsWorld.setGravity(this.physicsConfig.world.gravityX, this.physicsConfig.world.gravityY, this.physicsConfig.world.gravityScale);
      this.physicsWorld.setTimeScale(this.physicsConfig.world.timeScale);
    }
    if (section === 'horizontalControl' && property === 'maxHorizontalSpeed') this.physicsConfig.limits.maxHorizontalSpeed = value;
    if (section === 'ball' && property === 'radiusPx' && this.ball) {
      this.ball.rebuildBody(this.physicsConfig.ball.radiusPx);
      this.ballRenderer?.destroy();
      const preferences = this.progress.getPreferences();
      this.ballRenderer = new BallRenderer(this, this.physicsConfig.ball.radiusPx, preferences.ballSkin);
      this.ballVisual = new BallVisualController(this.ballRenderer, preferences.reducedMotion);
      if (this.playerSpawnRenderer?.isActive) {
        this.ballRenderer.setSpawnReveal(this.playerSpawnRenderer.revealProgress);
        this.ballRenderer.setVisible(this.playerSpawnRenderer.shouldShowBall);
      }
      this.levelBuilder?.setPassengerBallAppearance(preferences.ballSkin, this.physicsConfig.ball.radiusPx);
    }
  }

  setBallSkin(skin: BallSkin): void {
    this.ballRenderer?.setSkin(skin);
    this.levelBuilder?.setPassengerBallAppearance(skin, this.physicsConfig.ball.radiusPx);
  }

  get currentState(): GameState { return this.gameRegistry.flow.state; }
  get currentTitle(): string { return this.level?.title ?? ''; }
  get physicsSettings(): PhysicsConfig { return this.physicsConfig; }

  private simulatePlayingStep(stepMs: number): void {
    if (!this.ball || !this.level) return;
    const actions = this.inputQueue.drain();
    if (actions.some((action) => action.type === 'JUMP' && this.ball?.state.grounded)) this.ballVisual?.anticipate();
    const previousTakeoff = this.ball.state.takeoffAtMs;
    const preVelocity = this.ball.snapshot.velocity;
    const launched = this.ball.stepBeforePhysics(actions);
    if (launched || (previousTakeoff === null && this.ball.state.takeoffAtMs !== null)) this.ballVisual?.launch();
    this.physicsWorld.step(stepMs);
    const contact = this.ball.stepAfterPhysics();
    this.emitBoostState();
    if (contact.landed) {
      this.effects.landing(this.ball.snapshot.position.x, this.ball.snapshot.position.y + this.physicsConfig.ball.radiusPx, Math.hypot(preVelocity.x, preVelocity.y));
    }
    this.processPhysicsEvents();
    if (this.gameRegistry.flow.state === 'PLAYING' && this.ball.snapshot.position.y > this.level.world.killPlaneY) this.die('fall');
  }

  private emitBoostState(): void {
    if (!this.ball) return;
    const available = this.ball.state.airBoostAvailable;
    const used = this.ball.state.airBoostUsed;
    const signature = `${available}:${used}`;
    if (signature === this.lastBoostIndicator) return;
    this.lastBoostIndicator = signature;
    this.gameRegistry.events.emit('boostChanged', { available, used });
  }

  private simulateRespawnStep(stepMs: number): void {
    if (this.playerSpawnRenderer?.isActive) return;
    const target = this.respawn.advance(stepMs);
    if (!target || !this.ball) return;
    this.ball.resetAt(target.x, target.y);
    this.physicsWorld.clearSpikeVictim('player', 'ball');
    this.startPlayerSpawn(target, target.checkpointId);
    this.emitBoostState();
    this.inputQueue.clear();
  }

  private startPlayerSpawn(target: { x: number; y: number }, checkpointId: string | null): void {
    if (!this.ball || !this.ballRenderer || !this.playerSpawnRenderer) return;
    this.ball.setSpawnPaused(true);
    this.ballRenderer.setSpawnReveal(0);
    this.ballRenderer.setVisible(false);
    const checkpoint = checkpointId
      ? this.level?.triggers.find((trigger) => trigger.id === checkpointId && trigger.type === 'checkpoint')
      : undefined;
    const source = checkpoint
      ? { x: checkpoint.x + checkpoint.width / 2, y: checkpoint.y + checkpoint.height - 144 }
      : null;
    this.playerSpawnRenderer.start(
      target,
      source,
      this.progress.getPreferences().reducedMotion,
    );
  }

  private finishPlayerSpawn(): void {
    this.ballRenderer?.setSpawnReveal(1);
    this.ballRenderer?.setVisible(true);
    this.ball?.setSpawnPaused(false);
    if (this.gameRegistry.flow.state === 'RESPAWNING') {
      this.gameRegistry.flow.transition('PLAYING');
    }
  }

  private processPhysicsEvents(): void {
    const events = this.physicsEvents;
    this.physicsEvents = [];
    for (const event of events) {
      if (event.type === 'STATUE_ACTIVATED' || event.type === 'RESCUE_CAGE_BROKEN') {
        const objectiveId = event.type === 'STATUE_ACTIVATED' ? event.statueId : event.cageId;
        if (this.gameRegistry.flow.state !== 'PLAYING' || !this.statueProgress.activate(objectiveId)) continue;
        if (event.type === 'STATUE_ACTIVATED') this.levelBuilder?.activateStatue(objectiveId);
        else this.levelBuilder?.activateRescueCage(objectiveId);
        const progress = this.statueProgress.snapshot;
        this.gameRegistry.events.emit('statuesChanged', progress);
        this.refreshBlockedGoalRequirements();
        continue;
      }
      if (event.type === 'ROCKET_BUTTON_PRESSED') {
        if (this.gameRegistry.flow.state !== 'PLAYING' || !this.level || !this.levelBuilder) continue;
        const rocket = (this.level.rockets ?? []).find((item) => item.id === event.rocketId);
        if (!rocket || this.rocketProgress.isLaunched(rocket.id)) continue;
        const remainingHelium = getRemainingHeliumAfterRocketLaunch(
          this.collectedHelium,
          rocket.requiredHelium,
        );
        if (remainingHelium === null) {
          this.levelBuilder.denyRocketButton(rocket.id);
          this.effects.rocketNeedsHelium(
            event.position.x,
            event.position.y,
            this.collectedHelium,
            rocket.requiredHelium,
            rocket.insufficientHeliumMessage,
          );
          continue;
        }
        if (!this.rocketProgress.launch(rocket.id)) continue;
        this.collectedHelium = remainingHelium;
        this.effects.rocketHeliumConsumed(event.position.x, event.position.y, rocket.requiredHelium);
        this.gameRegistry.events.emit('resourcesChanged', {
          likes: this.collectedLikes,
          helium: this.collectedHelium,
        });
        this.levelBuilder.launchRocket(rocket.id);
        this.gameRegistry.events.emit('rocketsChanged', this.rocketProgress.snapshot);
        this.refreshBlockedGoalRequirements();
        continue;
      }
      if (event.type === 'COLLECTIBLE_GHOSTED') {
        const state = this.gameRegistry.flow.state;
        if ((state !== 'PLAYING' && state !== 'RESPAWNING' && state !== 'LEVEL_COMPLETE') || !this.levelBuilder) continue;
        let hasPendingLikeReservation = false;
        const onArrive = () => {
          if (event.collectibleType === 'like') {
            this.collectedLikes += 1;
            if (hasPendingLikeReservation) this.pendingCollectedLikes = Math.max(0, this.pendingCollectedLikes - 1);
          } else this.collectedHelium += 1;
          this.gameRegistry.events.emit('resourcesChanged', {
            likes: this.collectedLikes,
            helium: this.collectedHelium,
          });
          // A collectible can finish its HUD flight after the goal transition.
          // Refresh the saved Like record so that the final pickup is not lost.
          const completedLevel = this.level;
          if (state === 'LEVEL_COMPLETE' && event.collectibleType === 'like' && completedLevel
            && this.campaignCatalog?.levels.some((item) => item.id === completedLevel.id)) {
            this.progress.markLevelCompleted(
              completedLevel.id,
              this.clock.nowMs - this.levelStartedAtMs,
              this.collectedLikes,
            );
          }
        };
        // Reserve Likes as soon as the collectible has been ghosted. Its HUD
        // counter still increments when the flight animation arrives, but a
        // goal reached during that animation must save the full collected total.
        if (event.collectibleType === 'like' && state !== 'LEVEL_COMPLETE') {
          this.pendingCollectedLikes += 1;
          hasPendingLikeReservation = true;
        }
        // A goal can complete the level during the same physics tick. The HUD
        // is hidden in that state, so credit the resource immediately instead
        // of animating toward a counter that is no longer visible.
        if (state === 'LEVEL_COMPLETE') onArrive();
        else this.levelBuilder.startCollectibleFlight(
          event.collectibleId,
          event.position,
          event.angle,
          this.getResourceCounterTarget(event.collectibleType),
          onArrive,
        );
        continue;
      }
      if (event.type === 'SPIKE_ENTITY_HIT') {
        if (event.entityKind === 'player') {
          if (this.gameRegistry.flow.state === 'PLAYING') {
            this.effects.spikeSoul(event.position.x, event.position.y);
            this.die(`spikes:${event.spikeId}`);
          }
        } else {
          this.effects.spikeSoul(event.position.x, event.position.y);
          this.physicsWorld.removeEnemyAfterSpikeHit(event.entityKind, event.entityId);
        }
        continue;
      }
      if (event.type === 'BOMB_EXPLODED') {
        if (this.gameRegistry.flow.state === 'PLAYING') {
          this.effects.bombExplosion(event.position.x, event.position.y, event.radius, event.explosionEnergy);
          for (const terrainId of event.breakableIds) {
            const broken = this.levelBuilder?.breakSolid(terrainId) ?? [];
            for (const solid of broken) this.effects.glassShatter(solid);
          }
        }
        continue;
      }
      if (event.type === 'RADIATION_ENEMY_EXPLODED') {
        if (this.gameRegistry.flow.state === 'PLAYING') {
          this.effects.bombExplosion(event.position.x, event.position.y, event.radius, event.explosionEnergy);
          for (const terrainId of event.breakableIds) {
            const broken = this.levelBuilder?.breakSolid(terrainId) ?? [];
            for (const solid of broken) this.effects.glassShatter(solid);
          }
        }
        continue;
      }
      if (event.type === 'RADIATION_FRAGMENT_EXPLODED') {
        if (this.gameRegistry.flow.state === 'PLAYING') {
          this.effects.radiationFragmentExplosion(event.position.x, event.position.y);
        }
        continue;
      }
      if (event.type === 'ROLLING_OBJECT_BREAKABLE_IMPACT') {
        if (this.gameRegistry.flow.state !== 'PLAYING' || !this.levelBuilder) continue;
        const breakable = this.levelBuilder.getBreakable(event.terrainId);
        if (!breakable || event.impactEnergy < breakable.breakable.thresholdEnergy) continue;
        const broken = this.levelBuilder.breakSolid(event.terrainId);
        for (const solid of broken) this.effects.glassShatter(solid);
        continue;
      }
      if (event.type === 'BALL_SPRING_IMPACT') {
        if (this.gameRegistry.flow.state === 'PLAYING') {
          this.ballVisual?.impact(Math.max(event.impactSpeed, event.impulse));
          this.effects.springImpact(event.contactPoint.x, event.contactPoint.y, event.normal, event.impulse);
        }
        continue;
      }
      if (event.type === 'BALL_MOVABLE_IMPACT') {
        if (this.gameRegistry.flow.state === 'PLAYING') this.ballVisual?.impact(event.normalImpactSpeed);
        continue;
      }
      if (event.type === 'BALL_BOT_IMPACT') {
        if (this.gameRegistry.flow.state === 'PLAYING' && event.impactSpeed > 1) {
          this.ballVisual?.bump(event.impactSpeed);
        }
        continue;
      }
      if (event.type === 'BALL_ENEMY_IMPACT') {
        if (this.gameRegistry.flow.state === 'PLAYING' && event.impactSpeed > 1) {
          this.ballVisual?.bump(event.impactSpeed);
        }
        continue;
      }
      if (event.type === 'BALL_TERRAIN_IMPACT') {
        if (this.gameRegistry.flow.state !== 'PLAYING' || !this.ball || !this.levelBuilder) continue;
        this.ballVisual?.impact(event.impactSpeed);
        const breakable = this.levelBuilder.getBreakable(event.terrainId);
        if (!breakable) continue;
        const impactEnergy = calculateNormalImpactEnergy(event.impactSpeed, this.physicsConfig.ball.mass);
        if (impactEnergy < breakable.breakable.thresholdEnergy) continue;
        const broken = this.levelBuilder.breakSolid(event.terrainId);
        if (broken.length === 0) continue;
        const velocityRetention = breakable.breakable.velocityRetention ?? this.physicsConfig.breakableTerrain.velocityRetention;
        this.ball.breakThroughTerrain(
          event.incomingVelocity,
          event.normal,
          velocityRetention,
          this.physicsConfig.breakableTerrain.separationDistancePx,
        );
        for (const solid of broken) this.effects.glassShatter(solid);
        continue;
      }
      if (event.type === 'BALL_WALL_IMPACT') {
        if (this.gameRegistry.flow.state === 'PLAYING') this.ballVisual?.impact(event.impactSpeed);
        if (!event.breakable && this.gameRegistry.flow.state === 'PLAYING' && event.impactSpeed >= this.physicsConfig.wallBounce.minimumImpactSpeed) {
          this.effects.wallImpact(event.contactPoint.x, event.contactPoint.y, event.normal, event.impactSpeed);
        }
        continue;
      }
      if (event.type === 'BOT_ENTERED_TRIGGER') {
        if (this.gameRegistry.flow.state !== 'PLAYING' || !this.levelBuilder) continue;
        if (event.triggerType === 'partyPopper') {
          const popper = this.levelBuilder.collectPartyPopper(event.triggerId);
          if (!popper) continue;
          const launch = this.physicsWorld.applyBotPartyPopperImpulse(
            event.botId, popper.upwardLaunchSpeed, popper.forwardBoost,
          );
          if (!launch) continue;
          this.effects.partyPopperBurst(popper.x, popper.y + popper.radius * 0.35, popper.radius, popper.message);
          this.gameRegistry.events.emit('partyPopperTriggered', {
            id: popper.id,
            direction: launch.direction,
            speedBefore: launch.speedBefore,
            speedAfter: launch.speedAfter,
          });
          continue;
        }
        const pickup = this.levelBuilder.collectPoopPickup(event.triggerId);
        if (!pickup) continue;
        const boost = this.physicsWorld.applyBotSpeedSpinBoost(
          event.botId, pickup.speedBoostPercent, pickup.spinBoostPercent,
        );
        if (!boost) continue;
        this.effects.poopBoost(pickup.x, pickup.y, pickup.radius, pickup.message);
        this.gameRegistry.events.emit('pickupCollected', {
          id: pickup.id, type: 'poop', targetKind: 'bot', targetId: event.botId,
          speedBoostPercent: pickup.speedBoostPercent, spinBoostPercent: pickup.spinBoostPercent,
          speedBefore: boost.speedBefore, speedAfter: boost.speedAfter,
          spinBefore: boost.spinBefore, spinAfter: boost.spinAfter,
        });
        continue;
      }
      if (event.type !== 'BALL_ENTERED_TRIGGER' || this.gameRegistry.flow.state !== 'PLAYING') continue;
      if (event.triggerType === 'poop') {
        if (!this.ball || !this.levelBuilder) continue;
        const pickup = this.levelBuilder.collectPoopPickup(event.triggerId);
        if (!pickup) continue;
        const boost = this.ball.applySpeedSpinBoost(pickup.speedBoostPercent, pickup.spinBoostPercent);
        this.effects.poopBoost(pickup.x, pickup.y, pickup.radius, pickup.message);
        this.gameRegistry.events.emit('pickupCollected', {
          id: pickup.id, type: 'poop', targetKind: 'player', targetId: 'player',
          speedBoostPercent: pickup.speedBoostPercent, spinBoostPercent: pickup.spinBoostPercent,
          speedBefore: boost.speedBefore, speedAfter: boost.speedAfter,
          spinBefore: boost.spinBefore, spinAfter: boost.spinAfter,
        });
        continue;
      }
      if (event.triggerType === 'partyPopper') {
        if (!this.ball || !this.levelBuilder) continue;
        const popper = this.levelBuilder.collectPartyPopper(event.triggerId);
        if (!popper) continue;
        const launch = this.ball.applyPartyPopperImpulse(popper.upwardLaunchSpeed, popper.forwardBoost);
        this.ballVisual?.launch();
        this.effects.partyPopperBurst(popper.x, popper.y + popper.radius * 0.35, popper.radius, popper.message);
        this.emitBoostState();
        this.gameRegistry.events.emit('partyPopperTriggered', {
          id: popper.id,
          direction: launch.direction,
          speedBefore: launch.speedBefore,
          speedAfter: launch.speedAfter,
        });
        continue;
      }
      if (event.triggerType === 'hazard') this.die(`hazard:${event.triggerId}`);
      else if (event.triggerType === 'checkpoint' && this.checkpoint && this.level) {
        const trigger = this.level.triggers.find((item) => item.id === event.triggerId);
        if (trigger && trigger.respawnX !== undefined && trigger.respawnY !== undefined && this.checkpoint.activate(trigger.id, trigger.respawnX, trigger.respawnY)) {
          this.levelBuilder.activateCheckpoint(trigger.id);
          this.gameRegistry.events.emit('checkpoint', { id: trigger.id });
        }
      } else if (event.triggerType === 'goal') {
        const statueProgress = this.statueProgress.snapshot;
        const rocketProgress = this.rocketProgress.snapshot;
        if (!statueProgress.complete || !rocketProgress.complete) {
          this.blockedGoalIds.add(event.triggerId);
          this.levelBuilder?.setGoalRequirement(event.triggerId, statueProgress.remaining, rocketProgress.remaining);
          this.gameRegistry.events.emit('goalBlocked', statueProgress);
          continue;
        }
        this.levelBuilder?.activateGoal(event.triggerId);
        this.completeLevel();
      }
    }
  }

  /** Keeps every portal's locked state in sync with both level objectives. */
  private refreshBlockedGoalRequirements(): void {
    if (!this.level || !this.levelBuilder || this.blockedGoalIds.size === 0) return;
    const statues = this.statueProgress.snapshot;
    const rockets = this.rocketProgress.snapshot;
    if (statues.complete && rockets.complete) {
      for (const goalId of this.blockedGoalIds) this.levelBuilder.clearGoalRequirement(goalId);
      this.blockedGoalIds.clear();
      this.gameRegistry.events.emit('goalBlocked', statues);
      return;
    }
    for (const goalId of this.blockedGoalIds) {
      this.levelBuilder.setGoalRequirement(goalId, statues.remaining, rockets.remaining);
    }
  }

  private getResourceCounterTarget(type: 'like' | 'heliumBalloon'): { x: number; y: number } {
    const resourceName = type === 'like' ? 'likes' : 'helium';
    const counter = document.querySelector<HTMLElement>(`[data-resource-counter="${resourceName}"]`);
    const canvasRect = this.game.canvas.getBoundingClientRect();
    const counterRect = counter?.getBoundingClientRect();
    if (!counterRect || counterRect.width <= 0 || counterRect.height <= 0) {
      return { x: 120, y: 28 };
    }
    // Convert CSS pixels to Phaser's logical canvas coordinates. RESIZE mode
    // normally makes these values equal, but this also handles a scaled canvas.
    const scaleX = this.scale.width / Math.max(1, canvasRect.width);
    const scaleY = this.scale.height / Math.max(1, canvasRect.height);
    return {
      x: (counterRect.left + counterRect.width / 2 - canvasRect.left) * scaleX,
      y: (counterRect.top + counterRect.height / 2 - canvasRect.top) * scaleY,
    };
  }

  private clearCurrentLevel(): void {
    this.inputManager?.clear();
    this.inputQueue.clear();
    this.accumulator = 0;
    this.playerSpawnRenderer?.cancel();
    this.physicsEvents = [];
    this.respawn.reset();
    this.completion.reset();

    this.ball?.dispose();
    this.ball = null;
    this.ballRenderer?.destroy();
    this.ballRenderer = null;
    this.ballVisual = null;

    this.physicsWorld?.removeLevelBodies();
    this.levelBuilder?.clear();
    this.effects?.clear();
    this.level = null;
    this.checkpoint = null;
    this.clock.reset();
    this.currentLevelId = GAME_DEFAULTS.initialLevelId;
    this.statueProgress = new StatueProgress();
    this.rocketProgress = new RocketProgress();
    this.collectedLikes = 0;
    this.pendingCollectedLikes = 0;
    this.collectedHelium = 0;
    this.blockedGoalIds.clear();
    this.lastBoostIndicator = '';
    this.lastSubsteps = 0;

    this.cameras.main.stopFollow();
    this.cameras.main.setScroll(0, 0);
    this.cameras.main.setBounds(0, 0, Math.max(1, this.scale.width), Math.max(1, this.scale.height));
    this.cameras.main.setBackgroundColor(GAME_DEFAULTS.backgroundColor);
    this.debugRenderer?.setVisible(false);
  }

  private die(reason: string): void {
    if (this.gameRegistry.flow.state !== 'PLAYING' || !this.ball || !this.checkpoint) return;
    this.gameRegistry.flow.transition('RESPAWNING');
    this.inputManager.clear();
    this.inputQueue.clear();
    this.respawn.start(this.checkpoint.getRespawnPoint());
    this.ballRenderer?.setVisible(false);
    this.gameRegistry.events.emit('died', { reason });
  }

  private completeLevel(): void {
    if (this.gameRegistry.flow.state !== 'PLAYING' || !this.level) return;
    const statueProgress = this.statueProgress.snapshot;
    const rocketProgress = this.rocketProgress.snapshot;
    if (!statueProgress.complete || !rocketProgress.complete) {
      const goal = this.level.triggers.find((trigger) => trigger.type === 'goal');
      if (goal) {
        this.blockedGoalIds.add(goal.id);
        this.levelBuilder?.setGoalRequirement(goal.id, statueProgress.remaining, rocketProgress.remaining);
      }
      this.gameRegistry.events.emit('goalBlocked', statueProgress);
      return;
    }
    if (!this.completion.complete()) return;
    this.gameRegistry.flow.transition('LEVEL_COMPLETE');
    const elapsed = this.clock.nowMs - this.levelStartedAtMs;
    const campaignEntry = this.campaignCatalog?.levels.find((item) => item.id === this.level!.id);
    const progression = this.campaignCatalog ? new CampaignProgression(this.campaignCatalog.levels) : null;
    const next = progression?.next(this.currentLevelId) ?? null;
    const isCampaignLevel = Boolean(campaignEntry);
    if (isCampaignLevel) this.progress.markLevelCompleted(this.level.id, elapsed, this.collectedLikes + this.pendingCollectedLikes);
    const currentChapter = campaignEntry?.chapterId;
    const chapter = currentChapter
      ? this.campaignCatalog?.chapters.find((item) => item.id === currentChapter)
      : undefined;
    const chapterComplete = Boolean(isCampaignLevel && (!next || next.chapterId !== currentChapter));
    const nextChapter = chapterComplete && chapter
      ? this.campaignCatalog?.chapters.find((item) => item.order === chapter.order + 1)
      : undefined;
    this.gameRegistry.events.emit('completed', {
      id: this.level.id,
      title: this.level.title,
      hasNext: Boolean(next),
      chapterComplete,
      ...(chapter ? { chapterTitle: chapter.title, chapterOrder: chapter.order } : {}),
      ...(nextChapter ? { nextChapterTitle: nextChapter.title, nextChapterOrder: nextChapter.order } : {}),
    });
    this.inputManager.clear();
    this.inputQueue.clear();
  }

  private handleShortcut(shortcut: KeyboardShortcut): void {
    if (this.menuOverlayActive) return;
    if (shortcut === 'pause') this.togglePause();
    else if (shortcut === 'restart') void this.restartLevel();
    else this.toggleDebug();
  }

  private shutdown(): void {
    this.inputManager?.dispose();
    this.ball?.dispose();
    this.ballRenderer?.destroy();
    this.levelBuilder?.destroy();
    this.playerSpawnRenderer?.destroy();
    this.playerSpawnRenderer = null;
    this.physicsWorld?.dispose();
  }
}
