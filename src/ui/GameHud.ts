import { createButton, createElement, createPanel } from './DomUtils';

export class GameHud {
  private readonly panel: HTMLElement;
  private readonly title: HTMLElement;
  private readonly boost: HTMLElement;
  private readonly timer: HTMLElement;
  private readonly statues: HTMLElement;
  private readonly statueCount: HTMLElement;
  private readonly rockets: HTMLElement;
  private readonly rocketCount: HTMLElement;
  private rocketProgress = { completed: 0, total: 0, remaining: 0, complete: true };
  private remainingStatues = 0;
  private readonly likes: HTMLElement;
  private readonly helium: HTMLElement;
  private readonly goalRequirement: HTMLElement;
  constructor(root: HTMLElement, callbacks: { pause(): void; restart(): void }) {
    this.panel = createPanel(root, 'game-hud');
    const left = createElement('div', 'hud-left');
    this.title = createElement('strong', 'hud-level-title', 'Ball Momentum');
    this.boost = createElement('span', 'boost-indicator', 'BOOST READY');
    this.timer = createElement('span', 'hud-timer-indicator', '⏱ 0:00.0');
    this.timer.setAttribute('aria-label', 'Elapsed level time');
    this.statues = createElement('span', 'statue-indicator');
    this.statues.setAttribute('aria-label', 'Activated statues progress');
    this.statues.title = 'Activated statues';
    const statueIcon = createElement('span', 'statue-indicator-icon', '🗽');
    statueIcon.setAttribute('aria-hidden', 'true');
    this.statueCount = createElement('span', 'statue-indicator-count', '0 / 0');
    this.statues.append(statueIcon, this.statueCount);
    this.rockets = createElement('span', 'statue-indicator rocket-indicator');
    this.rockets.setAttribute('aria-label', 'Launched rockets progress');
    this.rockets.title = 'Launched rockets';
    const rocketIcon = createElement('span', 'statue-indicator-icon', '🚀');
    rocketIcon.setAttribute('aria-hidden', 'true');
    this.rocketCount = createElement('span', 'statue-indicator-count', '0 / 0');
    this.rockets.append(rocketIcon, this.rocketCount);
    this.likes = createElement('span', 'resource-indicator like-resource-indicator', '👍 0');
    this.likes.dataset.resourceCounter = 'likes';
    this.likes.setAttribute('aria-label', 'Collected likes');
    this.helium = createElement('span', 'resource-indicator helium-resource-indicator', '🎈 He 0');
    this.helium.dataset.resourceCounter = 'helium';
    this.helium.setAttribute('aria-label', 'Collected helium balloons');
    left.append(this.title, this.timer, this.boost, this.statues, this.rockets, this.likes, this.helium);
    const right = createElement('div', 'hud-actions');
    right.append(
      createButton('Restart', callbacks.restart, 'button button-small button-ghost'),
      createButton('Pause', callbacks.pause, 'button button-small button-secondary'),
    );
    this.goalRequirement = createElement('div', 'portal-requirement', '');
    this.goalRequirement.hidden = true;
    this.panel.append(left, right, this.goalRequirement);
    this.panel.hidden = true;
  }
  setTitle(title: string): void { this.title.textContent = title; }
  setElapsedTime(milliseconds: number): void {
    const safeMilliseconds = Number.isFinite(milliseconds) ? Math.max(0, Math.floor(milliseconds)) : 0;
    const tenths = Math.floor(safeMilliseconds / 100);
    const minutes = Math.floor(tenths / 600);
    const seconds = Math.floor(tenths / 10) % 60;
    const tenth = tenths % 10;
    this.timer.textContent = `⏱ ${minutes}:${String(seconds).padStart(2, '0')}.${tenth}`;
  }
  setBoost(available: boolean, used: boolean): void {
    this.boost.textContent = available ? 'BOOST READY' : used ? 'BOOST USED' : 'BOOST LOCKED';
    this.boost.classList.toggle('is-ready', available);
  }
  setStatueProgress(progress: { completed: number; total: number; remaining: number; complete: boolean }): void {
    this.remainingStatues = Math.max(0, Math.floor(progress.remaining));
    this.statues.hidden = progress.total === 0;
    this.statueCount.textContent = `${progress.completed} / ${progress.total}`;
    this.statues.classList.toggle('is-complete', progress.complete && progress.total > 0);
    if (!this.goalRequirement.hidden) this.refreshGoalRequirement();
  }
  setRocketProgress(progress: { completed: number; total: number; remaining: number; complete: boolean }): void {
    this.rocketProgress = { ...progress };
    this.rockets.hidden = progress.total === 0;
    this.rocketCount.textContent = `${progress.completed} / ${progress.total}`;
    this.rockets.classList.toggle('is-complete', progress.complete && progress.total > 0);
    if (!this.goalRequirement.hidden) this.refreshGoalRequirement();
  }
  setResources(progress: { likes: number; helium: number }): void {
    this.likes.textContent = `👍 ${progress.likes}`;
    this.helium.textContent = `🎈 He ${progress.helium}`;
  }
  clearGoalBlocked(): void { this.goalRequirement.hidden = true; }
  showGoalBlocked(progress: { completed: number; total: number; remaining: number }): void {
    this.remainingStatues = Math.max(0, Math.floor(progress.remaining));
    this.refreshGoalRequirement();
  }
  private refreshGoalRequirement(): void {
    const statueCount = this.remainingStatues;
    const requirements: string[] = [];
    if (statueCount > 0) requirements.push(`ACTIVATE ${statueCount} STATUE${statueCount === 1 ? '' : 'S'}`);
    if (this.rocketProgress.remaining > 0) {
      requirements.push(`LAUNCH ${this.rocketProgress.remaining} ROCKET${this.rocketProgress.remaining === 1 ? '' : 'S'}`);
    }
    if (requirements.length === 0) {
      this.goalRequirement.hidden = true;
      return;
    }
    this.goalRequirement.textContent = `PORTAL LOCKED · ${requirements.join(' · ')}`;
    this.goalRequirement.hidden = false;
  }
  show(): void { this.panel.hidden = false; }
  hide(): void { this.panel.hidden = true; }
}
