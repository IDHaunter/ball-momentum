import { createButton, createElement, createPanel } from './DomUtils';

export class PauseMenu {
  private readonly panel: HTMLElement;
  private readonly storyButton: HTMLButtonElement;
  constructor(root: HTMLElement, callbacks: { resume(): void; restart(): void; story(): void; settings(): void; menu(): void }) {
    this.panel = createPanel(root, 'pause-menu');
    this.storyButton = createButton('Mission story', callbacks.story, 'button button-secondary');
    this.storyButton.hidden = true;
    this.panel.append(
      createElement('p', 'eyebrow', 'GAME PAUSED'),
      createElement('h2', 'panel-title', 'Take a breather'),
      createButton('Resume', callbacks.resume, 'button button-primary'),
      createButton('Restart level', callbacks.restart, 'button button-secondary'),
      this.storyButton,
      createButton('Settings', callbacks.settings, 'button button-ghost'),
      createButton('Main menu', callbacks.menu, 'button button-danger button-ghost'),
    );
    this.panel.hidden = true;
  }
  setStoryAvailable(available: boolean): void { this.storyButton.hidden = !available; }
  show(): void { this.panel.hidden = false; }
  hide(): void { this.panel.hidden = true; }
}
