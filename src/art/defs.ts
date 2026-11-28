// Shared SVG gradients and filters, injected once into the page.
const rg = (id: string, stops: [number, string][], cx = 0.36, cy = 0.3, r = 0.8) =>
  `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</radialGradient>`;
const lg = (id: string, a: string, b: string) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;

export const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
${rg('gTipi', [[0, '#FFF3A6'], [0.45, '#FFD340'], [1, '#F2A217']])}
${lg('gLimb', '#FFD340', '#F0A01A')}
${lg('gGold', '#FFE98A', '#F2A100')}
${rg('gWhite', [[0, '#FFFFFF'], [0.6, '#F3F8FC'], [1, '#D3E2EF']])}
${rg('gPoop', [[0, '#C48F63'], [0.5, '#8A5A3B'], [1, '#6A4029']])}
${lg('gPoopLimb', '#8A5A3B', '#6A4029')}
${rg('gDrop', [[0, '#FFFFFF'], [0.5, '#FFF4B8'], [1, '#FFDA6B']])}
${lg('gRed', '#FF8A80', '#E8475A')}
${lg('gRedLid', '#FF9F96', '#F05A6A')}
${lg('gGreen', '#6FE6AE', '#2DB679')}
${lg('gSky', '#8FD6F7', '#4EADE6')}
${rg('gStar', [[0, '#FFFBD6'], [0.5, '#FFE066'], [1, '#FFB81F']])}
${rg('gGlow', [[0, '#FFFFFF'], [0.5, 'rgba(255,255,255,.55)'], [1, 'rgba(255,255,255,0)']], 0.5, 0.5, 0.5)}
<filter id="clay" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
  <feGaussianBlur in="SourceAlpha" stdDeviation="1.6" result="b"/>
  <feSpecularLighting in="b" surfaceScale="3.2" specularConstant="0.55" specularExponent="14" lighting-color="#ffffff" result="s"><feDistantLight azimuth="230" elevation="52"/></feSpecularLighting>
  <feComposite in="s" in2="SourceAlpha" operator="in" result="s2"/>
  <feDiffuseLighting in="b" surfaceScale="2.4" diffuseConstant="1.05" lighting-color="#ffffff" result="d"><feDistantLight azimuth="230" elevation="62"/></feDiffuseLighting>
  <feComposite in="SourceGraphic" in2="d" operator="arithmetic" k1="0.55" k2="0.5" k3="0" k4="0" result="lit"/>
  <feComposite in="lit" in2="SourceAlpha" operator="in" result="lit2"/>
  <feComposite in="s2" in2="lit2" operator="arithmetic" k1="0" k2="0.8" k3="1" k4="0"/>
</filter>
<filter id="soft" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#1B4A73" flood-opacity=".28"/></filter>
</defs></svg>`;
