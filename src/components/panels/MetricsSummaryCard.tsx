import React from 'react';
import { AppTheme } from '../modals/SettingsModal';
import { Language, translations } from '../../i18n/translations';
import { getThemeClasses } from '../../styles/themeClasses';
import { PackingResult } from '../../types/cargo';

interface MetricsSummaryCardProps {
  result: PackingResult;
  optionLabel?: string; // which compared option these figures belong to
  theme?: AppTheme;
  lang?: Language;
}

export const MetricsSummaryCard: React.FC<MetricsSummaryCardProps> = ({
  result,
  optionLabel,
  theme = 'dark',
  lang = 'fa',
}) => {
  const {
    totalBoxesCount,
    totalWeightKg,
    weightUtilizationPercent,
    volumeUtilizationPercent,
    remainingWeightKg,
    remainingVolumeM3,
    stopReason,
  } = result;

  const t = translations[lang];
  const tc = getThemeClasses(theme);

  const getStopReasonInfo = () => {
    switch (stopReason) {
      case 'weight_limit_reached':
        return {
          title: t.stopWeightLimit,
          color: theme === 'light'
            ? 'text-amber-700 bg-amber-50 border-amber-300'
            : 'text-amber-400 bg-amber-500/10 border-amber-500/30',
        };
      case 'over_payload':
        return {
          title: t.stopOverPayload,
          color: theme === 'light'
            ? 'text-rose-700 bg-rose-50 border-rose-300'
            : 'text-rose-400 bg-rose-500/10 border-rose-500/30',
        };
      case 'volume_full':
        return {
          title: t.stopVolumeFull,
          color: theme === 'light'
            ? 'text-emerald-700 bg-emerald-50 border-emerald-300'
            : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
        };
      case 'quantity_fulfilled':
        return {
          title: t.stopQuantityFulfilled,
          color: theme === 'light'
            ? 'text-sky-700 bg-sky-50 border-sky-300'
            : 'text-sky-400 bg-sky-500/10 border-sky-500/30',
        };
      case 'dimension_exceeded':
      default:
        return {
          title: t.stopDimensionExceeded,
          color: theme === 'light'
            ? 'text-rose-700 bg-rose-50 border-rose-300'
            : 'text-rose-400 bg-rose-500/10 border-rose-500/30',
        };
    }
  };

  const badge = getStopReasonInfo();
  const trackBg = theme === 'light' ? 'bg-slate-200 border-slate-300' : 'bg-slate-950 border-slate-800';

  return (
    <div className={`${tc.card} rounded-xl p-3 shadow-md space-y-2 transition-colors`}>
      {optionLabel && <p className="text-[11px] font-bold text-sky-500 truncate">{t.openOption}: {optionLabel}</p>}
      {/* Top Row: Total Count & Reason */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xl font-black text-sky-500 font-mono">
            {lang === 'fa' ? totalBoxesCount.toLocaleString('fa-IR') : totalBoxesCount.toLocaleString('en-US')}
          </span>
          <span className={`text-xs font-semibold ${tc.textPrimary}`}>
            {t.boxesLoaded}
          </span>
        </div>

        <div className={`text-[10px] px-2 py-0.5 rounded-full border truncate max-w-[60%] font-medium ${badge.color}`}>
          {badge.title}
        </div>
      </div>

      {/* 2 Compact Progress Bars side by side */}
      <div className={`grid grid-cols-2 gap-3 pt-1 border-t ${tc.divider}`}>
        {/* Weight KPI */}
        <div className="space-y-1">
          <div className="flex justify-between text-[11px]">
            <span className={tc.textSecondary}>{t.weightKpi}</span>
            <span className="font-bold text-amber-500 font-mono">{weightUtilizationPercent}%</span>
          </div>
          <div className={`w-full ${trackBg} h-2 rounded-full overflow-hidden border`}>
            <div
              className="h-full bg-amber-500 rounded-full transition-all"
              style={{ width: `${Math.min(100, weightUtilizationPercent)}%` }}
            />
          </div>
          <div className={`flex justify-between text-[10px] ${tc.textSecondary} font-mono`}>
            <span>{(totalWeightKg / 1000).toFixed(1)}t</span>
            <span>{t.remainingShort} {(remainingWeightKg / 1000).toFixed(1)}t</span>
          </div>
        </div>

        {/* Volume KPI */}
        <div className="space-y-1">
          <div className="flex justify-between text-[11px]">
            <span className={tc.textSecondary}>{t.volumeKpi}</span>
            <span className="font-bold text-emerald-500 font-mono">{volumeUtilizationPercent}%</span>
          </div>
          <div className={`w-full ${trackBg} h-2 rounded-full overflow-hidden border`}>
            <div
              className="h-full bg-emerald-500 rounded-full transition-all"
              style={{ width: `${Math.min(100, volumeUtilizationPercent)}%` }}
            />
          </div>
          <div className={`flex justify-between text-[10px] ${tc.textSecondary} font-mono`}>
            <span>{result.totalVolumeM3.toFixed(1)}m³</span>
            <span>{t.remainingShort} {remainingVolumeM3.toFixed(1)}m³</span>
          </div>
        </div>
      </div>
    </div>
  );
};
