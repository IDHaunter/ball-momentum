import { createButton, createElement, createPanel } from './DomUtils';

export class LevelCompletePanel {
  private readonly panel: HTMLElement;
  private readonly title: HTMLElement;
  private readonly chapterMessage: HTMLElement;
  private readonly nextButton: HTMLButtonElement;
  private readonly levelsButton: HTMLButtonElement;
  constructor(root: HTMLElement, callbacks: { replay(): void; next(): void; levels(): void; settings(): void; menu(): void }) {
    this.panel = createPanel(root, 'complete-menu');
    this.title = createElement('h2', 'panel-title', 'Level complete!');
    this.chapterMessage = createElement('div', 'chapter-complete-message');
    this.nextButton = createButton('Play next level', callbacks.next, 'button button-primary');
    this.levelsButton = createButton('Level selection', callbacks.levels, 'button button-secondary');
    this.panel.append(
      createElement('p', 'eyebrow', 'NICE RUN'), this.title, this.chapterMessage,
      this.nextButton,
      this.levelsButton,
      createButton('Replay', callbacks.replay, 'button button-secondary'),
      createButton('Settings', callbacks.settings, 'button button-ghost'),
      createButton('Main menu', callbacks.menu, 'button button-danger button-ghost'),
    );
    this.panel.hidden = true;
  }
  setTitle(title: string): void { this.title.textContent = `${title} complete!`; }
  setNextAvailable(available: boolean): void { this.nextButton.hidden = !available; }
  setSandboxCompletion(isSandbox: boolean): void {
    this.levelsButton.textContent = isSandbox ? 'Back to main menu' : 'Level selection';
  }
  setChapterComplete(
    complete: boolean,
    chapterTitle?: string,
    chapterOrder?: number,
    nextChapterTitle?: string,
    nextChapterOrder?: number,
  ): void {
    this.chapterMessage.replaceChildren();
    if (complete && chapterTitle) {
      const ending = createElement('div', 'chapter-ending-scene');
      const chapterNumber = String(chapterOrder ?? 1).padStart(2, '0');
      ending.append(createElement('p', 'chapter-ending-eyebrow', `CHAPTER ${chapterNumber} COMPLETE`));

      if (chapterOrder === 1 && nextChapterTitle === 'The Acid Empire') {
        ending.append(
          createElement('p', 'chapter-ending-caption', 'One sector is connected again. The rest of the belt is still waiting.'),
          createElement('p', 'chapter-ending-dialogue', 'Acid King: “Enjoy your little victory. The next sector belongs to me.”'),
          createElement('p', 'chapter-ending-dialogue hero', 'Player: “Then that’s where I’m rolling.”'),
        );
      } else {
        ending.append(createElement('p', 'chapter-ending-caption', `${chapterTitle} is complete. ${nextChapterTitle ? 'A new sector is waiting.' : 'The campaign has reached its current conclusion.'}`));
      }

      if (nextChapterTitle) {
        const nextNumber = String(nextChapterOrder ?? ((chapterOrder ?? 1) + 1)).padStart(2, '0');
        ending.append(createElement('p', 'chapter-ending-tease', `CHAPTER ${nextNumber} — ${nextChapterTitle.toUpperCase()}`));
      }
      this.chapterMessage.append(ending);
    }
    this.chapterMessage.hidden = !(complete && chapterTitle);
    this.nextButton.textContent = complete ? 'Start next chapter' : 'Play next level';
  }
  show(): void { this.panel.hidden = false; }
  hide(): void { this.panel.hidden = true; }
}
