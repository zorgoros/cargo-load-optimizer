import { Lightbulb } from 'lucide-react';
import React from 'react';
import { AppTheme } from '../modals/SettingsModal';
import { Language, translations } from '../../i18n/translations';
import { getThemeClasses } from '../../styles/themeClasses';
import { PackingScenario } from '../../engine/scenarios';

interface ScenarioSelectorPanelProps {
  scenarios: PackingScenario[];
  activeScenarioId: string;
  onSelectScenario: (scenario: PackingScenario) => void;
  lang: Language;
  theme?: AppTheme;
}

export const ScenarioSelectorPanel: React.FC<ScenarioSelectorPanelProps> = ({
  scenarios,
  activeScenarioId,
  onSelectScenario,
  lang,
  theme = 'dark',
}) => {
  const t = translations[lang];
  const tc = getThemeClasses(theme);

  return (
    <div className={`${tc.card} rounded-xl p-3.5 shadow-md space-y-2.5 transition-colors`}>
      <div className={`flex items-center justify-between border-b ${tc.divider} pb-2`}>
        <h3 className={`font-bold text-xs flex items-center gap-1.5 ${tc.textPrimary}`}>
          <Lightbulb className="w-3.5 h-3.5 shrink-0" />
          <span>{t.scenariosTitle}</span>
        </h3>
        <span className={`text-[10px] ${tc.textSecondary}`}>
          {t.scenariosSubtitle}
        </span>
      </div>

      {/* Compact Grid of Scenarios */}
      <div className="grid grid-cols-2 gap-2">
        {scenarios.map((sc) => {
          const isActive = sc.id === activeScenarioId;
          const { result } = sc;

          const cardStyle = isActive
            ? theme === 'light'
              ? 'bg-sky-50 border-sky-400 shadow-sm text-sky-900'
              : theme === 'contrast'
              ? 'bg-neutral-900 border-2 border-yellow-400 text-yellow-300'
              : 'bg-sky-600/15 border-sky-500 shadow-sm text-sky-200'
            : theme === 'light'
            ? 'bg-white border-slate-200 hover:border-sky-300 text-slate-700'
            : theme === 'contrast'
            ? 'bg-black border border-yellow-500/50 hover:border-yellow-400 text-yellow-300'
            : 'bg-slate-950 border-slate-800 hover:border-slate-700 text-slate-300';

          return (
            <div
              key={sc.id}
              onClick={() => onSelectScenario(sc)}
              className={`p-2.5 rounded-lg border cursor-pointer transition-all flex flex-col justify-between gap-1.5 ${cardStyle}`}
            >
              <div>
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-1.5 truncate">
                    <sc.icon className="w-3.5 h-3.5 shrink-0 text-sky-500" />
                    <span
                      className={`text-[11px] font-bold truncate ${
                        isActive
                          ? theme === 'light'
                            ? 'text-sky-700'
                            : 'text-sky-300'
                          : tc.textPrimary
                      }`}
                    >
                      {t[sc.nameKey]}
                    </span>
                  </div>
                  {isActive && (
                    <span
                      className={`text-[9px] px-1.5 py-0.5 rounded font-bold ${
                        theme === 'light'
                          ? 'bg-sky-100 text-sky-800 border border-sky-300'
                          : 'bg-sky-500/20 text-sky-300'
                      }`}
                    >
                      {t.activeScenario}
                    </span>
                  )}
                </div>

                <p className={`text-[10px] line-clamp-2 leading-relaxed ${tc.textSecondary}`}>
                  {lang === 'fa' ? sc.descriptionFa : sc.descriptionEn}
                </p>
              </div>

              {/* Compact Metrics Strip */}
              <div className={`flex items-center justify-between pt-1 border-t ${tc.divider} text-[10px] font-mono`}>
                <span className="text-sky-500 font-bold">
                  {result.totalBoxesCount} {t.boxesUnit}
                </span>
                <span className="text-emerald-500 font-semibold">
                  {result.volumeUtilizationPercent}% {lang === 'fa' ? 'فضا' : 'vol'}
                </span>
                <span
                  className={`${
                    result.balance.isAxleBalanced ? tc.textSecondary : 'text-amber-500 font-bold'
                  }`}
                >
                  {result.balance.frontBogiePercent}:{result.balance.rearBogiePercent}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
