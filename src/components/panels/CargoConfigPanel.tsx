import { Package } from 'lucide-react';
import React from 'react';
import { AppTheme } from '../modals/SettingsModal';
import { Language, translations } from '../../i18n/translations';
import { getThemeClasses } from '../../styles/themeClasses';
import { STANDARD_PACKAGES } from '../../presets/packages';
import { CargoItemDefinition } from '../../types/cargo';

interface CargoConfigPanelProps {
  cargo: CargoItemDefinition;
  onChangeCargo: (updated: CargoItemDefinition) => void;
  theme?: AppTheme;
  lang?: Language;
}

export const CargoConfigPanel: React.FC<CargoConfigPanelProps> = ({
  cargo,
  onChangeCargo,
  theme = 'dark',
  lang = 'fa',
}) => {
  const t = translations[lang];
  const tc = getThemeClasses(theme);

  const handleSelectPreset = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selected = STANDARD_PACKAGES.find((p) => p.id === e.target.value);
    if (selected) {
      onChangeCargo({ ...selected });
    }
  };

  const handleFieldChange = (
    field: keyof CargoItemDefinition,
    value: number | string
  ) => {
    onChangeCargo({
      ...cargo,
      [field]: value,
    });
  };

  const getPackageName = (id: string, fallback: string) => {
    return (t as any)[id] || fallback;
  };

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
      <div className={`flex items-center justify-between border-b ${tc.divider} pb-2`}>
        <h3 className={`font-bold text-xs flex items-center gap-1.5 ${tc.textPrimary}`}>
          <Package className="w-3.5 h-3.5 shrink-0" />
          <span>{t.cargoSpecs}</span>
        </h3>
        <div className="flex items-center gap-1.5">
          <input
            type="color"
            value={cargo.color}
            onChange={(e) => handleFieldChange('color', e.target.value)}
            className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent"
            title={lang === 'fa' ? 'رنگ کالا در مدل سه‌بعدی' : 'Cargo 3D Color'}
          />
        </div>
      </div>

      {/* Preset Selection Dropdown */}
      <div>
        <label className={`block text-[11px] font-medium mb-1 ${tc.textSecondary}`}>
          {t.packagePreset}
        </label>
        <select
          value={cargo.id}
          onChange={handleSelectPreset}
          className={`w-full rounded-lg px-2.5 py-1.5 text-xs transition-colors ${tc.select}`}
        >
          {STANDARD_PACKAGES.map((pkg) => (
            <option key={pkg.id} value={pkg.id}>
              {getPackageName(pkg.id, pkg.name)}
            </option>
          ))}
        </select>
      </div>

      {/* Dimension Inputs */}
      <div className="grid grid-cols-4 gap-2">
        <div>
          <label className={`block text-[10px] mb-0.5 ${tc.textSecondary}`}>
            {t.boxLength}
          </label>
          <input
            type="number"
            value={cargo.length}
            onChange={(e) => handleFieldChange('length', Number(e.target.value))}
            className={`w-full rounded px-1.5 py-1 text-xs font-mono text-center ${tc.input}`}
          />
        </div>

        <div>
          <label className={`block text-[10px] mb-0.5 ${tc.textSecondary}`}>
            {t.boxWidth}
          </label>
          <input
            type="number"
            value={cargo.width}
            onChange={(e) => handleFieldChange('width', Number(e.target.value))}
            className={`w-full rounded px-1.5 py-1 text-xs font-mono text-center ${tc.input}`}
          />
        </div>

        <div>
          <label className={`block text-[10px] mb-0.5 ${tc.textSecondary}`}>
            {t.boxHeight}
          </label>
          <input
            type="number"
            value={cargo.height}
            onChange={(e) => handleFieldChange('height', Number(e.target.value))}
            className={`w-full rounded px-1.5 py-1 text-xs font-mono text-center ${tc.input}`}
          />
        </div>

        <div>
          <label className={`block text-[10px] mb-0.5 ${tc.textSecondary}`}>
            {t.boxWeight}
          </label>
          <input
            type="number"
            value={cargo.weightKg}
            onChange={(e) => handleFieldChange('weightKg', Number(e.target.value))}
            className={`w-full rounded px-1.5 py-1 text-xs text-amber-500 font-bold font-mono text-center ${tc.input}`}
          />
        </div>
      </div>

      {/* Rotation Rules & Orientation Options */}
      <div className={`pt-2 border-t ${tc.divider} space-y-1.5`}>
        <label className={`block text-[11px] font-semibold ${tc.textPrimary}`}>
          {t.rotationRules}
        </label>
        <div className="grid grid-cols-3 gap-1.5 text-[11px]">
          <button
            type="button"
            onClick={() => handleFieldChange('rotation', 'upright_only')}
            className={`p-1.5 rounded-lg border text-center transition-all ${getBtnClass(
              cargo.rotation === 'upright_only'
            )}`}
          >
            {t.uprightOnly}
          </button>

          <button
            type="button"
            onClick={() => handleFieldChange('rotation', 'side_tilt_allowed')}
            className={`p-1.5 rounded-lg border text-center transition-all ${getBtnClass(
              cargo.rotation === 'side_tilt_allowed'
            )}`}
          >
            {t.sideTilt}
          </button>

          <button
            type="button"
            onClick={() => handleFieldChange('rotation', 'full_3d')}
            className={`p-1.5 rounded-lg border text-center transition-all ${getBtnClass(
              cargo.rotation === 'full_3d'
            )}`}
          >
            {t.full3D}
          </button>
        </div>
      </div>

      {/* Target Quantity Option */}
      <div className={`pt-1.5 border-t ${tc.divider} flex items-center justify-between text-xs`}>
        <label className={`text-[11px] ${tc.textSecondary}`}>
          {t.targetQuantity}
        </label>
        <input
          type="number"
          min="0"
          value={cargo.requestedQuantity}
          onChange={(e) =>
            handleFieldChange('requestedQuantity', Number(e.target.value))
          }
          className={`w-20 rounded px-2 py-1 text-xs text-center font-mono ${tc.input}`}
        />
      </div>
    </div>
  );
};
