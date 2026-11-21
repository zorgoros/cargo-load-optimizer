import { Check, Contrast, Moon, Settings, Sun, X } from 'lucide-react';
import React from 'react';
import { Language, translations } from '../../i18n/translations';
import { getThemeClasses } from '../../styles/themeClasses';

export type AppTheme = 'dark' | 'light' | 'contrast';
export type GraphicsQuality = 'high' | 'medium' | 'low';
export const TEXT_SCALES = [1, 1.2, 1.4] as const;

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  onChangeLang: (l: Language) => void;
  theme: AppTheme;
  onChangeTheme: (t: AppTheme) => void;
  graphics: GraphicsQuality;
  onChangeGraphics: (g: GraphicsQuality) => void;
  textScale: number;
  onChangeTextScale: (s: number) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  lang,
  onChangeLang,
  theme,
  onChangeTheme,
  graphics,
  onChangeGraphics,
  textScale,
  onChangeTextScale,
}) => {
  if (!isOpen) return null;
  const t = translations[lang];
  const tc = getThemeClasses(theme);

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

  const getBtnClass = (isActive: boolean, activeColor: string) => {
    if (isActive) {
      return theme === 'light'
        ? `bg-sky-50 border-sky-400 text-sky-800 font-bold shadow-sm`
        : theme === 'contrast'
        ? 'bg-neutral-900 border-2 border-yellow-400 text-yellow-300 font-black'
        : `${activeColor} font-bold shadow-sm`;
    }
    return theme === 'light'
      ? 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300'
      : theme === 'contrast'
      ? 'bg-black border border-yellow-500/50 text-yellow-300 hover:border-yellow-400'
      : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700';
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className={`${modalBg} border w-full max-w-lg rounded-2xl flex flex-col shadow-2xl overflow-hidden transition-colors`}>
        {/* Header */}
        <div className={`p-4 flex items-center justify-between ${modalHeaderBg}`}>
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 shrink-0 text-sky-500" />
            <h3 className={`text-base font-bold ${tc.textPrimary}`}>
              {t.settingsTitle}
            </h3>
          </div>
          <button
            onClick={onClose}
            className={`p-1 rounded-lg transition-colors ${tc.textSecondary} hover:${tc.textPrimary}`}
          aria-label={t.close}
          >
            <X className="w-4 h-4 shrink-0" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5 text-xs">
          {/* Language Selection */}
          <div className="space-y-2">
            <label className="font-bold text-sky-500 block">
              {t.languageSetting}
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => onChangeLang('fa')}
                className={`p-3 rounded-xl border flex items-center justify-between transition-all ${getBtnClass(
                  lang === 'fa',
                  'bg-sky-600/20 border-sky-500 text-white'
                )}`}
              >
                <span>فارسی (RTL)</span>
                {lang === 'fa' && <Check className="w-4 h-4 shrink-0 text-sky-500" />}
              </button>

              <button
                onClick={() => onChangeLang('en')}
                className={`p-3 rounded-xl border flex items-center justify-between transition-all ${getBtnClass(
                  lang === 'en',
                  'bg-sky-600/20 border-sky-500 text-white'
                )}`}
              >
                <span>English (LTR)</span>
                {lang === 'en' && <Check className="w-4 h-4 shrink-0 text-sky-500" />}
              </button>
            </div>
          </div>

          {/* Theme Selection */}
          <div className={`space-y-2 pt-2 border-t ${tc.divider}`}>
            <label className="font-bold text-amber-500 block">
              {t.themeSetting}
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => onChangeTheme('dark')}
                className={`p-2.5 rounded-lg border text-center transition-all ${getBtnClass(
                  theme === 'dark',
                  'bg-amber-500/20 border-amber-500 text-amber-300'
                )}`}
              >
                <Moon className="inline w-3.5 h-3.5 me-1 -mt-0.5" />{t.darkTheme}
              </button>

              <button
                onClick={() => onChangeTheme('light')}
                className={`p-2.5 rounded-lg border text-center transition-all ${getBtnClass(
                  theme === 'light',
                  'bg-amber-500/20 border-amber-500 text-amber-600'
                )}`}
              >
                <Sun className="inline w-3.5 h-3.5 me-1 -mt-0.5" />{t.lightTheme}
              </button>

              <button
                onClick={() => onChangeTheme('contrast')}
                className={`p-2.5 rounded-lg border text-center transition-all ${getBtnClass(
                  theme === 'contrast',
                  'bg-yellow-400 text-black border-2 border-yellow-400'
                )}`}
              >
                <Contrast className="inline w-3.5 h-3.5 me-1 -mt-0.5" />{t.contrastTheme}
              </button>
            </div>
          </div>

          {/* Text size */}
          <div className={`space-y-2 pt-2 border-t ${tc.divider}`}>
            <label className="font-bold text-emerald-500 block">{t.textSize}</label>
            <div className="grid grid-cols-3 gap-2">
              {TEXT_SCALES.map((s, i) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => onChangeTextScale(s)}
                  aria-pressed={textScale === s}
                  className={`p-2 rounded-lg border font-bold ${textScale === s ? 'bg-sky-600/20 border-sky-500 text-sky-500' : tc.innerBox}`}
                  style={{ fontSize: `${12 * s}px` }}
                >
                  {[t.textNormal, t.textLarge, t.textLarger][i]}
                </button>
              ))}
            </div>
          </div>

          {/* Full screen: here rather than a bar above the tool, which cost a row of height (owner, 2026-11-21) */}
          {document.fullscreenEnabled && (
            <div className={`pt-2 border-t ${tc.divider}`}>
              <button
                type="button"
                onClick={() => {
                  (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});
                  onClose();
                }}
                className={`w-full p-2 rounded-lg border font-bold ${tc.innerBox}`}
              >
                {document.fullscreenElement ? t.exitFullScreen : t.fullScreen}
              </button>
            </div>
          )}

          {/* Graphics Quality */}
          <div className={`space-y-2 pt-2 border-t ${tc.divider}`}>
            <label className="font-bold text-emerald-500 block">
              {t.graphicsQuality}
            </label>
            <div className="space-y-2">
              <label className={`flex items-start gap-2.5 p-2 rounded-lg border cursor-pointer ${tc.innerBox}`}>
                <input
                  type="radio"
                  name="graphics"
                  checked={graphics === 'high'}
                  onChange={() => onChangeGraphics('high')}
                  className="mt-0.5 text-emerald-500 focus:ring-0"
                />
                <div>
                  <span className={`font-bold ${tc.textPrimary}`}>{t.highQuality}</span>
                </div>
              </label>

              <label className={`flex items-start gap-2.5 p-2 rounded-lg border cursor-pointer ${tc.innerBox}`}>
                <input
                  type="radio"
                  name="graphics"
                  checked={graphics === 'medium'}
                  onChange={() => onChangeGraphics('medium')}
                  className="mt-0.5 text-emerald-500 focus:ring-0"
                />
                <div>
                  <span className={`font-bold ${tc.textPrimary}`}>{t.mediumQuality}</span>
                </div>
              </label>

              <label className={`flex items-start gap-2.5 p-2 rounded-lg border cursor-pointer ${tc.innerBox}`}>
                <input
                  type="radio"
                  name="graphics"
                  checked={graphics === 'low'}
                  onChange={() => onChangeGraphics('low')}
                  className="mt-0.5 text-emerald-500 focus:ring-0"
                />
                <div>
                  <span className={`font-bold ${tc.textPrimary}`}>{t.lowQuality}</span>
                </div>
              </label>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className={`p-4 border-t ${modalHeaderBg} flex justify-end`}>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-lg text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white shadow-md transition-all"
          >
            {t.saveAndClose}
          </button>
        </div>
      </div>
    </div>
  );
};
