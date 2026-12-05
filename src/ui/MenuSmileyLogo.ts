/**
 * Inline SVG for the animated letter-O replacement in the main menu title.
 * Face proportions and colours intentionally follow the in-game Smiley skin.
 */
export const MAIN_MENU_SMILEY_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" focusable="false" aria-hidden="true">
  <defs>
    <linearGradient id="menu-smiley-fill" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ffd94d" />
      <stop offset="42%" stop-color="#f8b932" />
      <stop offset="76%" stop-color="#ef873f" />
      <stop offset="100%" stop-color="#e77978" />
    </linearGradient>
  </defs>
  <circle cx="50" cy="50" r="48.65" fill="url(#menu-smiley-fill)" stroke="#9b5a26" stroke-width="3.25" />
  <ellipse cx="36" cy="21.5" rx="18" ry="5" fill="#fff4bf" opacity=".15" />
  <g class="menu-smiley-eye menu-smiley-eye-left">
    <circle cx="35.5" cy="42" r="10.75" fill="#fffdf7" stroke="#8f5b27" stroke-width=".8" stroke-opacity=".52" />
    <g class="menu-smiley-pupil menu-smiley-pupil-left">
      <circle cx="36.1" cy="42.9" r="4.9" fill="#20202a" />
      <circle cx="33.25" cy="39.75" r="2.15" fill="#fff" opacity=".96" />
    </g>
  </g>
  <g class="menu-smiley-eye menu-smiley-eye-right">
    <circle cx="64.5" cy="42" r="10.75" fill="#fffdf7" stroke="#8f5b27" stroke-width=".8" stroke-opacity=".52" />
    <g class="menu-smiley-pupil menu-smiley-pupil-right">
      <circle cx="65.1" cy="42.9" r="4.9" fill="#20202a" />
      <circle cx="62.25" cy="39.75" r="2.15" fill="#fff" opacity=".96" />
    </g>
  </g>
  <path class="menu-smiley-mouth" d="M33.6 70 Q50 82 66.4 70" fill="none" stroke="#33221b" stroke-width="3.05" stroke-linecap="round" />
</svg>`.trim();
