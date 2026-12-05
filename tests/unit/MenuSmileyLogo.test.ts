import { describe, expect, it } from 'vitest';
import { MAIN_MENU_SMILEY_SVG } from '../../src/ui/MenuSmileyLogo';

describe('main menu Smiley logo letter', () => {
  it('uses the same warm gradient palette as the in-game ball', () => {
    expect(MAIN_MENU_SMILEY_SVG).toContain('#ffd94d');
    expect(MAIN_MENU_SMILEY_SVG).toContain('#f8b932');
    expect(MAIN_MENU_SMILEY_SVG).toContain('#ef873f');
    expect(MAIN_MENU_SMILEY_SVG).toContain('#e77978');
    expect(MAIN_MENU_SMILEY_SVG).toContain('stroke="#9b5a26"');
  });

  it('contains two expressive eyes with independently animated pupils', () => {
    expect(MAIN_MENU_SMILEY_SVG).toContain('class="menu-smiley-eye menu-smiley-eye-left"');
    expect(MAIN_MENU_SMILEY_SVG).toContain('class="menu-smiley-eye menu-smiley-eye-right"');
    expect(MAIN_MENU_SMILEY_SVG).toContain('class="menu-smiley-pupil menu-smiley-pupil-left"');
    expect(MAIN_MENU_SMILEY_SVG).toContain('class="menu-smiley-pupil menu-smiley-pupil-right"');
  });

  it('contains the familiar curved smile and no external assets', () => {
    expect(MAIN_MENU_SMILEY_SVG).toContain('class="menu-smiley-mouth"');
    expect(MAIN_MENU_SMILEY_SVG).toContain('M33.6 70 Q50 82 66.4 70');
    expect(MAIN_MENU_SMILEY_SVG).not.toMatch(/(?:href|src)="https?:/i);
  });
});
