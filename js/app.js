// =====================================================================
// سيارتي - التطبيق الرئيسي
// =====================================================================
import { icon, hydrateIcons } from './icons.js';
import { PARTS, PART_BY_ID, AREAS, SOURCES } from './parts.js';
import { carSVG, steeringSVG, HOTSPOTS } from './car.js';
import { computeAll, areaStatuses, STATUS_ORDER, STATUS_LABEL, toISO, parseDate, kmPerDay, intervalFor } from './schedule.js';
import { readImage, parseInvoiceText, normalizeDigits } from './ocr.js';
import { CHECK_GROUPS, GROUP_BY_ID } from './checks.js';
import { LIGHTS, LIGHT_SVG, SOUNDS, SIGN_GROUPS, DRIVING, LEVELS, LEVEL_ORDER, symptomsFor } from './guide.js';
import { Sfx } from './sfx.js';
import { EXTERIOR } from './realdata.js';
import { PART_PHOTOS } from './partphotos.js';
import { initFX, afterRender, sheetOpened, sheetClosed, toastFx, haptic, play, burst } from './fx.js';
const SFX = new Sfx();

let DB; // يتحمّل ديناميكياً عشان نقدر نعرض رسالة لو فشل
const S = { user: null, profile: undefined, invoices: [], rows: [], unsubs: [], filter: 'all', q: '', invQ: '', onboarding: false };

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 });
const money = n => `${fmt(n)} <small>ر.س</small>`;
const dateAr = d => { const x = typeof d === 'string' ? parseDate(d) : d; return x ? x.toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' }) : '—'; };
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

function plural(n, one, two, few, many) { return n === 1 ? one : n === 2 ? two : n <= 10 ? `${n} ${few}` : `${n} ${many}`; }
function daysText(d) {
  const a = Math.abs(d);
  if (a >= 45) {
    const m = Math.round(a / 30.4);
    if (m >= 12) {
      const y = Math.floor(m / 12), r = m % 12;
      const ys = plural(y, 'سنة', 'سنتين', 'سنوات', 'سنة');
      return r ? `${ys} و${plural(r, 'شهر', 'شهرين', 'أشهر', 'شهر')}` : ys;
    }
    return plural(m, 'شهر', 'شهرين', 'أشهر', 'شهر');
  }
  return plural(a, 'يوم', 'يومين', 'أيام', 'يوم');
}
function remainText(r) {
  if (r.status === 'none') return 'عند الحاجة، بدون موعد ثابت';
  const parts = [];
  if (r.kmLeft != null) parts.push(r.kmLeft < 0 ? `متأخر ${fmt(-r.kmLeft)} كم` : `باقي ${fmt(r.kmLeft)} كم`);
  if (r.daysLeft != null) parts.push(r.daysLeft < 0 ? `متأخر ${daysText(r.daysLeft)}` : `باقي ${daysText(r.daysLeft)}`);
  return parts.join(' أو ');
}
const KIND = { replace: 'تغيير', inspect: 'فحص', service: 'خدمة' };
const bills = () => S.invoices.filter(i => i.source !== 'check');
const intervalText = iv => [iv.km ? `كل ${fmt(iv.km)} كم` : '', iv.months ? `${iv.km ? 'أو ' : 'كل '}${daysText(Math.round(iv.months * 30.4))}` : ''].join(' ').trim() || 'عند الحاجة';

// ---------------- إشعارات صغيرة ----------------
function toast(msg, type = 'info', ms = 3500) {
  const el = document.createElement('div');
  el.className = `toast t-${type}`;
  el.innerHTML = `${icon(type === 'error' ? 'alert' : type === 'success' ? 'checkCircle' : 'info')}<span>${msg}</span>`;
  $('#toasts').appendChild(el);
  toastFx(el, type, ms);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, ms);
}

// ---------------- النوافذ المنبثقة (Bottom sheet) ----------------
function openSheet(html, { onMount, dismissable = true, wide = false, cls = '' } = {}) {
  const root = document.createElement('div');
  root.className = 'sheet-wrap';
  root.innerHTML = `<div class="sheet-backdrop"></div>
    <div class="sheet ${wide ? 'wide' : ''} ${cls}" role="dialog" aria-modal="true">
      <div class="sheet-handle"></div>
      ${dismissable ? `<button class="sheet-close icon-btn" aria-label="إغلاق">${icon('x')}</button>` : ''}
      <div class="sheet-body">${html}</div>
    </div>`;
  $('#sheetRoot').appendChild(root);
  document.body.classList.add('no-scroll');
  requestAnimationFrame(() => root.classList.add('open'));
  let closed = false;
  const close = () => {
    if (closed) return; closed = true;
    SFX.stopDemo(); sheetClosed();
    root.classList.remove('open');
    root.classList.add('closing');
    setTimeout(() => { root.remove(); if (!$('#sheetRoot').children.length) document.body.classList.remove('no-scroll'); }, 320);
    document.removeEventListener('keydown', onKey);
  };
  const onKey = e => { if (e.key === 'Escape' && dismissable && root === $('#sheetRoot').lastElementChild) close(); };
  if (dismissable) {
    root.querySelector('.sheet-backdrop').onclick = close;
    root.querySelector('.sheet-close').onclick = close;
    document.addEventListener('keydown', onKey);
    // سحب للأسفل للإغلاق على الجوال
    const sheet = root.querySelector('.sheet'), handle = root.querySelector('.sheet-handle');
    let y0 = null, dy = 0;
    handle.addEventListener('touchstart', e => { y0 = e.touches[0].clientY; sheet.style.transition = 'none'; }, { passive: true });
    handle.addEventListener('touchmove', e => { if (y0 == null) return; dy = Math.max(0, e.touches[0].clientY - y0); sheet.style.transform = `translateY(${dy}px)`; }, { passive: true });
    handle.addEventListener('touchend', () => { sheet.style.transition = ''; sheet.style.transform = ''; if (dy > 110) close(); y0 = null; dy = 0; });
  }
  const body = root.querySelector('.sheet-body');
  sheetOpened(root, close);
  onMount && onMount(body, close);
  return close;
}

function confirmSheet(title, text, okLabel = 'تأكيد', danger = true) {
  return new Promise(res => {
    let done = false;
    const close = openSheet(`
      <div class="confirm">
        <div class="confirm-ic ${danger ? 'danger' : ''}">${icon(danger ? 'trash' : 'info')}</div>
        <h3>${title}</h3><p class="muted">${text}</p>
        <div class="row-btns"><button class="btn ghost" data-r="0">إلغاء</button><button class="btn ${danger ? 'danger' : 'primary'}" data-r="1">${okLabel}</button></div>
      </div>`, {
      onMount: (b, c) => b.querySelectorAll('[data-r]').forEach(x => x.onclick = () => { done = true; c(); res(x.dataset.r === '1'); })
    });
    const obs = new MutationObserver(() => { if (!done && !document.querySelector('.confirm')) { obs.disconnect(); res(false); } });
    obs.observe($('#sheetRoot'), { childList: true });
  });
}

// =====================================================================
// صفحة الدخول
// =====================================================================
let authMode = 'login';
function setupAuth() {
  $('.scene-car').innerHTML = carSVG();
  $('.steer-wrap').innerHTML = steeringSVG();
  $('.splash-car').innerHTML = carSVG();
  const form = $('#authForm');
  const setMode = m => {
    authMode = m;
    $('#auth').dataset.mode = m;
    $$('.seg-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === m));
    form.querySelector('.btn-text').textContent = m === 'login' ? 'دخول' : 'إنشاء الحساب';
    form.password.autocomplete = m === 'login' ? 'current-password' : 'new-password';
    $('.auth-msg').textContent = '';
  };
  $$('.seg-btn').forEach(b => b.onclick = () => setMode(b.dataset.tab));
  $$('[data-goto]').forEach(b => b.onclick = () => setMode(b.dataset.goto));
  form.querySelector('.eye').onclick = e => {
    const show = form.password.type === 'password';
    form.password.type = show ? 'text' : 'password';
    e.currentTarget.innerHTML = icon(show ? 'eyeOff' : 'eye');
  };
  // حركة الدركسون مع الكتابة
  const steer = $('.steer-svg');
  form.addEventListener('input', e => {
    if (!steer || reduceMotion) return;
    const len = (e.target.value || '').length;
    steer.style.setProperty('--turn', `${Math.sin(len / 2) * 35}deg`);
    steer.classList.add('typing');
    clearTimeout(steer._t); steer._t = setTimeout(() => steer.classList.remove('typing'), 700);
  });

  form.onsubmit = async e => {
    e.preventDefault();
    const msg = $('.auth-msg');
    const email = form.email.value.trim(), pass = form.password.value, name = form.name.value.trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) return showAuthErr('اكتب بريد إلكتروني صحيح');
    if (pass.length < 6) return showAuthErr('كلمة المرور لازم تكون 6 أحرف أو أكثر');
    form.classList.add('loading'); msg.textContent = '';
    try {
      if (authMode === 'login') await DB.login(email, pass);
      else await DB.register(name, email, pass);
      $('.scene').classList.add('go'); play('engine', 2.4);
    } catch (err) {
      showAuthErr(authError(err));
    } finally { form.classList.remove('loading'); }
  };
  $('#forgotBtn').onclick = async () => {
    const email = form.email.value.trim();
    if (!email) return showAuthErr('اكتب بريدك أول وبعدين اضغط نسيت كلمة المرور');
    try { await DB.resetPassword(email); toast('أرسلنا رابط إعادة التعيين على بريدك', 'success'); }
    catch (err) { showAuthErr(authError(err)); }
  };
  function showAuthErr(t) {
    const msg = $('.auth-msg'); msg.innerHTML = t; play('error'); haptic('error');
    $('.auth-card').classList.remove('shake'); void $('.auth-card').offsetWidth; $('.auth-card').classList.add('shake');
    msg.querySelectorAll('[data-goto]').forEach(b => b.onclick = () => setMode(b.dataset.goto));
  }
}
function authError(err) {
  const c = err?.code || '';
  if (/invalid-credential|user-not-found|wrong-password|invalid-login/.test(c))
    return 'البريد أو كلمة المرور غير صحيحة. إذا ما عندك حساب <button type="button" class="link-btn" data-goto="register">سوّ حساب جديد</button>';
  if (c.includes('email-already-in-use')) return 'هذا البريد مسجل من قبل. <button type="button" class="link-btn" data-goto="login">سجّل دخول</button>';
  if (c.includes('weak-password')) return 'كلمة المرور ضعيفة، خلها 6 أحرف أو أكثر';
  if (c.includes('invalid-email')) return 'صيغة البريد غير صحيحة';
  if (c.includes('too-many-requests')) return 'محاولات كثيرة، انتظر شوي وجرب مرة ثانية';
  if (c.includes('network')) return 'ما فيه اتصال بالإنترنت';
  if (c.includes('operation-not-allowed')) return 'فعّل تسجيل الدخول بالبريد وكلمة المرور من لوحة Firebase';
  if (c.includes('unauthorized-domain')) return 'أضف دومين الموقع في Firebase ضمن Authorized domains';
  return 'صار خطأ: ' + esc(err?.message || c);
}

// =====================================================================
// تشغيل بعد الدخول
// =====================================================================
function startSession(user) {
  S.user = user;
  S.profile = undefined; S.invoices = [];
  $('#auth').classList.add('hidden');
  $('#app').classList.remove('hidden');
  $('#view').innerHTML = skeleton();
  const onErr = err => {
    console.error(err);
    if (err?.code === 'permission-denied') toast('Firestore رافض الوصول. انسخ قواعد firestore.rules في لوحة Firebase', 'error', 8000);
    else toast('تعذر تحميل البيانات: ' + esc(err?.message || ''), 'error', 6000);
  };
  S.unsubs.push(DB.watchProfile(user.uid, p => {
    S.profile = p;
    if (!p && !S.onboarding) onboarding();
    refresh();
  }, onErr));
  S.unsubs.push(DB.watchInvoices(user.uid, list => { S.invoices = list; refresh(); }, onErr));
}
function endSession() {
  S.unsubs.forEach(u => u && u()); S.unsubs = [];
  S.user = null; S.profile = undefined; S.invoices = [];
  $('#app').classList.add('hidden');
  $('#auth').classList.remove('hidden');
  $('.scene')?.classList.remove('go');
  $('#sheetRoot').innerHTML = ''; document.body.classList.remove('no-scroll');
}

function refresh() {
  if (S.profile === undefined) return;
  S.rows = computeAll(S.profile || {}, S.invoices);
  const urgent = S.rows.filter(r => r.status === 'overdue' || r.status === 'urgent').length;
  const b = $('#navBadge'); b.textContent = urgent; b.classList.toggle('hidden', !urgent);
  const due = CHECK_GROUPS.filter(g => ['overdue', 'urgent'].includes(groupState(g).status)).length + findings().length;
  const cb = $('#chkBadge'); cb.textContent = due; cb.classList.toggle('hidden', !due);
  render(false);
  if (XP && XP.update) XP.update(S.rows);
  maybeNotify(urgent);
}

const VIEWS = { home: renderHome, parts: renderParts, checks: renderChecks, guide: renderGuide, invoices: renderInvoices, settings: renderSettings };
let lastView = '', lastHash = '';
function render(animate = true) {
  const v = (location.hash.slice(1) || 'home').split('/')[0];
  const fn = VIEWS[v] || renderHome;
  const view = $('#view');
  const changed = v !== lastView || (v === 'guide' && location.hash !== lastHash);
  lastHash = location.hash;
  const scroll = window.scrollY;
  view.innerHTML = fn();
  view.classList.toggle('enter', changed && animate);
  hydrateIcons(view);
  bindView(v, view);
  $$('.nav-item').forEach(a => a.classList.toggle('active', a.dataset.view === v));
  afterRender(view, { changed: changed && animate, v });
  if (changed) { window.scrollTo(0, 0); lastView = v; animateNumbers(view); } else { $$('[data-count]', view).forEach(el => el.textContent = fmt(+el.dataset.count)); window.scrollTo(0, scroll); }
}
window.addEventListener('hashchange', () => render(true));

function skeleton() {
  return `<div class="page"><div class="sk sk-h"></div><div class="sk sk-hero"></div><div class="sk sk-card"></div><div class="sk sk-card"></div></div>`;
}

function animateNumbers(root) {
  $$('[data-count]', root).forEach(el => {
    const to = +el.dataset.count; if (reduceMotion || !to) { el.textContent = fmt(to); return; }
    const t0 = performance.now(), dur = 900;
    const step = t => { const k = Math.min(1, (t - t0) / dur); el.textContent = fmt(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}

// =====================================================================
// الرئيسية
// =====================================================================
function odometerHTML(km) {
  const s = String(Math.max(0, Math.round(km || 0))).padStart(6, '0');
  return `<div class="odo" dir="ltr" aria-label="${fmt(km)} كم">${[...s].map((d, i) =>
    `<span class="odo-d" style="--d:${d};--i:${i}"><span class="odo-col">${'0123456789'.split('').map(n => `<i>${n}</i>`).join('')}</span></span>`).join('')}</div>`;
}
function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'صباح الخير' : h < 18 ? 'مساء النور' : 'مساء الخير';
}
function rowCard(r, i = 0, compact = false) {
  const p = r.part;
  const pct = r.status === 'none' ? 0 : Math.round(Math.max(0, Math.min(1, 1 - r.ratio)) * 100);
  return `<button class="prow st-${r.status} ${compact ? 'compact' : ''}" data-part="${p.id}" style="--i:${i}">
    <span class="prow-ic${PART_PHOTOS[p.id] ? ' has-ph' : ''}">${PART_PHOTOS[p.id] ? `<img src="assets/parts/t/${PART_PHOTOS[p.id].f}.jpg" alt="" loading="lazy" decoding="async">` : icon(p.icon)}</span>
    <span class="prow-main">
      <span class="prow-top"><b>${esc(p.name)}</b><span class="pill st-${r.status}">${STATUS_LABEL[r.status]}</span></span>
      <span class="prow-sub">${KIND[p.kind]} · ${remainText(r)}</span>
      ${r.status === 'none' ? '' : `<span class="bar"><span style="--w:${pct}%"></span></span>`}
    </span>
    <span class="prow-go">${icon('chevronLeft')}</span>
  </button>`;
}

function renderHome() {
  const p = S.profile || {};
  const rows = S.rows;
  const urgent = rows.filter(r => r.status === 'overdue' || r.status === 'urgent').sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || a.ratio - b.ratio);
  const soon = rows.filter(r => r.status === 'soon').sort((a, b) => a.ratio - b.ratio);
  const tracked = rows.filter(r => r.status !== 'none');
  const health = tracked.length ? Math.round(tracked.filter(r => r.status === 'ok').length / tracked.length * 100) : 100;
  const year = new Date().getFullYear();
  const spentYear = bills().filter(i => (i.date || '').startsWith(year)).reduce((s, i) => s + (+i.total || 0), 0);
  const rate = Math.round(kmPerDay(p));
  const name = (S.user?.displayName || '').split(' ')[0];

  return `<div class="page home">
    <header class="topbar">
      <div>
        <p class="muted">${greeting()}${name ? `، ${esc(name)}` : ''}</p>
        <h1>${esc(p.carName || 'سيارتي')}</h1>
        <p class="sub">${esc(p.model || 'Hyundai Elantra')} ${esc(p.year || 2020)} · محرك ${esc(p.engine || '1.6')}</p>
      </div>
      <div class="top-actions">
        <button class="icon-btn snd-tgl" data-pref="sfx" role="switch" aria-label="أصوات الموقع" data-icon0="mute" data-icon1="volume">${icon(SFX.on ? 'volume' : 'mute')}</button>
        <a href="#settings" class="icon-btn mob-only" aria-label="الإعدادات">${icon('settings')}</a>
        <a href="#parts" class="icon-btn bell ${urgent.length ? 'ringing' : ''}" aria-label="التنبيهات">${icon('bell')}${urgent.length ? `<i>${urgent.length}</i>` : ''}</a>
      </div>
    </header>

    <div class="home-grid">
      <div class="col">
        <section class="hero">
          <div class="hero-bg" aria-hidden="true"><div class="hero-road"></div></div>
          <div class="hero-head"><span>${icon('gauge')} عداد السيارة</span><button class="chip-btn" id="updKm">${icon('edit')} تحديث</button></div>
          ${odometerHTML(p.currentKm)}
          <p class="hero-unit">كيلومتر · تقريباً ${fmt(rate)} كم باليوم</p>
          <div class="hero-stats">
            <div><b data-count="${health}">0</b><small>% صحة السيارة</small></div>
            <div><b data-count="${Math.round(spentYear)}">0</b><small>ر.س صرفت ${year}</small></div>
            <div><b data-count="${bills().length}">0</b><small>فاتورة</small></div>
          </div>
        </section>

        ${findingsBlock()}
        <section class="block urgent-block ${urgent.length ? 'has' : 'clear'}">
          <div class="block-head">
            <h2>${urgent.length ? `${icon('alert', 'blink')} يحتاج انتباهك الآن` : `${icon('shield')} كل شيء تمام`}</h2>
            ${urgent.length ? `<span class="count-badge">${urgent.length}</span>` : ''}
          </div>
          ${urgent.length ? `<div class="list">${urgent.slice(0, 6).map((r, i) => urgentCard(r, i)).join('')}</div>
            ${urgent.length > 6 ? `<a href="#parts" class="btn ghost block more-btn" data-urgent-all>عرض الكل (${urgent.length})</a>` : ''}
            ${!S.profile?.overrides?._base ? `<button class="btn soft block more-btn" data-allfixed>${icon('sparkles')} سويت صيانة شاملة؟ ابدأ كل شي من العداد الحين</button>` : ''}
            ${!S.invoices.length ? `<p class="note">${icon('info')}<span>الحسبة الحين من يوم استلامك للسيارة. إذا غيّرت قطع قبل، افتح القطعة واضغط "سجّلت" وحط العداد والتاريخ اللي تتذكره، وبتختفي من هنا.</span></p>` : ''}`
            : `<p class="muted">ما فيه قطعة متأخرة أو قريبة جداً. حدّث العداد أول بأول عشان تكون التنبيهات دقيقة.</p>`}
        </section>
        ${guideCard()}
      </div>

      <div class="col">
        ${nextCheckCard()}
        <section class="block car-stage">
          <div class="block-head"><h2>${icon('car')} استعرض سيارتك</h2><span class="bh-btns"><button class="btn soft sm" data-photos>${icon('camera')} صور</button><button class="btn primary sm xp-open" data-explore>${icon('refresh')} مجسم 360</button></span></div>
          <div class="stage3d" data-explore-stage>
            <div class="st-light"></div>
            <div class="st-carbox">
              <div class="st-floor"><i></i></div>
              <div class="st-shadow"></div>
              <div class="st-car" style="--hero:url('${new URL(heroSrc(), location.href).href}')"><img src="${heroSrc()}" alt="مجسم إلنترا 2020" decoding="async" fetchpriority="high"><span class="st-sweep"></span></div>
              ${HERO_SPOTS.map((sp, i) => { const st = areaStatuses(rows)[sp.area]; return `<button class="hotspot st-spot st-${st}" data-area="${sp.area}" style="left:${sp.x}%;top:${sp.y}%;--i:${i}" aria-label="${AREAS[sp.area].name}"><i></i><span>${icon(AREAS[sp.area].icon)}</span></button>`; }).join('')}
            </div>
            <button class="st-cta" data-explore>${icon('refresh')}<span>افتح المجسم 360</span></button>
          </div>
          <div class="area-chips">${Object.entries(AREAS).map(([k, a], i) => {
            const st = areaStatuses(rows)[k];
            return `<button class="area-chip st-${st}" data-area="${k}" style="--i:${i}">${icon(a.icon)}<span>${a.name}</span><i></i></button>`;
          }).join('')}</div>
        </section>

        ${soon.length ? `<section class="block">
          <div class="block-head"><h2>${icon('clock')} قريباً</h2><a href="#parts" class="link">الكل</a></div>
          <div class="list">${soon.slice(0, 5).map((r, i) => rowCard(r, i, true)).join('')}</div>
        </section>` : ''}

        <section class="block quick">
          <button class="quick-btn" data-act="newInv">${icon('receipt')}<span>فاتورة جديدة</span></button>
          <button class="quick-btn" data-act="scan">${icon('scan')}<span>مسح فاتورة</span></button>
          <button class="quick-btn" data-act="updKm">${icon('gauge')}<span>تحديث العداد</span></button>
        </section>
      </div>
    </div>
  </div>`;
}
function urgentCard(r, i) {
  const p = r.part;
  return `<div class="ucard st-${r.status}" style="--i:${i}">
    <button class="ucard-main" data-part="${p.id}">
      <span class="ucard-ic">${icon(p.icon)}<i class="ping"></i></span>
      <span><b>${esc(p.name)}</b><small>${remainText(r)}</small></span>
    </button>
    <button class="ucard-done" data-log="${p.id}" aria-label="سجلت ${KIND[p.kind]}">${icon('check')}<span>تم</span></button>
  </div>`;
}

// =====================================================================
// الصيانة (كل القطع)
// =====================================================================
function renderParts() {
  const counts = { all: S.rows.length };
  for (const r of S.rows) counts[r.status] = (counts[r.status] || 0) + 1;
  const q = S.q.trim().toLowerCase();
  const list = S.rows.filter(r => (S.filter === 'all' || r.status === S.filter || (S.filter === 'urgent+' && (r.status === 'urgent' || r.status === 'overdue'))) && (!q || r.part.name.toLowerCase().includes(q) || r.part.kw.some(k => k.includes(q))));
  const chips = [['all', 'الكل'], ['overdue', 'متأخر'], ['urgent', 'عاجل'], ['soon', 'قريب'], ['ok', 'سليم'], ['none', 'عند الحاجة']];
  let i = 0;
  const groups = Object.entries(AREAS).map(([k, a]) => {
    const rs = list.filter(r => r.part.area === k).sort((x, y) => STATUS_ORDER[x.status] - STATUS_ORDER[y.status] || x.ratio - y.ratio);
    if (!rs.length) return '';
    return `<section class="group">
      <h3 class="group-h">${icon(a.icon)}<span>${a.name}</span><small>${rs.length}</small></h3>
      <div class="list">${rs.map(r => rowCard(r, i++)).join('')}</div>
    </section>`;
  }).join('');
  return `<div class="page">
    <header class="page-head"><h1>الصيانة والقطع</h1><p class="muted">${PARTS.length} قطعة وخدمة لسيارتك، مرتبة حسب الأولوية</p></header>
    <div class="searchbar">${icon('search')}<input id="partSearch" type="search" placeholder="ابحث عن قطعة: زيت، فحمات، بطارية..." value="${esc(S.q)}"></div>
    <div class="chips" role="tablist">${chips.map(([k, l]) => `<button class="chip ${S.filter === k || (S.filter === 'urgent+' && k === 'urgent') ? 'active' : ''} st-${k}" data-filter="${k}">${l}<i>${counts[k] || 0}</i></button>`).join('')}</div>
    ${groups || `<div class="empty">${icon('search')}<p>ما فيه نتائج</p></div>`}
    <p class="legend muted small">${icon('info')} الأرقام الأساسية من دليل هيونداي الرسمي لمحرك 1.6 في الشرق الأوسط. القطع اللي ما لها رقم في الدليل معلّمة "تقدير"، وتقدر تعدل مدة أي قطعة من صفحتها.</p>
  </div>`;
}

function photoFigure(p) {
  const ph = PART_PHOTOS[p.id]; if (!ph) return '';
  return `<figure class="part-photo${ph.own ? ' own' : ''}"><img src="assets/parts/${ph.f}.jpg" alt="${esc(p.name)}" decoding="async">
    ${ph.own ? `<span class="pp-own">${icon('car')} من نفس موديل سيارتك</span>` : ''}
    <figcaption>${ph.cap ? `<b>${esc(ph.cap)}</b>` : ''}<a href="${ph.url}" target="_blank" rel="noopener">صورة: ${esc(ph.by)} · ${esc(ph.lic)}</a></figcaption></figure>`;
}
function partSheet(id) {
  const r = S.rows.find(x => x.part.id === id); if (!r) return;
  const p = r.part, iv = r.interval;
  const pct = r.status === 'none' ? 0 : Math.max(0, Math.min(1, 1 - r.ratio));
  const C = 2 * Math.PI * 52;
  const guess = p.guess || (p.guessS && S.profile?.severe !== false);
  openSheet(`
    <div class="psheet st-${r.status}">
      <div class="ps-head">
        <div class="ring" style="--p:${pct}">
          <svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" class="ring-bg"/><circle cx="60" cy="60" r="52" class="ring-fg" style="stroke-dasharray:${C};stroke-dashoffset:${C * (1 - pct)}"/></svg>
          <span>${icon(p.icon)}</span>
        </div>
        <div>
          <p class="muted small">${AREAS[p.area].name} · ${KIND[p.kind]}</p>
          <h2>${esc(p.name)}</h2>
          <span class="pill st-${r.status}">${STATUS_LABEL[r.status]}</span> ${guess ? '<span class="pill guess">تقدير</span>' : p.official ? '<span class="pill official">من دليل هيونداي</span>' : ''} ${iv.custom ? '<span class="pill custom">مدة مخصصة</span>' : ''}
        </div>
      </div>
      ${photoFigure(p)}
      <p class="ps-remain">${remainText(r)}${r.etaDays != null && r.etaDays > 0 && r.kmLeft != null ? `<small>متوقع خلال ${daysText(r.etaDays)} تقريباً حسب مشيك</small>` : ''}</p>

      <div class="kv">
        <div><span>${icon('history')} آخر ${KIND[p.kind]}</span><b>${r.last ? `${r.last.km != null ? fmt(r.last.km) + ' كم · ' : ''}${dateAr(r.last.date)}` : r.fromBase ? `${fmt(r.fromBase.km)} كم · ${dateAr(r.fromBase.date)}<small>من الصيانة الشاملة</small>` : `ما فيه سجل<small>محسوبة من استلام السيارة (${fmt(r.baseKm)} كم)</small>`}</b></div>
        <div><span>${icon('road')} الموعد الجاي</span><b>${r.dueKm ? fmt(r.dueKm) + ' كم' : ''}${r.dueKm && r.dueDate ? ' · ' : ''}${r.dueDate ? dateAr(r.dueDate) : ''}${!r.dueKm && !r.dueDate ? 'عند الحاجة' : ''}</b></div>
        <div><span>${icon('clock')} المدة</span><b>${intervalText(iv)} <button class="link-btn" id="editIv">${icon('edit')} تعديل</button></b></div>
      </div>

      ${p.note ? `<p class="note">${icon('info')}<span>${esc(p.note)}</span></p>` : ''}

      ${symptomsBlock(p.id)}

      <div class="src"><h4>المصادر</h4>${p.src.map(k => SOURCES[k].url ? `<a href="${SOURCES[k].url}" target="_blank" rel="noopener">${icon('file')}${SOURCES[k].label}</a>` : `<span>${icon('info')}${SOURCES[k].label}</span>`).join('')}</div>

      <div class="hist"><h4>السجل (${r.history.length})</h4>
        ${r.history.length ? r.history.map(h => `<button class="hist-row" data-inv="${h.invoiceId}"><span>${dateAr(h.date)}</span><span>${h.km != null ? fmt(h.km) + ' كم' : '—'}</span><b>${h.check ? (h.result === 'bad' ? '<span class="pill st-urgent">يحتاج تغيير</span>' : '<span class="pill st-ok">فحص تمام</span>') : money(h.price)}</b></button>`).join('') : '<p class="muted small">ما سجلت شيء لهذي القطعة للحين.</p>'}
      </div>

      <button class="btn primary block" id="logBtn">${icon('check')} سجّلت ${KIND[p.kind]} ${esc(p.name)}</button>
    </div>`, {
    onMount: (b, close) => {
      $('#logBtn', b).onclick = () => { close(); quickLog(id); };
      $('#editIv', b).onclick = () => { close(); editInterval(id); };
      $$('[data-inv]', b).forEach(x => x.onclick = () => { close(); invoiceSheet(x.dataset.inv); });
      bindPlay(b);
      $$('[data-gl-open]', b).forEach(x => x.onclick = () => { close(); setTimeout(() => lightSheet(x.dataset.glOpen), 250); });
      $$('[data-snd-open]', b).forEach(x => x.onclick = () => { SFX.stopDemo(); close(); setTimeout(() => soundSheet(x.dataset.sndOpen), 250); });
    }
  });
}

function areaSheet(area) {
  const a = AREAS[area];
  const rs = S.rows.filter(r => r.part.area === area).sort((x, y) => STATUS_ORDER[x.status] - STATUS_ORDER[y.status] || x.ratio - y.ratio);
  const st = areaStatuses(S.rows)[area];
  openSheet(`
    <div class="asheet">
      <div class="as-head st-${st}"><span class="as-ic">${icon(a.icon)}</span><div><h2>${a.name}</h2><p class="muted">${a.desc}</p></div></div>
      <div class="list">${rs.map((r, i) => rowCard(r, i)).join('')}</div>
    </div>`, {
    onMount: (b, close) => $$('[data-part]', b).forEach(x => x.onclick = () => { close(); setTimeout(() => partSheet(x.dataset.part), 200); })
  });
}

// تسجيل تغيير سريع لقطعة (ينشئ فاتورة صغيرة)
function quickLog(id) {
  const p = PART_BY_ID[id];
  const cur = S.profile?.currentKm || 0;
  openSheet(`
    <form class="form" id="qlog">
      <h2>${icon(p.icon)} تسجيل ${KIND[p.kind]}: ${esc(p.name)}</h2>
      <div class="grid2">
        <label class="lbl">التاريخ<input type="date" name="date" value="${toISO(new Date())}" required></label>
        <label class="lbl">العداد (كم)<input type="number" inputmode="numeric" name="km" value="${cur}" min="0" required></label>
        <label class="lbl">المبلغ (ر.س)<input type="number" inputmode="decimal" step="0.01" name="price" placeholder="اختياري" min="0"></label>
        <label class="lbl">المحل / الورشة<input type="text" name="shop" placeholder="اختياري"></label>
      </div>
      <label class="lbl">ملاحظات<input type="text" name="notes" placeholder="مثال: زيت 5W-30 فل سينثتك"></label>
      <button class="btn primary block" type="submit">${icon('check')} حفظ</button>
    </form>`, {
    onMount: (b, close) => {
      $('#qlog', b).onsubmit = async e => {
        e.preventDefault();
        const f = e.target, km = +f.km.value, price = +f.price.value || 0;
        const data = { shop: f.shop.value.trim() || '', date: f.date.value, km, items: [{ partId: id, desc: p.name, qty: 1, price }], vat: 0, total: price, notes: f.notes.value.trim(), source: 'quick' };
        await saveInvoice(null, data, close);
      };
    }
  });
}

function editInterval(id) {
  const p = PART_BY_ID[id];
  const r = S.rows.find(x => x.part.id === id);
  openSheet(`
    <form class="form" id="ivf">
      <h2>${icon('clock')} مدة ${esc(p.name)}</h2>
      <p class="muted small">الافتراضي: ${intervalText(intervalFor(p, { ...S.profile, overrides: {} }, r.history.length > 0))}. اترك الخانة فاضية إذا ما تبغى حد بالكيلو أو بالشهور.</p>
      <div class="grid2">
        <label class="lbl">كل كم كيلو<input type="number" name="km" min="0" step="500" value="${r.interval.km ?? ''}"></label>
        <label class="lbl">أو كل كم شهر<input type="number" name="months" min="0" step="1" value="${r.interval.months ?? ''}"></label>
      </div>
      <div class="row-btns"><button class="btn ghost" type="button" id="resetIv">الافتراضي</button><button class="btn primary" type="submit">حفظ</button></div>
    </form>`, {
    onMount: (b, close) => {
      const save = async ov => {
        const overrides = { ...(S.profile?.overrides || {}) };
        if (ov) overrides[id] = ov; else delete overrides[id];
        try { await DB.saveProfile(S.user.uid, { overrides }); toast('تم الحفظ', 'success'); close(); }
        catch (e) { toast('تعذر الحفظ: ' + esc(e.message), 'error'); }
      };
      $('#ivf', b).onsubmit = e => { e.preventDefault(); const f = e.target; save({ km: f.km.value ? +f.km.value : null, months: f.months.value ? +f.months.value : null }); };
      $('#resetIv', b).onclick = () => save(null);
    }
  });
}

// =====================================================================
// الفواتير
// =====================================================================
function renderInvoices() {
  const year = new Date().getFullYear();
  const total = bills().reduce((s, i) => s + (+i.total || 0), 0);
  const yearTotal = bills().filter(i => (i.date || '').startsWith(year)).reduce((s, i) => s + (+i.total || 0), 0);
  // الصرف حسب القسم
  const byArea = {};
  for (const inv of bills()) for (const it of inv.items || []) {
    const a = PART_BY_ID[it.partId]?.area || 'other';
    byArea[a] = (byArea[a] || 0) + (+it.price || 0) * (+it.qty || 1);
  }
  const maxA = Math.max(1, ...Object.values(byArea));
  const q = S.invQ.trim().toLowerCase();
  const list = bills().filter(i => !q || (i.shop || '').toLowerCase().includes(q) || (i.items || []).some(it => (it.desc || '').toLowerCase().includes(q) || (PART_BY_ID[it.partId]?.name || '').includes(q)));

  return `<div class="page">
    <header class="page-head row"><div><h1>الفواتير</h1><p class="muted">كل مصاريف سيارتك بقالب واحد مرتب</p></div>
      <button class="icon-btn" id="exportCsv" aria-label="تصدير">${icon('download')}</button></header>

    <section class="sum-cards">
      <div class="sum"><small>صرفت هذي السنة</small><b data-count="${Math.round(yearTotal)}">0</b><span>ر.س</span></div>
      <div class="sum"><small>الإجمالي من البداية</small><b data-count="${Math.round(total)}">0</b><span>ر.س</span></div>
    </section>

    <section class="inv-actions">
      <button class="btn primary" data-act="newInv">${icon('plus')} فاتورة جديدة</button>
      <button class="btn soft" data-act="scan">${icon('scan')} مسح فاتورة</button>
    </section>

    ${Object.keys(byArea).length ? `<section class="block"><div class="block-head"><h2>${icon('wallet')} وين راحت الفلوس</h2></div>
      <div class="bars">${Object.entries(byArea).sort((a, b) => b[1] - a[1]).map(([k, v], i) => `<div class="hbar" style="--i:${i}"><span>${AREAS[k]?.name || 'أخرى'}</span><div><i style="--w:${(v / maxA * 100).toFixed(1)}%"></i></div><b>${fmt(Math.round(v))}</b></div>`).join('')}</div></section>` : ''}

    <div class="searchbar">${icon('search')}<input id="invSearch" type="search" placeholder="ابحث في الفواتير" value="${esc(S.invQ)}"></div>
    <div class="list">${list.length ? list.map((inv, i) => invCard(inv, i)).join('') : `<div class="empty">${icon('receipt')}<p>ما فيه فواتير للحين</p><p class="muted small">أضف أول فاتورة أو صوّر فاتورة وخلّ الموقع يقرأها</p></div>`}</div>
  </div>`;
}
function invCard(inv, i) {
  const items = inv.items || [];
  return `<button class="inv" data-inv="${inv.id}" style="--i:${i}">
    <span class="inv-date"><b>${(inv.date || '').slice(8, 10)}</b><small>${inv.date ? parseDate(inv.date).toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { month: 'short' }) : ''}</small><small>${(inv.date || '').slice(0, 4)}</small></span>
    <span class="inv-main"><b>${esc(inv.shop || 'بدون اسم محل')}</b>
      <span class="tags">${items.slice(0, 3).map(it => `<i>${esc(PART_BY_ID[it.partId]?.name || it.desc || 'صنف')}</i>`).join('')}${items.length > 3 ? `<i>+${items.length - 3}</i>` : ''}</span>
      ${inv.km ? `<small class="muted">${fmt(inv.km)} كم</small>` : ''}</span>
    <span class="inv-total">${money(inv.total)}</span>
  </button>`;
}

function invoiceSheet(id) {
  const inv = S.invoices.find(x => x.id === id); if (!inv) return;
  if (inv.source === 'check') return checkRecordSheet(inv);
  const items = inv.items || [];
  const sub = items.reduce((s, it) => s + (+it.price || 0) * (+it.qty || 1), 0);
  openSheet(`
    <div class="invdoc">
      <div class="invdoc-head">
        <div><p class="muted small">فاتورة</p><h2>${esc(inv.shop || 'بدون اسم محل')}</h2></div>
        <span class="invdoc-logo">${icon('receipt')}</span>
      </div>
      <div class="invdoc-meta">
        <div><small>التاريخ</small><b>${dateAr(inv.date)}</b></div>
        <div><small>العداد</small><b>${inv.km ? fmt(inv.km) + ' كم' : '—'}</b></div>
        <div><small>الأصناف</small><b>${items.length}</b></div>
      </div>
      <table class="invdoc-table"><thead><tr><th>الصنف</th><th>الكمية</th><th>السعر</th></tr></thead><tbody>
        ${items.map(it => `<tr><td>${esc(it.desc || '')}${it.partId ? `<button class="tag-link" data-part="${it.partId}">${icon(PART_BY_ID[it.partId]?.icon || 'wrench')}${PART_BY_ID[it.partId]?.name || ''}</button>` : ''}</td><td>${it.qty || 1}</td><td>${fmt((+it.price || 0) * (+it.qty || 1))}</td></tr>`).join('')}
      </tbody></table>
      <div class="invdoc-tot">
        <div><span>المجموع</span><b>${fmt(sub)}</b></div>
        ${inv.vat ? `<div><span>الضريبة</span><b>${fmt(inv.vat)}</b></div>` : ''}
        <div class="grand"><span>الإجمالي</span><b>${money(inv.total)}</b></div>
      </div>
      ${inv.notes ? `<p class="note">${icon('info')}<span>${esc(inv.notes)}</span></p>` : ''}
      ${inv.rawText ? `<details class="raw"><summary>النص المقروء من الفاتورة</summary><pre>${esc(inv.rawText)}</pre></details>` : ''}
      <div class="row-btns"><button class="btn ghost danger-text" id="delInv">${icon('trash')} حذف</button><button class="btn primary" id="editInv">${icon('edit')} تعديل</button></div>
    </div>`, {
    wide: true,
    onMount: (b, close) => {
      $('#editInv', b).onclick = () => { close(); invoiceEditor(inv); };
      $('#delInv', b).onclick = async () => {
        if (!(await confirmSheet('حذف الفاتورة؟', 'بيتم حذف الفاتورة وسجل القطع المرتبط فيها.', 'حذف'))) return;
        try { await DB.deleteInvoice(S.user.uid, id); close(); toast('تم الحذف', 'success'); } catch (e) { toast('تعذر الحذف: ' + esc(e.message), 'error'); }
      };
      $$('[data-part]', b).forEach(x => x.onclick = () => { close(); setTimeout(() => partSheet(x.dataset.part), 200); });
    }
  });
}

function partOptions(sel) {
  return `<option value="">بدون ربط بقطعة</option>` + Object.entries(AREAS).map(([k, a]) =>
    `<optgroup label="${a.name}">${PARTS.filter(p => p.area === k).map(p => `<option value="${p.id}" ${p.id === sel ? 'selected' : ''}>${p.name}</option>`).join('')}</optgroup>`).join('');
}
function itemRow(it = {}) {
  return `<div class="item-row">
    <select name="partId" aria-label="القطعة">${partOptions(it.partId)}</select>
    <input name="desc" type="text" placeholder="الوصف" value="${esc(it.desc || '')}">
    <input name="qty" type="number" inputmode="numeric" min="1" step="1" value="${it.qty || 1}" aria-label="الكمية">
    <input name="price" type="number" inputmode="decimal" min="0" step="0.01" placeholder="السعر" value="${it.price ?? ''}" aria-label="السعر">
    <button type="button" class="icon-btn rm" aria-label="حذف الصنف">${icon('x')}</button>
  </div>`;
}

function invoiceEditor(inv = null, opts = {}) {
  const d = inv || { date: toISO(new Date()), km: S.profile?.currentKm || '', items: [{}], shop: '', vat: '', total: '', notes: '' };
  openSheet(`
    <form class="form inv-editor" id="invf" novalidate>
      <h2>${icon('receipt')} ${inv?.id ? 'تعديل فاتورة' : 'فاتورة جديدة'}</h2>

      <div class="scanbox" id="scanbox">
        <input type="file" id="scanFile" accept="image/*" capture="environment" hidden>
        <input type="file" id="scanFile2" accept="image/*" hidden>
        <div class="scan-ill">${icon('scan')}<span class="scan-line"></span></div>
        <div class="scan-txt"><b>اقرأ الفاتورة تلقائياً</b><small>صوّر الفاتورة أو ارفع صورتها، والموقع يعبي القالب بدالك وتراجعه قبل الحفظ</small></div>
        <div class="scan-btns">
          <button type="button" class="btn soft sm" id="camBtn">${icon('camera')} تصوير</button>
          <button type="button" class="btn soft sm" id="upBtn">${icon('upload')} رفع صورة</button>
          <button type="button" class="btn ghost sm" id="pasteBtn">${icon('copy')} لصق نص</button>
        </div>
        <div class="scan-progress hidden"><div class="sp-bar"><i></i></div><small>جاري القراءة...</small></div>
      </div>
      <div class="paste hidden"><textarea id="pasteTxt" rows="5" placeholder="الصق نص الفاتورة هنا"></textarea><button type="button" class="btn soft sm" id="parseBtn">${icon('sparkles')} حلّل النص</button></div>

      <div class="grid2">
        <label class="lbl">المحل / الورشة<input name="shop" type="text" value="${esc(d.shop || '')}" placeholder="مثال: قطع غيار الأمين"></label>
        <label class="lbl">التاريخ<input name="date" type="date" value="${esc(d.date || '')}" required></label>
        <label class="lbl">العداد وقت التغيير (كم)<input name="km" type="number" inputmode="numeric" min="0" value="${d.km ?? ''}"></label>
        <label class="lbl">الضريبة (ر.س)<input name="vat" type="number" inputmode="decimal" min="0" step="0.01" value="${d.vat || ''}" placeholder="اختياري"></label>
      </div>

      <div class="items-head"><h4>الأصناف</h4><small class="muted">اربط كل صنف بالقطعة عشان يتحدث موعدها</small></div>
      <div class="items" id="items">${(d.items?.length ? d.items : [{}]).map(itemRow).join('')}</div>
      <button type="button" class="btn ghost sm" id="addItem">${icon('plus')} صنف</button>

      <div class="total-box"><span>الإجمالي</span><input name="total" type="number" inputmode="decimal" min="0" step="0.01" value="${d.total ?? ''}" placeholder="0"><small>ر.س</small></div>
      <label class="lbl">ملاحظات<textarea name="notes" rows="2">${esc(d.notes || '')}</textarea></label>
      <input type="hidden" name="rawText" value="${esc(d.rawText || '')}">
      <button class="btn primary block" type="submit">${icon('check')} حفظ الفاتورة</button>
    </form>`, {
    wide: true,
    onMount: (b, close) => {
      const f = $('#invf', b), items = $('#items', b);
      let totalTouched = !!(inv && inv.total);
      const recalc = () => {
        if (totalTouched) return;
        const sum = $$('.item-row', items).reduce((s, r) => s + (+r.querySelector('[name=price]').value || 0) * (+r.querySelector('[name=qty]').value || 1), 0);
        f.total.value = sum ? +(sum + (+f.vat.value || 0)).toFixed(2) : '';
      };
      const bindRows = () => $$('.item-row', items).forEach(r => {
        r.querySelector('.rm').onclick = () => { if ($$('.item-row', items).length > 1) r.remove(); else r.querySelectorAll('input').forEach(i => i.value = i.name === 'qty' ? 1 : ''); recalc(); };
        r.querySelector('select').onchange = e => { const di = r.querySelector('[name=desc]'); if (!di.value && e.target.value) di.value = PART_BY_ID[e.target.value].name; };
      });
      bindRows();
      items.addEventListener('input', recalc);
      f.vat.addEventListener('input', recalc);
      f.total.addEventListener('input', () => totalTouched = !!f.total.value);
      $('#addItem', b).onclick = () => { items.insertAdjacentHTML('beforeend', itemRow()); bindRows(); items.lastElementChild.querySelector('select').focus(); };

      const fill = (parsed, raw) => {
        if (parsed.shop && !f.shop.value) f.shop.value = parsed.shop;
        if (parsed.date) f.date.value = parsed.date;
        if (parsed.km) f.km.value = parsed.km;
        if (parsed.vat) f.vat.value = parsed.vat;
        if (parsed.items.length) { items.innerHTML = parsed.items.map(itemRow).join(''); bindRows(); }
        if (parsed.total != null) { f.total.value = parsed.total; totalTouched = true; }
        f.rawText.value = (raw || '').slice(0, 20000);
        b.querySelectorAll('.item-row, .grid2 input').forEach((el, i) => { el.classList.remove('filled'); void el.offsetWidth; el.style.setProperty('--i', i); el.classList.add('filled'); });
        const matched = parsed.items.filter(i => i.partId).length;
        toast(parsed.items.length ? `قرأت ${parsed.items.length} صنف وربطت ${matched} بقطع. راجعها قبل الحفظ` : 'قرأت النص لكن ما لقيت أصناف واضحة. عبّها يدوي أو جرب صورة أوضح', parsed.items.length ? 'success' : 'info', 5000);
      };
      const runOCR = async file => {
        if (!file) return;
        const box = $('#scanbox', b), prog = $('.scan-progress', b);
        box.classList.add('scanning'); prog.classList.remove('hidden');
        try {
          const text = await readImage(file, (k, label) => { prog.querySelector('i').style.width = `${Math.round(k * 100)}%`; prog.querySelector('small').textContent = `${label}... ${Math.round(k * 100)}%`; });
          fill(parseInvoiceText(text), text);
        } catch (e) { console.error(e); toast(esc(e.message || 'تعذرت القراءة'), 'error'); }
        finally { box.classList.remove('scanning'); prog.classList.add('hidden'); }
      };
      $('#camBtn', b).onclick = () => $('#scanFile', b).click();
      $('#upBtn', b).onclick = () => $('#scanFile2', b).click();
      $('#scanFile', b).onchange = e => runOCR(e.target.files[0]);
      $('#scanFile2', b).onchange = e => runOCR(e.target.files[0]);
      $('#pasteBtn', b).onclick = () => { $('.paste', b).classList.toggle('hidden'); $('#pasteTxt', b).focus(); };
      $('#parseBtn', b).onclick = () => { const t = $('#pasteTxt', b).value; if (t.trim()) fill(parseInvoiceText(t), t); };
      if (opts.scan) setTimeout(() => $('#scanFile2', b).click(), 350);

      f.onsubmit = async e => {
        e.preventDefault();
        if (!f.date.value) { f.date.focus(); return toast('حدد تاريخ الفاتورة', 'error'); }
        const km = f.km.value ? +normalizeDigits(f.km.value) : null;
        const its = $$('.item-row', items).map(r => ({
          partId: r.querySelector('select').value || '',
          desc: r.querySelector('[name=desc]').value.trim(),
          qty: +r.querySelector('[name=qty]').value || 1,
          price: +r.querySelector('[name=price]').value || 0
        })).filter(it => it.partId || it.desc || it.price);
        if (!its.length) return toast('أضف صنف واحد على الأقل', 'error');
        const total = f.total.value !== '' ? +f.total.value : its.reduce((s, it) => s + it.price * it.qty, 0) + (+f.vat.value || 0);
        const data = { shop: f.shop.value.trim(), date: f.date.value, km, items: its, vat: +f.vat.value || 0, total, notes: f.notes.value.trim(), rawText: f.rawText.value || '' };
        await saveInvoice(inv?.id || null, data, close);
      };
    }
  });
}

async function saveInvoice(id, data, close) {
  try {
    if (id) await DB.updateInvoice(S.user.uid, id, data); else await DB.addInvoice(S.user.uid, data);
    // لو العداد في الفاتورة أكبر من الحالي نحدثه
    if (data.km && data.km > (S.profile?.currentKm || 0)) await setKm(data.km, data.date, true);
    close(); toast('تم الحفظ', 'success');
    celebrate();
  } catch (e) { console.error(e); toast('تعذر الحفظ: ' + esc(e.message), 'error'); }
}

function exportCSV() {
  const rows = [['التاريخ', 'المحل', 'العداد', 'القطعة', 'الوصف', 'الكمية', 'السعر', 'إجمالي الفاتورة']];
  for (const inv of bills()) for (const it of inv.items || []) rows.push([inv.date, inv.shop, inv.km ?? '', PART_BY_ID[it.partId]?.name || '', it.desc, it.qty, it.price, inv.total]);
  const csv = '﻿' + rows.map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  download(`sayarati-invoices-${toISO(new Date())}.csv`, csv, 'text/csv');
}
function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// =====================================================================
// العداد
// =====================================================================
async function setKm(km, date = toISO(new Date()), silent = false) {
  const log = (S.profile?.kmLog || []).filter(x => x.date !== date);
  log.push({ km, date });
  log.sort((a, b) => a.date.localeCompare(b.date));
  await DB.saveProfile(S.user.uid, { currentKm: km, kmLog: log.slice(-40) });
  if (!silent) toast('تم تحديث العداد', 'success');
}
function kmSheet() {
  const cur = S.profile?.currentKm || 0;
  openSheet(`
    <form class="form" id="kmf">
      <h2>${icon('gauge')} تحديث العداد</h2>
      <p class="muted">اكتب الرقم اللي في عداد السيارة الحين. كل ما حدّثته أول بأول صارت التنبيهات أدق.</p>
      <div class="km-input"><input name="km" type="number" inputmode="numeric" min="0" value="${cur}" required dir="ltr"><span>كم</span></div>
      <div class="km-quick">${[50, 100, 500, 1000].map(n => `<button type="button" class="chip" data-add="${n}">+${fmt(n)}</button>`).join('')}</div>
      <button class="btn primary block" type="submit">${icon('check')} حفظ</button>
    </form>`, {
    onMount: (b, close) => {
      const f = $('#kmf', b);
      f.km.focus(); f.km.select();
      $$('[data-add]', b).forEach(x => x.onclick = () => f.km.value = (+f.km.value || 0) + +x.dataset.add);
      f.onsubmit = async e => {
        e.preventDefault();
        const km = +normalizeDigits(f.km.value);
        if (isNaN(km) || km < 0) return toast('رقم غير صحيح', 'error');
        if (km < cur && !(await confirmSheet('الرقم أقل من السابق', `العداد المسجل ${fmt(cur)} كم. متأكد تبغى تحطه ${fmt(km)}؟`, 'نعم', false))) return;
        try { await setKm(km); close(); } catch (err) { toast('تعذر الحفظ: ' + esc(err.message), 'error'); }
      };
    }
  });
}

// =====================================================================
// الإعداد الأول + الإعدادات
// =====================================================================
function carFields(p = {}) {
  return `
    <div class="grid2">
      <label class="lbl">اسم السيارة<input name="carName" type="text" value="${esc(p.carName || 'إلنترا')}" required></label>
      <label class="lbl">الموديل<input name="model" type="text" value="${esc(p.model || 'Hyundai Elantra')}"></label>
      <label class="lbl">سنة الصنع<input name="year" type="number" value="${esc(p.year || 2020)}" min="1990" max="2100"></label>
      <label class="lbl">المحرك<select name="engine">${['1.6', '2.0'].map(e => `<option ${String(p.engine || '1.6') === e ? 'selected' : ''} value="${e}">${e} لتر</option>`).join('')}</select></label>
      <label class="lbl">رقم اللوحة<input name="plate" type="text" value="${esc(p.plate || '')}" placeholder="اختياري"></label>
      <label class="lbl">تاريخ استلام السيارة<input name="startDate" type="date" value="${esc(p.startDate || '')}" required></label>
      <label class="lbl">العداد وقت الاستلام (كم)<input name="startKm" type="number" inputmode="numeric" min="0" value="${p.startKm ?? 0}"></label>
      <label class="lbl">العداد الحين (كم)<input name="currentKm" type="number" inputmode="numeric" min="0" value="${p.currentKm ?? ''}" required></label>
    </div>
    <label class="switch-row"><input type="checkbox" name="severe" ${p.severe !== false ? 'checked' : ''}><span class="switch"></span>
      <span><b>قيادة شاقة (حر، غبار، زحمة)</b><small>هيونداي تعتبر أجواء الخليج ظروف شاقة، فتقصر مدة الزيت والفلاتر وزيت القير. ننصح تخليه مفعّل.</small></span></label>`;
}
function readCarForm(f) {
  return {
    carName: f.carName.value.trim() || 'إلنترا', model: f.model.value.trim(), year: +f.year.value || 2020, engine: f.engine.value,
    plate: f.plate.value.trim(), startDate: f.startDate.value, startKm: +f.startKm.value || 0, currentKm: +f.currentKm.value || 0, severe: f.severe.checked
  };
}
function onboarding() {
  S.onboarding = true;
  openSheet(`
    <form class="form onboard" id="obf">
      <div class="ob-hero">${carSVG()}</div>
      <h2>هلا فيك! خلنا نتعرف على سيارتك</h2>
      <p class="muted">هذي المعلومات نحسب منها مواعيد كل قطعة. تقدر تعدلها بعدين من الإعدادات.</p>
      ${carFields({})}
      <label class="switch-row"><input type="checkbox" name="allFixed"><span class="switch"></span>
        <span><b>سويت صيانة شاملة وكل شي تم إصلاحه</b><small>كل القطع تبدأ عدّها من العداد الحين ومن اليوم.</small></span></label>
      <p class="muted small">${icon('info')} إذا غيّرت قطع معينة قبل، سجّلها بعدين من صفحة كل قطعة عشان تنحسب صح.</p>
      <button class="btn primary block" type="submit">${icon('check')} يلا نبدأ</button>
    </form>`, {
    dismissable: false,
    onMount: (b, close) => {
      const f = $('#obf', b);
      f.startDate.value = '2020-01-01';
      f.onsubmit = async e => {
        e.preventDefault();
        const d = readCarForm(f);
        if (!d.startDate || !f.currentKm.value) return toast('عبّ تاريخ الاستلام والعداد الحين', 'error');
        if (d.currentKm < d.startKm) return toast('العداد الحين لازم يكون أكبر من عداد الاستلام', 'error');
        try {
          await DB.saveProfile(S.user.uid, { ...d, kmLog: [{ km: d.startKm, date: d.startDate }, { km: d.currentKm, date: toISO(new Date()) }], overrides: f.allFixed.checked ? { _base: { km: d.currentKm, date: toISO(new Date()) } } : {}, createdAt: new Date().toISOString() });
          close(); S.onboarding = false; celebrate();
        } catch (err) { toast('تعذر الحفظ: ' + esc(err.message), 'error', 7000); }
      };
    }
  });
}

function renderSettings() {
  const p = S.profile || {};
  const notif = 'Notification' in window ? Notification.permission : 'unsupported';
  return `<div class="page">
    <header class="page-head"><h1>الإعدادات</h1><p class="muted">${esc(S.user?.email || '')}</p></header>
    <section class="block base-block">
      <div class="block-head"><h2>${icon('sparkles')} صيانة شاملة</h2></div>
      ${p.overrides?._base ? `<p class="note ok-note">${icon('checkCircle')}<span>كل القطع محسوبة من الصيانة الشاملة عند <b>${fmt(p.overrides._base.km)} كم</b> بتاريخ <b>${dateAr(p.overrides._base.date)}</b>. أي شي تسجله بعدها ينحسب عادي.</span></p>`
        : `<p class="muted small">إذا سويت صيانة لكل السيارة وكل شي تم إصلاحه، اضغط هنا وكل القطع والفحوصات تبدأ عدّها من العداد الحين.</p>`}
      <div class="row-btns start">
        <button class="btn primary" id="allFixed">${icon('check')} ${p.overrides?._base ? 'تحديث الصيانة الشاملة' : 'كل شي تم إصلاحه، ابدأ من العداد الحين'}</button>
        ${p.overrides?._base ? `<button class="btn ghost" id="undoBase">${icon('refresh')} إلغاءها</button>` : ''}
      </div>
    </section>

    <form class="block form" id="carf">
      <div class="block-head"><h2>${icon('car')} بيانات السيارة</h2></div>
      ${carFields(p)}
      <button class="btn primary" type="submit">${icon('check')} حفظ</button>
    </form>

    <section class="block fx-block">
      <div class="block-head"><h2>${icon('sparkles')} الصوت والحركة</h2></div>
      <div class="sw-list">
        <div class="sw-row"><span class="sw-ic">${icon('volume')}</span><span class="sw-txt"><b>أصوات الموقع</b><small>نقرات ونغمات خفيفة مع كل ضغطة وتنقل ونجاح</small></span><button class="sw" data-pref="sfx" role="switch" aria-label="أصوات الموقع"><i></i></button></div>
        <div class="sw-row"><span class="sw-ic">${icon('vibrate')}</span><span class="sw-txt"><b>الاهتزاز</b><small>نقرة اهتزاز خفيفة بالجوال مع الأزرار (آيفون iOS 18 وأحدث)</small></span><button class="sw" data-pref="hap" role="switch" aria-label="الاهتزاز"><i></i></button></div>
        <div class="sw-row"><span class="sw-ic">${icon('sparkles')}</span><span class="sw-txt"><b>الحركة الكاملة</b><small>طفّيها لو تبي الموقع هادي وبدون مؤثرات كثيرة</small></span><button class="sw" data-pref="motion" role="switch" aria-label="الحركة الكاملة"><i></i></button></div>
      </div>
      <button class="btn soft" data-fx-try>${icon('play')} جرّب المؤثرات</button>
      <p class="muted small">حركات سريعة: اسحب الرئيسية لتحت عشان تحدّث الحسابات، واسحب يمين أو يسار عشان تنتقل بين الأقسام، واسحب أي نافذة لتحت عشان تقفلها.</p>
    </section>

    <section class="block">
      <div class="block-head"><h2>${icon('bell')} التنبيهات</h2></div>
      <p class="muted small">الموقع ينبهك داخل الصفحة دائماً. تقدر كمان تفعّل تنبيه المتصفح، ويطلع لك مرة باليوم لما تفتح الموقع ويكون فيه قطع عاجلة.</p>
      <button class="btn soft" id="notifBtn" ${notif === 'unsupported' || notif === 'granted' ? 'disabled' : ''}>${icon('bell')} ${notif === 'granted' ? 'التنبيهات مفعّلة' : notif === 'denied' ? 'التنبيهات مرفوضة من المتصفح' : notif === 'unsupported' ? 'المتصفح ما يدعم التنبيهات' : 'تفعيل تنبيهات المتصفح'}</button>
    </section>

    <section class="block">
      <div class="block-head"><h2>${icon('download')} نسخة احتياطية</h2></div>
      <div class="row-btns start">
        <button class="btn soft" id="backup">${icon('download')} تنزيل نسخة JSON</button>
        <button class="btn soft" id="exportCsv">${icon('file')} تصدير الفواتير CSV</button>
        ${Object.keys(p.overrides || {}).filter(k => k !== '_base').length ? `<button class="btn ghost" id="resetOv">${icon('refresh')} إرجاع كل المدد للافتراضي</button>` : ''}
      </div>
    </section>

    <section class="block">
      <div class="block-head"><h2>${icon('file')} مصادر جدول الصيانة</h2></div>
      <div class="src">${Object.values(SOURCES).map(s => s.url ? `<a href="${s.url}" target="_blank" rel="noopener">${icon('file')}${s.label}</a>` : `<span>${icon('info')}${s.label}</span>`).join('')}</div>
      <p class="muted small">ملاحظة: الجدول مأخوذ من دليل هيونداي الرسمي المنشور أونلاين (نسخة المناطق العامة)، من صفوف محرك 1.6 D-CVVT للشرق الأوسط، وهو نفس عائلة محرك Gamma 1.6 اللي في إلنترا 2020. إذا عندك الدليل الورقي وفيه رقم مختلف، عدّل المدة من صفحة القطعة.</p>
    </section>

    <button class="btn ghost block danger-text" id="logout">${icon('logout')} تسجيل الخروج</button>
    <p class="muted small center">سيارتي · نسخة 11</p>
  </div>`;
}

// =====================================================================
// الفحوصات
// =====================================================================
const checkRecords = () => S.invoices.filter(i => i.source === 'check');
function lastGroupCheck(gid) { return checkRecords().filter(r => r.groupId === gid).sort((a, b) => (b.date || '').localeCompare(a.date || ''))[0]; }

function groupState(g) {
  const last = lastGroupCheck(g.id);
  if (g.onDemand) return { status: 'none', text: 'متى ما بتسافر', last };
  if (g.season) {
    const now = new Date(); const y = now.getFullYear();
    const doneThisYear = last && last.date >= `${y}-03-01`;
    if (doneThisYear) return { status: 'ok', text: `تم فحصها ${dateAr(last.date)}. الجاي أبريل ${y + 1}`, last, eta: null };
    const start = new Date(y, 3, 1), end = new Date(y, 4, 31), autumn = new Date(y, 8, 30);
    if (now > autumn) return { status: 'ok', text: `الموعد الجاي أبريل ${y + 1}`, last };
    if (now > end) return { status: 'overdue', text: 'فات موعدها، الصيف بدأ. سوّها الحين', last };
    const days = Math.round((start - now) / 86400000);
    if (days <= 0) return { status: 'urgent', text: 'وقتها الحين، قبل يشتد الحر', last, eta: 0 };
    return { status: days <= 30 ? 'soon' : 'ok', text: `باقي ${daysText(days)} (أبريل)`, last, eta: days };
  }
  const rows = g.items.map(id => S.rows.find(r => r.part.id === id)).filter(r => r && r.status !== 'none');
  if (!rows.length) return { status: 'none', text: '', last };
  const worst = rows.reduce((w, r) => STATUS_ORDER[r.status] < STATUS_ORDER[w.status] ? r : w, rows[0]);
  const soonest = rows.slice().sort((a, b) => a.ratio - b.ratio)[0];
  const due = rows.filter(r => r.status === 'overdue' || r.status === 'urgent').length;
  return { status: worst.status, text: remainText(soonest), last, due, row: soonest, eta: soonest.etaDays };
}

// صيانة شاملة: كل القطع تبدأ من عداد وتاريخ واحد
function baseSheet() {
  const cur = S.profile?.currentKm || 0;
  openSheet(`<form class="form" id="basef">
      <h2>${icon('sparkles')} كل شي تم إصلاحه</h2>
      <p class="muted">كل القطع والفحوصات بتبدأ عدّها من هنا، والتنبيهات الحمرا القديمة تختفي. فواتيرك وسجلك ما ينحذف منه شي.</p>
      <div class="grid2">
        <label class="lbl">العداد وقت الصيانة (كم)<input type="number" inputmode="numeric" name="km" value="${cur}" min="0" required></label>
        <label class="lbl">التاريخ<input type="date" name="date" value="${toISO(new Date())}" required></label>
      </div>
      <button class="btn primary block" type="submit">${icon('check')} اعتمد</button>
    </form>`, {
    onMount: (b, close) => {
      $('#basef', b).onsubmit = async e => {
        e.preventDefault();
        const km = +e.target.km.value || 0, date = e.target.date.value;
        const o = { ...(S.profile?.overrides || {}), _base: { km, date } };
        const upd = { overrides: o };
        if (km > (S.profile?.currentKm || 0)) { upd.currentKm = km; upd.kmLog = [...(S.profile?.kmLog || []), { km, date }].slice(-40); }
        try { await DB.saveProfile(S.user.uid, upd); close(); toast('تم. كل القطع تبدأ من ' + fmt(km) + ' كم', 'success'); celebrate(); }
        catch (err) { toast('تعذر الحفظ: ' + esc(err.message), 'error', 7000); }
      };
    }
  });
}

// ملاحظات الفحص اللي تحتاج تغيير وما انحلت
function findings() {
  const out = [];
  const bd = S.profile?.overrides?._base?.date || '';
  for (const rec of checkRecords()) if (!bd || (rec.date || '') >= bd) (rec.items || []).forEach((it, idx) => {
    if (it.result === 'bad' && !it.fixed) out.push({ rec, it, idx, part: PART_BY_ID[it.partId] });
  });
  return out.sort((a, b) => (b.rec.date || '').localeCompare(a.rec.date || ''));
}
function findingsBlock() {
  const f = findings(); if (!f.length) return '';
  return `<section class="block findings">
    <div class="block-head"><h2>${icon('alert', 'blink')} طلع في الفحص يحتاج تغيير</h2><span class="count-badge">${f.length}</span></div>
    <div class="list">${f.map((x, i) => `<div class="ucard st-urgent" style="--i:${i}">
      <button class="ucard-main" data-part="${x.it.partId}"><span class="ucard-ic">${icon(x.part?.icon || 'wrench')}<i class="ping"></i></span>
        <span><b>${esc(x.part?.name || x.it.desc)}</b><small>${esc(x.it.note || 'يحتاج تغيير أو إصلاح')} · ${dateAr(x.rec.date)}</small></span></button>
      <button class="ucard-done" data-fix="${x.rec.id}" data-idx="${x.idx}">${icon('check')}<span>انصلح</span></button>
    </div>`).join('')}</div>
  </section>`;
}
async function resolveFinding(recId, idx) {
  const rec = S.invoices.find(i => i.id === recId); if (!rec) return;
  const it = rec.items[idx]; const p = PART_BY_ID[it.partId];
  const items = rec.items.map((x, i) => i === idx ? { ...x, fixed: true } : x);
  try {
    await DB.updateInvoice(S.user.uid, recId, { items });
    toast('تمام، انحذفت من القائمة', 'success');
    if (p && p.kind !== 'inspect') setTimeout(() => quickLog(p.id), 300);
  } catch (e) { toast('تعذر الحفظ: ' + esc(e.message), 'error'); }
}

function nextCheckCard() {
  const gs = CHECK_GROUPS.filter(g => !g.onDemand).map(g => ({ g, st: groupState(g) })).filter(x => x.st.status !== 'none');
  if (!gs.length) return '';
  gs.sort((a, b) => STATUS_ORDER[a.st.status] - STATUS_ORDER[b.st.status] || (a.st.eta ?? 9999) - (b.st.eta ?? 9999));
  const { g, st } = gs[0];
  return `<section class="block next-check st-${st.status}">
    <div class="nc-ic">${icon(g.icon)}</div>
    <div class="nc-main"><small>${st.status === 'ok' ? 'الفحص الجاي' : st.status === 'soon' ? 'قرب موعد الفحص' : 'وقت الفحص'}</small><b>${g.name}</b><span>${st.text}</span></div>
    <button class="btn ${st.status === 'ok' ? 'soft' : 'primary'} sm" data-check="${g.id}">${icon('shield')} ابدأ</button>
  </section>`;
}

function renderChecks() {
  const f = findings();
  const states = CHECK_GROUPS.map(g => ({ g, st: groupState(g) }));
  const recs = checkRecords().slice(0, 10);
  return `<div class="page">
    <header class="page-head"><h1>الفحوصات</h1><p class="muted">فحوصات دورية تكشف أي شيء قبل يكبر، عشان السيارة تعيش أطول عمر ممكن</p></header>
    ${f.length ? findingsBlock() : ''}
    <div class="check-grid">${states.map(({ g, st }, i) => `
      <button class="cgroup st-${st.status}" data-group="${g.id}" style="--i:${i}">
        <span class="cg-top"><span class="cg-ic">${icon(g.icon)}</span>${st.status !== 'none' ? `<span class="pill st-${st.status}">${STATUS_LABEL[st.status]}</span>` : '<span class="pill st-none">عند الحاجة</span>'}</span>
        <b>${g.name}</b>
        <small class="muted">${g.items.length} فحص · ${g.who}</small>
        <span class="cg-when">${icon('clock')}${st.text || ''}</span>
        ${st.last ? `<small class="muted">آخر مرة: ${dateAr(st.last.date)}</small>` : '<small class="muted">ما سجلت هذا الفحص للحين</small>'}
      </button>`).join('')}</div>
    <section class="block">
      <div class="block-head"><h2>${icon('history')} سجل الفحوصات</h2></div>
      ${recs.length ? `<div class="list">${recs.map((r, i) => {
        const bad = (r.items || []).filter(x => x.result === 'bad').length;
        return `<button class="inv" data-checkrec="${r.id}" style="--i:${i}">
          <span class="inv-date"><b>${(r.date || '').slice(8, 10)}</b><small>${r.date ? parseDate(r.date).toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { month: 'short' }) : ''}</small><small>${(r.date || '').slice(0, 4)}</small></span>
          <span class="inv-main"><b>${esc(GROUP_BY_ID[r.groupId]?.name || 'فحص')}</b><small class="muted">${(r.items || []).length} بند${r.km ? ` · ${fmt(r.km)} كم` : ''}</small></span>
          <span>${bad ? `<span class="pill st-urgent">${bad} يحتاج</span>` : '<span class="pill st-ok">كله تمام</span>'}</span>
        </button>`; }).join('')}</div>` : '<p class="muted small">أول ما تسوي فحص وتسجله يطلع هنا.</p>'}
    </section>
  </div>`;
}

function groupSheet(gid) {
  const g = GROUP_BY_ID[gid]; const st = groupState(g);
  openSheet(`
    <div class="asheet">
      <div class="as-head st-${st.status}"><span class="as-ic">${icon(g.icon)}</span><div><h2>${g.name}</h2><p class="muted">${g.desc}</p></div></div>
      <p class="ps-remain">${st.text || ''}</p>
      <div class="list">${g.items.map((id, i) => { const r = S.rows.find(x => x.part.id === id); return r ? rowCard(r, i, true) : ''; }).join('')}</div>
      <button class="btn primary block" id="startCheck">${icon('shield')} ابدأ الفحص وسجّله</button>
    </div>`, {
    onMount: (b, close) => {
      $('#startCheck', b).onclick = () => { close(); setTimeout(() => checkSheet(gid), 250); };
      $$('[data-part]', b).forEach(x => x.onclick = () => { close(); setTimeout(() => partSheet(x.dataset.part), 200); });
    }
  });
}

function checkSheet(gid) {
  const g = GROUP_BY_ID[gid];
  openSheet(`
    <form class="form" id="chkf">
      <h2>${icon(g.icon)} ${g.name}</h2>
      <p class="muted small">أشّر على كل بند: تمام، أو يحتاج تغيير. اللي يحتاج تغيير يطلع لك في الرئيسية لين تصلحه.</p>
      <div class="grid2">
        <label class="lbl">التاريخ<input type="date" name="date" value="${toISO(new Date())}" required></label>
        <label class="lbl">العداد (كم)<input type="number" inputmode="numeric" name="km" value="${S.profile?.currentKm || ''}" min="0"></label>
      </div>
      <button type="button" class="btn ghost sm" id="allOk">${icon('checkCircle')} كله تمام</button>
      <div class="chk-list">${g.items.map((id, i) => { const p = PART_BY_ID[id]; if (!p) return ''; return `
        <div class="chk-item" data-id="${id}" style="--i:${i}">
          <div class="chk-row"><span class="chk-ic">${icon(p.icon)}</span><span class="chk-name"><b>${esc(p.name)}</b><small>${esc((p.note || '').split('.')[0])}</small></span></div>
          <div class="chk-btns" role="radiogroup">
            <button type="button" class="chk-btn ok" data-v="ok">${icon('check')} تمام</button>
            <button type="button" class="chk-btn bad" data-v="bad">${icon('alert')} يحتاج تغيير</button>
          </div>
          <input class="chk-note hidden" type="text" placeholder="وش المشكلة؟ (اختياري)">
        </div>`; }).join('')}</div>
      <label class="lbl">ملاحظات عامة<input type="text" name="notes" placeholder="مثال: الفحص في ورشة ..."></label>
      <button class="btn primary block" type="submit">${icon('check')} حفظ الفحص</button>
    </form>`, {
    wide: true,
    onMount: (b, close) => {
      const set = (item, v) => {
        item.dataset.v = v;
        item.querySelectorAll('.chk-btn').forEach(x => x.classList.toggle('on', x.dataset.v === v));
        item.querySelector('.chk-note').classList.toggle('hidden', v !== 'bad');
      };
      $$('.chk-item', b).forEach(item => item.querySelectorAll('.chk-btn').forEach(x => x.onclick = () => set(item, item.dataset.v === x.dataset.v ? '' : x.dataset.v)));
      $('#allOk', b).onclick = () => $$('.chk-item', b).forEach(item => { if (item.dataset.v !== 'bad') set(item, 'ok'); });
      $('#chkf', b).onsubmit = async e => {
        e.preventDefault();
        const f = e.target;
        const items = $$('.chk-item', b).filter(x => x.dataset.v).map(x => ({
          partId: x.dataset.id, desc: PART_BY_ID[x.dataset.id].name, qty: 1, price: 0, result: x.dataset.v,
          note: x.querySelector('.chk-note').value.trim()
        }));
        if (!items.length) return toast('أشّر على بند واحد على الأقل', 'error');
        const km = f.km.value ? +f.km.value : null;
        const data = { source: 'check', groupId: gid, shop: g.name, date: f.date.value, km, items, vat: 0, total: 0, notes: f.notes.value.trim() };
        const bad = items.filter(i => i.result === 'bad').length;
        await saveInvoice(null, data, close);
        if (bad) setTimeout(() => toast(`سجلت ${bad} بند يحتاج تغيير، تلقاه في الرئيسية`, 'info', 5000), 600);
      };
    }
  });
}

function checkRecordSheet(rec) {
  if (!rec) return;
  const g = GROUP_BY_ID[rec.groupId];
  openSheet(`
    <div class="invdoc">
      <div class="invdoc-head"><div><p class="muted small">فحص</p><h2>${esc(g?.name || rec.shop || 'فحص')}</h2></div><span class="invdoc-logo">${icon(g?.icon || 'shield')}</span></div>
      <div class="invdoc-meta">
        <div><small>التاريخ</small><b>${dateAr(rec.date)}</b></div>
        <div><small>العداد</small><b>${rec.km ? fmt(rec.km) + ' كم' : '—'}</b></div>
        <div><small>البنود</small><b>${(rec.items || []).length}</b></div>
      </div>
      <div class="list">${(rec.items || []).map(it => `<div class="chk-res ${it.result}">
        ${icon(it.result === 'bad' ? 'alert' : 'checkCircle')}<span><b>${esc(PART_BY_ID[it.partId]?.name || it.desc)}</b>${it.note ? `<small>${esc(it.note)}</small>` : ''}</span>
        ${it.result === 'bad' ? `<span class="pill ${it.fixed ? 'st-ok' : 'st-urgent'}">${it.fixed ? 'انصلح' : 'يحتاج تغيير'}</span>` : ''}</div>`).join('')}</div>
      ${rec.notes ? `<p class="note">${icon('info')}<span>${esc(rec.notes)}</span></p>` : ''}
      <div class="row-btns"><button class="btn ghost danger-text" id="delChk">${icon('trash')} حذف</button></div>
    </div>`, {
    wide: true,
    onMount: (b, close) => {
      $('#delChk', b).onclick = async () => {
        if (!(await confirmSheet('حذف الفحص؟', 'بيتم حذف سجل هذا الفحص.', 'حذف'))) return;
        try { await DB.deleteInvoice(S.user.uid, rec.id); close(); toast('تم الحذف', 'success'); } catch (e) { toast('تعذر الحذف: ' + esc(e.message), 'error'); }
      };
    }
  });
}

// =====================================================================
// ربط الأحداث لكل صفحة
// =====================================================================
// =====================================================================
// الدليل: لمبات الطبلون، وش هالصوت؟، علامات ثانية، القيادة والطوارئ
// =====================================================================
const GTABS = [
  { id: 'lights', name: 'لمبة ولعت', sub: 'لمبات الطبلون', icon: 'alert' },
  { id: 'sounds', name: 'سمعت صوت', sub: 'وش هالصوت؟', icon: 'volume' },
  { id: 'signs', name: 'شفت أو شميت', sub: 'ريحة، دخان، تسريب', icon: 'eye' },
  { id: 'drive', name: 'القيادة', sub: 'نصائح وطوارئ', icon: 'steering' },
];
const LIGHT_COLORS = [['all', 'الكل'], ['red', 'أحمر'], ['amber', 'برتقالي'], ['green', 'أخضر وأزرق']];
function lvBadge(l) { return l ? `<span class="lv ${LEVELS[l].cls}">${LEVELS[l].short}</span>` : ''; }
function lightIcon(l, big = false) { return `<span class="dash-ic c-${l.color} ${big ? 'big' : ''}">${LIGHT_SVG[l.id] || LIGHT_SVG.master}</span>`; }
function waveBars() { return `<span class="wave" aria-hidden="true">${'<i></i>'.repeat(5)}</span>`; }

function guideCard() {
  return `<section class="block guide-card">
    <div class="block-head"><h2>${icon('book')} صار شي وأنت تسوق؟</h2><a href="#guide" class="link">الدليل</a></div>
    <div class="gc-grid">${GTABS.map((t, i) => `<a href="#guide/${t.id}" class="gc-btn" style="--i:${i}"><span>${icon(t.icon)}</span><b>${t.name}</b><small>${t.sub}</small></a>`).join('')}</div>
  </section>`;
}

function renderGuide() {
  const tab = (location.hash.split('/')[1]) || 'lights';
  const legend = `<div class="lv-legend">${['tow', 'now', 'soon', 'info'].map(k => `<div class="lv-row"><span class="lv ${LEVELS[k].cls}">${LEVELS[k].short}</span><small>${LEVELS[k].act}</small></div>`).join('')}</div>`;
  let body = '';
  if (tab === 'lights') {
    const f = S.gl || 'all';
    const list = LIGHTS.filter(l => f === 'all' || l.color === f || (f === 'green' && (l.color === 'green' || l.color === 'blue')))
      .sort((a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level]);
    body = `<p class="g-intro">${icon('info')}<span>اللون يعطيك فكرة سريعة: <b class="t-red">الأحمر</b> خطر ولازم تتصرف الحين، <b class="t-amber">البرتقالي</b> خلل يحتاج فحص، <b class="t-green">الأخضر والأزرق</b> مجرد معلومة. اضغط أي لمبة وتعرف وش تسوي.</span></p>
      <div class="chips">${LIGHT_COLORS.map(([k, n]) => `<button class="chip ${f === k ? 'active' : ''}" data-gl="${k}">${n}</button>`).join('')}</div>
      <div class="dash-grid">${list.map((l, i) => `<button class="dash-tile lvl-${l.level}" data-light="${l.id}" style="--i:${i}">${lightIcon(l)}<b>${esc(l.name)}</b>${lvBadge(l.level)}</button>`).join('')}</div>
      <details class="block lv-box"><summary>${icon('shield')} وش يعني كل مستوى خطر؟</summary>${legend}</details>
      <p class="legend muted small">${icon('info')} بعض اللمبات ممكن ما تكون في سيارتك حسب الفئة. المرجع الأساسي دليل المالك في درج السيارة.</p>`;
  } else if (tab === 'sounds') {
    const bad = SOUNDS.filter(x => x.level !== 'normal'), ok = SOUNDS.filter(x => x.level === 'normal');
    const card = (x, i) => `<div class="snd lvl-${x.level}" style="--i:${i}">
        <button class="snd-play" data-play="${x.demo}" aria-label="اسمع الصوت">${icon('play')}${waveBars()}</button>
        <button class="snd-main" data-sound="${x.id}"><b>${esc(x.name)}</b><small>${esc(x.when)}</small></button>
        ${lvBadge(x.level)}
      </div>`;
    body = `<p class="g-intro">${icon('volume')}<span>اضغط زر التشغيل وتسمع صوت تقريبي يشبه العطل، بعدين اضغط على الاسم وتعرف السبب ووش تسوي. الأصوات مولّدة بالجوال للتوضيح، مو تسجيل حقيقي.</span></p>
      <section class="block"><div class="block-head"><h2>${icon('alert')} أصوات تدل على مشكلة</h2></div><div class="snd-list">${bad.map(card).join('')}</div></section>
      <section class="block"><div class="block-head"><h2>${icon('checkCircle')} أصوات طبيعية لا تخاف منها</h2></div><div class="snd-list">${ok.map(card).join('')}</div></section>
      <details class="block lv-box"><summary>${icon('shield')} وش يعني كل مستوى خطر؟</summary>${legend}</details>`;
  } else if (tab === 'signs') {
    body = `<p class="g-intro">${icon('eye')}<span>السيارة تتكلم بالريحة والدخان والبقع والإحساس. اختار اللي لاحظته وتعرف وش السبب.</span></p>
      ${SIGN_GROUPS.map(g => `<section class="block sign-g">
        <div class="block-head"><h2>${icon(g.icon)} ${g.name}</h2></div>
        <div class="sign-list">${g.items.map((it, i) => `<details class="sign lvl-${it.level}" style="--i:${i}">
          <summary>${it.color ? `<span class="puddle" style="--c:${it.color}"></span>` : ''}<b>${esc(it.name)}</b>${lvBadge(it.level)}</summary>
          <div class="sign-body">
            <p><span>السبب غالباً</span>${esc(it.cause)}</p>
            <p><span>وش تسوي</span>${esc(it.todo)}</p>
            ${it.parts.length ? `<div class="rel">${it.parts.map(id => PART_BY_ID[id] ? `<button class="rel-chip" data-part="${id}">${icon(PART_BY_ID[id].icon)}${esc(PART_BY_ID[id].name)}</button>` : '').join('')}</div>` : ''}
          </div>
        </details>`).join('')}</div>
      </section>`).join('')}`;
  } else {
    body = `<div class="sos">
        <a class="sos-btn red" href="tel:911">${icon('phone')}<span><b>911</b><small>طوارئ: إصابة أو حريق</small></span></a>
        <a class="sos-btn amber" href="tel:920000560">${icon('phone')}<span><b>نجم 920000560</b><small>حادث بسيط بدون إصابات</small></span></a>
      </div>
      ${DRIVING.map((d, k) => `<section class="block drive-sec ${d.id === 'emergency' ? 'emg' : ''}" style="--i:${k}">
        <div class="block-head"><h2>${icon(d.icon)} ${d.name}</h2><span class="count-badge soft">${d.tips.length}</span></div>
        <ol class="tips">${d.tips.map((t, i) => `<li style="--i:${i}">${esc(t)}</li>`).join('')}</ol>
      </section>`).join('')}`;
  }
  return `<div class="page guide">
    <header class="page-head"><h1>دليل السائق</h1><p class="muted">لو صار شي بالسيارة وما تعرف وش هو، ابدأ من هنا</p></header>
    <nav class="gtabs">${GTABS.map(t => `<a href="#guide/${t.id}" class="gtab ${tab === t.id ? 'active' : ''}">${icon(t.icon)}<b>${t.name}</b></a>`).join('')}</nav>
    <div class="gbody">${body}</div>
  </div>`;
}

function relChips(ids) {
  return ids.length ? `<div class="rel"><h4>القطع المرتبطة</h4>${ids.map(id => PART_BY_ID[id] ? `<button class="rel-chip" data-rel="${id}">${icon(PART_BY_ID[id].icon)}${esc(PART_BY_ID[id].name)}</button>` : '').join('')}</div>` : '';
}
function bindRel(b, close) { $$('[data-rel]', b).forEach(x => x.onclick = () => { SFX.stopDemo(); close(); setTimeout(() => partSheet(x.dataset.rel), 250); }); }
function levelBanner(l) { return `<div class="lv-banner ${LEVELS[l].cls}">${icon(l === 'tow' ? 'alert' : l === 'now' ? 'clock' : 'info')}<div><b>${LEVELS[l].name}</b><small>${LEVELS[l].act}</small></div></div>`; }

function lightSheet(id) {
  const l = LIGHTS.find(x => x.id === id); if (!l) return;
  openSheet(`<div class="gsheet">
      <div class="dash-hero c-${l.color}"><div class="dash-glass">${lightIcon(l, true)}</div></div>
      <h2>${esc(l.name)}</h2>
      ${levelBanner(l.level)}
      <h4>وش تعني؟</h4><p>${esc(l.meaning)}</p>
      <h4>وش تسوي الحين؟</h4><ol class="steps">${l.todo.map(t => `<li>${esc(t)}</li>`).join('')}</ol>
      <p class="danger-note">${icon('alert')}<span><b>الخطر:</b> ${esc(l.danger)}</span></p>
      ${relChips(l.parts)}
    </div>`, { onMount: bindRel });
}
function soundSheet(id) {
  const x = SOUNDS.find(s => s.id === id); if (!x) return;
  openSheet(`<div class="gsheet">
      <button class="snd-hero" data-play="${x.demo}">${icon('play')}${waveBars()}<span>اسمع صوت تقريبي</span></button>
      <h2>${esc(x.name)}</h2>
      ${levelBanner(x.level)}
      <h4>متى تسمعه؟</h4><p>${esc(x.when)}</p>
      <h4>وش السبب غالباً؟</h4><p>${esc(x.cause)}</p>
      <h4>وش تسوي؟</h4><p>${esc(x.todo)}</p>
      ${relChips(x.parts)}
    </div>`, { onMount: (b, close) => { bindRel(b, close); bindPlay(b); } });
}
function bindPlay(root) {
  $$('[data-play]', root).forEach(btn => btn.onclick = e => {
    e.stopPropagation();
    const was = btn.classList.contains('playing');
    $$('.playing').forEach(z => z.classList.remove('playing'));
    SFX.stopDemo(); clearTimeout(bindPlay.t);
    if (was) return;
    const d = SFX.demo(btn.dataset.play, 3);
    if (!d) { toast('المتصفح ما يدعم الأصوات', 'error'); return; }
    btn.classList.add('playing');
    bindPlay.t = setTimeout(() => btn.classList.remove('playing'), d * 1000);
  });
}
function symptomsBlock(id) {
  const list = symptomsFor(id); if (!list.length) return '';
  return `<div class="symp"><h4>${icon('alert')} علامات إن القطعة تعبانة</h4>
    ${list.map(x => `<div class="symp-row">
      ${x.type === 'sound' ? `<button class="snd-play sm" data-play="${x.demo}" aria-label="اسمع">${icon('play')}${waveBars()}</button>` : x.type === 'light' ? `<span class="symp-ic dash-mini c-${LIGHTS.find(l => l.id === x.ref).color}">${LIGHT_SVG[x.ref]}</span>` : `<span class="symp-ic">${icon(x.type === 'extra' ? 'info' : 'eye')}</span>`}
      ${x.type === 'light' ? `<button class="symp-t link-like" data-gl-open="${x.ref}">${esc(x.text)}</button>` : x.type === 'sound' ? `<button class="symp-t link-like" data-snd-open="${x.ref}">${esc(x.text)}</button>` : `<span class="symp-t">${esc(x.text)}</span>`}
      ${lvBadge(x.level)}
    </div>`).join('')}
  </div>`;
}

function bindView(v, root) {
  $$('[data-part]', root).forEach(x => x.onclick = () => partSheet(x.dataset.part));
  $$('[data-log]', root).forEach(x => x.onclick = e => { e.stopPropagation(); quickLog(x.dataset.log); });
  $$('[data-inv]', root).forEach(x => x.onclick = () => invoiceSheet(x.dataset.inv));
  $$('[data-act]', root).forEach(x => x.onclick = () => ({ newInv: () => invoiceEditor(), scan: () => invoiceEditor(null, { scan: true }), updKm: kmSheet })[x.dataset.act]());
  $$('#updKm', root).forEach(x => x.onclick = kmSheet);
  $$('#exportCsv', root).forEach(x => x.onclick = exportCSV);
  $$('[data-check]', root).forEach(x => x.onclick = e => { e.stopPropagation(); checkSheet(x.dataset.check); });
  $$('[data-group]', root).forEach(x => x.onclick = () => groupSheet(x.dataset.group));
  $$('[data-fix]', root).forEach(x => x.onclick = e => { e.stopPropagation(); resolveFinding(x.dataset.fix, +x.dataset.idx); });
  $$('[data-checkrec]', root).forEach(x => x.onclick = () => checkRecordSheet(S.invoices.find(i => i.id === x.dataset.checkrec)));
  $$('[data-allfixed]', root).forEach(x => x.onclick = baseSheet);
  $$('[data-urgent-all]', root).forEach(x => x.onclick = () => { S.filter = 'urgent+'; });
  if (v === 'guide') {
    $$('[data-gl]', root).forEach(x => x.onclick = () => { S.gl = x.dataset.gl; render(false); });
    $$('[data-light]', root).forEach(x => x.onclick = () => lightSheet(x.dataset.light));
    $$('[data-sound]', root).forEach(x => x.onclick = () => soundSheet(x.dataset.sound));
    bindPlay(root);
  } else SFX.stopDemo();

  if (v === 'home' || !VIEWS[v]) {
    const svg = $('.car-svg', root);
    $$('[data-area]', root).forEach(x => {
      const go = () => {
        const h = HOTSPOTS.find(z => z.area === x.dataset.area);
        if (svg && h) { svg.style.transformOrigin = `${(h.x / 8).toFixed(1)}% ${(h.y / 3).toFixed(1)}%`; svg.classList.add('zoom'); }
        $$('.hotspot', root).forEach(z => z.classList.toggle('picked', z.dataset.area === x.dataset.area));
        setTimeout(() => { openExplore3D(x.dataset.area); svg?.classList.remove('zoom'); $$('.hotspot', root).forEach(z => z.classList.remove('picked')); }, reduceMotion ? 0 : 420);
      };
      x.onclick = go;
      x.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
      if (x.classList.contains('hotspot')) {
        const chip = $(`.area-chip[data-area="${x.dataset.area}"]`, root);
        x.onmouseenter = () => chip?.classList.add('hl'); x.onmouseleave = () => chip?.classList.remove('hl');
      } else {
        const hs = $(`.hotspot[data-area="${x.dataset.area}"]`, root);
        x.onmouseenter = () => hs?.classList.add('hl'); x.onmouseleave = () => hs?.classList.remove('hl');
      }
    });
    $$('[data-explore]', root).forEach(x => x.onclick = () => openExplore3D());
    $$('[data-photos]', root).forEach(x => x.onclick = () => openPhotos());
    // ميلان السيارة مع حركة الماوس
    const stage = $('.stage', root);
    if (stage && !reduceMotion) {
      stage.onpointermove = e => { const r = stage.getBoundingClientRect(); const k = (e.clientX - r.left) / r.width - .5; stage.style.setProperty('--tilt', `${(k * 6).toFixed(2)}deg`); };
      stage.onpointerleave = () => stage.style.setProperty('--tilt', '0deg');
    }
  }
  if (v === 'parts') {
    const s = $('#partSearch', root);
    s.oninput = () => { S.q = s.value; const pos = s.selectionStart; render(false); const n = $('#partSearch'); n.focus(); n.setSelectionRange(pos, pos); };
    $$('[data-filter]', root).forEach(x => x.onclick = () => { S.filter = x.dataset.filter; render(false); });
  }
  if (v === 'invoices') {
    const s = $('#invSearch', root);
    s.oninput = () => { S.invQ = s.value; const pos = s.selectionStart; render(false); const n = $('#invSearch'); n.focus(); n.setSelectionRange(pos, pos); };
  }
  if (v === 'settings') {
    $('#carf', root).onsubmit = async e => {
      e.preventDefault();
      const d = readCarForm(e.target);
      try {
        const kmChanged = d.currentKm !== (S.profile?.currentKm || 0);
        const { currentKm, ...rest } = d;
        await DB.saveProfile(S.user.uid, rest);
        if (kmChanged) await setKm(currentKm, toISO(new Date()), true);
        toast('تم حفظ بيانات السيارة', 'success');
      } catch (err) { toast('تعذر الحفظ: ' + esc(err.message), 'error'); }
    };
    $('#logout', root).onclick = async () => { if (await confirmSheet('تسجيل الخروج؟', 'بياناتك محفوظة في حسابك وترجع لها متى ما دخلت.', 'خروج', false)) DB.logout(); };
    $('#backup', root).onclick = () => download(`sayarati-backup-${toISO(new Date())}.json`, JSON.stringify({ profile: S.profile, invoices: S.invoices }, null, 2), 'application/json');
    const af = $('#allFixed', root); if (af) af.onclick = baseSheet;
    const ub = $('#undoBase', root); if (ub) ub.onclick = async () => { const o = { ...(S.profile?.overrides || {}) }; delete o._base; await DB.saveProfile(S.user.uid, { overrides: o }); toast('رجعت الحسبة مثل قبل', 'success'); };
    const ro = $('#resetOv', root); if (ro) ro.onclick = async () => { const b = S.profile?.overrides?._base; await DB.saveProfile(S.user.uid, { overrides: b ? { _base: b } : {} }); toast('رجعت كل المدد للافتراضي', 'success'); };
    const nb = $('#notifBtn', root);
    if (nb) nb.onclick = async () => { const r = await Notification.requestPermission(); if (r === 'granted') { localStorage.removeItem('notifDay'); maybeNotify(S.rows.filter(x => x.status === 'overdue' || x.status === 'urgent').length); } render(false); };
  }
}

// تنبيه المتصفح مرة باليوم
function maybeNotify(n) {
  if (!n || !('Notification' in window) || Notification.permission !== 'granted') return;
  const day = toISO(new Date());
  if (localStorage.getItem('notifDay') === day) return;
  localStorage.setItem('notifDay', day);
  const names = S.rows.filter(r => r.status === 'overdue' || r.status === 'urgent').slice(0, 3).map(r => r.part.name).join('، ');
  try { new Notification('سيارتي: فيه قطع تحتاج انتباهك', { body: names, icon: 'assets/icon.svg', tag: 'sayarati' }); } catch { /* بعض الجوالات تمنعها */ }
}

// صورة المجسم في الرئيسية (بنفس لون السيارة المختار) ومواقع النقاط عليها
const HERO_COLORS = ['1b2946', 'e8eaed', 'a7adb5', '4b5058', '0c0d10', '1d4fb8', '8f1018'];
function heroSrc() { let c = '1b2946'; try { const v = (localStorage.getItem('carColor') || '').slice(1); if (HERO_COLORS.includes(v)) c = v; } catch { } return `assets/car/hero/${c}.webp`; }
const HERO_SPOTS = [
  { area: 'engine', x: 28.5, y: 30 }, { area: 'electrical', x: 21, y: 47 }, { area: 'transmission', x: 36, y: 62 },
  { area: 'wheels', x: 49, y: 73 }, { area: 'glass', x: 46, y: 15 }, { area: 'cabin', x: 62, y: 21 },
  { area: 'fuel', x: 84, y: 36 }, { area: 'sensors', x: 92, y: 55 }
];

// استكشاف ثلاثي الأبعاد (مجسم النترا المبني من الصور) + عارض الصور الحقيقية
let XP = null;
async function openPhotos(area = null) {
  if (XP) return;
  XP = { loading: true };
  const ld = document.createElement('div'); ld.className = 'xp-boot'; ld.innerHTML = `<div class="xp-load-ring"></div><span>تجهيز صور السيارة...</span>`; document.body.appendChild(ld);
  try {
    const mod = await import('./real.js?v=11.2');
    ld.remove();
    XP = mod.openReal({
      rows: S.rows, areas: AREAS, icon, rowHTML: (r, i) => rowCard(r, i, true),
      openPart: id => partSheet(id),
      onClose: () => { XP = null; }
    }, area);
  } catch (e) {
    console.error(e); ld.remove(); XP = null;
    toast('تعذر فتح صور السيارة', 'error');
    if (area) areaSheet(area);
  }
}
function webglOK() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}
async function openExplore3D(area = null) {
  if (XP) return;
  if (!webglOK()) return openPhotos(area);
  XP = { loading: true };
  const ld = document.createElement('div'); ld.className = 'xp-boot'; ld.innerHTML = `<div class="xp-load-ring"></div><span>تجهيز مجسم السيارة...</span>`; document.body.appendChild(ld);
  try {
    const mod = await import('./explore.js?v=11.2');
    ld.remove();
    XP = mod.openExplore({
      rows: S.rows, parts: PARTS, areas: AREAS, icon, remainText, statusLabel: s => STATUS_LABEL[s],
      partById: id => PART_BY_ID[id],
      openPart: id => partSheet(id), logPart: id => quickLog(id),
      openPhotos: () => openPhotos(),
      onClose: () => { XP = null; }
    }, area);
  } catch (e) {
    console.error(e); ld.remove(); XP = null;
    openPhotos(area);
  }
}

// احتفال بسيط بعد الحفظ
function celebrate() {
  if (reduceMotion) return;
  const el = document.createElement('div');
  el.className = 'celebrate';
  el.innerHTML = `<div class="cel-road"></div><div class="cel-car">${carSVG()}</div>`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1700);
}

// =====================================================================
// البداية
// =====================================================================
$('#fab').onclick = () => invoiceEditor();
hydrateIcons(document);
initFX({ sfx: SFX, icon, toast, onRefresh: () => { refresh(); lastView = ''; render(true); toast('تم تحديث الحسابات على تاريخ اليوم', 'info', 2200); } });
setupAuth();

(async () => {
  try {
    DB = await import('./db.js');
  } catch (e) {
    console.error(e);
    $('#splash').innerHTML = `<div class="boot-err">${icon('alert')}<h2>تعذر الاتصال</h2><p>ما قدرنا نحمّل Firebase. تأكد من الإنترنت وحدّث الصفحة.</p><button class="btn primary" onclick="location.reload()">إعادة المحاولة</button></div>`;
    return;
  }
  DB.onAuth(user => {
    $('#splash')?.classList.add('done');
    setTimeout(() => $('#splash')?.remove(), 700);
    if (user) { if (S.user?.uid !== user.uid) { endSession(); startSession(user); } }
    else { endSession(); }
  });
})();
