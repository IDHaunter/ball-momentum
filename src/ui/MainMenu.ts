import { createButton, createElement, createPanel } from './DomUtils';
import { MAIN_MENU_SMILEY_SVG } from './MenuSmileyLogo';

export interface MainMenuCallbacks {
  start(): void;
  story(): void;
  sandbox(): void;
  settings(): void;
}

export class MainMenu {
  private readonly panel: HTMLElement;
  constructor(root: HTMLElement, callbacks: MainMenuCallbacks) {
    this.panel = createPanel(root, 'main-menu');
    const eyebrow = createElement('p', 'eyebrow', 'SWIPE • ROLL • JUMP');
    const title = createElement('h1', 'game-title');
    title.setAttribute('aria-label', 'BALL MOMENTUM');
    const titleFirstLine = createElement('span', 'game-title-line game-title-first-line', 'BALL');
    const titleSecondLine = createElement('span', 'game-title-line game-title-second-line');
    const titlePrefix = createElement('span', 'game-title-text game-title-prefix', 'M');
    const smileyLetter = createElement('span', 'game-title-smiley');
    smileyLetter.setAttribute('aria-hidden', 'true');
    smileyLetter.innerHTML = MAIN_MENU_SMILEY_SVG;
    const titleSuffix = createElement('span', 'game-title-text game-title-suffix', 'MENTUM');
    titleSecondLine.append(titlePrefix, smileyLetter, titleSuffix);
    title.append(titleFirstLine, titleSecondLine);
    const description = createElement('p', 'panel-description', 'Build momentum, read the terrain, and time your jumps.');
    const actions = createElement('div', 'menu-actions');
    actions.append(
      createButton('Start game', callbacks.start, 'button button-primary'),
      createButton('Story', callbacks.story, 'button button-secondary'),
      createButton('Physics sandbox', callbacks.sandbox, 'button button-secondary'),
      createButton('Settings', callbacks.settings, 'button button-ghost'),
    );
    const help = createElement('p', 'control-hint', 'Swipe down to jump, swipe up for an air boost. Keyboard: A / D, S / Space to jump, W to boost.');
    this.panel.append(eyebrow, title, description, actions, help);
  }
  show(): void { this.panel.hidden = false; }
  hide(): void { this.panel.hidden = true; }
}
