import { Forklift, Package, Scale, Shield, type LucideIcon } from 'lucide-react';
import {
  AlignmentStrategy,
  CargoItemDefinition,
  PackingResult,
  VehicleDefinition,
  WallClearance,
} from '../types/cargo';
import { packMixed, packVehicle } from './packer';

export interface PackingScenario {
  id: string;
  nameKey: 'scenarioMaxVolume' | 'scenarioBalancedAxles' | 'scenarioForklift' | 'scenarioLowStack';
  descriptionFa: string;
  descriptionEn: string;
  icon: LucideIcon;
  result: PackingResult;
  clearance: WallClearance;
  alignment: AlignmentStrategy;
}

// One package type, or (mixed) all of them in one vehicle: the same four scenarios either way.
export function generateSmartScenarios(
  vehicle: VehicleDefinition,
  cargos: CargoItemDefinition[],
  baseClearance: WallClearance,
  mixed = false
): PackingScenario[] {
  const pack = (cs: CargoItemDefinition[], a: AlignmentStrategy) =>
    mixed ? packMixed(vehicle, cs, baseClearance, a) : packVehicle(vehicle, cs[0], baseClearance, a);

  // Scenario 1: Maximum Volume Utilization (تراکم حداکثری)
  const maxVolAlignment: AlignmentStrategy = { longitudinal: 'center', lateral: 'center' };
  const resMaxVol = pack(cargos, maxVolAlignment);

  // Scenario 2: Perfect Axle Balance (توازن دقیق ۵۰:۵۰ روی بوژی‌ها)
  const balancedAlignment: AlignmentStrategy = { longitudinal: 'balanced_axles', lateral: 'center' };
  const resBalanced = pack(cargos, balancedAlignment);

  // Scenario 3: Forklift Ergonomics / Fast Unloading (سهولت بارگیری لیفتراک از سمت درب)
  const forkliftAlignment: AlignmentStrategy = { longitudinal: 'front', lateral: 'center' };
  const resForklift = pack(cargos, forkliftAlignment);

  // Scenario 4: Low Stacking Height / Minimal Crush Pressure (حداکثر ثبات و حداقل فشار روی لایه‌های زیرین)
  const lowStackCargos: CargoItemDefinition[] = cargos.map((cargo) => ({
    ...cargo,
    maxStackLayers: Math.max(1, Math.floor(vehicle.internalHeight / cargo.height) - 1),
  }));
  const resLowStack = pack(lowStackCargos, {
    longitudinal: 'balanced_axles',
    lateral: 'center',
  });

  return [
    {
      id: 'max_volume',
      nameKey: 'scenarioMaxVolume',
      descriptionFa: 'چیدمان با بیشترین تراکم هندسی و حداکثر تعداد بسته ممکن در کل فضای بارگیر.',
      descriptionEn: 'Highest packing density and maximum package count in available space.',
      icon: Package,
      result: resMaxVol,
      clearance: baseClearance,
      alignment: maxVolAlignment,
    },
    {
      id: 'balanced_axles',
      nameKey: 'scenarioBalancedAxles',
      descriptionFa: 'توزیع یکنواخت ۵۰:۵۰ بار روی بوژی‌های واگن، جهت بیشترین پایداری دینامیکی و ایمنی خط.',
      descriptionEn: 'Strict 50:50 axle load distribution between bogies for maximum rail safety.',
      icon: Scale,
      result: resBalanced,
      clearance: baseClearance,
      alignment: balancedAlignment,
    },
    {
      id: 'forklift_ergonomics',
      nameKey: 'scenarioForklift',
      descriptionFa: 'تمرکز بارگیری از سمت درب ورودی جهت سهولت و سرعت عمل بالای لیفتراک حین تخلیه.',
      descriptionEn: 'Cargo positioned starting from the door frame for rapid forklift operations.',
      icon: Forklift,
      result: resForklift,
      clearance: baseClearance,
      alignment: forkliftAlignment,
    },
    {
      id: 'low_stacking',
      nameKey: 'scenarioLowStack',
      descriptionFa: 'کاهش تعداد طبقات عمودی جهت جلوگیری از تغییر شکل یا آسیب به کالاهای شکننده.',
      descriptionEn: 'Restricts vertical stacking layers to eliminate crushing pressure.',
      icon: Shield,
      result: resLowStack,
      clearance: baseClearance,
      alignment: { longitudinal: 'balanced_axles', lateral: 'center' },
    },
  ];
}
