// أصوات مولّدة بالكامل عبر Web Audio (بدون ملفات صوت)
// ملاحظة آيفون: سفاري ما يسمح بالصوت إلا بعد لمسة من المستخدم، وزر الصامت الجانبي يكتم Web Audio.
// الحل: سياق صوت واحد مشترك يتفتح مع أول لمسة، ونطلب من iOS يعامل الصوت كتشغيل وسائط (يتجاهل زر الصامت).
const SH = { c: null, master: null, unlocked: false };
function getCtx() {
  if (SH.c) return SH.c;
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { }
  SH.c = new AC();
  SH.master = SH.c.createGain(); SH.master.gain.value = 0.55;
  const comp = SH.c.createDynamicsCompressor();
  SH.master.connect(comp); comp.connect(SH.c.destination);
  return SH.c;
}
// ملف صوت صامت قصير (WAV) يتشغل مرة بعنصر audio عشان iOS القديم يحوّل الصوت لقناة الوسائط
function silentWav() {
  const n = 800, b = new ArrayBuffer(44 + n * 2), v = new DataView(b);
  const w = (o, t) => [...t].forEach((ch, i) => v.setUint8(o + i, ch.charCodeAt(0)));
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true); v.setUint32(28, 16000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
  return URL.createObjectURL(new Blob([b], { type: 'audio/wav' }));
}
export function unlockAudio() {
  const c = getCtx(); if (!c) return;
  if (c.state !== 'running') c.resume().catch(() => { });
  if (SH.unlocked) return;
  try { // نبضة صامتة داخل اللمسة نفسها
    const src = c.createBufferSource(); src.buffer = c.createBuffer(1, 1, 22050); src.connect(c.destination); src.start(0);
  } catch { }
  if (!navigator.audioSession) { try { const a = new Audio(silentWav()); a.setAttribute('playsinline', ''); a.volume = 0.01; a.play().catch(() => { }); } catch { } }
  SH.unlocked = true;
}
if (typeof window !== 'undefined') {
  ['touchend', 'pointerdown', 'click', 'keydown'].forEach(ev => window.addEventListener(ev, unlockAudio, { capture: true, passive: true }));
  document.addEventListener('visibilitychange', () => { if (!document.hidden && SH.c && SH.c.state !== 'running') SH.unlocked = false; });
}

export class Sfx {
  constructor() { this.on = localStorage.getItem('sfx') !== '0'; this.c = null; this.master = null; }
  toggle() { this.on = !this.on; localStorage.setItem('sfx', this.on ? '1' : '0'); if (!this.on) this.stopEngine(); return this.on; }
  ctx(force = false) {
    if (!this.on && !force) return null;
    const c = getCtx(); if (!c) return null;
    this.c = c; this.master = SH.master;
    if (c.state !== 'running') c.resume().catch(() => { });
    return c;
  }
  noiseBuf(c, dur) {
    const b = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate);
    const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  env(g, t, a, peak, d) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }

  // صوت هواء للانتقال
  whoosh(dur = 0.7, up = true) {
    const c = this.ctx(); if (!c) return; const t = c.currentTime;
    const n = c.createBufferSource(); n.buffer = this.noiseBuf(c, dur);
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(up ? 300 : 2200, t); f.frequency.exponentialRampToValueAtTime(up ? 2400 : 280, t + dur);
    const g = c.createGain(); this.env(g, t, dur * 0.4, 0.5, dur * 0.6);
    n.connect(f); f.connect(g); g.connect(this.master); n.start(t); n.stop(t + dur);
  }
  // ضغطة
  click() {
    const c = this.ctx(); if (!c) return; const t = c.currentTime;
    const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(1500, t); o.frequency.exponentialRampToValueAtTime(700, t + 0.06);
    const g = c.createGain(); this.env(g, t, 0.004, 0.25, 0.07);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 0.1);
  }
  tick() {
    const c = this.ctx(); if (!c) return; const t = c.currentTime;
    const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = 2400;
    const g = c.createGain(); this.env(g, t, 0.002, 0.08, 0.03);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 0.05);
  }
  // نغمة نجاح / تنبيه
  chime(ok = true) {
    const c = this.ctx(); if (!c) return; const t = c.currentTime;
    (ok ? [659, 988] : [523, 392]).forEach((f, i) => {
      const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f;
      const g = c.createGain(); this.env(g, t + i * 0.12, 0.01, 0.22, 0.5);
      o.connect(g); g.connect(this.master); o.start(t + i * 0.12); o.stop(t + i * 0.12 + 0.6);
    });
  }
  // فتح الكبوت: طقة + صرير خفيف
  hood() {
    const c = this.ctx(); if (!c) return; const t = c.currentTime;
    const n = c.createBufferSource(); n.buffer = this.noiseBuf(c, 0.15);
    const lf = c.createBiquadFilter(); lf.type = 'lowpass'; lf.frequency.value = 500;
    const g = c.createGain(); this.env(g, t, 0.005, 0.7, 0.14);
    n.connect(lf); lf.connect(g); g.connect(this.master); n.start(t);
    const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(160, t + 0.1); o.frequency.linearRampToValueAtTime(120, t + 0.9);
    const vib = c.createOscillator(); vib.frequency.value = 23; const vg = c.createGain(); vg.gain.value = 18; vib.connect(vg); vg.connect(o.frequency);
    const bf = c.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = 900; bf.Q.value = 6;
    const g2 = c.createGain(); this.env(g2, t + 0.1, 0.15, 0.06, 0.7);
    o.connect(bf); bf.connect(g2); g2.connect(this.master); o.start(t + 0.1); vib.start(t + 0.1); o.stop(t + 1); vib.stop(t + 1);
  }
  // رافعة هيدروليك
  lift(dur = 1.2) {
    const c = this.ctx(); if (!c) return; const t = c.currentTime;
    const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(70, t); o.frequency.linearRampToValueAtTime(110, t + dur);
    const lf = c.createBiquadFilter(); lf.type = 'lowpass'; lf.frequency.value = 380;
    const g = c.createGain(); this.env(g, t, 0.2, 0.18, dur);
    o.connect(lf); lf.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.3);
    const n = c.createBufferSource(); n.buffer = this.noiseBuf(c, dur);
    const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 3000;
    const g2 = c.createGain(); this.env(g2, t, 0.1, 0.05, dur);
    n.connect(hp); hp.connect(g2); g2.connect(this.master); n.start(t);
    setTimeout(() => this.clunk(), dur * 1000);
  }
  clunk() {
    const c = this.ctx(); if (!c) return; const t = c.currentTime;
    const o = c.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(50, t + 0.2);
    const g = c.createGain(); this.env(g, t, 0.005, 0.5, 0.22);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + 0.3);
  }
  // تشغيل المحرك: سلف ثم دوران هادئ
  engine(dur = 2.6) {
    const c = this.ctx(); if (!c) return; this.stopEngine(); const t = c.currentTime;
    // السلف
    const st = c.createOscillator(); st.type = 'square'; st.frequency.value = 18;
    const sf = c.createBiquadFilter(); sf.type = 'lowpass'; sf.frequency.value = 600;
    const sg = c.createGain(); this.env(sg, t, 0.02, 0.12, 0.55);
    st.connect(sf); sf.connect(sg); sg.connect(this.master); st.start(t); st.stop(t + 0.6);
    // المحرك
    const out = c.createGain(); out.gain.setValueAtTime(0.0001, t + 0.5);
    out.gain.exponentialRampToValueAtTime(0.32, t + 0.75); out.gain.exponentialRampToValueAtTime(0.14, t + 1.4);
    out.gain.setValueAtTime(0.14, t + dur - 0.6); out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(900, t + 0.5); lp.frequency.exponentialRampToValueAtTime(320, t + 1.5);
    const oscs = [42, 84, 126].map((f, i) => {
      const o = c.createOscillator(); o.type = i ? 'sawtooth' : 'triangle';
      o.frequency.setValueAtTime(f * 1.9, t + 0.5); o.frequency.exponentialRampToValueAtTime(f, t + 1.4);
      const g = c.createGain(); g.gain.value = [0.6, 0.35, 0.18][i]; o.connect(g); g.connect(lp); o.start(t + 0.5); o.stop(t + dur + 0.1); return o;
    });
    const trem = c.createOscillator(); trem.frequency.value = 13; const tg = c.createGain(); tg.gain.value = 0.05;
    trem.connect(tg); tg.connect(out.gain); trem.start(t + 0.5); trem.stop(t + dur);
    lp.connect(out); out.connect(this.master);
    this._eng = { oscs, out, trem };
  }
  stopEngine() {
    if (!this._eng || !this.c) return;
    try { const t = this.c.currentTime; this._eng.out.gain.cancelScheduledValues(t); this._eng.out.gain.setTargetAtTime(0.0001, t, 0.08); } catch { }
    this._eng = null;
  }

  // ===== أصوات واجهة الموقع (خفيفة وقصيرة) =====
  _tone(f0, f1, dur, peak = 0.12, type = 'sine', at = 0) {
    const c = this.ctx(); if (!c) return; const t = c.currentTime + at;
    const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = c.createGain(); this.env(g, t, Math.min(0.012, dur * 0.2), peak, dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.05);
  }
  _noise(dur, f0, f1, peak = 0.1, type = 'bandpass', q = 1, at = 0) {
    const c = this.ctx(); if (!c) return; const t = c.currentTime + at;
    const n = c.createBufferSource(); n.buffer = this.noiseBuf(c, dur + 0.05);
    const f = c.createBiquadFilter(); f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = c.createGain(); this.env(g, t, dur * 0.35, peak, dur * 0.65);
    n.connect(f); f.connect(g); g.connect(this.master); n.start(t); n.stop(t + dur + 0.05);
  }
  // ضغطة ناعمة (فقاعة)
  tap() { this._tone(620, 380, 0.07, 0.14); this._noise(0.03, 3200, 0, 0.03, 'highpass'); }
  // ضغطة أقوى للأزرار الرئيسية
  press() { this._tone(880, 520, 0.09, 0.16, 'triangle'); this._tone(1320, 0, 0.05, 0.05, 'sine', 0.015); }
  // تنقل بين الأقسام: نغمة حسب ترتيب القسم + هواء خفيف
  nav(i = 0) {
    const scale = [523, 587, 659, 784, 880, 988];
    const f = scale[Math.max(0, Math.min(scale.length - 1, i))];
    this._tone(f, f * 1.01, 0.14, 0.09, 'sine'); this._tone(f * 2, 0, 0.08, 0.025, 'sine', 0.01);
    this._noise(0.22, 600, 2600, 0.05);
  }
  // سحب صفحة جانبي
  swipe(up = true) { this._noise(0.28, up ? 500 : 2600, up ? 2800 : 500, 0.09, 'bandpass', 1.4); }
  // فتح نافذة من تحت
  open() { this._noise(0.3, 400, 1800, 0.07, 'bandpass', 1.1); this._tone(392, 587, 0.16, 0.06, 'sine', 0.06); }
  close() { this._noise(0.22, 1600, 400, 0.06, 'bandpass', 1.1); this._tone(587, 392, 0.12, 0.05, 'sine'); }
  // مفتاح تشغيل/إطفاء
  toggleSnd(on = true) { this._tone(on ? 700 : 900, on ? 1100 : 560, 0.08, 0.1, 'triangle'); this._noise(0.02, 4000, 0, 0.04, 'highpass'); }
  // نجاح: ثلاث نغمات صاعدة
  success() { [659, 831, 988].forEach((f, i) => this._tone(f, 0, 0.32, 0.1, 'sine', i * 0.075)); this._tone(1976, 0, 0.4, 0.025, 'sine', 0.22); }
  // خطأ: نغمتين نازلة خشنة شوي
  error() { this._tone(330, 300, 0.16, 0.11, 'triangle'); this._tone(262, 220, 0.24, 0.11, 'triangle', 0.13); }
  // معلومة
  info() { this._tone(784, 0, 0.18, 0.08); this._tone(1046, 0, 0.22, 0.06, 'sine', 0.09); }
  // تنبيه عاجل (مثل تنبيه الطبلون)
  alert() { [0, 0.22].forEach(at => { this._tone(880, 0, 0.12, 0.1, 'square', at); this._tone(660, 0, 0.14, 0.08, 'square', at + 0.11); }); }
  // كتابة على الكيبورد
  key() { this._tone(1800 + Math.random() * 600, 0, 0.025, 0.025, 'triangle'); }
  // عداد المسافة يلف
  odo(dur = 0.9) {
    const c = this.ctx(); if (!c) return; const n = Math.round(dur * 18);
    for (let i = 0; i < n; i++) { const k = i / n; this._tone(2600 - k * 900, 0, 0.018, 0.035 * (1 - k * 0.7), 'square', Math.pow(k, 1.6) * dur); }
  }
  // تزويد سرعة قصير (سحب للتحديث)
  rev(dur = 1.1) {
    const c = this.ctx(); if (!c) return; const t = c.currentTime;
    const out = c.createGain(); out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(0.22, t + 0.12);
    out.gain.setValueAtTime(0.22, t + dur * 0.5); out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(400, t); lp.frequency.exponentialRampToValueAtTime(1400, t + dur * 0.4); lp.frequency.exponentialRampToValueAtTime(350, t + dur);
    [1, 2, 3].forEach((m, i) => {
      const o = c.createOscillator(); o.type = i ? 'sawtooth' : 'triangle';
      o.frequency.setValueAtTime(40 * m, t); o.frequency.exponentialRampToValueAtTime(115 * m, t + dur * 0.4); o.frequency.exponentialRampToValueAtTime(45 * m, t + dur);
      const g = c.createGain(); g.gain.value = [0.6, 0.3, 0.15][i]; o.connect(g); g.connect(lp); o.start(t); o.stop(t + dur + 0.05);
    });
    lp.connect(out); out.connect(this.master);
  }
  // تمرير فوق عنصر (كمبيوتر فقط)
  hover() { this._tone(2200, 0, 0.02, 0.018, 'sine'); }
  // سحب وصلت للحد
  snap() { this._tone(1200, 1600, 0.05, 0.08, 'triangle'); }

  // ===== أصوات تقريبية لأعطال السيارة (لدليل "وش هالصوت؟") =====
  // تشتغل حتى لو الأصوات العامة مكتومة لأن المستخدم ضغط تشغيل بنفسه
  stopDemo() {
    if (!this._demo || !this.c) return;
    const t = this.c.currentTime; try { this._demo.gain.cancelScheduledValues(t); this._demo.gain.setTargetAtTime(0.0001, t, 0.05); } catch { }
    const d = this._demo; setTimeout(() => { try { d.disconnect(); } catch { } }, 400);
    this._demo = null; clearTimeout(this._demoT);
  }
  demo(kind, dur = 3) {
    const c = this.ctx(true); if (!c) return 0; this.stopDemo();
    const t = c.currentTime, end = t + dur;
    const bus = c.createGain(); bus.gain.setValueAtTime(0.0001, t); bus.gain.exponentialRampToValueAtTime(1, t + 0.08);
    bus.gain.setValueAtTime(1, end - 0.25); bus.gain.exponentialRampToValueAtTime(0.0001, end);
    bus.connect(this.master); this._demo = bus;
    this._demoT = setTimeout(() => { if (this._demo === bus) this._demo = null; }, dur * 1000 + 100);
    const osc = (type, f, g = 0.2, dst = bus, st = t, en = end) => { const o = c.createOscillator(); o.type = type; o.frequency.value = f; const gg = c.createGain(); gg.gain.value = g; o.connect(gg); gg.connect(dst); o.start(st); o.stop(en + 0.05); return o; };
    const noise = (dst, st = t, en = end) => { const n = c.createBufferSource(); n.buffer = this.noiseBuf(c, en - st + 0.1); n.connect(dst); n.start(st); return n; };
    const filt = (type, f, q = 1, dst = bus) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(dst); return b; };
    const hit = (at, f0, f1, peak, len, type = 'sine') => { const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, at + len); const g = c.createGain(); this.env(g, at, 0.003, peak, len); o.connect(g); g.connect(bus); o.start(at); o.stop(at + len + 0.05); };
    const burst = (at, f, q, peak, len, dst = bus) => { const n = c.createBufferSource(); n.buffer = this.noiseBuf(c, len + 0.05); const b = c.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; const g = c.createGain(); this.env(g, at, 0.002, peak, len); n.connect(b); b.connect(g); g.connect(dst); n.start(at); };
    const lfo = (param, rate, depth) => { const l = c.createOscillator(); l.frequency.value = rate; const g = c.createGain(); g.gain.value = depth; l.connect(g); g.connect(param); l.start(t); l.stop(end + 0.05); };
    switch (kind) {
      case 'squeal': { // تزييق فحمات: نغمة عالية تتذبذب
        for (let k = 0; k < 2; k++) { const st = t + k * 1.5; const g = c.createGain(); this.env(g, st, 0.15, 0.25, 1.1); g.connect(bus); const o = osc('sine', 3600, 1, g, st, st + 1.3); lfo(o.frequency, 9, 60); osc('sine', 7200, 0.15, g, st, st + 1.3); }
        break; }
      case 'grind': { // طحن: ضجيج خشن مع نبض
        const b = filt('bandpass', 700, 0.8); const g = c.createGain(); g.gain.value = 0.9; g.connect(b); noise(g); lfo(g.gain, 23, 0.6);
        const o = osc('sawtooth', 95, 0.12); lfo(o.frequency, 7, 15); break; }
      case 'belt': { // صريخ سير
        const g = c.createGain(); g.gain.value = 0; g.connect(bus); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.35, t + 0.2); g.gain.setValueAtTime(0.35, t + 1.4); g.gain.linearRampToValueAtTime(0.1, t + 2.6);
        const bf = filt('bandpass', 2300, 4, g); const o = osc('sawtooth', 1150, 0.6, bf); o.frequency.setValueAtTime(1300, t); o.frequency.linearRampToValueAtTime(1050, end); lfo(o.frequency, 31, 40); break; }
      case 'click': { // طقطقة عكس: نقرات منتظمة
        for (let at = t + 0.1; at < end - 0.2; at += 0.16) hit(at, 2600, 900, 0.35, 0.04, 'triangle');
        const b = filt('lowpass', 300); noise(b); break; }
      case 'hum': { // همهمة رولمان تعلى
        const g = c.createGain(); g.gain.setValueAtTime(0.05, t); g.gain.linearRampToValueAtTime(0.4, end - 0.3); g.connect(bus);
        const lp = filt('lowpass', 500, 1, g); const o = osc('sawtooth', 70, 0.6, lp); o.frequency.linearRampToValueAtTime(120, end); lfo(g.gain, 3, 0.08);
        const b = filt('bandpass', 250, 2, g); noise(b); break; }
      case 'clunk': { // دقات مطب
        [0.2, 0.45, 1.5, 1.72].forEach(d => { hit(t + d, 180, 45, 0.8, 0.25); burst(t + d, 900, 2, 0.25, 0.06); });
        const b = filt('lowpass', 200); noise(b); break; }
      case 'tick': { // تكتكة بلوف تتسارع
        let at = t + 0.1, gap = 0.11; while (at < end - 0.1) { burst(at, 4500, 6, 0.35, 0.02); at += gap; gap = Math.max(0.045, gap * 0.985); }
        const lp = filt('lowpass', 260); osc('sawtooth', 38, 0.35, lp); break; }
      case 'knock': { // دق مكينة غليظ
        for (let at = t + 0.1; at < end - 0.1; at += 0.21) { hit(at, 120, 55, 0.9, 0.12, 'triangle'); burst(at, 1400, 3, 0.2, 0.04); }
        const lp = filt('lowpass', 240); osc('sawtooth', 35, 0.3, lp); break; }
      case 'hiss': { const b = filt('highpass', 3500, 0.7); const g = c.createGain(); g.gain.value = 0.5; g.connect(b); noise(g); lfo(g.gain, 0.7, 0.15); break; }
      case 'gurgle': { // فقاعات
        for (let k = 0; k < 26; k++) { const at = t + 0.1 + Math.random() * (dur - 0.4); const f = 300 + Math.random() * 500; hit(at, f, f * 2.2, 0.3, 0.07); }
        break; }
      case 'starter': { // تكتكة سلف
        for (let at = t + 0.1; at < end - 0.1; at += 0.07) burst(at, 2000, 3, 0.4, 0.025); hit(t + 0.05, 900, 300, 0.3, 0.1); break; }
      case 'whine': { // عويل قير يعلى مع السرعة
        const g = c.createGain(); g.gain.value = 0.18; g.connect(bus); const o = osc('sine', 600, 1, g); o.frequency.setValueAtTime(500, t); o.frequency.exponentialRampToValueAtTime(1500, end);
        const o2 = osc('sine', 1000, 0.3, g); o2.frequency.setValueAtTime(1000, t); o2.frequency.exponentialRampToValueAtTime(3000, end);
        const lp = filt('lowpass', 300); noise(lp); break; }
      case 'thump': { // خبطة كل لفة تتسارع
        let at = t + 0.1, gap = 0.4; while (at < end - 0.1) { hit(at, 90, 40, 0.85, 0.14); at += gap; gap = Math.max(0.13, gap * 0.9); }
        const b = filt('bandpass', 300, 1); noise(b); break; }
      case 'rumble': { // عادم مخروم
        const lp = filt('lowpass', 420, 2); const o = osc('sawtooth', 48, 0.6, lp); o.frequency.setValueAtTime(40, t); o.frequency.linearRampToValueAtTime(75, t + 1.2); o.frequency.linearRampToValueAtTime(45, end);
        const g = c.createGain(); g.gain.value = 0.6; g.connect(filt('bandpass', 180, 1)); noise(g); lfo(g.gain, 18, 0.4);
        for (let at = t + 0.2; at < end - 0.2; at += 0.09) burst(at, 600, 1.5, 0.12, 0.04); break; }
      case 'rattle': { // خرخشة معدن
        for (let at = t + 0.1; at < end - 0.1; at += 0.03 + Math.random() * 0.05) burst(at, 2500 + Math.random() * 2500, 8, 0.12 + Math.random() * 0.15, 0.03);
        const lp = filt('lowpass', 200); noise(lp); break; }
      case 'acClick': { hit(t + 0.2, 1800, 600, 0.5, 0.05, 'square'); burst(t + 0.2, 1200, 2, 0.3, 0.05); const lp = filt('lowpass', 300); const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.setValueAtTime(0.3, t + 0.25); g.connect(lp); osc('sawtooth', 45, 1, g); break; }
      case 'buzz': { const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.setValueAtTime(0, t + 0.3); g.gain.linearRampToValueAtTime(0.25, t + 0.35); g.gain.setValueAtTime(0.25, t + 0.9); g.gain.linearRampToValueAtTime(0, t + 0.95); g.connect(bus); osc('square', 120, 0.5, filt('lowpass', 900, 1, g)); break; }
      case 'cool': { for (let k = 0; k < 9; k++) { const at = t + 0.2 + k * 0.28 + Math.random() * 0.12; hit(at, 3200, 1500, 0.25, 0.03, 'triangle'); } break; }
      case 'fan': { const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.6, t + 0.8); g.connect(bus); noise(filt('bandpass', 600, 0.6, g)); osc('sine', 140, 0.06, g); break; }
      default: hit(t, 800, 400, 0.3, 0.2);
    }
    return dur;
  }
}
