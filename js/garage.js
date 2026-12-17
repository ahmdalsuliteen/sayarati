// =====================================================================
// كراج السيارة: سيارتك من فوق، 6 مناطق، وكل منطقة تنفتح بحركتها الخاصة
// الكبوت ينفتح، الشنطة تنفتح، الأبواب تنفتح، الكفرات تطلع، الأنوار تشتغل،
// وتحت السيارة يبان بالأشعة. تختار قطعة: الكاميرا تغوص لمكانها وتطلع تفاصيلها.
// =====================================================================
import { topCarSVG } from './topcar.js?v=17';
import { ensureDefs, applyPaint, CAR_COLORS, carColor, drawComp } from './elantra.js?v=17';
import { COMPONENTS, JOB } from './studiodata.js?v=17';
import { play, haptic, prefs } from './fx.js';

const ORD = { overdue: 0, urgent: 1, soon: 2, ok: 3, none: 4 };
const KIND = { replace: 'تغيير', inspect: 'فحص', service: 'خدمة' };
const WHEN = { replace: 'متى تتغير', inspect: 'متى تنفحص', service: 'متى موعدها' };

// المناطق: وش فيها، ووين الكاميرا تروح [مركز x, مركز y, الطول اللي يبان]
export const ZONES = [
  { k: 'hood', name: 'تحت الكبوت', desc: 'المكينة والتبريد والبطارية والقير', bays: ['hood'], cam: [200, 196, 290, 300], pin: [200, 190], side: 'r', icon: 'engine' },
  { k: 'wheels', name: 'الكفرات والفرامل', desc: 'الكفرات والفحمات والمساعدات', bays: ['wheelF', 'wheelR'], cam: [200, 490, 1000], pin: [40, 215], side: 'l', icon: 'tyre' },
  { k: 'cabin', name: 'داخل السيارة', desc: 'المكيف والطبلون والدواسات والأحزمة', bays: ['cabin'], cam: [200, 560, 560], pin: [200, 560], side: 'r', icon: 'snow' },
  { k: 'under', name: 'تحت السيارة', desc: 'البنزين والعادم والتسريبات', bays: ['under'], cam: [200, 500, 1000], pin: [30, 640], side: 'l', icon: 'road' },
  { k: 'out', name: 'الأنوار والزجاج', desc: 'الأنوار والمساحات والحساسات', bays: ['out'], cam: [200, 500, 1000], pin: [70, 70], side: 'l', icon: 'light' },
  { k: 'trunk', name: 'الشنطة', desc: 'الاستبني والربل', bays: ['trunk'], cam: [200, 880, 200, 330], pin: [200, 885], side: 'r', icon: 'door' },
];
const ZONE = Object.fromEntries(ZONES.map(z => [z.k, z]));
const COMP = Object.fromEntries(COMPONENTS.map(c => [c.k, c]));
const zoneOfComp = c => ZONES.find(z => z.bays.includes(c.bay))?.k || 'out';
// القسم القديم (من صفحة الرئيسية) لأي منطقة
const AREA_ZONE = { engine: 'hood', transmission: 'hood', electrical: 'hood', wheels: 'wheels', cabin: 'cabin', glass: 'out', fuel: 'under', sensors: 'hood' };

// مكان كل مجموعة قطع من فوق (x عرض، y طول)
const LAT = { cooling: 244, frontAC: 100, intake: 100, belt: 312, engine: 216, ignition: 210, oil: 276, engSensors: 293, battery: 97, brakeMaster: 98, trans: 148, starter: 275, acComp: 318, washer: 172, horn: 206, headlight: 80, frontWheel: 404, frontBrake: 372, frontSusp: 352, cv: 350, rearWheel: 404, dash: 140, hvac: 230, pedals: 150, seat: 140, console: 200, windshield: 200, doors: 368, underbody: 200, catalyst: 238, fuelTank: 200, fuelDoor: 24, exhaust: 262, rearSensors: 200, trunk: 200 };
const LON = { cooling: 82, frontAC: 92, intake: 222, belt: 180, engine: 180, ignition: 168, oil: 166, engSensors: 236, battery: 142, brakeMaster: 278, trans: 262, starter: 264, acComp: 231, washer: 99, horn: 99, headlight: 70, frontWheel: 215, frontBrake: 215, frontSusp: 200, cv: 215, rearWheel: 765, dash: 430, hvac: 400, pedals: 380, seat: 520, console: 510, windshield: 400, doors: 560, underbody: 520, catalyst: 435, fuelTank: 670, fuelDoor: 820, exhaust: 870, rearSensors: 950, trunk: 880 };
// قد ايش تقرّب الكاميرا على القطعة
const COMP_DEEP = c => ({ engine: 200, cooling: 230, frontWheel: 260, rearWheel: 260, frontBrake: 220, fuelTank: 260, seat: 260, exhaust: 220, underbody: 400, doors: 400, windshield: 300, trunk: 260 })[c.k] || 170;
const topXY = c => [LAT[c.k] ?? 200, LON[c.k] ?? 500];

export function openGarage(api, start = null) {
  const { icon } = api;
  let R = api.rows;
  const calm = () => prefs.calm;
  ensureDefs(); applyPaint();

  const rowOf = id => R.find(r => r.part.id === id);
  const worst = rs => rs.reduce((w, r) => r && r.status !== 'none' && ORD[r.status] < ORD[w] ? r.status : w, 'ok');
  const compsOf = z => COMPONENTS.filter(c => ZONE[z].bays.includes(c.bay));
  const partsOf = z => [...new Set(compsOf(z).flatMap(c => c.parts))].filter(rowOf);
  const zoneStatus = z => worst(partsOf(z).map(rowOf));
  const zoneDue = z => partsOf(z).filter(id => ['overdue', 'urgent'].includes(rowOf(id).status)).length;
  const sortRows = ids => ids.slice().sort((a, b) => ORD[rowOf(a).status] - ORD[rowOf(b).status] || rowOf(a).ratio - rowOf(b).ratio);

  // ---------------- البناء ----------------
  const root = document.createElement('div');
  root.className = 'gx';
  root.innerHTML = `
    <div class="gx-bg"><i></i></div>
    <header class="gx-top">
      <button class="gx-btn gx-back" data-x="back" aria-label="رجوع"><span class="ic-x">${icon('x')}</span><span class="ic-b">${icon('chevronRight')}</span></button>
      <div class="gx-title"><b>إلنترا 2020</b><small>اضغط أي جزء من سيارتك</small></div>
      <button class="gx-btn" data-x="paint" aria-label="لون السيارة"><i class="gx-sw" style="--c:${carColor()}"></i></button>
    </header>
    <div class="gx-paint"><b>لون سيارتك</b><div>${CAR_COLORS.map(c => `<button data-c="${c[0]}" style="--c:${c[0]}" class="${c[0] === carColor() ? 'on' : ''}"><i></i><span>${c[1]}</span></button>`).join('')}</div></div>
    <div class="gx-stage">
      <div class="gx-car">${topCarSVG({ cls: 'gx-svg' })}<i class="gx-mark"></i></div>
      <div class="gx-labels"></div>
    </div>
    <button class="gx-sum"></button>
    <section class="gx-sheet" aria-hidden="true"><div class="gs-grip"></div><div class="gs-view"></div></section>`;
  document.body.appendChild(root);
  document.body.classList.add('no-scroll', 'xp-on');
  const $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)];
  const stage = $('.gx-stage'), carEl = $('.gx-car'), svg = $('.gx-svg'), labels = $('.gx-labels'), sheet = $('.gx-sheet'), view = $('.gs-view'), sum = $('.gx-sum'), mark = $('.gx-mark');
  const sub = $('.gx-title small');
  const setSub = t => { sub.classList.remove('in'); void sub.offsetWidth; sub.textContent = t; sub.classList.add('in'); };
  requestAnimationFrame(() => root.classList.add('open'));

  // ---------------- الكاميرا ----------------
  // السيارة عنصر HTML نحركه بـ transform بس (أنعم شي على الآيفون)
  let K = 1, mode = 'intro', zone = null, comp = null, part = null;
  function layout() {
    // حجم السيارة ثابت (على وضع البداية)، والتقريب كله بالـ transform
    const W = stage.offsetWidth, H = stage.offsetHeight;
    const avail = H - sum.offsetHeight - 30;
    K = Math.min((W * (W < 600 ? .44 : .3)) / 400, (avail * .88) / 1000);
    carEl.style.width = 400 * K + 'px'; carEl.style.height = 1000 * K + 'px';
  }
  function camFor(cx, cy, span, wspan = 400) {
    const W = stage.offsetWidth, H = stage.offsetHeight, open = sheet.classList.contains('open');
    const wide = W >= 900 && open; // بالشاشات العريضة اللوحة على اليمين
    const vw = wide ? W - 440 : W;
    const cover = wide ? 0 : open ? sheet.offsetHeight : (mode === 'overview' || mode === 'intro' ? sum.offsetHeight + 30 : 0);
    const vh = Math.max(120, H - cover);
    const z = Math.min(vh * .88 / (span * K), (vw * .96) / (wspan * K), 6);
    return { x: vw / 2 - cx * K * z, y: vh / 2 - cy * K * z, z };
  }
  let cam = { x: 0, y: 0, z: 1 };
  function setCam(c, dur = 1100) {
    cam = c;
    carEl.style.transitionDuration = (calm() ? Math.min(dur, 200) : dur) + 'ms';
    carEl.style.transform = `translate3d(${c.x.toFixed(1)}px,${c.y.toFixed(1)}px,0) scale(${c.z.toFixed(4)})`;
    carEl.style.setProperty('--iz', (1 / c.z).toFixed(4));
  }
  const overviewCam = () => { const W = stage.offsetWidth, vh = stage.offsetHeight - sum.offsetHeight - 30; return { x: W / 2 - 200 * K, y: Math.max(4, (vh - 1000 * K) / 2), z: 1 }; };

  // ---------------- حالة السيارة (فتح وقفل) ----------------
  const states = ['hood', 'trunk', 'doors', 'wheels', 'xray', 'lights', 'cabin'];
  function setState(on = []) {
    for (const s of states) svg.classList.toggle('s-' + s, on.includes(s));
  }
  const ZSTATE = { hood: ['hood'], trunk: ['trunk'], cabin: ['doors', 'cabin'], wheels: ['wheels'], under: ['xray'], out: ['lights'] };
  const ZSOUND = { hood: () => play('hood'), trunk: () => play('hood'), cabin: () => { play('clunk'); setTimeout(() => play('clunk'), 220); }, wheels: () => play('lift', 1.1), under: () => play('whoosh', .8, true), out: () => { play('click'); setTimeout(() => play('click'), 420); setTimeout(() => play('click'), 840); } };

  // ---------------- العلامات حول السيارة ----------------
  function renderLabels() {
    const { W } = { W: stage.offsetWidth };
    labels.innerHTML = ZONES.map((z, i) => {
      const st = zoneStatus(z.k), due = zoneDue(z.k);
      return `<button class="gx-lbl ${z.side} st-${st}" data-zone="${z.k}" style="--i:${i}"><span class="gl-line"></span><i class="gl-dot"></i><span class="gl-tx"><b>${z.name}</b><small>${due ? `${due} تحتاج انتباه` : st === 'soon' ? 'فيه شي قريب' : 'كلها سليمة'}</small></span></button>`;
    }).join('');
    placeLabels(W);
  }
  function placeLabels() {
    const W = stage.offsetWidth;
    const carL = cam.x + 4 * K, carR = cam.x + 396 * K * cam.z;
    $$('.gx-lbl').forEach(el => {
      const z = ZONE[el.dataset.zone];
      const ax = cam.x + z.pin[0] * K * cam.z, ay = cam.y + z.pin[1] * K * cam.z;
      el.style.top = ay + 'px';
      if (z.side === 'r') { const len = Math.max(10, carR + 6 - ax); el.style.left = ax + 'px'; el.style.right = 'auto'; el.style.setProperty('--len', len + 'px'); el.style.setProperty('--max', Math.max(60, W - ax - len - 22) + 'px'); }
      else { const len = Math.max(10, ax - carL + 6); el.style.right = (W - ax) + 'px'; el.style.left = 'auto'; el.style.setProperty('--len', len + 'px'); el.style.setProperty('--max', Math.max(60, ax - len - 22) + 'px'); }
    });
  }
  function renderSum() {
    const bad = R.filter(r => r.status === 'overdue' || r.status === 'urgent').sort((a, b) => ORD[a.status] - ORD[b.status]);
    const soon = R.filter(r => r.status === 'soon');
    sum.className = 'gx-sum ' + (bad.length ? 'bad' : soon.length ? 'soon' : 'ok');
    sum.innerHTML = bad.length
      ? `<span class="gs-n">${bad.length}</span><span><b>${bad.length === 1 ? 'شي واحد يحتاج انتباهك' : `${bad.length} أشياء تحتاج انتباهك`}</b><small>${bad.slice(0, 3).map(r => r.part.name).join('، ')}</small></span>${icon('chevronLeft')}`
      : `<span class="gs-n">${icon('check')}</span><span><b>سيارتك تمام</b><small>${soon.length ? `${soon.length} قطع موعدها قريب` : 'ما فيه شي متأخر أو قريب'}</small></span>${icon('chevronLeft')}`;
  }

  // ---------------- اللوحة السفلية ----------------
  function openSheet() { sheet.classList.add('open'); sheet.setAttribute('aria-hidden', 'false'); root.classList.add('sheet-on'); }
  function closeSheet() { sheet.classList.remove('open'); sheet.setAttribute('aria-hidden', 'true'); root.classList.remove('sheet-on'); }
  function swap(html, dir = 1) {
    view.style.setProperty('--d', dir);
    view.classList.remove('in'); void view.offsetWidth;
    view.innerHTML = html; view.scrollTop = 0; view.classList.add('in');
  }
  const rowHTML = (id, i) => {
    const r = rowOf(id), p = r.part, iv = r.interval || {};
    return `<button class="gs-row st-${r.status}" data-part="${id}" style="--i:${i}"><span class="gs-bar"></span><span class="gs-tx"><b>${p.name}</b><small>${api.intervalText(iv)}</small></span><em>${shortLeft(r)}</em>${icon('chevronLeft')}</button>`;
  };
  function shortLeft(r) { const t = api.remainText(r); return t.split(' أو ')[0]; }
  function listHTML(z) {
    const groups = compsOf(z).map(c => ({ c, ids: sortRows(c.parts.filter(rowOf)) })).filter(g => g.ids.length)
      .sort((a, b) => ORD[worst(a.ids.map(rowOf))] - ORD[worst(b.ids.map(rowOf))]);
    const seen = new Set(); let i = 0;
    return `<div class="gs-head"><span class="gs-ic st-${zoneStatus(z)}">${icon(ZONE[z].icon)}</span><div><h2>${ZONE[z].name}</h2><p>${partsOf(z).length} قطعة · ${zoneDue(z) ? `${zoneDue(z)} تحتاج انتباه` : 'كل شي تحت السيطرة'}</p></div></div>
      ${groups.map(g => { const ids = g.ids.filter(id => !seen.has(id)); ids.forEach(id => seen.add(id)); if (!ids.length) return ''; return `<section class="gs-group" data-comp="${g.c.k}"><h4>${g.c.name}</h4>${ids.map(id => rowHTML(id, i++)).join('')}</section>`; }).join('')}`;
  }
  function urgentHTML() {
    const rs = R.filter(r => ['overdue', 'urgent', 'soon'].includes(r.status)).sort((a, b) => ORD[a.status] - ORD[b.status] || a.ratio - b.ratio);
    return `<div class="gs-head"><span class="gs-ic st-${rs[0]?.status || 'ok'}">${icon('alert')}</span><div><h2>يحتاج انتباهك</h2><p>${rs.length ? 'رتبناها من الأهم' : 'ما فيه شي الحين'}</p></div></div>
      ${rs.map((r, i) => rowHTML(r.part.id, i)).join('') || `<p class="gs-empty">سيارتك ماشية تمام. حدّث العداد أول بأول عشان تبقى الحسبة دقيقة.</p>`}`;
  }
  function detailHTML(c, id) {
    const r = rowOf(id), p = r.part, iv = r.interval || {};
    const pct = r.status === 'none' ? 0 : Math.max(0, Math.min(1, 1 - r.ratio)), CC = 2 * Math.PI * 26;
    const sibs = c.parts.filter(rowOf);
    return `<div class="gd">
      <div class="gd-hero live"><i class="gd-halo"></i><svg viewBox="-80 -62 160 124" aria-hidden="true">${drawComp(c)}</svg></div>
      <div class="gd-ttl"><small>${c.name}</small><h2>${p.name}</h2><span class="pill st-${r.status}">${api.statusLabel[r.status]}</span></div>
      ${sibs.length > 1 ? `<div class="gd-sibs">${sibs.map(s => `<button class="st-${rowOf(s).status}${s === id ? ' on' : ''}" data-sib="${s}"><i></i>${rowOf(s).part.name}</button>`).join('')}</div>` : ''}
      <div class="gd-when st-${r.status}"><div class="gd-ring"><svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="26" class="rg-bg"/><circle cx="30" cy="30" r="26" class="rg-fg" style="stroke-dasharray:${CC.toFixed(1)};--off:${(CC * (1 - pct)).toFixed(1)};--full:${CC.toFixed(1)}"/></svg><span>${icon(p.icon)}</span></div>
        <div><h4>${WHEN[p.kind]}</h4><b>${api.intervalText(iv)}</b><small>${api.remainText(r)}</small></div></div>
      <div class="gd-blk"><h4>${icon('info')} وش فايدتها</h4><p>${JOB[p.id] || ''}</p></div>
      <div class="gd-blk"><h4>${icon('refresh')} كيف تشتغل</h4><p>${c.how}</p></div>
      <div class="gd-btns"><button class="btn primary" data-log="${id}">${icon('check')} سجّلت ${KIND[p.kind]}</button><button class="btn ghost" data-more="${id}">${icon('history')} السجل والتفاصيل</button></div>
    </div>`;
  }

  // ---------------- التنقل ----------------
  function markAt(c) {
    $$('.bk.sel').forEach(e => e.classList.remove('sel'));
    svg.classList.toggle('focus', !!c && !!svg.querySelector(`.bk[data-k="${c?.k}"]`));
    if (c) $$(`.bk[data-k="${c.k}"]`).forEach(e => e.classList.add('sel'));
    if (!c) { mark.classList.remove('on'); return; }
    const [x, y] = topXY(c);
    mark.style.left = x / 4 + '%'; mark.style.top = y / 10 + '%';
    mark.classList.remove('on'); void mark.offsetWidth; mark.classList.add('on');
  }
  function goOverview() {
    mode = 'overview'; zone = null; comp = null; part = null;
    root.classList.remove('in-zone'); closeSheet(); markAt(null);
    setState([]); setSub('اضغط أي جزء من سيارتك');
    svg.classList.remove('hl'); $$('.z.on').forEach(z => z.classList.remove('on'));
    layout(); setCam(overviewCam(), 1000);
    root.classList.add('labels-on'); setTimeout(placeLabels, 30);
  }
  function goZone(z, back = false) {
    if (!ZONE[z]) return;
    const was = zone;
    mode = 'zone'; zone = z; comp = null; part = null;
    root.classList.add('in-zone'); root.classList.remove('labels-on');
    markAt(null);
    setSub(ZONE[z].desc);
    $$('.tc-zones .z').forEach(el => el.classList.toggle('on', el.classList.contains('z-' + z)));
    svg.classList.add('hl');
    if (was !== z) { setState(ZSTATE[z]); ZSOUND[z]?.(); haptic('medium'); }
    swap(back ? listHTML(z) : listHTML(z), back ? -1 : 1);
    openSheet();
    layout();
    const c = ZONE[z].cam;
    setTimeout(() => setCam(camFor(c[0], c[1], c[2], c[3]), 1200), 30);
  }
  function goPart(id, compKey = null) {
    const r = rowOf(id); if (!r) return;
    const c = COMP[compKey] || COMPONENTS.find(x => (zone ? ZONE[zone].bays.includes(x.bay) : true) && x.parts.includes(id)) || COMPONENTS.find(x => x.parts.includes(id));
    const z = zoneOfComp(c);
    if (zone !== z) { zone = z; setState(ZSTATE[z]); ZSOUND[z]?.(); $$('.tc-zones .z').forEach(el => el.classList.toggle('on', el.classList.contains('z-' + z))); svg.classList.add('hl'); root.classList.add('in-zone'); root.classList.remove('labels-on'); }
    mode = 'part'; comp = c; part = id;
    setSub(c.name);
    swap(detailHTML(c, id), 1); openSheet();
    play('whoosh', .9, true); haptic('light');
    markAt(c);
    const [x, y] = topXY(c);
    const deep = COMP_DEEP(c); setTimeout(() => setCam(camFor(x, y, deep, deep), 1500), 30);
  }
  function back() {
    if (mode === 'part') return zone ? goZone(zone, true) : goOverview();
    if (mode === 'zone' || mode === 'urgent') return goOverview();
    close();
  }

  // ---------------- الأحداث ----------------
  root.addEventListener('click', e => {
    const t = e.target.closest('[data-x],[data-zone],[data-part],[data-sib],[data-log],[data-more],[data-c],.gx-sum,.z');
    if (!t) return;
    if (t.dataset.c) { applyPaint(t.dataset.c); localStorage.setItem('carColor', t.dataset.c); $$('.gx-paint [data-c]').forEach(b => b.classList.toggle('on', b === t)); $('.gx-sw').style.setProperty('--c', t.dataset.c); play('snap'); haptic('select'); return; }
    if (t.dataset.x === 'back') return back();
    if (t.dataset.x === 'paint') { root.classList.toggle('paint-on'); play('tap'); return; }
    if (t.dataset.zone) { play('tap'); return goZone(t.dataset.zone); }
    if (t.classList.contains('gx-sum')) { mode = 'urgent'; root.classList.add('in-zone'); root.classList.remove('labels-on'); swap(urgentHTML()); openSheet(); play('open'); layout(); setCam(camFor(200, 500, 1000)); return; }
    if (t.dataset.sib) { const id = t.dataset.sib; part = id; swap(detailHTML(comp, id), 1); play('tap'); haptic('select'); return; }
    if (t.dataset.part) { const g = t.closest('[data-comp]'); return goPart(t.dataset.part, g?.dataset.comp); }
    if (t.dataset.log) return api.quickLog(t.dataset.log);
    if (t.dataset.more) return api.openPart(t.dataset.more);
    if (t.classList.contains('z') && mode !== 'part') { const k = [...t.classList].find(x => x.startsWith('z-'))?.slice(2) || t.closest('.z')?.className.baseVal.split(' ').find(x => x.startsWith('z-'))?.slice(2); if (k && ZONE[k]) { play('tap'); goZone(k); } }
  });
  // الضغط على السيارة نفسها يفتح المنطقة
  svg.addEventListener('click', e => { const z = e.target.closest('.z'); if (!z || mode === 'part') return; const k = (z.getAttribute('class') || '').split(' ').find(x => x.startsWith('z-'))?.slice(2); if (k && ZONE[k]) { play('tap'); goZone(k); } });
  root.addEventListener('keydown', e => { if (e.key === 'Escape') back(); });
  // سحب اللوحة لتحت = رجوع
  let y0 = null;
  sheet.addEventListener('touchstart', e => { y0 = view.scrollTop <= 0 ? e.touches[0].clientY : null; }, { passive: true });
  sheet.addEventListener('touchmove', e => { if (y0 == null) return; const d = e.touches[0].clientY - y0; if (d > 0) sheet.style.transform = `translateY(${d}px)`; }, { passive: true });
  sheet.addEventListener('touchend', e => { if (y0 == null) return; const d = e.changedTouches[0].clientY - y0; sheet.style.transform = ''; y0 = null; if (d > 90) back(); });
  $('.gs-grip').onclick = back;
  carEl.addEventListener('transitionend', e => { if (e.propertyName === 'transform' && mode === 'overview') placeLabels(); });
  const onResize = () => { layout(); if (mode === 'overview' || mode === 'intro') { setCam(overviewCam(), 0); placeLabels(); } else if (mode === 'zone') { const c = ZONE[zone].cam; setCam(camFor(c[0], c[1], c[2], c[3]), 0); } else if (mode === 'part' && comp) { const [x, y] = topXY(comp); { const deep = COMP_DEEP(comp); setCam(camFor(x, y, deep, deep), 0); } } };
  addEventListener('resize', onResize);

  // مفصلات الأبواب
  $$('.tc-door').forEach(d => { const l = d.dataset.side === 'l'; d.style.transformOrigin = `${l ? 24 : 376}px ${d.dataset.hy}px`; d.style.setProperty('--rot', (l ? 48 : -48) + 'deg'); });

  // ---------------- البداية: السيارة تدخل ----------------
  renderSum(); layout();
  const oc = overviewCam();
  setCam({ ...oc, y: oc.y + stage.offsetHeight }, 0);
  renderLabels();
  requestAnimationFrame(() => requestAnimationFrame(() => {
    svg.classList.add('driving');
    if (!calm()) { play('whoosh', 1.1, true); play('rev', .9); }
    setCam(oc, calm() ? 0 : 1700);
    setTimeout(() => {
      svg.classList.remove('driving'); svg.classList.add('flash'); haptic('light');
      setTimeout(() => svg.classList.remove('flash'), 1300);
      if (start) { const z = ZONE[start] ? start : AREA_ZONE[start]; if (z) return goZone(z); }
      mode = 'overview'; root.classList.add('labels-on', 'sum-on'); placeLabels();
    }, calm() ? 50 : 1650);
  }));

  function close() {
    root.classList.remove('open'); play('whoosh', .5, false);
    removeEventListener('resize', onResize);
    setTimeout(() => { root.remove(); document.body.classList.remove('xp-on'); if (!document.querySelector('#sheetRoot')?.children.length) document.body.classList.remove('no-scroll'); api.onClose && api.onClose(); }, 380);
  }
  return {
    update(rows) {
      R = rows; renderSum(); renderLabels();
      if (mode === 'zone') view.innerHTML = listHTML(zone);
      else if (mode === 'part' && comp) view.innerHTML = detailHTML(comp, part);
      else if (mode === 'urgent') view.innerHTML = urgentHTML();
    },
    close
  };
}
