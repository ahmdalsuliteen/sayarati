// =====================================================================
// استعراض السيارة بصور حقيقية (بدال المجسم ثلاثي الأبعاد)
// اسحب يمين ويسار تلف حول السيارة، اضغط النقاط تشوف القطع، وتقدر تدخل داخل السيارة.
// =====================================================================
import { EXTERIOR, INTERIOR, DETAILS, CAR_CREDIT } from './realdata.js';
import { play, haptic } from './fx.js';

const IMG = f => `assets/real/${f}.jpg`;

export function openReal(api, startArea = null) {
  const { icon, areas, rows } = api;
  const S0 = Math.max(0, EXTERIOR.findIndex(v => v.id === 'side'));
  let R = rows;
  const statusOf = area => {
    const ord = { overdue: 0, urgent: 1, soon: 2, ok: 3, none: 4 };
    return R.filter(r => r.part.area === area && r.status !== 'none').reduce((w, r) => ord[r.status] < ord[w] ? r.status : w, 'ok');
  };
  const dueCount = area => R.filter(r => r.part.area === area && (r.status === 'overdue' || r.status === 'urgent')).length;

  const root = document.createElement('div');
  root.className = 'real';
  root.innerHTML = `
    <header class="real-top">
      <button class="real-btn" data-x="close" aria-label="إغلاق">${icon('x')}</button>
      <div class="real-title"><b>إلنترا 2020</b><small>سيارتك الحقيقية · اسحب ولف حولها</small></div>
      <button class="real-btn" data-x="spin" aria-label="لف حول السيارة">${icon('refresh')}<span>لف</span></button>
    </header>
    <div class="real-tabs" role="tablist">
      <button class="on" data-tab="ext" role="tab">من برا</button>
      <button data-tab="int" role="tab">من داخل</button>
      <button data-tab="det" role="tab">تفاصيل</button>
      <i class="real-tab-ind"></i>
    </div>
    <section class="real-pane" data-pane="ext">
      <div class="real-stage studio">
        <div class="sv-light"></div><div class="sv-floor"><i></i></div>
        ${EXTERIOR.map((v, i) => `<figure class="real-view ${i === S0 ? 'on' : ''}" data-i="${i}">
          <img class="sv-refl" src="${v.src}" alt="" aria-hidden="true" draggable="false">
          <img class="sv-car" src="${v.src}" alt="إلنترا ${v.name}" draggable="false" ${i === S0 ? 'fetchpriority="high"' : 'loading="eager"'} decoding="async">
          <span class="sv-sweep" style="--m:url('${new URL(v.src, location.href).href}')"></span>
          ${v.spots.map(s => `<button class="real-spot st-${statusOf(s.area)}" data-area="${s.area}" style="left:${s.x}%;top:${s.y}%" aria-label="${areas[s.area].name}">
            <i class="rs-ring"></i><span class="rs-dot">${icon(areas[s.area].icon)}</span>${dueCount(s.area) ? `<em>${dueCount(s.area)}</em>` : ''}</button>`).join('')}
        </figure>`).join('')}
        <div class="real-shade"></div>
      </div>
      <div class="real-angle">
        <span class="ra-name">${EXTERIOR[S0].name}</span>
        <div class="ra-dots">${EXTERIOR.map((v, i) => `<button data-go="${i}" class="${i === S0 ? 'on' : ''}" aria-label="${v.name}"></button>`).join('')}</div>
      </div>
      <p class="real-hint">${icon('chevronRight')} اسحب عشان تلف حول السيارة، واضغط أي نقطة تشوف قطعها ${icon('chevronLeft')}</p>
      <div class="real-areas">${Object.keys(areas).map(a => `<button class="ra-chip st-${statusOf(a)}" data-area="${a}">${icon(areas[a].icon)}<span>${areas[a].name}</span>${dueCount(a) ? `<em>${dueCount(a)}</em>` : ''}</button>`).join('')}</div>
    </section>
    <section class="real-pane hidden" data-pane="int">
      <div class="real-grid">${INTERIOR.map((x, i) => `<button class="real-card" data-area="${x.area}" data-part="${x.part}" style="--i:${i}">
        <img src="${IMG(x.file)}" alt="${x.name}" loading="lazy" decoding="async"><span><b>${x.name}</b><small>${x.note}</small></span></button>`).join('')}</div>
      <p class="real-note">${icon('info')}<span>صور الداخل من سيارة مقودها يمين، والتصميم نفسه بالضبط. عشان كذا اخترنا صور قريبة ما يفرق فيها مكان المقود.</span></p>
    </section>
    <section class="real-pane hidden" data-pane="det">
      <div class="real-grid two">${DETAILS.map((x, i) => `<button class="real-card" data-part="${x.part}" style="--i:${i}">
        <img src="${IMG(x.file)}" alt="${x.name}" loading="lazy" decoding="async"><span><b>${x.name}</b></span></button>`).join('')}</div>
    </section>
    <footer class="real-credit"><a href="${CAR_CREDIT.url}" target="_blank" rel="noopener">${CAR_CREDIT.title} · ${CAR_CREDIT.where} · ${CAR_CREDIT.license}</a></footer>
    <div class="real-drawer" aria-hidden="true"><div class="rd-handle"></div><div class="rd-body"></div></div>`;
  document.body.appendChild(root);
  document.body.classList.add('no-scroll', 'xp-on');
  requestAnimationFrame(() => root.classList.add('open'));
  play('whoosh', 0.6, true);
  const $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)];

  // ---------- التنقل بين الزوايا ----------
  const views = $$('.real-view'), dots = $$('.ra-dots button');
  let cur = S0, busy = false;
  function go(i, dir = 0) {
    i = (i + views.length) % views.length; if (i === cur) return;
    const from = views[cur], to = views[i];
    const d = dir || (i > cur ? 1 : -1);
    from.classList.remove('on'); from.style.setProperty('--d', d); from.classList.add('out');
    to.style.setProperty('--d', d); to.classList.add('on', 'in');
    setTimeout(() => { from.classList.remove('out'); to.classList.remove('in'); }, 620);
    dots.forEach((b, k) => b.classList.toggle('on', k === i));
    $('.ra-name').textContent = EXTERIOR[i].name;
    cur = i; play('swipe', d > 0); haptic('select');
  }
  dots.forEach(b => b.onclick = () => go(+b.dataset.go));

  // سحب: كل 70 بكسل زاوية
  const stage = $('.real-stage');
  let x0 = null, acc = 0, moved = false;
  stage.addEventListener('pointerdown', e => { if (e.target.closest('.real-spot')) return; x0 = e.clientX; acc = 0; moved = false; stage.setPointerCapture(e.pointerId); stopSpin(); });
  stage.addEventListener('pointermove', e => {
    if (x0 == null) return; const dx = e.clientX - x0; x0 = e.clientX; acc += dx;
    stage.style.setProperty('--px', Math.max(-30, Math.min(30, acc / 3)) + 'px');
    if (Math.abs(acc) > 70) { moved = true; go(cur + (acc > 0 ? 1 : -1), acc > 0 ? 1 : -1); acc = 0; }
  });
  const end = () => { x0 = null; stage.style.setProperty('--px', '0px'); };
  stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
  root.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') go(cur + 1, 1); if (e.key === 'ArrowRight') go(cur - 1, -1); if (e.key === 'Escape') close(); });

  // لف تلقائي
  let spinT = null;
  function stopSpin() { clearInterval(spinT); spinT = null; $('[data-x=spin]').classList.remove('on'); }
  $('[data-x=spin]').onclick = () => {
    if (spinT) return stopSpin();
    tab('ext'); $('[data-x=spin]').classList.add('on'); play('rev', 1.2);
    let n = 0; spinT = setInterval(() => { go(cur + 1, 1); if (++n >= views.length) stopSpin(); }, 900);
  };

  // ---------- التبويبات ----------
  function tab(t) {
    $$('.real-tabs button').forEach((b, i) => { const on = b.dataset.tab === t; b.classList.toggle('on', on); if (on) $('.real-tab-ind').style.transform = `translateX(${-i * 100}%)`; });
    $$('.real-pane').forEach(p => p.classList.toggle('hidden', p.dataset.pane !== t));
    root.dataset.tab = t;
  }
  $$('.real-tabs button').forEach(b => b.onclick = () => { stopSpin(); tab(b.dataset.tab); play('tick'); });

  // ---------- درج القطع ----------
  const drawer = $('.real-drawer');
  function openArea(area, focusPart = null) {
    const a = areas[area]; stopSpin();
    const rs = R.filter(r => r.part.area === area).sort((x, y) => ({ overdue: 0, urgent: 1, soon: 2, ok: 3, none: 4 })[x.status] - ({ overdue: 0, urgent: 1, soon: 2, ok: 3, none: 4 })[y.status]);
    $('.rd-body').innerHTML = `<div class="rd-head st-${statusOf(area)}"><span class="rd-ic">${icon(a.icon)}</span><div><b>${a.name}</b><small>${a.desc}</small></div>
      <button class="real-btn sm" data-x="rdclose" aria-label="إغلاق">${icon('x')}</button></div>
      <div class="list">${rs.map((r, i) => api.rowHTML(r, i)).join('')}</div>`;
    drawer.classList.add('open'); drawer.setAttribute('aria-hidden', 'false');
    $$('.real-spot').forEach(s => s.classList.toggle('picked', s.dataset.area === area));
    play('open'); haptic('light');
    $('.rd-body [data-x=rdclose]').onclick = closeDrawer;
    $$('.rd-body [data-part]').forEach(x => x.onclick = () => api.openPart(x.dataset.part));
    if (focusPart) { const el = $(`.rd-body [data-part="${focusPart}"]`); if (el) { el.classList.add('flash'); setTimeout(() => el.scrollIntoView({ block: 'center', behavior: 'smooth' }), 350); } }
  }
  function closeDrawer() { drawer.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true'); $$('.real-spot').forEach(s => s.classList.remove('picked')); play('close'); }
  root.addEventListener('click', e => {
    const s = e.target.closest('.real-spot, .ra-chip, .real-card');
    if (!s || drawer.contains(s)) return;
    if (s.classList.contains('real-card') && !s.dataset.area) return api.openPart(s.dataset.part);
    openArea(s.dataset.area, s.dataset.part);
  });
  // سحب الدرج لتحت يقفله
  let dy0 = null;
  $('.rd-handle').addEventListener('touchstart', e => { dy0 = e.touches[0].clientY; }, { passive: true });
  $('.rd-handle').addEventListener('touchend', e => { if (dy0 != null && e.changedTouches[0].clientY - dy0 > 60) closeDrawer(); dy0 = null; });
  $('.rd-handle').onclick = closeDrawer;

  // ---------- الإغلاق ----------
  function close() {
    stopSpin(); root.classList.remove('open'); play('whoosh', 0.5, false);
    setTimeout(() => { root.remove(); document.body.classList.remove('xp-on'); if (!document.querySelector('#sheetRoot').children.length) document.body.classList.remove('no-scroll'); api.onClose && api.onClose(); }, 380);
  }
  $('[data-x=close]').onclick = close;

  // البدء من قسم معيّن
  if (startArea) {
    const k = EXTERIOR.findIndex(v => v.spots.some(s => s.area === startArea));
    if (k >= 0 && k !== cur) { views[cur].classList.remove('on'); views[k].classList.add('on'); dots.forEach((b, j) => b.classList.toggle('on', j === k)); $('.ra-name').textContent = EXTERIOR[k].name; cur = k; }
    setTimeout(() => openArea(startArea), 450);
  }
  return {
    update(rows) {
      R = rows;
      $$('.real-spot, .ra-chip').forEach(s => { s.className = s.className.replace(/st-\w+/, 'st-' + statusOf(s.dataset.area)); });
    },
    close
  };
}
