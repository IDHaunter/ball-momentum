import type { CampaignCatalog, CampaignLevel, CampaignProgressSnapshot } from '../campaign/CampaignTypes';
import { CampaignProgression } from '../campaign/CampaignProgression';
import { createButton, createElement, createPanel } from './DomUtils';

export interface CampaignSelectionCallbacks {
  back(): void;
  play(level: CampaignLevel): void;
  story(level: CampaignLevel): void;
}

function formatTime(milliseconds: number): string {
  const totalSeconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const tenths = Math.floor((milliseconds % 1000) / 100);
  return `${minutes}:${String(seconds).padStart(2, '0')}.${tenths}`;
}

export class CampaignSelectionPanel {
  private readonly panel: HTMLElement;
  private readonly body: HTMLElement;
  private readonly progressText: HTMLElement;
  private readonly progressFill: HTMLElement;
  private catalog: CampaignCatalog | null = null;
  private progress: CampaignProgressSnapshot = {
    completedLevelIds: [], bestTimes: {}, bestLikes: {}, lastPlayedLevelId: null, seenNarrativeIds: [],
  };

  constructor(root: HTMLElement, private readonly callbacks: CampaignSelectionCallbacks) {
    this.panel = createPanel(root, 'campaign-selection');
    const header = createElement('header', 'campaign-header');
    const headerMain = createElement('div', 'campaign-header-main');
    headerMain.append(
      createElement('p', 'eyebrow', 'CAMPAIGN MODE'),
      createElement('h2', 'panel-title', 'Choose your next adventure'),
      createElement('p', 'campaign-intro', 'Levels open one by one. You can replay any level you have already completed.'),
    );
    const back = createButton('Back to menu', callbacks.back, 'button button-ghost button-small');
    header.append(headerMain, back);
    const summary = createElement('div', 'campaign-progress-summary');
    this.progressText = createElement('strong', 'campaign-progress-text', '0 / 0 levels completed');
    const progressTrack = createElement('div', 'campaign-progress-track');
    this.progressFill = createElement('div', 'campaign-progress-fill');
    progressTrack.append(this.progressFill);
    summary.append(this.progressText, progressTrack);
    this.body = createElement('div', 'campaign-chapters');
    this.panel.append(header, summary, this.body);
    this.panel.hidden = true;
  }

  show(catalog: CampaignCatalog, progress: CampaignProgressSnapshot): void {
    this.catalog = catalog;
    this.progress = progress;
    this.render();
    this.panel.hidden = false;
  }

  refresh(progress: CampaignProgressSnapshot): void {
    this.progress = progress;
    if (!this.panel.hidden && this.catalog) this.render();
  }

  hide(): void { this.panel.hidden = true; }

  private render(): void {
    if (!this.catalog) return;
    const completed = this.progress.completedLevelIds.filter((id) => this.catalog!.levels.some((level) => level.id === id)).length;
    const total = this.catalog.levels.length;
    this.progressText.textContent = `${completed} / ${total} levels completed`;
    this.progressFill.style.width = `${total > 0 ? (completed / total) * 100 : 0}%`;
    this.body.replaceChildren();
    const progression = new CampaignProgression(this.catalog.levels);

    for (const chapter of this.catalog.chapters) {
      const levels = this.catalog.levels.filter((level) => level.chapterId === chapter.id);
      if (levels.length === 0) continue;
      const chapterCompleted = levels.filter((level) => this.progress.completedLevelIds.includes(level.id)).length;
      const section = createElement('section', 'campaign-chapter');
      const chapterHeader = createElement('header', 'campaign-chapter-header');
      const titles = createElement('div', 'campaign-chapter-titles');
      titles.append(
        createElement('p', 'eyebrow', `CHAPTER ${String(chapter.order).padStart(2, '0')}`),
        createElement('h3', 'campaign-chapter-title', chapter.title),
        createElement('p', 'campaign-chapter-description', chapter.description),
      );
      const chapterCount = createElement('span', 'campaign-chapter-count', `${chapterCompleted}/${levels.length}`);
      chapterHeader.append(titles, chapterCount);
      const grid = createElement('div', 'campaign-level-grid');
      for (const level of levels) grid.append(this.createLevelCard(level, progression));
      section.append(chapterHeader, grid);
      this.body.append(section);
    }
  }

  private createLevelCard(level: CampaignLevel, progression: CampaignProgression): HTMLElement {
    const isCompleted = this.progress.completedLevelIds.includes(level.id);
    const isUnlocked = progression.isUnlocked(level.id, this.progress.completedLevelIds);
    const card = createElement('article', `campaign-level-card${isCompleted ? ' is-completed' : ''}${!isUnlocked ? ' is-locked' : ''}`);
    const top = createElement('div', 'campaign-level-card-top');
    const number = createElement('span', 'campaign-level-number', level.id.slice(-3));
    const status = createElement('span', `campaign-level-status ${isCompleted ? 'status-completed' : isUnlocked ? 'status-unlocked' : 'status-locked'}`,
      isCompleted ? 'COMPLETED' : isUnlocked ? 'UNLOCKED' : 'LOCKED');
    top.append(number, status);
    const title = createElement('h4', 'campaign-level-title', level.title);
    const description = createElement('p', 'campaign-level-description', level.description ?? 'A new part of the Smiley Belt awaits.');
    const bestTime = this.progress.bestTimes[level.id];
    const bestLikes = this.progress.bestLikes[level.id];
    const resultParts: string[] = [];
    if (bestTime !== undefined) resultParts.push(`BEST ${formatTime(bestTime)}`);
    if (bestLikes !== undefined) resultParts.push(`👍 ${bestLikes}`);
    const metadata = createElement('p', 'campaign-level-best-time', resultParts.join('  ·  ') || ' ');
    metadata.title = 'Personal best time and highest number of Likes collected on a successful run. Records are tracked independently.';
    const actions = createElement('div', 'campaign-level-actions');
    const playButton = createButton(isCompleted ? 'Replay' : 'Play level', () => this.callbacks.play(level), 'button button-primary button-small');
    playButton.disabled = !isUnlocked;
    actions.append(playButton);
    if (level.narrativeFile) {
      const storyButton = createButton('Mission story', () => this.callbacks.story(level), 'button button-ghost button-small');
      storyButton.disabled = !isUnlocked;
      actions.append(storyButton);
    }
    card.append(top, title, description, metadata, actions);
    return card;
  }
}
