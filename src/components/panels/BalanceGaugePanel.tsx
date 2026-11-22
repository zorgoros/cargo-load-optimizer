import { Lightbulb, Scale, TriangleAlert } from 'lucide-react';
import React from 'react';
import { AppTheme } from '../modals/SettingsModal';
import { Language, translations } from '../../i18n/translations';
import { Term } from '../ui/Term';
import { getThemeClasses } from '../../styles/themeClasses';
import { BalanceMetrics, VehicleDefinition } from '../../types/cargo';

interface BalanceGaugePanelProps {
  balance: BalanceMetrics;
  vehicle: VehicleDefinition;
  optionLabel?: string; // which compared option this balance belongs to
  onAutoBalance?: () => void;
  theme?: AppTheme;
  lang?: Language;
}

export const BalanceGaugePanel: React.FC<BalanceGaugePanelProps> = ({
  balance,
  vehicle,
  optionLabel,
  onAutoBalance,
  theme = 'dark',
  lang = 'fa',
}) => {
  const {
    frontBogiePercent,
    rearBogiePercent,
    frontBogieLoadKg,
    rearBogieLoadKg,
    cgLongitudinalOffsetMm,
    cgLateralOffsetMm,
    safetyStatus,
  } = balance;

  const t = translations[lang];
  // The engine's own messages are Persian only, so the panel words them from the state, in the reader's language.
  const warningMessage = safetyStatus === 'danger' ? t.balanceDanger : safetyStatus === 'warning' ? t.balanceWarning : undefined;
  const balanceRecommendation = balance.isAxleBalanced && balance.isLateralBalanced ? t.balanceOk : t.balanceFix;
  const tc = getThemeClasses(theme);

  const getStatusColor = () => {
    switch (safetyStatus) {
      case 'danger':
        return theme === 'light'
          ? 'bg-rose-50 text-rose-700 border-rose-300'
          : 'bg-rose-500/10 text-rose-300 border-rose-500/40';
      case 'warning':
        return theme === 'light'
          ? 'bg-amber-50 text-amber-700 border-amber-300'
          : 'bg-amber-500/10 text-amber-300 border-amber-500/40';
      case 'safe':
      default:
        return theme === 'light'
          ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
          : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/40';
    }
  };

  const getStatusText = () => {
    switch (safetyStatus) {
      case 'danger':
        return t.dangerStatus;
      case 'warning':
        return t.warningStatus;
      case 'safe':
      default:
        return t.safeStatus;
    }
  };

  const trackBg = theme === 'light' ? 'bg-slate-200 border-slate-300' : 'bg-slate-950 border-slate-800';

  return (
    <div className={`${tc.card} rounded-xl p-3.5 shadow-md space-y-3 transition-colors`}>
      <div className={`flex items-center justify-between border-b ${tc.divider} pb-2.5`}>
        <h3 className={`font-bold text-xs flex items-center gap-1.5 ${tc.textPrimary}`}>
          <Scale className="w-4 h-4 shrink-0" />
          <span><Term id="axleLoad" lang={lang}>{t.axleBalanceTitle}</Term>{optionLabel ? ` — ${optionLabel}` : ''}</span>
        </h3>
        <div className="flex items-center gap-2">
          <span
            className={`text-[11px] px-2 py-0.5 rounded-full font-medium border ${getStatusColor()}`}
          >
            {getStatusText()}
          </span>
          {onAutoBalance && safetyStatus !== 'safe' && (
            <button
              onClick={onAutoBalance}
              className={`text-[11px] px-2 py-0.5 rounded-full font-bold border transition-all flex items-center gap-1 ${
                theme === 'light'
                  ? 'bg-amber-100 text-amber-800 border-amber-300 hover:bg-amber-200'
                  : 'bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30'
              }`}
              title={t.autoBalanceTitle}
            >
              <span>{t.autoFixBalance}</span>
            </button>
          )}
        </div>
      </div>

      {/* Warning / Recommendation Box */}
      {warningMessage && (
        <div className={`p-2 rounded-lg text-xs flex items-start gap-2 ${
          theme === 'light'
            ? 'bg-rose-50 border border-rose-200 text-rose-800'
            : 'bg-rose-950/40 border border-rose-800 text-rose-300'
        }`}>
          <TriangleAlert className="w-4 h-4 shrink-0 mt-px" />
          <span>{warningMessage}</span>
        </div>
      )}

      {balanceRecommendation && (
        <div className={`${tc.innerBox} p-2 rounded-lg text-xs flex items-start gap-2`}>
          <Lightbulb className="w-4 h-4 shrink-0 mt-px" />
          <span className={`leading-relaxed ${tc.textSecondary}`}>{balanceRecommendation}</span>
        </div>
      )}

      {/* Bogie / Axle Load Distribution Bar */}
      <div className="space-y-1">
        <div className={`flex justify-between text-[11px] ${tc.textPrimary}`}>
          <span><Term id="bogie" lang={lang}>{t.frontBogie}</Term></span>
          <span>{t.rearBogie}</span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-mono font-bold text-sky-500 w-10 text-start">
            {frontBogiePercent}%
          </span>
          <div className={`flex-1 ${trackBg} h-3 rounded-full overflow-hidden flex border`}>
            <div
              className={`h-full transition-all duration-500 ${
                Math.abs(frontBogiePercent - 50) > 10 ? 'bg-amber-500' : 'bg-sky-500'
              }`}
              style={{ width: `${frontBogiePercent}%` }}
            />
            <div
              className={`h-full transition-all duration-500 ${
                Math.abs(rearBogiePercent - 50) > 10 ? 'bg-amber-500' : 'bg-indigo-500'
              }`}
              style={{ width: `${rearBogiePercent}%` }}
            />
          </div>
          <span className="text-xs font-mono font-bold text-indigo-500 w-10 text-end">
            {rearBogiePercent}%
          </span>
        </div>

        <div className={`flex justify-between text-[10px] ${tc.textSecondary} font-mono`}>
          <span>{(frontBogieLoadKg / 1000).toFixed(1)} {t.tonsLoad}</span>
          <span>{(rearBogieLoadKg / 1000).toFixed(1)} {t.tonsLoad}</span>
        </div>
      </div>

      {/* Center of Gravity Coordinates */}
      <div className={`grid grid-cols-2 gap-2 pt-1 border-t ${tc.divider}`}>
        <div className={`${tc.innerBox} p-2 rounded-lg text-xs`}>
          <span className={`block mb-0.5 text-[10px] ${tc.textSecondary}`}><Term id="cg" lang={lang}>{t.longitudinalOffset}</Term></span>
          <span
            className={`font-mono font-bold text-xs ${
              Math.abs(cgLongitudinalOffsetMm) > 400
                ? 'text-amber-500'
                : tc.textPrimary
            }`}
          >
            {cgLongitudinalOffsetMm > 0 ? `+${cgLongitudinalOffsetMm}` : cgLongitudinalOffsetMm} {t.mm}
          </span>
        </div>

        <div className={`${tc.innerBox} p-2 rounded-lg text-xs`}>
          <span className={`block mb-0.5 text-[10px] ${tc.textSecondary}`}><Term id="cg" lang={lang}>{t.lateralOffset}</Term></span>
          <span
            className={`font-mono font-bold text-xs ${
              Math.abs(cgLateralOffsetMm) > 80
                ? 'text-rose-500'
                : tc.textPrimary
            }`}
          >
            {cgLateralOffsetMm > 0 ? `+${cgLateralOffsetMm}` : cgLateralOffsetMm} {t.mm}
          </span>
        </div>
      </div>
    </div>
  );
};
