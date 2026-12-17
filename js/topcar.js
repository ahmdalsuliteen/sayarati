// =====================================================================
// النترا من فوق: رسمة SVG بطبقات (كبوت، شنطة، أبواب، كفرات، داخلية، أسفل السيارة)
// المقدمة فوق. إحداثيات: عرض 400 وطول 1000، والسيارة من 20 إلى 380 عرض ومن 40 إلى 961 طول.
// =====================================================================
const f = n => Math.round(n * 10) / 10;
function cr(pts, closed = true) {
  const n = pts.length, P = i => pts[(i + n) % n];
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  const m = closed ? n : n - 1;
  for (let i = 0; i < m; i++) {
    const p0 = closed ? P(i - 1) : (pts[i - 1] || pts[i]), p1 = P(i), p2 = P(i + 1), p3 = closed ? P(i + 2) : (pts[i + 2] || p2);
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d + (closed ? 'Z' : '');
}
const C = 200;
const sym = h => [...h.map(([w, y]) => [C + w, y]), ...h.slice(1, -1).reverse().map(([w, y]) => [C - w, y])];
const S = h => cr(sym(h));

export const P = {
  body: S([[0, 40], [50, 41], [100, 46], [138, 56], [160, 72], [172, 96], [178, 135], [180, 200], [180, 280], [177, 340], [175, 400], [175, 480], [177, 580], [179, 680], [180, 760], [178, 830], [171, 885], [156, 922], [128, 946], [78, 957], [0, 960]]),
  hood: S([[0, 56], [60, 58], [108, 64], [138, 76], [151, 100], [155, 150], [153, 240], [148, 300], [144, 336], [80, 332], [0, 330]]),
  gh: S([[0, 332], [70, 334], [126, 344], [148, 372], [153, 440], [153, 540], [150, 650], [143, 740], [128, 795], [96, 816], [0, 820]]),
  ws: S([[0, 336], [70, 338], [122, 347], [140, 370], [128, 470], [64, 478], [0, 479]]),
  roof: S([[0, 484], [106, 478], [122, 492], [124, 600], [121, 690], [110, 708], [0, 712]]),
  rw: S([[0, 716], [108, 712], [120, 730], [118, 790], [94, 810], [0, 813]]),
  trunk: S([[0, 822], [100, 818], [134, 806], [150, 822], [156, 860], [150, 905], [130, 930], [90, 944], [0, 947]]),
  trunkTub: S([[0, 826], [98, 822], [128, 812], [142, 828], [146, 862], [140, 902], [122, 924], [88, 936], [0, 939]]),
  bay: S([[0, 60], [60, 62], [106, 68], [134, 80], [147, 102], [151, 150], [149, 240], [144, 300], [140, 332], [80, 328], [0, 326]]),
  cabin: S([[0, 338], [130, 346], [150, 372], [152, 520], [150, 640], [144, 740], [130, 796], [96, 816], [0, 820]]),
};
// الأبواب (الجهة اليمين، واليسار مقلوبة)
const doorF = 'M150 372 L176 372 L177 578 L152 578 Z';
const doorR = 'M152 582 L177 582 L179 750 L144 748 Z';
export const DOOR_HINGE = { f: 372, r: 584 };

export const TYRES = { fl: [28, 215], fr: [372, 215], rl: [28, 765], rr: [372, 765] };

export function topDefs(u) {
  return `<defs>
    <linearGradient id="${u}pt" x1="0" x2="1"><stop offset="0" style="stop-color:var(--pd)"/><stop offset=".07" style="stop-color:var(--pc)"/><stop offset=".22" style="stop-color:var(--pa)"/><stop offset=".5" style="stop-color:var(--pb)"/><stop offset=".78" style="stop-color:var(--pa)"/><stop offset=".93" style="stop-color:var(--pc)"/><stop offset="1" style="stop-color:var(--pd)"/></linearGradient>
    <linearGradient id="${u}pl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".0"/><stop offset=".25" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset=".8" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <linearGradient id="${u}rf" x1="0" x2="1"><stop offset="0" style="stop-color:var(--pc)"/><stop offset=".3" style="stop-color:var(--pb)"/><stop offset=".55" style="stop-color:var(--pe)"/><stop offset=".75" style="stop-color:var(--pb)"/><stop offset="1" style="stop-color:var(--pc)"/></linearGradient>
    <linearGradient id="${u}gl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#34496b"/><stop offset=".6" stop-color="#121b2c"/><stop offset="1" stop-color="#070b14"/></linearGradient>
    <linearGradient id="${u}gl2" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#2c3e5c"/><stop offset=".7" stop-color="#0f1726"/><stop offset="1" stop-color="#070b14"/></linearGradient>
    <linearGradient id="${u}side" x1="0" x2="1"><stop offset="0" stop-color="#05080e"/><stop offset=".5" stop-color="#1a2638"/><stop offset="1" stop-color="#05080e"/></linearGradient>
    <linearGradient id="${u}refl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".45" stop-color="#cfe3ff" stop-opacity=".16"/><stop offset=".55" stop-color="#cfe3ff" stop-opacity=".04"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <radialGradient id="${u}sh" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#000" stop-opacity=".85"/><stop offset=".7" stop-color="#000" stop-opacity=".45"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
    <linearGradient id="${u}bay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1119"/><stop offset="1" stop-color="#1a202b"/></linearGradient>
    <linearGradient id="${u}blk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3c4350"/><stop offset="1" stop-color="#151920"/></linearGradient>
    <linearGradient id="${u}mt" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9dfe7"/><stop offset=".5" stop-color="#8a94a3"/><stop offset="1" stop-color="#4d5562"/></linearGradient>
    <linearGradient id="${u}seat" x1="0" x2="1"><stop offset="0" stop-color="#15181e"/><stop offset=".5" stop-color="#2c313b"/><stop offset="1" stop-color="#15181e"/></linearGradient>
    <linearGradient id="${u}tyre" x1="0" x2="1"><stop offset="0" stop-color="#050608"/><stop offset=".5" stop-color="#22262d"/><stop offset="1" stop-color="#050608"/></linearGradient>
    <linearGradient id="${u}beam" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#e6f3ff" stop-opacity=".55"/><stop offset="1" stop-color="#e6f3ff" stop-opacity="0"/></linearGradient>
    <radialGradient id="${u}tail"><stop offset="0" stop-color="#ff3b3b" stop-opacity=".75"/><stop offset="1" stop-color="#ff0000" stop-opacity="0"/></radialGradient>
    <radialGradient id="${u}amb"><stop offset="0" stop-color="#ffb020" stop-opacity=".9"/><stop offset="1" stop-color="#ffb020" stop-opacity="0"/></radialGradient>
    <filter id="${u}blur" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="7"/></filter>
    <filter id="${u}blur2" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="3"/></filter>
    <clipPath id="${u}bc"><path d="${P.body}"/></clipPath>
  </defs>`;
}

function tyre(u, k) {
  const [x, y] = TYRES[k];
  return `<g class="tc-tyre t-${k}" style="--tx:${x}px;--ty:${y}px;--out:${x > 200 ? 46 : -46}px">
    <rect x="-22" y="-66" width="44" height="132" rx="14" fill="url(#${u}tyre)"/>
    <g class="tc-tread">${Array.from({ length: 11 }, (_, i) => `<path d="M-19 ${-58 + i * 11}h38" stroke="#000" stroke-opacity=".55" stroke-width="3"/>`).join('')}</g>
    <rect x="-22" y="-66" width="44" height="132" rx="14" fill="none" stroke="#2c313a" stroke-width="1.5"/>
  </g>`;
}

// اللي تحت الكبوت من فوق
function bayArt(u) {
  return `<g class="tc-bay">
    <path d="${P.bay}" fill="url(#${u}bay)"/>
    <rect x="66" y="70" width="268" height="20" rx="8" fill="#1c2433"/>${Array.from({ length: 24 }, (_, i) => `<path d="M${74 + i * 10.9} 73v14" stroke="#33415c" stroke-width="2.4"/>`).join('')}
    <g filter="url(#${u}blur2)" opacity=".7"><rect x="140" y="136" width="124" height="140" rx="22" fill="#000"/></g>
    <rect x="138" y="130" width="124" height="140" rx="22" fill="url(#${u}blk)"/>
    <rect x="150" y="142" width="100" height="116" rx="16" fill="none" stroke="#525b6b" stroke-width="2"/>
    <path d="M168 160h64M168 176h64" stroke="#5a6475" stroke-width="3" stroke-linecap="round"/>
    ${[0, 1, 2, 3].map(i => `<circle cx="${170 + i * 20}" cy="222" r="7" fill="#262c36" stroke="#6b7586" stroke-width="2"/>`).join('')}
    <circle cx="200" cy="196" r="10" fill="#f0b429" stroke="#8a5a00" stroke-width="2"/>
    <rect x="66" y="108" width="62" height="100" rx="16" fill="url(#${u}blk)"/><rect x="74" y="118" width="46" height="78" rx="9" fill="#2b323f"/>${Array.from({ length: 6 }, (_, i) => `<path d="M80 ${128 + i * 11}h34" stroke="#3a4352" stroke-width="2"/>`).join('')}
    <path d="M97 208C97 244 140 246 140 220" stroke="#22272f" stroke-width="18" fill="none" stroke-linecap="round"/>
    <rect x="274" y="196" width="68" height="96" rx="8" fill="#191d24" stroke="#3d4553" stroke-width="2"/><rect x="282" y="203" width="16" height="10" rx="2" fill="#e0475b"/><rect x="318" y="203" width="16" height="10" rx="2" fill="#4a5262"/><rect x="282" y="226" width="52" height="5" rx="2" fill="#2f6fdb" opacity=".7"/>
    <circle cx="302" cy="118" r="24" fill="#dde3ea" opacity=".92"/><circle cx="302" cy="118" r="11" fill="#38bdf8"/>
    <circle cx="112" cy="262" r="15" fill="#dde3ea" opacity=".9"/><circle cx="112" cy="262" r="7" fill="#f2c14e"/>
    <circle cx="84" cy="98" r="11" fill="#4fb3ff" opacity=".9"/>
    <path d="M262 160C290 160 300 150 302 142" stroke="#1f8fd6" stroke-width="7" fill="none" stroke-linecap="round" opacity=".8"/>
    <path d="M138 260C120 290 160 300 170 300" stroke="#1f8fd6" stroke-width="7" fill="none" stroke-linecap="round" opacity=".6"/>
    <rect x="222" y="282" width="56" height="34" rx="8" fill="url(#${u}mt)" opacity=".85"/>
  </g>`;
}

// الداخلية من فوق
function cabinArt(u) {
  const seat = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-30" y="-6" width="60" height="70" rx="14" fill="url(#${u}seat)"/><rect x="-27" y="-38" width="54" height="34" rx="12" fill="url(#${u}seat)"/><rect x="-14" y="-50" width="28" height="14" rx="6" fill="#2c313b"/><path d="M-18 10h36M-18 30h36" stroke="#000" stroke-opacity=".35" stroke-width="2"/></g>`;
  return `<g class="tc-cabin">
    <path d="${P.cabin}" fill="#0b0e14"/>
    <path d="M60 350C120 372 280 372 340 350L344 398C280 410 120 410 56 398Z" fill="#1b2029"/>
    <path d="M70 380C130 392 270 392 330 380" stroke="#2f6fdb" stroke-width="2" opacity=".5" fill="none"/>
    <g transform="translate(140 430)"><circle r="26" fill="none" stroke="#2c313b" stroke-width="8"/><circle r="9" fill="#2c313b"/><path d="M-26 0h52" stroke="#2c313b" stroke-width="6"/></g>
    ${seat(140, 520)}${seat(260, 520)}
    <rect x="182" y="430" width="36" height="160" rx="10" fill="#171b22"/><rect x="190" y="470" width="20" height="30" rx="6" fill="#2c313b"/>
    <g transform="translate(200 690)"><rect x="-110" y="-10" width="220" height="64" rx="16" fill="url(#${u}seat)"/><rect x="-104" y="-40" width="208" height="34" rx="12" fill="url(#${u}seat)"/><path d="M-36 -36v84M36 -36v84" stroke="#000" stroke-opacity=".35" stroke-width="2"/></g>
  </g>`;
}

// أسفل السيارة (وضع الأشعة)
function underArt(u) {
  return `<g class="tc-under">
    <path d="M60 215H340M60 765H340" stroke="url(#${u}mt)" stroke-width="8" stroke-linecap="round"/>
    <rect x="128" y="120" width="144" height="170" rx="22" fill="#20262f" stroke="#5f6b7c" stroke-width="2"/>
    <rect x="236" y="250" width="70" height="90" rx="14" fill="#2a303a" stroke="#5f6b7c" stroke-width="2"/>
    <path class="tc-exh" d="M230 290C232 340 236 380 238 430V800C238 850 246 880 262 930" stroke="url(#${u}mt)" stroke-width="10" fill="none" stroke-linecap="round"/>
    <rect x="224" y="400" width="28" height="70" rx="12" fill="url(#${u}mt)"/>
    <rect x="236" y="830" width="50" height="80" rx="20" fill="url(#${u}mt)"/>
    <path d="M110 640H290L298 700H102Z" fill="#163a2c" stroke="#2fc486" stroke-width="2"/><path class="tc-fuel" d="M150 640C150 500 170 300 175 280" stroke="#2fc486" stroke-width="3" stroke-dasharray="6 6" fill="none"/>
    <path d="M90 300V700M310 300V700" stroke="#3a4555" stroke-width="5" opacity=".7"/>
  </g>`;
}

function trunkArt(u) {
  return `<g class="tc-tub"><path d="${P.trunkTub}" fill="#0b0e14"/><path d="M80 840H320L312 920H88Z" fill="#171b22"/>
    <ellipse cx="200" cy="880" rx="70" ry="34" fill="#0e1117" stroke="#2c313b" stroke-width="10"/><ellipse cx="200" cy="880" rx="34" ry="16" fill="url(#${u}mt)"/></g>`;
}

let UID = 0;
export function topCarSVG({ cls = '', full = true, vb = '0 0 400 1000' } = {}) {
  const u = 'tc' + (++UID);
  // الباب من فوق: شريط زجاج داكن من جوا وكتف بلون السيارة من برا
  const door = (d, side, which) => `<g class="tc-door d-${side}${which}" data-side="${side}" data-hy="${DOOR_HINGE[which]}"><g transform="${side === 'l' ? 'translate(200 0) scale(-1 1)' : 'translate(200 0)'}">
    <clipPath id="${u}c${side}${which}"><path d="${d}"/></clipPath>
    <path d="${d}" fill="#0c1220"/><g clip-path="url(#${u}c${side}${which})"><rect x="166" y="300" width="20" height="500" fill="url(#${u}pt)"/><rect x="140" y="300" width="27" height="500" fill="url(#${u}gl)" opacity=".9"/></g>
    <path d="${d}" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="1"/></g></g>`;
  return `<svg class="tcar ${cls}" viewBox="${vb}" role="img" aria-label="سيارتك من فوق">
    ${topDefs(u)}
    <g class="tc-world">
      <ellipse cx="200" cy="505" rx="205" ry="500" fill="url(#${u}sh)" opacity=".75"/>
      <rect x="22" y="44" width="356" height="914" rx="70" fill="#000" opacity=".55" filter="url(#${u}blur)"/>
      ${full ? `<g class="tc-beams"><path d="M58 70L-40 -260H150L120 50Z" fill="url(#${u}beam)"/><path d="M342 70L440 -260H250L280 50Z" fill="url(#${u}beam)"/></g>` : ''}
      ${Object.keys(TYRES).map(k => tyre(u, k)).join('')}
      ${full ? underArt(u) : ''}
      <g class="tc-bodyall">
        <path class="tc-body" d="${P.body}" fill="url(#${u}pt)"/>
        <g clip-path="url(#${u}bc)">
          <path d="${P.body}" fill="url(#${u}pl)"/>
          <path class="tc-sweep" d="M-200 0H-80L120 1000H0Z" fill="#fff" opacity=".18"/>
          <path d="M20 960C120 930 280 930 380 960V980H20Z" fill="#000" opacity=".18"/>
        </g>
        ${full ? `<g class="tc-doorgaps">${[doorF, doorR].map(d => `<path transform="translate(200 0)" d="${d}" fill="#06080c"/><path transform="translate(200 0) scale(-1 1)" d="${d}" fill="#06080c"/>`).join('')}</g>` : ''}
        ${full ? cabinArt(u) : ''}
        <g class="tc-glass">
          <path d="${P.gh}" fill="url(#${u}side)"/>
          <g filter="url(#${u}blur2)" opacity=".55"><path d="${P.gh}" fill="none" stroke="#000" stroke-width="8"/></g>
          <path d="${P.ws}" fill="url(#${u}gl)"/><path d="${P.ws}" fill="url(#${u}refl)"/>
          <path d="${P.ws}" fill="none" style="stroke:var(--pb)" stroke-width="5" opacity=".9"/>
          <path class="tc-roof" d="${P.roof}" fill="url(#${u}rf)"/>
          <path d="M150 500L250 500L262 690H138Z" fill="#fff" opacity=".1"/>
          <path d="${P.rw}" fill="url(#${u}gl2)"/><path d="${P.rw}" fill="url(#${u}refl)"/>
          ${[1, -1].map(k => `<g transform="translate(200 0) scale(${k} 1)" style="fill:var(--pa)"><path d="M118 692L146 696L141 742L113 708Z"/><rect x="122" y="577" width="30" height="7"/></g>`).join('')}
        </g>
        <path d="M33 370C21 370 6 374 4 384C3 394 14 398 30 396Z" fill="url(#${u}pt)" stroke="#000" stroke-opacity=".25"/>
        <path d="M367 370C379 370 394 374 396 384C397 394 386 398 370 396Z" fill="url(#${u}pt)" stroke="#000" stroke-opacity=".25"/>
        <circle class="tc-sig" cx="8" cy="386" r="16" fill="url(#${u}amb)" opacity="0"/><circle class="tc-sig" cx="392" cy="386" r="16" fill="url(#${u}amb)" opacity="0"/>
        <path d="M26 420h12M362 420h12M26 600h12M362 600h12" stroke="#000" stroke-opacity=".35" stroke-width="3" stroke-linecap="round"/>
        ${full ? Object.entries({ f: doorF, r: doorR }).map(([w, d]) => door(d, 'r', w) + door(d, 'l', w)).join('') : ''}
        <g class="tc-heads">
          <path d="M44 86C58 64 86 52 116 48L118 60C92 64 68 74 54 96Z" fill="#cfe2f7"/><path d="M356 86C342 64 314 52 284 48L282 60C308 64 332 74 346 96Z" fill="#cfe2f7"/>
          <path d="M52 84C66 68 90 58 114 55" stroke="#fff" stroke-width="2.5" fill="none" class="tc-drl"/><path d="M348 84C334 68 310 58 286 55" stroke="#fff" stroke-width="2.5" fill="none" class="tc-drl"/>
        </g>
        <path d="M120 44C160 38 240 38 280 44" stroke="#000" stroke-opacity=".25" stroke-width="3" fill="none"/>
        <g class="tc-tails">
          <path d="M42 880C52 914 84 940 124 950L126 940C92 930 64 908 54 878Z" fill="#b5121e"/><path d="M358 880C348 914 316 940 276 950L274 940C308 930 336 908 346 878Z" fill="#b5121e"/>
          <ellipse class="tc-tailglow" cx="70" cy="925" rx="50" ry="28" fill="url(#${u}tail)" opacity=".35"/><ellipse class="tc-tailglow" cx="330" cy="925" rx="50" ry="28" fill="url(#${u}tail)" opacity=".35"/>
        </g>
      </g>
      ${full ? bayArt(u) : ''}
      <g class="tc-hood"><path d="${P.hood}" fill="url(#${u}pt)"/><path d="${P.hood}" fill="url(#${u}pl)"/>
        <path d="M150 70C160 180 168 260 172 326M250 70C240 180 232 260 228 326" style="stroke:var(--pe)" stroke-width="2.4" fill="none" opacity=".9"/>
        <path d="M153 70C163 180 171 260 175 326M247 70C237 180 229 260 225 326" stroke="#000" stroke-opacity=".14" stroke-width="2" fill="none"/>
        <path d="${P.hood}" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="1.2"/>
        <path d="M184 66h32l-4 10h-24z" fill="#9aa4b2"/></g>
      ${full ? trunkArt(u) : ''}
      <g class="tc-trunk"><path d="${P.trunk}" fill="url(#${u}pt)"/><path d="${P.trunk}" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="1.2"/>
        <path d="M150 905C170 912 230 912 250 905" style="stroke:var(--pe)" stroke-width="2" fill="none" opacity=".8"/><rect x="186" y="918" width="28" height="6" rx="3" fill="#9aa4b2"/></g>
      <g class="tc-zones">
        <path class="z z-under" d="${P.body}"/>
        <path class="z z-cabin" d="${P.gh}"/>
        <path class="z z-hood" d="${P.hood}"/>
        <path class="z z-trunk" d="${P.trunk}"/>
        <g class="z z-out"><path d="M44 86C58 64 86 52 116 48L118 60C92 64 68 74 54 96Z M356 86C342 64 314 52 284 48L282 60C308 64 332 74 346 96Z M42 880C52 914 84 940 124 950L126 940C92 930 64 908 54 878Z M358 880C348 914 316 940 276 950L274 940C308 930 336 908 346 878Z"/></g>
        <g class="z z-wheels">${Object.values(TYRES).map(([x, y]) => `<rect x="${x - 28}" y="${y - 72}" width="56" height="144" rx="18"/>`).join('')}</g>
      </g>
      <g class="tc-marks"></g>
    </g>
  </svg>`;
}
