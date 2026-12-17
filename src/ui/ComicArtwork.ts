import type { NarrativePanelData } from '../campaign/CampaignTypes';

type Face = 'happy' | 'angry' | 'sad' | 'surprised' | 'nauseated' | 'mischievous' | 'worried' | 'determined';
type Palette = {
  sky: string;
  horizon: string;
  glow: string;
  ground: string;
  groundLight: string;
  accent: string;
  shadow: string;
};

const PALETTES: Record<string, Palette> = {
  belt: { sky: '#10243d', horizon: '#274867', glow: '#f8c978', ground: '#344e68', groundLight: '#79958d', accent: '#6ed0bd', shadow: '#091626' },
  home: { sky: '#172d4a', horizon: '#526b83', glow: '#ffd18a', ground: '#456b63', groundLight: '#9ebc8d', accent: '#8fd5c0', shadow: '#101c2a' },
  village: { sky: '#1d2b45', horizon: '#4d6170', glow: '#f3bd75', ground: '#655b59', groundLight: '#b38b6c', accent: '#e16b63', shadow: '#101725' },
  nest: { sky: '#12273f', horizon: '#55788b', glow: '#f6d69d', ground: '#536e70', groundLight: '#a3a889', accent: '#72c7b8', shadow: '#0b1828' },
  factory: { sky: '#172b3b', horizon: '#405b64', glow: '#a0e37e', ground: '#465662', groundLight: '#82938b', accent: '#8dd36e', shadow: '#0c1824' },
  launch: { sky: '#27334a', horizon: '#8b6557', glow: '#f3b77b', ground: '#655a55', groundLight: '#b28a68', accent: '#f1a75e', shadow: '#171c2b' },
  static: { sky: '#211d3d', horizon: '#56517a', glow: '#b69bff', ground: '#4d4d69', groundLight: '#9990a5', accent: '#b59bff', shadow: '#120f27' },
  beacon: { sky: '#17283e', horizon: '#53697a', glow: '#ffd58b', ground: '#425e5b', groundLight: '#8ba58a', accent: '#a8d89a', shadow: '#0b1828' },
  cannon: { sky: '#17263d', horizon: '#53677a', glow: '#d8b98b', ground: '#4e5965', groundLight: '#94a0a4', accent: '#d6a86e', shadow: '#0b1524' },
  rad: { sky: '#1b2935', horizon: '#64705c', glow: '#d4e879', ground: '#4e5a53', groundLight: '#9aa17a', accent: '#b7d65e', shadow: '#0b161d' },
  outpost: { sky: '#111f2e', horizon: '#3a5a55', glow: '#a8e17a', ground: '#384d55', groundLight: '#738a78', accent: '#8bd276', shadow: '#07111b' },
};

const DEFAULT_PALETTE = PALETTES.belt;

function idPart(value: string): string {
  return value.replace(/[^a-zA-Z0-9_-]/g, '-');
}

function ball(
  cx: number,
  cy: number,
  radius: number,
  fill: string,
  face: Face = 'happy',
  prefix = 'ball',
  accessory: 'glasses' | 'horns' | 'crest' | 'none' = 'none',
  tilt = 0,
): string {
  const key = `${idPart(prefix)}-${Math.round(cx)}-${Math.round(cy)}`;
  const eyeY = -radius * 0.17;
  const eyeX = radius * 0.29;
  const eyeR = Math.max(2.5, radius * 0.1);
  const stroke = Math.max(1.7, radius * 0.045);
  const browWidth = Math.max(1.7, radius * 0.055);
  let mouth = `<path d="M ${-radius * 0.25} ${radius * 0.2} Q 0 ${radius * 0.48} ${radius * 0.25} ${radius * 0.2}" fill="none" stroke="#25303c" stroke-width="${Math.max(1.9, radius * 0.065)}" stroke-linecap="round"/>`;
  let brows = '';
  let extras = '';

  if (face === 'sad') {
    mouth = `<path d="M ${-radius * 0.25} ${radius * 0.37} Q 0 ${radius * 0.11} ${radius * 0.25} ${radius * 0.37}" fill="none" stroke="#25303c" stroke-width="${Math.max(1.9, radius * 0.065)}" stroke-linecap="round"/>`;
    extras = `<path d="M ${-radius * 0.39} ${-radius * 0.34} q ${radius * 0.1} ${-radius * 0.1} ${radius * 0.2} 0 M ${radius * 0.19} ${-radius * 0.34} q ${radius * 0.1} ${-radius * 0.1} ${radius * 0.2} 0" fill="none" stroke="#38404b" stroke-width="${browWidth}" stroke-linecap="round" opacity=".8"/>`;
  } else if (face === 'angry') {
    mouth = `<path d="M ${-radius * 0.22} ${radius * 0.33} L ${radius * 0.22} ${radius * 0.33}" fill="none" stroke="#25303c" stroke-width="${Math.max(2, radius * 0.07)}" stroke-linecap="round"/>`;
    brows = `<path d="M ${-radius * 0.47} ${-radius * 0.39} l ${radius * 0.22} ${radius * 0.09} M ${radius * 0.25} ${-radius * 0.3} l ${radius * 0.22} ${-radius * 0.09}" fill="none" stroke="#29313d" stroke-width="${browWidth * 1.35}" stroke-linecap="round"/>`;
  } else if (face === 'surprised') {
    mouth = `<ellipse cx="0" cy="${radius * 0.31}" rx="${radius * 0.105}" ry="${radius * 0.15}" fill="#29313d"/>`;
    brows = `<path d="M ${-radius * 0.43} ${-radius * 0.4} q ${radius * 0.13} ${-radius * 0.12} ${radius * 0.25} 0 M ${radius * 0.18} ${-radius * 0.4} q ${radius * 0.13} ${-radius * 0.12} ${radius * 0.25} 0" fill="none" stroke="#36404a" stroke-width="${browWidth}" stroke-linecap="round"/>`;
  } else if (face === 'nauseated') {
    mouth = `<path d="M ${-radius * 0.2} ${radius * 0.33} q ${radius * 0.14} ${-radius * 0.18} ${radius * 0.28} 0" fill="none" stroke="#29313d" stroke-width="${Math.max(2, radius * 0.07)}" stroke-linecap="round"/>`;
    extras = `<circle cx="${-radius * 0.39}" cy="${radius * 0.12}" r="${radius * 0.055}" fill="#7bcf83"/><circle cx="${radius * 0.39}" cy="${radius * 0.12}" r="${radius * 0.055}" fill="#7bcf83"/>`;
  } else if (face === 'mischievous') {
    mouth = `<path d="M ${-radius * 0.23} ${radius * 0.24} Q ${radius * 0.02} ${radius * 0.44} ${radius * 0.27} ${radius * 0.15}" fill="none" stroke="#25303c" stroke-width="${Math.max(2, radius * 0.07)}" stroke-linecap="round"/>`;
    brows = `<path d="M ${-radius * 0.43} ${-radius * 0.38} l ${radius * 0.22} ${-radius * 0.05} M ${radius * 0.2} ${-radius * 0.42} l ${radius * 0.22} ${radius * 0.02}" fill="none" stroke="#29313d" stroke-width="${browWidth}" stroke-linecap="round"/>`;
  } else if (face === 'worried') {
    mouth = `<path d="M ${-radius * 0.17} ${radius * 0.38} Q 0 ${radius * 0.28} ${radius * 0.17} ${radius * 0.38}" fill="none" stroke="#29313d" stroke-width="${Math.max(2, radius * 0.065)}" stroke-linecap="round"/>`;
    brows = `<path d="M ${-radius * 0.42} ${-radius * 0.45} l ${radius * 0.22} ${radius * 0.1} M ${radius * 0.2} ${-radius * 0.35} l ${radius * 0.22} ${-radius * 0.1}" fill="none" stroke="#36404a" stroke-width="${browWidth}" stroke-linecap="round"/>`;
  } else if (face === 'determined') {
    mouth = `<path d="M ${-radius * 0.19} ${radius * 0.31} H ${radius * 0.19}" fill="none" stroke="#29313d" stroke-width="${Math.max(2, radius * 0.07)}" stroke-linecap="round"/>`;
    brows = `<path d="M ${-radius * 0.43} ${-radius * 0.39} l ${radius * 0.22} ${radius * 0.04} M ${radius * 0.2} ${-radius * 0.35} l ${radius * 0.22} ${-radius * 0.04}" fill="none" stroke="#29313d" stroke-width="${browWidth}" stroke-linecap="round"/>`;
  }

  if (accessory === 'glasses') {
    extras += `<g fill="none" stroke="#344456" stroke-width="${Math.max(2, radius * 0.055)}"><circle cx="${-eyeX}" cy="${eyeY}" r="${radius * 0.19}"/><circle cx="${eyeX}" cy="${eyeY}" r="${radius * 0.19}"/><path d="M ${-eyeX + radius * 0.19} ${eyeY} H ${eyeX - radius * 0.19}"/><path d="M ${-radius * 0.49} ${eyeY - 2} l ${-radius * 0.08} ${-radius * 0.02} M ${radius * 0.49} ${eyeY - 2} l ${radius * 0.08} ${-radius * 0.02}"/></g>`;
  } else if (accessory === 'horns') {
    extras += `<path d="M ${-radius * 0.56} ${-radius * 0.48} Q ${-radius * 0.72} ${-radius * 1.04} ${-radius * 0.21} ${-radius * 0.73} M ${radius * 0.56} ${-radius * 0.48} Q ${radius * 0.72} ${-radius * 1.04} ${radius * 0.21} ${-radius * 0.73}" fill="#c5a5ff" stroke="#563d83" stroke-width="${Math.max(2, radius * 0.065)}" stroke-linejoin="round"/>`;
  } else if (accessory === 'crest') {
    extras += `<path d="M ${-radius * 0.43} ${-radius * 0.68} l ${radius * 0.12} ${-radius * 0.33} l ${radius * 0.28} ${radius * 0.22} l ${radius * 0.2} ${-radius * 0.32} l ${radius * 0.2} ${radius * 0.43}" fill="#9bd46d" stroke="#3f744c" stroke-width="${Math.max(2, radius * 0.06)}" stroke-linejoin="round"/>`;
  }

  return `
    <g transform="translate(${cx} ${cy}) rotate(${tilt})">
      <defs><radialGradient id="${key}-body" cx="29%" cy="22%" r="82%"><stop offset="0" stop-color="${fill}"/><stop offset=".63" stop-color="${fill}"/><stop offset="1" stop-color="#102033"/></radialGradient></defs>
      <ellipse cx="4" cy="${radius * 0.91}" rx="${radius * 0.82}" ry="${radius * 0.2}" fill="#061321" opacity=".34"/>
      ${accessory === 'horns' || accessory === 'crest' ? extras : ''}
      <circle r="${radius}" fill="#071320" opacity=".26" transform="translate(3 5)"/>
      <circle r="${radius}" fill="url(#${key}-body)" stroke="#24364a" stroke-width="${stroke * 1.55}"/>
      <circle r="${radius - stroke * 1.6}" fill="none" stroke="#fff8e6" stroke-opacity=".2" stroke-width="${Math.max(1, radius * 0.025)}"/>
      <path d="M ${-radius * 0.76} ${-radius * 0.34} Q ${-radius * 0.4} ${-radius * 0.9} ${radius * 0.13} ${-radius * 0.8}" fill="none" stroke="#fff" stroke-width="${Math.max(2, radius * 0.12)}" stroke-linecap="round" opacity=".27"/>
      <ellipse cx="${-radius * 0.53}" cy="${radius * 0.12}" rx="${radius * 0.13}" ry="${radius * 0.07}" fill="#f58a85" opacity=".17"/>
      <ellipse cx="${radius * 0.53}" cy="${radius * 0.12}" rx="${radius * 0.13}" ry="${radius * 0.07}" fill="#f58a85" opacity=".17"/>
      <g>
        <ellipse cx="${-eyeX}" cy="${eyeY}" rx="${eyeR * 1.15}" ry="${eyeR * 1.35}" fill="#fffaf0"/>
        <ellipse cx="${eyeX}" cy="${eyeY}" rx="${eyeR * 1.15}" ry="${eyeR * 1.35}" fill="#fffaf0"/>
        <circle cx="${-eyeX + radius * 0.035}" cy="${eyeY + radius * 0.025}" r="${eyeR * 0.68}" fill="#1e2b38"/>
        <circle cx="${eyeX + radius * 0.035}" cy="${eyeY + radius * 0.025}" r="${eyeR * 0.68}" fill="#1e2b38"/>
        <circle cx="${-eyeX + radius * 0.015}" cy="${eyeY - radius * 0.005}" r="${eyeR * 0.22}" fill="#fff"/>
        <circle cx="${eyeX + radius * 0.015}" cy="${eyeY - radius * 0.005}" r="${eyeR * 0.22}" fill="#fff"/>
      </g>
      ${brows}${mouth}
      ${accessory === 'glasses' ? extras : ''}
      ${accessory === 'none' ? '' : '<path d="M 0 0" fill="none"/>'}
    </g>`;
}

/** Draw the in-game Glooper: a soft, lumpy lime body with raised worried brows and a gagging mouth. */
function glooper(cx: number, cy: number, radius: number, prefix: string, facing: -1 | 1 = 1): string {
  const key = `${idPart(prefix)}-glooper-${Math.round(cx)}-${Math.round(cy)}`;
  const eye = (x: number, y: number, size: number, pupilX: number): string => `
    <ellipse cx="${x + 1}" cy="${y + 1.7}" rx="${size * 0.54}" ry="${size * 0.62}" fill="#1b4024" opacity=".28"/>
    <ellipse cx="${x}" cy="${y}" rx="${size * 0.5}" ry="${size * 0.58}" fill="#f9fff0" stroke="#28552a" stroke-width="1.1"/>
    <ellipse cx="${x + pupilX}" cy="${y + radius * 0.045}" rx="${size * 0.22}" ry="${size * 0.28}" fill="#18301b"/>
    <circle cx="${x + pupilX - size * 0.06}" cy="${y - size * 0.12}" r="${size * 0.075}" fill="#fff"/>`;

  return `<g class="glooper" transform="translate(${cx} ${cy})">
    <defs><radialGradient id="${key}-body" cx="31%" cy="22%" r="83%"><stop offset="0" stop-color="#b5ee63"/><stop offset=".42" stop-color="#79d23e"/><stop offset=".82" stop-color="#55b735"/><stop offset="1" stop-color="#28572b"/></radialGradient></defs>
    <ellipse cx="2" cy="${radius * .9}" rx="${radius * .88}" ry="${radius * .2}" fill="#061321" opacity=".32"/>
    <ellipse rx="${radius * .94}" ry="${radius * .93}" fill="#225128" stroke="#225128" stroke-width="3"/>
    <ellipse cx="0" cy="-${radius * .04}" rx="${radius * .89}" ry="${radius * .88}" fill="url(#${key}-body)"/>
    <ellipse cx="-${radius * .18}" cy="-${radius * .24}" rx="${radius * .73}" ry="${radius * .61}" fill="#c0f27a" opacity=".23"/>
    <ellipse cx="-${radius * .24}" cy="-${radius * .48}" rx="${radius * .48}" ry="${radius * .17}" fill="#e2ff9f" opacity=".28"/>
    <g fill="#76d43e">
      <ellipse cx="-${radius * .49}" cy="-${radius * .72}" rx="${radius * .17}" ry="${radius * .15}"/>
      <ellipse cx="-${radius * .13}" cy="-${radius * .88}" rx="${radius * .14}" ry="${radius * .12}"/>
      <ellipse cx="${radius * .27}" cy="-${radius * .78}" rx="${radius * .16}" ry="${radius * .14}"/>
    </g>
    <ellipse cx="-${radius * .58}" cy="${radius * .2}" rx="${radius * .18}" ry="${radius * .125}" fill="#4eaa36" opacity=".38"/>
    <ellipse cx="${radius * .56}" cy="${radius * .2}" rx="${radius * .18}" ry="${radius * .125}" fill="#4eaa36" opacity=".38"/>
    ${eye(-radius * .32, -radius * .26, radius * .44, facing * radius * .035)}
    ${eye(radius * .23, -radius * .28, radius * .48, facing * radius * .08)}
    <g fill="none" stroke="#28542b" stroke-width="${Math.max(1.7, radius * .075)}" stroke-linecap="round">
      <path d="M -${radius * .56} -${radius * .63} Q -${radius * .36} -${radius * .77} -${radius * .17} -${radius * .68}"/>
      <path d="M ${radius * .05} -${radius * .69} Q ${radius * .28} -${radius * .81} ${radius * .49} -${radius * .61}"/>
    </g>
    <ellipse cx="${facing * radius * .22}" cy="${radius * .43}" rx="${radius * .21}" ry="${radius * .245}" fill="#1b3720"/>
    <ellipse cx="${facing * radius * .22}" cy="${radius * .56}" rx="${radius * .1}" ry="${radius * .055}" fill="#82d93d"/>
    <ellipse cx="${facing * radius * .5}" cy="${radius * .42}" rx="${radius * .07}" ry="${radius * .045}" fill="#d5fb80" opacity=".95"/>
    <circle cx="${facing * radius * .72}" cy="${radius * .39}" r="${radius * .065}" fill="#c4f66a" stroke="#6ab43b" stroke-width="1" opacity=".9"/>
    <circle cx="${facing * radius * .85}" cy="${radius * .2}" r="${radius * .043}" fill="#c4f66a" opacity=".8"/>
  </g>`;
}

/** A rescued bespectacled botanist with the same small rotor assembly as the in-game cage escape. */
function botanistPropeller(cx: number, cy: number, radius: number, prefix: string): string {
  const motorY = -radius - 6;
  return `<g>
    ${ball(cx, cy, radius, '#f4c65f', 'happy', prefix, 'glasses')}
    <g transform="translate(${cx} ${cy})">
      <rect x="-${radius * .25}" y="${motorY + 4}" width="${radius * .5}" height="${radius * .45}" rx="1.5" fill="#737b80" stroke="#313d44" stroke-width="1.1"/>
      <path d="M 0 ${motorY + 4} V ${motorY - 2}" stroke="#626b72" stroke-width="2"/>
      <path d="M -${radius * .95} ${motorY - 3} Q -${radius * .52} ${motorY - 6} 0 ${motorY - 3} Q ${radius * .52} ${motorY} ${radius * .95} ${motorY - 3}" fill="none" stroke="#3f515d" stroke-width="3.2" stroke-linecap="round"/>
      <path d="M -${radius * .68} ${motorY - 4} Q -${radius * .34} ${motorY - 5} 0 ${motorY - 3} Q ${radius * .34} ${motorY - 1} ${radius * .68} ${motorY - 4}" fill="none" stroke="#e6edf0" stroke-width="1.1" stroke-linecap="round" opacity=".9"/>
      <circle cx="0" cy="${motorY - 3}" r="3" fill="#dce3e5" stroke="#3f515d" stroke-width="1"/>
      <circle cx="-1" cy="${motorY - 4}" r=".8" fill="#fff" opacity=".8"/>
    </g>
  </g>`;
}

/** Draw the same three-blade radioactive trefoil used by the in-game hunter. */
function radiationTrefoil(cx: number, cy: number, radius: number): string {
  const outerRadius = radius * 0.83;
  const innerRadius = radius * 0.17;
  const halfAngle = 0.43;
  const sectorColors = ['#574207', '#71540a', '#574207'];
  const point = (r: number, angle: number): [number, number] => [
    Math.cos(angle) * r,
    Math.sin(angle) * r,
  ];
  const blades = sectorColors.map((color, index) => {
    const angle = -Math.PI / 2 + index * (Math.PI * 2 / 3);
    const [outerStartX, outerStartY] = point(outerRadius, angle - halfAngle);
    const [outerEndX, outerEndY] = point(outerRadius, angle + halfAngle);
    const [innerEndX, innerEndY] = point(innerRadius, angle + halfAngle);
    const [innerStartX, innerStartY] = point(innerRadius, angle - halfAngle);
    return `<path d="M ${outerStartX.toFixed(2)} ${outerStartY.toFixed(2)} A ${outerRadius.toFixed(2)} ${outerRadius.toFixed(2)} 0 0 1 ${outerEndX.toFixed(2)} ${outerEndY.toFixed(2)} L ${innerEndX.toFixed(2)} ${innerEndY.toFixed(2)} A ${innerRadius.toFixed(2)} ${innerRadius.toFixed(2)} 0 0 0 ${innerStartX.toFixed(2)} ${innerStartY.toFixed(2)} Z" fill="${color}" stroke="#382a04" stroke-width="${Math.max(0.8, radius * 0.032).toFixed(2)}" stroke-linejoin="round"/>`;
  }).join('');
  const hubRadius = radius * 0.295;
  return `<g transform="translate(${cx} ${cy})"><g>${blades}</g><circle r="${hubRadius.toFixed(2)}" fill="#503b06" stroke="#382a04" stroke-width="${Math.max(0.8, radius * 0.032).toFixed(2)}"/></g>`;
}

function stars(prefix: string, count = 18, offset = 0): string {
  const points = [
    [28, 38, 1.6], [84, 94, 1.2], [142, 29, 1.8], [204, 68, 1.1], [271, 34, 1.5], [338, 83, 1.3], [405, 30, 1.8], [474, 72, 1.2], [552, 36, 1.6], [612, 112, 1.1],
    [55, 174, 1.1], [165, 135, 1.4], [262, 168, 1], [374, 142, 1.2], [489, 164, 1.2], [592, 208, 1], [104, 232, 1], [328, 220, 1.1], [520, 250, 1],
  ];
  return points.slice(0, count).map(([x, y, r], index) => {
    const twinkle = index % 4 === 0 ? `<path d="M ${x - 3} ${y} H ${x + 3} M ${x} ${y - 3} V ${y + 3}" stroke="#fff4d7" stroke-width=".7" opacity=".55"/>` : '';
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff4db" opacity="${0.38 + ((index + offset) % 4) * 0.12}"/>${twinkle}`;
  }).join('');
}

function distantPlanet(x: number, y: number, r: number, color: string): string {
  return `<g opacity=".7"><circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/><path d="M ${x - r * 0.82} ${y - r * 0.12} Q ${x} ${y - r * 0.52} ${x + r * 0.75} ${y - r * 0.05}" fill="none" stroke="#fff" stroke-opacity=".13" stroke-width="${Math.max(2, r * 0.12)}"/><circle cx="${x - r * 0.3}" cy="${y + r * 0.2}" r="${r * 0.12}" fill="#10243d" opacity=".17"/></g>`;
}

function asteroid(x: number, y: number, scale: number, fill: string, top = '#8ea59b'): string {
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    <path d="M -96 -8 L -72 -39 L -28 -55 L 12 -51 L 64 -28 L 93 1 L 80 37 L 37 53 L -22 49 L -77 28 Z" fill="${fill}" stroke="#142438" stroke-width="5" stroke-linejoin="round"/>
    <path d="M -72 -37 L -28 -55 L 12 -51 L 64 -28 L 44 -12 L -1 -4 L -51 -13 Z" fill="${top}" opacity=".75"/>
    <path d="M -77 9 L -43 -3 L -30 16 L -47 30 M 18 21 L 42 3 L 67 15" fill="none" stroke="#d5ded0" stroke-opacity=".16" stroke-width="6" stroke-linecap="round"/>
    <circle cx="-18" cy="23" r="9" fill="#182c40" opacity=".2"/><circle cx="54" cy="-4" r="6" fill="#172b3c" opacity=".2"/>
  </g>`;
}

function terrain(p: Palette, variant: 'ledge' | 'rolling' | 'ridge' | 'industrial' = 'ledge'): string {
  const shapes = {
    ledge: 'M 0 294 Q 86 274 154 285 Q 237 297 301 276 Q 380 256 448 283 Q 535 311 640 278 V 360 H 0 Z',
    rolling: 'M 0 305 Q 70 263 150 280 Q 235 299 309 270 Q 404 247 475 281 Q 562 315 640 270 V 360 H 0 Z',
    ridge: 'M 0 314 L 89 278 L 151 290 L 225 246 L 308 279 L 390 229 L 475 276 L 556 245 L 640 284 V 360 H 0 Z',
    industrial: 'M 0 310 L 72 275 L 148 289 L 215 264 L 291 281 L 365 250 L 448 279 L 534 258 L 640 292 V 360 H 0 Z',
  };
  return `<path d="${shapes[variant]}" fill="${p.ground}" stroke="#14263a" stroke-width="5" stroke-linejoin="round"/>
    <path d="M 0 307 Q 90 280 161 292 T 309 280 T 474 290 T 640 284" fill="none" stroke="${p.groundLight}" stroke-width="10" stroke-linecap="round" opacity=".8"/>
    <path d="M 0 338 Q 132 318 250 338 T 500 329 T 640 337 V 360 H 0 Z" fill="#101b2a" opacity=".24"/>
    <g fill="#d5dfcf" opacity=".23"><path d="M 76 286 l 13 -15 l 7 15 Z"/><path d="M 422 277 l 12 -17 l 8 17 Z"/><path d="M 576 285 l 12 -13 l 7 13 Z"/></g>`;
}

function house(x: number, y: number, scale = 1, mood: 'warm' | 'dark' = 'warm'): string {
  const window = mood === 'warm' ? '#ffd98d' : '#425365';
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    <ellipse cx="0" cy="42" rx="48" ry="10" fill="#071321" opacity=".3"/>
    <path d="M -34 -2 L -28 -20 L 0 -43 L 35 -17 L 33 37 L -34 37 Z" fill="#d6ab81" stroke="#503f43" stroke-width="4" stroke-linejoin="round"/>
    <path d="M -42 -17 L -1 -53 L 44 -17 L 35 -11 L 0 -40 L -34 -10 Z" fill="#995d58" stroke="#4c3a43" stroke-width="5" stroke-linejoin="round"/>
    <path d="M -28 -16 L -1 -39 L 27 -17" fill="none" stroke="#e9c09a" stroke-width="3" opacity=".58"/>
    <rect x="-8" y="8" width="17" height="29" rx="3" fill="#47596a" stroke="#624b46" stroke-width="3"/>
    <rect x="-25" y="-1" width="12" height="13" rx="2" fill="${window}" stroke="#76574b" stroke-width="3"/>
    <rect x="15" y="-2" width="11" height="13" rx="2" fill="${window}" stroke="#76574b" stroke-width="3"/>
    <path d="M -32 37 H 34" stroke="#443d43" stroke-width="5" stroke-linecap="round"/>
    <path d="M -18 -27 l 13 -11 l 10 8" fill="none" stroke="#fff0cc" stroke-width="3" opacity=".26"/>
  </g>`;
}

function rocket(x: number, y: number, scale = 1, flame = false): string {
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    ${flame ? '<path d="M -12 54 Q -30 88 -8 112 Q 0 95 8 118 Q 27 82 12 54 Z" fill="#ffb34e" opacity=".95"/><path d="M -5 58 Q -14 84 1 98 Q 13 79 5 58 Z" fill="#fff0ac"/>' : ''}
    <path d="M 0 -76 C 37 -49 39 13 0 59 C -39 13 -37 -49 0 -76 Z" fill="#e6edf2" stroke="#35485c" stroke-width="5"/>
    <path d="M 0 -72 C 18 -45 24 -7 17 20 L 0 46 L -17 20 C -24 -8 -18 -45 0 -72 Z" fill="#f9f0df" opacity=".62"/>
    <path d="M -25 17 L -53 56 L -13 45 L -6 33 M 25 17 L 53 56 L 13 45 L 6 33" fill="#df685b" stroke="#733f47" stroke-width="5" stroke-linejoin="round"/>
    <path d="M -11 43 L -7 69 L 0 55 L 8 71 L 12 43" fill="#f0aa51" stroke="#8f5b48" stroke-width="2" stroke-linejoin="round"/>
    <circle cx="0" cy="-14" r="14" fill="#6fc5dc" stroke="#344f67" stroke-width="5"/>
    <circle cx="-4" cy="-19" r="4" fill="#f4ffff" opacity=".8"/>
    <path d="M -6 -56 Q 0 -65 7 -57" stroke="#fff" stroke-width="3" opacity=".65" fill="none"/>
    <path d="M -21 9 L -29 30 M 21 9 L 29 30" stroke="#9caebb" stroke-width="3" opacity=".8"/>
  </g>`;
}

function like(cx: number, cy: number, scale = 1): string {
  return `<g transform="translate(${cx} ${cy}) scale(${scale}) rotate(-9)"><path d="M -2 14 C -18 1 -31 -7 -28 -20 C -25 -32 -8 -32 0 -17 C 8 -32 25 -32 28 -20 C 31 -7 18 1 2 14 Z" fill="#7fd6bd" stroke="#285e63" stroke-width="3"/><path d="M -13 -18 Q -7 -27 -1 -18" stroke="#fff" stroke-width="3" opacity=".7" fill="none" stroke-linecap="round"/></g>`;
}

function acidCrownMark(cx: number, cy: number, scale = 1): string {
  return `<g transform="translate(${cx} ${cy}) scale(${scale})">
    <path d="M -17 9 L -14 -8 L -6 0 L 0 -14 L 7 0 L 15 -8 L 18 9 Q 1 16 -17 9 Z" fill="#a6e34e" stroke="#345b31" stroke-width="2.7" stroke-linejoin="round"/>
    <path d="M -13 8 Q 0 12 14 8" fill="none" stroke="#ddff8b" stroke-width="2" stroke-linecap="round"/>
    <path d="M -8 12 Q -10 17 -6 18 Q -3 16 -5 12 M 7 12 Q 5 17 9 18 Q 12 16 10 12" fill="#9bdc43" stroke="#4c7934" stroke-width="1.1"/>
  </g>`;
}

/** A stylised coastal lighthouse used as Pebbleton's visible distress-signal landmark. */
function signalLighthouse(x: number, groundY: number, scale = 1): string {
  return `<g class="signal-lighthouse" transform="translate(${x} ${groundY}) scale(${scale})">
    <ellipse cx="0" cy="3" rx="25" ry="7" fill="#071321" opacity=".36"/>
    <path d="M -17 -126 L -92 -151 L -88 -126 L -17 -111 Z" fill="#ffd47b" opacity=".17"/>
    <path d="M 17 -126 L 92 -151 L 88 -126 L 17 -111 Z" fill="#ffd47b" opacity=".17"/>
    <path d="M -22 -12 L -17 -112 L 17 -112 L 22 -12 Q 0 -4 -22 -12 Z" fill="#eee2c9" stroke="#514c4a" stroke-width="4" stroke-linejoin="round"/>
    <path d="M -19 -83 L 19 -83 L 20 -64 L -20 -64 Z M -21 -42 L 21 -42 L 22 -23 L -22 -23 Z" fill="#d96b63" stroke="#8f4948" stroke-width="2"/>
    <path d="M -8 -19 V -48 Q 0 -55 8 -48 V -16" fill="#5b4b47" stroke="#493d3a" stroke-width="2.5"/>
    <path d="M -22 -111 H 22 V -119 H -22 Z" fill="#aeb5ad" stroke="#49545a" stroke-width="3"/>
    <rect x="-18" y="-142" width="36" height="25" rx="4" fill="#526b72" stroke="#354b54" stroke-width="3"/>
    <rect x="-13" y="-137" width="26" height="17" rx="2" fill="#f2d89a" stroke="#344b55" stroke-width="2"/>
    <path d="M -23 -143 L 0 -160 L 23 -143 Z" fill="#b94f50" stroke="#653a42" stroke-width="3" stroke-linejoin="round"/>
    <path d="M -18 -161 Q 0 -170 18 -161" fill="none" stroke="#f2c56e" stroke-width="3" stroke-linecap="round"/>
    <circle cx="0" cy="-129" r="8" fill="#ffe6a0" opacity=".9"/>
    <circle cx="0" cy="-129" r="4" fill="#e45f60" stroke="#8c3d49" stroke-width="1.5"/>
    <path d="M -25 -8 H 25 L 30 1 H -30 Z" fill="#77796f" stroke="#414c4b" stroke-width="3" stroke-linejoin="round"/>
    <path d="M -12 -103 L -13 -28 M 12 -103 L 13 -28" stroke="#fff8e9" stroke-opacity=".35" stroke-width="2"/>
  </g>`;
}

/** A physical Acid League flag: cloth, crown mark, pole, and a visible ground fixing. */
function acidLeagueFlag(x: number, groundY: number, scale = 1, mastHeight = 91): string {
  const flagTop = -mastHeight + 3;
  const flagBottom = -mastHeight + 46;
  return `<g transform="translate(${x} ${groundY}) scale(${scale})">
    <ellipse cx="1" cy="1" rx="13" ry="4" fill="#071321" opacity=".35"/>
    <path d="M -10 0 L 10 0 L 14 6 L -14 6 Z" fill="#66716a" stroke="#26383a" stroke-width="3" stroke-linejoin="round"/>
    <path d="M 0 1 V -${mastHeight}" stroke="#263b3c" stroke-width="7" stroke-linecap="round"/>
    <path d="M 0 -2 V -${mastHeight}" stroke="#aeb59a" stroke-width="2" opacity=".75"/>
    <circle cx="0" cy="${-mastHeight - 3}" r="5" fill="#d3d4b8" stroke="#26383a" stroke-width="2"/>
    <path d="M 4 ${flagTop} C 22 ${flagTop - 7} 40 ${flagTop + 6} 62 ${flagTop + 1} L 59 ${flagBottom} C 39 ${flagBottom - 6} 22 ${flagBottom + 6} 4 ${flagBottom - 1} Z" fill="#294b39" stroke="#172e2c" stroke-width="4" stroke-linejoin="round"/>
    <path d="M 8 ${flagTop + 6} Q 30 ${flagTop + 1} 55 ${flagTop + 8}" stroke="#83a95a" stroke-width="2.5" fill="none" opacity=".7"/>
    ${acidCrownMark(32, -mastHeight + 25, 0.88)}
    <path d="M 8 ${flagBottom - 2} Q 27 ${flagBottom + 2} 58 ${flagBottom - 3}" stroke="#9fcf62" stroke-width="2" fill="none" opacity=".55"/>
  </g>`;
}

function acidWorks(x: number, groundY: number, scale = 1): string {
  return `<g transform="translate(${x} ${groundY}) scale(${scale})">
    <path d="M -42 0 L -37 -24 L -25 -31 L -12 -27 L -5 -37 L 9 -30 L 25 -34 L 39 -20 L 43 0 Z" fill="#43565a" stroke="#1b303a" stroke-width="4" stroke-linejoin="round"/>
    <rect x="-31" y="-31" width="19" height="31" rx="5" fill="#596b63" stroke="#20383b" stroke-width="3"/>
    <path d="M -28 -25 H -15 V -16 H -28 Z" fill="#a6e34e" opacity=".86"/>
    <rect x="-7" y="-26" width="31" height="26" rx="5" fill="#68766a" stroke="#20383b" stroke-width="3"/>
    <path d="M -4 -18 H 14" stroke="#a6e34e" stroke-width="5" stroke-linecap="round" opacity=".9"/>
    <path d="M 20 -26 V -48 H 30 V -25" fill="#53645e" stroke="#20383b" stroke-width="4" stroke-linejoin="round"/>
    <path d="M 19 -47 H 31" stroke="#a7e65f" stroke-width="4" stroke-linecap="round"/>
    <path d="M -39 -4 H 39" stroke="#a6e34e" stroke-width="3" opacity=".75"/>
    <circle cx="-21" cy="-8" r="3" fill="#c8fa79"/><circle cx="8" cy="-7" r="3" fill="#c8fa79"/>
    <path d="M 33 -51 Q 44 -62 35 -70" fill="none" stroke="#a7d98b" stroke-width="4" opacity=".45" stroke-linecap="round"/>
  </g>`;
}

function balloon(cx: number, cy: number, fill: string, scale = 1): string {
  return `<g transform="translate(${cx} ${cy}) scale(${scale})"><path d="M 0 27 Q -4 40 -1 56" stroke="#d6e5ec" stroke-width="2" fill="none"/><path d="M 0 31 C -31 12 -26 -23 -7 -28 C 7 -34 28 -17 23 5 C 20 18 11 27 0 31 Z" fill="${fill}" stroke="#364b61" stroke-width="3"/><ellipse cx="-9" cy="-13" rx="6" ry="11" fill="#fff" opacity=".37" transform="rotate(-22 -9 -13)"/><path d="M -3 31 l 4 5 l 4 -5" fill="${fill}" stroke="#364b61" stroke-width="2"/></g>`;
}

function cage(
  x: number,
  y: number,
  width: number,
  height: number,
  prefix: string,
  captive = true,
  barCount = 6,
  captiveRadiusFactor = 0.17,
  woodStyle = false,
  captiveFill = '#d8c8a9',
): string {
  const barPositions = barCount === 4
    ? [x + 17, x + 29, x + width - 29, x + width - 17]
    : Array.from({ length: barCount }, (_, index) => x + 17 + index * ((width - 34) / Math.max(1, barCount - 1)));
  const bars = barPositions.map((bx) => woodStyle
    ? `<g>
        <path d="M ${bx} ${y + 9} V ${y + height - 8}" stroke="#4f321f" stroke-width="10" stroke-linecap="round"/>
        <path d="M ${bx} ${y + 9} V ${y + height - 8}" stroke="#9a6337" stroke-width="7" stroke-linecap="round"/>
        <path d="M ${bx - 1.5} ${y + 13} V ${y + height - 13}" stroke="#d6a36a" stroke-width="1.7" stroke-linecap="round" opacity=".8"/>
      </g>`
    : `<path d="M ${bx} ${y + 9} V ${y + height - 8}" stroke="#d3b587" stroke-width="7" stroke-linecap="round"/>`).join('');
  const frame = woodStyle
    ? `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="11" fill="#89562f" fill-opacity=".38" stroke="#5d3c25" stroke-width="10"/>
       <rect x="${x + 4}" y="${y + 4}" width="${width - 8}" height="${height - 8}" rx="8" fill="none" stroke="#c18a50" stroke-width="4"/>
       <path d="M ${x + 10} ${y + 15} H ${x + width - 10} M ${x + 10} ${y + height - 15} H ${x + width - 10}" stroke="#e1b478" stroke-width="2.5" opacity=".75"/>
       <path d="M ${x + 12} ${y + 22} l 13 -3 M ${x + width - 27} ${y + height - 23} l 12 -3" stroke="#704525" stroke-width="2" opacity=".65"/>`
    : `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="11" fill="#ae885f" fill-opacity=".16" stroke="#d1ad7d" stroke-width="8"/>
       <path d="M ${x + 8} ${y + 17} H ${x + width - 8} M ${x + 8} ${y + height - 15} H ${x + width - 8}" stroke="#f1d3a7" stroke-width="4" opacity=".52"/>`;
  return `<g>
    <rect x="${x + 7}" y="${y + 8}" width="${width}" height="${height}" rx="11" fill="#071422" opacity=".3"/>
    ${frame}
    ${captive ? ball(x + width * 0.51, y + height * 0.63, Math.min(height * 0.25, width * captiveRadiusFactor), captiveFill, 'sad', prefix, 'glasses') : ''}
    ${bars}
    <path d="M ${x + 5} ${y + height - 1} H ${x + width - 5}" stroke="${woodStyle ? '#593820' : '#6e594a'}" stroke-width="${woodStyle ? 11 : 9}" stroke-linecap="round"/>
    ${woodStyle ? `<path d="M ${x + 12} ${y + height - 4} H ${x + width - 12}" stroke="#b77b43" stroke-width="2.5" stroke-linecap="round"/>` : ''}
    <circle cx="${x + width - 16}" cy="${y + height * 0.54}" r="4" fill="${woodStyle ? '#e5b878' : '#f1d59d'}"/>
  </g>`;
}

function smallCrystals(x: number, y: number, color: string): string {
  return `<g fill="${color}" opacity=".65"><path d="M ${x} ${y} l 7 -19 l 6 19 Z"/><path d="M ${x + 13} ${y + 2} l 5 -12 l 6 12 Z"/><path d="M ${x - 10} ${y + 3} l 4 -9 l 5 9 Z"/></g>`;
}

function smoke(x: number, y: number, color = '#b7c8c0'): string {
  return `<path d="M ${x} ${y} C ${x - 18} ${y - 18} ${x + 18} ${y - 30} ${x + 2} ${y - 46} C ${x - 14} ${y - 61} ${x + 16} ${y - 71} ${x + 19} ${y - 86}" fill="none" stroke="${color}" stroke-width="8" stroke-linecap="round" opacity=".42"/>`;
}

function statue(x: number, y: number, scale: number, lit: boolean, prefix: string): string {
  const key = `${idPart(prefix)}-beacon-${Math.round(x)}-${Math.round(y)}`;
  const tentacles = [
    { path: 'M -17 -99 C -27 -82 -38 -49 -37 -22', color: '#376b69', light: '#9bc8bd', suckers: [[-23, -78], [-30, -61], [-35, -44]] },
    { path: 'M -11 -99 C -20 -80 -28 -48 -25 -22', color: '#548d87', light: '#9bc8bd', suckers: [[-16, -77], [-22, -59], [-25, -42]] },
    { path: 'M -4 -99 C -9 -77 -16 -47 -15 -22', color: '#659f98', light: '#b2d8ca', suckers: [[-8, -76], [-13, -58], [-15, -41]] },
    { path: 'M 4 -99 C 12 -77 18 -48 16 -22', color: '#548d87', light: '#9bc8bd', suckers: [[8, -76], [14, -58], [16, -41]] },
    { path: 'M 11 -99 C 24 -80 31 -48 28 -22', color: '#659f98', light: '#b2d8ca', suckers: [[17, -77], [25, -59], [28, -42]] },
    { path: 'M 17 -99 C 31 -82 43 -49 38 -22', color: '#376b69', light: '#9bc8bd', suckers: [[24, -78], [34, -60], [38, -43]] },
  ].map((arm) => `
    <path d="${arm.path}" fill="none" stroke="#304b57" stroke-width="13" stroke-linecap="round"/>
    <path d="${arm.path}" fill="none" stroke="${arm.color}" stroke-width="9" stroke-linecap="round"/>
    <path d="${arm.path}" fill="none" stroke="${arm.light}" stroke-width="1.7" stroke-linecap="round" opacity=".8"/>
    ${arm.suckers.map(([sx, sy]) => `<circle cx="${sx}" cy="${sy}" r="1.45" fill="#b9d9c9"/>`).join('')}
  `).join('');
  const face = lit
    ? `<path d="M -8 -111 Q 0 -101 8 -111 Q 7 -99 0 -99 Q -7 -99 -8 -111 Z" fill="#493d50" stroke="#304b57" stroke-width="1.5"/><path d="M -4 -109 L -1 -103 H 1 L 4 -109" fill="#fff0cf" stroke="#304b57" stroke-width=".7"/>`
    : `<path d="M -8 -105 Q 0 -113 8 -105" fill="none" stroke="#2f5a5a" stroke-width="2.6" stroke-linecap="round"/>`;
  const brows = lit
    ? `<path d="M -16 -132 q 6 -4 12 -1 M 4 -133 q 6 -3 12 1" fill="none" stroke="#2f5a5a" stroke-width="1.7" stroke-linecap="round"/>`
    : `<path d="M -17 -133 l 7 -3 l 6 3 M 4 -133 l 6 -3 l 7 3" fill="none" stroke="#2f5a5a" stroke-width="2.1" stroke-linecap="round"/>`;
  const torch = lit
    ? `<path d="M -41 -172 C -58 -194 -41 -210 -38 -224 C -19 -204 -21 -187 -41 -172 Z" fill="#ff922f" stroke="#9b5838" stroke-width="2.2"/><path d="M -40 -178 C -48 -193 -38 -201 -35 -207 C -27 -194 -31 -184 -40 -178 Z" fill="#ffd95e"/><path d="M -39 -182 Q -42 -194 -36 -199" fill="none" stroke="#fff8bd" stroke-width="2" stroke-linecap="round"/>`
    : `<path d="M -41 -171 C -52 -184 -32 -193 -40 -206 M -44 -170 C -34 -184 -49 -193 -43 -199 M -36 -171 C -28 -181 -38 -189 -33 -196" fill="none" stroke="#aab9b2" stroke-width="2.4" stroke-linecap="round" opacity=".66"/>`;
  const bird = lit
    ? `<g transform="translate(45 -180) rotate(-17)">
         <path d="M -4 0 Q -19 -17 -22 -4 Q -14 2 -7 5 M 4 -1 Q 18 -18 21 -5 Q 13 3 6 5" fill="#2388a9" stroke="#17384b" stroke-width="1.7"/>
         <circle cx="0" cy="3" r="9.2" fill="#f0d99a" stroke="#17384b" stroke-width="1.8"/>
         <ellipse cx="1" cy="5" rx="5.4" ry="4.2" fill="#f4d69a"/>
         <path d="M -3 -5 l -2 -8 l 5 5 l 4 -6 l 2 9" fill="#f3c34e" stroke="#17384b" stroke-width="1.2"/>
         <circle cx="4" cy="-1" r="1.8" fill="#fffdf2"/><circle cx="4.6" cy="-.7" r=".8" fill="#172c3d"/>
         <path d="M 8 2 l 7 2 l -7 2 Z" fill="#f5a43b" stroke="#75442c" stroke-width=".8"/>
         <path d="M -4 10 l -1 4 m 5 -4 l 2 4" stroke="#b96e32" stroke-width="1.5" stroke-linecap="round"/>
       </g>
       <path d="M 19 -190 q 12 -9 20 -3 M 22 -175 q 13 -4 19 3" fill="none" stroke="#fff0bd" stroke-width="1.8" stroke-dasharray="3 4" opacity=".7"/>`
    : `<g transform="translate(0 -30)">
         <path d="M -5 1 Q -17 -8 -19 0 Q -11 5 -6 6 M 4 0 Q 15 -9 17 0 Q 11 5 5 6" fill="#2388a9" stroke="#17384b" stroke-width="1.3"/>
         <circle r="8.5" fill="#f0d99a" stroke="#17384b" stroke-width="1.6"/>
         <ellipse cx="1" cy="3" rx="5" ry="4" fill="#f4d69a"/>
         <path d="M -3 -7 l -2 -6 l 5 3 l 4 -5 l 2 8" fill="#f3c34e" stroke="#17384b" stroke-width="1.1"/>
         <circle cx="3.6" cy="-2" r="1.8" fill="#fffdf2"/><circle cx="4" cy="-1.6" r=".8" fill="#172c3d"/>
         <path d="M 7 1 l 7 2 l -7 2 Z" fill="#f5a43b" stroke="#75442c" stroke-width=".8"/>
         <path d="M -3 8 v 3 m 5 -3 l 1 3" stroke="#b96e32" stroke-width="1.4" stroke-linecap="round"/>
       </g>`;

  return `<g transform="translate(${x} ${y}) scale(${scale})">
    <ellipse cx="0" cy="2" rx="47" ry="8" fill="#081625" opacity=".28"/>
    <g transform="scale(.75 1)">
      <path d="M -40 -22 L -37 -4 L -31 0 H 31 L 37 -4 L 40 -22 Z" fill="#6d7069" stroke="#304b57" stroke-width="2.2"/>
      <path d="M -36 -21 L -33 -6 H 33 L 36 -21 Z" fill="#9a9587" stroke="#304b57" stroke-width="1.4"/>
      <path d="M -31 -18 H 31" stroke="#e0d4bd" stroke-width="1.5" opacity=".85"/>
      <path d="M -35 -4 H 35 L 40 0 H -40 Z" fill="#c3bba6" stroke="#304b57" stroke-width="1.8"/>
      ${tentacles}
      <path d="M -20 -101 L -13 -108 L 0 -111 L 13 -108 L 20 -101 L 13 -92 L 0 -95 L -13 -92 Z" fill="#548d87" stroke="#304b57" stroke-width="2"/>
      <path d="M -15 -104 Q 0 -98 15 -104" fill="none" stroke="#9bc8bd" stroke-width="1.8"/>
      <path d="M -15 -109 C -28 -117 -36 -133 -37 -145" fill="none" stroke="#304b57" stroke-width="12" stroke-linecap="round"/>
      <path d="M -15 -109 C -28 -117 -36 -133 -37 -145" fill="none" stroke="#548d87" stroke-width="8" stroke-linecap="round"/>
      <path d="M -40 -143 L -41 -159 L -43 -171 M -43 -159 l 5 -1 M -46 -166 l 7 -1" fill="none" stroke="#654b3f" stroke-width="5" stroke-linecap="round"/>
      <path d="M -47 -166 l 8 0 M -49 -171 l 12 0" stroke="#e7bd58" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M -51 -174 L -48 -168 L -38 -168 L -35 -174 L -40 -172 L -43 -176 L -47 -172 Z" fill="#b88639" stroke="#304b57" stroke-width="1.3"/>
      <path d="M -48 -173 L -43 -175 L -38 -173" fill="none" stroke="#ffdf8a" stroke-width="1.2"/>
      ${torch}
      <path d="M 15 -119 C 24 -123 30 -122 37 -119" fill="none" stroke="#304b57" stroke-width="10" stroke-linecap="round"/>
      <path d="M 15 -119 C 24 -123 30 -122 37 -119" fill="none" stroke="#548d87" stroke-width="6.8" stroke-linecap="round"/>
      <g transform="translate(66 -119) scale(.82 ${lit ? '.82' : '-.82'})">
        <path d="M -35 -8 H -17 Q -11 -8 -10 -13 Q -9 -22 -4 -25 Q 2 -28 6 -23 Q 8 -19 5 -13 L 7 -11 Q 18 -13 22 -7 Q 26 -3 22 1 Q 25 6 20 10 Q 15 14 8 11 L -8 8 H -35 Z" fill="#659f98" stroke="#304b57" stroke-width="3.2" stroke-linejoin="round"/>
        <path d="M -36 -9 H -27 V 9 H -36 Z" fill="#e7bd58" stroke="#304b57" stroke-width="1.5"/>
        <path d="M -34 -7 V 7" stroke="#ffdf8a" stroke-width="1.2"/>
        <path d="M 15 -7 q 4 1 5 4 M 16 -1 q 4 1 5 4 M 13 5 q 4 1 5 4" stroke="#2f5a5a" stroke-width="1.2" fill="none" opacity=".8"/>
        <path d="M -7 -23 Q -2 -26 2 -23" fill="none" stroke="#9bc8bd" stroke-width="1.5"/>
      </g>
      <circle cx="0" cy="-119" r="27.5" fill="#376b69" stroke="#304b57" stroke-width="2.5"/>
      <circle cx="0" cy="-119" r="26" fill="#659f98" stroke="#304b57" stroke-width="1.8"/>
      <ellipse cx="-8" cy="-132" rx="9.5" ry="4.5" fill="#9bc8bd" opacity=".5"/>
      <g fill="#493d50" stroke="#304b57" stroke-width="1.5" stroke-linejoin="round">
        <path d="M -25 -135 L -31 -149 L -23 -147 L -20 -159 L -13 -147 L -9 -164 L -3 -148 L 3 -165 L 9 -147 L 16 -158 L 18 -145 L 26 -149 L 22 -134 Z"/>
      </g>
      <path d="M -24 -133 Q 0 -142 24 -133" fill="none" stroke="#b88639" stroke-width="4.1" stroke-linecap="round"/>
      <path d="M -22 -134 Q 0 -141 22 -134" fill="none" stroke="#ffdf8a" stroke-width="1.1"/>
      <g fill="#ffdf8a"><circle cx="-15" cy="-137" r="1.25"/><circle cx="-7" cy="-139" r="1.25"/><circle cx="1" cy="-139" r="1.25"/><circle cx="9" cy="-138" r="1.25"/><circle cx="17" cy="-136" r="1.25"/></g>
      <ellipse cx="-9" cy="-121" rx="6.3" ry="7" fill="#f2e5bf" stroke="#304b57" stroke-width="1.1"/>
      <ellipse cx="9" cy="-121" rx="6.3" ry="7" fill="#f2e5bf" stroke="#304b57" stroke-width="1.1"/>
      <circle cx="-8.6" cy="-120" r="2.65" fill="#2f5a5a"/><circle cx="9.4" cy="-120" r="2.65" fill="#2f5a5a"/>
      <circle cx="-9.5" cy="-121" r=".9" fill="#fff"/><circle cx="8.5" cy="-121" r=".9" fill="#fff"/>
      ${brows}${face}
    </g>
    ${bird}
  </g>`;
}

function bird(x: number, y: number, scale: number, pose: 'wide' | 'soar' | 'alert' = 'wide'): string {
  const wingRaise = pose === 'soar' ? -1 : pose === 'alert' ? -0.78 : -0.5;
  const beak = pose === 'alert'
    ? `<path d="M 26 -2 L 43 2 L 28 7 Z" fill="#f29a32" stroke="#75442c" stroke-width="2"/><path d="M 27 7 L 41 10 L 28 11 Z" fill="#d96b27" stroke="#75442c" stroke-width="1.6"/>`
    : `<path d="M 26 -3 L 43 2 L 27 6 Z" fill="#f5a43b" stroke="#75442c" stroke-width="2"/>`;
  return `<g transform="translate(${x} ${y}) scale(${scale * 0.84})">
    <ellipse cx="3" cy="26" rx="35" ry="7" fill="#081522" opacity=".25"/>
    <path d="M -12 7 L -36 2 L -28 15 L -13 13 Z" fill="#2388a9" stroke="#17384b" stroke-width="2.4"/>
    <path d="M -13 9 L -43 13 L -28 22 L -9 15 Z" fill="#f1bd4f" stroke="#17384b" stroke-width="2.2"/>
    <path d="M -11 9 L -38 25 L -18 24 L -6 15 Z" fill="#45bcd0" stroke="#17384b" stroke-width="2.2"/>
    <g transform="translate(-5 -7) rotate(${wingRaise * 40})">
      <path d="M 0 7 Q -15 -13 -30 -42 Q -15 -49 -7 -34 Q -5 -52 8 -44 Q 15 -56 21 -36 Q 33 -39 31 -15 Q 23 -4 10 13 Z" fill="#187b9c" stroke="#155d7a" stroke-width="3" stroke-linejoin="round"/>
      <path d="M -4 3 Q -18 -14 -26 -38 M 1 0 Q -5 -21 8 -41 M 8 7 Q 14 -14 26 -31" fill="none" stroke="#55c8d7" stroke-width="2.1" stroke-linecap="round" opacity=".85"/>
    </g>
    <g transform="translate(2 5) rotate(${pose === 'soar' ? -12 : 12})">
      <path d="M 0 4 Q 13 -20 34 -35 Q 45 -25 32 -9 Q 47 -8 43 8 Q 36 21 17 22 Z" fill="#45bcd0" stroke="#176b88" stroke-width="2.8" stroke-linejoin="round"/>
      <path d="M 6 7 Q 22 -7 37 -25 M 13 13 Q 29 5 42 2 M 18 17 Q 34 15 38 14" fill="none" stroke="#9ce4e4" stroke-width="1.7" stroke-linecap="round" opacity=".8"/>
    </g>
    <ellipse cx="1.8" cy="6.6" rx="31.2" ry="25.9" fill="#102e40" opacity=".22"/>
    <ellipse cx="0" cy="1.5" rx="30.5" ry="25.4" fill="#2388a9" stroke="#17384b" stroke-width="3"/>
    <ellipse cx="-3.8" cy="-2.2" rx="25.7" ry="19.7" fill="#36b0c8"/>
    <ellipse cx="-5.8" cy="-9" rx="14.7" ry="6.5" fill="#8edbe0" opacity=".5"/>
    <ellipse cx="7" cy="8.8" rx="18.9" ry="16.7" fill="#f4d69a"/>
    <path d="M 1 9 l -2 5 M 9 10 l -2 5 M 17 9 l -2 5" stroke="#b5e9df" stroke-width="1.5" stroke-linecap="round" opacity=".85"/>
    <g>
      <ellipse cx="5.8" cy="-9.9" rx="8.4" ry="9.8" fill="#fffdf2" stroke="#17384b" stroke-width="1.7"/>
      <ellipse cx="19" cy="-6.6" rx="7.2" ry="8.4" fill="#fffdf2" stroke="#17384b" stroke-width="1.7"/>
      <circle cx="7" cy="-8.8" r="3.8" fill="#172c3d"/><circle cx="20.2" cy="-5.8" r="3.3" fill="#172c3d"/>
      <circle cx="5.9" cy="-10.3" r="1.1" fill="#fff"/><circle cx="18.9" cy="-7.1" r="1" fill="#fff"/>
      <path d="M -2 -21 L 6 -23.5 L 14 -21 M 14 -17.5 L 20 -18.5 L 26 -15" fill="none" stroke="#243746" stroke-width="2.5" stroke-linecap="round"/>
    </g>
    ${beak}
    <path d="M 2 -18 L 0 -29 L 7 -20 L 10 -26 L 14 -17 Z" fill="#f3c34e" stroke="#17384b" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M -12 21 L -13 28 L -21 30 M 8 24 L 10 30 L 17 31" fill="none" stroke="#b96e32" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
  </g>`;
}

function cannon(x: number, y: number, scale = 1, aim = 0): string {
  const spokes = Array.from({ length: 10 }, (_, index) => {
    const angle = (index * Math.PI) / 5 + Math.PI / 10;
    const x1 = Math.cos(angle) * 9;
    const y1 = Math.sin(angle) * 9;
    const x2 = Math.cos(angle) * 29;
    const y2 = Math.sin(angle) * 29;
    return `<path d="M ${x1.toFixed(2)} ${y1.toFixed(2)} L ${x2.toFixed(2)} ${y2.toFixed(2)}" stroke="#653a25" stroke-width="4.2" stroke-linecap="round"/>`;
  }).join('');
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    <ellipse cx="7" cy="45" rx="49" ry="12" fill="#081522" opacity=".32"/>
    <g transform="translate(5 -17) rotate(${aim})">
      <path d="M -8 -10.8 L 51 -8.2 L 69 -9.5 L 73 -7.5 L 73 7.5 L 69 9.5 L 51 8.2 L -8 10.8 Z" fill="#151c1e"/>
      <path d="M -5 -8.1 L 50 -6.4 L 68 -7.3 L 70 -5.8 L 70 5.8 L 68 7.3 L 50 6.4 L -5 8.1 Z" fill="#40584d" stroke="#17221e" stroke-width="1.6"/>
      <path d="M 3 -6.4 L 39 -5.2 L 45 -5.1 L 11 -4.1 Z" fill="#82968a" opacity=".88"/>
      <rect x="6" y="-10.4" width="5" height="20.8" rx="1.6" fill="#b88e50"/>
      <rect x="58" y="-9.9" width="7" height="19.8" rx="1.8" fill="#d0a361"/>
      <path d="M 60 -8.8 V 8.8 M 67.5 -7.8 V 7.8" stroke="#553b27" stroke-width="1"/>
      <path d="M 67.5 -7.8 V 7.8" stroke="#e2bc76" stroke-width="1.6"/>
      <rect x="70.2" y="-4.4" width="2.4" height="8.8" rx="1" fill="#080d0f"/>
    </g>
    <circle r="42" fill="#252b30" stroke="#11171b" stroke-width="3.2"/>
    <circle r="36.5" fill="#8c542f" stroke="#d1a05a" stroke-width="2.2"/>
    <circle cx="-1" cy="-1.5" r="31.7" fill="#b77843"/>
    <circle cx="-7" cy="-10" r="21" fill="#d19a58" opacity=".42"/>
    ${spokes}
    <circle r="29.8" fill="none" stroke="#e0b476" stroke-width="1.2" opacity=".78"/>
    <circle r="12.5" fill="#543322"/><circle r="9.5" fill="#d7ad69" stroke="#684326" stroke-width="1.8"/>
    <circle cx="-2.4" cy="-3" r="2.4" fill="#f0cd88" opacity=".85"/>
    <g fill="#e3bd79">${Array.from({ length: 8 }, (_, index) => {
      const a = index * Math.PI / 4;
      return `<circle cx="${(Math.cos(a) * 34).toFixed(2)}" cy="${(Math.sin(a) * 34).toFixed(2)}" r="1.45"/>`;
    }).join('')}</g>
    <circle cx="10" cy="-18" r="10.2" fill="#3c2a20" stroke="#211c19" stroke-width="1.8"/>
    <circle cx="10" cy="-18" r="7.1" fill="#b98549" stroke="#f0c77d" stroke-width="1.2"/>
    <circle cx="10" cy="-18" r="3.2" fill="#503425"/><circle cx="8.2" cy="-20" r="1.35" fill="#f0cd88"/>
    <g>
      <path d="M -12 -24 L -12.5 -47 L -13 -54" fill="none" stroke="#302a25" stroke-width="10.5" stroke-linecap="round"/>
      <path d="M -12 -24 L -12.5 -47 L -13 -54" fill="none" stroke="#92754c" stroke-width="6.8" stroke-linecap="round"/>
      <path d="M -13.1 -27 L -13.1 -43 M -11.5 -48 L -14.8 -55" fill="none" stroke="#e1c48b" stroke-width="1.8" opacity=".85"/>
      <circle cx="-12.2" cy="-45.8" r="6.1" fill="#332820"/><circle cx="-12.2" cy="-45.8" r="4.4" fill="#c49b5c"/><circle cx="-12.2" cy="-45.8" r="2.4" fill="#5e4932"/>
      <circle cx="-12.1" cy="-27.8" r="5.6" fill="#332820"/><circle cx="-12.1" cy="-27.8" r="3.9" fill="#d2ab6e"/><circle cx="-12.1" cy="-27.8" r="2.1" fill="#4c3828"/>
      <circle cx="-13" cy="-69" r="12.6" fill="#3d2c22"/><circle cx="-13" cy="-69" r="11.5" fill="#d6ad6b"/>
      <circle cx="-13" cy="-69.3" r="9.5" fill="#fdf8e8" stroke="#6a4b35" stroke-width="1.2"/>
      <circle cx="-9.2" cy="-68.4" r="5.1" fill="#23526a"/><circle cx="-8.5" cy="-68.1" r="3.3" fill="#101b23"/>
      <circle cx="-11" cy="-70.3" r="1.8" fill="#fff"/><circle cx="-6.4" cy="-66.5" r=".8" fill="#fff" opacity=".65"/>
      <path d="M -20.5 -79.5 L -7.5 -80.7" stroke="#533b2a" stroke-width="2.2" stroke-linecap="round"/>
    </g>
  </g>`;
}

function bot(x: number, y: number, scale: number): string {
  const key = `comic-patrol-${Math.round(x)}-${Math.round(y)}`;
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    <defs><radialGradient id="${key}-shell" cx="31%" cy="23%" r="82%"><stop offset="0" stop-color="#ffdce7"/><stop offset=".2" stop-color="#f58ba8"/><stop offset=".52" stop-color="#e96b91"/><stop offset=".82" stop-color="#cf4d79"/><stop offset="1" stop-color="#9b315b"/></radialGradient></defs>
    <ellipse cx="3" cy="31" rx="28" ry="7" fill="#071421" opacity=".28"/>
    <circle r="29" fill="#5b2637" stroke="#371e2c" stroke-width="2.5"/>
    <circle r="26.8" fill="url(#${key}-shell)"/>
    <ellipse cx="-8" cy="-15" rx="12" ry="5" fill="#fff0f3" opacity=".3" transform="rotate(-22 -8 -15)"/>
    <ellipse cx="-17" cy="7" rx="4" ry="2.2" fill="#ffbacb" opacity=".23"/>
    <ellipse cx="17" cy="7" rx="4" ry="2.2" fill="#8e294f" opacity=".14"/>
    <g>
      <ellipse cx="-8" cy="-7" rx="6.3" ry="7.2" fill="#fffbf7" stroke="#6d2543" stroke-width=".75"/>
      <ellipse cx="8" cy="-7" rx="6.3" ry="7.2" fill="#fffbf7" stroke="#6d2543" stroke-width=".75"/>
      <circle cx="-6.2" cy="-6.5" r="3.25" fill="#21131d"/><circle cx="6.2" cy="-6.5" r="3.25" fill="#21131d"/>
      <circle cx="-7.1" cy="-7.7" r="1" fill="#fff"/><circle cx="5.3" cy="-7.7" r="1" fill="#fff"/>
    </g>
    <path d="M -17 -15 L -6 -11 M 6 -11 L 17 -15" fill="none" stroke="#65263f" stroke-width="3.4" stroke-linecap="round"/>
    <path d="M -10 14 Q 0 7 10 14" fill="none" stroke="#512b3c" stroke-width="3.2" stroke-linecap="round"/>
    <path d="M -11 -29 Q 0 -33 11 -29 L 9 -24 H -9 Z" fill="#f4b65b" stroke="#6a3943" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M -8 -28 Q 0 -30 8 -28" fill="none" stroke="#ffe2a0" stroke-width="1.3" stroke-linecap="round"/>
  </g>`;
}

function acidKing(x: number, y: number, radius: number, prefix: string): string {
  const key = `${idPart(prefix)}-acid-king-${Math.round(x)}-${Math.round(y)}`;
  return `<g transform="translate(${x} ${y})">
    <defs><radialGradient id="${key}-body" cx="31%" cy="23%" r="82%"><stop offset="0" stop-color="#8ab66b"/><stop offset=".28" stop-color="#477d4c"/><stop offset=".72" stop-color="#315f3d"/><stop offset="1" stop-color="#183b2c"/></radialGradient></defs>
    <ellipse cx="4" cy="${radius * .91}" rx="${radius * .84}" ry="${radius * .18}" fill="#061321" opacity=".3"/>
    <path d="M ${-radius * .68} ${-radius * .62} L ${-radius * .78} ${-radius * 1.08} L ${-radius * .36} ${-radius * .77} L ${-radius * .12} ${-radius * 1.28} L ${radius * .1} ${-radius * .76} L ${radius * .43} ${-radius * 1.08} L ${radius * .7} ${-radius * .61} L ${radius * .48} ${-radius * .48} H ${-radius * .48} Z" fill="#a0c95d" stroke="#31573e" stroke-width="${Math.max(3, radius * .075)}" stroke-linejoin="round"/>
    <circle r="${radius}" fill="url(#${key}-body)" stroke="#244a34" stroke-width="${Math.max(3, radius * .065)}"/>
    <ellipse cx="${-radius * .22}" cy="${-radius * .43}" rx="${radius * .42}" ry="${radius * .18}" fill="#c0e18a" opacity=".2"/>
    <ellipse cx="${-radius * .27}" cy="${-radius * .2}" rx="${radius * .12}" ry="${radius * .15}" fill="#fbf5d8"/>
    <ellipse cx="${radius * .27}" cy="${-radius * .2}" rx="${radius * .12}" ry="${radius * .15}" fill="#fbf5d8"/>
    <circle cx="${-radius * .24}" cy="${-radius * .18}" r="${radius * .064}" fill="#20342c"/><circle cx="${radius * .3}" cy="${-radius * .18}" r="${radius * .064}" fill="#20342c"/>
    <circle cx="${-radius * .26}" cy="${-radius * .23}" r="${radius * .022}" fill="#fff"/><circle cx="${radius * .28}" cy="${-radius * .23}" r="${radius * .022}" fill="#fff"/>
    <path d="M ${-radius * .46} ${-radius * .38} L ${-radius * .12} ${-radius * .31} M ${radius * .1} ${-radius * .31} L ${radius * .46} ${-radius * .38}" fill="none" stroke="#203d2c" stroke-width="${Math.max(2.5, radius * .075)}" stroke-linecap="round"/>
    <path d="M ${-radius * .56} ${radius * .17} C ${-radius * .42} ${radius * .03} ${-radius * .2} ${radius * .08} 0 ${radius * .19} C ${radius * .2} ${radius * .08} ${radius * .42} ${radius * .03} ${radius * .56} ${radius * .17} C ${radius * .43} ${radius * .22} ${radius * .33} ${radius * .34} ${radius * .18} ${radius * .31} C ${radius * .07} ${radius * .29} ${radius * .04} ${radius * .24} 0 ${radius * .23} C ${-radius * .04} ${radius * .24} ${-radius * .07} ${radius * .29} ${-radius * .18} ${radius * .31} C ${-radius * .33} ${radius * .34} ${-radius * .43} ${radius * .22} ${-radius * .56} ${radius * .17} Z" fill="#203f2c" stroke="#173628" stroke-width="${Math.max(2, radius * .045)}" stroke-linejoin="round"/>
    <path d="M ${-radius * .09} ${radius * .36} H ${radius * .08}" stroke="#193a2b" stroke-width="${Math.max(2, radius * .04)}" stroke-linecap="round"/>
    <path d="M ${-radius * .77} ${-radius * .31} Q ${-radius * .98} ${-radius * .2} ${-radius * .91} ${radius * .02} M ${radius * .77} ${-radius * .31} Q ${radius * .98} ${-radius * .2} ${radius * .91} ${radius * .02}" fill="none" stroke="#74a95b" stroke-width="${Math.max(2, radius * .035)}" opacity=".55"/>
  </g>`;
}

function demon(x: number, y: number, radius: number, prefix: string, scale = 1): string {
  const key = `${idPart(prefix)}-zap-imp-${Math.round(x)}-${Math.round(y)}`;
  const wing = (side: -1 | 1): string => `<g transform="translate(${side * radius * .58} ${-radius * .12}) scale(${side} 1)">
    <path d="M 0 0 L ${radius * .42} ${-radius * .62} L ${radius * .78} ${-radius * .94} L ${radius * 1.48} ${-radius * .56} L ${radius * 1.31} ${-radius * .24} L ${radius * 1.16} ${radius * .03} L ${radius * .99} ${-radius * .13} L ${radius * .82} ${radius * .23} L ${radius * .62} ${radius * .02} L ${radius * .43} ${radius * .34} L ${radius * .25} ${radius * .12} Z" fill="#35104d" stroke="#260b39" stroke-width="${Math.max(2, radius * .065)}" stroke-linejoin="round"/>
    <path d="M ${radius * .08} ${radius * .01} L ${radius * .44} ${-radius * .53} L ${radius * .78} ${-radius * .82} L ${radius * 1.35} ${-radius * .53} L ${radius * 1.19} ${-radius * .25} L ${radius * 1.03} ${-radius * .04} L ${radius * .83} ${radius * .13} L ${radius * .63} ${-radius * .06} L ${radius * .44} ${radius * .23} L ${radius * .27} ${radius * .06} Z" fill="#65218a"/>
    <path d="M ${radius * .08} ${radius * .02} L ${radius * .78} ${-radius * .88} M ${radius * .08} ${radius * .02} L ${radius * 1.42} ${-radius * .53} M ${radius * .08} ${radius * .02} L ${radius * 1.12} 0 M ${radius * .08} ${radius * .02} L ${radius * .82} ${radius * .2} M ${radius * .08} ${radius * .02} L ${radius * .43} ${radius * .31}" fill="none" stroke="#c276e5" stroke-width="${Math.max(1.2, radius * .045)}" stroke-linecap="round" opacity=".9"/>
    <path d="M ${radius * .42} ${-radius * .62} L ${radius * .78} ${-radius * .94}" fill="none" stroke="#e0a0f5" stroke-width="${Math.max(1, radius * .035)}" stroke-linecap="round"/>
  </g>`;
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    <defs><radialGradient id="${key}-body" cx="30%" cy="22%" r="82%"><stop offset="0" stop-color="#d991f0"/><stop offset=".25" stop-color="#b45be0"/><stop offset=".7" stop-color="#7f31b5"/><stop offset="1" stop-color="#4b176d"/></radialGradient></defs>
    ${wing(-1)}${wing(1)}
    <path d="M ${-radius * .72} ${radius * .46} L ${-radius * 1.05} ${radius * .63} L ${-radius * 1.16} ${radius * .38}" fill="none" stroke="#35104d" stroke-width="${Math.max(2, radius * .095)}" stroke-linecap="round" stroke-linejoin="round"/>
    <ellipse cx="${-radius * 1.15}" cy="${radius * .35}" rx="${radius * .1}" ry="${radius * .085}" fill="#9a4bd0"/>
    <path d="M ${-radius * .42} ${-radius * .6} L ${-radius * .32} ${-radius * 1.04} Q ${-radius * .62} ${-radius * 1.39} ${-radius * .8} ${-radius * 1.39} Q ${-radius * .7} ${-radius * 1.15} ${-radius * .68} ${-radius * .88} L ${-radius * .54} ${-radius * .52} Z M ${radius * .42} ${-radius * .6} L ${radius * .32} ${-radius * 1.04} Q ${radius * .62} ${-radius * 1.39} ${radius * .8} ${-radius * 1.39} Q ${radius * .7} ${-radius * 1.15} ${radius * .68} ${-radius * .88} L ${radius * .54} ${-radius * .52} Z" fill="#e6c6f2" stroke="#35104d" stroke-width="${Math.max(1.6, radius * .06)}" stroke-linejoin="round"/>
    <circle r="${radius}" fill="#35104d" stroke="#260b39" stroke-width="${Math.max(2, radius * .065)}"/>
    <circle r="${radius * .95}" fill="#4b176d"/>
    <ellipse cx="${-radius * .13}" cy="${-radius * .16}" rx="${radius * .84}" ry="${radius * .8}" fill="url(#${key}-body)"/>
    <ellipse cx="${-radius * .22}" cy="${-radius * .4}" rx="${radius * .6}" ry="${radius * .365}" fill="#b45be0" opacity=".3"/>
    <ellipse cx="${-radius * .31}" cy="${-radius * .59}" rx="${radius * .36}" ry="${radius * .12}" fill="#e5b3ff" opacity=".4"/>
    <ellipse cx="${-radius * .31}" cy="${-radius * .2}" rx="${radius * .26}" ry="${radius * .27}" fill="#fff8ff" stroke="#35104d" stroke-width="${Math.max(1.2, radius * .045)}"/>
    <ellipse cx="${radius * .25}" cy="${-radius * .23}" rx="${radius * .29}" ry="${radius * .3}" fill="#fff8ff" stroke="#35104d" stroke-width="${Math.max(1.2, radius * .045)}"/>
    <ellipse cx="${-radius * .16}" cy="${-radius * .16}" rx="${radius * .11}" ry="${radius * .13}" fill="#211029"/><ellipse cx="${radius * .21}" cy="${-radius * .19}" rx="${radius * .13}" ry="${radius * .15}" fill="#211029"/>
    <circle cx="${-radius * .2}" cy="${-radius * .23}" r="${radius * .04}" fill="#fff"/><circle cx="${radius * .17}" cy="${-radius * .27}" r="${radius * .04}" fill="#fff"/>
    <path d="M ${-radius * .57} ${-radius * .53} L ${-radius * .13} ${-radius * .59} M ${radius * .03} ${-radius * .6} L ${radius * .53} ${-radius * .51}" fill="none" stroke="#35104d" stroke-width="${Math.max(2, radius * .09)}" stroke-linecap="round"/>
    <ellipse cx="${radius * .06}" cy="${radius * .37}" rx="${radius * .295}" ry="${radius * .16}" fill="#230b2e"/>
    <path d="M ${-radius * .13} ${radius * .27} L ${-radius * .02} ${radius * .27} L ${-radius * .1} ${radius * .43} Z M ${radius * .2} ${radius * .28} L ${radius * .32} ${radius * .28} L ${radius * .25} ${radius * .43} Z" fill="#ffe9fa"/>
    <path d="M ${-radius * .19} ${radius * .48} L ${radius * .22} ${radius * .5}" stroke="#4a155d" stroke-width="${Math.max(1, radius * .045)}" stroke-linecap="round"/>
    <path d="M ${radius * .95} ${radius * .55} L ${radius * 1.17} ${-radius * 1.28}" stroke="#3a2546" stroke-width="${Math.max(2, radius * .085)}" stroke-linecap="round"/>
    <path d="M ${radius * .93} ${radius * .38} L ${radius * 1.15} ${-radius * 1.2}" stroke="#f4c8ff" stroke-width="${Math.max(1, radius * .045)}" stroke-linecap="round" opacity=".9"/>
    <path d="M ${radius * 1.17} ${-radius * .76} L ${radius * .83} ${-radius * 1.18} L ${radius * .85} ${-radius * .73} L ${radius * 1.17} ${-radius * 1.04} L ${radius * 1.46} ${-radius * .73} L ${radius * 1.44} ${-radius * 1.18} L ${radius * 1.17} ${-radius * .76}" fill="none" stroke="#a44bd2" stroke-width="${Math.max(2, radius * .075)}" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="${radius * 1.17}" cy="${-radius * 1.2}" r="${radius * .065}" fill="#f5d8ff"/>
    <ellipse cx="${radius * .93}" cy="${radius * .32}" rx="${radius * .115}" ry="${radius * .1}" fill="#f1a1e8" stroke="#35104d" stroke-width="${Math.max(1, radius * .04)}"/>
  </g>`;
}

function acidBrewingRig(prefix: string): string {
  const key = `${idPart(prefix)}-acid-distillery`;
  return `<g>
    <defs>
      <linearGradient id="${key}-glass" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#8ebfc4" stop-opacity=".5"/>
        <stop offset=".18" stop-color="#e1f6e8" stop-opacity=".27"/>
        <stop offset=".52" stop-color="#b9e5e2" stop-opacity=".1"/>
        <stop offset=".84" stop-color="#e5f7ea" stop-opacity=".3"/>
        <stop offset="1" stop-color="#6c9fa7" stop-opacity=".58"/>
      </linearGradient>
      <linearGradient id="${key}-acid" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#d5ff82"/>
        <stop offset=".25" stop-color="#a9ec55"/>
        <stop offset=".72" stop-color="#63bd46"/>
        <stop offset="1" stop-color="#287a48"/>
      </linearGradient>
      <linearGradient id="${key}-coolant" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#8ff3e8"/>
        <stop offset=".38" stop-color="#43b9d1"/>
        <stop offset="1" stop-color="#286caa"/>
      </linearGradient>
      <radialGradient id="${key}-flame" cx="50%" cy="78%" r="70%">
        <stop offset="0" stop-color="#fff5a8"/>
        <stop offset=".38" stop-color="#ffbf55"/>
        <stop offset="1" stop-color="#e76a3d" stop-opacity=".05"/>
      </radialGradient>
      <clipPath id="${key}-flask-clip">
        <path d="M 306 157 H 344 V 181 C 363 195 381 217 378 244 C 375 267 355 281 325 281 C 295 281 275 267 272 244 C 269 217 287 195 306 181 Z"/>
      </clipPath>
      <clipPath id="${key}-receiver-clip">
        <path d="M 426 199 H 450 V 211 C 458 222 466 236 462 249 C 459 261 450 267 438 267 C 426 267 417 261 414 249 C 410 236 418 222 426 211 Z"/>
      </clipPath>
      <clipPath id="${key}-condenser-clip">
        <rect x="382" y="87" width="31" height="84" rx="13"/>
      </clipPath>
    </defs>

    <!-- A compact workshop frame, bolted into the rock beneath the glassware. -->
    <path d="M 282 192 L 268 295 M 366 192 L 382 295" fill="none" stroke="#263b45" stroke-width="10" stroke-linecap="round"/>
    <path d="M 282 192 L 268 295 M 366 192 L 382 295" fill="none" stroke="#8a9b91" stroke-width="3" stroke-linecap="round" opacity=".8"/>
    <path d="M 258 298 Q 325 288 392 298 L 402 310 Q 325 320 248 310 Z" fill="#293b47" stroke="#172b38" stroke-width="5" stroke-linejoin="round"/>
    <path d="M 264 300 Q 325 293 386 300" fill="none" stroke="#b08b61" stroke-width="4" stroke-linecap="round"/>
    <circle cx="270" cy="305" r="3" fill="#e0c18b"/><circle cx="380" cy="305" r="3" fill="#e0c18b"/>

    <!-- Heated burner and copper cradle. -->
    <ellipse cx="325" cy="292" rx="45" ry="10" fill="#091722" opacity=".48"/>
    <path d="M 295 292 Q 287 278 304 265 Q 310 256 308 248 Q 327 260 327 274 Q 339 260 346 250 Q 359 274 349 292 Z" fill="url(#${key}-flame)" opacity=".95"/>
    <path d="M 314 290 Q 306 277 320 262 Q 327 275 329 284 Q 338 275 340 266 Q 350 284 338 294 Z" fill="#ffb34f" stroke="#e57942" stroke-width="2"/>
    <path d="M 322 288 Q 317 278 327 270 Q 336 281 330 291 Z" fill="#fff2a1" opacity=".95"/>
    <path d="M 284 288 H 366 L 360 299 H 290 Z" fill="#53636a" stroke="#263b46" stroke-width="4"/>
    <path d="M 295 288 V 279 M 355 288 V 279" stroke="#c59c62" stroke-width="6" stroke-linecap="round"/>

    <!-- Brass supports and the lower retaining ring. -->
    <path d="M 278 216 H 372" stroke="#9f774b" stroke-width="9" stroke-linecap="round"/>
    <path d="M 278 212 H 372" stroke="#e0bd79" stroke-width="2.5" stroke-linecap="round" opacity=".8"/>
    <path d="M 286 215 L 280 232 M 364 215 L 370 232" stroke="#b88953" stroke-width="5" stroke-linecap="round"/>

    <!-- Cooling condenser: blue coolant surrounds a clearly continuous glass coil. -->
    <rect x="379" y="83" width="37" height="91" rx="17" fill="#91c1c5" fill-opacity=".16" stroke="#a9d8d8" stroke-width="4"/>
    <g clip-path="url(#${key}-condenser-clip)">
      <path d="M 381 109 Q 397 102 414 109 V 174 H 381 Z" fill="#328cae" opacity=".28"/>
      <path d="M 381 112 Q 397 105 414 112 V 174 H 381 Z" fill="url(#${key}-coolant)" opacity=".82"/>
      <path d="M 382 111 Q 397 104 413 111" fill="none" stroke="#c9fff2" stroke-width="2.5" opacity=".88"/>
      <g fill="#d5fff9" opacity=".8">
        <circle cx="388" cy="124" r="2.1"/><circle cx="406" cy="137" r="2.7"/>
        <circle cx="389" cy="151" r="1.7"/><circle cx="405" cy="160" r="2.2"/>
      </g>
    </g>
    <path d="M 326 133 V 105 Q 326 88 344 88 H 384 C 403 88 407 99 397 105 C 387 111 387 119 397 125 C 407 131 407 139 397 145 C 387 151 387 159 398 165 V 180 Q 398 190 411 190 H 438 V 205" fill="none" stroke="#426775" stroke-width="13" stroke-linecap="round" stroke-linejoin="round" opacity=".52"/>
    <path d="M 326 133 V 105 Q 326 88 344 88 H 384 C 403 88 407 99 397 105 C 387 111 387 119 397 125 C 407 131 407 139 397 145 C 387 151 387 159 398 165 V 180 Q 398 190 411 190 H 438 V 205" fill="none" stroke="#c8e7e4" stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M 326 130 V 105 Q 326 91 344 91 H 384 C 399 91 402 100 394 105 C 386 110 386 118 394 123 C 402 128 402 137 394 143 C 386 149 386 157 395 162" fill="none" stroke="#f4fff5" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/>
    <path d="M 384 93 Q 397 87 411 95 M 384 164 Q 398 171 411 164" fill="none" stroke="#e3f7ed" stroke-width="2.5" opacity=".8"/>
    <path d="M 377 96 H 369 M 417 151 H 426" stroke="#9ed0c8" stroke-width="5" stroke-linecap="round"/>

    <!-- Receiving flask catches the first distilled drops. -->
    <path d="M 426 199 H 450 V 211 C 458 222 466 236 462 249 C 459 261 450 267 438 267 C 426 267 417 261 414 249 C 410 236 418 222 426 211 Z" fill="url(#${key}-glass)" stroke="#b8dfdc" stroke-width="4"/>
    <g clip-path="url(#${key}-receiver-clip)">
      <path d="M 414 239 Q 427 234 439 239 T 464 239 L 466 269 H 412 Z" fill="url(#${key}-acid)" opacity=".92"/>
      <circle cx="430" cy="245" r="3.5" fill="#e2ff9e"/><circle cx="448" cy="253" r="2.8" fill="#d5ff87"/>
    </g>
    <path d="M 426 200 H 450 M 422 215 Q 414 236 421 249" fill="none" stroke="#effff1" stroke-width="2.5" stroke-linecap="round" opacity=".82"/>
    <path d="M 414 268 H 462" stroke="#a6c8c0" stroke-width="3" opacity=".5"/>

    <!-- Main round-bottom glass retort. -->
    <path d="M 306 157 H 344 V 181 C 363 195 381 217 378 244 C 375 267 355 281 325 281 C 295 281 275 267 272 244 C 269 217 287 195 306 181 Z" fill="url(#${key}-glass)" stroke="#b6dedb" stroke-width="5"/>
    <g clip-path="url(#${key}-flask-clip)">
      <path d="M 271 224 C 288 215 302 226 316 222 C 332 217 346 217 360 222 C 368 225 374 224 380 221 L 383 286 H 268 Z" fill="url(#${key}-acid)"/>
      <path d="M 275 224 C 291 216 303 228 318 223 C 334 218 350 218 365 224" fill="none" stroke="#e3ff9f" stroke-width="5" stroke-linecap="round" opacity=".9"/>
      <g fill="#dfff9b" opacity=".9">
        <circle cx="299" cy="244" r="5"/><circle cx="311" cy="258" r="3.3"/><circle cx="328" cy="238" r="4.3"/><circle cx="345" cy="255" r="5.1"/><circle cx="360" cy="239" r="3"/>
      </g>
      <g fill="#f2ffba" opacity=".82"><circle cx="305" cy="237" r="1.7"/><circle cx="335" cy="253" r="1.9"/><circle cx="355" cy="231" r="1.6"/><circle cx="321" cy="269" r="1.5"/></g>
      <path d="M 292 249 Q 306 237 320 247 T 350 246" fill="none" stroke="#f2ffb3" stroke-width="2" opacity=".48"/>
    </g>
    <path d="M 286 206 Q 280 225 283 243 M 291 196 Q 296 187 303 183" fill="none" stroke="#f1fff0" stroke-width="4" stroke-linecap="round" opacity=".7"/>
    <path d="M 365 199 Q 376 218 373 235" fill="none" stroke="#e5fff2" stroke-width="3" stroke-linecap="round" opacity=".62"/>
    <path d="M 306 157 H 344 V 181" fill="none" stroke="#eafaf0" stroke-width="3" opacity=".85"/>

    <!-- Neck, stopper and secure brass collar. -->
    <path d="M 306 158 H 344 V 181 H 306 Z" fill="url(#${key}-glass)" stroke="#b6dedb" stroke-width="4"/>
    <path d="M 303 153 H 347 V 161 H 303 Z" fill="#bd925a" stroke="#604b3c" stroke-width="3"/>
    <path d="M 307 151 V 143 Q 307 138 313 138 H 337 Q 343 138 343 143 V 151 Z" fill="#906747" stroke="#4b4038" stroke-width="4"/>
    <path d="M 312 143 H 338" stroke="#d5b17b" stroke-width="3" stroke-linecap="round" opacity=".8"/>
    <rect x="310" y="158" width="30" height="5" rx="2.5" fill="#e1c080" opacity=".85"/>

    <!-- A few rising vapour wisps and suspended droplets. -->
    <path d="M 292 122 C 274 108 291 97 286 84 M 355 74 C 371 61 360 50 369 40" fill="none" stroke="#b8ef96" stroke-width="4" stroke-linecap="round" opacity=".42"/>
    <circle cx="282" cy="137" r="4" fill="#b7f27d" opacity=".7"/><circle cx="365" cy="57" r="3" fill="#d7ff9a" opacity=".62"/>
    <circle cx="406" cy="184" r="3.5" fill="#b8ef8a" opacity=".8"/>
  </g>`;
}

function lightning(x: number, y: number, scale = 1, color = '#c4a4ff'): string {
  return `<g transform="translate(${x} ${y}) scale(${scale})"><path d="M 10 -68 L -24 2 H 7 L -7 68 L 49 -12 H 18 L 42 -68 Z" fill="${color}" stroke="#644a9a" stroke-width="5" stroke-linejoin="round"/><path d="M 5 -48 L -10 -4 H 15 L 7 29" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="5" stroke-linecap="round"/></g>`;
}

function background(p: Palette, prefix: string, variant = 'space'): string {
  const planets = variant === 'home'
    ? `${distantPlanet(92, 82, 27, '#526d87')}${distantPlanet(548, 83, 46, '#516b7f')}`
    : variant === 'industrial'
      ? `${distantPlanet(83, 92, 35, '#344f62')}${distantPlanet(557, 70, 24, '#526a71')}`
      : `${distantPlanet(84, 87, 22, '#506982')}${distantPlanet(560, 105, 37, '#384f69')}`;
  return `<rect width="640" height="360" fill="url(#${prefix}-sky)"/>
    <circle cx="${variant === 'home' ? 485 : 500}" cy="${variant === 'home' ? 135 : 90}" r="190" fill="url(#${prefix}-glow)"/>
    <path d="M 0 220 Q 125 155 245 202 T 476 190 T 640 201" fill="none" stroke="#a9c5d6" stroke-opacity=".045" stroke-width="44"/>
    ${planets}${stars(prefix, variant === 'space' ? 19 : 14, prefix.length)}
    <g fill="none" stroke="#c6d9e2" stroke-opacity=".12"><path d="M -30 148 Q 180 32 364 106" stroke-width="1.5"/><path d="M 316 52 Q 472 2 682 90" stroke-width="1.2"/></g>`;
}

function villageBuildings(withAcidLeagueFlag = false): string {
  return `<g>
    <path d="M 24 265 C 58 248 87 246 118 254 C 151 241 184 242 215 252 C 246 241 276 243 307 252 C 340 240 370 241 401 252 C 432 241 466 245 497 255 C 532 244 569 248 615 266 L 623 290 H 18 Z" fill="#293c4f" opacity=".8"/>
    ${house(115, 255, 0.9, 'dark')}${house(286, 242, 0.72, 'dark')}${house(502, 256, 0.84, 'dark')}
    ${withAcidLeagueFlag ? '' : signalLighthouse(320, 267, 0.9)}
  </g>`;
}

function factoryExterior(p: Palette): string {
  return `<g>
    <path d="M 42 275 L 73 226 L 115 205 L 151 222 L 195 181 L 247 203 L 284 171 L 328 205 L 385 171 L 425 202 L 470 181 L 520 214 L 594 242 L 625 293 Z" fill="#2a4050" stroke="#172a3a" stroke-width="6"/>
    <rect x="97" y="175" width="447" height="119" rx="9" fill="#485966" stroke="#253c4a" stroke-width="8"/>
    <path d="M 118 174 V 133 H 185 V 175 M 424 175 V 120 H 492 V 175" fill="none" stroke="#7abf77" stroke-width="15" stroke-linejoin="round"/>
    <path d="M 119 134 H 185 M 424 121 H 492" stroke="#b4e782" stroke-width="5" opacity=".6"/>
    <rect x="213" y="195" width="86" height="96" rx="35" fill="#75bf79" stroke="#2e664e" stroke-width="6"/><rect x="225" y="207" width="62" height="32" rx="13" fill="#b0e98a" opacity=".75"/>
    <rect x="329" y="210" width="73" height="81" rx="25" fill="#6fbc79" stroke="#2e664e" stroke-width="6"/><path d="M 339 232 H 392" stroke="#d3f0aa" stroke-width="8" opacity=".5"/>
    <path d="M 151 178 V 151 Q 151 138 164 138 H 199 M 466 175 V 157 Q 466 146 480 146 H 528" fill="none" stroke="#94dc83" stroke-width="8"/>
    <g fill="#9fe179"><circle cx="136" cy="200" r="5"/><circle cx="155" cy="200" r="5"/><circle cx="174" cy="200" r="5"/></g>
    <path d="M 83 293 H 568" stroke="#a8d48a" stroke-width="6" opacity=".4"/>
  </g>`;
}

function outpostStructure(): string {
  return `<g>
    <path d="M 38 277 L 63 225 L 118 196 L 160 212 L 210 172 L 259 200 L 312 153 L 357 185 L 412 153 L 462 191 L 515 166 L 598 226 L 623 291 Z" fill="#293c4b" stroke="#172b3a" stroke-width="7"/>
    <rect x="54" y="190" width="534" height="112" rx="10" fill="#405565" stroke="#172a3a" stroke-width="8"/>
    <path d="M 90 190 V 115 H 178 V 190 M 438 190 V 101 H 530 V 190" fill="#394c5a" stroke="#83c878" stroke-width="10"/>
    <path d="M 92 116 H 178 M 440 102 H 530" stroke="#b5e68b" stroke-width="5"/>
    <path d="M 275 190 V 119 H 361 V 190" fill="#142a38" stroke="#91d37b" stroke-width="7"/>
    <path d="M 289 178 V 136 H 347 V 178" fill="#243d49" stroke="#334c57" stroke-width="4"/>
    <g fill="#b3e582"><circle cx="78" cy="218" r="7"/><circle cx="102" cy="218" r="7"/><circle cx="126" cy="218" r="7"/><circle cx="514" cy="218" r="7"/></g>
    <g stroke="#8bd17c" stroke-width="8" fill="none"><path d="M 211 300 V 265 Q 211 250 227 250 H 266 V 219"/><path d="M 395 300 V 263 Q 395 248 411 248 H 451 V 219"/></g>
    <g fill="#c4d48b"><circle cx="232" cy="263" r="4"/><circle cx="430" cy="262" r="4"/></g>
    <path d="M 51 300 H 591" stroke="#9dcf81" stroke-width="6" opacity=".5"/>
  </g>`;
}

function sceneFor(art: string, p: Palette, prefix: string): string {
  switch (art) {
    case 'belt-wide':
      return `<g>
        <path d="M 54 196 Q 188 85 316 156 T 588 113" fill="none" stroke="#dce7e7" stroke-opacity=".14" stroke-width="3" stroke-dasharray="5 12"/>
        ${asteroid(126, 276, 0.8, '#455f72', '#83a095')}${asteroid(330, 257, 1.12, '#3c596b', '#93ac9a')}${asteroid(548, 277, 0.78, '#536779', '#a5b09c')}
        ${house(110, 249, 0.52)}${house(322, 222, 0.64)}${rocket(551, 202, 0.58)}
        ${ball(155, 222, 22, '#f4c65f', 'happy', prefix)}${ball(274, 204, 20, '#ef8b79', 'happy', prefix)}${ball(397, 207, 22, '#83cdb3', 'happy', prefix)}${ball(510, 222, 18, '#e6b9db', 'happy', prefix)}
        ${like(226, 155, 0.7)}${like(430, 128, 0.55)}
        <path d="M 405 228 l 15 -19" stroke="#dce9d9" stroke-width="4" stroke-linecap="round"/>
      </g>`;
    case 'acid-brew':
      return `<g>
        <path d="M 50 284 Q 70 200 156 185 Q 225 125 315 156 Q 428 94 566 193 L 614 305 Z" fill="#263a4d" stroke="#172b3b" stroke-width="7"/>
        <path d="M 108 263 Q 177 214 245 242 T 399 238 T 553 267" stroke="#60727a" stroke-width="15" fill="none" opacity=".55"/>
        <path d="M 236 282 H 438" stroke="#172d3a" stroke-width="8" stroke-linecap="round" opacity=".34"/>
        ${ball(108, 241, 40, '#e76567', 'angry', prefix)}
        ${ball(207, 220, 40, '#f1c766', 'surprised', prefix)}
        ${acidBrewingRig(prefix)}
        ${ball(546, 241, 41, '#79c66c', 'nauseated', prefix)}
        <circle cx="188" cy="133" r="7" fill="#a7e77d" opacity=".42"/><circle cx="463" cy="116" r="5" fill="#a7e77d" opacity=".48"/>
      </g>`;
    case 'village-takeover':
      return `<g>${villageBuildings(true)}
        <path d="M 0 300 Q 148 280 293 300 T 640 288 V 360 H 0 Z" fill="#4e5357"/>
        ${acidLeagueFlag(380, 296, 0.85, 160)}
        ${bot(211, 276, 1.02)}
        ${glooper(422, 266, 32, prefix, 1)}
        ${cage(285, 172, 83, 99, prefix, true, 4, 0.22, true, '#f4c65f')}
      </g>`;
    case 'acid-king':
      return `<g>
        <path d="M 92 287 V 115 Q 92 79 129 79 H 512 Q 548 79 548 115 V 287" fill="#182b3d" stroke="#344c5c" stroke-width="14"/>
        <path d="M 115 271 V 123 Q 115 101 140 101 H 500 Q 525 101 525 123 V 271" fill="#0c1825" stroke="#71836c" stroke-width="6"/>
        <path d="M 137 263 V 135 Q 137 121 152 121 H 488 Q 503 121 503 135 V 263" fill="#173528" stroke="#294d3f" stroke-width="4"/>
        <circle cx="320" cy="188" r="113" fill="#9cdf70" opacity=".07"/><circle cx="320" cy="188" r="92" fill="none" stroke="#a2dd70" stroke-opacity=".17" stroke-width="3"/>
        ${acidKing(320, 196, 74, prefix)}
        <path d="M 257 120 L 273 85 L 301 112 L 320 71 L 340 112 L 367 85 L 385 120" fill="#a0c95d" stroke="#31573e" stroke-width="8" stroke-linejoin="round"/>
        <path d="M 166 294 H 474" stroke="#738c72" stroke-width="10" stroke-linecap="round"/>
        <path d="M 175 119 V 271 M 465 119 V 271" stroke="#66806a" stroke-width="4" opacity=".4"/>
        ${demon(190, 286, 27.3, prefix, 0.9)}${ball(448, 284, 27.3, '#df6260', 'angry', prefix)}
      </g>`;
    case 'hero-signal':
      return `<g>
        ${asteroid(70, 304, 0.72, '#4c6875', '#93aa98')}
        ${asteroid(265, 301, 0.78, '#476477', '#9bb49d')}
        ${asteroid(393, 284, 0.48, '#536d7a', '#a2b39b')}
        ${asteroid(500, 273, 0.78, '#4d6879', '#8eaa9b')}
        <path d="M 0 300 C 39 280 68 269 105 273 C 143 277 157 284 184 279 C 213 274 225 261 258 262 C 293 263 311 278 341 273 C 365 269 375 255 397 254 C 424 252 442 248 466 245" fill="none" stroke="#263e48" stroke-width="19" stroke-linecap="round" stroke-linejoin="round" opacity=".72"/>
        <path d="M 0 297 C 39 277 68 266 105 270 C 143 274 157 281 184 276 C 213 271 225 258 258 259 C 293 260 311 275 341 270 C 365 266 375 252 397 251 C 424 249 442 245 466 242" fill="none" stroke="#9fbd8b" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M 0 294 C 39 274 68 263 105 267 C 143 271 157 278 184 273 C 213 268 225 255 258 256 C 293 257 311 272 341 267 C 365 263 375 249 397 248 C 424 246 442 242 466 239" fill="none" stroke="#d5dfae" stroke-width="2.5" stroke-linecap="round" opacity=".55"/>
        <path d="M 151 279 l 13 -7 l 14 8 l -7 5 Z M 344 270 l 12 -8 l 13 3 l -7 8 Z" fill="#788b7d" stroke="#334c54" stroke-width="3" stroke-linejoin="round"/>
        ${house(70, 247, 0.46)}
        <g transform="translate(319 259)">
          <path d="M 0 0 L 2 -35" stroke="#76563d" stroke-width="6" stroke-linecap="round"/>
          <path d="M 1 -11 C -17 -11 -21 -25 -12 -30 C -5 -33 -1 -26 2 -21 C 7 -37 23 -34 23 -23 C 23 -15 13 -10 1 -11 Z" fill="#547d68" stroke="#294d50" stroke-width="3"/>
          <path d="M -9 -27 Q -4 -31 0 -25 M 9 -26 Q 15 -31 19 -25" fill="none" stroke="#a8c58a" stroke-width="2" stroke-linecap="round" opacity=".8"/>
          <path d="M -9 -4 l -8 3 M 8 -5 l 9 2" stroke="#b7c99b" stroke-width="2" stroke-linecap="round" opacity=".7"/>
        </g>
        <path d="M 370 259 L 378 242 L 386 256 L 394 235 L 404 257 Z" fill="#71838a" stroke="#344b58" stroke-width="3" stroke-linejoin="round"/>
        ${acidLeagueFlag(464, 239, 0.9)}
        ${acidWorks(516, 250, 0.68)}
        <circle cx="541" cy="193" r="25" fill="#b1e36c" opacity=".09"/><circle cx="541" cy="193" r="9" fill="#b9ee75" opacity=".45"/>
        ${ball(232, 227, 43, '#f4c45c', 'surprised', prefix, 'none', -9)}
        ${bird(404, 165, 0.48, 'soar')}
        ${smallCrystals(188, 270, '#c2d49b')}
      </g>`;
    case 'hero-rollout':
      return `<g>
        ${asteroid(104, 276, 0.62, '#536d77', '#9eb398')}${asteroid(531, 258, 0.69, '#546b7e', '#97a99b')}
        <path d="M 48 294 Q 185 260 316 288 T 620 280" fill="none" stroke="#b5cf9d" stroke-width="9"/>
        ${botanistPropeller(104, 221, 17, `${prefix}-rescued-botanist`)}
        ${ball(320, 231, 66, '#f5c55e', 'happy', prefix, 'none', -15)}
        <path d="M 237 243 q -22 7 -30 24 M 389 238 q 28 -4 44 -24" fill="none" stroke="#f5c45e" stroke-width="5" stroke-linecap="round" opacity=".8"/>
        ${like(190, 135, 0.85)}${like(457, 111, 0.68)}${like(511, 201, 0.5)}
        ${rocket(536, 153, 0.38)}
        <path d="M 248 305 Q 320 324 401 302" fill="none" stroke="#fff0bd" stroke-opacity=".42" stroke-width="4" stroke-linecap="round"/>
      </g>`;
    case 'home-rock':
      return `<g>
        ${asteroid(325, 293, 1.65, '#3d625e', '#9ab88e')}
        <path d="M 0 289 Q 105 259 192 286 T 377 279 T 640 275 V 360 H 0 Z" fill="#527968"/>
        <path d="M 0 287 Q 106 258 190 285 T 379 278 T 640 274" fill="none" stroke="#b1cd8f" stroke-width="8"/>
        ${house(150, 247, 0.73)}${house(523, 259, 0.48)}
        ${ball(315, 231, 41, '#f4c55d', 'happy', prefix)}
        ${smallCrystals(244, 284, '#d0d5a1')}${smallCrystals(404, 278, '#c4d29a')}
        <path d="M 60 115 Q 150 89 228 115 M 430 84 Q 516 59 587 82" stroke="#ffdb9a" stroke-opacity=".28" stroke-width="3" fill="none"/>
        <circle cx="520" cy="107" r="19" fill="#ffe0a2" opacity=".08"/>
      </g>`;
    case 'distress-signal':
      return `<g>
        ${asteroid(126, 276, 0.9, '#4b6579', '#94a99d')}${asteroid(511, 251, 0.72, '#5b7083', '#a5b49b')}
        <path d="M 507 207 V 136" stroke="#e46f6c" stroke-width="6"/><path d="M 507 137 L 536 149 L 507 162 Z" fill="#e46f6c"/>
        <circle cx="507" cy="128" r="42" fill="#f6c56e" opacity=".08"/><circle cx="507" cy="128" r="24" fill="#f6c56e" opacity=".16"/><circle cx="507" cy="128" r="10" fill="#ffe39a"/>
        <path d="M 482 105 Q 445 73 418 97 M 533 97 Q 573 63 600 90 M 469 130 Q 420 125 392 151 M 548 128 Q 587 132 616 157" fill="none" stroke="#ffd58a" stroke-width="3" opacity=".46" stroke-linecap="round"/>
        ${ball(130, 228, 28, '#f5c65d', 'surprised', prefix)}
        <path d="M 167 215 Q 277 151 412 177" fill="none" stroke="#f8d68e" stroke-width="3" stroke-dasharray="5 11" opacity=".55"/>
        <path d="M 0 308 Q 100 284 202 303" fill="none" stroke="#98b395" stroke-width="8"/>
      </g>`;
    case 'hero-edge':
      return `<g>
        <path d="M 0 284 Q 70 263 153 276 L 263 292 L 314 272 L 365 298 L 424 310 L 640 310 V 360 H 0 Z" fill="#466b65" stroke="#1a3040" stroke-width="6"/>
        <path d="M 0 283 Q 83 261 153 275 L 262 291" fill="none" stroke="#a6c58e" stroke-width="9"/>
        ${ball(267, 221, 52, '#f5c45d', 'determined', prefix, 'none', 10)}
        <path d="M 324 258 Q 375 239 420 208" fill="none" stroke="#f6c76d" stroke-width="4" stroke-dasharray="7 8"/>
        ${asteroid(523, 282, 0.76, '#536e7d', '#a6b69b')}
        <path d="M 0 307 L 125 295 L 239 310" stroke="#d3d8b1" stroke-width="3" opacity=".32" fill="none"/>
        <path d="M 448 227 l 20 -11 l 8 13 M 482 206 l 19 -10 l 7 13" stroke="#e8d7ac" stroke-width="4" fill="none" opacity=".6"/>
      </g>`;
    case 'village':
      return `<g>${villageBuildings()}
        <path d="M 0 312 Q 110 276 220 304 T 450 294 T 640 298 V 360 H 0 Z" fill="#685b56"/>
        <circle cx="119" cy="256" r="7" fill="#536675"/><circle cx="505" cy="261" r="7" fill="#536675"/>
        <path d="M 250 282 Q 315 265 383 282" stroke="#e4c69f" stroke-width="4" opacity=".35" fill="none"/>
      </g>`;
    case 'village-patrol':
      return `<g>
        ${villageBuildings()}
        <path d="M 0 302 Q 154 273 290 299 T 640 288 V 360 H 0 Z" fill="#565b5a"/>
        ${bot(160, 272, 1.18)}${bot(330, 265, 1.05)}
        ${glooper(570, 255, 35, prefix, 1)}
      </g>`;
    case 'captive-cage':
      return `<g>
        <path d="M 85 298 Q 180 257 291 276 T 558 279" stroke="#8c887f" stroke-width="22" fill="none"/>
        <rect x="185" y="95" width="275" height="218" rx="22" fill="#a58b6f" opacity=".13" stroke="#d2b286" stroke-width="10"/>
        ${ball(322, 220, 69, '#f4c65f', 'sad', prefix, 'glasses')}
        <path d="M 198 114 V 295 M 246 105 V 302 M 294 100 V 307 M 342 100 V 307 M 390 105 V 302 M 438 114 V 295" stroke="#d2b286" stroke-width="10" stroke-linecap="round"/>
        <path d="M 190 123 H 455 M 190 287 H 455" stroke="#f2d4a8" stroke-width="6" opacity=".55"/>
        <circle cx="445" cy="201" r="7" fill="#f2d7a8"/><path d="M 445 201 l 0 13" stroke="#8f765d" stroke-width="3"/>
      </g>`;
    case 'village-rescue-route':
      return `<g class="village-prison">
        <path d="M 0 301 Q 156 266 283 296 T 640 286 V 360 H 0 Z" fill="#665d58"/>
        <path d="M 58 304 V 154 L 91 119 H 546 L 582 154 V 304 Z" fill="#394b56" stroke="#1c303d" stroke-width="9" stroke-linejoin="round"/>
        <path d="M 79 153 L 105 130 H 532 L 559 153" fill="none" stroke="#87918a" stroke-width="8" stroke-linejoin="round"/>
        <path d="M 84 167 H 556 V 302 H 84 Z" fill="#263a47" stroke="#718078" stroke-width="5"/>
        <path d="M 90 112 H 550 L 535 94 H 106 Z" fill="#52616a" stroke="#1c303d" stroke-width="7" stroke-linejoin="round"/>
        <path d="M 113 101 V 88 M 185 101 V 88 M 257 101 V 88 M 329 101 V 88 M 401 101 V 88 M 473 101 V 88" stroke="#89918b" stroke-width="7" stroke-linecap="round"/>
        <path d="M 294 145 H 346" stroke="#dfb977" stroke-width="5" stroke-linecap="round" opacity=".65"/>
        <g class="holding-cell" data-cell="1">${cage(98, 158, 132, 139, prefix, true, 4, 0.22, false, '#f4c65f')}</g>
        <g class="holding-cell" data-cell="2">${cage(254, 158, 132, 139, prefix, true, 4, 0.22, false, '#f4c65f')}</g>
        <g class="holding-cell" data-cell="3">${cage(410, 158, 132, 139, prefix, true, 4, 0.22, false, '#f4c65f')}</g>
        ${bot(68, 282, 0.88)}
        ${demon(576, 280, 27, prefix, 0.72)}
        <path d="M 0 304 Q 90 292 160 304 M 480 304 Q 550 292 640 300" stroke="#d8c29c" stroke-width="4" opacity=".35" fill="none"/>
      </g>`;
    case 'bird-nestline':
      return `<g>
        <path d="M 0 298 L 48 251 L 112 259 L 166 194 L 236 220 L 301 162 L 375 198 L 434 160 L 505 213 L 570 197 L 640 254 V 360 H 0 Z" fill="#506a70" stroke="#182f41" stroke-width="7"/>
        <path d="M 0 303 L 48 260 L 112 267 L 166 204 L 236 229 L 301 173 L 375 207 L 434 170 L 505 222 L 570 207 L 640 263" fill="none" stroke="#b4b99a" stroke-width="8"/>
        <g fill="#745e51" stroke="#d4bc92" stroke-width="4"><path d="M 120 237 q 42 -32 81 0 q -10 22 -41 22 q -28 0 -40 -22 Z"/><path d="M 362 199 q 36 -30 72 0 q -8 21 -36 21 q -26 0 -36 -21 Z"/></g>
        <ellipse cx="161" cy="229" rx="13" ry="7" fill="#e6d5aa"/><ellipse cx="166" cy="224" rx="8" ry="5" fill="#fff0cf"/>
        <path d="M 82 188 q 22 -20 38 0 M 520 150 q 21 -21 38 0" stroke="#e7d8b8" stroke-width="4" fill="none"/>
        ${bird(291, 130, 0.64, 'soar')}
        <path d="M 240 104 Q 213 77 191 97 M 389 115 Q 417 79 442 98" stroke="#d6e7dc" stroke-width="3" fill="none" stroke-dasharray="4 8" opacity=".48"/>
      </g>`;
    case 'bird-guardian':
      return `<g>
        <path d="M 0 298 Q 130 272 254 286 T 640 280 V 360 H 0 Z" fill="#455f68"/>
        ${bird(325, 196, 1.55, 'alert')}
        <path d="M 223 122 Q 168 85 122 128 M 423 122 Q 481 83 524 126" fill="none" stroke="#8de0d0" stroke-width="5" stroke-linecap="round" opacity=".32"/>
        <path d="M 291 236 L 310 254 L 327 236 M 347 236 L 366 254 L 383 236" fill="none" stroke="#edd39b" stroke-width="5" opacity=".6"/>
        <circle cx="325" cy="192" r="137" fill="none" stroke="#e8cf99" stroke-opacity=".15" stroke-width="4"/>
        ${smallCrystals(92, 307, '#c1d6b7')}${smallCrystals(532, 307, '#c1d6b7')}
      </g>`;
    case 'bird-boundary':
      return `<g>
        <path d="M 0 301 L 95 276 L 175 294 L 251 263 L 328 280 L 408 246 L 484 272 L 560 244 L 640 270 V 360 H 0 Z" fill="#4e6b70" stroke="#172b3b" stroke-width="6"/>
        <path d="M 0 301 L 95 276 L 175 294 L 251 263" fill="none" stroke="#a8b99a" stroke-width="9"/>
        ${ball(158, 264, 31, '#f5c45e', 'worried', prefix)}
        <path d="M 210 260 Q 258 236 303 256" stroke="#f3d28e" stroke-width="4" stroke-dasharray="6 8" fill="none"/>
        <path d="M 396 258 L 436 225 L 479 249 L 527 241 L 570 262 V 284 H 396 Z" fill="#647c78" stroke="#263e4d" stroke-width="6"/>
        <path d="M 409 253 Q 455 224 501 254 Q 482 274 455 270 Q 427 270 409 253 Z" fill="#705b4e" stroke="#d2b88b" stroke-width="5"/>
        <ellipse cx="457" cy="250" rx="8" ry="5" fill="#f0dfb8"/><ellipse cx="474" cy="251" rx="7" ry="4" fill="#f0dfb8"/>
        <rect x="506" y="267" width="102" height="17" rx="6" fill="#a8b6b5" stroke="#465d69" stroke-width="5"/>
        <path d="M 519 287 V 298 M 594 287 V 298" stroke="#899da3" stroke-width="5"/>
        ${bird(382, 154, 0.92, 'alert')}
        <path d="M 455 176 Q 499 157 530 179" fill="none" stroke="#d4e0ce" stroke-width="4" opacity=".6" stroke-dasharray="4 8"/>
      </g>`;
    case 'lever-bridge':
      return `<g>
        <path d="M 0 298 H 193 M 451 298 H 640" stroke="#7f8e98" stroke-width="27"/>
        <path d="M 193 298 L 286 240 L 367 259 L 451 298" stroke="#a4b3b3" stroke-width="13" fill="none" stroke-dasharray="10 8" opacity=".65"/>
        <rect x="265" y="225" width="155" height="23" rx="8" fill="#9fb0b4" stroke="#455969" stroke-width="6" transform="rotate(-6 342 236)"/>
        <path d="M 88 298 L 131 166 L 143 170 L 112 300" fill="#d6a65b" stroke="#654d3e" stroke-width="6"/>
        <circle cx="138" cy="164" r="13" fill="#f3d27b" stroke="#76583e" stroke-width="4"/>
        <path d="M 126 167 L 150 160" stroke="#fff0bd" stroke-width="3"/>
        ${ball(521, 241, 31, '#f5c35f', 'determined', prefix)}
        <path d="M 165 287 Q 190 269 209 278" stroke="#f6d58d" stroke-width="4" fill="none" stroke-dasharray="5 7"/>
      </g>`;
    case 'sourworks-exterior':
      return `<g>${factoryExterior(p)}
        <path d="M 50 311 H 590" stroke="#a1da7d" stroke-width="4" opacity=".55"/>
        <circle cx="155" cy="118" r="8" fill="#b3e88b" opacity=".75"/><circle cx="479" cy="105" r="8" fill="#b3e88b" opacity=".75"/>
        <path d="M 145 121 V 92 M 468 108 V 82" stroke="#8dd578" stroke-width="4" opacity=".5"/>
      </g>`;
    case 'sourworks-vats':
      return `<g>
        ${factoryExterior(p)}
        <path d="M 0 310 H 640" stroke="#8ed67e" stroke-width="10" opacity=".24"/>
        ${ball(180, 236, 31, '#7bc56e', 'nauseated', prefix)}${ball(458, 234, 30, '#78c96f', 'worried', prefix)}
        ${smoke(180, 194, '#9ede8a')}${smoke(467, 192, '#9ede8a')}
        <circle cx="502" cy="274" r="5" fill="#9be778"/><circle cx="518" cy="260" r="4" fill="#9be778"/><circle cx="487" cy="286" r="3" fill="#9be778"/>
      </g>`;
    case 'sourworks-guards':
      return `<g>
        ${factoryExterior(p)}
        <path d="M 70 224 H 575" stroke="#bbd3d0" stroke-width="5" opacity=".45"/>
        <path d="M 67 180 V 305 M 579 180 V 305" stroke="#9bb0b5" stroke-width="8" opacity=".45"/>
        ${bot(250, 265, 0.9)}${bot(400, 267, 0.9)}
        <rect x="285" y="267" width="82" height="36" rx="5" fill="#6c7d83" stroke="#314452" stroke-width="5"/><path d="M 294 279 H 356 M 294 290 H 342" stroke="#c6d0c3" stroke-width="3" opacity=".45"/>
      </g>`;
    case 'helium-shipment-label':
      return `<g>
        <path d="M 92 301 L 104 158 L 143 122 H 521 L 548 161 L 557 301 Z" fill="#8f704f" stroke="#3b4146" stroke-width="9"/>
        <path d="M 115 160 L 145 139 H 510 L 530 161" fill="none" stroke="#c19a70" stroke-width="8"/>
        <rect x="151" y="161" width="340" height="120" rx="8" fill="#eee3ca" stroke="#5d4d41" stroke-width="6"/>
        <path d="M 177 188 H 465 M 177 205 H 410" stroke="#8b8172" stroke-width="5" stroke-linecap="round"/>
        <text x="321" y="244" text-anchor="middle" font-size="25" font-weight="900" letter-spacing="2" fill="#344656">HELIUM DEPOT</text>
        <path d="M 179 258 H 462" stroke="#8b8172" stroke-width="4" stroke-dasharray="4 5"/>
        <circle cx="132" cy="184" r="8" fill="#d7c6a9"/><circle cx="510" cy="184" r="8" fill="#d7c6a9"/>
        ${ball(76, 283, 25, '#f4c55e', 'happy', prefix)}
      </g>`;
    case 'old-launchpad':
      return `<g>
        <path d="M 45 300 H 595" stroke="#9b8a73" stroke-width="20"/><path d="M 95 295 V 260 H 545 V 295" fill="#586773" stroke="#293d4d" stroke-width="7"/>
        <path d="M 122 263 L 150 217 H 487 L 523 263" fill="#6c7573" stroke="#3c4b50" stroke-width="7"/>
        <path d="M 166 215 V 177 H 220 V 215 M 421 215 V 161 H 470 V 215" stroke="#a8795d" stroke-width="12" fill="none"/>
        <path d="M 184 177 H 218 M 437 162 H 468" stroke="#e2ac76" stroke-width="4"/>
        ${rocket(310, 184, 0.9)}
        <rect x="420" y="237" width="87" height="38" rx="9" fill="#667a89" stroke="#334657" stroke-width="5"/><circle cx="464" cy="234" r="15" fill="#e75d57" stroke="#743c43" stroke-width="5"/>
        <path d="M 93 255 H 538" stroke="#d5b18a" stroke-width="5" opacity=".35" stroke-dasharray="7 8"/>
      </g>`;
    case 'rocket-helium-sign':
      return `<g>
        <path d="M 190 326 L 229 277 L 411 277 L 452 326" fill="#596a76" stroke="#293e4f" stroke-width="8"/>
        ${rocket(312, 172, 1.75)}
        <rect x="378" y="115" width="127" height="91" rx="12" fill="#d6c9a9" stroke="#4b5964" stroke-width="7" transform="rotate(-7 442 160)"/>
        <text x="442" y="151" text-anchor="middle" font-size="13" font-weight="900" fill="#3b4a54" transform="rotate(-7 442 151)">HELIUM</text>
        <text x="442" y="184" text-anchor="middle" font-size="38" font-weight="950" fill="#d85e59" transform="rotate(-7 442 184)">3</text>
        ${balloon(144, 143, '#ee7894', 0.62)}${balloon(188, 94, '#75cce4', 0.5)}
        <path d="M 229 286 H 394" stroke="#b4c3c0" stroke-width="5" opacity=".4"/>
      </g>`;
    case 'helium-balloons':
      return `<g>
        <path d="M 0 304 Q 104 264 207 286 T 416 280 T 640 292 V 360 H 0 Z" fill="#655d5a"/>
        <path d="M 70 298 H 570" stroke="#a98c71" stroke-width="12"/>
        ${rocket(310, 237, 0.7)}
        ${balloon(150, 161, '#e97997', 0.9)}${balloon(235, 87, '#72cbe3', 0.74)}${balloon(393, 143, '#efc56b', 0.82)}${balloon(505, 62, '#8bcf9c', 0.7)}
        <path d="M 158 224 Q 174 258 181 285 M 239 135 Q 263 199 283 238 M 397 198 Q 385 236 372 264 M 508 117 Q 483 193 438 241" stroke="#d4e3e5" stroke-width="2" fill="none" stroke-dasharray="4 6" opacity=".6"/>
        <path d="M 86 276 L 103 240 L 120 276 M 529 274 L 546 237 L 562 274" fill="#6e7d84" stroke="#344b58" stroke-width="4"/>
      </g>`;
    case 'rocket-button':
      return `<g>
        <path d="M 0 306 Q 120 280 231 297 T 640 289 V 360 H 0 Z" fill="#5b6669"/>
        <path d="M 410 296 V 245 Q 410 229 430 229 H 527 Q 545 229 545 246 V 296 Z" fill="#7e8a8b" stroke="#354b56" stroke-width="7"/>
        <ellipse cx="479" cy="235" rx="46" ry="18" fill="#e45f59" stroke="#713b43" stroke-width="7"/>
        <path d="M 442 232 Q 478 208 514 232" stroke="#ffaaa0" stroke-width="5" fill="none"/>
        ${ball(298, 166, 42, '#f4c65c', 'determined', prefix, 'none', -14)}
        <path d="M 328 190 Q 384 215 423 231" fill="none" stroke="#f4cc7c" stroke-width="4" stroke-dasharray="7 8"/>
        ${rocket(145, 216, 0.57)}
        <path d="M 77 303 H 570" stroke="#d0b38b" stroke-width="7" opacity=".35"/>
      </g>`;
    case 'static-ridge-arrival':
      return `<g>
        <path d="M 0 308 L 71 263 L 149 282 L 230 217 L 298 252 L 389 195 L 475 250 L 547 213 L 640 265 V 360 H 0 Z" fill="#4d4b68" stroke="#1d243c" stroke-width="7"/>
        <path d="M 0 314 L 71 272 L 149 290 L 230 228 L 298 261 L 389 207 L 475 261 L 547 225 L 640 274" fill="none" stroke="#aaa0b9" stroke-width="8"/>
        ${rocket(160, 235, 0.64, true)}
        ${lightning(472, 113, 1.05)}
        <path d="M 412 68 Q 477 34 541 78" stroke="#c6adff" stroke-width="4" fill="none" opacity=".25"/>
        <circle cx="477" cy="113" r="61" fill="#c7a6ff" opacity=".08"/>
      </g>`;
    case 'zap-imp':
      return `<g>
        <circle cx="324" cy="197" r="145" fill="#a889ed" opacity=".09"/>
        <circle cx="324" cy="197" r="113" fill="none" stroke="#bba0fa" stroke-opacity=".18" stroke-width="4" stroke-dasharray="7 11"/>
        ${lightning(125, 162, 0.55)}${lightning(526, 140, 0.65)}
        ${demon(324, 196, 58, prefix)}
      </g>`;
    case 'static-ridge-switch':
      return `<g>
        <path d="M 0 298 L 74 258 L 163 280 L 249 229 L 338 262 L 422 219 L 511 264 L 588 246 L 640 274 V 360 H 0 Z" fill="#4d4d69"/>
        ${bot(151, 270, 0.93)}
        ${ball(456, 224, 29, '#9f7bd7', 'mischievous', prefix, 'horns')}
        <path d="M 235 296 L 320 238 L 410 296" stroke="#a3a5b6" stroke-width="13" fill="none" stroke-dasharray="9 8"/>
        <rect x="276" y="226" width="136" height="19" rx="7" fill="#a5afb8" stroke="#4a5065" stroke-width="5" transform="rotate(-8 344 235)"/>
        <path d="M 65 298 L 100 197 L 111 200 L 86 300" fill="#d3a65c" stroke="#654f4a" stroke-width="5"/><circle cx="106" cy="195" r="11" fill="#e8c67d" stroke="#68524a" stroke-width="4"/>
        ${lightning(520, 117, 0.45)}
      </g>`;
    case 'zap-warning':
      return `<g>
        <path d="M 0 305 Q 137 273 238 291 T 438 275 T 640 293 V 360 H 0 Z" fill="#4d4d68"/>
        <path d="M 115 287 H 258 M 394 286 H 554" stroke="#a7a5b9" stroke-width="21" stroke-linecap="round"/>
        <path d="M 316 107 L 343 154 L 397 161 L 357 198 L 367 252 L 316 226 L 267 252 L 276 198 L 236 161 L 290 154 Z" fill="#a986e8" fill-opacity=".16" stroke="#c8aeff" stroke-width="6" stroke-dasharray="7 6"/>
        ${lightning(316, 180, 0.65)}
        ${ball(171, 264, 29, '#f2c55e', 'determined', prefix)}
        <path d="M 216 253 Q 258 222 282 203" fill="none" stroke="#f4d18c" stroke-width="4" stroke-dasharray="5 8"/>
        <circle cx="316" cy="181" r="91" fill="#a786eb" opacity=".07"/>
      </g>`;
    case 'beacon-garden':
      return `<g>
        <path d="M 0 288 Q 157 243 314 278 T 640 280 V 360 H 0 Z" fill="#405f58"/>
        <path d="M 0 291 Q 157 249 314 282 T 640 283" fill="none" stroke="#a3bc8d" stroke-width="9"/>
        <g fill="#8a7aa7" opacity=".3"><circle cx="112" cy="235" r="72"/><circle cx="520" cy="233" r="74"/></g>
        ${statue(200, 277, 0.88, false, prefix)}${statue(447, 277, 0.88, false, prefix)}
        ${smallCrystals(73, 294, '#a9d19a')}${smallCrystals(553, 293, '#a9d19a')}
        <path d="M 295 288 q 24 -31 47 0 M 316 286 v -18" stroke="#9bc890" stroke-width="6" fill="none" stroke-linecap="round"/>
        ${stars(prefix, 10, 4)}
      </g>`;
    case 'beacon-cage':
      return `<g>
        ${statue(125, 311, 0.78, false, prefix)}${statue(525, 311, 0.78, false, prefix)}
        <path d="M 0 309 Q 320 270 640 310 V 360 H 0 Z" fill="#3e5e58"/>
        ${cage(224, 113, 193, 185, prefix)}
        <path d="M 205 119 H 436" stroke="#ffe0a2" stroke-width="3" opacity=".2"/>
        <circle cx="321" cy="102" r="52" fill="#c2b3df" opacity=".06"/>
      </g>`;
    case 'beacon-awakening':
      return `<g>
        <path d="M 0 306 Q 160 274 300 299 T 640 285 V 360 H 0 Z" fill="#405f59"/>
        <circle cx="337" cy="140" r="154" fill="#ffd47b" opacity=".1"/>
        ${statue(390, 288, 1.12, true, prefix)}
        ${ball(281, 258, 34, '#f5c55e', 'happy', prefix)}
        <path d="M 313 251 Q 326 236 346 252" fill="none" stroke="#ffe4a0" stroke-width="5" stroke-dasharray="5 7"/>
        <path d="M 388 110 Q 350 78 385 38 Q 430 83 388 110" fill="#ffbd5c" opacity=".28"/>
        <path d="M 64 301 Q 103 286 130 301 M 510 298 Q 549 278 580 297" stroke="#a1c88d" stroke-width="7" fill="none"/>
      </g>`;
    case 'beacon-restored':
      return `<g>
        <path d="M 0 305 Q 160 270 318 292 T 640 283 V 360 H 0 Z" fill="#405f59"/>
        <circle cx="205" cy="153" r="128" fill="#ffc86e" opacity=".11"/>
        ${statue(205, 288, 0.97, true, prefix)}${statue(492, 288, 0.84, false, prefix)}
        ${cage(316, 186, 98, 102, prefix, false)}
        ${ball(84, 250, 29, '#f4c45d', 'happy', prefix)}
        <path d="M 229 114 Q 283 86 330 112" stroke="#ffe2a0" stroke-width="4" stroke-dasharray="4 8" fill="none" opacity=".55"/>
      </g>`;
    case 'cannon-relay':
      return `<g>
        <path d="M 0 298 Q 150 269 306 288 T 640 279 V 360 H 0 Z" fill="#4e5c68"/>
        <path d="M 70 282 H 575" stroke="#a2aab0" stroke-width="8" opacity=".3"/>
        ${cannon(205, 251, 0.94, -8)}${cannon(461, 246, 0.88, -12)}
        <path d="M 280 227 Q 350 193 413 215" stroke="#d2d7d4" stroke-width="3" stroke-dasharray="4 8" fill="none" opacity=".45"/>
        ${distantPlanet(552, 93, 28, '#526a7c')}
      </g>`;
    case 'cannon-target':
      return `<g>
        ${cannon(380, 261, 1.65, -17)}
        <path d="M 92 90 L 230 164 L 283 189" stroke="#f1d79d" stroke-width="3" stroke-dasharray="7 8" fill="none" opacity=".45"/>
        ${ball(143, 243, 35, '#f3c45e', 'worried', prefix)}
        <circle cx="520" cy="119" r="53" fill="none" stroke="#e3be80" stroke-opacity=".35" stroke-width="4"/><circle cx="520" cy="119" r="36" fill="none" stroke="#e3be80" stroke-opacity=".5" stroke-width="3"/>
        <path d="M 520 64 V 88 M 520 150 V 174 M 465 119 H 489 M 551 119 H 575" stroke="#e3be80" stroke-width="4" opacity=".55"/>
        <circle cx="520" cy="119" r="7" fill="#f2d48e"/>
      </g>`;
    case 'cannonball-cover':
      return `<g>
        <path d="M 0 303 Q 112 271 244 296 T 640 286 V 360 H 0 Z" fill="#4e5c68"/>
        ${ball(327, 260, 37, '#f4c45d', 'worried', prefix)}
        <circle cx="147" cy="127" r="29" fill="#071522" opacity=".25"/>
        <circle cx="147" cy="127" r="27" fill="#2b3948" stroke="#c2d0d2" stroke-width="6"/>
        <circle cx="137" cy="116" r="9" fill="#e6eeea" opacity=".82"/>
        <path d="M 164 138 Q 177 144 183 153" stroke="#8e9da3" stroke-width="3" opacity=".65" fill="none"/>
        <path d="M 84 116 Q 117 74 162 98 Q 198 113 236 105" fill="none" stroke="#d4d8d1" stroke-width="9" stroke-linecap="round" opacity=".23"/>
        <path d="M 185 116 Q 244 145 273 205" stroke="#e4e6dc" stroke-width="4" stroke-dasharray="7 10" fill="none" opacity=".48"/>
        <rect x="352" y="213" width="153" height="93" rx="12" fill="#8a7358" stroke="#3f4850" stroke-width="8"/>
        <path d="M 367 223 L 486 223 M 367 242 L 486 242" stroke="#c8a679" stroke-width="5" opacity=".55"/>
        <path d="M 306 283 Q 326 267 345 272" stroke="#eecb83" stroke-width="4" fill="none"/>
      </g>`;
    case 'relay-crossing':
      return `<g>
        <path d="M 0 300 L 94 266 L 177 284 L 250 244 L 317 259 L 401 220 L 481 255 L 563 236 L 640 275 V 360 H 0 Z" fill="#4b5c68"/>
        <path d="M 0 298 H 171 M 479 282 H 640" stroke="#96a3a6" stroke-width="20"/>
        <path d="M 171 298 L 237 229 L 302 238 L 363 206 L 425 225 L 479 282" stroke="#a6b4b5" stroke-width="12" fill="none" stroke-dasharray="8 7"/>
        <path d="M 230 222 L 427 222" stroke="#d0d9d4" stroke-width="5" opacity=".5"/>
        ${cannon(535, 247, 0.54, -10)}
        <circle cx="320" cy="169" r="84" fill="#f0d7a5" opacity=".05"/>
        <path d="M 92 250 Q 165 202 230 209" stroke="#e6d6ad" stroke-width="3" fill="none" stroke-dasharray="5 10" opacity=".48"/>
      </g>`;
    case 'rad-crater':
      return `<g>
        <path d="M 0 315 L 55 281 L 118 288 L 176 237 L 233 256 L 291 209 L 362 238 L 422 199 L 493 242 L 568 222 L 640 272 V 360 H 0 Z" fill="#4f5b53" stroke="#1b2b36" stroke-width="7"/>
        <ellipse cx="337" cy="275" rx="114" ry="35" fill="#1e2a2a" stroke="#859169" stroke-width="8"/>
        <ellipse cx="337" cy="271" rx="80" ry="19" fill="#9ccc58" opacity=".32"/>
        <path d="M 271 271 Q 337 242 402 271" fill="none" stroke="#d3eb81" stroke-width="5" opacity=".55"/>

        <!-- A planted, bolted League marker: its support visibly meets the crater rock. -->
        <path d="M 128 211 L 128 292 L 146 292 L 146 211 Z" fill="#35433f" stroke="#1d2b31" stroke-width="5"/>
        <path d="M 134 219 L 134 285" stroke="#9aa38c" stroke-width="4" opacity=".58"/>
        <path d="M 116 289 L 158 289 L 164 299 L 109 299 Z" fill="#59635a" stroke="#27363a" stroke-width="4"/>
        <path d="M 112 297 L 104 304 M 160 297 L 168 304" stroke="#26343a" stroke-width="4" stroke-linecap="round"/>
        <path d="M 116 224 L 98 230 M 158 224 L 176 230" stroke="#66766c" stroke-width="7" stroke-linecap="round"/>
        <path d="M 116 224 L 98 230 M 158 224 L 176 230" stroke="#c2c8a9" stroke-width="2" stroke-linecap="round" opacity=".55"/>

        <path d="M 82 125 L 192 125 L 204 137 L 204 211 L 192 223 L 82 223 L 70 211 L 70 137 Z" fill="#202f31" stroke="#131f29" stroke-width="7" stroke-linejoin="round"/>
        <path d="M 84 132 L 190 132 L 197 140 L 197 208 L 190 216 L 84 216 L 77 208 L 77 140 Z" fill="#59645b" stroke="#b0b99a" stroke-width="3" stroke-linejoin="round"/>
        <path d="M 87 137 H 187 L 191 142 H 83 Z" fill="#d5d7b6" opacity=".42"/>
        <path d="M 86 205 H 188" stroke="#263a37" stroke-width="4" opacity=".8"/>
        <g fill="#d3d4b8" stroke="#303e3e" stroke-width="2">
          <circle cx="88" cy="143" r="4"/><circle cx="186" cy="143" r="4"/>
          <circle cx="88" cy="205" r="4"/><circle cx="186" cy="205" r="4"/>
        </g>
        <g fill="#303d36" opacity=".85"><circle cx="88" cy="143" r="1.2"/><circle cx="186" cy="143" r="1.2"/><circle cx="88" cy="205" r="1.2"/><circle cx="186" cy="205" r="1.2"/></g>
        <text x="137" y="153" text-anchor="middle" font-size="10" font-weight="950" letter-spacing="1.25" fill="#e0e5c4">ACID LEAGUE</text>
        <path d="M 96 190 L 102 163 L 119 176 L 137 156 L 155 176 L 172 163 L 178 190 Q 137 201 96 190 Z" fill="#a6e34e" stroke="#345b31" stroke-width="4" stroke-linejoin="round"/>
        <path d="M 102 188 Q 137 197 172 188" fill="none" stroke="#d9ff83" stroke-width="3" stroke-linecap="round" opacity=".85"/>
        <path d="M 112 193 Q 109 199 114 202 Q 118 199 116 194 M 158 193 Q 155 199 160 202 Q 164 199 162 194" fill="#9bdc43" stroke="#4c7934" stroke-width="1.5"/>
        <circle cx="137" cy="160" r="3" fill="#e5ff9b"/>
        <path d="M 95 229 L 95 237 M 180 229 L 180 237" stroke="#27363a" stroke-width="4" stroke-linecap="round"/>
        <path d="M 473 150 Q 505 125 533 150" stroke="#cfdd88" stroke-width="4" fill="none" opacity=".38"/>
        ${smallCrystals(551, 294, '#c6d878')}
      </g>`;
    case 'general-rad':
      return `<g>
        <circle cx="328" cy="210" r="145" fill="#b8d866" opacity=".08"/>
        <path d="M 284 177 C 268 135 267 100 282 78 M 376 177 C 393 139 401 103 387 79" fill="none" stroke="#59420a" stroke-width="15" stroke-linecap="round"/>
        <path d="M 284 164 C 276 127 278 103 286 89 M 376 164 C 389 129 391 105 386 91" fill="none" stroke="#d4df46" stroke-width="5" stroke-linecap="round" opacity=".9"/>
        <circle cx="283" cy="76" r="23" fill="#ffd928" stroke="#59420a" stroke-width="7"/>
        <circle cx="388" cy="75" r="23" fill="#ffd928" stroke="#59420a" stroke-width="7"/>
        <ellipse cx="277" cy="76" rx="8" ry="11" fill="#fffdf0"/><ellipse cx="382" cy="75" rx="8" ry="11" fill="#fffdf0"/>
        <circle cx="280" cy="77" r="4.5" fill="#17190e"/><circle cx="385" cy="76" r="4.5" fill="#17190e"/>
        <ellipse cx="328" cy="231" rx="108" ry="84" fill="#ffd928" stroke="#59420a" stroke-width="9"/>
        <path d="M 246 209 Q 328 151 411 209" fill="none" stroke="#fff07a" stroke-width="9" opacity=".52"/>
        ${radiationTrefoil(328, 225, 55)}
        <path d="M 294 278 Q 328 261 362 278" fill="none" stroke="#59420a" stroke-width="6" stroke-linecap="round"/>
        <path d="M 246 300 Q 328 329 411 300" fill="none" stroke="#e1bd23" stroke-width="7" opacity=".6"/>
        <path d="M 215 236 Q 194 258 201 280 M 441 236 Q 462 258 455 280" stroke="#b89416" stroke-width="12" stroke-linecap="round" fill="none"/>
      </g>`;
    case 'rad-countdown':
      return `<g>
        <circle cx="320" cy="206" r="139" fill="#b4d75a" opacity=".1"/>
        <circle cx="320" cy="206" r="109" fill="none" stroke="#d8e985" stroke-width="5" stroke-opacity=".28" stroke-dasharray="8 10"/>
        <circle cx="320" cy="206" r="80" fill="#ffd928" stroke="#59420a" stroke-width="8"/>
        <path d="M 265 174 Q 320 135 375 174" fill="none" stroke="#fff07a" stroke-width="8" opacity=".48"/>
        ${radiationTrefoil(320, 206, 68)}
        <text x="320" y="229" text-anchor="middle" font-size="78" font-weight="950" fill="#fff1ad" stroke="#382a04" stroke-width="3.5" paint-order="stroke" opacity=".98">3</text>
        <path d="M 230 98 L 250 120 M 411 98 L 392 120 M 235 309 L 255 290 M 407 308 L 388 290" stroke="#e2e98a" stroke-width="8" stroke-linecap="round"/>
      </g>`;
    case 'six-shards':
      return `<g>
        <circle cx="320" cy="205" r="147" fill="#d9ed86" opacity=".11"/>
        <path d="M 320 28 L 354 142 L 472 74 L 398 174 L 570 191 L 406 225 L 497 326 L 365 267 L 320 348 L 278 267 L 143 326 L 235 225 L 70 191 L 242 174 L 166 74 L 286 142 Z" fill="#b6dc65" opacity=".18" stroke="#d9ed8d" stroke-width="5"/>
        <circle cx="320" cy="205" r="39" fill="#ffd928" stroke="#59420a" stroke-width="5"/>
        <path d="M 292 188 Q 320 163 348 188" fill="none" stroke="#fff07a" stroke-width="5" stroke-linecap="round" opacity=".6"/>
        ${radiationTrefoil(320, 205, 34)}
        <path d="M 177 95 L 196 130 L 159 137 Z M 465 94 L 446 131 L 484 138 Z M 155 274 L 194 260 L 185 300 Z M 488 265 L 448 257 L 461 302 Z M 312 60 L 341 83 L 307 98 Z M 302 321 L 338 307 L 326 346 Z" fill="#d6e982" stroke="#6a8a53" stroke-width="4"/>
      </g>`;
    case 'fragment-wave':
      return `<g>
        <path d="M 0 309 Q 120 270 236 295 T 463 287 T 640 284 V 360 H 0 Z" fill="#4d5b53"/>
        ${ball(234, 247, 42, '#f3c55f', 'determined', prefix, 'none', -17)}
        <path d="M 285 256 Q 355 224 410 183" stroke="#f7d88e" stroke-width="5" stroke-dasharray="6 9" fill="none"/>
        <g fill="#b9d66b" stroke="#516e4d" stroke-width="4">
          <path d="M 411 104 L 446 143 L 400 151 Z"/><path d="M 522 177 L 556 206 L 513 222 Z"/><path d="M 444 267 L 476 294 L 431 302 Z"/><path d="M 570 83 L 597 115 L 559 128 Z"/><path d="M 348 54 L 376 84 L 340 94 Z"/><path d="M 531 298 L 554 327 L 516 333 Z"/>
        </g>
        <g stroke="#d5e98a" stroke-width="4" fill="none" opacity=".65"><path d="M 410 104 l 24 -26 M 522 177 l 26 -20 M 444 267 l 23 -21 M 570 83 l 18 -26 M 348 54 l 18 -19 M 531 298 l 19 -20"/></g>
        <path d="M 0 285 H 90" stroke="#94ac80" stroke-width="7" opacity=".5"/>
      </g>`;
    case 'league-outpost':
      return `<g>${outpostStructure()}
        <path d="M 0 314 Q 170 275 310 302 T 640 288 V 360 H 0 Z" fill="#354d53"/>
        ${rocket(527, 220, 0.58)}
        ${bot(120, 276, 0.72)}${bot(492, 277, 0.72)}
        ${smallCrystals(67, 315, '#8ecb7d')}
        <circle cx="324" cy="145" r="11" fill="#a6df7a" opacity=".6"/>
      </g>`;
    case 'outpost-patrol':
      return `<g>${outpostStructure()}
        <path d="M 0 308 Q 180 274 320 300 T 640 289 V 360 H 0 Z" fill="#354d53"/>
        ${bot(174, 276, 1.05)}${bot(339, 276, 0.95)}
        <path d="M 464 174 Q 427 122 443 91 Q 466 67 489 102" stroke="#c0a3f4" stroke-width="10" fill="none" opacity=".46"/>
        ${demon(489, 153, 25, prefix, 0.92)}
      </g>`;
    case 'outpost-captives':
      return `<g>${outpostStructure()}
        <path d="M 0 314 Q 168 284 319 306 T 640 290 V 360 H 0 Z" fill="#354c52"/>
        ${cage(248, 146, 145, 146, prefix)}
        ${statue(118, 307, 0.62, false, prefix)}${statue(524, 307, 0.62, false, prefix)}
        <path d="M 85 187 H 221 M 419 185 H 555" stroke="#d3e29a" stroke-width="4" opacity=".35" stroke-dasharray="5 8"/>
      </g>`;
    case 'acid-king-screen':
      return `<g>
        <rect x="62" y="36" width="516" height="291" rx="24" fill="#0b1722" stroke="#506c62" stroke-width="12"/>
        <rect x="82" y="56" width="476" height="251" rx="14" fill="#163629" stroke="#273f3b" stroke-width="6"/>
        <path d="M 95 74 H 545" stroke="#8dd77a" stroke-width="3" opacity=".4"/>
        <path d="M 106 98 H 534 M 106 292 H 534" stroke="#a2da75" stroke-opacity=".12" stroke-width="2"/>
        <circle cx="320" cy="184" r="111" fill="#91d56d" opacity=".08"/>
        ${acidKing(320, 198, 83, prefix)}
        <path d="M 248 117 L 264 75 L 292 107 L 320 58 L 348 107 L 378 75 L 393 117" fill="#9ec95e" stroke="#31583e" stroke-width="9" stroke-linejoin="round"/>
        <path d="M 106 81 L 120 96 M 534 81 L 520 96 M 106 281 L 120 266 M 534 281 L 520 266" stroke="#c0f091" stroke-width="5" opacity=".45"/>
        <path d="M 128 165 H 164 M 476 165 H 512" stroke="#9edb77" stroke-width="5" opacity=".2"/>
      </g>`;
    case 'outpost-rocket-launch':
      return `<g>${outpostStructure()}
        <path d="M 0 315 Q 160 283 321 306 T 640 287 V 360 H 0 Z" fill="#354b52"/>
        <path d="M 458 296 V 246 H 580 V 296" fill="#667b82" stroke="#2e4550" stroke-width="7"/>
        <circle cx="520" cy="241" r="17" fill="#e45f58" stroke="#783d45" stroke-width="6"/>
        ${rocket(280, 145, 0.85, true)}
        ${balloon(421, 117, '#ed7796', 0.55)}${balloon(482, 81, '#75cde2', 0.48)}
        <path d="M 243 242 Q 212 275 243 295 M 319 227 Q 347 260 328 296" stroke="#ffb34e" stroke-width="5" fill="none" opacity=".5"/>
        <path d="M 248 80 Q 280 45 313 80" stroke="#d5e7db" stroke-width="4" fill="none" opacity=".45"/>
      </g>`;
    default:
      return `<g>${terrain(p)}${house(142, 251, 0.65)}${ball(324, 229, 45, '#f4c45e', 'happy', prefix)}</g>`;
  }
}

function paletteFor(art: string): Palette {
  if (['belt-wide'].includes(art)) return PALETTES.belt;
  if (['home-rock', 'hero-signal', 'hero-rollout', 'hero-edge', 'distress-signal'].includes(art)) return PALETTES.home;
  if (['village-takeover', 'village', 'village-patrol', 'captive-cage', 'village-rescue-route'].includes(art)) return PALETTES.village;
  if (['bird-nestline', 'bird-guardian', 'bird-boundary', 'lever-bridge'].includes(art)) return PALETTES.nest;
  if (['acid-brew', 'acid-king', 'sourworks-exterior', 'sourworks-vats', 'sourworks-guards', 'helium-shipment-label'].includes(art)) return PALETTES.factory;
  if (['old-launchpad', 'rocket-helium-sign', 'helium-balloons', 'rocket-button'].includes(art)) return PALETTES.launch;
  if (['static-ridge-arrival', 'zap-imp', 'static-ridge-switch', 'zap-warning'].includes(art)) return PALETTES.static;
  if (['beacon-garden', 'beacon-cage', 'beacon-awakening', 'beacon-restored'].includes(art)) return PALETTES.beacon;
  if (['cannon-relay', 'cannon-target', 'cannonball-cover', 'relay-crossing'].includes(art)) return PALETTES.cannon;
  if (['rad-crater', 'general-rad', 'rad-countdown', 'six-shards', 'fragment-wave'].includes(art)) return PALETTES.rad;
  if (['league-outpost', 'outpost-patrol', 'outpost-captives', 'acid-king-screen', 'outpost-rocket-launch'].includes(art)) return PALETTES.outpost;
  return DEFAULT_PALETTE;
}

function sceneDefs(p: Palette, prefix: string): string {
  return `
    <linearGradient id="${prefix}-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.sky}"/><stop offset=".58" stop-color="${p.horizon}"/><stop offset="1" stop-color="${p.shadow}"/></linearGradient>
    <radialGradient id="${prefix}-glow"><stop offset="0" stop-color="${p.glow}" stop-opacity=".36"/><stop offset=".42" stop-color="${p.glow}" stop-opacity=".12"/><stop offset="1" stop-color="${p.glow}" stop-opacity="0"/></radialGradient>
    <radialGradient id="${prefix}-vignette"><stop offset=".55" stop-color="#06111f" stop-opacity="0"/><stop offset="1" stop-color="#06111f" stop-opacity=".48"/></radialGradient>
    <linearGradient id="${prefix}-metal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d7e0dc"/><stop offset=".28" stop-color="#7d9097"/><stop offset="1" stop-color="#344b5c"/></linearGradient>
    <radialGradient id="${prefix}-ball-0-0" cx="30%" cy="25%" r="78%"><stop offset="0" stop-color="#fff" stop-opacity=".8"/><stop offset=".19" stop-color="#fff" stop-opacity=".16"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#0c1724" stop-opacity=".28"/></radialGradient>
    <filter id="${prefix}-soft-shadow" x="-40%" y="-40%" width="180%" height="190%"><feGaussianBlur stdDeviation="5"/></filter>
    <pattern id="${prefix}-grain" width="26" height="26" patternUnits="userSpaceOnUse"><circle cx="4" cy="6" r=".8" fill="#fff" opacity=".08"/><circle cx="18" cy="17" r=".7" fill="#fff" opacity=".07"/><path d="M 11 2 l 2 1" stroke="#fff" stroke-opacity=".06"/></pattern>
    <radialGradient id="${prefix}-ball-gradient" cx="29%" cy="23%" r="84%"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".22" stop-color="#fff" stop-opacity=".07"/><stop offset=".64" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#071522" stop-opacity=".28"/></radialGradient>
    <linearGradient id="${prefix}-warm-light" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1bb"/><stop offset="1" stop-color="#ecae5b"/></linearGradient>
  `;
}

export function createComicArtwork(panel: NarrativePanelData): SVGSVGElement {
  const svgNs = 'http://www.w3.org/2000/svg';
  const wrapper = document.createElementNS(svgNs, 'svg');
  const artKey = panel.art ?? 'belt-wide';
  const prefix = `comic-${idPart(panel.id || artKey)}`;
  const palette = paletteFor(artKey);
  wrapper.setAttribute('viewBox', '0 0 640 360');
  wrapper.setAttribute('role', 'img');
  wrapper.setAttribute('aria-label', panel.visualDescription);
  wrapper.setAttribute('class', 'comic-art-svg');
  wrapper.setAttribute('focusable', 'false');

  // Each panel is drawn as a self-contained SVG, keeping every illustration crisp and lightweight.
  const sceneVariant = ['home-rock', 'hero-signal', 'hero-rollout', 'hero-edge', 'distress-signal'].includes(artKey)
    ? 'home'
    : ['sourworks-exterior', 'sourworks-vats', 'sourworks-guards', 'league-outpost', 'outpost-patrol', 'outpost-captives', 'acid-king-screen'].includes(artKey)
      ? 'industrial'
      : 'space';

  wrapper.innerHTML = `
    <defs>
      ${sceneDefs(palette, prefix)}
      <radialGradient id="${prefix}-body" cx="29%" cy="22%" r="82%"><stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset=".18" stop-color="#fff" stop-opacity=".12"/><stop offset=".63" stop-color="${palette.accent}" stop-opacity="0"/><stop offset="1" stop-color="#0a1724" stop-opacity=".32"/></radialGradient>
    </defs>
    ${background(palette, prefix, sceneVariant)}
    ${sceneFor(artKey, palette, prefix)}
    <rect width="640" height="360" fill="url(#${prefix}-grain)" opacity=".6"/>
    <rect width="640" height="360" fill="url(#${prefix}-vignette)"/>
    <rect x="5" y="5" width="630" height="350" rx="12" fill="none" stroke="#e7eef0" stroke-opacity=".18" stroke-width="2"/>
    <path d="M 18 34 V 18 H 34 M 606 18 H 622 V 34 M 18 326 V 342 H 34 M 606 342 H 622 V 326" fill="none" stroke="#f4dfb6" stroke-opacity=".32" stroke-width="2"/>
  `;
  return wrapper;
}
