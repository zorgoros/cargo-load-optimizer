import { Language, translations } from '../i18n/translations';
import { CargoItemDefinition, LoadOption, VehicleDefinition } from '../types/cargo';

export type ReportOption = Pick<LoadOption, 'label' | 'vehicle' | 'cargo' | 'mix' | 'result'>;
export interface ReportTable { title: string; head: string[]; rows: (string | number)[][] }
type Num = (v: number, digits?: number) => string | number;

const name = (lang: Language, x: { id: string; name: string }) => (translations[lang] as any)[x.id] || x.name;

export const rotationText = (c: CargoItemDefinition, lang: Language) => {
  const t = translations[lang];
  return c.rotation === 'upright_only' ? t.rotUpright : c.rotation === 'side_tilt_allowed' ? t.rotSide : t.rotFull;
};

export const loadingHeightText = (v: VehicleDefinition, lang: Language, num: Num, unit = '') => {
  const t = translations[lang];
  return v.allowOverHeight && v.maxLoadingHeight ? `${num(v.maxLoadingHeight)}${unit} (${t.overHeight})` : `${num(v.internalHeight)}${unit} (${t.wallEdge})`;
};

// Several options compared: each report section is one table with a row per option, built here once so the
// print, Word and Excel say the same thing in the same order (owner, 2026-11-21). `ltr` keeps sizes left to right.
export function comparisonTables(options: ReportOption[], lang: Language, num: Num, ltr: (s: string) => string = (s) => s) {
  const t = translations[lang];
  const pct = (v: number) => `${num(v, 1)}${lang === 'fa' ? '٪' : '%'}`;
  const size = (a: number, b: number, c: number) => ltr(`${a}×${b}×${c}`);
  const metres = (mm: number) => (mm / 1000).toFixed(2);

  const specs: ReportTable[] = [
    {
      title: t.vehicleSpecs,
      head: [t.colOption, t.colVehicle, t.internalDimsM, t.loadingHeightMm, t.maxPayloadT],
      rows: options.map(({ label, vehicle: v }) => [
        label, name(lang, v), ltr(`${metres(v.internalLength)}×${metres(v.internalWidth)}×${metres(v.internalHeight)}`),
        loadingHeightText(v, lang, num), num(v.maxPayloadKg / 1000, 1),
      ]),
    },
    {
      title: t.cargoSpecs,
      head: [t.colOption, t.colPackage, t.colSize, `${t.weightPerPackage} (kg)`, t.colRotation],
      // A mixed load takes a row per type; its option label sits on the first.
      rows: options.flatMap((o) => (o.mix ?? [{ cargo: o.cargo, count: 0 }]).map((m, i) => [
        i ? '' : o.label, o.mix ? `${name(lang, m.cargo)} (×${num(m.count)})` : name(lang, m.cargo),
        size(m.cargo.length, m.cargo.width, m.cargo.height), num(m.cargo.weightKg, 1), rotationText(m.cargo, lang),
      ])),
    },
    {
      title: t.resultsTitle,
      head: [t.colOption, t.colCount, t.colWeightT, t.colWeightPct, t.colVolumeM3, t.colVolumePct, t.colVoidM3],
      rows: options.map(({ label, result: r }) => [
        label, num(r.totalBoxesCount), num(r.totalWeightKg / 1000, 2), pct(r.weightUtilizationPercent),
        num(r.totalVolumeM3, 2), pct(r.volumeUtilizationPercent), num(r.remainingVolumeM3, 2),
      ]),
    },
  ];

  const balance: ReportTable[] = [
    {
      title: t.axleBalanceTitle,
      head: [t.colOption, t.colFrontBogie, t.colRearBogie, t.colCgLong, t.colCgLat],
      rows: options.map(({ label, result: { balance: b } }) => [
        label, `${num(b.frontBogieLoadKg / 1000, 2)} (${pct(b.frontBogiePercent)})`, `${num(b.rearBogieLoadKg / 1000, 2)} (${pct(b.rearBogiePercent)})`,
        num(b.cgLongitudinalOffsetMm), num(b.cgLateralOffsetMm),
      ]),
    },
    {
      title: `${t.gapsTitle} (mm)`,
      head: [t.colOption, t.front, t.rear, t.left, t.right, t.top, t.colLoadSize],
      rows: options.map(({ label, result: { gaps: g } }) => (g
        ? [label, num(g.front), num(g.rear), num(g.left), num(g.right), num(g.top), size(g.loadLength, g.loadWidth, g.loadHeight)]
        : [label, '—', '—', '—', '—', '—', '—'])),
    },
  ];

  return { specs, balance };
}
