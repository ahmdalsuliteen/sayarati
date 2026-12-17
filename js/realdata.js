// صور حقيقية لإلنترا 2019-2020 (الشكل الجديد AD Facelift)
// كل الصور الخارجية والداخلية لنفس السيارة (Elantra 2.0 Executive 2019) من ويكيميديا كومنز، رخصة حرة مع ذكر المصدر.
// المواقع x,y نسبة مئوية من الصورة بعد القص (16:10)

// السيارة الحقيقية مقصوصة من صورها وموضوعة على مسرح (16:10)، والنقاط نسبة مئوية من الصورة
export const EXTERIOR = [
  { id: 'front', src: 'assets/real/studio-front.webp', name: 'من قدام', spots: [{ area: 'engine', x: 50.0, y: 47.6 }, { area: 'electrical', x: 30.1, y: 58.5 }, { area: 'glass', x: 50.0, y: 32.6 }, { area: 'cabin', x: 50.0, y: 68.0 }] },
  { id: 'side', src: 'assets/real/studio-side.webp', name: 'من الجنب', spots: [{ area: 'engine', x: 14.9, y: 52.7 }, { area: 'electrical', x: 10.5, y: 56.6 }, { area: 'glass', x: 34.5, y: 42.7 }, { area: 'cabin', x: 57.2, y: 43.3 }, { area: 'transmission', x: 32.7, y: 72.6 }, { area: 'wheels', x: 16.8, y: 75.0 }, { area: 'fuel', x: 82.1, y: 55.6 }, { area: 'sensors', x: 92.9, y: 69.4 }] },
  { id: 'rear34', src: 'assets/real/studio-rear34.webp', name: 'زاوية خلفية', spots: [{ area: 'fuel', x: 36.7, y: 51.8 }, { area: 'electrical', x: 48.1, y: 56.2 }, { area: 'wheels', x: 35.3, y: 73.9 }, { area: 'sensors', x: 61.2, y: 78.2 }, { area: 'glass', x: 55.1, y: 35.1 }, { area: 'cabin', x: 31.7, y: 37.7 }] },
  { id: 'rear', src: 'assets/real/studio-rear.webp', name: 'من ورا', spots: [{ area: 'electrical', x: 30.9, y: 50.6 }, { area: 'glass', x: 49.9, y: 34.7 }, { area: 'sensors', x: 30.9, y: 76.5 }, { area: 'fuel', x: 57.1, y: 86.1 }] }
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
