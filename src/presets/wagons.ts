import { VehicleDefinition } from '../types/cargo';

export const STANDARD_WAGONS: VehicleDefinition[] = [
  {
    id: 'wagon_covered_4axle',
    name: 'واگن مسقف ۴ محوره استاندارد (راه‌آهن)',
    category: 'wagon',
    description: 'واگن سرپوشیده استاندارد مناسب غلات کیسه‌ای، کارتن، عدل و بارهای آسیب‌پذیر در برابر شرایط جوی',
    internalLength: 13800,  // 13.8 m
    internalWidth: 2750,    // 2.75 m
    internalHeight: 2800,   // 2.8 m
    allowOverHeight: false,
    maxLoadingHeight: 2800,
    maxPayloadKg: 62000,    // 62 tons
    tareWeightKg: 22000,
    volumeM3: 106.2,
    doorWidth: 2000,
    doorHeight: 2300,
    bogieDistance: 9200,
  },
  {
    id: 'wagon_high_sided_4axle',
    name: 'واگن لبه‌بلند ۴ محوره (Open High-Sided)',
    category: 'wagon',
    description: 'واگن بدون سقف با دیواره‌های بلند (طول ۱۲۷۷۰، عرض ۲۷۸۰، ارتفاع ۱۹۶۰) با قابلیت تعیین سقف بارگیری فراتر از لبه',
    internalLength: 12770,  // دقیقاً ۱۲۷۷۰ میلی‌متر
    internalWidth: 2780,    // دقیقاً ۲۷۸۰ میلی‌متر
    internalHeight: 1960,   // دقیقاً ۱۹۶۰ میلی‌متر (ارتفاع لبه واگن)
    allowOverHeight: false, // پیش‌فرض: محدود به لبه دیواره
    maxLoadingHeight: 2800, // سقف مجاز در صورت بارگیری فراتر از لبه (مطابق گیج راه‌آهن)
    maxPayloadKg: 67000,    // 67 tons
    tareWeightKg: 21500,
    volumeM3: 69.58,        // حجم تا لبه دیواره
    bogieDistance: 8500,
  },
  {
    id: 'wagon_covered_large',
    name: 'واگن مسقف حجیم طول بلند (طول ۱۵.۷ متر)',
    category: 'wagon',
    description: 'واگن مسقف با ظرفیت حجمی بالا مناسب بارهای با چگالی پایین، کارتن‌های سبک و عدل‌های حجیم',
    internalLength: 15720,  // 15.72 m
    internalWidth: 2760,    // 2.76 m
    internalHeight: 2950,   // 2.95 m
    allowOverHeight: false,
    maxLoadingHeight: 2950,
    maxPayloadKg: 66000,    // 66 tons
    tareWeightKg: 24000,
    volumeM3: 128.0,
    doorWidth: 2100,
    doorHeight: 2400,
    bogieDistance: 10800,
  },
  {
    id: 'wagon_flat_60ft',
    name: 'واگن کفی ۶۰ فوت (Flatcar)',
    category: 'wagon',
    description: 'واگن مسطح کفی بدون دیواره با گیج بارگیری آزاد تا ۲.۸۰ متر ارتفاع',
    internalLength: 18400,  // 18.4 m
    internalWidth: 2900,    // 2.9 m
    internalHeight: 800,    // لبه پایه
    allowOverHeight: true,  // در واگن کفی بارگیری به طور طبیعی از لبه رد می‌شود
    maxLoadingHeight: 2800, // سقف ارتفاع بارگیری روی کفی
    maxPayloadKg: 70000,    // 70 tons
    tareWeightKg: 21000,
    volumeM3: 149.4,
    bogieDistance: 13000,
  }
];
