import { Plus, TrainFront } from 'lucide-react';
import React from 'react';
import { AppTheme } from '../modals/SettingsModal';
import { Language, translations } from '../../i18n/translations';
import { Term } from '../ui/Term';
import { getThemeClasses } from '../../styles/themeClasses';
import { STANDARD_CONTAINERS } from '../../presets/containers';
import { STANDARD_WAGONS } from '../../presets/wagons';
import { VehicleDefinition } from '../../types/cargo';

interface VehicleConfigPanelProps {
  vehicle: VehicleDefinition;
  onChangeVehicle: (updated: VehicleDefinition) => void;
  onCompare?: () => void; // a new case, to set this vehicle against another
  theme?: AppTheme;
  lang?: Language;
}

export const VehicleConfigPanel: React.FC<VehicleConfigPanelProps> = ({
  vehicle,
  onChangeVehicle,
  onCompare,
  theme = 'dark',
  lang = 'fa',
}) => {
  const allPresets = [...STANDARD_WAGONS, ...STANDARD_CONTAINERS];
  const t = translations[lang];
  const tc = getThemeClasses(theme);

  const handleSelectPreset = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const selected = allPresets.find((p) => p.id === e.target.value);
    if (selected) {
      onChangeVehicle({ ...selected });
    }
  };

  const handleFieldChange = (
    field: keyof VehicleDefinition,
    value: number | string | boolean
  ) => {
    const updated = { ...vehicle, [field]: value };
    // Recalculate volume in m3 if dimensions changed
    const effectiveH =
      updated.allowOverHeight && updated.maxLoadingHeight
        ? updated.maxLoadingHeight
        : updated.internalHeight;

    if (
      field === 'internalLength' ||
      field === 'internalWidth' ||
      field === 'internalHeight' ||
      field === 'maxLoadingHeight' ||
      field === 'allowOverHeight'
    ) {
      updated.volumeM3 = Number(
        (
          (updated.internalLength *
            updated.internalWidth *
            effectiveH) /
          1e9
        ).toFixed(2)
      );
    }
    onChangeVehicle(updated);
  };

  const getVehicleName = (id: string, fallback: string) => {
    return (t as any)[id] || fallback;
  };

  const getVehicleDesc = (id: string, fallback: string) => {
    return (t as any)[`${id}_desc`] || fallback;
  };

  return (
    <div className={`${tc.card} rounded-xl p-3.5 shadow-md space-y-3 transition-colors`}>
      <div className={`flex items-center gap-2 border-b ${tc.divider} pb-2.5`}>
        <h3 className={`font-bold text-xs flex items-center gap-1.5 me-auto ${tc.textPrimary}`}>
          <TrainFront className="w-4 h-4 shrink-0" />
          <span>{t.vehicleSpecs}</span>
        </h3>
        <span
          className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${
            vehicle.category === 'wagon'
              ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-500/30'
              : 'bg-sky-500/15 text-sky-600 dark:text-sky-300 border border-sky-500/30'
          }`}
        >
          {vehicle.category === 'wagon' ? t.wagonCategory : t.containerCategory}
        </span>
        {onCompare && (
          <button type="button" onClick={onCompare} title={t.startCompareHint} className="text-[11px] font-bold px-2 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white flex items-center gap-1">
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span>{t.startCompare}</span>
          </button>
        )}
      </div>

      {/* Preset Selection Dropdown */}
      <div>
        <label className={`block text-[11px] font-medium mb-1 ${tc.textSecondary}`}>
          {t.fleetPreset} <Term id="iso" lang={lang}>ISO</Term> · <Term id="highCube" lang={lang}>HC</Term>
        </label>
        <select
          value={vehicle.id}
          onChange={handleSelectPreset}
          className={`w-full rounded-lg px-2.5 py-1.5 text-xs transition-colors ${tc.select}`}
        >
          <optgroup label={t.railWagons}>
            {STANDARD_WAGONS.map((w) => (
              <option key={w.id} value={w.id}>
                {getVehicleName(w.id, w.name)}
              </option>
            ))}
          </optgroup>
          <optgroup label={t.containers}>
            {STANDARD_CONTAINERS.map((c) => (
              <option key={c.id} value={c.id}>
                {getVehicleName(c.id, c.name)}
              </option>
            ))}
          </optgroup>
        </select>
        <p className={`text-[10px] mt-1 italic leading-relaxed ${tc.textSecondary}`}>
          {getVehicleDesc(vehicle.id, vehicle.description)}
        </p>
      </div>

      {/* Dimension Inputs (L, W, H, Weight) */}
      <div className="grid grid-cols-2 gap-2 pt-1">
        <div>
          <label className={`block text-[10px] mb-0.5 ${tc.textSecondary}`}>
            {t.internalLength}
          </label>
          <input
            type="number"
            value={vehicle.internalLength}
            onChange={(e) =>
              handleFieldChange('internalLength', Number(e.target.value))
            }
            className={`w-full rounded-lg px-2 py-1 text-xs font-mono ${tc.input}`}
          />
        </div>

        <div>
          <label className={`block text-[10px] mb-0.5 ${tc.textSecondary}`}>
            {t.internalWidth}
          </label>
          <input
            type="number"
            value={vehicle.internalWidth}
            onChange={(e) =>
              handleFieldChange('internalWidth', Number(e.target.value))
            }
            className={`w-full rounded-lg px-2 py-1 text-xs font-mono ${tc.input}`}
          />
        </div>

        <div>
          <label className={`block text-[10px] mb-0.5 ${tc.textSecondary}`}>
            {t.internalHeight}
          </label>
          <input
            type="number"
            value={vehicle.internalHeight}
            onChange={(e) =>
              handleFieldChange('internalHeight', Number(e.target.value))
            }
            className={`w-full rounded-lg px-2 py-1 text-xs font-mono ${tc.input}`}
          />
        </div>

        <div>
          <label className={`block text-[10px] mb-0.5 ${tc.textSecondary}`}>
            <Term id="payload" lang={lang}>{t.maxPayload}</Term>
          </label>
          <input
            type="number"
            value={vehicle.maxPayloadKg}
            onChange={(e) =>
              handleFieldChange('maxPayloadKg', Number(e.target.value))
            }
            className={`w-full rounded-lg px-2 py-1 text-xs text-amber-500 font-bold font-mono ${tc.input}`}
          />
        </div>
      </div>

      {/* Over-Height Loading Controls */}
      <div className={`pt-2 border-t ${tc.divider} space-y-2`}>
        <div className="flex items-center justify-between">
          <label className={`flex items-center gap-1.5 cursor-pointer select-none text-[11px] font-semibold ${tc.textPrimary}`}>
            <input
              type="checkbox"
              checked={!!vehicle.allowOverHeight}
              onChange={(e) =>
                handleFieldChange('allowOverHeight', e.target.checked)
              }
              className="rounded bg-slate-900 border-slate-700 text-amber-500 focus:ring-0 w-3.5 h-3.5"
            />
            <span><Term id="gauge" lang={lang}>{t.overHeightCheckbox}</Term></span>
          </label>
        </div>

        {vehicle.allowOverHeight ? (
          <div className={`${
            theme === 'light'
              ? 'bg-amber-50/80 border border-amber-300'
              : 'bg-amber-950/20 border border-amber-600/40'
          } p-2.5 rounded-lg space-y-2 text-xs`}>
            <div className="flex items-center justify-between gap-2">
              <span className={`text-[11px] font-medium ${theme === 'light' ? 'text-amber-900' : 'text-amber-300'}`}>
                {t.overHeightTitle}
              </span>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min={vehicle.internalHeight}
                  max="5000"
                  step="10"
                  value={vehicle.maxLoadingHeight || 2800}
                  onChange={(e) =>
                    handleFieldChange('maxLoadingHeight', Number(e.target.value))
                  }
                  className={`w-20 rounded px-1.5 py-0.5 text-xs font-mono font-bold text-amber-500 text-center ${tc.input}`}
                />
                <span className={`text-[10px] ${tc.textSecondary}`}>mm</span>
              </div>
            </div>

            <input
              type="range"
              min={vehicle.internalHeight}
              max="3800"
              step="10"
              value={vehicle.maxLoadingHeight || 2800}
              onChange={(e) =>
                handleFieldChange('maxLoadingHeight', Number(e.target.value))
              }
              className="w-full accent-amber-500 cursor-pointer h-1.5"
            />

            <div className={`flex justify-between text-[10px] ${tc.textSecondary}`}>
              <span>{t.wallEdgeLimit} {vehicle.internalHeight} mm</span>
              <span>{t.gaugeLimit} {vehicle.maxLoadingHeight || 2800} mm</span>
            </div>
            <p className={`text-[10px] leading-relaxed pt-0.5 ${theme === 'light' ? 'text-amber-800' : 'text-amber-200/80'}`}>
              {t.overHeightDesc}
            </p>
          </div>
        ) : (
          <div className={`${tc.innerBox} p-2 rounded-lg text-[10px] ${tc.textSecondary}`}>
            {t.wallHeightOnlyDesc.replace('{height}', String(vehicle.internalHeight))}
          </div>
        )}
      </div>

      {/* Calculated Volume Info */}
      <div className={`${tc.innerBox} rounded-lg p-2 flex items-center justify-between text-xs`}>
        <span className={tc.textSecondary}>{t.usableVolume}</span>
        <span className="font-bold text-sky-500 font-mono">
          {vehicle.volumeM3} {t.m3}
        </span>
      </div>
    </div>
  );
};
