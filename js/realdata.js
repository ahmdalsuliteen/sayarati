// صور حقيقية لإلنترا 2019-2020 (الشكل الجديد AD Facelift)
// كل الصور الخارجية والداخلية لنفس السيارة (Elantra 2.0 Executive 2019) من ويكيميديا كومنز، رخصة حرة مع ذكر المصدر.
// المواقع x,y نسبة مئوية من الصورة بعد القص (16:10)

export const EXTERIOR = [
  { id: 'front', file: 'front', name: 'من قدام', spots: [
    { area: 'engine', x: 50, y: 31 }, { area: 'electrical', x: 22, y: 48 }, { area: 'glass', x: 47, y: 15 }] },
  { id: 'front34', file: 'front34', name: 'زاوية أمامية', spots: [
    { area: 'engine', x: 52, y: 36 }, { area: 'electrical', x: 45, y: 66 }, { area: 'wheels', x: 22, y: 74 }] },
  { id: 'side', file: 'side', name: 'من الجنب', spots: [
    { area: 'engine', x: 13, y: 40 }, { area: 'glass', x: 36, y: 33 }, { area: 'cabin', x: 50, y: 34 }, { area: 'transmission', x: 31, y: 57 },
    { area: 'wheels', x: 18, y: 59 }, { area: 'fuel', x: 77, y: 38 }, { area: 'sensors', x: 89, y: 49 }] },
  { id: 'rear34', file: 'rear34', name: 'زاوية خلفية', spots: [
    { area: 'fuel', x: 32, y: 42 }, { area: 'electrical', x: 46, y: 48 }, { area: 'wheels', x: 31, y: 78 }, { area: 'sensors', x: 58, y: 81 }] },
  { id: 'rear', file: 'rear', name: 'من ورا', spots: [
    { area: 'electrical', x: 20, y: 42 }, { area: 'glass', x: 50, y: 20 }, { area: 'sensors', x: 69, y: 71 }] },
];

// من داخل: كل صورة لها قسم (القطع داخل هالمكان)
export const INTERIOR = [
  { file: 'cluster', name: 'الطبلون والعدادات', area: 'electrical', part: 'dashLights', note: 'لمبات التحذير ومؤشر البنزين والحرارة' },
  { file: 'steering', name: 'الدركسون', area: 'wheels', part: 'steering', note: 'المسطرة، حساس زاوية الدركسون، والبوري في الوسط' },
  { file: 'ac', name: 'أزرار المكيف', area: 'cabin', part: 'acGas', note: 'المكيف، الفريون، فلتر المكيف' },
  { file: 'gear', name: 'القير', area: 'transmission', part: 'atf', note: 'قير أوتوماتيك 6 سرعات' },
  { file: 'pedals', name: 'الدواسات', area: 'wheels', part: 'brakePedal', note: 'دعسة الفرامل ودواسة البنزين وحساسها' },
  { file: 'console', name: 'فرامل اليد', area: 'wheels', part: 'parkingBrake', note: 'فرامل اليد (اللي بين المقاعد)' },
  { file: 'glovebox', name: 'التابلوه (الدرج)', area: 'cabin', part: 'cabinFilter', note: 'فلتر المكيف مكانه ورا هالدرج' },
];

// تفاصيل قريبة من نفس السيارة
export const DETAILS = [
  { file: 'headlight', name: 'الشمعة الأمامية', part: 'bulbs' },
  { file: 'taillight', name: 'الشمعة الخلفية', part: 'brakeSwitch' },
  { file: 'wheel', name: 'الجنط والكفر', part: 'tyres' },
  { file: 'wiper', name: 'المساحات', part: 'wipers' },
  { file: 'windshield', name: 'الزجاج الأمامي', part: 'glass' },
  { file: 'doorseal', name: 'ربل الأبواب', part: 'seals' },
];

export const CAR_CREDIT = {
  title: 'صور السيارة: Bindydad123، Hyundai Elantra 2019 (AD Facelift)',
  author: 'Bindydad123',
  where: 'Wikimedia Commons',
  url: 'https://commons.wikimedia.org/wiki/Category:Hyundai_Elantra_(AD)_details',
  license: 'CC BY-SA 4.0',
};
