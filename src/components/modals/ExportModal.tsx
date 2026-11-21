import { ClipboardList, FileSpreadsheet, FileText, Printer, Settings, X } from 'lucide-react';
import React, { useState } from 'react';
import { AppTheme } from './SettingsModal';
import { PrintableSchematics } from '../2d/PrintableSchematics';
import { CaseRow } from '../panels/CasesPanel';
import { GapRow } from '../panels/AlignmentAndClearancePanel';
import { Language, translations } from '../../i18n/translations';
import { getThemeClasses } from '../../styles/themeClasses';
import { CargoItemDefinition, PackingResult, VehicleDefinition } from '../../types/cargo';
import { exportToExcel } from '../../utils/exportExcel';
import { exportToWord } from '../../utils/exportWord';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  vehicle: VehicleDefinition;
  cargo: CargoItemDefinition;
  mix?: { cargo: CargoItemDefinition; count: number }[]; // a mixed load: each type, its count, one package's weight
  result: PackingResult;
  compare?: { cargos: CargoItemDefinition[]; results: PackingResult[]; active: number }; // each package alone in this vehicle
  cases?: { rows: CaseRow[]; active: number }; // whole setups side by side
  gapRows?: GapRow[]; // every option's gaps, cases then packages
  lang: Language;
  snapshot3D?: string;
  theme?: AppTheme;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  vehicle,
  cargo,
  mix,
  result,
  compare,
  cases,
  gapRows = [],
  lang,
  snapshot3D,
  theme = 'dark',
}) => {
  // Configurable export options
  const [includeSpecs, setIncludeSpecs] = useState<boolean>(true);
  const [includeBalance, setIncludeBalance] = useState<boolean>(true);
  const [includeSchematics, setIncludeSchematics] = useState<boolean>(true);
  const [showTop, setShowTop] = useState<boolean>(true);
  const [showSide, setShowSide] = useState<boolean>(true);
  const [showFront, setShowFront] = useState<boolean>(true);
  const [includeSnapshot3D, setIncludeSnapshot3D] = useState<boolean>(true);
  const [includeManifest, setIncludeManifest] = useState<boolean>(true);

  if (!isOpen) return null;
  const t = translations[lang];
  const tc = getThemeClasses(theme);
  const isRtl = lang === 'fa';

  const handlePrintPDF = () => {
    window.print();
  };

  const handleDownloadExcel = () => {
    exportToExcel(vehicle, cargo, result, lang, mix);
  };

  const handleDownloadWord = () => {
    exportToWord(
      vehicle,
      cargo,
      result,
      lang,
      includeSnapshot3D ? snapshot3D : undefined,
      mix
    );
  };

  const vehicleName = (t as any)[vehicle.id] || vehicle.name;
  const cargoName = (t as any)[cargo.id] || cargo.name;

  // Comparisons print as one table, a row per option, ahead of the detail of the open one (owner, 2026-11-19).
  const num = (v: number, digits = 0) => v.toLocaleString(isRtl ? 'fa-IR' : 'en-US', { maximumFractionDigits: digits });
  const pct = (v: number) => `${num(v, 1)}${isRtl ? '٪' : '%'}`;
  const ltr = (s: string) => `\u2066${s}\u2069`; // sizes and bogie splits read left to right inside a Persian row
  const isWagon = vehicle.category === 'wagon';
  const bogies = (r: PackingResult, wagon: boolean) => (wagon && r.totalBoxesCount ? ltr(`${num(r.balance.frontBogiePercent)}/${num(r.balance.rearBogiePercent)}`) : '—');
  const figures = (r: PackingResult) => [num(r.totalBoxesCount), num(r.totalWeightKg / 1000, 1), pct(r.volumeUtilizationPercent), pct(r.weightUtilizationPercent)];
  const sideBySide = (title: string, head: string[], rows: string[][], isActive: (i: number) => boolean) => (
    <div className="space-y-1.5 text-xs">
      <h4 className="font-bold text-slate-800">{title}</h4>
      <table className={`w-full ${isRtl ? 'text-right' : 'text-left'} text-[11px] border border-slate-300`}>
        <thead><tr className="bg-slate-100 text-slate-700">{head.map((h) => <th key={h} className="p-1.5 border border-slate-300">{h}</th>)}</tr></thead>
        <tbody>{rows.map((row, i) => (
          <tr key={i} className={isActive(i) ? 'font-bold' : ''}>{row.map((v, j) => <td key={j} className="p-1.5 border border-slate-300">{v}</td>)}</tr>
        ))}</tbody>
      </table>
      <p className="text-[10px] text-slate-500">{t.reportActiveRow}</p>
    </div>
  );

  const modalBg =
    theme === 'light'
      ? 'bg-white border-slate-300 text-slate-800'
      : theme === 'contrast'
      ? 'bg-black border-2 border-yellow-400 text-yellow-300'
      : 'bg-slate-900 border-slate-700 text-slate-100';

  const modalHeaderBg =
    theme === 'light'
      ? 'bg-slate-50 border-b border-slate-200'
      : theme === 'contrast'
      ? 'bg-black border-b-2 border-yellow-400'
      : 'bg-slate-950 border-b border-slate-800';

  const toolbarBg =
    theme === 'light'
      ? 'bg-slate-100/90 border-b border-slate-200 text-slate-700'
      : theme === 'contrast'
      ? 'bg-neutral-900 border-b border-yellow-400 text-yellow-300'
      : 'bg-slate-950/90 border-b border-slate-800 text-slate-300';

  const viewerContainerBg =
    theme === 'light'
      ? 'bg-slate-200/50'
      : theme === 'contrast'
      ? 'bg-neutral-950'
      : 'bg-slate-950/60';

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className={`${modalBg} border w-full max-w-5xl max-h-[96vh] rounded-2xl flex flex-col shadow-2xl overflow-hidden my-auto transition-colors`}>
        {/* Header Bar */}
        <div className={`p-3.5 flex items-center justify-between ${modalHeaderBg} sticky top-0 z-20`}>
          <div className="flex items-center gap-2">
            <ClipboardList className="w-5 h-5 shrink-0 text-sky-500" />
            <div>
              <h3 className={`text-sm font-bold ${tc.textPrimary}`}>
                {t.exportModalTitle}
              </h3>
              <p className={`text-[11px] ${tc.textSecondary}`}>
                {t.exportModalSubtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadExcel}
              className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-1 shadow transition-all"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
              <span>Excel</span>
            </button>

            <button
              onClick={handleDownloadWord}
              className="px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white flex items-center gap-1 shadow transition-all"
            >
              <FileText className="w-3.5 h-3.5 shrink-0" />
              <span>Word</span>
            </button>

            <button
              onClick={handlePrintPDF}
              className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white flex items-center gap-1 shadow transition-all"
            >
              <Printer className="w-3.5 h-3.5 shrink-0" />
              <span>{t.exportPDF}</span>
            </button>

            <button
              onClick={onClose}
              className={`p-1 rounded-lg transition-colors ml-1 ${tc.textSecondary} hover:${tc.textPrimary}`}
            aria-label={t.close}
            >
              <X className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>

        {/* Options Customizer Toolbar */}
        <div className={`${toolbarBg} p-3 px-6 flex flex-wrap items-center gap-4 text-xs select-none`}>
          <span className="font-bold text-sky-500 flex items-center gap-1">
            <Settings className="w-3.5 h-3.5 shrink-0" />
            <span>{isRtl ? 'بخش‌های مندرج در گزارش:' : 'Report Sections:'}</span>
          </span>

          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={includeSpecs}
              onChange={(e) => setIncludeSpecs(e.target.checked)}
              className="rounded bg-slate-900 border-slate-700 text-sky-500 focus:ring-0"
            />
            <span>{isRtl ? 'مشخصات فنی و بهره‌وری' : 'Technical Specs'}</span>
          </label>

          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={includeBalance}
              onChange={(e) => setIncludeBalance(e.target.checked)}
              className="rounded bg-slate-900 border-slate-700 text-sky-500 focus:ring-0"
            />
            <span>{isRtl ? 'توازن بوژی‌ها (UIC)' : 'Bogie Load Balance'}</span>
          </label>

          {/* Schematics and sub-toggles */}
          <div className={`flex items-center gap-2 ${isRtl ? 'border-r pr-3' : 'border-l pl-3'} ${tc.divider}`}>
            <label className="flex items-center gap-1.5 cursor-pointer font-medium text-amber-500">
              <input
                type="checkbox"
                checked={includeSchematics}
                onChange={(e) => setIncludeSchematics(e.target.checked)}
                className="rounded bg-slate-900 border-slate-700 text-amber-500 focus:ring-0"
              />
              <span>{isRtl ? 'نماهای شماتیک ۲ بعدی:' : '2D Schematics:'}</span>
            </label>

            {includeSchematics && (
              <div className="flex items-center gap-2 text-[11px]">
                <label className="flex items-center gap-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showTop}
                    onChange={(e) => setShowTop(e.target.checked)}
                    className="rounded bg-slate-900 border-slate-700 text-sky-500"
                  />
                  <span>{isRtl ? 'پلان بالا' : 'Top'}</span>
                </label>
                <label className="flex items-center gap-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showSide}
                    onChange={(e) => setShowSide(e.target.checked)}
                    className="rounded bg-slate-900 border-slate-700 text-sky-500"
                  />
                  <span>{isRtl ? 'مقطع پهلو' : 'Side'}</span>
                </label>
                <label className="flex items-center gap-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showFront}
                    onChange={(e) => setShowFront(e.target.checked)}
                    className="rounded bg-slate-900 border-slate-700 text-sky-500"
                  />
                  <span>{isRtl ? 'نمای روبرو' : 'Front'}</span>
                </label>
              </div>
            )}
          </div>

          <label className={`flex items-center gap-1.5 cursor-pointer font-medium text-emerald-500 ${isRtl ? 'border-r pr-3' : 'border-l pl-3'} ${tc.divider}`}>
            <input
              type="checkbox"
              checked={includeSnapshot3D}
              onChange={(e) => setIncludeSnapshot3D(e.target.checked)}
              className="rounded bg-slate-900 border-slate-700 text-emerald-500 focus:ring-0"
            />
            <span>{isRtl ? 'عکس پرسپکتیو ۳ بعدی (قبل از جدول اقلام)' : '3D Photo (Before Manifest)'}</span>
          </label>

          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={includeManifest}
              onChange={(e) => setIncludeManifest(e.target.checked)}
              className="rounded bg-slate-900 border-slate-700 text-sky-500 focus:ring-0"
            />
            <span>{isRtl ? 'جدول تفکیکی اقلام چیده‌شده' : 'Manifest Table'}</span>
          </label>
        </div>

        {/* Scrollable Document Container */}
        <div className={`p-4 sm:p-6 overflow-y-auto ${viewerContainerBg} flex justify-center`}>
          {/* Printable White Paper Sheet (Looks like real crisp paper both on screen and print) */}
          <div
            id="print-area"
            dir={isRtl ? 'rtl' : 'ltr'}
            className="w-full max-w-4xl bg-white text-slate-900 rounded-xl p-6 sm:p-8 space-y-6 shadow-xl border border-slate-300"
          >
            {/* 1. Header Banner */}
            <div className="border-b-2 border-sky-600 pb-3 flex justify-between items-end">
              <div>
                <h2 className="text-xl font-black text-sky-700">
                  {t.appTitle}
                </h2>
                <p className="text-xs text-slate-600 mt-1">
                  {isRtl
                    ? 'طرح رسمی چیدمان بار و مانیفست فنی ریلی / کانتینری'
                    : 'Official Cargo Stowage Plan & Technical Railway / Container Manifest'}
                </p>
              </div>
              <div className="text-start text-xs text-slate-600 font-mono">
                <p>{isRtl ? 'تاریخ:' : 'Date:'} {new Date().toLocaleDateString(isRtl ? 'fa-IR' : 'en-US')}</p>
                <p>{isRtl ? 'ناوگان:' : 'Fleet:'} {vehicleName}</p>
              </div>
            </div>

            {cases && sideBySide(
              t.casesTitle,
              [t.caseN, t.colVehicle, t.colLoad, t.colCount, t.colWeightT, t.colVolumePct, t.colWeightPct, t.colBogies],
              cases.rows.map((c, i) => [`${num(i + 1)}. ${c.name}`, c.vehicle, c.load, ...figures(c.result), bogies(c.result, c.isWagon)]),
              (i) => i === cases.active
            )}
            {compare && sideBySide(
              t.reportCompareTitle,
              [t.colPackage, t.colSize, `${t.weightPerPackage} (kg)`, t.colCount, t.colWeightT, t.colVolumePct, t.colWeightPct, ...(isWagon ? [t.colBogies] : [])],
              compare.results.map((r, i) => {
                const c = compare.cargos[i];
                const each = c.weightMode === 'total' && r.totalBoxesCount ? r.totalWeightKg / r.totalBoxesCount : c.weightKg;
                return [`${num(i + 1)}. ${(t as any)[c.id] || c.name}`, ltr(`${c.length}×${c.width}×${c.height}`), num(each, 1), ...figures(r), ...(isWagon ? [bogies(r, true)] : [])];
              }),
              (i) => i === compare.active
            )}
            {gapRows.length > 1 && sideBySide(
              `${t.gapsTitle} (mm)`,
              [t.colOption, t.front, t.rear, t.left, t.right, t.top],
              gapRows.map((r) => [r.label, ...(r.gaps ? [r.gaps.front, r.gaps.rear, r.gaps.left, r.gaps.right, r.gaps.top].map((g) => num(g)) : ['—', '—', '—', '—', '—'])]),
              (i) => gapRows[i].active
            )}

            {/* 2. Specs Tables */}
            {includeSpecs && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  {/* Vehicle Spec */}
                  <div className="border border-slate-300 rounded-lg p-3 bg-slate-50">
                    <h4 className="font-bold text-sky-800 border-b border-slate-300 pb-1 flex items-center gap-1">
                      <span>{t.vehicleSpecs}</span>
                    </h4>
                    <table className="w-full mt-2 text-xs">
                      <tbody>
                        <tr className="border-b border-slate-200">
                          <td className="py-1 text-slate-600">{isRtl ? 'نام بارگیر:' : 'Vehicle Name:'}</td>
                          <td className="py-1 font-bold text-slate-900">{vehicleName}</td>
                        </tr>
                        <tr className="border-b border-slate-200">
                          <td className="py-1 text-slate-600">{isRtl ? 'ابعاد مفید داخلی:' : 'Internal Dimensions:'}</td>
                          <td className="py-1 font-mono text-slate-900">
                            <span dir="ltr">{(vehicle.internalLength / 1000).toFixed(2)} × {(vehicle.internalWidth / 1000).toFixed(2)} × {(vehicle.internalHeight / 1000).toFixed(2)} m</span>
                          </td>
                        </tr>
                        <tr className="border-b border-slate-200">
                          <td className="py-1 text-slate-600">{isRtl ? 'سقف ارتفاع بارگیری:' : 'Loading Height Limit:'}</td>
                          <td className="py-1 font-mono font-bold text-amber-700">
                            {vehicle.allowOverHeight && vehicle.maxLoadingHeight
                              ? `${vehicle.maxLoadingHeight} mm (${isRtl ? 'مجوز فراتر از لبه' : 'Over-height Permitted'})`
                              : `${vehicle.internalHeight} mm (${isRtl ? 'محدود به لبه واگن' : 'Locked to Wall Edge'})`}
                          </td>
                        </tr>
                        <tr>
                          <td className="py-1 text-slate-600">{isRtl ? 'حداکثر تناژ مجاز:' : 'Max Payload Capacity:'}</td>
                          <td className="py-1 font-mono font-bold text-slate-900">
                            {(vehicle.maxPayloadKg / 1000).toFixed(1)} {isRtl ? 'تن' : 'tons'}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* Cargo Spec */}
                  <div className="border border-slate-300 rounded-lg p-3 bg-slate-50">
                    <h4 className="font-bold text-amber-800 border-b border-slate-300 pb-1 flex items-center gap-1">
                      <span>{t.cargoSpecs}</span>
                    </h4>
                    {mix ? (
                      <table className="w-full mt-2 text-xs">
                        <tbody>
                          {mix.map((m, i) => (
                            <tr key={i} className="border-b border-slate-200">
                              <td className="py-1 font-bold text-slate-900">{(t as any)[m.cargo.id] || m.cargo.name}</td>
                              <td className="py-1 font-mono text-slate-900" dir="ltr">{m.count} × {m.cargo.length} × {m.cargo.width} × {m.cargo.height} mm · {m.cargo.weightKg} kg</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    ) : (
                    <table className="w-full mt-2 text-xs">
                      <tbody>
                        <tr className="border-b border-slate-200">
                          <td className="py-1 text-slate-600">{isRtl ? 'نام بسته:' : 'Cargo Name:'}</td>
                          <td className="py-1 font-bold text-slate-900">{cargoName}</td>
                        </tr>
                        <tr className="border-b border-slate-200">
                          <td className="py-1 text-slate-600">{isRtl ? 'ابعاد بسته:' : 'Dimensions:'}</td>
                          <td className="py-1 font-mono text-slate-900">
                            <span dir="ltr">{cargo.length} × {cargo.width} × {cargo.height} mm</span>
                          </td>
                        </tr>
                        <tr className="border-b border-slate-200">
                          <td className="py-1 text-slate-600">{isRtl ? 'وزن هر بسته:' : 'Unit Weight:'}</td>
                          <td className="py-1 font-mono font-bold text-slate-900">
                            {cargo.weightKg} {isRtl ? 'کیلوگرم' : 'kg'}
                          </td>
                        </tr>
                        <tr>
                          <td className="py-1 text-slate-600">{isRtl ? 'قانون چرخش مجاز:' : 'Rotation Rules:'}</td>
                          <td className="py-1 text-slate-900">
                            {cargo.rotation === 'upright_only'
                              ? (isRtl ? 'فقط رو به بالا (Upright)' : 'Upright Only')
                              : cargo.rotation === 'side_tilt_allowed'
                              ? (isRtl ? 'خوابیده روی پهلو' : 'Side Tilt Allowed')
                              : (isRtl ? 'آزادی کامل فضایی' : 'Full 3D Freedom')}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                    )}
                  </div>
                </div>

                {/* KPI Metrics Summary Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center text-xs">
                  <div className="border border-slate-300 p-2.5 rounded-lg bg-slate-50">
                    <span className="text-slate-600 block text-[11px] mb-0.5">{isRtl ? 'تعداد بسته‌های جاگرفته:' : 'Loaded Boxes Count:'}</span>
                    <span className="text-lg font-black font-mono text-sky-700">
                      {result.totalBoxesCount.toLocaleString(isRtl ? 'fa-IR' : 'en-US')}
                    </span>
                  </div>
                  <div className="border border-slate-300 p-2.5 rounded-lg bg-slate-50">
                    <span className="text-slate-600 block text-[11px] mb-0.5">{isRtl ? 'وزن کل بارگیری‌شده:' : 'Total Cargo Weight:'}</span>
                    <span className="text-base font-bold font-mono text-slate-900">
                      {(result.totalWeightKg / 1000).toFixed(2)} {isRtl ? 'تن' : 't'}
                    </span>
                    <span className="text-[10px] text-slate-500 block">
                      ({result.weightUtilizationPercent}% {isRtl ? 'سقف وزن' : 'Payload'})
                    </span>
                  </div>
                  <div className="border border-slate-300 p-2.5 rounded-lg bg-slate-50">
                    <span className="text-slate-600 block text-[11px] mb-0.5">{isRtl ? 'حجم کل بارگیری‌شده:' : 'Total Cargo Volume:'}</span>
                    <span className="text-base font-bold font-mono text-slate-900">
                      {result.totalVolumeM3} m³
                    </span>
                    <span className="text-[10px] text-slate-500 block">
                      ({result.volumeUtilizationPercent}% {isRtl ? 'حجم بارگیر' : 'Volume'})
                    </span>
                  </div>
                  <div className="border border-slate-300 p-2.5 rounded-lg bg-slate-50">
                    <span className="text-slate-600 block text-[11px] mb-0.5">{isRtl ? 'فضای خالی باقیمانده:' : 'Remaining Void Volume:'}</span>
                    <span className="text-base font-bold font-mono text-rose-700">
                      {result.remainingVolumeM3} m³
                    </span>
                    <span className="text-[10px] text-slate-500 block">
                      ({isRtl ? 'جهت مهاربندی/Dunnage' : 'Void / Dunnage'})
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* 3. Axle Balance & CG Table */}
            {includeBalance && (
              <div className="border border-slate-300 rounded-lg p-3 bg-slate-50 text-xs space-y-2">
                <h4 className="font-bold text-sky-800 border-b border-slate-300 pb-1 flex items-center gap-1.5">
                  <span>{isRtl ? 'توازن بار محوری بوژی‌ها و مرکز ثقل (استاندارد ریلی UIC 502)' : 'Axle Load Distribution & Center of Gravity (UIC 502 Standard)'}</span>
                </h4>
                <div className="grid grid-cols-2 gap-4 text-slate-800">
                  <div>
                    <p className="py-0.5">
                      <strong>{isRtl ? 'بار بوژی جلو:' : 'Front Bogie Load:'}</strong> {(result.balance.frontBogieLoadKg / 1000).toFixed(2)} {isRtl ? 'تن' : 't'} ({result.balance.frontBogiePercent}%)
                    </p>
                    <p className="py-0.5">
                      <strong>{isRtl ? 'بار بوژی عقب:' : 'Rear Bogie Load:'}</strong> {(result.balance.rearBogieLoadKg / 1000).toFixed(2)} {isRtl ? 'تن' : 't'} ({result.balance.rearBogiePercent}%)
                    </p>
                  </div>
                  <div>
                    <p className="py-0.5">
                      <strong>{isRtl ? 'انحراف طولی از مرکز:' : 'Longitudinal CG Offset:'}</strong> {result.balance.cgLongitudinalOffsetMm} mm
                    </p>
                    <p className="py-0.5">
                      <strong>{isRtl ? 'انحراف عرضی از مرکز:' : 'Lateral CG Offset:'}</strong> {result.balance.cgLateralOffsetMm} mm
                    </p>
                  </div>
                </div>
                {result.gaps && (
                  <div className="pt-2 border-t border-slate-300">
                    <p className="font-bold text-slate-800 pb-1">{t.gapsTitle}</p>
                    <div className="grid grid-cols-5 gap-2 text-center text-slate-800">
                      {([[t.front, result.gaps.front, result.gaps.loadWidth, result.gaps.loadHeight], [t.rear, result.gaps.rear, result.gaps.loadWidth, result.gaps.loadHeight],
                        [t.left, result.gaps.left, result.gaps.loadLength, result.gaps.loadHeight], [t.right, result.gaps.right, result.gaps.loadLength, result.gaps.loadHeight],
                        [t.top, result.gaps.top, result.gaps.loadLength, result.gaps.loadWidth]] as const).map(([side, gap, a, b]) => (
                        <p key={side}><strong>{side}</strong><br />{gap} mm<br /><span dir="ltr">{a} × {b}</span></p>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 4. 2D Schematic Views (Top, Side, Front) - Optional */}
            {includeSchematics && (
              <PrintableSchematics
                vehicle={vehicle}
                result={result}
                showTop={showTop}
                showSide={showSide}
                showFront={showFront}
                lang={lang}
              />
            )}

            {/* 5. 3D Perspective Snapshot (Moved Down, Right Before Manifest Table, Optional) */}
            {includeSnapshot3D && snapshot3D && (
              <div className="space-y-2 pt-2 border-t border-slate-300">
                <h4 className="font-bold text-slate-800 text-xs flex items-center gap-1.5">
                  <span>{isRtl ? 'نمای پرسپکتیو سه‌بعدی چیدمان و فضای خالی واگن:' : '3D Perspective Cargo Layout & Dunnage Voids:'}</span>
                </h4>
                <div className="w-full bg-slate-100 border border-slate-300 rounded-lg p-2 flex items-center justify-center">
                  <img
                    src={snapshot3D}
                    alt="3D Perspective Cargo Layout"
                    className="max-h-[300px] w-auto object-contain rounded border border-slate-200"
                  />
                </div>
              </div>
            )}

            {/* 6. Itemized Manifest Table - Optional */}
            {includeManifest && (
              <div className="space-y-2 pt-2 border-t border-slate-300 text-xs">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-slate-800 flex items-center gap-1.5">
                    <span>{t.manifestTableTitle} {isRtl ? '(موقعیت دقیق فضایی کالاها)' : '(3D Coordinates)'}</span>
                  </h4>
                  <span className="text-[11px] text-slate-500">
                    {isRtl
                      ? `نمایش ردیف‌های اول (کل ${result.totalBoxesCount} بسته در اکسل)`
                      : `First rows preview (All ${result.totalBoxesCount} boxes in Excel)`}
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className={`w-full ${isRtl ? 'text-right' : 'text-left'} text-[11px] border border-slate-300`}>
                    <thead>
                      <tr className="bg-slate-100 text-slate-700">
                        <th className="p-1.5 text-center border border-slate-300">#</th>
                        <th className="p-1.5 border border-slate-300">{isRtl ? 'نام کالا' : 'Cargo'}</th>
                        <th className="p-1.5 text-center border border-slate-300">{isRtl ? 'طبقه' : 'Layer'}</th>
                        <th className="p-1.5 text-center font-mono border border-slate-300">X (mm)</th>
                        <th className="p-1.5 text-center font-mono border border-slate-300">Y (mm)</th>
                        <th className="p-1.5 text-center font-mono border border-slate-300">Z (mm)</th>
                        <th className="p-1.5 text-center font-mono border border-slate-300">{isRtl ? 'ابعاد (mm)' : 'Dim (mm)'}</th>
                        <th className="p-1.5 text-center border border-slate-300">{isRtl ? 'وزن' : 'Weight'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {result.placedBoxes.slice(0, 15).map((b, idx) => (
                        <tr key={b.id} className="border-b border-slate-200">
                          <td className="p-1 text-center text-slate-500 border border-slate-300">{idx + 1}</td>
                          <td className="p-1 font-medium text-slate-800 border border-slate-300">{cargoName}</td>
                          <td className="p-1 text-center text-sky-700 font-bold border border-slate-300">{b.layerIndex}</td>
                          <td className="p-1 text-center font-mono border border-slate-300">{b.x}</td>
                          <td className="p-1 text-center font-mono border border-slate-300">{b.y}</td>
                          <td className="p-1 text-center font-mono border border-slate-300">{b.z}</td>
                          <td className="p-1 text-center font-mono text-slate-600 border border-slate-300">
                            <span dir="ltr">{b.dimX}×{b.dimZ}×{b.dimY}</span>
                          </td>
                          <td className="p-1 text-center font-mono text-slate-800 border border-slate-300">{b.weightKg} kg</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className={`p-3 px-6 border-t ${modalHeaderBg} flex justify-between items-center`}>
          <p className={`text-xs ${tc.textSecondary}`}>
            {isRtl
              ? 'برای خروجی کاغذی روی «چاپ / ذخیره PDF» کلیک کنید؛ خروجی کاملاً بر روی زمینه سفید و بدون مصرف جوهر مشکی چاپ خواهد شد.'
              : 'Click "Print / Save PDF" to print or save as PDF. Printed output uses clean white background.'}
          </p>
          <button
            onClick={onClose}
            className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              theme === 'light'
                ? 'bg-slate-200 hover:bg-slate-300 text-slate-800'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
            }`}
          >
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
};
