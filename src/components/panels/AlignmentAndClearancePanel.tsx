import { Check, Crosshair, Zap } from 'lucide-react';
import React from 'react';
import { AppTheme } from '../modals/SettingsModal';
import { Language, translations } from '../../i18n/translations';
import { getThemeClasses } from '../../styles/themeClasses';
import { AlignmentStrategy, WallClearance } from '../../types/cargo';

interface AlignmentAndClearancePanelProps {
  clearance: WallClearance;
  onChangeClearance: (updated: WallClearance) => void;
  alignment: AlignmentStrategy;
  onChangeAlignment: (updated: AlignmentStrategy) => void;
  onAutoBalance: () => void;
  theme?: AppTheme;
  lang?: Language;
}

export const AlignmentAndClearancePanel: React.FC<AlignmentAndClearancePanelProps> = ({
  clearance,
  onChangeClearance,
  alignment,
  onChangeAlignment,
  onAutoBalance,
  theme = 'dark',
  lang = 'fa',
}) => {
  const t = translations[lang];
  const tc = getThemeClasses(theme);

  const getBtnClass = (isActive: boolean) => {
    if (isActive) {
      return theme === 'light'
        ? 'bg-sky-100 border-sky-400 text-sky-800 font-bold shadow-sm'
        : theme === 'contrast'
        ? 'bg-yellow-400 text-black border-2 border-yellow-400 font-black'
        : 'bg-sky-600/20 border-sky-500 text-sky-200 font-bold';
    }
    return theme === 'light'
      ? 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'
      : theme === 'contrast'
      ? 'bg-black border border-yellow-500/50 text-yellow-300 hover:border-yellow-400'
      : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700';
  };

  return (
    <div className={`${tc.card} rounded-xl p-3.5 shadow-md space-y-3 transition-colors`}>
      {/* Header */}
      <div className={`flex items-center justify-between border-b ${tc.divider} pb-2`}>
        <h3 className={`font-bold text-xs flex items-center gap-1.5 ${tc.textPrimary}`}>
          <Crosshair className="w-3.5 h-3.5 shrink-0" />
          <span>{t.alignmentAndClearance}</span>
        </h3>
        <button
          onClick={onAutoBalance}
          className="text-[11px] font-bold px-2 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-1 shadow transition-all"
          title={t.autoBalanceTitle}
        >
          <Zap className="w-3.5 h-3.5 shrink-0" />
          <span>{t.autoBalanceBtn}</span>
        </button>
      </div>

      {/* Longitudinal Alignment (Compact 4 buttons grid) */}
      <div className="space-y-1.5">
        <label className={`text-[11px] font-semibold block ${tc.textPrimary}`}>
          {t.longitudinalStrategy}
        </label>
        <div className="grid grid-cols-2 gap-1.5 text-[11px]">
          <button
            onClick={() =>
              onChangeAlignment({ ...alignment, longitudinal: 'balanced_axles' })
            }
            className={`p-1.5 px-2 rounded-lg border text-start transition-all flex items-center justify-between ${getBtnClass(
              alignment.longitudinal === 'balanced_axles'
            )}`}
          >
            <span>{t.alignBalancedAxles}</span>
            {alignment.longitudinal === 'balanced_axles' && <Check className="w-3.5 h-3.5 shrink-0 text-sky-500" />}
          </button>

          <button
            onClick={() =>
              onChangeAlignment({ ...alignment, longitudinal: 'center' })
            }
            className={`p-1.5 px-2 rounded-lg border text-start transition-all flex items-center justify-between ${getBtnClass(
              alignment.longitudinal === 'center'
            )}`}
          >
            <span>{t.alignCenter}</span>
            {alignment.longitudinal === 'center' && <Check className="w-3.5 h-3.5 shrink-0 text-sky-500" />}
          </button>

          <button
            onClick={() =>
              onChangeAlignment({ ...alignment, longitudinal: 'front' })
            }
            className={`p-1.5 px-2 rounded-lg border text-start transition-all flex items-center justify-between ${getBtnClass(
              alignment.longitudinal === 'front'
            )}`}
          >
            <span>{t.alignFront}</span>
            {alignment.longitudinal === 'front' && <Check className="w-3.5 h-3.5 shrink-0 text-sky-500" />}
          </button>

          <button
            onClick={() =>
              onChangeAlignment({ ...alignment, longitudinal: 'rear' })
            }
            className={`p-1.5 px-2 rounded-lg border text-start transition-all flex items-center justify-between ${getBtnClass(
              alignment.longitudinal === 'rear'
            )}`}
          >
            <span>{t.alignRear}</span>
            {alignment.longitudinal === 'rear' && <Check className="w-3.5 h-3.5 shrink-0 text-sky-500" />}
          </button>
        </div>
      </div>

      {/* Lateral Alignment */}
      <div className="space-y-1.5">
        <label className={`text-[11px] font-semibold block ${tc.textPrimary}`}>
          {t.lateralStrategy}
        </label>
        <div className="grid grid-cols-3 gap-1.5 text-[11px]">
          <button
            onClick={() => onChangeAlignment({ ...alignment, lateral: 'right' })}
            className={`py-1 rounded border text-center transition-all ${getBtnClass(
              alignment.lateral === 'right'
            )}`}
          >
            {t.alignRight}
          </button>
          <button
            onClick={() => onChangeAlignment({ ...alignment, lateral: 'center' })}
            className={`py-1 rounded border text-center transition-all ${getBtnClass(
              alignment.lateral === 'center'
            )}`}
          >
            {t.alignCenterLateral}
          </button>
          <button
            onClick={() => onChangeAlignment({ ...alignment, lateral: 'left' })}
            className={`py-1 rounded border text-center transition-all ${getBtnClass(
              alignment.lateral === 'left'
            )}`}
          >
            {t.alignLeft}
          </button>
        </div>
      </div>

      {/* Wall Clearance Section */}
      <div className={`pt-2 border-t ${tc.divider} space-y-2`}>
        <div className="flex items-center justify-between text-xs">
          <label className={`flex items-center gap-1.5 cursor-pointer ${tc.textPrimary}`}>
            <input
              type="checkbox"
              checked={clearance.enabled}
              onChange={(e) =>
                onChangeClearance({ ...clearance, enabled: e.target.checked })
              }
              className="rounded bg-slate-900 border-slate-700 text-sky-500 focus:ring-0"
            />
            <span className="font-semibold text-[11px]">{t.clearanceEnable}</span>
          </label>
          <span className={`text-[10px] font-mono ${tc.textSecondary}`}>
            {clearance.enabled ? `${clearance.uniformMm} mm` : t.clearanceOff}
          </span>
        </div>

        {clearance.enabled && (
          <div className={`${tc.innerBox} p-2.5 rounded-lg space-y-2 text-[11px]`}>
            <div className="flex items-center gap-3 text-[11px]">
              <label className="flex items-center gap-1 cursor-pointer">
                <input
                  type="radio"
                  name="cMode"
                  checked={clearance.isUniform}
                  onChange={() => onChangeClearance({ ...clearance, isUniform: true })}
                  className="text-sky-500 focus:ring-0"
                />
                <span className={tc.textPrimary}>{t.clearanceUniform}</span>
              </label>

              <label className="flex items-center gap-1 cursor-pointer">
                <input
                  type="radio"
                  name="cMode"
                  checked={!clearance.isUniform}
                  onChange={() => onChangeClearance({ ...clearance, isUniform: false })}
                  className="text-sky-500 focus:ring-0"
                />
                <span className={tc.textPrimary}>{t.clearanceCustom}</span>
              </label>
            </div>

            {clearance.isUniform ? (
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min="0"
                  max="400"
                  step="10"
                  value={clearance.uniformMm}
                  onChange={(e) =>
                    onChangeClearance({
                      ...clearance,
                      uniformMm: Number(e.target.value),
                    })
                  }
                  className="flex-1 accent-sky-500 cursor-pointer h-1.5"
                />
                <input
                  type="number"
                  value={clearance.uniformMm}
                  onChange={(e) =>
                    onChangeClearance({
                      ...clearance,
                      uniformMm: Number(e.target.value),
                    })
                  }
                  className={`w-16 rounded px-1.5 py-0.5 text-center font-mono font-bold ${tc.input}`}
                />
                <span className={`text-[10px] ${tc.textSecondary}`}>mm</span>
              </div>
            ) : (
              <div className="grid grid-cols-5 gap-1.5 text-center text-[10px]">
                <div>
                  <span className={`block mb-0.5 ${tc.textSecondary}`}>{t.front}</span>
                  <input
                    type="number"
                    value={clearance.frontMm}
                    onChange={(e) =>
                      onChangeClearance({ ...clearance, frontMm: Number(e.target.value) })
                    }
                    className={`w-full rounded p-1 text-center font-mono ${tc.input}`}
                  />
                </div>
                <div>
                  <span className={`block mb-0.5 ${tc.textSecondary}`}>{t.rear}</span>
                  <input
                    type="number"
                    value={clearance.rearMm}
                    onChange={(e) =>
                      onChangeClearance({ ...clearance, rearMm: Number(e.target.value) })
                    }
                    className={`w-full rounded p-1 text-center font-mono ${tc.input}`}
                  />
                </div>
                <div>
                  <span className={`block mb-0.5 ${tc.textSecondary}`}>{t.left}</span>
                  <input
                    type="number"
                    value={clearance.leftMm}
                    onChange={(e) =>
                      onChangeClearance({ ...clearance, leftMm: Number(e.target.value) })
                    }
                    className={`w-full rounded p-1 text-center font-mono ${tc.input}`}
                  />
                </div>
                <div>
                  <span className={`block mb-0.5 ${tc.textSecondary}`}>{t.right}</span>
                  <input
                    type="number"
                    value={clearance.rightMm}
                    onChange={(e) =>
                      onChangeClearance({ ...clearance, rightMm: Number(e.target.value) })
                    }
                    className={`w-full rounded p-1 text-center font-mono ${tc.input}`}
                  />
                </div>
                <div>
                  <span className={`block mb-0.5 ${tc.textSecondary}`}>{t.ceiling}</span>
                  <input
                    type="number"
                    value={clearance.topMm}
                    onChange={(e) =>
                      onChangeClearance({ ...clearance, topMm: Number(e.target.value) })
                    }
                    className={`w-full rounded p-1 text-center font-mono ${tc.input}`}
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
