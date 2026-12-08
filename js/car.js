// رسم سيارة سيدان (شكل قريب من إلنترا) بالـ SVG مع مناطق قابلة للضغط
import { icon } from './icons.js';
import { AREAS } from './parts.js';

// مواقع النقاط التفاعلية على السيارة (viewBox 0 0 800 300) - مقدمة السيارة على اليسار
export const HOTSPOTS = [
  { area: 'engine',       x: 185, y: 128 },
  { area: 'glass',        x: 312, y: 96 },
  { area: 'cabin',        x: 450, y: 98 },
  { area: 'fuel',         x: 676, y: 188 },
  { area: 'electrical',   x: 84,  y: 168 },
  { area: 'wheels',       x: 592, y: 214 },
  { area: 'transmission', x: 330, y: 214 },
  { area: 'sensors',      x: 420, y: 178 }
];

function wheel(cx, cy, id) {
  const spokes = Array.from({ length: 5 }, (_, i) => {
    const a = (i * 72) * Math.PI / 180;
    const x = cx + Math.cos(a) * 26, y = cy + Math.sin(a) * 26;
    return `<path d="M${cx} ${cy} L${x.toFixed(1)} ${y.toFixed(1)}" />`;
  }).join('');
  return `
  <g class="wheel" id="${id}">
    <circle cx="${cx}" cy="${cy}" r="47" class="tyre"/>
    <circle cx="${cx}" cy="${cy}" r="33" class="rim"/>
    <g class="spokes" style="transform-origin:${cx}px ${cy}px">${spokes}
      <circle cx="${cx}" cy="${cy}" r="31" class="rim-edge"/></g>
    <circle cx="${cx}" cy="${cy}" r="7" class="hub"/>
  </g>`;
}

let uid = 0;
export function carSVG({ interactive = false, statuses = {} } = {}) {
  const k = 'c' + (++uid);
  const hs = interactive ? HOTSPOTS.map(h => {
    const st = statuses[h.area] || 'ok';
    return `<g transform="translate(${h.x} ${h.y})"><g class="hotspot st-${st}" data-area="${h.area}" tabindex="0" role="button" aria-label="${AREAS[h.area].name}">
      <circle r="26" class="hs-pulse"/>
      <circle r="17" class="hs-dot"/>
      <g transform="translate(-9 -9) scale(.75)" class="hs-ic">${icon(areaIcon(h.area)).replace('<svg', '<svg width="24" height="24"')}</g>
    </g></g>`;
  }).join('') : '';

  return `
<svg class="car-svg" viewBox="0 0 800 300" xmlns="http://www.w3.org/2000/svg" aria-label="سيارتك">
  <defs>
    <linearGradient id="bodyG${k}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="var(--car-top)"/>
      <stop offset=".55" stop-color="var(--car-mid)"/>
      <stop offset="1" stop-color="var(--car-bottom)"/>
    </linearGradient>
    <linearGradient id="glassG${k}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#cfe3ff" stop-opacity=".95"/>
      <stop offset="1" stop-color="#5b7bb0" stop-opacity=".9"/>
    </linearGradient>
    <radialGradient id="lightG${k}"><stop offset="0" stop-color="#fffbe6"/><stop offset="1" stop-color="#ffd54a" stop-opacity="0"/></radialGradient>
  </defs>
  <ellipse cx="400" cy="262" rx="330" ry="14" class="shadow"/>
  <g class="car-body-group">
    <path fill="url(#bodyG${k})" class="body" d="M60 205 Q50 176 72 160 L122 147 Q205 131 272 127 L342 80 Q420 62 500 66 Q585 72 642 120 L720 127 Q750 132 752 160 L750 200 Q747 213 730 214 L650 214 A58 58 0 0 0 534 214 L230 214 A58 58 0 0 0 114 214 L76 214 Q62 212 60 205 Z"/>
    <path fill="url(#glassG${k})" class="glass" d="M290 126 L346 86 Q420 71 446 72 L446 124 Z"/>
    <path fill="url(#glassG${k})" class="glass" d="M456 72 Q540 74 606 122 L456 124 Z"/>
    <path class="trim" d="M120 168 Q400 150 748 158"/>
    <path class="trim faint" d="M290 128 L448 126 L448 205 M448 126 L612 124 Q625 160 628 205"/>
    <rect class="handle" x="395" y="140" width="26" height="5" rx="2.5"/>
    <rect class="handle" x="560" y="138" width="26" height="5" rx="2.5"/>
    <path class="mirror" d="M300 122 L318 112 L326 124 Z"/>
    <path class="headlight" d="M66 166 Q80 152 128 148 Q118 166 74 172 Z"/>
    <path class="taillight" d="M716 132 L750 140 L750 158 L722 150 Z"/>
    <path class="grille" d="M60 196 Q72 188 100 190"/>
    <circle cx="70" cy="166" r="22" fill="url(#lightG${k})" class="beam"/>
  </g>
  ${wheel(172, 214, 'wFront')}
  ${wheel(592, 214, 'wRear')}
  ${hs}
</svg>`;
}

export function areaIcon(area) {
  return { engine: 'engine', transmission: 'gear', wheels: 'tyre', electrical: 'battery', cabin: 'snow', glass: 'wiper', fuel: 'fuel', sensors: 'gauge' }[area] || 'car';
}

// دركسون متحرك لصفحة الدخول
export function steeringSVG() {
  return `<svg class="steer-svg" viewBox="0 0 200 200" aria-hidden="true">
    <circle cx="100" cy="100" r="86" class="s-rim"/>
    <circle cx="100" cy="100" r="74" class="s-rim-in"/>
    <path class="s-spoke" d="M26 92 Q60 84 78 96 L122 96 Q140 84 174 92 L174 108 Q140 104 126 116 L114 172 L86 172 L74 116 Q60 104 26 108 Z"/>
    <circle cx="100" cy="106" r="20" class="s-hub"/>
    <path class="s-logo" d="M90 106 h20 M100 98 v16"/>
  </svg>`;
}
