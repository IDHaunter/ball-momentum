import type Phaser from 'phaser';
import { createGame } from './createGame';
import { GameRegistry } from './GameRegistry';
import { MainMenu } from '../ui/MainMenu';
import { GameHud } from '../ui/GameHud';
import { PauseMenu } from '../ui/PauseMenu';
import { LevelCompletePanel } from '../ui/LevelCompletePanel';
import { SettingsPanel } from '../ui/SettingsPanel';
import { SettingsNavigation, type SettingsOrigin } from '../ui/SettingsNavigation';
import { ExitConfirmationPanel } from '../ui/ExitConfirmationPanel';
import { DeveloperPanel } from '../ui/DeveloperPanel';
import { LocalStorageProgressRepository } from '../platform/Storage/LocalStorageProgressRepository';
import { BrowserLifecycleAdapter } from '../platform/BrowserLifecycleAdapter';
import { CampaignCatalogRepository } from '../campaign/CampaignCatalogRepository';
import { CampaignProgression } from '../campaign/CampaignProgression';
import { NarrativeRepository } from '../campaign/NarrativeRepository';
import type { CampaignCatalog, CampaignLevel } from '../campaign/CampaignTypes';
import { CampaignSelectionPanel } from '../ui/CampaignSelectionPanel';
import { NarrativeViewerPanel } from '../ui/NarrativeViewerPanel';

export class GameApplication {
  private readonly game: Phaser.Game;
  private readonly registry: GameRegistry;
  private readonly menu: MainMenu;
  private readonly campaignPanel: CampaignSelectionPanel;
  private readonly narrativePanel: NarrativeViewerPanel;
  private readonly hud: GameHud;
  private readonly pause: PauseMenu;
  private readonly complete: LevelCompletePanel;
  private readonly settings: SettingsPanel;
  private readonly exitConfirmation: ExitConfirmationPanel;
  private readonly settingsNavigation = new SettingsNavigation();
  private exitConfirmationReturnTarget: 'pause' | 'complete' = 'pause';
  private readonly developer: DeveloperPanel;
  private readonly progress = new LocalStorageProgressRepository();
  private readonly catalogRepository = new CampaignCatalogRepository();
  private readonly narrativeRepository = new NarrativeRepository();
  private campaignCatalog: CampaignCatalog | null = null;
  private readonly lifecycle = new BrowserLifecycleAdapter();
  private readonly unsubscribers: Array<() => void> = [];
  private autoPaused = false;
  private menuOverlayActive = false;
  private debugPanelEnabled = false;

  constructor(gameContainer: HTMLElement, uiRoot: HTMLElement) {
    const created = createGame(gameContainer);
    this.game = created.game;
    this.registry = created.registry;
    document.documentElement.dataset.reducedMotion = String(this.progress.getPreferences().reducedMotion);

    this.menu = new MainMenu(uiRoot, {
      start: () => void this.openCampaign(),
      story: () => void this.openGlobalStory(() => this.menu.show()),
      sandbox: () => void this.registry.gameplayScene?.startLevel('physics-sandbox'),
      settings: () => this.openSettings('main-menu'),
    });
    this.campaignPanel = new CampaignSelectionPanel(uiRoot, {
      back: () => { this.campaignPanel.hide(); this.menu.show(); },
      play: (level) => void this.startCampaignLevel(level),
      story: (level) => void this.openLevelStory(level, false),
    });
    this.narrativePanel = new NarrativeViewerPanel(uiRoot);
    this.hud = new GameHud(uiRoot, {
      pause: () => this.registry.gameplayScene?.pauseGame(),
      restart: () => void this.registry.gameplayScene?.restartLevel(),
    });
    this.pause = new PauseMenu(uiRoot, {
      resume: () => this.registry.gameplayScene?.resumeGame(),
      restart: () => void this.registry.gameplayScene?.restartLevel(),
      story: () => void this.openCurrentLevelStoryFromPause(),
      settings: () => this.openSettings('pause'),
      menu: () => this.requestMainMenu(),
    });
    this.complete = new LevelCompletePanel(uiRoot, {
      replay: () => void this.registry.gameplayScene?.restartLevel(),
      next: () => void this.playNextCampaignLevel(),
      levels: () => this.returnToLevelSelection(),
      settings: () => this.openSettings('complete'),
      menu: () => this.requestMainMenu(),
    });
    this.settings = new SettingsPanel(uiRoot, {
      initial: this.progress.getPreferences(),
      save: (value) => {
        this.progress.savePreferences(value);
        document.documentElement.dataset.reducedMotion = String(value.reducedMotion);
        this.registry.gameplayScene?.setBallSkin(value.ballSkin);
        this.registry.gameplayScene?.setReducedMotion(value.reducedMotion);
      },
      close: () => this.closeSettings(),
    });
    this.exitConfirmation = new ExitConfirmationPanel(uiRoot, {
      confirm: () => {
        this.exitConfirmation.hide();
        this.menuOverlayActive = false;
        this.registry.gameplayScene?.setMenuOverlayActive(false);
        this.registry.gameplayScene?.returnToMenu();
      },
      cancel: () => {
        this.exitConfirmation.hide();
        this.menuOverlayActive = false;
        this.registry.gameplayScene?.setMenuOverlayActive(false);
        this.restoreExitConfirmationOrigin();
      },
    });
    this.developer = new DeveloperPanel(uiRoot, {
      change: (path, value) => this.registry.gameplayScene?.applyDebugSetting(path, value),
      reset: () => this.resetPhysicsDefaults(),
      close: () => this.developer.hide(),
      getConfig: () => this.registry.gameplayScene?.physicsSettings ?? this.defaultPhysicsFallback(),
    });

    this.unsubscribers.push(
      this.registry.events.on('stateChanged', ({ state }) => this.renderState(state)),
      this.registry.events.on('levelLoaded', ({ id, title }) => {
        this.hud.setTitle(title);
        this.hud.setElapsedTime(0);
        this.hud.clearGoalBlocked();
        this.hideError();
        this.pause.setStoryAvailable(Boolean(this.campaignCatalog?.levels.find((level) => level.id === id)?.narrativeFile));
      }),
      this.registry.events.on('completed', ({ id, title, hasNext, chapterComplete, chapterTitle, chapterOrder, nextChapterTitle, nextChapterOrder }) => {
        this.complete.setTitle(title);
        this.complete.setNextAvailable(hasNext);
        this.complete.setSandboxCompletion(id === 'physics-sandbox');
        this.complete.setChapterComplete(chapterComplete, chapterTitle, chapterOrder, nextChapterTitle, nextChapterOrder);
        this.campaignPanel.refresh(this.progress.getCampaignProgress());
      }),
      this.registry.events.on('levelTimerChanged', ({ elapsedMs }) => this.hud.setElapsedTime(elapsedMs)),
      this.registry.events.on('boostChanged', ({ available, used }) => this.hud.setBoost(available, used)),
      this.registry.events.on('statuesChanged', (progress) => this.hud.setStatueProgress(progress)),
      this.registry.events.on('rocketsChanged', (progress) => this.hud.setRocketProgress(progress)),
      this.registry.events.on('resourcesChanged', (progress) => this.hud.setResources(progress)),
      this.registry.events.on('goalBlocked', (progress) => this.hud.showGoalBlocked(progress)),
      this.registry.events.on('debugChanged', ({ enabled }) => {
        this.debugPanelEnabled = enabled;
        if (enabled && !this.menuOverlayActive) {
          this.developer.setValues(this.registry.gameplayScene?.physicsSettings ?? this.defaultPhysicsFallback());
          this.developer.show();
        } else this.developer.hide();
      }),
      this.registry.events.on('error', ({ message }) => this.showError(message)),
    );
    this.lifecycle.onPause(() => {
      if (this.registry.flow.state === 'PLAYING') {
        this.autoPaused = true;
        this.registry.gameplayScene?.pauseGame();
      }
    });
    this.lifecycle.onResume(() => {
      if (this.autoPaused && this.registry.flow.state === 'PAUSED') {
        const scene = this.registry.gameplayScene;
        this.autoPaused = false;
        if (!scene?.isMenuOverlayActive) scene?.resumeGame();
      }
    });
    this.renderState('MAIN_MENU');
    if (new URLSearchParams(window.location.search).get('debug') === '1') {
      this.debugPanelEnabled = true;
      this.developer.setValues(this.registry.gameplayScene?.physicsSettings ?? this.defaultPhysicsFallback());
      this.developer.show();
    }
  }

  destroy(): void {
    for (const unsubscribe of this.unsubscribers) unsubscribe();
    this.lifecycle.dispose();
    this.game.destroy(true);
  }

  private renderState(state: string): void {
    this.menu.hide();
    this.campaignPanel.hide();
    this.narrativePanel.hide();
    this.hud.hide();
    this.pause.hide();
    this.complete.hide();
    this.settings.hide();
    this.exitConfirmation.hide();
    this.menuOverlayActive = false;
    this.registry.gameplayScene?.setMenuOverlayActive(false);

    if (state === 'MAIN_MENU') {
      this.menu.show();
      this.developer.hide();
    } else {
      if (state === 'PLAYING' || state === 'PAUSED' || state === 'RESPAWNING') this.hud.show();
      if (this.debugPanelEnabled) {
        this.developer.setValues(this.registry.gameplayScene?.physicsSettings ?? this.defaultPhysicsFallback());
        this.developer.show();
      } else this.developer.hide();
    }
    if (state === 'PAUSED') this.pause.show();
    if (state === 'LEVEL_COMPLETE') this.complete.show();
  }

  private async openCampaign(): Promise<void> {
    this.menu.hide();
    this.campaignPanel.hide();
    this.narrativePanel.hide();
    try {
      this.campaignCatalog = await this.catalogRepository.load(true);
      this.registry.gameplayScene?.configureCampaignCatalog(this.campaignCatalog);
    } catch (error) {
      this.showError(error instanceof Error ? error.message : String(error));
      this.menu.show();
      return;
    }

    // Narrative is optional content. A missing or malformed intro must never
    // prevent the player from opening the campaign and starting a level.
    if (!this.progress.hasSeenNarrative('level-000')) {
      try {
        const intro = await this.narrativeRepository.load('level-000.json');
        if (intro) {
          this.narrativePanel.show(intro, {
            onClose: () => {
              this.progress.markNarrativeSeen(intro.id);
              this.showCampaign();
            },
          });
          return;
        }
      } catch (error) {
        this.showError(error instanceof Error ? error.message : String(error));
      }
    }
    this.showCampaign();
  }

  private showCampaign(): void {
    if (!this.campaignCatalog) return;
    this.menu.hide();
    this.complete.hide();
    this.pause.hide();
    this.hud.hide();
    this.narrativePanel.hide();
    this.campaignPanel.show(this.campaignCatalog, this.progress.getCampaignProgress());
  }

  private async playNextCampaignLevel(): Promise<void> {
    const currentId = this.registry.gameplayScene?.activeLevelId;
    if (!currentId) return;
    if (currentId === 'physics-sandbox') {
      this.registry.gameplayScene?.returnToMenu();
      return;
    }
    if (!this.campaignCatalog) {
      await this.openCampaign();
      return;
    }
    const next = new CampaignProgression(this.campaignCatalog.levels).next(currentId);
    if (next) await this.startCampaignLevel(next);
    else this.returnToCampaignSelection();
  }

  private async openGlobalStory(onClose: () => void): Promise<void> {
    this.menu.hide();
    try {
      const story = await this.narrativeRepository.load('level-000.json');
      if (!story) { onClose(); return; }
      this.narrativePanel.show(story, {
        onClose: () => {
          this.progress.markNarrativeSeen(story.id);
          onClose();
        },
      });
    } catch (error) {
      this.showError(error instanceof Error ? error.message : String(error));
      onClose();
    }
  }

  private async startCampaignLevel(level: CampaignLevel): Promise<void> {
    if (!this.campaignCatalog) return;
    const progression = new CampaignProgression(this.campaignCatalog.levels);
    if (!progression.isUnlocked(level.id, this.progress.getCompletedLevelIds())) return;
    if (level.narrativeFile && !this.progress.hasSeenNarrative(level.id)) {
      await this.openLevelStory(level, true);
      return;
    }
    this.campaignPanel.hide();
    this.narrativePanel.hide();
    this.registry.gameplayScene?.configureCampaignCatalog(this.campaignCatalog);
    await this.registry.gameplayScene?.startLevel(level.id);
  }

  private async openLevelStory(level: CampaignLevel, allowPlay: boolean): Promise<void> {
    if (!level.narrativeFile) return;
    this.campaignPanel.hide();
    try {
      const story = await this.narrativeRepository.load(level.narrativeFile);
      if (!story) {
        if (allowPlay) await this.startCampaignLevel({ ...level, narrativeFile: undefined });
        else this.showCampaign();
        return;
      }
      this.narrativePanel.show(story, {
        primaryLabel: 'Play level',
        onPlay: () => {
          this.progress.markNarrativeSeen(story.id);
          this.registry.gameplayScene?.configureCampaignCatalog(this.campaignCatalog!);
          void this.registry.gameplayScene?.startLevel(level.id);
        },
        onClose: () => {
          this.progress.markNarrativeSeen(story.id);
          this.showCampaign();
        },
      });
    } catch (error) {
      this.showError(error instanceof Error ? error.message : String(error));
      if (allowPlay) await this.startCampaignLevel({ ...level, narrativeFile: undefined });
      else this.showCampaign();
    }
  }

  private async openCurrentLevelStoryFromPause(): Promise<void> {
    const id = this.registry.gameplayScene?.activeLevelId;
    const level = this.campaignCatalog?.levels.find((item) => item.id === id);
    if (!level?.narrativeFile) return;
    this.pause.hide();
    this.menuOverlayActive = true;
    this.registry.gameplayScene?.setMenuOverlayActive(true);
    try {
      const story = await this.narrativeRepository.load(level.narrativeFile);
      if (!story) {
        this.menuOverlayActive = false;
        this.registry.gameplayScene?.setMenuOverlayActive(false);
        this.pause.show();
        return;
      }
      this.narrativePanel.show(story, {
        primaryLabel: 'Continue',
        onClose: () => {
          this.progress.markNarrativeSeen(story.id);
          this.narrativePanel.hide();
          this.menuOverlayActive = false;
          this.registry.gameplayScene?.setMenuOverlayActive(false);
          this.pause.show();
        },
      });
    } catch (error) {
      this.showError(error instanceof Error ? error.message : String(error));
      this.menuOverlayActive = false;
      this.registry.gameplayScene?.setMenuOverlayActive(false);
      this.pause.show();
    }
  }

  private returnToLevelSelection(): void {
    if (this.registry.gameplayScene?.activeLevelId === 'physics-sandbox') {
      this.registry.gameplayScene.returnToMenu();
      return;
    }
    this.returnToCampaignSelection();
  }

  private returnToCampaignSelection(): void {
    this.registry.gameplayScene?.returnToMenu();
    if (this.campaignCatalog) this.showCampaign();
    else void this.openCampaign();
  }

  private openSettings(origin: SettingsOrigin): void {
    this.settingsNavigation.openFrom(origin);
    this.menuOverlayActive = true;
    this.developer.hide();
    this.menu.hide();
    this.campaignPanel.hide();
    this.narrativePanel.hide();
    this.hud.hide();
    this.pause.hide();
    this.complete.hide();
    this.registry.gameplayScene?.setMenuOverlayActive(true);
    this.settings.show();
  }

  private closeSettings(): void {
    this.settings.hide();
    this.menuOverlayActive = false;
    this.registry.gameplayScene?.setMenuOverlayActive(false);
    if (this.debugPanelEnabled) this.developer.show();
    const origin = this.settingsNavigation.closeTo();
    if (origin === 'main-menu') this.menu.show();
    else if (origin === 'pause') {
      this.hud.show();
      this.pause.show();
    } else this.complete.show();
  }

  private requestMainMenu(): void {
    this.menuOverlayActive = true;
    this.developer.hide();
    this.exitConfirmationReturnTarget = this.registry.flow.state === 'LEVEL_COMPLETE' ? 'complete' : 'pause';
    this.hud.hide();
    this.pause.hide();
    this.complete.hide();
    this.registry.gameplayScene?.setMenuOverlayActive(true);
    this.exitConfirmation.show();
  }

  private restoreExitConfirmationOrigin(): void {
    if (this.debugPanelEnabled) this.developer.show();
    if (this.exitConfirmationReturnTarget === 'pause') {
      this.hud.show();
      this.pause.show();
    } else {
      this.complete.show();
    }
  }

  private hideError(): void {
    const banner = document.getElementById('error-banner');
    if (!banner) return;
    banner.textContent = '';
    banner.hidden = true;
  }

  private showError(message: string): void {
    const banner = document.getElementById('error-banner');
    if (!banner) return;
    banner.textContent = message;
    banner.hidden = false;
  }

  private resetPhysicsDefaults(): void {
    const scene = this.registry.gameplayScene;
    if (!scene) return;
    const defaults = this.defaultPhysicsFallback();
    const paths = [
      'world.gravityY', 'world.gravityScale',
      'horizontalControl.minVelocityDelta', 'horizontalControl.maxVelocityDelta',
      'horizontalControl.maxHorizontalSpeed',
      'drag.groundHorizontalDragPerSecond', 'drag.airHorizontalDragPerSecond',
      'jump.baseVelocity', 'airBoost.velocityDelta', 'airBoost.sweetSpotAfterTakeoffMs',
      'ball.radiusPx',
      'wallBounce.restitution', 'wallBounce.tangentRetention', 'wallBounce.minimumImpactSpeed',
      'wallBounce.separationDistancePx', 'wallBounce.spinRetention',
      'landingBounce.restitution', 'landingBounce.tangentRetention', 'landingBounce.minimumImpactSpeed',
      'landingBounce.minimumOutgoingSpeed', 'landingBounce.maxBounces', 'landingBounce.separationDistancePx',
      'breakableTerrain.velocityRetention', 'breakableTerrain.separationDistancePx',
      'springSurface.tangentRetention', 'springSurface.separationDistancePx',
    ];
    for (const path of paths) {
      const [section, property] = path.split('.') as [keyof typeof defaults, string];
      scene.applyDebugSetting(path, (defaults[section] as unknown as Record<string, number>)[property]);
    }
    this.developer.setValues(scene.physicsSettings);
  }

  private defaultPhysicsFallback() {
    return {
      timestep: { hz: 60, maxFrameDeltaMs: 100, maxSubStepsPerFrame: 5 },
      world: { gravityX: 0, gravityY: 1, gravityScale: 0.001, timeScale: 1 },
      ball: { radiusPx: 18, mass: 1, restitution: 0.05, friction: 0.8, frictionStatic: 0.8, frictionAir: 0, fixedRotation: false },
      horizontalControl: { minVelocityDelta: 65, maxVelocityDelta: 180, maxHorizontalSpeed: 840, airControlMultiplier: 0.75, actionCooldownMs: 70 },
      drag: { groundHorizontalDragPerSecond: 0.85, airHorizontalDragPerSecond: 0.1 },
      jump: { baseVelocity: 540, minStrengthMultiplier: 0.85, maxStrengthMultiplier: 1.15, coyoteTimeMs: 100, bufferTimeMs: 120, anticipationMs: 60 },
      airBoost: { velocityDelta: 210, minStrengthMultiplier: 0.8, maxStrengthMultiplier: 1.2, earliestAfterTakeoffMs: 60, latestAfterTakeoffMs: 1000, sweetSpotAfterTakeoffMs: 440, sweetSpotToleranceMs: 180, edgeTimingMultiplier: 0.65, maxUpwardSpeed: 900 },
      limits: { maxHorizontalSpeed: 840, maxUpwardSpeed: 900, maxDownwardSpeed: 1100 },
      groundContact: { maxGroundAngleDegrees: 85, supportGraceMs: 35 },
      wallBounce: { restitution: 0.86, tangentRetention: 0.98, spinRetention: 0.85, minimumImpactSpeed: 10, separationDistancePx: 3 },
      landingBounce: { restitution: 0.52, tangentRetention: 0.96, minimumImpactSpeed: 45, minimumOutgoingSpeed: 35, maxBounces: 3, separationDistancePx: 1.5 },
      breakableTerrain: { velocityRetention: 0.72, separationDistancePx: 5 },
      springSurface: { tangentRetention: 0.98, separationDistancePx: 3 },
    };
  }
}
