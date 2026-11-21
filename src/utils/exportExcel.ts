import * as XLSX from 'xlsx';
import { Language, translations } from '../i18n/translations';
import { comparisonTables, ReportOption } from './reportTables';

// One option: a parameter / value summary. Several: the report's tables, a row per option, and one manifest with an option column.
export function exportToExcel(options: ReportOption[], lang: Language) {
  const t = translations[lang];
  const wb = XLSX.utils.book_new();
  const { vehicle, cargo, result, mix } = options[0];
  const multi = options.length > 1;
  const round = (v: number, d = 0) => Math.round(v * 10 ** d) / 10 ** d; // Excel keeps numbers as numbers
  const tables = multi ? comparisonTables(options, lang, round) : null;

  // 1. Summary Sheet
  const summaryData = tables ? [
    [t.appTitle],
    ...[...tables.specs, ...tables.balance].flatMap(({ title, head, rows }) => [[], [title], head, ...rows]),
  ] : [
    [t.appTitle],
    [],
    [lang === 'fa' ? 'اطلاعات ناوگان و کالا' : 'Fleet & Cargo Specifications', ''],
    [lang === 'fa' ? 'نام بارگیر' : 'Vehicle Name', vehicle.name],
    [lang === 'fa' ? 'ابعاد داخلی (متر)' : 'Internal Dimensions (m)', `${vehicle.internalLength / 1000} × ${vehicle.internalWidth / 1000} × ${vehicle.internalHeight / 1000}`],
    [lang === 'fa' ? 'حداکثر تناژ مجاز (تن)' : 'Max Payload (tons)', (vehicle.maxPayloadKg / 1000).toFixed(2)],
    ...(mix
      ? mix.map((m) => [m.cargo.name, `${m.count} × ${m.cargo.length} × ${m.cargo.width} × ${m.cargo.height} mm, ${m.cargo.weightKg} kg`])
      : [
          [lang === 'fa' ? 'نام بسته' : 'Cargo Package', cargo.name],
          [lang === 'fa' ? 'ابعاد بسته (میلی‌متر)' : 'Package Dimensions (mm)', `${cargo.length} × ${cargo.width} × ${cargo.height}`],
          [lang === 'fa' ? 'وزن هر واحد (کیلوگرم)' : 'Unit Weight (kg)', cargo.weightKg],
        ]),
    [],
    [lang === 'fa' ? 'خلاصه نتایج محاسبات' : 'Loading Results Summary', ''],
    [lang === 'fa' ? 'تعداد کل بسته‌های جاگرفته' : 'Total Boxes Loaded', result.totalBoxesCount],
    [lang === 'fa' ? 'وزن کل بارگیری‌شده (تن)' : 'Total Loaded Weight (tons)', (result.totalWeightKg / 1000).toFixed(2)],
    [t.weightUtilization, `${result.weightUtilizationPercent}%`],
    [lang === 'fa' ? 'حجم کل بارگیری‌شده (متر مکعب)' : 'Total Loaded Volume (m³)', result.totalVolumeM3],
    [t.volumeUtilization, `${result.volumeUtilizationPercent}%`],
    [t.remainingWeight, `${(result.remainingWeightKg / 1000).toFixed(2)} ${t.tons}`],
    [t.remainingVolume, `${result.remainingVolumeM3} ${t.m3}`],
    [],
    [lang === 'fa' ? 'توازن بوژی‌ها و مرکز ثقل' : 'Axle Load & Center of Gravity', ''],
    [lang === 'fa' ? 'بار بوژی جلو' : 'Front Bogie Load', `${(result.balance.frontBogieLoadKg / 1000).toFixed(2)} ${t.tons} (${result.balance.frontBogiePercent}%)`],
    [lang === 'fa' ? 'بار بوژی عقب' : 'Rear Bogie Load', `${(result.balance.rearBogieLoadKg / 1000).toFixed(2)} ${t.tons} (${result.balance.rearBogiePercent}%)`],
    [lang === 'fa' ? 'انحراف طولی مرکز ثقل (mm)' : 'Longitudinal CG Offset (mm)', result.balance.cgLongitudinalOffsetMm],
    [lang === 'fa' ? 'انحراف عرضی مرکز ثقل (mm)' : 'Lateral CG Offset (mm)', result.balance.cgLateralOffsetMm],
    ...(result.gaps ? [
      [],
      [t.gapsTitle + ' (mm)', ''],
      ...([[t.front, result.gaps.front, result.gaps.loadWidth, result.gaps.loadHeight], [t.rear, result.gaps.rear, result.gaps.loadWidth, result.gaps.loadHeight],
        [t.left, result.gaps.left, result.gaps.loadLength, result.gaps.loadHeight], [t.right, result.gaps.right, result.gaps.loadLength, result.gaps.loadHeight],
        [t.top, result.gaps.top, result.gaps.loadLength, result.gaps.loadWidth]] as const).map(([side, gap, a, b]) => [side, gap, `${a} × ${b}`]),
    ] : []),
  ];

  const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
  XLSX.utils.book_append_sheet(wb, wsSummary, lang === 'fa' ? 'خلاصه مانیفست' : 'Summary');

  // 2. Itemized Manifest Sheet
  const headers = [
    t.boxNumber,
    t.boxName,
    t.layer,
    lang === 'fa' ? 'موقعیت X طولی (mm)' : 'Pos X (mm)',
    lang === 'fa' ? 'موقعیت Y ارتفاع (mm)' : 'Pos Y (mm)',
    lang === 'fa' ? 'موقعیت Z عرضی (mm)' : 'Pos Z (mm)',
    lang === 'fa' ? 'طول بعد از چیدمان (mm)' : 'Length (mm)',
    lang === 'fa' ? 'ارتفاع بعد از چیدمان (mm)' : 'Height (mm)',
    lang === 'fa' ? 'عرض بعد از چیدمان (mm)' : 'Width (mm)',
    lang === 'fa' ? 'وزن (kg)' : 'Weight (kg)',
    lang === 'fa' ? 'جهت‌گیری' : 'Orientation',
  ];

  const boxesData = options.flatMap((o) => o.result.placedBoxes.map((b, idx) => [
    ...(multi ? [o.label] : []),
    idx + 1,
    b.name,
    b.layerIndex,
    b.x,
    b.y,
    b.z,
    b.dimX,
    b.dimY,
    b.dimZ,
    b.weightKg,
    b.orientationName,
  ]));

  const wsBoxes = XLSX.utils.aoa_to_sheet([[...(multi ? [t.colOption] : []), ...headers], ...boxesData]);
  XLSX.utils.book_append_sheet(wb, wsBoxes, lang === 'fa' ? 'اقلام بارگیری‌شده' : 'Itemized Manifest');

  // Generate and trigger download
  const fileName = `Stowage_Plan_${vehicle.id}_${Date.now()}.xlsx`;
  XLSX.writeFile(wb, fileName);
}
