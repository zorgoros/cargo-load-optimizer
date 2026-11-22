import React from 'react';
import { AppTheme } from '../modals/SettingsModal';
import { Language, translations } from '../../i18n/translations';
import { Term } from '../ui/Term';
import { getThemeClasses } from '../../styles/themeClasses';

interface LayerControlPanelProps {
  maxLayers: number;
  activeLayer: number;
  onChangeActiveLayer: (layer: number) => void;
  showVoidSpaces: boolean;
  onToggleVoidSpaces: () => void;
  showRails: boolean;
  onToggleRails: () => void;
  viewAngle: 'perspective' | 'top' | 'side' | 'front';
  onChangeViewAngle: (angle: 'perspective' | 'top' | 'side' | 'front') => void;
  theme?: AppTheme;
  lang?: Language;
}

export const LayerControlPanel: React.FC<LayerControlPanelProps> = ({
  maxLayers,
  activeLayer,
  onChangeActiveLayer,
  showVoidSpaces,
  onToggleVoidSpaces,
  showRails,
  onToggleRails,
  viewAngle,
  onChangeViewAngle,
  theme = 'dark',
  lang = 'fa',
}) => {
  const t = translations[lang];
  const tc = getThemeClasses(theme);

  const getViewBtnClass = (isActive: boolean) => {
    if (isActive) {
      return 'bg-sky-600 text-white border-sky-500 shadow-sm font-bold';
    }
    return theme === 'light'
      ? 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
      : theme === 'contrast'
      ? 'bg-black text-yellow-300 border border-yellow-500/50 hover:border-yellow-400'
      : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700';
  };

  return (
    <div className={`${tc.card} rounded-xl p-3 shadow-md flex flex-wrap items-center justify-between gap-3 text-xs transition-colors`}>
      {/* Camera View Angle Buttons */}
      <div className="flex items-center gap-1.5 flex-wrap">
        <span className={`text-[11px] font-semibold ${tc.textSecondary}`}>
          {lang === 'fa' ? 'زاویه دید:' : 'View:'}
        </span>
        <button
          onClick={() => onChangeViewAngle('perspective')}
          className={`px-2.5 py-1 rounded-lg border transition-all text-xs ${getViewBtnClass(
            viewAngle === 'perspective'
          )}`}
        >
          {t.viewPerspective}
        </button>

        <button
          onClick={() => onChangeViewAngle('top')}
          className={`px-2.5 py-1 rounded-lg border transition-all text-xs ${getViewBtnClass(
            viewAngle === 'top'
          )}`}
        >
          {t.viewTop}
        </button>

        <button
          onClick={() => onChangeViewAngle('side')}
          className={`px-2.5 py-1 rounded-lg border transition-all text-xs ${getViewBtnClass(
            viewAngle === 'side'
          )}`}
        >
          {t.viewSide}
        </button>

        <button
          onClick={() => onChangeViewAngle('front')}
          className={`px-2.5 py-1 rounded-lg border transition-all text-xs ${getViewBtnClass(
            viewAngle === 'front'
          )}`}
        >
          {t.viewFront}
        </button>
      </div>

      {/* Layer Slider / Filter */}
      {maxLayers > 1 && (
        <div className="flex items-center gap-2">
          <span className={`text-[11px] ${tc.textSecondary}`}>{t.filterLayers}</span>
          <select
            value={activeLayer}
            onChange={(e) => onChangeActiveLayer(Number(e.target.value))}
            className={`rounded-lg px-2 py-1 text-xs transition-colors ${tc.select}`}
          >
            <option value={0}>{t.allLayers}</option>
            {Array.from({ length: maxLayers }, (_, i) => i + 1).map((l) => (
              <option key={l} value={l}>
                {t.layerOf.replace('{current}', String(l)).replace('{total}', String(maxLayers))}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Toggles */}
      <div className="flex items-center gap-3">
        <label className={`flex items-center gap-1.5 cursor-pointer select-none text-[11px] ${tc.textPrimary}`}>
          <input
            type="checkbox"
            checked={showVoidSpaces}
            onChange={onToggleVoidSpaces}
            className="rounded bg-slate-900 border-slate-700 text-sky-500 focus:ring-0"
          />
          <span><Term id="dunnage" lang={lang}>{t.showVoid}</Term></span>
        </label>

        <label className={`flex items-center gap-1.5 cursor-pointer select-none text-[11px] ${tc.textPrimary}`}>
          <input
            type="checkbox"
            checked={showRails}
            onChange={onToggleRails}
            className="rounded bg-slate-900 border-slate-700 text-sky-500 focus:ring-0"
          />
          <span>{t.showRails}</span>
        </label>
      </div>
    </div>
  );
};
