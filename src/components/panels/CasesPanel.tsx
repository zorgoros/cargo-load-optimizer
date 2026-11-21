import { Columns3, Plus, X } from 'lucide-react';
import React from 'react';
import { AppTheme } from '../modals/SettingsModal';
import { Language, translations } from '../../i18n/translations';
import { getThemeClasses } from '../../styles/themeClasses';
import { PackingResult } from '../../types/cargo';

export interface CaseRow {
  name: string;
  vehicle: string; // the vehicle's display name
  load: string; // what is loaded: a package name, or "n types, mixed"
  isWagon: boolean;
  result: PackingResult;
}

interface CasesPanelProps {
  rows: CaseRow[]; // empty until a second case is opened
  activeIndex: number;
  onAdd: () => void;
  onSwitch: (index: number) => void;
  onRemove: (index: number) => void;
  onRename: (name: string) => void;
  theme?: AppTheme;
  lang?: Language;
}

// Whole setups side by side (owner, 2026-11-19): each case has its own vehicle, packages, alignment and clearance,
// so a wagon can be set against a container, an FCL against an LCL mix. The steps below edit the open case.
export const CasesPanel: React.FC<CasesPanelProps> = ({ rows, activeIndex, onAdd, onSwitch, onRemove, onRename, theme = 'dark', lang = 'fa' }) => {
  const t = translations[lang];
  const tc = getThemeClasses(theme);
  const num = (v: number, digits = 0) => v.toLocaleString(lang === 'fa' ? 'fa-IR' : 'en-US', { maximumFractionDigits: digits });
  const pct = lang === 'fa' ? '٪' : '%';
  const th = `p-1.5 font-semibold text-start ${tc.textSecondary}`;

  if (rows.length < 2) {
    return (
      <button type="button" onClick={onAdd} className={`${tc.card} rounded-xl p-2.5 text-[11px] font-bold flex items-center justify-center gap-1.5 text-sky-500 hover:bg-sky-500/5`}>
        <Columns3 className="w-4 h-4 shrink-0" />
        <span>{t.startCompare}</span>
      </button>
    );
  }

  const bestVolume = Math.max(...rows.map((r) => r.result.volumeUtilizationPercent));
  return (
    <div className={`${tc.card} rounded-xl p-3.5 shadow-md space-y-3 transition-colors border-t-2 !border-t-emerald-500`}>
      <div className={`flex items-center justify-between border-b ${tc.divider} pb-2`}>
        <h3 className={`font-bold text-xs flex items-center gap-1.5 ${tc.textPrimary}`}>
          <Columns3 className="w-3.5 h-3.5 shrink-0" />
          <span>{t.casesTitle}</span>
        </h3>
        <button type="button" onClick={onAdd} className="text-[11px] font-bold px-2 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-1">
          <Plus className="w-3.5 h-3.5 shrink-0" />
          <span>{t.addCase}</span>
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {rows.map((r, i) => (
          <span key={i} className={`inline-flex items-center rounded-lg border text-[11px] ${i === activeIndex ? 'bg-emerald-600/20 border-emerald-500 font-bold' : `${tc.innerBox}`}`}>
            <button type="button" onClick={() => onSwitch(i)} aria-pressed={i === activeIndex} className="px-2 py-1 max-w-[14rem] truncate">{num(i + 1)}. {r.name}</button>
            <button type="button" onClick={() => onRemove(i)} aria-label={t.removeCase} title={t.removeCase} className="px-1.5 py-1 opacity-60 hover:opacity-100 hover:text-rose-500">
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}
      </div>

      <label className="flex items-center gap-2 text-[11px]">
        <span className={`shrink-0 ${tc.textSecondary}`}>{t.caseName}</span>
        <input type="text" value={rows[activeIndex]?.name ?? ''} onChange={(e) => onRename(e.target.value)} className={`w-full rounded-lg px-2 py-1 text-xs ${tc.input}`} />
      </label>

      <div className="overflow-x-auto">
        <table className="w-full text-[11px]">
          <thead><tr className={`border-b ${tc.divider}`}>
            <th className={th}>{t.caseN}</th><th className={th}>{t.colVehicle}</th><th className={th}>{t.colLoad}</th><th className={th}>{t.colCount}</th>
            <th className={th}>{t.colWeightT}</th><th className={th}>{t.colVolumePct}</th><th className={th}>{t.colWeightPct}</th><th className={th}>{t.colBogies}</th>
          </tr></thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} onClick={() => onSwitch(i)} className={`border-b ${tc.divider} cursor-pointer ${i === activeIndex ? 'bg-emerald-500/10' : 'hover:bg-emerald-500/5'}`}>
                <td className={`p-1.5 font-bold ${tc.textPrimary}`}>{num(i + 1)}. {r.name}</td>
                <td className={`p-1.5 ${tc.textSecondary}`}>{r.vehicle}</td>
                <td className={`p-1.5 ${tc.textSecondary}`}>{r.load}</td>
                <td className={`p-1.5 font-mono font-bold ${tc.textPrimary}`}>{num(r.result.totalBoxesCount)}</td>
                <td className="p-1.5 font-mono">{num(r.result.totalWeightKg / 1000, 1)}</td>
                <td className={`p-1.5 font-mono ${r.result.volumeUtilizationPercent === bestVolume && bestVolume > 0 ? 'text-emerald-500 font-bold' : ''}`}>{num(r.result.volumeUtilizationPercent, 1)}{pct}</td>
                <td className={`p-1.5 font-mono ${r.result.stopReason === 'over_payload' ? 'text-rose-500 font-bold' : ''}`}>{num(r.result.weightUtilizationPercent, 1)}{pct}</td>
                <td className="p-1.5 font-mono" dir="ltr">{r.isWagon && r.result.totalBoxesCount ? `${num(r.result.balance.frontBogiePercent)}/${num(r.result.balance.rearBogiePercent)}` : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className={`text-[10px] mt-1 leading-relaxed ${tc.textSecondary}`}>{t.casesHint}</p>
      </div>
    </div>
  );
};
