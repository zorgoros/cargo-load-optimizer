import { FileText, RotateCcw, Settings, TrainFront } from 'lucide-react';
import React from 'react';
import { AppTheme } from '../modals/SettingsModal';
import { Language, translations } from '../../i18n/translations';
import { getThemeClasses } from '../../styles/themeClasses';

interface NavbarProps {
  onOpenReport: () => void;
  onOpenSettings: () => void;
  onReset: () => void;
  lang: Language;
  onChangeLang: (l: Language) => void;
  theme?: AppTheme;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenReport,
  onOpenSettings,
  onReset,
  lang,
  onChangeLang,
  theme = 'dark',
}) => {
  const t = translations[lang];
  const tc = getThemeClasses(theme);
  const dir = lang === 'fa' ? 'rtl' : 'ltr';

  const headerBg =
    theme === 'light'
      ? 'bg-white/95 border-b border-slate-200 backdrop-blur-md shadow-sm'
      : theme === 'contrast'
      ? 'bg-black border-b-2 border-yellow-400'
      : 'bg-slate-900/95 border-b border-slate-800 backdrop-blur-md shadow-lg';

  const subBtnClass =
    theme === 'light'
      ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 border border-slate-200 shadow-sm'
      : theme === 'contrast'
      ? 'bg-black hover:bg-yellow-950 text-yellow-400 border border-yellow-400 font-bold'
      : 'bg-slate-800/90 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700';

  const pillContainer =
    theme === 'light'
      ? 'bg-slate-100 border border-slate-200'
      : theme === 'contrast'
      ? 'bg-black border border-yellow-400'
      : 'bg-slate-950 border border-slate-800';

  return (
    // One layout in every language, only the words change (owner, 2026-11-22): the back link at the top left as on any
    // site, the controls at the right. The row is always left to right; the words inside each item follow the language.
    <header dir="ltr" className={`${headerBg} sticky top-0 z-40 px-4 sm:px-6 py-2.5 sm:py-3 flex flex-wrap items-center justify-between gap-2 transition-colors`}>
      <div className="flex items-center gap-3 min-w-0 flex-1 basis-56">
        <a href="../" className={`hidden sm:inline-flex items-center min-h-[44px] px-1 text-sm ${tc.textSecondary} hover:underline`}>
          <span aria-hidden="true">←&nbsp;</span><span dir={dir}>{t.backToInsights}</span>
        </a>
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center shadow-md shadow-sky-500/20 text-xl flex-shrink-0">
          <TrainFront className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className={`font-display text-sm sm:text-xl font-extrabold uppercase flex items-center gap-2 ${lang === 'en' ? 'tracking-wide' : ''} ${tc.textPrimary}`}>
            <span dir={dir}>{t.appTitle}</span>
            <span className="hidden sm:inline whitespace-nowrap font-sans normal-case tracking-normal text-[10px] bg-sky-500/20 text-sky-400 border border-sky-500/30 px-2 py-0.5 rounded-full font-medium">
              {t.versionBadge}
            </span>
          </h1>
          <p dir={dir} className={`text-xs text-left ${tc.textSecondary} hidden sm:block`}>
            {t.appSubtitle}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-2.5 ms-auto">
        {/* Quick Language Toggle Pill */}
        <div className={`${pillContainer} rounded-lg p-0.5 flex items-center text-xs`}>
          <button
            onClick={() => onChangeLang('fa')}
            className={`px-2.5 py-1 rounded-md text-xs transition-all ${
              lang === 'fa'
                ? 'bg-sky-600 text-white font-bold shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            فارسی
          </button>
          <button
            onClick={() => onChangeLang('en')}
            className={`px-2.5 py-1 rounded-md text-xs transition-all ${
              lang === 'en'
                ? 'bg-sky-600 text-white font-bold shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            EN
          </button>
        </div>

        {/* Reset Button */}
        <button
          onClick={onReset}
          className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${subBtnClass}`}
          title={t.resetSettings}
          aria-label={t.resetSettings}
        >
          <RotateCcw className="w-4 h-4 shrink-0" />
        </button>

        {/* Settings Button */}
        <button
          dir={dir}
          onClick={onOpenSettings}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors ${subBtnClass}`}
          title={t.settings}
          aria-label={t.settings}
        >
          <Settings className="w-4 h-4 shrink-0" />
          <span className="hidden md:inline">{t.settings}</span>
        </button>

        {/* Export Report Button */}
        <button
          dir={dir}
          onClick={onOpenReport}
          className="px-3.5 py-1.5 rounded-lg text-xs font-bold text-white bg-sky-600 hover:bg-sky-500 border border-sky-400/30 flex items-center gap-1.5 shadow-md shadow-sky-600/20 transition-all"
        >
          <FileText className="w-4 h-4 shrink-0" />
          <span className="hidden sm:inline">{t.exportOptions}</span>
          <span className="sm:hidden">{lang === 'fa' ? 'گزارش' : 'Report'}</span>
        </button>
      </div>
    </header>
  );
};
