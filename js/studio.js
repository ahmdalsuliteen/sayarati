// =====================================================================
// استوديو السيارة: رسمة النترا التفاعلية
// - اختار قسم: الكاميرا تدخل له، الكبوت أو الشنطة تنفتح، الكفرات تطلع، والهيكل يصير شفاف
// - اختار قطعة: الكاميرا تغوص لمكانها بالضبط، وتطلع بطاقة فيها رسمة متحركة للقطعة،
//   اسمها، وش فايدتها، كيف تشتغل، ومتى تتغير وكم باقي لها.
// =====================================================================
import { carSVG, ensureDefs, applyPaint, CAR_COLORS, carColor, drawComp, WHEEL_F, WHEEL_R, HOOD_PIVOT, TRUNK_PIVOT } from './elantra.js?v=13';
import { COMPONENTS, JOB, AREA_VIEW, AREA_PIN } from './studiodata.js?v=13';
import { play, haptic, prefs } from './fx.js';

const ORD = { overdue: 0, urgent: 1, soon: 2, ok: 3, none: 4 };
const KIND = { replace: 'تغيير', inspect: 'فحص', service: 'خدمة' };
const COMP = Object.fromEntries(COMPONENTS.map(c => [c.k, c]));
const easeIO = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOut = t => 1 - Math.pow(1 - t, 3);
const easeSoft = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

export function openStudio(api, startArea = null) {
  const { icon, areas } = api;
  let R = api.rows;
  const calm = () => prefs.calm;
  const T = ms => calm() ? Math.min(ms, 220) : ms;
  ensureDefs();

  // ---------------- الحالة ----------------
  const rowOf = id => R.find(r => r.part.id === id);
  const worst = list => list.reduce((w, r) => r && r.status !== 'none' && ORD[r.status] < ORD[w] ? r.status : w, 'ok');
  const areaStatus = a => worst(R.filter(r => r.part.area === a));
  const areaDue = a => R.filter(r => r.part.area === a && (r.status === 'overdue' || r.status === 'urgent')).length;
  const compParts = (c, a = null) => { const ids = c.parts.filter(id => rowOf(id)); return a ? [...ids.filter(id => rowOf(id).part.area === a), ...ids.filter(id => rowOf(id).part.area !== a)] : ids; };
  const compStatus = c => worst(compParts(c).map(rowOf));
  const compDue = c => compParts(c).filter(id => ['overdue', 'urgent'].includes(rowOf(id).status)).length;
  const compsOf = a => COMPONENTS.filter(c => c.area === a || c.parts.some(id => rowOf(id)?.part.area === a));

  // ---------------- البناء ----------------
  const root = document.createElement('div');
  root.className = 'sd';
  root.innerHTML = `
    <div class="sd-bg"><i class="sd-spot1"></i><i class="sd-spot2"></i><i class="sd-floor"></i></div>
    <header class="sd-top">
      <button class="sd-btn sd-back" data-x="back" aria-label="رجوع"><span class="ic-x">${icon('x')}</span><span class="ic-b">${icon('chevronRight')}</span></button>
      <div class="sd-title"><b>إلنترا 2020</b><small class="sd-sub">اختار قسم وادخل داخل سيارتك</small></div>
      <button class="sd-btn" data-x="paint" aria-label="لون السيارة"><i class="sd-sw" style="--c:${carColor()}"></i></button>
    </header>
    <div class="sd-paint" aria-hidden="true"><b>لون سيارتك</b><div>${CAR_COLORS.map(c => `<button data-c="${c[0]}" style="--c:${c[0]}" class="${c[0] === carColor() ? 'on' : ''}"><i></i><span>${c[1]}</span></button>`).join('')}</div></div>
    <div class="sd-stage">
      ${carSVG({ internals: true, cls: 'sd-car' })}
      <div class="sd-spots"></div>
      <div class="sd-intro"><span>${icon('sparkles')} اضغط أي نقطة</span></div>
    </div>
    <nav class="sd-strip"></nav>
    <section class="sd-grid" aria-label="أقسام السيارة"></section>
    <section class="sd-card" aria-hidden="true"><div class="sc-grip"></div><div class="sc-body"></div></section>`;
  document.body.appendChild(root);
  document.body.classList.add('no-scroll', 'xp-on');
  const $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)];
  const grid = $('.sd-grid'), stage = $('.sd-stage'), svg = $('.sd-car'), spots = $('.sd-spots'), strip = $('.sd-strip'), card = $('.sd-card');
  const world = $('.el-world'), rod = $('.el-rod'), hood = $('.el-hood'), trunk = $('.el-trunk');
  const wf = $('.el-wheel.wf'), wr = $('.el-wheel.wr'), wfs = $('.wf .w-spin'), wrs = $('.wr .w-spin');
  requestAnimationFrame(() => root.classList.add('open'));

  // ---------------- الحركة ----------------
  const tweens = new Set();
  function tween(dur, fn, ease = easeIO) {
    return new Promise(res => {
      const t0 = performance.now(), tw = { stop: false };
      tweens.add(tw);
      const step = now => {
        if (tw.stop) return res();
        const k = dur <= 0 ? 1 : Math.min(1, (now - t0) / dur);
        fn(ease(k));
        if (k < 1) requestAnimationFrame(step); else { tweens.delete(tw); res(); }
      };
      requestAnimationFrame(step);
    });
  }

  // الكاميرا (viewBox)
  let size = { W: 1, H: 1 }, cam = { x: 40, y: 200, w: 1160 };
  // الجزء الظاهر من المسرح (البطاقة تغطي تحت بالجوال، ويمين بالشاشات العريضة)
  const vis = () => {
    if (root.classList.contains('grid-on')) return { vw: size.W, vh: Math.max(160, size.H - grid.offsetHeight + 8) };
    if (!card.classList.contains('open')) return { vw: size.W, vh: size.H };
    if (innerWidth >= 900) return { vw: Math.max(200, size.W - card.offsetWidth - 40), vh: size.H };
    const top = root.offsetHeight - card.offsetHeight;
    return { vw: size.W, vh: Math.max(140, Math.min(size.H, top - stage.offsetTop)) };
  };
  function measure() { size = { W: Math.max(1, stage.offsetWidth), H: Math.max(1, stage.offsetHeight) }; }
  function setVB(c) {
    cam = c;
    svg.setAttribute('viewBox', `${c.x.toFixed(2)} ${c.y.toFixed(2)} ${c.w.toFixed(2)} ${(c.w * size.H / size.W).toFixed(2)}`);
    placeSpots();
  }
  function frame(cx, cy, w, hNeed = 0) {
    // w: العرض اللي لازم يبان، hNeed: الارتفاع اللي لازم يبان (بوحدات الرسمة)
    const { vw, vh } = vis();
    const s = Math.max(w / vw, hNeed / vh); // وحدات لكل بكسل
    return { x: cx - (vw / 2) * s, y: cy - (vh / 2) * s, w: size.W * s };
  }
  function areaCam(a) {
    const v = AREA_VIEW[a], out = v.open.includes('wheelF') || v.open.includes('wheelR');
    return frame(v.v[0], v.v[1] + (out ? 40 : 0), v.v[2], out ? 520 : v.v[2] * .55);
  }
  const overviewCam = () => frame(612, 440, 1140, 470);
  let camTw = null;
  function camTo(target, dur = 1200, ease = easeIO) {
    if (camTw) camTw.stop = true;
    const from = { ...cam }, me = { stop: false }; camTw = me;
    return tween(T(dur), k => { if (me.stop) return; setVB({ x: from.x + (target.x - from.x) * k, y: from.y + (target.y - from.y) * k, w: from.w + (target.w - from.w) * k }); }, ease);
  }

  // الأجزاء المتحركة: الكبوت، الشنطة، الكفرات
  const mech = { hood: 0, trunk: 0, wf: 0, wr: 0 }, spin = { f: 0, r: 0 };
  function applyMech() {
    const ha = 44 * mech.hood;
    hood.setAttribute('transform', `rotate(${ha.toFixed(2)} ${HOOD_PIVOT[0]} ${HOOD_PIVOT[1]})`);
    // ذراع الكبوت: من جنب الرديتر لين نقطة تحت الكبوت
    const r = ha * Math.PI / 180, px = 160 - HOOD_PIVOT[0], py = 380 - HOOD_PIVOT[1];
    rod.setAttribute('x2', (HOOD_PIVOT[0] + px * Math.cos(r) - py * Math.sin(r)).toFixed(1));
    rod.setAttribute('y2', (HOOD_PIVOT[1] + px * Math.sin(r) + py * Math.cos(r)).toFixed(1));
    rod.setAttribute('opacity', mech.hood > .25 ? Math.min(1, (mech.hood - .25) * 3).toFixed(2) : '0');
    trunk.setAttribute('transform', `rotate(${(-58 * mech.trunk).toFixed(2)} ${TRUNK_PIVOT[0]} ${TRUNK_PIVOT[1]})`);
    const pop = (g, c, t, dir) => g.setAttribute('transform', `translate(${(c[0] + dir * 40 * t).toFixed(1)} ${(c[1] + 168 * t).toFixed(1)}) scale(${(1 + .12 * t).toFixed(3)})`);
    pop(wf, WHEEL_F, mech.wf, -1); pop(wr, WHEEL_R, mech.wr, 1);
    wfs.setAttribute('transform', `rotate(${spin.f.toFixed(1)})`); wrs.setAttribute('transform', `rotate(${spin.r.toFixed(1)})`);
  }
  let mechTw = null;
  function mechTo(target, dur = 1300) {
    if (mechTw) mechTw.stop = true;
    const from = { ...mech }, me = { stop: false }; mechTw = me;
    const sf = spin.f, sr = spin.r;
    const moved = Object.keys(target).some(k => Math.abs(target[k] - from[k]) > .01);
    if (!moved) return Promise.resolve();
    if (target.hood > from.hood + .5) play('hood');
    else if (target.wf > from.wf + .5 || target.wr > from.wr + .5) play('lift', 1);
    else play('whoosh', .5, false);
    return tween(T(dur), k => {
      if (me.stop) return;
      for (const key in target) mech[key] = from[key] + (target[key] - from[key]) * k;
      spin.f = sf + (target.wf - from.wf) * 300 * k; spin.r = sr + (target.wr - from.wr) * 300 * k;
      applyMech();
    }, easeSoft);
  }
  const openState = keys => ({ hood: keys.includes('hood') ? 1 : 0, trunk: keys.includes('trunk') ? 1 : 0, wf: keys.includes('wheelF') ? 1 : 0, wr: keys.includes('wheelR') ? 1 : 0 });

  // ---------------- النقاط ----------------
  let mode = 'intro', area = null, comp = null, part = null, spotList = [];
  function toScreen(x, y) { const s = size.W / cam.w; return [(x - cam.x) * s, (y - cam.y) * s]; }
  function placeSpots() { for (const sp of spotList) { const [x, y] = toScreen(sp.x, sp.y); sp.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`; } }
  function compXY(c) {
    // نقطة القطع اللي ورا الكفر تتحرك مع الكفر لما يطلع
    if (c.bay === 'wheelF' || c.k === 'rearWheel') {
      const W = c.k === 'rearWheel' ? WHEEL_R : WHEEL_F, t = c.k === 'rearWheel' ? mech.wr : mech.wf;
      if (c.k === 'frontWheel') return [W[0] - 40 * t, W[1] + 168 * t];
    }
    return [c.x, c.y];
  }
  function pinXY(c) {
    // النقطة فوق الرسمة عشان ما تغطيها
    const [x, y] = compXY(c);
    if (c.bay === 'wheelF' || c.k === 'rearWheel') return [x, y];
    return [x, y - Math.max(18, c.s * 52)];
  }
  function setSpots(list) {
    spots.innerHTML = list.map((s, i) => `<button class="sd-pin ${s.cls} st-${s.st}" data-${s.kind}="${s.key}" style="--i:${i}" aria-label="${s.label}"><i class="pin-ring"></i><span class="pin-dot">${icon(s.icon)}</span>${s.due ? `<em>${s.due}</em>` : ''}${s.name ? `<b class="pin-name">${s.name}</b>` : ''}</button>`).join('');
    const els = [...spots.children];
    spotList = list.map((s, i) => ({ ...s, el: els[i] }));
    placeSpots();
  }
  function areaSpots() {
    setSpots(Object.keys(AREA_PIN).map(a => ({ kind: 'area', key: a, x: AREA_PIN[a][0], y: AREA_PIN[a][1], st: areaStatus(a), due: areaDue(a), icon: areas[a].icon, label: areas[a].name, cls: 'big' })));
  }
  function compSpots(a) {
    setSpots(compsOf(a).map(c => { const [x, y] = pinXY(c); return { kind: 'comp', key: c.k, x, y, st: compStatus(c), due: compDue(c), icon: rowOf(compParts(c, a)[0])?.part.icon || 'gauge', label: c.name, cls: '' }; }));
  }

  // شبكة الأقسام (بالشاشة الرئيسية للاستوديو)
  function renderGrid() {
    grid.innerHTML = `<h4>${icon('car')} وين تبي تدخل؟</h4><div class="sg-list">${Object.keys(areas).map((a, i) => {
      const st = areaStatus(a), due = areaDue(a), n = R.filter(r => r.part.area === a).length;
      return `<button class="sg-item st-${st}" data-area="${a}" style="--i:${i}"><span class="sg-ic">${icon(areas[a].icon)}</span><span class="sg-tx"><b>${areas[a].name}</b><small>${due ? `${due} تحتاج انتباه` : st === 'soon' ? 'فيه شي قريب' : `${n} قطعة سليمة`}</small></span></button>`;
    }).join('')}</div>`;
  }
  function showGrid(on) { root.classList.toggle('grid-on', on); }

  // الشريط السفلي
  function stripAreas() {
    strip.innerHTML = Object.keys(areas).map((a, i) => `<button class="sd-chip st-${areaStatus(a)}${a === area ? ' on' : ''}" data-area="${a}" style="--i:${i}">${icon(areas[a].icon)}<span>${areas[a].name}</span>${areaDue(a) ? `<em>${areaDue(a)}</em>` : ''}</button>`).join('');
  }
  function stripComps(a) {
    strip.innerHTML = `<button class="sd-chip back" data-x="areas">${icon('chevronRight')}<span>الأقسام</span></button>` +
      compsOf(a).map((c, i) => `<button class="sd-chip st-${compStatus(c)}" data-comp="${c.k}" style="--i:${i + 1}"><span>${c.name}</span>${compDue(c) ? `<em>${compDue(c)}</em>` : ''}</button>`).join('');
  }

  const sub = $('.sd-sub');
  const setSub = t => { sub.classList.remove('in'); void sub.offsetWidth; sub.textContent = t; sub.classList.add('in'); };

  // ---------------- التنقل ----------------
  function clearSel() { svg.classList.remove('focus'); $$('.el-comp.sel').forEach(g => g.classList.remove('sel', 'live')); $$('.hub.sel').forEach(g => g.classList.remove('sel', 'live')); }

  async function goOverview() {
    mode = 'overview'; area = null; comp = null; part = null;
    closeCard(); clearSel();
    root.classList.remove('in-area'); svg.classList.remove('ghost');
    setSub('اختار قسم وادخل داخل سيارتك');
    spots.classList.add('hide');
    stripAreas(); renderGrid(); showGrid(true);
    mechTo({ hood: 0, trunk: 0, wf: 0, wr: 0 }, 1000);
    await camTo(overviewCam(), 1100);
    if (mode !== 'overview') return;
    areaSpots(); spots.classList.remove('hide');
  }

  async function goArea(a, fromComp = false) {
    const v = AREA_VIEW[a]; if (!v) return;
    mode = 'area'; area = a; comp = null; part = null;
    closeCard(); clearSel();
    root.classList.add('in-area'); showGrid(false);
    svg.classList.toggle('ghost', !!v.ghost);
    setSub(areas[a].name + (fromComp ? '' : ' · ' + areas[a].desc));
    spots.classList.add('hide');
    stripComps(a);
    haptic('light'); if (!fromComp) play('whoosh', .7, true);
    const mt = mechTo(openState(v.open), 1300);
    await camTo(areaCam(a), 1400);
    await mt;
    if (mode !== 'area' || area !== a) return;
    compSpots(a); spots.classList.remove('hide');
  }

  async function goComp(k, pid = null) {
    const c = COMP[k]; if (!c) return;
    const a = area || c.area;
    if (!area) { area = a; root.classList.add('in-area'); stripComps(a); }
    showGrid(false);
    mode = 'comp'; comp = c;
    clearSel();
    spots.classList.add('hide');
    const ghost = c.bay !== 'out';
    svg.classList.toggle('ghost', ghost);
    svg.classList.add('focus');
    const g = $(`.el-comp[data-k="${k}"]`);
    if (g) g.classList.add('sel', 'live');
    if (c.bay === 'wheelF' && c.k !== 'frontWheel') { const h = $('.hub-f .hub'); h && h.classList.add('sel', 'live'); }
    if (c.k === 'rearWheel') { const h = $('.hub-r .hub'); h && h.classList.add('sel', 'live'); }
    const need = { hood: ['hood'], trunk: ['trunk'], wheelF: ['wheelF'], wheelR: [] }[c.bay] || [];
    if (c.k === 'rearWheel') need.push('wheelR');
    $$('.sd-strip [data-comp]').forEach(b => b.classList.toggle('on', b.dataset.comp === k));
    setSub(c.name);
    haptic('medium'); play('whoosh', .9, true);
    const mt = mechTo(openState(need), 1300);
    // نفتح البطاقة أول عشان نعرف وش يبان من المسرح، بعدين الكاميرا تغوص بهدوء
    renderCard(c, pid);
    openCard();
    const [x, y] = compXY(c);
    const w = Math.max(200, 260 * c.s + 60);
    await camTo(frame(x, y, w, w * .7), 1600);
    await mt;
  }

  // ---------------- البطاقة ----------------
  function renderCard(c, pid) {
    const ids = compParts(c, area);
    part = pid && ids.includes(pid) ? pid : ids.slice().sort((x, y) => ORD[rowOf(x).status] - ORD[rowOf(y).status])[0];
    $('.sc-body').innerHTML = `
      <div class="sc-head">
        <div class="sc-art live"><svg viewBox="-72 -62 144 124" aria-hidden="true"><circle r="56" fill="url(#elGlow)" opacity=".25"/>${drawComp(c)}</svg></div>
        <div class="sc-ttl"><small>${areas[c.area].name}</small><h3>${c.name}</h3></div>
      </div>
      <div class="sc-how"><h4>${icon('refresh')} كيف تشتغل</h4><p>${c.how}</p></div>
      ${ids.length > 1 ? `<div class="sc-tabs">${ids.map(id => { const r = rowOf(id); return `<button class="st-${r.status}${id === part ? ' on' : ''}" data-p="${id}"><i></i>${r.part.name}</button>`; }).join('')}</div>` : ''}
      <div class="sc-part"></div>`;
    renderPart();
    $$('.sc-tabs [data-p]').forEach(b => b.onclick = () => { part = b.dataset.p; $$('.sc-tabs [data-p]').forEach(x => x.classList.toggle('on', x === b)); play('tap'); haptic('select'); renderPart(); b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: calm() ? 'auto' : 'smooth' }); });
  }
  function renderPart() {
    const r = rowOf(part); if (!r) return;
    const p = r.part, iv = r.interval || {};
    const pct = r.status === 'none' ? 0 : Math.max(0, Math.min(1, 1 - r.ratio));
    const C = 2 * Math.PI * 26;
    const box = $('.sc-part');
    box.innerHTML = `
      <div class="sp-row"><b>${p.name}</b><span class="pill st-${r.status}">${api.statusLabel[r.status]}</span></div>
      <div class="sp-job"><h4>${icon('info')} وش فايدتها</h4><p>${JOB[p.id] || ''}</p></div>
      <div class="sp-when st-${r.status}">
        <div class="sp-ring"><svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="26" class="rg-bg"/><circle cx="30" cy="30" r="26" class="rg-fg" style="stroke-dasharray:${C.toFixed(1)};--off:${(C * (1 - pct)).toFixed(1)};--full:${C.toFixed(1)}"/></svg><span>${icon(p.icon)}</span></div>
        <div><h4>${icon('clock')} ${{ replace: 'متى تتغير', inspect: 'متى تنفحص', service: 'متى موعدها' }[p.kind] || 'الموعد'}</h4><p class="sp-iv">${api.intervalText(iv)}</p><p class="sp-left">${api.remainText(r)}</p></div>
      </div>
      <div class="sp-btns"><button class="btn primary" data-log>${icon('check')} سجّلت ${KIND[p.kind]}</button><button class="btn ghost" data-more>${icon('file')} التفاصيل والسجل</button></div>`;
    box.classList.remove('in'); void box.offsetWidth; box.classList.add('in');
    $('[data-log]', box).onclick = () => api.quickLog(p.id);
    $('[data-more]', box).onclick = () => api.openPart(p.id);
  }
  function openCard() { card.classList.add('open'); card.setAttribute('aria-hidden', 'false'); root.classList.add('card-on'); }
  function closeCard() { if (!card.classList.contains('open')) return; card.classList.remove('open'); card.setAttribute('aria-hidden', 'true'); root.classList.remove('card-on'); }

  // سحب البطاقة لتحت يقفلها
  let dy0 = null;
  card.addEventListener('touchstart', e => { const b = $('.sc-body'); dy0 = b.scrollTop <= 0 ? e.touches[0].clientY : null; }, { passive: true });
  card.addEventListener('touchmove', e => { if (dy0 == null) return; const d = e.touches[0].clientY - dy0; if (d > 0) card.style.transform = `translateY(${d}px)`; }, { passive: true });
  card.addEventListener('touchend', e => { if (dy0 == null) return; const d = e.changedTouches[0].clientY - dy0; card.style.transform = ''; dy0 = null; if (d > 80) back(); });
  $('.sc-grip').onclick = () => back();

  // ---------------- الأزرار ----------------
  function back() {
    if (mode === 'comp') return area ? goArea(area, true) : goOverview();
    if (mode === 'area') return goOverview();
    close();
  }
  root.addEventListener('click', e => {
    const t = e.target.closest('[data-area],[data-comp],[data-x],.el-comp,[data-c]');
    if (!t) { if (e.target.closest('.sd-stage') && mode === 'comp') back(); return; }
    if (t.dataset.c) { applyPaint(t.dataset.c); localStorage.setItem('carColor', t.dataset.c); $$('.sd-paint [data-c]').forEach(b => b.classList.toggle('on', b === t)); $('.sd-sw').style.setProperty('--c', t.dataset.c); play('snap'); haptic('select'); return; }
    if (t.dataset.x === 'back') return back();
    if (t.dataset.x === 'paint') { root.classList.toggle('paint-on'); play('tap'); return; }
    if (t.dataset.x === 'areas') return goOverview();
    if (t.dataset.area) return goArea(t.dataset.area);
    if (t.dataset.comp) return goComp(t.dataset.comp);
    if (t.classList.contains('el-comp') && mode !== 'overview') return goComp(t.dataset.k);
  });
  root.addEventListener('keydown', e => { if (e.key === 'Escape') back(); });

  // ---------------- البداية: السيارة تدخل المسرح ----------------
  function resize() {
    measure();
    if (mode === 'overview' || mode === 'intro') setVB(overviewCam());
    else if (mode === 'area' && area) setVB(areaCam(area));
    else if (mode === 'comp' && comp) { const [x, y] = compXY(comp); const w = Math.max(200, 260 * comp.s + 60); setVB(frame(x, y, w, w * .7)); }
  }
  addEventListener('resize', resize);
  renderGrid(); showGrid(!startArea); measure(); setVB(overviewCam()); applyMech(); stripAreas();

  (async () => {
    if (!calm()) {
      play('whoosh', 1, true);
      world.setAttribute('transform', 'translate(1400 0)');
      await tween(1700, k => {
        const dx = 1400 * (1 - k);
        world.setAttribute('transform', `translate(${dx.toFixed(1)} ${(Math.sin(k * Math.PI) * -4).toFixed(1)})`);
        spin.f = spin.r = -dx / 78 * 57.3; applyMech();
      }, easeOut);
      world.removeAttribute('transform');
      svg.classList.add('lit'); setTimeout(() => svg.classList.remove('lit'), 1400);
      haptic('light');
    }
    if (startArea && AREA_VIEW[startArea]) { mode = 'overview'; return goArea(startArea); }
    mode = 'overview'; areaSpots(); spots.classList.remove('hide');
    root.classList.add('hint');
    setTimeout(() => root.classList.remove('hint'), 3200);
  })();

  // ---------------- الإغلاق ----------------
  function close() {
    tweens.forEach(t => t.stop = true);
    root.classList.remove('open'); play('whoosh', .5, false);
    removeEventListener('resize', resize);
    setTimeout(() => { root.remove(); document.body.classList.remove('xp-on'); if (!document.querySelector('#sheetRoot')?.children.length) document.body.classList.remove('no-scroll'); api.onClose && api.onClose(); }, 380);
  }

  return {
    update(rows) {
      R = rows;
      if (mode === 'overview') { areaSpots(); stripAreas(); renderGrid(); }
      else if (mode === 'area' && area) { compSpots(area); stripComps(area); }
      else if (mode === 'comp' && comp) { const keep = part; renderCard(comp, keep); stripComps(area || comp.area); $$('.sd-strip [data-comp]').forEach(b => b.classList.toggle('on', b.dataset.comp === comp.k)); }
    },
    close
  };
}
