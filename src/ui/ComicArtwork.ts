import type { NarrativePanelData } from '../campaign/CampaignTypes';

const ART_PALETTES: Record<string, { sky: string; glow: string; ground: string; accent: string }> = {
  'belt-wide': { sky: '#172b45', glow: '#e5c779', ground: '#425c72', accent: '#6ed0bd' },
  'acid-brew': { sky: '#263044', glow: '#8ee06f', ground: '#445164', accent: '#74c94b' },
  'village-takeover': { sky: '#25354b', glow: '#f2be68', ground: '#5d6670', accent: '#d95656' },
  'acid-king': { sky: '#101d2d', glow: '#79d36c', ground: '#304050', accent: '#477e4a' },
  'sourworks-exterior': { sky: '#1e3341', glow: '#89dc80', ground: '#465769', accent: '#83c66a' },
  'rad-crater': { sky: '#30313a', glow: '#b7e26c', ground: '#56575d', accent: '#a5b84f' },
  'general-rad': { sky: '#28313b', glow: '#c4e77b', ground: '#49535b', accent: '#a5b84f' },
  'acid-king-screen': { sky: '#111d2a', glow: '#8ad36c', ground: '#324452', accent: '#477e4a' },
};

function ball(cx: number, cy: number, radius: number, fill: string, face: 'happy' | 'angry' | 'sad' | 'surprised' | 'nauseated' | 'mischievous' = 'happy', accessory = ''): string {
  const eyeY = cy - radius * 0.18;
  const eyeRadius = Math.max(2.4, radius * 0.085);
  const leftEyeX = cx - radius * 0.31;
  const rightEyeX = cx + radius * 0.31;
  let mouth = `<path d="M ${cx - radius * 0.25} ${cy + radius * 0.22} Q ${cx} ${cy + radius * 0.48} ${cx + radius * 0.25} ${cy + radius * 0.22}" fill="none" stroke="#30313a" stroke-width="${Math.max(2, radius * 0.075)}" stroke-linecap="round"/>`;
  if (face === 'sad') mouth = `<path d="M ${cx - radius * 0.22} ${cy + radius * 0.4} Q ${cx} ${cy + radius * 0.12} ${cx + radius * 0.22} ${cy + radius * 0.4}" fill="none" stroke="#30313a" stroke-width="${Math.max(2, radius * 0.075)}" stroke-linecap="round"/>`;
  if (face === 'angry') mouth = `<path d="M ${cx - radius * 0.2} ${cy + radius * 0.35} L ${cx + radius * 0.2} ${cy + radius * 0.35}" stroke="#30313a" stroke-width="${Math.max(2, radius * 0.09)}" stroke-linecap="round"/>`;
  if (face === 'surprised' || face === 'nauseated') mouth = `<ellipse cx="${cx}" cy="${cy + radius * 0.31}" rx="${radius * 0.12}" ry="${radius * 0.16}" fill="#30313a"/>`;
  const brows = face === 'angry' ? `<path d="M ${leftEyeX - 4} ${eyeY - 5} l 9 3 M ${rightEyeX - 5} ${eyeY - 2} l 9 -3" stroke="#30313a" stroke-width="${Math.max(2, radius * .07)}" stroke-linecap="round"/>` : '';
  const glasses = accessory === 'glasses'
    ? `<g fill="none" stroke="#3b4655" stroke-width="${Math.max(2, radius * .07)}"><circle cx="${leftEyeX}" cy="${eyeY}" r="${radius * .17}"/><circle cx="${rightEyeX}" cy="${eyeY}" r="${radius * .17}"/><path d="M ${leftEyeX + radius * .17} ${eyeY} H ${rightEyeX - radius * .17}"/></g>`
    : '';
  const horns = accessory === 'horns' ? `<path d="M ${cx-radius*.55} ${cy-radius*.52} l -${radius*.18} -${radius*.46} l ${radius*.39} ${radius*.2} M ${cx+radius*.55} ${cy-radius*.52} l ${radius*.18} -${radius*.46} l -${radius*.39} ${radius*.2}" fill="#b79bef" stroke="#4b3b71" stroke-width="3" stroke-linejoin="round"/>` : '';
  const crest = accessory === 'crest' ? `<path d="M ${cx-radius*.35} ${cy-radius*.72} l ${radius*.13} -${radius*.37} l ${radius*.17} ${radius*.3} l ${radius*.2} -${radius*.33} l ${radius*.08} ${radius*.4}" fill="#81d78a" stroke="#4f8e57" stroke-width="3"/>` : '';
  return `<g>${horns}${crest}<circle cx="${cx+2}" cy="${cy+4}" r="${radius}" fill="#07111c" opacity=".22"/><circle cx="${cx}" cy="${cy}" r="${radius}" fill="${fill}" stroke="#263448" stroke-width="3"/><ellipse cx="${cx-radius*.28}" cy="${cy-radius*.46}" rx="${radius*.42}" ry="${radius*.16}" fill="#fff" opacity=".28"/><circle cx="${leftEyeX}" cy="${eyeY}" r="${eyeRadius}" fill="#26313d"/><circle cx="${rightEyeX}" cy="${eyeY}" r="${eyeRadius}" fill="#26313d"/>${brows}${glasses}${mouth}</g>`;
}

function starField(): string {
  const stars = [[42,38,2],[112,76,1.8],[188,30,1.5],[266,65,2.2],[342,27,1.4],[438,52,2],[526,28,1.5],[592,82,2],[72,164,1.4],[220,130,1.7],[402,152,1.5],[560,168,1.8]];
  return stars.map(([x,y,r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff5d5" opacity=".76"/>`).join('');
}

function house(x: number, y: number, scale = 1): string {
  return `<g transform="translate(${x} ${y}) scale(${scale})"><path d="M -31 0 L 0 -29 L 32 0 V 39 H -31 Z" fill="#d5a77d" stroke="#573f3e" stroke-width="4"/><path d="M -39 1 L 0 -39 L 40 1" fill="none" stroke="#7c4c49" stroke-width="10" stroke-linejoin="round"/><rect x="-8" y="14" width="16" height="25" rx="3" fill="#394c61"/><rect x="-24" y="9" width="9" height="10" rx="2" fill="#ffdd87"/></g>`;
}

function rocket(x: number, y: number, scale = 1): string {
  return `<g transform="translate(${x} ${y}) scale(${scale})"><path d="M 0 -61 C 35 -40 31 16 0 42 C -31 16 -35 -40 0 -61 Z" fill="#e6e9ed" stroke="#35455a" stroke-width="4"/><path d="M -23 14 L -43 43 L -12 35 M 23 14 L 43 43 L 12 35" fill="#e16b58" stroke="#773e43" stroke-width="4"/><circle cx="0" cy="-7" r="11" fill="#65c8e8" stroke="#34546b" stroke-width="4"/><path d="M -10 42 L -5 61 L 0 49 L 6 65 L 11 42" fill="#f5b942"/></g>`;
}

function cannon(x: number, y: number): string {
  return `<g transform="translate(${x} ${y})"><circle cx="0" cy="10" r="27" fill="#5b6571" stroke="#253447" stroke-width="4"/><circle cx="-7" cy="4" r="5" fill="#eef2f6"/><path d="M 10 -8 L 69 -32 L 77 -12 L 18 10 Z" fill="#9a7e58" stroke="#473e3b" stroke-width="5"/><circle cx="-1" cy="-1" r="3" fill="#26313d"/></g>`;
}

function drawExtra(art: string): string {
  switch (art) {
    case 'belt-wide':
      return `<g><ellipse cx="95" cy="266" rx="96" ry="34" fill="#6e8d9c"/><ellipse cx="310" cy="242" rx="122" ry="43" fill="#587d83"/><ellipse cx="520" cy="268" rx="90" ry="30" fill="#697e9d"/>${house(90,244,.65)}${house(310,222,.75)}${rocket(530,190,.75)}${ball(156,208,19,'#f5c451')}${ball(362,194,18,'#f5c451')}${ball(475,226,16,'#f5c451')}</g>`;
    case 'acid-brew':
      return `<g><path d="M 230 258 L 250 210 L 241 166 L 275 166 L 266 210 L 285 258 Z" fill="#7acb64" stroke="#34563e" stroke-width="5"/><rect x="245" y="151" width="28" height="18" rx="4" fill="#8b7055"/><circle cx="258" cy="224" r="15" fill="#d8f39b" opacity=".8"/>${ball(145,233,38,'#e65b61','angry')}${ball(398,233,38,'#72c65c','nauseated')}</g>`;
    case 'acid-king':
    case 'acid-king-screen':
      return `<g><rect x="150" y="56" width="340" height="235" rx="18" fill="#080f19" stroke="#6c8c69" stroke-width="9"/><rect x="166" y="72" width="308" height="202" rx="10" fill="#183326"/><circle cx="320" cy="173" r="112" fill="#80d36c" opacity=".12"/>${ball(320,180,76,'#397b42','mischievous','crest')}<path d="M 259 102 L 275 68 L 300 94 L 320 55 L 340 94 L 365 68 L 381 102" fill="#93bf55" stroke="#31553b" stroke-width="7" stroke-linejoin="round"/><path d="M 185 292 H 455" stroke="#637c68" stroke-width="9" stroke-linecap="round"/></g>`;
    case 'village-takeover':
    case 'village':
    case 'village-patrol':
      return `<g>${house(116,252,.72)}${house(500,248,.64)}<path d="M 305 88 L 305 170" stroke="#e9d4b0" stroke-width="4"/><path d="M 305 89 L 368 108 L 305 128 Z" fill="#d95757"/>${ball(208,236,30,'#df5c61','angry')}${ball(420,232,28,'#70c65a','nauseated')}</g>`;
    case 'captive-cage':
    case 'beacon-cage':
      return `<g><rect x="225" y="126" width="190" height="148" rx="12" fill="#9a714c" fill-opacity=".25" stroke="#c99b69" stroke-width="8"/>${[245,280,315,350,385].map(x=>`<path d="M ${x} 132 V 270" stroke="#c99b69" stroke-width="8"/>`).join('')}${ball(318,216,40,'#d7c6a9','sad','glasses')}</g>`;
    case 'bird-nestline':
    case 'bird-guardian':
    case 'bird-boundary':
      return `<g><path d="M 100 262 Q 180 208 270 262" stroke="#8e664a" stroke-width="18" fill="none"/><path d="M 390 260 Q 475 210 555 262" stroke="#8e664a" stroke-width="18" fill="none"/><path d="M 420 252 q 18 -50 38 0 q 20 -48 38 0" fill="none" stroke="#d6c6a2" stroke-width="8"/>${ball(278,172,40,'#49b6a4','surprised') }<path d="M 309 172 l 32 10 l -32 10 Z" fill="#e8b35a"/></g>`;
    case 'sourworks-exterior':
    case 'sourworks-vats':
    case 'sourworks-guards':
      return `<g><rect x="85" y="166" width="470" height="110" rx="14" fill="#445564" stroke="#293d4f" stroke-width="7"/><path d="M 120 165 V 112 H 190 V 166 M 440 165 V 105 H 505 V 166" fill="none" stroke="#85c979" stroke-width="12"/><rect x="225" y="182" width="82" height="80" rx="18" fill="#83d06c" opacity=".8"/><rect x="335" y="190" width="72" height="72" rx="18" fill="#8ad67b" opacity=".62"/>${ball(165,232,25,'#79c85e','nauseated')}${ball(465,228,27,'#de5d62','angry')}</g>`;
    case 'old-launchpad':
    case 'rocket-helium-sign':
    case 'helium-balloons':
    case 'rocket-button':
      return `<g><path d="M 90 278 H 560" stroke="#9b8a70" stroke-width="15"/><rect x="175" y="251" width="150" height="24" rx="7" fill="#6c7d8c"/><path d="M 390 245 H 470" stroke="#9caebb" stroke-width="9"/><circle cx="455" cy="232" r="14" fill="#e45e55" stroke="#6b3436" stroke-width="5"/>${rocket(250,198,.88)}<path d="M 430 148 q -24 -34 0 -58 q 26 26 0 58 M 510 165 q -22 -32 1 -56 q 22 28 -1 56" fill="none" stroke="#83d6f1" stroke-width="5"/>`+ball(486,100,15,'#f06b8f')+`</g>`;
    case 'lever-bridge':
      return `<g><path d="M 65 275 H 250 M 390 275 H 575" stroke="#75869a" stroke-width="26"/><path d="M 260 275 L 350 220 L 438 275" stroke="#9caebe" stroke-width="12" fill="none" stroke-dasharray="9 7"/><rect x="275" y="205" width="150" height="20" rx="7" fill="#8ca0b2" stroke="#45596d" stroke-width="5"/><path d="M 105 265 L 146 160 L 158 165 L 125 270" fill="#d6a64f" stroke="#654d35" stroke-width="5"/><circle cx="146" cy="158" r="10" fill="#f0c96e"/>${ball(505,220,30,'#f5c451','happy')}</g>`;
    case 'static-ridge-arrival':
    case 'zap-imp':
    case 'static-ridge-switch':
    case 'zap-warning':
      return `<g><path d="M 125 270 L 220 205 L 300 257 L 390 185 L 560 270" fill="none" stroke="#738398" stroke-width="28" stroke-linejoin="round"/><path d="M 420 90 l -34 70 h 32 l -21 54 l 70 -88 h -36 l 27 -36" fill="#c39aff" stroke="#694d9c" stroke-width="4"/>${ball(310,198,38,'#9b79d6','mischievous','horns')}</g>`;
    case 'beacon-garden':
    case 'beacon-awakening':
    case 'beacon-restored':
      return `<g><path d="M 120 270 Q 300 190 535 270" fill="none" stroke="#6da77c" stroke-width="30"/><g fill="#9b8dba" stroke="#594f78" stroke-width="5"><path d="M 210 248 v -75 q 0 -34 34 -34 q 34 0 34 34 v 75 M 380 250 v -74 q 0 -32 32 -32 q 32 0 32 32 v 74"/></g><path d="M 242 128 q -18 -34 0 -58 q 20 30 0 58 M 412 125 q -18 -33 0 -56 q 20 28 0 56" fill="none" stroke="#ffcc6a" stroke-width="8"/>${ball(244,178,22,'#b7a3d8','sad')}${ball(412,177,22,'#b7a3d8','happy')}</g>`;
    case 'cannon-relay':
    case 'cannon-target':
    case 'cannonball-cover':
    case 'relay-crossing':
      return `<g><path d="M 70 274 H 570" stroke="#788696" stroke-width="22"/>${cannon(220,225)}${cannon(458,225)}<circle cx="340" cy="135" r="13" fill="#d2d8e0" stroke="#7b8795" stroke-width="4"/><path d="M 340 135 l 45 -22" stroke="#c0c8d2" stroke-width="4" stroke-dasharray="5 5"/></g>`;
    case 'general-rad':
    case 'rad-crater':
    case 'rad-countdown':
    case 'six-shards':
    case 'fragment-wave':
      return `<g><circle cx="320" cy="210" r="82" fill="#8aaf51" opacity=".17"/><path d="M 320 105 l 15 26 l 31 -4 l -13 29 l 19 24 l -34 1 l -18 29 l -17 -29 l -34 -1 l 19 -24 l -13 -29 l 31 4 Z" fill="#a8d75c" stroke="#5d8748" stroke-width="4" opacity=".9"/>${ball(320,210,48,'#a8c85b','surprised','crest')}<path d="M 220 95 l 18 15 l -15 20 M 422 115 l -20 17 l 19 17 M 235 305 l 16 -17 l 13 20 M 410 296 l -17 -15 l 21 -10" stroke="#d8e58e" stroke-width="8" fill="none" stroke-linecap="round"/></g>`;
    case 'league-outpost':
    case 'outpost-patrol':
    case 'outpost-rocket-launch':
      return `<g><rect x="72" y="175" width="490" height="100" rx="12" fill="#405464" stroke="#26394b" stroke-width="7"/><path d="M 120 175 V 120 H 190 V 175 M 420 175 V 100 H 510 V 175" stroke="#8bc777" stroke-width="11" fill="none"/><path d="M 300 176 V 118 H 355 V 176" fill="#1f2c3b" stroke="#8bd078" stroke-width="5"/>${ball(195,230,30,'#dc5c61','angry')}${ball(360,226,28,'#9b79d6','mischievous','horns')}${rocket(500,208,.72)}</g>`;
    case 'outpost-captives':
      return `<g><rect x="80" y="186" width="480" height="94" rx="12" fill="#405464" stroke="#26394b" stroke-width="7"/><path d="M 150 186 V 128 H 215 V 186 M 425 186 V 116 H 490 V 186" stroke="#8bc777" stroke-width="10" fill="none"/><rect x="105" y="120" width="95" height="82" rx="9" fill="#9a714c" fill-opacity=".2" stroke="#c99b69" stroke-width="6"/>${ball(152,165,23,'#d7c6a9','sad','glasses')}${ball(300,215,26,'#b7a3d8','sad')}${ball(455,215,26,'#b7a3d8','sad')}</g>`;
    case 'home-rock':
      return `<g><ellipse cx="320" cy="285" rx="310" ry="70" fill="#6b997c"/><path d="M 0 295 Q 150 252 305 287 T 640 280" stroke="#9bc78a" stroke-width="13" fill="none"/>${house(130,254,.78)}${house(520,260,.55)}${ball(306,233,38,'#f5c451','happy')}<path d="M 0 100 L 95 78 M 480 78 L 570 48" stroke="#f5d17b" stroke-width="4" stroke-linecap="round"/></g>`;
    case 'distress-signal':
      return `<g><ellipse cx="125" cy="275" rx="108" ry="32" fill="#557a83"/><ellipse cx="505" cy="240" rx="82" ry="24" fill="#748ca0"/><path d="M 500 218 V 152" stroke="#e66c67" stroke-width="6"/><path d="M 500 152 L 530 164 L 500 175 Z" fill="#e66c67"/><circle cx="500" cy="142" r="17" fill="#f5c451" opacity=".8"/><circle cx="500" cy="142" r="34" fill="#f5c451" opacity=".12"/>${ball(118,228,27,'#f5c451','surprised')}<path d="M 170 216 Q 285 155 422 190" stroke="#f5c451" stroke-width="3" stroke-dasharray="7 9" fill="none"/></g>`;
    case 'hero-signal':
    case 'hero-edge':
    case 'hero-rollout':
      return `<g><path d="M 0 290 Q 155 250 295 281 T 640 275 V 360 H 0 Z" fill="#6f997d"/><ellipse cx="310" cy="274" rx="74" ry="18" fill="#0c1928" opacity=".24"/>${ball(310,220,43,'#f5c451','happy')}<path d="M 380 246 Q 430 206 484 175" stroke="#f5c451" stroke-width="4" stroke-dasharray="7 8" fill="none"/><ellipse cx="515" cy="165" rx="76" ry="22" fill="#607d8e"/><circle cx="515" cy="143" r="8" fill="#e66c67"/>${house(95,246,.55)}${house(555,132,.42)}</g>`;
    case 'village-rescue-route':
      return `<g>${house(95,250,.58)}${house(545,247,.58)}<path d="M 120 286 H 540" stroke="#c2a079" stroke-width="20"/><rect x="250" y="155" width="140" height="116" rx="10" fill="#9a714c" fill-opacity=".22" stroke="#c99b69" stroke-width="7"/>${ball(320,218,30,'#d7c6a9','sad','glasses')}${ball(195,236,25,'#f5c451','happy')}${ball(465,235,27,'#df5c61','angry')}</g>`;
    case 'helium-shipment-label':
      return `<g><rect x="120" y="130" width="400" height="170" rx="15" fill="#90704e" stroke="#463e3a" stroke-width="8"/><rect x="150" y="155" width="340" height="118" rx="8" fill="#eee2c9" stroke="#594d42" stroke-width="4"/><path d="M 178 185 H 460 M 178 205 H 410 M 178 225 H 440" stroke="#6b6257" stroke-width="7" stroke-linecap="round"/><text x="320" y="250" text-anchor="middle" font-size="20" font-weight="800" fill="#3a4b5a">HELIUM DEPOT</text>${ball(105,270,24,'#f5c451','happy')}</g>`;
    default:
      return `<g>${house(130,250,.7)}${ball(315,214,44,'#f5c451','happy')}${ball(485,225,29,'#de5d62','angry')}</g>`;
  }
}

export function createComicArtwork(panel: NarrativePanelData): SVGSVGElement {
  const svgNs = 'http://www.w3.org/2000/svg';
  const wrapper = document.createElementNS(svgNs, 'svg');
  wrapper.setAttribute('viewBox', '0 0 640 360');
  wrapper.setAttribute('role', 'img');
  wrapper.setAttribute('aria-label', panel.visualDescription);
  wrapper.setAttribute('class', 'comic-art-svg');
  const artKey = panel.art ?? 'belt-wide';
  const palette = ART_PALETTES[artKey] ?? { sky: '#1c3048', glow: '#f5c451', ground: '#526276', accent: '#72c8b7' };
  const extra = drawExtra(artKey);
  wrapper.innerHTML = `
    <defs>
      <linearGradient id="comic-sky-${panel.id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${palette.sky}"/><stop offset="1" stop-color="#101b2b"/></linearGradient>
      <radialGradient id="comic-glow-${panel.id}"><stop offset="0" stop-color="${palette.glow}" stop-opacity=".35"/><stop offset="1" stop-color="${palette.glow}" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="640" height="360" fill="url(#comic-sky-${panel.id})"/>
    <circle cx="500" cy="95" r="150" fill="url(#comic-glow-${panel.id})"/>
    ${starField()}
    <path d="M 0 306 Q 120 270 245 300 T 490 291 T 640 302 V 360 H 0 Z" fill="${palette.ground}" opacity=".8"/>
    ${extra}
    <path d="M 0 338 Q 140 315 280 340 T 640 334 V 360 H 0 Z" fill="#0e1828" opacity=".28"/>
  `;
  return wrapper;
}
