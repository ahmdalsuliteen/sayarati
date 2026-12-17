// =====================================================================
// طبقة الحركة والتفاعل: أصوات الواجهة، الاهتزاز، الموجات عند الضغط،
// انتقالات الصفحات، ظهور العناصر مع التمرير، السحب للتحديث، التنقل بالسحب،
// إغلاق النوافذ بالسحب، شريط التمرير، الاحتفال بالنجاح.
// كل الحركات transform/opacity فقط عشان تبقى ناعمة على الآيفون.
// =====================================================================

const LS = localStorage;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const sysReduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

export const prefs = {
  get sfx() { return LS.getItem('sfx') !== '0'; },
  get hap() { return LS.getItem('hap') !== '0'; },
  get calm() { return sysReduce || LS.getItem('motion') === 'calm'; },
};

let SFX = null, opts = {};
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const lastPt = { x: innerWidth / 2, y: innerHeight / 2, t: 0 };

// ---------------- الاهتزاز ----------------
// أندرويد: navigator.vibrate. آيفون (iOS 18+): الضغط على label لمفتاح checkbox نوع switch يطلع نقرة Taptic.
let hapEl = null;
const VIB = { select: 6, light: 10, medium: 16, heavy: 26, success: [12, 60, 18], error: [28, 60, 28], warn: [18, 80, 18] };
export function haptic(kind = 'light') {
  if (!prefs.hap) return;
  if (navigator.vibrate && !/iPhone|iPad/.test(navigator.userAgent)) { try { navigator.vibrate(VIB[kind] || 10); } catch { } return; }
  if (!hapEl) {
    hapEl = document.createElement('label');
    hapEl.className = 'hap-el'; hapEl.setAttribute('aria-hidden', 'true');
    hapEl.innerHTML = '<input type="checkbox" switch tabindex="-1">';
    document.body.appendChild(hapEl);
  }
  try { hapEl.click(); if (kind === 'success' || kind === 'error' || kind === 'warn' || kind === 'heavy') setTimeout(() => hapEl.click(), 90); } catch { }
}

// ---------------- أصوات ----------------
function snd(name, ...a) { if (SFX && prefs.sfx && typeof SFX[name] === 'function') { try { SFX[name](...a); } catch { } } }
export const play = snd;

// ---------------- موجة الضغط ----------------
const RIPPLE_SKIP = '.nav-item, .link-btn, .eye, .no-rpl, .hotspot, .sheet-close, [role=switch]';
function ripple(el, x, y) {
  if (prefs.calm || el.matches(RIPPLE_SKIP) || el.closest('svg')) return;
  const r = el.getBoundingClientRect(); if (!r.width || r.width > 900) return;
  if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
  let w = el.querySelector(':scope > .rpl-w');
  if (!w) { w = document.createElement('span'); w.className = 'rpl-w'; w.setAttribute('aria-hidden', 'true'); el.appendChild(w); }
  const d = Math.hypot(r.width, r.height) * 2;
  const s = document.createElement('span'); s.className = 'rpl';
  s.style.cssText = `width:${d}px;height:${d}px;left:${x - r.left - d / 2}px;top:${y - r.top - d / 2}px`;
  w.appendChild(s);
  const done = () => { s.remove(); if (!w.children.length) w.remove(); };
  s.addEventListener('animationend', done); setTimeout(done, 900);
}

// ---------------- انفجار احتفالي صغير ----------------
const BURST_COLORS = ['#2f5bea', '#0ea5b7', '#16a34a', '#f59e0b', '#e11d48', '#8b5cf6'];
export function burst(x = lastPt.x, y = lastPt.y, n = 18) {
  if (prefs.calm) return;
  const wrap = document.createElement('div'); wrap.className = 'burst'; wrap.style.cssText = `left:${x}px;top:${y}px`;
  document.body.appendChild(wrap);
  for (let i = 0; i < n; i++) {
    const p = document.createElement('i');
    const a = (i / n) * Math.PI * 2 + Math.random() * .4, dist = 50 + Math.random() * 70;
    p.style.background = BURST_COLORS[i % BURST_COLORS.length];
    if (i % 3 === 0) p.style.borderRadius = '50%';
    wrap.appendChild(p);
    p.animate([
      { transform: 'translate(-50%,-50%) scale(1) rotate(0)', opacity: 1 },
      { transform: `translate(calc(-50% + ${Math.cos(a) * dist}px), calc(-50% + ${Math.sin(a) * dist - 20}px)) scale(.9) rotate(${Math.random() * 360}deg)`, opacity: 1, offset: .6 },
      { transform: `translate(calc(-50% + ${Math.cos(a) * dist * 1.15}px), calc(-50% + ${Math.sin(a) * dist + 40}px)) scale(.4) rotate(${Math.random() * 540}deg)`, opacity: 0 }
    ], { duration: 900 + Math.random() * 300, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' });
  }
  setTimeout(() => wrap.remove(), 1400);
}

// ---------------- تفاعل عام بالضغط ----------------
function classify(el) {
  if (el.matches('.nav-item')) return 'nav';
  if (el.matches('#fab, .nav-fab')) return 'fab';
  if (el.matches('[data-play], .snd-play, .snd-hero')) return 'demo';
  if (el.matches('.sheet-close')) return 'none';
  if (el.matches('[role=switch], input[type=checkbox], input[type=radio]')) return 'toggle';
  if (el.matches('.seg-btn, .chip, [data-filter], [data-gl], [role=tab]')) return 'select';
  if (el.matches('.btn.danger, [data-r="1"].danger')) return 'heavy';
  if (el.matches('.btn.primary, button[type=submit], .ucard-done')) return 'primary';
  return 'tap';
}
function onPointerDown(e) {
  lastPt.x = e.clientX; lastPt.y = e.clientY; lastPt.t = Date.now();
  if (e.button > 0) return;
  const el = e.target.closest('button, a[href], [role=button], .prow, .inv');
  if (el && !el.disabled && !(hapEl && hapEl.contains(e.target))) ripple(el, e.clientX, e.clientY);
}
function onClick(e) {
  if (hapEl && hapEl.contains(e.target)) return;
  const el = e.target.closest('button, a[href], [role=button], [role=switch], input[type=checkbox], input[type=radio], select');
  if (!el || el.disabled) return;
  if (el.closest('.xp, .real')) return; // الاستكشاف ثلاثي الأبعاد له أصواته
  const k = classify(el);
  switch (k) {
    case 'nav': haptic('select'); break; // الصوت يطلع مع تغيّر الصفحة
    case 'fab': snd('press'); haptic('medium'); el.classList.remove('spin'); void el.offsetWidth; el.classList.add('spin'); break;
    case 'demo': haptic('light'); break;
    case 'toggle': snd('toggleSnd', el.checked ?? el.getAttribute('aria-checked') !== 'true'); haptic('select'); break;
    case 'select': snd('tick'); haptic('select'); break;
    case 'heavy': snd('press'); haptic('heavy'); break;
    case 'primary': snd('press'); haptic('medium'); break;
    case 'none': break;
    default: snd('tap'); haptic('light');
  }
}
let keyT = 0;
function onKey(e) {
  const t = e.target; if (!t || !t.matches || !t.matches('input:not([type=checkbox]):not([type=radio]), textarea')) return;
  if (e.key.length !== 1 && e.key !== 'Backspace') return;
  const now = performance.now(); if (now - keyT < 35) return; keyT = now;
  snd('key');
}

// ---------------- مؤشر التبويب المنزلق ----------------
let navInd = null;
function placeNavInd(animate = true) {
  const nav = $('.nav'); if (!nav) return;
  if (!navInd) { navInd = document.createElement('span'); navInd.className = 'nav-ind'; nav.prepend(navInd); nav.classList.add('has-ind'); }
  const a = $('.nav-item.active', nav);
  if (!a || !a.offsetParent) { navInd.style.opacity = '0'; return; }
  const vertical = nav.clientHeight > nav.clientWidth;
  const nr = nav.getBoundingClientRect();
  const tr = (vertical ? a : ($('.ic', a) || a)).getBoundingClientRect();
  const w = vertical ? tr.width : Math.max(56, tr.width + 30), h = vertical ? tr.height : tr.height + 10;
  const x = tr.left - nr.left + (tr.width - w) / 2, y = tr.top - nr.top + (tr.height - h) / 2;
  if (!animate) navInd.style.transition = 'none';
  navInd.style.cssText += `;opacity:1;width:${w}px;height:${h}px;transform:translate(${x}px,${y}px)`;
  if (!animate) { void navInd.offsetWidth; navInd.style.transition = ''; }
  a.classList.remove('bump'); void a.offsetWidth; a.classList.add('bump');
}

// ---------------- ظهور العناصر مع التمرير ----------------
let io = null;
function reveal(view) {
  if (prefs.calm || !('IntersectionObserver' in window)) return;
  io?.disconnect();
  io = new IntersectionObserver(es => es.forEach(en => {
    if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
  }), { rootMargin: '0px 0px -6% 0px', threshold: 0.05 });
  const h = innerHeight;
  const els = $$('.page > *, .page .col > *, .page .list > *, .page .check-grid > *, .page .dash-grid > *', view);
  let k = 0;
  for (const el of els) {
    if (el.matches('.topbar, .page-head, .hero, script, style')) continue;
    if (el.querySelector(':scope .list > *') && el.matches('.page > *')) { /* القسم نفسه يظهر وعناصره بعده */ }
    const r = el.getBoundingClientRect();
    if (r.top > h * 0.94) { el.classList.add('rv'); el.style.setProperty('--rv', (k++ % 4) * 60 + 'ms'); io.observe(el); }
  }
}

// ---------------- شريط تقدم التمرير ----------------
let bar = null, barRaf = 0;
function onScroll() {
  if (barRaf) return;
  barRaf = requestAnimationFrame(() => {
    barRaf = 0;
    const max = document.documentElement.scrollHeight - innerHeight;
    const k = max > 40 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
    bar.style.transform = `scaleX(${k})`; bar.style.opacity = k > 0.005 ? '1' : '0';
    document.body.classList.toggle('scrolled', scrollY > 8);
  });
}

// ---------------- إمالة وإضاءة البطاقات (كمبيوتر) ----------------
function onPointerMove(e) {
  if (prefs.calm) return;
  const card = e.target.closest && e.target.closest('.block, .prow, .inv, .ucard, .quick-btn');
  if (card) { const r = card.getBoundingClientRect(); card.style.setProperty('--mx', (e.clientX - r.left) + 'px'); card.style.setProperty('--my', (e.clientY - r.top) + 'px'); }
  const hero = e.target.closest && e.target.closest('.hero');
  if (hero) {
    const r = hero.getBoundingClientRect(); const kx = (e.clientX - r.left) / r.width - .5, ky = (e.clientY - r.top) / r.height - .5;
    hero.style.setProperty('--rx', (-ky * 5).toFixed(2) + 'deg'); hero.style.setProperty('--ry', (kx * 7).toFixed(2) + 'deg');
    hero.style.setProperty('--gx', ((kx + .5) * 100).toFixed(1) + '%'); hero.style.setProperty('--gy', ((ky + .5) * 100).toFixed(1) + '%');
    hero.classList.add('tilting');
  }
}
function onPointerOut(e) {
  const hero = e.target.closest && e.target.closest('.hero');
  if (hero && !hero.contains(e.relatedTarget)) { hero.classList.remove('tilting'); hero.style.setProperty('--rx', '0deg'); hero.style.setProperty('--ry', '0deg'); }
}

// ---------------- السحب للتحديث + التنقل بالسحب الجانبي ----------------
function blocked() { return document.body.classList.contains('xp-on') || ($('#sheetRoot') && $('#sheetRoot').children.length) || $('#app')?.classList.contains('hidden'); }
function hScrollable(el) {
  for (let n = el; n && n !== document.body; n = n.parentElement) {
    if (n.scrollWidth > n.clientWidth + 2) { const o = getComputedStyle(n).overflowX; if (o === 'auto' || o === 'scroll') return true; }
    if (n.matches && n.matches('input, textarea, select, [type=range], .stage, .odo')) return true;
  }
  return false;
}
let ptr = null;
const T = { on: false, x0: 0, y0: 0, dx: 0, dy: 0, mode: '', armed: false, page: null, t0: 0 };
function curView() { return (location.hash.slice(1) || 'home').split('/')[0]; }
function tabOrder() { return $$('.nav-item').filter(a => a.offsetParent).map(a => a.dataset.view); }

function onTouchStart(e) {
  if (e.touches.length !== 1 || blocked()) { T.on = false; return; }
  const t = e.touches[0];
  T.on = true; T.x0 = t.clientX; T.y0 = t.clientY; T.dx = T.dy = 0; T.mode = ''; T.armed = false; T.t0 = performance.now();
  T.canPull = scrollY <= 0 && curView() === 'home' && !prefs.calm;
  T.canSwipe = t.clientX > 28 && t.clientX < innerWidth - 28 && !hScrollable(e.target) && innerWidth < 900;
  T.page = $('#view .page');
}
function onTouchMove(e) {
  if (!T.on) return;
  const t = e.touches[0]; T.dx = t.clientX - T.x0; T.dy = t.clientY - T.y0;
  if (!T.mode) {
    if (T.canPull && T.dy > 10 && T.dy > Math.abs(T.dx) * 1.4 && scrollY <= 0) T.mode = 'pull';
    else if (T.canSwipe && Math.abs(T.dx) > 14 && Math.abs(T.dx) > Math.abs(T.dy) * 1.6) T.mode = 'swipe';
    else if (Math.abs(T.dy) > 14) { T.on = false; return; }
  }
  if (T.mode === 'pull') {
    const d = Math.min(130, Math.pow(Math.max(0, T.dy), 0.85));
    ptr.style.transform = `translate(-50%, ${d - 60}px)`; ptr.style.opacity = Math.min(1, d / 60);
    ptr.style.setProperty('--rot', (d * 4) + 'deg');
    const armed = d > 78; if (armed !== T.armed) { T.armed = armed; ptr.classList.toggle('armed', armed); if (armed) snd('snap'); }
  } else if (T.mode === 'swipe' && T.page) {
    const order = tabOrder(), i = order.indexOf(curView());
    const target = i < 0 ? -1 : (T.dx > 0 ? i + 1 : i - 1); // RTL: السحب لليمين يجيب القسم اللي بعده
    const can = target >= 0 && target < order.length;
    const k = can ? 0.35 : 0.12;
    T.page.style.transition = 'none';
    T.page.style.transform = `translateX(${T.dx * k}px)`; T.page.style.opacity = 1 - Math.min(.35, Math.abs(T.dx) / 900);
    T.target = can ? order[target] : null;
    edge(T.dx, can);
  }
}
function onTouchEnd() {
  if (!T.on) return; T.on = false;
  if (T.mode === 'pull') {
    if (T.armed) {
      haptic('medium'); snd('rev', 1.1);
      ptr.classList.add('go'); ptr.style.transform = 'translate(-50%, 24px)';
      setTimeout(() => { try { opts.onRefresh && opts.onRefresh(); } catch { } }, 350);
      setTimeout(() => { ptr.classList.remove('go', 'armed'); ptr.style.transform = ''; ptr.style.opacity = ''; }, 1200);
    } else { ptr.classList.remove('armed'); ptr.style.transform = ''; ptr.style.opacity = ''; }
  } else if (T.mode === 'swipe' && T.page) {
    const fast = Math.abs(T.dx) / (performance.now() - T.t0) > 0.5;
    const page = T.page; page.style.transition = ''; page.style.transform = ''; page.style.opacity = '';
    edge(0, false);
    if (T.target && (Math.abs(T.dx) > 80 || (fast && Math.abs(T.dx) > 40))) { haptic('select'); snd('swipe', T.dx > 0); location.hash = T.target; }
  }
  T.mode = '';
}
let edgeEl = null;
function edge(dx, can) {
  if (!edgeEl) { edgeEl = document.createElement('div'); edgeEl.className = 'swipe-edge'; document.body.appendChild(edgeEl); }
  edgeEl.classList.toggle('l', dx > 0); edgeEl.classList.toggle('r', dx < 0);
  edgeEl.style.opacity = can ? Math.min(1, Math.abs(dx) / 90) : 0;
}

// ---------------- النوافذ المنبثقة ----------------
export function sheetOpened(root, close) {
  snd('open'); haptic('light');
  const sheet = root.querySelector('.sheet'), back = root.querySelector('.sheet-backdrop');
  if (!sheet || !root.querySelector('.sheet-close')) return;
  let y0 = null, dy = 0, t0 = 0, drag = false;
  sheet.addEventListener('touchstart', e => {
    if (e.touches.length !== 1 || e.target.closest('.sheet-handle, input, textarea, select, [type=range]') || hScrollable(e.target)) { y0 = null; return; }
    y0 = e.touches[0].clientY; dy = 0; drag = false; t0 = performance.now();
  }, { passive: true });
  sheet.addEventListener('touchmove', e => {
    if (y0 == null) return;
    const d = e.touches[0].clientY - y0;
    if (!drag) { if (sheet.scrollTop <= 0 && d > 8) { drag = true; sheet.style.transition = 'none'; } else if (d < -4 || sheet.scrollTop > 0) { y0 = null; return; } }
    if (drag) { e.preventDefault(); dy = Math.max(0, d - 8); sheet.style.transform = `translateY(${dy}px)`; if (back) back.style.opacity = String(Math.max(0.2, 1 - dy / 420)); }
  }, { passive: false });
  sheet.addEventListener('touchend', () => {
    if (y0 == null) return; y0 = null; if (!drag) return;
    const v = dy / Math.max(1, performance.now() - t0);
    sheet.style.transition = ''; if (back) back.style.opacity = '';
    if (dy > 120 || (v > 0.6 && dy > 40)) { haptic('light'); close(); } else { sheet.style.transform = ''; }
  });
}
export function sheetClosed() { snd('close'); }

// ---------------- الإشعارات ----------------
export function toastFx(el, type, ms) {
  if (type === 'success') { snd('success'); haptic('success'); if (Date.now() - lastPt.t < 15000) burst(lastPt.x, lastPt.y, 16); }
  else if (type === 'error') { snd('error'); haptic('error'); el.classList.add('shake'); }
  else snd('info');
  const b = document.createElement('i'); b.className = 't-bar'; b.style.animationDuration = ms + 'ms'; el.appendChild(b);
  let y0 = null;
  el.addEventListener('touchstart', e => { y0 = e.touches[0].clientY; }, { passive: true });
  el.addEventListener('touchmove', e => { if (y0 == null) return; const d = Math.min(0, e.touches[0].clientY - y0); el.style.transform = `translateY(${d}px)`; el.style.opacity = 1 + d / 80; }, { passive: true });
  el.addEventListener('touchend', () => { const gone = parseFloat(el.style.opacity || 1) < .5; if (gone) { el.remove(); } else { el.style.transform = ''; el.style.opacity = ''; } y0 = null; });
}

// ---------------- بعد كل رسم للصفحة ----------------
const NAV_ORDER = ['home', 'parts', 'checks', 'guide', 'invoices', 'settings'];
let prevView = '', alerted = false;
export function afterRender(view, { changed, v }) {
  if (!changed) { requestAnimationFrame(() => placeNavInd(false)); syncPrefButtons(view); return; }
  const a = NAV_ORDER.indexOf(prevView), b = NAV_ORDER.indexOf(v);
  view.dataset.dir = a < 0 || b === a ? 'n' : b > a ? 'f' : 'b';
  if (prevView && prevView !== v) snd('nav', Math.max(0, b));
  prevView = v;
  requestAnimationFrame(() => { placeNavInd(true); reveal(view); });
  if (v === 'home') {
    if ($('.odo', view)) setTimeout(() => snd('odo', 0.9), 250);
    const urgent = $$('.ucard.st-urgent, .ucard.st-overdue', view).length;
    if (urgent && !alerted) { alerted = true; setTimeout(() => snd('alert'), 900); }
  }
  syncPrefButtons(view);
}

// ---------------- الإعدادات: صوت / اهتزاز / حركة ----------------
function setPref(k, on) {
  if (k === 'sfx') { LS.setItem('sfx', on ? '1' : '0'); if (SFX) SFX.on = on; if (!on && SFX) SFX.stopEngine(); }
  if (k === 'hap') LS.setItem('hap', on ? '1' : '0');
  if (k === 'motion') LS.setItem('motion', on ? 'full' : 'calm');
  document.body.classList.toggle('calm', prefs.calm);
}
function prefVal(k) { return k === 'sfx' ? prefs.sfx : k === 'hap' ? prefs.hap : !prefs.calm; }
function syncPrefButtons(root = document) {
  $$('[data-pref]', root).forEach(b => {
    const on = prefVal(b.dataset.pref);
    b.setAttribute('aria-checked', on ? 'true' : 'false');
    b.classList.toggle('on', on);
    if (b.dataset.icon0 && opts.icon) b.innerHTML = opts.icon(on ? b.dataset.icon1 : b.dataset.icon0);
  });
}
function onPrefClick(e) {
  const b = e.target.closest('[data-pref]'); if (!b) return;
  if (b.dataset.pref === 'motion' && sysReduce) { opts.toast && opts.toast('جهازك مفعّل عليه تقليل الحركة من إعدادات الوصول', 'info'); return; }
  const on = !prefVal(b.dataset.pref);
  setPref(b.dataset.pref, on);
  syncPrefButtons();
  if (b.dataset.pref === 'sfx' && on) setTimeout(() => snd('toggleSnd', true), 10);
  if (b.dataset.pref === 'hap' && on) haptic('medium');
}
function onTryClick(e) {
  const b = e.target.closest('[data-fx-try]'); if (!b) return;
  const r = b.getBoundingClientRect();
  snd('success'); haptic('success'); burst(r.left + r.width / 2, r.top + r.height / 2, 22);
}

// ---------------- التشغيل ----------------
export function initFX(o = {}) {
  opts = o; SFX = o.sfx;
  document.body.classList.toggle('calm', prefs.calm);
  document.body.classList.toggle('fine', fine);
  bar = document.createElement('div'); bar.className = 'scroll-bar'; document.body.appendChild(bar);
  ptr = document.createElement('div'); ptr.className = 'ptr'; ptr.setAttribute('aria-hidden', 'true');
  ptr.innerHTML = `<span class="ptr-wheel">${o.icon ? o.icon('tyre') : ''}</span><b>اسحب للتحديث</b><b class="ptr-go">أفلت للتحديث</b>`;
  document.body.appendChild(ptr);
  addEventListener('pointerdown', onPointerDown, { capture: true, passive: true });
  addEventListener('click', onClick, { capture: true, passive: true });
  addEventListener('click', onPrefClick, true);
  addEventListener('click', onTryClick, true);
  addEventListener('keydown', onKey, { capture: true, passive: true });
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => placeNavInd(false), { passive: true });
  const nav = $('.nav'); if (nav && 'ResizeObserver' in window) new ResizeObserver(() => placeNavInd(false)).observe(nav);
  addEventListener('touchstart', onTouchStart, { passive: true });
  addEventListener('touchmove', onTouchMove, { passive: true });
  addEventListener('touchend', onTouchEnd, { passive: true });
  addEventListener('touchcancel', () => {
    T.on = false; T.mode = '';
    ptr.classList.remove('armed'); ptr.style.transform = ''; ptr.style.opacity = '';
    if (T.page) { T.page.style.transition = ''; T.page.style.transform = ''; T.page.style.opacity = ''; }
    edge(0, false);
  }, { passive: true });
  if (fine) { addEventListener('pointermove', onPointerMove, { passive: true }); addEventListener('pointerout', onPointerOut, { passive: true }); }
}
