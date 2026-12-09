// حساب حالة كل قطعة: متى تغيرت، ومتى التغيير الجاي، وكم باقي
import { PARTS, AREAS } from './parts.js';

const DAY = 86400000;
export const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
export const parseDate = s => { if (!s) return null; const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const toISO = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const addMonths = (d, n) => { const r = new Date(d); r.setMonth(r.getMonth() + n); return r; };

// آخر مرة تغيرت كل قطعة من الفواتير
export function lastServices(invoices) {
  const map = {};
  for (const inv of invoices) {
    for (const it of inv.items || []) {
      if (!it.partId) continue;
      // الفحص ما يصفّر عداد قطعة لازم تتغير (مثل فلتر المكيف)
      if (inv.source === 'check' && PARTS.find(p => p.id === it.partId)?.kind === 'replace') continue;
      const rec = { km: it.km ?? inv.km ?? null, date: inv.date, invoiceId: inv.id, price: (it.price || 0) * (it.qty || 1), desc: it.desc, check: inv.source === 'check', result: it.result };
      (map[it.partId] ||= []).push(rec);
    }
  }
  for (const k in map) map[k].sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.km || 0) - (a.km || 0));
  return map;
}

export function intervalFor(part, profile, hasHistory) {
  const o = (profile?.overrides || {})[part.id] || {};
  const sev = profile?.severe !== false;
  const P = { ...part, ...((part.eng || {})[profile?.engine || '1.6'] || {}) };
  let km = sev && P.kmS !== undefined ? P.kmS : P.km;
  let months = sev && P.monthsS !== undefined ? P.monthsS : P.months;
  if (!hasHistory && part.firstKm) { km = part.firstKm; months = part.firstMonths ?? months; }
  if (o.km !== undefined) km = o.km;
  if (o.months !== undefined) months = o.months;
  return { km: km || null, months: months || null, custom: o.km !== undefined || o.months !== undefined };
}

// متوسط المشي اليومي من سجل العداد
export function kmPerDay(profile) {
  const log = (profile?.kmLog || []).slice().sort((a, b) => a.date.localeCompare(b.date));
  if (log.length >= 2) {
    const a = log[0], b = log[log.length - 1];
    const days = (parseDate(b.date) - parseDate(a.date)) / DAY;
    if (days >= 7 && b.km > a.km) return (b.km - a.km) / days;
  }
  if (profile?.startDate && profile?.currentKm > (profile.startKm || 0)) {
    const days = (today() - parseDate(profile.startDate)) / DAY;
    if (days >= 14) return (profile.currentKm - (profile.startKm || 0)) / days;
  }
  return 55; // تقدير افتراضي (حوالي 20 ألف كم بالسنة)
}

export const STATUS_ORDER = { overdue: 0, urgent: 1, soon: 2, ok: 3, none: 4 };
export const STATUS_LABEL = { overdue: 'متأخر', urgent: 'عاجل', soon: 'قريب', ok: 'سليم', none: 'عند الحاجة' };

export function computeAll(profile, invoices) {
  const hist = lastServices(invoices);
  const cur = profile?.currentKm || 0;
  const now = today();
  const rate = kmPerDay(profile);
  const startDate = parseDate(profile?.startDate) || now;
  const startKm = profile?.startKm || 0;
  // "كل شي تم إصلاحه": نقطة بداية جديدة لكل القطع (تنحفظ داخل overrides._base)
  const base = profile?.overrides?._base;
  const bDate = base ? parseDate(base.date) : null;

  return PARTS.map(p => {
    const h = hist[p.id] || [];
    const last = h[0];
    const lastD = last?.date ? parseDate(last.date) : null;
    const useBase = !!(bDate && (!last || !lastD || lastD < bDate));
    const iv = intervalFor(p, profile, h.length > 0 || useBase);
    const part = p; let r_rolled = false;
    let baseKm = useBase ? (+base.km || 0) : (last?.km ?? (last ? null : startKm));
    let baseDate = useBase ? bDate : (lastD || startDate);
    // الفحوصات والخدمات الدورية بدون سجل: نفترض إنها ماشية ونحسب من آخر دورة بدل ما تطلع متأخرة سنين
    if (!last && !useBase && part.kind !== 'replace') {
      if (iv.km && cur > baseKm) baseKm += Math.floor((cur - baseKm) / iv.km) * iv.km;
      if (iv.months) { let g = 0; while (addMonths(baseDate, iv.months) <= now && g++ < 600) baseDate = addMonths(baseDate, iv.months); }
      r_rolled = true;
    }
    const r = { part: p, history: h, last: useBase ? null : last, fromBase: useBase ? base : null, interval: iv, baseKm, baseDate, rolled: r_rolled, status: 'none', ratio: 1 };

    if (!iv.km && !iv.months) return r;

    let kmLeft = null, daysLeft = null, ratios = [];
    if (iv.km && baseKm != null) {
      r.dueKm = baseKm + iv.km;
      kmLeft = r.dueKm - cur;
      ratios.push(kmLeft / iv.km);
    }
    if (iv.months) {
      r.dueDate = addMonths(baseDate, iv.months);
      daysLeft = Math.round((r.dueDate - now) / DAY);
      ratios.push(daysLeft / (iv.months * 30.4));
    }
    r.kmLeft = kmLeft; r.daysLeft = daysLeft;
    // كم يوم متوقع حتى توصل الكيلومترات
    if (kmLeft != null) r.daysByKm = Math.round(kmLeft / rate);
    const eff = [daysLeft, r.daysByKm].filter(v => v != null);
    r.etaDays = eff.length ? Math.min(...eff) : null;
    r.ratio = ratios.length ? Math.min(...ratios) : 1;

    const smallKm = kmLeft != null && kmLeft <= Math.min(1000, iv.km * 0.1);
    const smallDays = daysLeft != null && daysLeft <= Math.min(21, iv.months * 30.4 * 0.15);
    if ((kmLeft != null && kmLeft <= 0) || (daysLeft != null && daysLeft <= 0)) r.status = 'overdue';
    else if (smallKm || smallDays || r.ratio <= 0.08) r.status = 'urgent';
    else if (r.ratio <= 0.25 || (r.etaDays != null && r.etaDays <= 30 && (iv.months || 99) >= 4)) r.status = 'soon';
    else r.status = 'ok';
    // الفحوصات البسيطة (ضغط الكفرات، ماء المساحات...) ما تطلع باللون الأحمر
    if (part.light && (r.status === 'overdue' || r.status === 'urgent')) r.status = 'soon';
    return r;
  });
}

export function areaStatuses(rows) {
  const out = {};
  for (const a of Object.keys(AREAS)) {
    const rs = rows.filter(r => r.part.area === a && r.status !== 'none');
    out[a] = rs.reduce((w, r) => STATUS_ORDER[r.status] < STATUS_ORDER[w] ? r.status : w, 'ok');
  }
  return out;
}
