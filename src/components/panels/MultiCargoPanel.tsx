import { Layers, Plus, X } from 'lucide-react';
import React from 'react';
import { AppTheme } from '../modals/SettingsModal';
import { Language, translations } from '../../i18n/translations';
import { getThemeClasses } from '../../styles/themeClasses';
import { CargoItemDefinition, PackingResult } from '../../types/cargo';

export type CargoMode = 'compare' | 'mix';

interface MultiCargoPanelProps {
  cargos: CargoItemDefinition[];
  activeIndex: number;
  onSelect: (index: number) => void;
  onAdd: () => void;
  onRemove: (index: number) => void;
  mode: CargoMode;
  onChangeMode: (mode: CargoMode) => void;
  comparison: PackingResult[] | null; // compare mode: one result per package, each in its own vehicle
  mixed: PackingResult | null; // mix mode: the one shared vehicle
  isWagon?: boolean; // a wagon shows each package's bogie split, as the cases table and the report do
  theme?: AppTheme;
  lang?: Language;
}

// Several package types: pick one to edit, then compare them (each alone in the vehicle) or mix them in one vehicle.
export const MultiCargoPanel: React.FC<MultiCargoPanelProps> = ({
  cargos, activeIndex, onSelect, onAdd, onRemove, mode, onChangeMode, comparison, mixed, isWagon = false, theme = 'dark', lang = 'fa',
}) => {
  const t = translations[lang];
  const tc = getThemeClasses(theme);
  const num = (v: number, digits = 0) => v.toLocaleString(lang === 'fa' ? 'fa-IR' : 'en-US', { maximumFractionDigits: digits });
  const name = (c: CargoItemDefinition) => (t as any)[c.id] || c.name;
  const active = (on: boolean) => on
    ? theme === 'light' ? 'bg-sky-100 border-sky-400 text-sky-800 font-bold' : 'bg-sky-600/20 border-sky-500 text-sky-200 font-bold'
    : theme === 'light' ? 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50' : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700';
  const th = `p-1.5 font-semibold text-start ${tc.textSecondary}`;

  return (
    <div className={`${tc.card} rounded-xl p-3.5 shadow-md space-y-3 transition-colors`}>
      <div className={`flex items-center justify-between border-b ${tc.divider} pb-2`}>
        <h3 className={`font-bold text-xs flex items-center gap-1.5 ${tc.textPrimary}`}>
          <Layers className="w-3.5 h-3.5 shrink-0" />
          <span>{t.packagesTitle}</span>
        </h3>
        <button type="button" onClick={onAdd} className="text-[11px] font-bold px-2 py-1 rounded-md bg-sky-600 hover:bg-sky-500 text-white flex items-center gap-1">
          <Plus className="w-3.5 h-3.5 shrink-0" />
          <span>{t.addPackage}</span>
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {cargos.map((c, i) => (
          <span key={i} className={`inline-flex items-center rounded-lg border text-[11px] ${active(i === activeIndex)}`}>
            <button type="button" onClick={() => onSelect(i)} aria-pressed={i === activeIndex} className="px-2 py-1 flex items-center gap-1.5 max-w-[14rem]">
              <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: c.color }} />
              <span className="truncate">{num(i + 1)}. {name(c)}</span>
            </button>
            {cargos.length > 1 && (
              <button type="button" onClick={() => onRemove(i)} aria-label={t.removePackage} title={t.removePackage} className="px-1.5 py-1 opacity-60 hover:opacity-100 hover:text-rose-500">
                <X className="w-3 h-3" />
              </button>
            )}
          </span>
        ))}
      </div>

      {cargos.length > 1 && (
        <>
          <div className="grid grid-cols-2 gap-1.5 text-[11px]">
            <button type="button" onClick={() => onChangeMode('compare')} className={`p-1.5 rounded-lg border text-center ${active(mode === 'compare')}`}>{t.modeCompare}</button>
            <button type="button" onClick={() => onChangeMode('mix')} className={`p-1.5 rounded-lg border text-center ${active(mode === 'mix')}`}>{t.modeMix}</button>
          </div>

          {mode === 'compare' && comparison && (
            <div className="overflow-x-auto">
              <table className="w-full text-[11px]">
                <thead><tr className={`border-b ${tc.divider}`}>
                  <th className={th}>{t.colPackage}</th><th className={th}>{t.colSize}</th><th className={th}>{t.colCount}</th>
                  <th className={th}>{t.colWeightT}</th><th className={th}>{t.colVolumePct}</th><th className={th}>{t.colWeightPct}</th>{isWagon && <th className={th}>{t.colBogies}</th>}
                </tr></thead>
                <tbody>
                  {comparison.map((r, i) => {
                    const best = Math.max(...comparison.map((x) => x.volumeUtilizationPercent));
                    return (
                      <tr key={i} onClick={() => onSelect(i)} className={`border-b ${tc.divider} cursor-pointer ${i === activeIndex ? 'bg-sky-500/10' : 'hover:bg-sky-500/5'}`}>
                        <td className={`p-1.5 ${tc.textPrimary}`}><span className="inline-block w-2 h-2 rounded-sm me-1" style={{ background: cargos[i].color }} />{num(i + 1)}. {name(cargos[i])}</td>
                        <td className={`p-1.5 font-mono ${tc.textSecondary}`} dir="ltr">{cargos[i].length}×{cargos[i].width}×{cargos[i].height}</td>
                        <td className={`p-1.5 font-mono font-bold ${tc.textPrimary}`}>{num(r.totalBoxesCount)}</td>
                        <td className="p-1.5 font-mono">{num(r.totalWeightKg / 1000, 1)}</td>
                        <td className={`p-1.5 font-mono ${r.volumeUtilizationPercent === best && best > 0 ? 'text-emerald-500 font-bold' : ''}`}>{num(r.volumeUtilizationPercent, 1)}{lang === 'fa' ? '٪' : '%'}</td>
                        <td className={`p-1.5 font-mono ${r.stopReason === 'over_payload' ? 'text-rose-500 font-bold' : ''}`}>{num(r.weightUtilizationPercent, 1)}{lang === 'fa' ? '٪' : '%'}</td>
                        {isWagon && <td className="p-1.5 font-mono" dir="ltr">{r.totalBoxesCount ? `${num(r.balance.frontBogiePercent)}/${num(r.balance.rearBogiePercent)}` : '—'}</td>}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <p className={`text-[10px] mt-1 ${tc.textSecondary}`}>{t.compareHint}</p>
            </div>
          )}

          {mode === 'mix' && mixed?.perCargo && (
            <div className="overflow-x-auto">
              <table className="w-full text-[11px]">
                <thead><tr className={`border-b ${tc.divider}`}>
                  <th className={th}>{t.colPackage}</th><th className={th}>{t.colRequested}</th><th className={th}>{t.colLoaded}</th><th className={th}>{t.colWeightT}</th>
                </tr></thead>
                <tbody>
                  {mixed.perCargo.map((p, i) => (
                    <tr key={i} onClick={() => onSelect(i)} className={`border-b ${tc.divider} cursor-pointer ${i === activeIndex ? 'bg-sky-500/10' : 'hover:bg-sky-500/5'}`}>
                      <td className={`p-1.5 ${tc.textPrimary}`}><span className="inline-block w-2 h-2 rounded-sm me-1" style={{ background: p.color }} />{num(i + 1)}. {name(cargos[i])}</td>
                      <td className="p-1.5 font-mono">{p.requested > 0 ? num(p.requested) : t.fillRest}</td>
                      <td className={`p-1.5 font-mono font-bold ${p.requested > 0 && p.count < p.requested ? 'text-rose-500' : tc.textPrimary}`}>{num(p.count)}</td>
                      <td className="p-1.5 font-mono">{num(p.weightKg / 1000, 2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className={`text-[10px] mt-1 leading-relaxed ${tc.textSecondary}`}>{t.mixHint}</p>
            </div>
          )}
        </>
      )}
    </div>
  );
};
