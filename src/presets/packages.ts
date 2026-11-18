import { CargoItemDefinition } from '../types/cargo';

export const STANDARD_PACKAGES: CargoItemDefinition[] = [
  {
    id: 'pack_cotton_bale',
    name: 'عدل پنبه فشرده استاندارد (Cotton Bale)',
    category: 'bale',
    length: 1400,
    width: 530,
    height: 700,
    weightKg: 225,
    rotation: 'full_3d', // پنبه به راحتی می‌تواند در هر جهتی بچرخد یا به پهلو قرار گیرد
    color: '#fef08a', // زرد روشن ملایم
    requestedQuantity: 0, // auto
  },
  {
    id: 'pack_euro_pallet',
    name: 'پالت یورو بارگیری‌شده (Euro Pallet - 1200×800)',
    category: 'pallet',
    length: 1200,
    width: 800,
    height: 1450, // ارتفاع بار روی پالت
    weightKg: 650,
    rotation: 'upright_only', // پالت نباید کج شود یا وارونه قرار گیرد
    color: '#38bdf8', // آبی روشن
    requestedQuantity: 0,
  },
  {
    id: 'pack_iso_pallet',
    name: 'پالت استاندارد صنعتی (ISO Pallet - 1200×1000)',
    category: 'pallet',
    length: 1200,
    width: 1000,
    height: 1500,
    weightKg: 850,
    rotation: 'upright_only',
    color: '#818cf8', // بنفش نیلی
    requestedQuantity: 0,
  },
  {
    id: 'pack_drum_200l',
    name: 'بشکه استاندارد ۲۲۰ لیتری فلزی (Drum)',
    category: 'drum',
    length: 600,
    width: 600,
    height: 900,
    weightKg: 220,
    rotation: 'upright_only', // بشکه به خاطر خطر نشت باید کاملاً صاف بایستد
    color: '#f87171', // قرمز ملایم
    requestedQuantity: 0,
  },
  {
    id: 'pack_big_bag_1t',
    name: 'کیسه جامبوبگ ۱ تنی (Big Bag)',
    category: 'big_bag',
    length: 950,
    width: 950,
    height: 1100,
    weightKg: 1000,
    rotation: 'upright_only',
    color: '#34d399', // سبز ملایم
    requestedQuantity: 0,
  },
  {
    id: 'pack_carton_standard',
    name: 'کارتن مادر بسته‌بندی صادراتی (Master Carton)',
    category: 'box',
    length: 600,
    width: 400,
    height: 400,
    weightKg: 18,
    rotation: 'side_tilt_allowed', // به پهلو خوابیدن مجاز است
    color: '#fbbf24', // کهربایی
    requestedQuantity: 0,
  }
];
