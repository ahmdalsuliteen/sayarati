// قراءة الفواتير: OCR بالعربي والإنجليزي عبر Tesseract.js (يتحمّل فقط عند أول استخدام)
// ثم تحويل النص لقالب فاتورة موحد
import { matchPart } from './parts.js';

const TESS_URL = 'https://cdn.jsdelivr.net/npm/tesseract.js@7/dist/tesseract.min.js';
let loading;

function loadTesseract() {
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  if (!loading) loading = new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = TESS_URL; s.async = true;
    s.onload = () => res(window.Tesseract);
    s.onerror = () => { loading = null; rej(new Error('تعذر تحميل محرك القراءة، تأكد من الإنترنت')); };
    document.head.appendChild(s);
  });
  return loading;
}

// تصغير الصورة وتحويلها لرمادي لتحسين القراءة وتسريعها
async function prepareImage(file) {
  const bmp = await createImageBitmap(file);
  const max = 2000;
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  const ctx = c.getContext('2d');
  ctx.filter = 'grayscale(1) contrast(1.35)';
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  return c;
}

export async function readImage(file, onProgress = () => {}) {
  const T = await loadTesseract();
  onProgress(0.05, 'تجهيز الصورة');
  const img = await prepareImage(file);
  const worker = await T.createWorker(['ara', 'eng'], 1, {
    logger: m => { if (m.status === 'recognizing text') onProgress(0.15 + m.progress * 0.85, 'قراءة النص'); else onProgress(0.1, 'تحميل لغة القراءة'); }
  });
  try {
    const { data } = await worker.recognize(img);
    return data.text || '';
  } finally { await worker.terminate(); }
}

// تحويل الأرقام العربية/الفارسية لإنجليزية
export function normalizeDigits(s) {
  return (s || '')
    .replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x0660)
    .replace(/[۰-۹]/g, d => d.charCodeAt(0) - 0x06F0)
    .replace(/٫/g, '.').replace(/٬/g, ',');
}

const num = s => parseFloat(String(s).replace(/,/g, ''));

// يحلل نص الفاتورة ويرجع قالب موحد
export function parseInvoiceText(raw) {
  const text = normalizeDigits(raw);
  const lines = text.split(/\r?\n/).map(l => l.replace(/\s+/g, ' ').trim()).filter(Boolean);
  const out = { shop: '', date: '', km: null, total: null, vat: null, items: [] };

  // المحل: أول سطر فيه حروف وما فيه أرقام كثيرة
  out.shop = (lines.find(l => /[A-Za-z؀-ۿ]{3,}/.test(l) && !/فاتورة|invoice|tax|ضريب|رقم|date|تاريخ/i.test(l)) || '').slice(0, 80);

  // التاريخ
  const dm = text.match(/(20\d{2})[\/\-.](\d{1,2})[\/\-.](\d{1,2})/) || text.match(/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](20\d{2})/);
  if (dm) {
    let y, m, d;
    if (dm[1].length === 4) [y, m, d] = [dm[1], dm[2], dm[3]]; else [d, m, y] = [dm[1], dm[2], dm[3]];
    if (+m > 12) [m, d] = [d, m];
    if (+m >= 1 && +m <= 12 && +d >= 1 && +d <= 31) out.date = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }

  // العداد
  const km = text.match(/(?:عداد|الممشى|ممشى|كم|km|odometer|mileage)[^\d]{0,12}([\d,]{3,7})/i);
  if (km) out.km = num(km[1]);

  // الإجمالي والضريبة
  const totalRe = /(?:الإجمالي|الاجمالي|المجموع|الصافي|المستحق|net|grand total|total)[^\d]{0,25}([\d,]+(?:\.\d{1,2})?)/ig;
  let m, totals = [];
  while ((m = totalRe.exec(text))) totals.push(num(m[1]));
  if (totals.length) out.total = Math.max(...totals.filter(n => !isNaN(n)));
  const vat = text.match(/(?:ضريبة|vat)[^\d]{0,25}([\d,]+(?:\.\d{1,2})?)/i);
  if (vat) out.vat = num(vat[1]);

  // الأصناف: سطر فيه كلام + رقم بآخره (السعر)
  for (const l of lines) {
    if (/الإجمالي|الاجمالي|المجموع|الصافي|ضريبة|total|vat|subtotal|المستحق|نقدا|cash|change|مدى|mada|visa/i.test(l)) continue;
    const pm = l.match(/^(.*?[A-Za-z؀-ۿ].*?)\s+(?:(\d{1,3})\s*[xX×*]\s*)?([\d,]+\.\d{1,2}|[\d,]{1,6})\s*(?:ر\.?س|ريال|sar|sr)?$/i);
    if (!pm) continue;
    const desc = pm[1].replace(/[\-–:|]+$/g, '').trim();
    const price = num(pm[3]);
    if (!desc || desc.length < 2 || isNaN(price) || price <= 0 || price > 50000) continue;
    const part = matchPart(desc);
    out.items.push({ desc: desc.slice(0, 80), qty: pm[2] ? +pm[2] : 1, price, partId: part ? part.id : '' });
    if (out.items.length >= 40) break;
  }

  if (out.total == null && out.items.length) out.total = out.items.reduce((s, i) => s + i.price * i.qty, 0);
  return out;
}
