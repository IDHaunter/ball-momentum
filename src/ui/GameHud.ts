import { createButton, createElement, createPanel } from './DomUtils';

export class GameHud {
  private readonly panel: HTMLElement;
  private readonly title: HTMLElement;
  private readonly boost: HTMLElement;
  private readonly statues: HTMLElement;
  private readonly statueCount: HTMLElement;
  private readonly likes: HTMLElement;
  private readonly helium: HTMLElement;
  private readonly goalRequirement: HTMLElement;
  constructor(root: HTMLElement, callbacks: { pause(): void; restart(): void }) {
    this.panel = createPanel(root, 'game-hud');
    const left = createElement('div', 'hud-left');
    this.title = createElement('strong', 'hud-level-title', 'Ball Momentum');
    this.boost = createElement('span', 'boost-indicator', 'BOOST READY');
    this.statues = createElement('span', 'statue-indicator');
    this.statues.setAttribute('aria-label', 'Activated statues progress');
    this.statues.title = 'Activated statues';
    const statueIcon = createElement('span', 'statue-indicator-icon', '🗽');
    statueIcon.setAttribute('aria-hidden', 'true');
    this.statueCount = createElement('span', 'statue-indicator-count', '0 / 0');
    this.statues.append(statueIcon, this.statueCount);
    this.likes = createElement('span', 'resource-indicator like-resource-indicator', '👍 0');
    this.likes.dataset.resourceCounter = 'likes';
    this.likes.setAttribute('aria-label', 'Collected likes');
    this.helium = createElement('span', 'resource-indicator helium-resource-indicator', '🎈 He 0');
    this.helium.dataset.resourceCounter = 'helium';
    this.helium.setAttribute('aria-label', 'Collected helium balloons');
    left.append(this.title, this.boost, this.statues, this.likes, this.helium);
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
  setBoost(available: boolean, used: boolean): void {
    this.boost.textContent = available ? 'BOOST READY' : used ? 'BOOST USED' : 'BOOST LOCKED';
    this.boost.classList.toggle('is-ready', available);
  }
  setStatueProgress(progress: { completed: number; total: number; remaining: number; complete: boolean }): void {
    this.statues.hidden = progress.total === 0;
    this.statueCount.textContent = `${progress.completed} / ${progress.total}`;
    this.statues.classList.toggle('is-complete', progress.complete && progress.total > 0);
    if (progress.complete) this.goalRequirement.hidden = true;
    else if (!this.goalRequirement.hidden) {
      this.goalRequirement.textContent = `PORTAL LOCKED · ACTIVATE ALL STATUES (${progress.remaining} LEFT)`;
    }
  }
  setResources(progress: { likes: number; helium: number }): void {
    this.likes.textContent = `👍 ${progress.likes}`;
    this.helium.textContent = `🎈 He ${progress.helium}`;
  }
  clearGoalBlocked(): void { this.goalRequirement.hidden = true; }
  showGoalBlocked(progress: { completed: number; total: number; remaining: number }): void {
    if (progress.total === 0 || progress.remaining === 0) return;
    this.goalRequirement.textContent = `PORTAL LOCKED · ACTIVATE ALL STATUES (${progress.remaining} LEFT)`;
    this.goalRequirement.hidden = false;
  }
  show(): void { this.panel.hidden = false; }
  hide(): void { this.panel.hidden = true; }
}
