import { VehicleDefinition } from '../types/cargo';

export const STANDARD_CONTAINERS: VehicleDefinition[] = [
  {
    id: 'container_20ft',
    name: 'کانتینر ۲۰ فوت استاندارد (20ft Dry)',
    category: 'container',
    description: 'کانتینر استاندارد دریایی و ریلی برای کالاهای سنگین و چگال',
    internalLength: 5898,   // 5.9 m
    internalWidth: 2352,    // 2.35 m
    internalHeight: 2393,   // 2.39 m
    maxPayloadKg: 28200,    // 28.2 tons
    tareWeightKg: 2280,
    volumeM3: 33.2,
    doorWidth: 2340,
    doorHeight: 2280,
  },
  {
    id: 'container_40ft',
    name: 'کانتینر ۴۰ فوت استاندارد (40ft Dry)',
    category: 'container',
    description: 'کانتینر استاندارد پرکاربرد برای بارهای عمومی با حجم متوسط',
    internalLength: 12032,  // 12.03 m
    internalWidth: 2352,    // 2.35 m
    internalHeight: 2393,   // 2.39 m
    maxPayloadKg: 26680,    // 26.68 tons
    tareWeightKg: 3800,
    volumeM3: 67.7,
    doorWidth: 2340,
    doorHeight: 2280,
  },
  {
    id: 'container_40ft_hc',
    name: 'کانتینر ۴۰ فوت های‌کیوب (40ft High Cube)',
    category: 'container',
    description: 'کانتینر ۴۰ فوت با ارتفاع سقف بلندتر، مناسب پالت‌ها و کالاهای با ارتفاع زیاد',
    internalLength: 12032,  // 12.03 m
    internalWidth: 2352,    // 2.35 m
    internalHeight: 2698,   // 2.70 m (ارتفاع بیشتر)
    maxPayloadKg: 26580,    // 26.58 tons
    tareWeightKg: 3900,
    volumeM3: 76.3,
    doorWidth: 2340,
    doorHeight: 2585,
  },
  {
    id: 'container_45ft_hc',
    name: 'کانتینر ۴۵ فوت های‌کیوب (45ft High Cube)',
    category: 'container',
    description: 'کانتینر فوق عریض و طویل برای حداکثر حجم بارگیری در مسیرهای ترانزیتی بین‌المللی',
    internalLength: 13556,  // 13.55 m
    internalWidth: 2352,    // 2.35 m
    internalHeight: 2698,   // 2.70 m
    maxPayloadKg: 27860,    // 27.86 tons
    tareWeightKg: 4740,
    volumeM3: 86.0,
    doorWidth: 2340,
    doorHeight: 2585,
  }
];
