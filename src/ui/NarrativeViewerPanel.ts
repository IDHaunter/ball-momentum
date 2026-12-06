import type { NarrativeDefinition, NarrativePanelData } from '../campaign/CampaignTypes';
import { createButton, createElement, createPanel } from './DomUtils';
import { createComicArtwork } from './ComicArtwork';

export interface NarrativeViewerOptions {
  onClose(): void;
  onPlay?: () => void;
  primaryLabel?: string;
}

/** Renders every story panel together as a single, scrollable comic page. */
export class NarrativeViewerPanel {
  private readonly panel: HTMLElement;
  private currentStory: NarrativeDefinition | null = null;
  private options: NarrativeViewerOptions | null = null;
  private readonly content: HTMLElement;
  private readonly primaryButton: HTMLButtonElement;

  constructor(root: HTMLElement) {
    this.panel = createPanel(root, 'narrative-viewer');
    this.panel.setAttribute('role', 'dialog');
    this.panel.setAttribute('aria-modal', 'true');
    this.panel.setAttribute('aria-label', 'Story comic');

    const header = createElement('header', 'narrative-header');
    const headerText = createElement('div', 'narrative-header-text');
    headerText.append(
      createElement('p', 'eyebrow', 'BALL MOMENTUM · STORY'),
      createElement('h2', 'narrative-title'),
    );
    const close = createButton('×', () => this.close(), 'button button-ghost narrative-close');
    close.setAttribute('aria-label', 'Close story');
    header.append(headerText, close);

    this.content = createElement('div', 'narrative-content');
    const footer = createElement('footer', 'narrative-footer');
    this.primaryButton = createButton('Continue', () => this.finish(), 'button button-primary');
    footer.append(this.primaryButton);
    this.panel.append(header, this.content, footer);
    this.panel.hidden = true;
  }

  show(story: NarrativeDefinition, options: NarrativeViewerOptions): void {
    this.currentStory = story;
    this.options = options;
    this.panel.querySelector('.narrative-title')!.textContent = story.title;
    this.panel.querySelector('.narrative-subtitle')?.remove();
    if (story.subtitle) {
      const subtitle = createElement('p', 'narrative-subtitle', story.subtitle);
      this.panel.querySelector('.narrative-header-text')!.append(subtitle);
    }

    const grid = createElement('div', 'comic-page-grid');
    story.panels.forEach((panel, index) => grid.append(this.createPanelContent(panel, index)));
    const content: HTMLElement[] = [grid];
    if (story.endCard) {
      const endCard = createElement('footer', 'narrative-end-card');
      endCard.append(createElement('p', 'narrative-end-card-title', story.endCard.title));
      content.push(endCard);
    }
    this.content.replaceChildren(...content);
    this.primaryButton.textContent = options.primaryLabel ?? story.endCard?.buttonLabel ?? (options.onPlay ? 'Play level' : "Let's roll");
    this.panel.hidden = false;
  }

  hide(): void { this.panel.hidden = true; }
  isVisible(): boolean { return !this.panel.hidden; }

  private createPanelContent(panel: NarrativePanelData, index: number): HTMLElement {
    const container = createElement('article', 'comic-panel');
    container.setAttribute('aria-label', `Comic panel ${index + 1}`);
    const art = createElement('div', 'comic-art-frame');
    if (panel.image) {
      const image = createElement('img', 'comic-art-image') as HTMLImageElement;
      const encodedPath = panel.image.split('/').map((segment) => encodeURIComponent(segment)).join('/');
      image.src = `${import.meta.env.BASE_URL}narrative/${encodedPath}`;
      image.alt = panel.visualDescription;
      image.loading = 'lazy';
      image.addEventListener('error', () => art.replaceChildren(createComicArtwork(panel)), { once: true });
      art.append(image);
    } else {
      art.append(createComicArtwork(panel));
    }
    const copy = createElement('div', 'comic-copy');
    const panelNumber = createElement('span', 'comic-panel-number', String(index + 1).padStart(2, '0'));
    copy.append(panelNumber);
    if (panel.caption) copy.append(createElement('p', 'comic-caption', panel.caption));

    const dialogues = panel.dialogues ?? (panel.speaker && panel.dialogue
      ? [{ speaker: panel.speaker, text: panel.dialogue }]
      : []);
    if (dialogues.length) {
      const bubbleList = createElement('div', 'comic-dialogues');
      for (const dialogue of dialogues) {
        const bubble = createElement('p', 'comic-dialogue');
        bubble.append(
          createElement('strong', 'comic-speaker', dialogue.speaker),
          createElement('span', 'comic-line', `“${dialogue.text}”`),
        );
        bubbleList.append(bubble);
      }
      copy.append(bubbleList);
    }

    container.append(art, copy);
    return container;
  }

  private finish(): void {
    if (!this.options) return;
    const options = this.options;
    this.hide();
    if (options.onPlay) options.onPlay();
    else options.onClose();
  }

  private close(): void {
    const options = this.options;
    this.hide();
    options?.onClose();
  }
}
