// =====================================================================
// اللي تحت الكبوت من فوق (مكينة Gamma 1.6 بالعرض) بتفاصيل قريبة من الحقيقة
// كل قطعة عليها data-k يطابق مجموعتها في studiodata.js عشان تنوّر لما تختارها
// الحركات تشتغل بس والكبوت مفتوح (.s-hood)
// =====================================================================
const bolt = (x, y, r = 3) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#8c96a5"/><circle cx="${x - r * .3}" cy="${y - r * .3}" r="${r * .45}" fill="#d6dce4"/>`;
const ribs = (x, y, w, h, n, dir = 'v', c = '#000', o = .35) => Array.from({ length: n }, (_, i) => dir === 'v'
  ? `<path d="M${x + (i + .5) * w / n} ${y}v${h}" stroke="${c}" stroke-opacity="${o}" stroke-width="1.6"/>`
  : `<path d="M${x} ${y + (i + .5) * h / n}h${w}" stroke="${c}" stroke-opacity="${o}" stroke-width="1.6"/>`).join('');

export function bayDefs(u) {
  return `
  <linearGradient id="${u}plast" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3b414c"/><stop offset=".55" stop-color="#1f232a"/><stop offset="1" stop-color="#121418"/></linearGradient>
  <linearGradient id="${u}plast2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a515e"/><stop offset="1" stop-color="#22262e"/></linearGradient>
  <linearGradient id="${u}alu" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef1f5"/><stop offset=".35" stop-color="#b3bcc8"/><stop offset=".7" stop-color="#8790a0"/><stop offset="1" stop-color="#5c6472"/></linearGradient>
  <linearGradient id="${u}alu2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9d0da"/><stop offset="1" stop-color="#6d7684"/></linearGradient>
  <linearGradient id="${u}cover" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a616d"/><stop offset=".45" stop-color="#2e333c"/><stop offset="1" stop-color="#1a1d23"/></linearGradient>
  <linearGradient id="${u}tank" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e9edf2" stop-opacity=".75"/><stop offset=".5" stop-color="#ffffff" stop-opacity=".92"/><stop offset="1" stop-color="#c9d1db" stop-opacity=".75"/></linearGradient>
  <linearGradient id="${u}pink" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8fc0"/><stop offset="1" stop-color="#e2457f"/></linearGradient>
  <linearGradient id="${u}amber" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6d77a"/><stop offset="1" stop-color="#c99a2a"/></linearGradient>
  <linearGradient id="${u}hose" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0d0f13"/><stop offset=".5" stop-color="#3a3f48"/><stop offset="1" stop-color="#0d0f13"/></linearGradient>
  <radialGradient id="${u}spark"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#9fd8ff"/><stop offset="1" stop-color="#3aa0ff" stop-opacity="0"/></radialGradient>
  <radialGradient id="${u}pulley"><stop offset="0" stop-color="#9aa3b1"/><stop offset=".6" stop-color="#5f6775"/><stop offset=".85" stop-color="#2b3038"/><stop offset="1" stop-color="#14171c"/></radialGradient>
  <radialGradient id="${u}glowr"><stop offset="0" stop-color="#ff5a6e" stop-opacity=".9"/><stop offset="1" stop-color="#ff5a6e" stop-opacity="0"/></radialGradient>
  <radialGradient id="${u}selg"><stop offset="0" stop-color="#38bdf8" stop-opacity=".55"/><stop offset="1" stop-color="#38bdf8" stop-opacity="0"/></radialGradient>
  <clipPath id="${u}cool"><path d="M304 100h40a6 6 0 0 1 6 6v30a6 6 0 0 1-6 6h-40a6 6 0 0 1-6-6v-30a6 6 0 0 1 6-6z"/></clipPath>
  <clipPath id="${u}brk"><rect x="76" y="266" width="44" height="24" rx="6"/></clipPath>`;
}

export function bayArt(u, bayPath) {
  return `<g class="tc-bay">
    <path d="${bayPath}" fill="url(#${u}bay)"/>
    <!-- عوارض الشاصي والصحون -->
    <path d="M56 100V320M344 100V320" stroke="#232a36" stroke-width="10" stroke-linecap="round"/>
    ${[[66, 312], [334, 312]].map(([x, y]) => `<g><circle cx="${x}" cy="${y}" r="17" fill="#2a303b" stroke="#3d4553" stroke-width="2"/><circle cx="${x}" cy="${y}" r="7" fill="#151820"/>${[0, 120, 240].map(a => bolt(x + 11 * Math.cos(a * Math.PI / 180), y + 11 * Math.sin(a * Math.PI / 180), 2.2)).join('')}</g>`).join('')}

    <!-- الرديتر والمكثف من فوق + غطاء الرديتر -->
    <g data-k="cooling" class="bk">
      <rect x="62" y="66" width="276" height="26" rx="7" fill="#151a23"/>
      <rect x="68" y="70" width="264" height="18" rx="4" fill="#1d2532"/>${ribs(68, 70, 264, 18, 44, 'v', '#4a5a74', .7)}
      <rect x="64" y="64" width="272" height="5" rx="2.5" fill="url(#${u}plast2)"/>
      <g class="b-cap"><circle cx="244" cy="80" r="9" fill="url(#${u}alu)"/><circle cx="244" cy="80" r="5" fill="#6b7482"/><path d="M239 80h10" stroke="#3a404b" stroke-width="2"/></g>
      <path d="M250 88C262 112 270 120 282 132" stroke="url(#${u}hose)" stroke-width="9" fill="none" stroke-linecap="round"/>
      <path class="b-flow cool" d="M250 88C262 112 270 120 282 132" stroke="#59c3ff" stroke-width="2.4" fill="none" stroke-dasharray="4 8" stroke-linecap="round"/>
    </g>
    <g data-k="frontAC" class="bk"><path d="M76 92h52" stroke="#3a7bd5" stroke-width="3" stroke-linecap="round" opacity=".8"/><circle cx="132" cy="92" r="3.5" fill="#8fb8ef"/></g>
    <g data-k="horn" class="bk"><circle cx="206" cy="99" r="7" fill="#262b33" stroke="#4b5260" stroke-width="2"/><circle cx="206" cy="99" r="2.5" fill="#8c96a5"/></g>

    <!-- البطارية (يسار قدام) -->
    <g data-k="battery" class="bk">
      <rect x="64" y="104" width="66" height="78" rx="6" fill="#0f1115" transform="translate(2 3)" opacity=".6"/>
      <rect x="64" y="104" width="66" height="78" rx="6" fill="url(#${u}plast)"/>
      <rect x="70" y="118" width="54" height="50" rx="3" fill="#1a1d23"/>
      ${ribs(72, 122, 50, 42, 6, 'h', '#fff', .06)}
      <rect x="78" y="134" width="38" height="12" rx="2" fill="#2457c9" opacity=".85"/><path d="M84 140h26" stroke="#bcd3ff" stroke-width="1.5" opacity=".7"/>
      <g class="b-term"><rect x="70" y="106" width="16" height="11" rx="3" fill="#d63447"/><path d="M75 111.5h6M78 108.5v6" stroke="#fff" stroke-width="1.6"/><circle class="b-pulse" cx="78" cy="111" r="12" fill="url(#${u}glowr)"/></g>
      <rect x="108" y="106" width="16" height="11" rx="3" fill="#3a404b"/><path d="M113 111.5h6" stroke="#fff" stroke-width="1.6"/>
      <path d="M78 106C78 96 96 94 112 96" stroke="#d63447" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path class="b-flow volt" d="M78 106C78 96 96 94 112 96" stroke="#ffd84d" stroke-width="1.6" fill="none" stroke-dasharray="3 7"/>
      <path d="M116 117C126 130 138 130 146 128" stroke="#1a1d22" stroke-width="4" fill="none" stroke-linecap="round"/>
      <rect x="68" y="170" width="58" height="8" rx="2" fill="#2a2f38"/>${bolt(72, 174, 2)}${bolt(122, 174, 2)}
    </g>

    <!-- علبة فلتر الهواء + الخرطوم للبوابة -->
    <g data-k="intake" class="bk">
      <path d="M58 194C58 188 62 186 68 186H130C136 186 140 190 140 196V250C140 256 136 260 130 260H68C62 260 58 256 58 250Z" fill="#0f1115" transform="translate(2 3)" opacity=".6"/>
      <path d="M58 194C58 188 62 186 68 186H130C136 186 140 190 140 196V250C140 256 136 260 130 260H68C62 260 58 256 58 250Z" fill="url(#${u}plast)"/>
      <rect x="66" y="194" width="66" height="58" rx="8" fill="url(#${u}plast2)"/>
      ${ribs(70, 198, 58, 50, 7, 'h', '#000', .45)}
      ${[[62, 206], [62, 244], [136, 206], [136, 244]].map(([x, y]) => `<rect x="${x - 3}" y="${y - 5}" width="6" height="10" rx="2" fill="#8c96a5"/>`).join('')}
      <path d="M66 188C64 170 70 160 84 158" stroke="#1a1d22" stroke-width="12" fill="none" stroke-linecap="round"/>
      <path d="M140 236C152 236 156 226 164 222" stroke="url(#${u}hose)" stroke-width="18" fill="none"/>
      ${[0, 1, 2, 3].map(i => `<path d="M${144 + i * 5} ${227 + i * -1.5}v18" stroke="#000" stroke-opacity=".45" stroke-width="2"/>`).join('')}
      <path class="b-flow air" d="M84 158C70 160 64 172 68 190M100 230C120 232 140 236 164 222" stroke="#bfe8ff" stroke-width="2.4" fill="none" stroke-dasharray="3 9" stroke-linecap="round"/>
      <g data-k2="throttle"><circle cx="170" cy="220" r="11" fill="url(#${u}alu)"/><circle cx="170" cy="220" r="7" fill="#20242b"/><rect class="b-flap" x="169" y="214" width="2.2" height="12" rx="1" fill="#d6dce4"/></g>
    </g>

    <!-- علبة زيت الفرامل (ورا يسار) -->
    <g data-k="brakeMaster" class="bk">
      <rect x="70" y="272" width="56" height="12" rx="4" fill="url(#${u}alu2)"/>
      <rect x="76" y="266" width="44" height="24" rx="6" fill="url(#${u}tank)"/>
      <g clip-path="url(#${u}brk)"><g class="b-level"><path d="M50 278q8-3 16 0t16 0t16 0t16 0t16 0t16 0v20h-96z" fill="url(#${u}amber)" opacity=".85"/></g></g>
      <circle cx="98" cy="270" r="7" fill="#16181d" stroke="#3a404b" stroke-width="2"/><path d="M94 270h8" stroke="#f2c14e" stroke-width="2"/>
      <path d="M126 280C140 280 150 284 158 286" stroke="#9aa3b1" stroke-width="2.2" fill="none"/>
    </g>

    <!-- المكينة: غطاء البلوف + الكويلات + مجمع الشفط -->
    <g data-k="engine" class="bk b-engine">
      <path d="M146 116H286C292 116 296 120 296 126V246C296 252 292 256 286 256H146C140 256 136 252 136 246V126C136 120 140 116 146 116Z" fill="#090b0e" opacity=".55" transform="translate(3 4)"/>
      <!-- غطاء الشكمان (قدام) -->
      <path d="M150 110H282L286 128H146Z" fill="url(#${u}alu2)"/>${ribs(152, 112, 130, 14, 18, 'v', '#000', .3)}
      <!-- غطاء البلوف -->
      <rect x="140" y="128" width="152" height="80" rx="14" fill="url(#${u}cover)"/>
      <rect x="146" y="134" width="140" height="68" rx="10" fill="none" stroke="#6a7280" stroke-width="1.5" opacity=".6"/>
      ${bolt(150, 138, 2.4)}${bolt(282, 138, 2.4)}${bolt(150, 198, 2.4)}${bolt(282, 198, 2.4)}${bolt(216, 136, 2.2)}${bolt(216, 200, 2.2)}
      <path d="M156 146C180 142 250 142 276 146" stroke="#fff" stroke-opacity=".12" stroke-width="3" fill="none"/>
      <text x="216" y="196" text-anchor="middle" font-size="8" font-weight="700" fill="#8f98a6" letter-spacing="2" font-family="system-ui,sans-serif">GAMMA</text>
      <!-- مجمع الشفط (ورا) -->
      <path d="M150 208H284V226C284 236 276 244 266 244H168C158 244 150 236 150 226Z" fill="url(#${u}plast)"/>
      ${[0, 1, 2, 3].map(i => `<path d="M${170 + i * 31} 208C${170 + i * 31} 230 ${178 + i * 25} 246 ${196 + i * 16} 252" stroke="#2c313a" stroke-width="12" fill="none" stroke-linecap="round"/><path d="M${170 + i * 31} 210C${170 + i * 31} 230 ${178 + i * 25} 244 ${196 + i * 16} 250" stroke="#fff" stroke-opacity=".08" stroke-width="3" fill="none"/>`).join('')}
      <rect x="186" y="246" width="70" height="16" rx="7" fill="url(#${u}plast2)"/>
      <path class="b-flow air" d="M176 222C190 236 210 244 240 250" stroke="#bfe8ff" stroke-width="2" fill="none" stroke-dasharray="3 9" opacity=".8"/>
      <!-- عصا الزيت -->
    </g>
    <g data-k="ignition" class="bk">
      ${[0, 1, 2, 3].map(i => { const x = 166 + i * 29; const d = [0, .45, .15, .3][i]; return `<g><rect x="${x - 9}" y="152" width="18" height="30" rx="4" fill="#121418"/><rect x="${x - 7}" y="154" width="14" height="10" rx="2" fill="#2c313a"/><rect x="${x - 4}" y="146" width="8" height="8" rx="1.5" fill="#3a404b"/><path d="M${x} 146V138" stroke="#1a1d22" stroke-width="3"/><circle class="b-spark" style="animation-delay:${d}s" cx="${x}" cy="172" r="12" fill="url(#${u}spark)"/></g>`; }).join('')}
      <path d="M166 138H253" stroke="#1a1d22" stroke-width="4" stroke-linecap="round"/>
    </g>
    <g data-k="oil" class="bk">
      <g class="b-oilcap"><circle cx="276" cy="166" r="10" fill="#f2c14e"/><circle cx="276" cy="166" r="6.5" fill="#d9a12c"/><path d="M271 166h10" stroke="#8a5a00" stroke-width="2.4" stroke-linecap="round"/></g>
      <path d="M150 210C146 220 146 230 150 236" stroke="#f2c14e" stroke-width="3" fill="none"/><circle cx="150" cy="208" r="6" fill="none" stroke="#f2c14e" stroke-width="3"/>
    </g>
    <g data-k="engSensors" class="bk"><rect x="288" y="232" width="10" height="7" rx="2" fill="#1a1d22"/><path d="M293 232v-8h10" stroke="#e55b4b" stroke-width="1.6" fill="none"/><circle class="b-blink" cx="293" cy="236" r="2" fill="#7cc4ff"/></g>

    <!-- السير والبكرات (يمين المكينة) -->
    <g data-k="belt" class="bk">
      <path d="M306 146L322 166L326 214L304 218L296 186Z" fill="none" stroke="#0b0c0f" stroke-width="5" stroke-linejoin="round"/>
      <path class="b-belt" d="M306 146L322 166L326 214L304 218L296 186Z" fill="none" stroke="#3a3f48" stroke-width="1.6" stroke-dasharray="2 4"/>
      ${[[306, 148, 11, 'alt'], [323, 168, 9, 'wp'], [314, 214, 16, 'crk'], [298, 186, 6, 'ten']].map(([x, y, r, k]) => `<g class="b-pul" transform="translate(${x} ${y})"><g class="b-spin"><circle r="${r}" fill="url(#${u}pulley)"/><circle r="${r * .35}" fill="#20242b"/>${[0, 60, 120].map(a => `<path transform="rotate(${a})" d="M0 ${-r * .85}V${r * .85}" stroke="#a7b0bd" stroke-opacity=".35" stroke-width="1.6"/>`).join('')}</g></g>`).join('')}
    </g>
    <g data-k="acComp" class="bk"><rect x="300" y="224" width="36" height="14" rx="6" fill="url(#${u}alu2)"/><path d="M318 226v16" stroke="#5c6472" stroke-width="1.5"/></g>

    <!-- خزان ماء الرديتر (يمين قدام) -->
    <g data-k="cooling" class="bk">
      <path d="M304 100h40a6 6 0 0 1 6 6v30a6 6 0 0 1-6 6h-40a6 6 0 0 1-6-6v-30a6 6 0 0 1 6-6z" fill="url(#${u}tank)"/>
      <g clip-path="url(#${u}cool)"><g class="b-level"><path d="M260 118q10-4 20 0t20 0t20 0t20 0t20 0t20 0t20 0v30h-140z" fill="url(#${u}pink)" opacity=".85"/></g></g>
      <path d="M342 108h6M342 132h6" stroke="#6b7482" stroke-width="1.4"/><text x="345" y="106" font-size="4.5" fill="#6b7482" font-family="system-ui">MAX</text>
      <circle cx="318" cy="104" r="7" fill="#1a1d22" stroke="#3a404b" stroke-width="1.6"/>
      <path d="M304 128C296 128 292 126 288 132" stroke="#1a1d22" stroke-width="3" fill="none"/>
    </g>
    <!-- علبة الفيوزات (يمين ورا) -->
    <g data-k="battery" class="bk">
      <rect x="300" y="248" width="42" height="34" rx="5" fill="url(#${u}plast)"/><rect x="306" y="253" width="30" height="24" rx="3" fill="#1c1f25"/>${ribs(306, 255, 30, 20, 4, 'h', '#fff', .08)}
      <path d="M321 248V242" stroke="#1a1d22" stroke-width="5"/>
    </g>
    <!-- القير (تحت فلتر الهواء، يبان طرفه) -->
    <g data-k="trans" class="bk"><path d="M138 254C142 262 148 266 156 268" stroke="url(#${u}alu2)" stroke-width="10" fill="none" stroke-linecap="round"/><circle cx="148" cy="264" r="4" fill="#d63447"/></g>
    <g data-k="starter" class="bk"><rect x="262" y="258" width="26" height="12" rx="5" fill="#2b3038"/></g>
    <!-- خزان ماء المساحات -->
    <g data-k="washer" class="bk"><circle cx="172" cy="99" r="7" fill="#2b7de9"/><path d="M168 99c2-4 6-4 8 0" stroke="#fff" stroke-width="1.6" fill="none"/></g>
    <!-- الكاول وذراعات المساحات -->
    <path d="M60 324C140 330 260 330 340 324" stroke="#1d2330" stroke-width="5" fill="none"/>
  </g>`;
}
