// Original characters and illustrations, all inline SVG.
export type Pose = 'wave' | 'jump' | 'bell' | 'dance' | 'point' | 'sleep';

const limb = (d: string, color = 'url(#gLimb)', w = 13) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`;
const hand = (x: number, y: number, c = '#F6AE1E') => `<circle cx="${x}" cy="${y}" r="9" fill="${c}"/>`;
const foot = (x: number, y: number, c = '#EE9C14') => `<ellipse cx="${x}" cy="${y}" rx="13" ry="8" fill="${c}"/>`;

const CROWN = `<g transform="translate(100 37) rotate(-7)">
<path d="M-19 9 L-23 -12 L-10 -2 L0 -17 L10 -2 L23 -12 L19 9 Z" fill="url(#gGold)" stroke="#F2A100" stroke-width="3" stroke-linejoin="round"/>
<rect x="-20" y="5" width="40" height="8" rx="4" fill="#F2A100"/>
<circle cx="-23" cy="-13" r="4" fill="#FFE98A"/><circle cx="0" cy="-18" r="4.5" fill="#FFE98A"/><circle cx="23" cy="-13" r="4" fill="#FFE98A"/>
<circle cx="0" cy="9" r="3" fill="#FF7A8A"/><circle cx="-11" cy="9" r="2.2" fill="#7CCBF2"/><circle cx="11" cy="9" r="2.2" fill="#7CCBF2"/></g>`;

const BELL = `<g transform="translate(186 96) rotate(14)" class="bell">
<path d="M0 -20 C-13 -20 -15 -4 -17 6 C-18 11 -22 12 -22 16 H22 C22 12 18 11 17 6 C15 -4 13 -20 0 -20Z" fill="url(#gGold)" stroke="#E29400" stroke-width="2"/>
<circle cx="0" cy="-22" r="4.5" fill="#F2A100"/><circle cx="0" cy="20" r="5.5" fill="#E29400"/>
<path d="M-8 -12 C-11 -8 -12 -2 -12 2" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".7"/></g>`;

/** טיפי — the yellow drop. */
export function tipi(pose: Pose, cls = ''): string {
  let arms = '', legs = '', extra = '', mouth = '', eyes = '';
  const openEyes = `<g class="eyes"><ellipse cx="80" cy="128" rx="15" ry="18" fill="#fff"/><ellipse cx="120" cy="128" rx="15" ry="18" fill="#fff"/>
<circle cx="83" cy="131" r="9.5" fill="#2B2340"/><circle cx="117" cy="131" r="9.5" fill="#2B2340"/>
<circle cx="79.5" cy="127" r="3.6" fill="#fff"/><circle cx="113.5" cy="127" r="3.6" fill="#fff"/><circle cx="86" cy="135" r="1.6" fill="#fff" opacity=".8"/><circle cx="120" cy="135" r="1.6" fill="#fff" opacity=".8"/></g>`;
  const smile = `<path d="M87 153 Q100 167 113 153" fill="none" stroke="#8A4310" stroke-width="4.5" stroke-linecap="round"/>`;
  const open = `<path d="M85 151 Q100 149 115 151 Q112 174 100 174 Q88 174 85 151Z" fill="#8C2B2B"/><path d="M92 166 Q100 160 108 166 Q105 173 100 173 Q95 173 92 166Z" fill="#FF8A9A"/>`;
  const stand = limb('M84 188 L82 210') + limb('M116 188 L118 210') + foot(78, 213) + foot(122, 213);
  eyes = openEyes; mouth = smile; legs = stand;
  switch (pose) {
    case 'wave':
      arms = limb('M50 142 Q38 152 32 164') + hand(31, 165) + `<g class="arm-wave">${limb('M150 138 Q166 124 174 104')}${hand(175, 102)}</g>`;
      mouth = open; break;
    case 'jump':
      arms = limb('M52 132 Q34 118 28 96') + hand(27, 94) + limb('M148 132 Q166 118 172 96') + hand(173, 94);
      legs = limb('M84 188 L70 206') + limb('M116 188 L130 206') + foot(66, 209) + foot(134, 209);
      mouth = open; break;
    case 'bell':
      arms = limb('M50 142 Q38 152 32 164') + hand(31, 165) + limb('M150 140 Q168 136 178 122') + hand(179, 120);
      extra = BELL; break;
    case 'dance':
      arms = limb('M52 132 Q34 120 26 100') + hand(25, 98) + limb('M150 142 Q168 148 176 162') + hand(177, 164);
      legs = limb('M84 188 L74 208') + limb('M116 188 L124 204') + foot(70, 211) + foot(130, 205);
      mouth = open; break;
    case 'point':
      arms = limb('M50 140 Q30 138 14 130') + hand(12, 129) + limb('M150 142 Q164 150 158 164') + hand(157, 165);
      break;
    case 'sleep':
      arms = limb('M50 144 Q42 156 40 168') + hand(40, 169) + limb('M150 144 Q158 156 160 168') + hand(160, 169);
      eyes = `<path d="M67 130 Q80 141 93 130" fill="none" stroke="#2B2340" stroke-width="4.5" stroke-linecap="round"/><path d="M107 130 Q120 141 133 130" fill="none" stroke="#2B2340" stroke-width="4.5" stroke-linecap="round"/>`;
      mouth = `<ellipse cx="100" cy="156" rx="5" ry="4" fill="#8A4310"/>`;
      extra = `<g fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"><path d="M150 62 h13 l-13 14 h13"/><path d="M170 36 h10 l-10 11 h10" stroke-width="4"/><path d="M186 16 h7 l-7 8 h7" stroke-width="3.2"/></g>`;
      break;
  }
  const shadow = pose === 'jump' ? `<ellipse cx="100" cy="224" rx="30" ry="5" fill="#1B4A73" opacity=".14"/>` : `<ellipse cx="100" cy="222" rx="48" ry="7" fill="#1B4A73" opacity=".18"/>`;
  return `<svg class="tipi tipi-${pose} ${cls}" viewBox="0 0 200 232" aria-hidden="true">${shadow}<g class="tipi-body">${legs}${arms}
<path d="M100 26 C 91 52, 41 92, 41 138 C 41 173, 67 197, 100 197 C 133 197, 159 173, 159 138 C 159 92, 109 52, 100 26 Z" fill="url(#gTipi)"/>
<path d="M52 160 C 62 186, 90 194, 100 194 C 124 194, 146 180, 152 156 C 140 176, 120 184, 100 184 C 80 184, 62 176, 52 160Z" fill="#E08A0A" opacity=".28"/>
<ellipse cx="70" cy="94" rx="10" ry="19" transform="rotate(28 70 94)" fill="#fff" opacity=".6"/><circle cx="60" cy="118" r="4.5" fill="#fff" opacity=".55"/>
${CROWN}${eyes}
<ellipse cx="62" cy="151" rx="10" ry="6.5" fill="#FF8FA3" opacity=".75"/><ellipse cx="138" cy="151" rx="10" ry="6.5" fill="#FF8FA3" opacity=".75"/>
${mouth}${extra}</g></svg>`;
}

/** The smiling white toilet. */
export function toilet(cls = ''): string {
  return `<svg class="toilet ${cls}" viewBox="0 0 200 222" aria-hidden="true"><ellipse cx="100" cy="212" rx="56" ry="7" fill="#1B4A73" opacity=".18"/><g class="toilet-body">
<rect x="88" y="10" width="24" height="16" rx="7" fill="#C9D9E6"/>
<rect x="48" y="18" width="104" height="92" rx="20" fill="url(#gWhite)"/>
<rect x="58" y="26" width="10" height="40" rx="5" fill="#fff" opacity=".9"/>
<path d="M68 176 H132 Q138 176 138 184 V198 Q138 208 128 208 H72 Q62 208 62 198 V184 Q62 176 68 176Z" fill="#DCE8F2"/>
<path d="M32 108 C 32 162, 62 190, 100 190 C 138 190, 168 162, 168 108 Z" fill="url(#gWhite)"/>
<path d="M44 150 C 58 180, 84 186, 100 186 C 122 186, 146 176, 158 148 C 142 168, 122 176, 100 176 C 78 176, 58 168, 44 150Z" fill="#B9CCDD" opacity=".45"/>
<ellipse cx="100" cy="106" rx="70" ry="21" fill="#fff"/><ellipse cx="100" cy="106" rx="70" ry="21" fill="none" stroke="#D3E2EF" stroke-width="2"/>
<ellipse cx="100" cy="106" rx="50" ry="12" fill="#BFE3F6"/><ellipse cx="100" cy="109" rx="42" ry="8" fill="#8FD0F2"/>
<circle cx="80" cy="140" r="9" fill="#2B2340"/><circle cx="120" cy="140" r="9" fill="#2B2340"/><circle cx="77" cy="137" r="3.2" fill="#fff"/><circle cx="117" cy="137" r="3.2" fill="#fff"/>
<ellipse cx="60" cy="154" rx="10" ry="6.5" fill="#FF8FA3" opacity=".8"/><ellipse cx="140" cy="154" rx="10" ry="6.5" fill="#FF8FA3" opacity=".8"/>
<path d="M89 155 Q100 166 111 155" fill="none" stroke="#5B4A66" stroke-width="4.5" stroke-linecap="round"/></g></svg>`;
}

/** The friendly poop character: a smooth chocolate pebble with a face, arms and legs. */
export function poop(cls = ''): string {
  const c = 'url(#gPoopLimb)';
  return `<svg class="poopc ${cls}" viewBox="0 0 200 200" aria-hidden="true"><ellipse cx="100" cy="190" rx="50" ry="7" fill="#1B4A73" opacity=".16"/>
${limb('M80 164 L78 180', c)}${limb('M120 164 L122 180', c)}${foot(74, 183, '#5E3722')}${foot(126, 183, '#5E3722')}
${limb('M36 112 Q22 118 18 132', c)}${hand(17, 133, '#6A4029')}${limb('M164 112 Q178 106 182 92', c)}${hand(183, 90, '#6A4029')}
<path d="M100 30 C 128 26, 150 40, 160 62 C 176 76, 180 104, 172 128 C 164 158, 134 172, 100 172 C 66 172, 36 158, 28 128 C 20 104, 24 76, 42 62 C 52 40, 74 32, 100 30 Z" fill="url(#gPoop)"/>
<path d="M36 136 C 48 162, 80 168, 100 168 C 128 168, 156 158, 166 132 C 150 152, 126 158, 100 158 C 74 158, 50 152, 36 136Z" fill="#4E2C18" opacity=".3"/>
<ellipse cx="64" cy="66" rx="10" ry="20" transform="rotate(38 64 66)" fill="#fff" opacity=".42"/><circle cx="48" cy="90" r="4.5" fill="#fff" opacity=".4"/>
<ellipse cx="80" cy="100" rx="15" ry="18" fill="#fff"/><ellipse cx="120" cy="100" rx="15" ry="18" fill="#fff"/>
<circle cx="83" cy="103" r="9.5" fill="#2B2340"/><circle cx="117" cy="103" r="9.5" fill="#2B2340"/><circle cx="79.5" cy="99" r="3.6" fill="#fff"/><circle cx="113.5" cy="99" r="3.6" fill="#fff"/>
<ellipse cx="60" cy="124" rx="10" ry="6.5" fill="#FF8FA3" opacity=".8"/><ellipse cx="140" cy="124" rx="10" ry="6.5" fill="#FF8FA3" opacity=".8"/>
<path d="M86 125 Q100 141 114 125" fill="none" stroke="#3A1F10" stroke-width="4.5" stroke-linecap="round"/></svg>`;
}

/** Glossy drop for the pee button. */
export function dropIcon(): string {
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><g filter="url(#soft)"><path d="M50 10 C 45 26, 20 46, 20 64 C 20 80, 33 92, 50 92 C 67 92, 80 80, 80 64 C 80 46, 55 26, 50 10 Z" fill="url(#gDrop)"/></g>
<ellipse cx="36" cy="56" rx="5" ry="11" transform="rotate(24 36 56)" fill="#fff" opacity=".9"/><circle cx="32" cy="72" r="3" fill="#fff" opacity=".8"/></svg>`;
}

/** Gift box. The lid is a separate group so it can open. */
export function gift(cls = ''): string {
  return `<svg class="gift ${cls}" viewBox="0 0 200 200" aria-hidden="true"><ellipse cx="100" cy="186" rx="64" ry="8" fill="#1B4A73" opacity=".18"/>
<ellipse class="gift-glow" cx="100" cy="92" rx="56" ry="20" fill="#FFF3A6"/>
<rect x="38" y="92" width="124" height="92" rx="16" fill="url(#gRed)"/><path d="M38 108 Q38 92 54 92 H146 Q162 92 162 108 V112 H38Z" fill="#C93A4C" opacity=".35"/>
<rect x="88" y="92" width="24" height="92" fill="url(#gGold)"/><rect x="48" y="112" width="8" height="52" rx="4" fill="#fff" opacity=".35"/>
<g class="gift-lid"><rect x="28" y="66" width="144" height="36" rx="14" fill="url(#gRedLid)"/><rect x="86" y="66" width="28" height="36" fill="url(#gGold)"/>
<rect x="38" y="72" width="40" height="7" rx="3.5" fill="#fff" opacity=".4"/>
<path d="M100 64 C 84 34, 52 36, 58 54 C 62 66, 86 66, 100 64Z" fill="url(#gGold)" stroke="#E29400" stroke-width="2"/>
<path d="M100 64 C 116 34, 148 36, 142 54 C 138 66, 114 66, 100 64Z" fill="url(#gGold)" stroke="#E29400" stroke-width="2"/>
<circle cx="100" cy="62" r="10" fill="#F2A100"/><circle cx="97" cy="59" r="3" fill="#fff" opacity=".6"/></g></svg>`;
}

export function star(cx: number, cy: number, R: number, r: number, rot = -90): string {
  const p: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = ((rot + i * 36) * Math.PI) / 180, rad = i % 2 ? r : R;
    p.push((cx + rad * Math.cos(a)).toFixed(1) + ',' + (cy + rad * Math.sin(a)).toFixed(1));
  }
  return p.join(' ');
}
export function starSvg(cls = ''): string {
  return `<svg class="star ${cls}" viewBox="0 0 100 100" aria-hidden="true"><polygon points="${star(50, 52, 38, 19)}" fill="url(#gStar)" stroke="url(#gStar)" stroke-width="10" stroke-linejoin="round"/><ellipse cx="40" cy="40" rx="5" ry="9" transform="rotate(30 40 40)" fill="#fff" opacity=".8"/></svg>`;
}

/** Light rays behind the prize. */
export function rays(): string {
  let p = '';
  for (let i = 0; i < 12; i++) p += `<path d="M0 0 L-16 -200 L16 -200 Z" transform="rotate(${i * 30})" fill="#fff" opacity="${i % 2 ? 0.5 : 0.28}"/>`;
  return `<svg class="rays" viewBox="-200 -200 400 400" aria-hidden="true"><g>${p}</g><circle r="120" fill="url(#gGlow)"/></svg>`;
}

// ---------- small UI icons ----------
const ic = (body: string, vb = '0 0 24 24') => `<svg viewBox="${vb}" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
export const ICON = {
  lock: ic('<rect x="5" y="10.5" width="14" height="10" rx="3" fill="currentColor" stroke="none"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>'),
  home: ic('<path d="M4 11.5 12 4l8 7.5"/><path d="M6.5 10v9.5h11V10" fill="currentColor" fill-opacity=".25"/>'),
  back: ic('<path d="M9 5l7 7-7 7"/>'),
  prev: ic('<path d="M9 5l7 7-7 7"/>'),
  next: ic('<path d="M15 5l-7 7 7 7"/>'),
  plus: ic('<path d="M12 5v14M5 12h14"/>'),
  minus: ic('<path d="M5 12h14"/>'),
  close: ic('<path d="M6 6l12 12M18 6L6 18"/>'),
  trash: ic('<path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12"/>'),
  drop: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c-1 3.5-6 7.5-6 11.5a6 6 0 0 0 12 0C18 10.500 13 6.500 12 3z" fill="currentColor"/></svg>`,
  pebble: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4c3.500-.5 6 1.500 7 4 2 2 2.500 5.500 1.500 8-1 3.500-4.500 5-8.500 5s-7.500-1.500-8.500-5c-1-2.500-.5-6 1.500-8 1-2.500 4-3.500 7-4z" fill="currentColor"/></svg>`,
  splash: `<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="17" rx="9" ry="3.500" fill="currentColor"/><circle cx="7" cy="9" r="2" fill="currentColor"/><circle cx="13" cy="6" r="2.500" fill="currentColor"/><circle cx="18" cy="10" r="1.800" fill="currentColor"/></svg>`,
};
