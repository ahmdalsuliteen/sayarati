// =====================================================================
// جدول قطع وصيانة هيونداي إلنترا 2020 (الجيل AD - محرك Nu 2.0 MPi / قير أوتوماتيك 6 سرعات)
// km / months       = الجدول العادي
// kmS / monthsS     = جدول القيادة الشاقة (حرارة، غبار، زحمة) - الافتراضي في السعودية
// firstKm / firstMonths = أول تغيير فقط (مثل سائل التبريد)
// guess: true       = تقدير عام من خبرة الصيانة الشائعة وليس رقماً من دليل هيونداي
// kind: replace = تغيير | inspect = فحص | service = خدمة
// =====================================================================

export const SOURCES = {
  hmGN_sev: {
    label: 'دليل مالك هيونداي (المناطق العامة) - الصيانة تحت الظروف الشاقة',
    url: 'https://ownersmanual.hyundai.com/full_webhelp/CN7/2025/en_GN/id69bc5aa34c5.html'
  },
  hmGN: {
    label: 'دليل مالك هيونداي (المناطق العامة) - جدول الصيانة العادي',
    url: 'https://ownersmanual.hyundai.com/full_webhelp/CN7/2025/en_GN/id08c989cc5d3.html'
  },
  hmSched: {
    label: 'دليل مالك هيونداي - جدول الصيانة العادي (سائل التبريد، زيت الفرامل، السير)',
    url: 'https://ownersmanual.hyundai.com/docview/webhelp/Hyundai/b6495a43-8ab9-453a-96a1-645137803c3d/topic_ybb_1yh_lwb.html'
  },
  ccf: {
    label: 'CarCaseFile - صيانة إلنترا 2017 إلى 2020 محرك 2.0',
    url: 'https://carcasefile.com/vehicles/hyundai-elantra-2017-2020/cost-to-maintain/'
  },
  kbb: {
    label: 'Kelley Blue Book - جدول صيانة إلنترا 2020',
    url: 'https://www.kbb.com/hyundai/elantra/2020/maintenance-schedules/'
  },
  est: {
    label: 'تقدير عام من خبرة الصيانة الشائعة (عدّله حسب ورشتك)',
    url: ''
  }
};

export const AREAS = {
  engine:       { name: 'المحرك والتبريد',          icon: 'engine',  desc: 'الزيت والفلاتر والبواجي والسيور ونظام التبريد' },
  transmission: { name: 'القير ونقل الحركة',         icon: 'gear',    desc: 'زيت القير والعكوس وجلودها' },
  wheels:       { name: 'الكفرات والفرامل والتعليق', icon: 'tyre',    desc: 'الكفرات والفحمات والهوبات والمساعدات والمقصات' },
  electrical:   { name: 'البطارية والكهرباء',        icon: 'battery', desc: 'البطارية والدينمو والسلف والإضاءة' },
  cabin:        { name: 'المكيف والمقصورة',          icon: 'snow',    desc: 'فلتر المكيف والفريون والكمبروسر' },
  glass:        { name: 'الزجاج والهيكل',            icon: 'wiper',   desc: 'المساحات والماء والمفصلات' },
  fuel:         { name: 'الوقود والعادم',            icon: 'fuel',    desc: 'فلتر البنزين وخراطيم البخار والشكمان' }
};

export const PARTS = [
  // ---------------- المحرك ----------------
  { id: 'oil', area: 'engine', kind: 'replace', name: 'زيت المحرك', icon: 'drop',
    km: 10000, months: 12, kmS: 5000, monthsS: 6, src: ['hmGN', 'hmGN_sev'],
    note: 'هيونداي للشرق الأوسط: كل 10,000 كم أو 12 شهر، وتحت الظروف الشاقة كل 5,000 كم أو 6 أشهر. افحص المستوى كل 500 كم أو قبل السفر.',
    kw: ['زيت محرك', 'زيت مكينة', 'زيت ماكينة', 'زيت', 'engine oil', 'motor oil', '5w', '0w', 'oil'] },
  { id: 'oilFilter', area: 'engine', kind: 'replace', name: 'فلتر الزيت', icon: 'layers',
    km: 10000, months: 12, kmS: 5000, monthsS: 6, src: ['hmGN', 'hmGN_sev'],
    note: 'يتغير مع كل تغيير زيت.',
    kw: ['فلتر زيت', 'فلتر الزيت', 'oil filter'] },
  { id: 'airFilter', area: 'engine', kind: 'replace', name: 'فلتر هواء المحرك', icon: 'layers',
    km: 40000, months: 36, kmS: 20000, monthsS: 12, src: ['hmSched', 'ccf', 'hmGN_sev'], guessS: true,
    note: 'الدليل: تغيير كل 39,000 كم تقريباً أو 36 شهر، وأكثر من كذا مع الغبار. رقم 20,000 كم للقيادة الشاقة تقدير مناسب لأجواء الغبار.',
    kw: ['فلتر هواء', 'فلتر الهواء', 'فلتر مكينة', 'air filter', 'air cleaner'] },
  { id: 'sparkPlugs', area: 'engine', kind: 'replace', name: 'البواجي (إيريديوم)', icon: 'zap',
    km: 160000, months: null, kmS: 100000, monthsS: null, src: ['ccf', 'hmGN_sev'], guessS: true,
    note: 'محرك 2.0: كل 97,500 ميل (حوالي 157,000 كم). الدليل يقول أبكر تحت الظروف الشاقة بدون رقم، و100,000 كم تقدير.',
    kw: ['بواجي', 'بوجي', 'بوجيه', 'spark plug', 'plug'] },
  { id: 'driveBelt', area: 'engine', kind: 'replace', name: 'سير المحرك الخارجي', icon: 'refresh',
    km: 100000, months: 60, src: ['hmSched', 'ccf'], guess: true,
    note: 'الدليل: فحص أول مرة عند 96,000 كم تقريباً ثم كل 24,000 كم، ويتغير عند التشقق أو ضعف الشد. التغيير عند 100,000 كم تقدير.',
    kw: ['سير', 'سير مكينة', 'drive belt', 'belt', 'serpentine'] },
  { id: 'tensioner', area: 'engine', kind: 'replace', name: 'شداد السير والبكرات', icon: 'disc',
    km: 100000, months: 60, src: ['hmSched'], guess: true,
    note: 'الدليل يطلب فحص الشداد والبكرة وبكرة الدينمو مع فحص السير.',
    kw: ['شداد', 'بكرة', 'بكره', 'tensioner', 'idler', 'pulley'] },
  { id: 'timingChain', area: 'engine', kind: 'inspect', name: 'سلسلة التوقيت (الكاتينة)', icon: 'refresh',
    km: null, months: null, src: ['est'],
    note: 'محرك Nu 2.0 يستخدم سلسلة وليس سير، وما لها عمر محدد. افحصها إذا سمعت طقطقة عند التشغيل.',
    kw: ['كاتينة', 'سلسلة', 'timing chain', 'timing'] },
  { id: 'valves', area: 'engine', kind: 'inspect', name: 'خلوص الصبابات (البلوف)', icon: 'engine',
    km: 96000, months: null, src: ['est'], guess: true,
    note: 'افحص صوت البلوف واهتزاز المحرك، واضبطه إذا لزم.',
    kw: ['بلوف', 'صبابات', 'valve', 'تقييم'] },
  { id: 'coolant', area: 'engine', kind: 'replace', name: 'سائل التبريد (ماء الرديتر)', icon: 'drop',
    firstKm: 200000, firstMonths: 120, km: 40000, months: 24, src: ['hmSched', 'ccf'],
    note: 'أول تغيير عند 200,000 كم أو 10 سنوات، وبعدها كل 40,000 كم أو سنتين. استخدم سائل هيونداي الأصلي (فوسفاتي).',
    kw: ['ماء رديتر', 'سائل تبريد', 'كولنت', 'coolant', 'antifreeze', 'radiator'] },
  { id: 'thermostat', area: 'engine', kind: 'replace', name: 'الثرموستات', icon: 'gauge',
    km: 100000, months: 72, src: ['est'], guess: true,
    note: 'غيّره إذا ارتفعت الحرارة أو تأخر التسخين. يُفضّل تغييره مع طرمبة الماء.',
    kw: ['ثرموستات', 'ثرموستاد', 'thermostat'] },
  { id: 'waterPump', area: 'engine', kind: 'replace', name: 'طرمبة الماء', icon: 'drop',
    km: 120000, months: 84, src: ['est'], guess: true,
    note: 'علامات التلف: تسريب عند الطرمبة أو صوت صفير.',
    kw: ['طرمبة ماء', 'طرمبة الماء', 'water pump'] },
  { id: 'hoses', area: 'engine', kind: 'inspect', name: 'ليّات الرديتر', icon: 'drop',
    km: 40000, months: 24, src: ['hmSched'], guess: true,
    note: 'افحص التشققات والانتفاخ والتسريب. الحرارة العالية تقصر عمرها.',
    kw: ['لي رديتر', 'ليات', 'خرطوم', 'hose'] },
  { id: 'mounts', area: 'engine', kind: 'replace', name: 'كراسي المكينة والقير', icon: 'engine',
    km: 100000, months: 72, src: ['est'], guess: true,
    note: 'علامات التلف: اهتزاز عند الوقوف أو ضربة عند التعشيق.',
    kw: ['كرسي مكينة', 'كراسي', 'engine mount', 'mount'] },
  { id: 'throttle', area: 'engine', kind: 'service', name: 'تنظيف البوابة (الثروتل)', icon: 'sparkles',
    km: 40000, months: 24, src: ['est'], guess: true,
    note: 'يساعد على ثبات الدوران عند الوقوف.',
    kw: ['بوابة', 'ثروتل', 'throttle'] },
  { id: 'pcv', area: 'engine', kind: 'replace', name: 'صمام PCV', icon: 'engine',
    km: 80000, months: 48, src: ['est'], guess: true, note: 'قطعة رخيصة تحافظ على نظافة المحرك.',
    kw: ['pcv', 'صمام تهوية'] },
  { id: 'o2', area: 'engine', kind: 'replace', name: 'حساسات الأكسجين', icon: 'gauge',
    km: 160000, months: null, src: ['est'], guess: true,
    note: 'غالباً تتغير عند ظهور لمبة المكينة أو زيادة استهلاك البنزين.',
    kw: ['حساس اكسجين', 'حساس أكسجين', 'o2', 'oxygen sensor'] },
  { id: 'coils', area: 'engine', kind: 'inspect', name: 'الكويلات', icon: 'zap',
    km: 160000, months: null, src: ['est'], guess: true,
    note: 'تتغير عند الحاجة فقط (رجفة أو تقطيع في المحرك).',
    kw: ['كويل', 'كويلات', 'coil', 'ignition coil'] },

  // ---------------- القير ----------------
  { id: 'atf', area: 'transmission', kind: 'replace', name: 'زيت القير الأوتوماتيك', icon: 'gear',
    km: null, months: null, kmS: 90000, monthsS: null, src: ['hmGN_sev', 'ccf'],
    note: 'الجدول العادي: لا يحتاج تغيير. تحت الظروف الشاقة (حرارة، زحمة، غبار): كل 90,000 كم. كثير من الورش في الخليج تنصح بـ 60,000 كم.',
    kw: ['زيت قير', 'زيت جير', 'atf', 'transmission fluid', 'gear oil'] },
  { id: 'cvBoots', area: 'transmission', kind: 'inspect', name: 'جلود العكوس', icon: 'disc',
    km: 20000, months: 12, src: ['hmSched', 'hmGN_sev'], guess: true,
    note: 'الجلدة المشقوقة تخرّب العكس بسرعة. افحصها مع كل تدوير كفرات.',
    kw: ['جلد عكس', 'جلود عكوس', 'boot', 'cv boot'] },
  { id: 'cvAxles', area: 'transmission', kind: 'replace', name: 'العكوس', icon: 'disc',
    km: 130000, months: null, src: ['ccf'], guess: true,
    note: 'تتغير عند ظهور طقطقة عند اللف.',
    kw: ['عكس', 'عكوس', 'cv axle', 'axle', 'driveshaft'] },

  // ---------------- الكفرات والفرامل والتعليق ----------------
  { id: 'tyres', area: 'wheels', kind: 'replace', name: 'الكفرات', icon: 'tyre',
    km: 50000, months: 60, monthsS: 48, src: ['est'], guess: true,
    note: 'في الحرارة العالية لا تتجاوز 4 إلى 5 سنوات من تاريخ الصنع المكتوب على الكفر (DOT). المقاس حسب الفئة: 195/65R15 أو 205/55R16 أو 225/45R17.',
    kw: ['كفر', 'كفرات', 'اطار', 'إطار', 'tyre', 'tire'] },
  { id: 'rotation', area: 'wheels', kind: 'service', name: 'تدوير الكفرات', icon: 'refresh',
    km: 10000, months: 12, src: ['hmSched', 'kbb'],
    note: 'يشمل فحص التآكل والضغط.',
    kw: ['تدوير', 'rotation'] },
  { id: 'balance', area: 'wheels', kind: 'service', name: 'ترصيص الكفرات', icon: 'tyre',
    km: 10000, months: 12, src: ['est'], guess: true,
    note: 'إذا حسيت رجفة في الدركسون على السرعات العالية.',
    kw: ['ترصيص', 'balance', 'balancing'] },
  { id: 'alignment', area: 'wheels', kind: 'service', name: 'ميزان الأذرعة', icon: 'steering',
    km: 20000, months: 12, src: ['ccf'],
    note: 'سنوياً أو بعد تغيير الكفرات أو أي شغل في التعليق.',
    kw: ['ميزان', 'وزن اذرعة', 'alignment'] },
  { id: 'frontPads', area: 'wheels', kind: 'replace', name: 'فحمات الفرامل الأمامية', icon: 'disc',
    km: 45000, months: null, src: ['ccf'], guess: true,
    note: 'العمر المعتاد 48,000 إلى 80,000 كم، وأقل في الزحمة. افحصها كل 10,000 كم.',
    kw: ['فحمات امامي', 'فحمات أمامي', 'فحمات', 'front pad', 'brake pad', 'pads'] },
  { id: 'rearPads', area: 'wheels', kind: 'replace', name: 'فحمات الفرامل الخلفية', icon: 'disc',
    km: 70000, months: null, src: ['est'], guess: true,
    note: 'تعيش أطول من الأمامية عادة.',
    kw: ['فحمات خلفي', 'rear pad', 'rear brake'] },
  { id: 'frontRotors', area: 'wheels', kind: 'replace', name: 'هوبات الفرامل الأمامية', icon: 'disc',
    km: 90000, months: null, src: ['est'], guess: true,
    note: 'تتغير أو تُخرط إذا فيها رجفة عند الفرملة.',
    kw: ['هوب', 'هوبات', 'ديسك', 'rotor', 'disc'] },
  { id: 'rearRotors', area: 'wheels', kind: 'replace', name: 'هوبات الفرامل الخلفية', icon: 'disc',
    km: 120000, months: null, src: ['est'], guess: true, note: '',
    kw: ['هوب خلفي', 'rear rotor'] },
  { id: 'brakeFluid', area: 'wheels', kind: 'replace', name: 'زيت الفرامل', icon: 'drop',
    km: 78000, months: 48, kmS: 40000, monthsS: 24, src: ['hmSched', 'ccf'],
    note: 'الدليل: كل 78,000 كم أو 48 شهر. ينصح بالتغيير كل سنتين لأن الزيت يمتص الرطوبة.',
    kw: ['زيت فرامل', 'زيت بريك', 'brake fluid', 'dot4', 'dot 4'] },
  { id: 'shocks', area: 'wheels', kind: 'replace', name: 'المساعدات (أمامي وخلفي)', icon: 'spring',
    km: 100000, months: null, src: ['ccf'], guess: true,
    note: 'العمر المعتاد 80,000 إلى 160,000 كم. علامات التلف: نطنطة وتسريب زيت.',
    kw: ['مساعد', 'مساعدات', 'shock', 'strut', 'absorber'] },
  { id: 'bushings', area: 'wheels', kind: 'replace', name: 'جلب المقصات', icon: 'spring',
    km: 110000, months: null, src: ['ccf'], guess: true,
    note: 'الطرق الوعرة تقصر عمرها لحدود 80,000 كم.',
    kw: ['جلب', 'جلبة', 'مقص', 'مقصات', 'bushing', 'control arm'] },
  { id: 'ballJoints', area: 'wheels', kind: 'inspect', name: 'الكبالن (Ball joints)', icon: 'spring',
    km: 20000, months: 12, src: ['hmGN_sev'], guess: true, note: 'الدليل يطلب فحصها أكثر تحت الظروف الشاقة.',
    kw: ['كبلن', 'كبالن', 'ball joint'] },
  { id: 'links', area: 'wheels', kind: 'replace', name: 'مساعدات الميزان (اللنكات)', icon: 'spring',
    km: 80000, months: null, src: ['est'], guess: true, note: 'علامة التلف: طقطقة على المطبات.',
    kw: ['لنك', 'لنكات', 'stabilizer link', 'sway bar'] },
  { id: 'steering', area: 'wheels', kind: 'inspect', name: 'جلود الدركسون والمسطرة', icon: 'steering',
    km: 20000, months: 12, src: ['hmSched', 'hmGN_sev'], guess: true, note: '',
    kw: ['دركسون', 'مسطرة', 'steering', 'tie rod', 'عمود'] },
  { id: 'bearings', area: 'wheels', kind: 'replace', name: 'رولمانات الكفرات', icon: 'disc',
    km: 150000, months: null, src: ['est'], guess: true, note: 'علامة التلف: هدير يزيد مع السرعة.',
    kw: ['رولمان', 'بيرنق', 'bearing', 'hub'] },
  { id: 'parkingBrake', area: 'wheels', kind: 'inspect', name: 'فرامل اليد', icon: 'disc',
    km: 20000, months: 12, src: ['hmGN_sev'], guess: true, note: '',
    kw: ['فرامل يد', 'هاند بريك', 'parking brake'] },
  { id: 'spare', area: 'wheels', kind: 'inspect', name: 'ضغط الاستبني', icon: 'tyre',
    km: null, months: 3, src: ['est'], guess: true, note: 'الحرارة تغير الضغط بسرعة.',
    kw: ['استبني', 'spare'] },

  // ---------------- الكهرباء ----------------
  { id: 'battery', area: 'electrical', kind: 'replace', name: 'البطارية', icon: 'battery',
    km: null, months: 48, monthsS: 24, src: ['ccf'], guessS: true,
    note: 'العمر العام 3 إلى 5 سنوات، وفي حر السعودية غالباً سنتين إلى ثلاث. افحصها قبل الصيف.',
    kw: ['بطارية', 'بطاريه', 'battery'] },
  { id: 'remote', area: 'electrical', kind: 'replace', name: 'بطارية الريموت (المفتاح)', icon: 'battery',
    km: null, months: 24, src: ['est'], guess: true, note: 'غالباً CR2032.',
    kw: ['ريموت', 'cr2032', 'key battery'] },
  { id: 'bulbs', area: 'electrical', kind: 'inspect', name: 'لمبات الإضاءة', icon: 'light',
    km: null, months: 6, src: ['est'], guess: true, note: 'افحص الأمامية والخلفية والفرامل والإشارات.',
    kw: ['لمبة', 'لمبات', 'bulb', 'lamp', 'headlight'] },
  { id: 'alternator', area: 'electrical', kind: 'inspect', name: 'الدينمو', icon: 'zap',
    km: 160000, months: null, src: ['est'], guess: true, note: 'يتغير عند الحاجة.',
    kw: ['دينمو', 'دينامو', 'alternator'] },
  { id: 'starter', area: 'electrical', kind: 'inspect', name: 'السلف', icon: 'zap',
    km: 160000, months: null, src: ['est'], guess: true, note: 'يتغير عند الحاجة.',
    kw: ['سلف', 'starter'] },

  // ---------------- المكيف ----------------
  { id: 'cabinFilter', area: 'cabin', kind: 'replace', name: 'فلتر المكيف', icon: 'layers',
    km: 15000, months: 12, kmS: 10000, monthsS: 6, src: ['kbb', 'ccf', 'hmGN_sev'], guessS: true,
    note: 'مع الغبار غيّره أكثر. الدليل يطلبه أبكر تحت الظروف الشاقة.',
    kw: ['فلتر مكيف', 'فلتر المكيف', 'cabin filter', 'ac filter', 'pollen'] },
  { id: 'acGas', area: 'cabin', kind: 'inspect', name: 'فريون المكيف', icon: 'snow',
    km: null, months: 12, src: ['hmSched'], note: 'افحصه قبل الصيف.',
    kw: ['فريون', 'غاز مكيف', 'freon', 'refrigerant', 'r134'] },
  { id: 'acCompressor', area: 'cabin', kind: 'inspect', name: 'كمبروسر المكيف', icon: 'snow',
    km: null, months: 12, src: ['hmSched'], note: '',
    kw: ['كمبروسر', 'compressor'] },
  { id: 'condenser', area: 'cabin', kind: 'service', name: 'تنظيف مكثف المكيف', icon: 'sparkles',
    km: null, months: 12, src: ['est'], guess: true, note: 'الغبار على المكثف يضعف التبريد.',
    kw: ['مكثف', 'كوندنسر', 'condenser'] },

  // ---------------- الزجاج والهيكل ----------------
  { id: 'wipers', area: 'glass', kind: 'replace', name: 'مساحات الزجاج', icon: 'wiper',
    km: null, months: 12, monthsS: 6, src: ['kbb'], guess: true, note: 'الشمس تيبّس المطاط بسرعة.',
    kw: ['مساحة', 'مساحات', 'wiper'] },
  { id: 'washer', area: 'glass', kind: 'inspect', name: 'ماء المساحات', icon: 'drop',
    km: null, months: 1, src: ['est'], guess: true, note: '',
    kw: ['ماء مساحات', 'washer'] },
  { id: 'hinges', area: 'glass', kind: 'service', name: 'تشحيم المفصلات والأقفال', icon: 'door',
    km: null, months: 12, src: ['est'], guess: true, note: '',
    kw: ['تشحيم', 'شحم', 'grease', 'lubric'] },

  // ---------------- الوقود والعادم ----------------
  { id: 'fuelAdditive', area: 'fuel', kind: 'service', name: 'منظف البنزين', icon: 'fuel',
    km: 10000, months: 12, src: ['hmGN'],
    note: 'هيونداي للشرق الأوسط: علبة كل 10,000 كم أو 12 شهر. لا تخلط مع إضافات أخرى.',
    kw: ['منظف بنزين', 'منظف', 'additive', 'fuel cleaner', 'injector'] },
  { id: 'fuelFilter', area: 'fuel', kind: 'inspect', name: 'فلتر البنزين', icon: 'fuel',
    km: 100000, months: null, src: ['hmSched'], guess: true,
    note: 'الدليل: ما له رقم ثابت، يتغير عند ضعف العزم أو صعوبة التشغيل. 100,000 كم تقدير للفحص.',
    kw: ['فلتر بنزين', 'fuel filter'] },
  { id: 'vapor', area: 'fuel', kind: 'inspect', name: 'خراطيم البخار وغطاء الخزان', icon: 'fuel',
    km: 40000, months: 24, src: ['hmSched'], guess: true, note: '',
    kw: ['غطاء بنزين', 'vapor', 'fuel cap'] },
  { id: 'exhaust', area: 'fuel', kind: 'inspect', name: 'الشكمان والعادم', icon: 'road',
    km: 20000, months: 12, src: ['hmSched'], guess: true, note: 'افحص التسريب والصوت والتعليقات.',
    kw: ['شكمان', 'دبة', 'exhaust', 'muffler'] }
];

export const PART_BY_ID = Object.fromEntries(PARTS.map(p => [p.id, p]));

// يحاول يطابق نص (سطر من فاتورة) مع قطعة
export function matchPart(text) {
  const t = (text || '').toLowerCase();
  let best = null, bestLen = 0;
  for (const p of PARTS) {
    for (const k of p.kw) {
      if (t.includes(k.toLowerCase()) && k.length > bestLen) { best = p; bestLen = k.length; }
    }
  }
  return best;
}
