// =====================================================================
// باقات الفحص: كل باقة مجموعة فحوصات تسويها مع بعض في نفس الموعد
// موعد الباقة = أقرب موعد بين فحوصاتها (من جدول القطع)
// =====================================================================
export const CHECK_GROUPS = [
  { id: 'monthly', name: 'الفحص الشهري', short: 'شهري', icon: 'calendar', who: 'تسويه بنفسك في 10 دقايق',
    desc: 'فحوصات سريعة تكشف أي مشكلة بدري: الزيت والماء والكفرات والإضاءة والتسريبات.',
    items: ['oilLevel', 'coolantLevel', 'washer', 'tyrePressure', 'bulbs', 'dashLights', 'horn', 'leaks', 'parkingSensors'] },
  { id: 'k10', name: 'فحص كل 10,000 كم أو 6 أشهر', short: '10 آلاف', icon: 'battery', who: 'مع تغيير الزيت',
    desc: 'الدليل للشرق الأوسط يطلب فحص البطارية كل 10,000 كم أو 6 أشهر. استغل تغيير الزيت وسوّه معه.',
    items: ['batteryCheck', 'batteryCables', 'glass'] },
  { id: 'k15', name: 'الفحص السنوي (15,000 كم أو 12 شهر)', short: 'سنوي', icon: 'shield', who: 'في الورشة',
    desc: 'أهم فحص في السنة. الدليل يطلب فحص الفرامل والدركسون والتعليق والتبريد والمكيف والكهرباء كل 15,000 كم أو سنة.',
    items: ['brakeInspect', 'brakeLines', 'steering', 'ballJoints', 'tyreCheck', 'coolingSystem', 'electrical', 'acGas', 'acCompressor',
            'obdScan', 'underbody', 'seatbelts', 'fan', 'seals', 'acDrain'] },
  { id: 'k30', name: 'فحص كل 30,000 كم أو سنتين', short: '30 ألف', icon: 'wrench', who: 'في الورشة',
    desc: 'السيور والقير والعكوس والشكمان والأسلاك. الدليل يطلب أغلبها كل 30,000 كم أو 24 شهر.',
    items: ['driveBelt', 'atfCheck', 'cvBoots', 'brakePedal', 'parkingBrake', 'exhaust', 'wiring', 'fuses'] },
  { id: 'k60', name: 'فحص كل 60,000 كم أو 4 سنوات', short: '60 ألف', icon: 'fuel', who: 'في الورشة',
    desc: 'نظام الوقود: خراطيم البخار وغطاء الخزان وخطوط البنزين.',
    items: ['vapor', 'fuelLines'] },
  { id: 'k90', name: 'فحص 90,000 كم أو 6 سنوات', short: '90 ألف', icon: 'engine', who: 'في ورشة متخصصة',
    desc: 'الدليل يطلب فحص خلوص البلوف لمحرك 1.6 عند 90,000 كم.',
    items: ['valves'] },
  { id: 'summer', name: 'فحص قبل الصيف', short: 'الصيف', icon: 'sun', who: 'في أبريل أو مايو', season: true,
    desc: 'الحر أكثر شيء يتعب السيارة في السعودية. افحص هذي قبل يدخل الصيف.',
    items: ['batteryCheck', 'coolingSystem', 'coolantLevel', 'fan', 'acGas', 'condenser', 'cabinFilter', 'tyrePressure', 'wipers', 'hoses'] },
  { id: 'trip', name: 'فحص قبل السفر', short: 'السفر', icon: 'road', who: 'قبل أي سفر طويل', onDemand: true,
    desc: 'الدليل يطلب فحص الزيت قبل أي سفر. هذي القائمة الكاملة قبل ما تطلع خط.',
    items: ['oilLevel', 'coolantLevel', 'tyrePressure', 'tyreCheck', 'bulbs', 'wipers', 'washer', 'brakeInspect', 'batteryCheck', 'leaks', 'dashLights'] }
];

export const GROUP_BY_ID = Object.fromEntries(CHECK_GROUPS.map(g => [g.id, g]));
