import React from 'react';
import { AppTheme } from '../modals/SettingsModal';
import { Language, translations } from '../../i18n/translations';
import { getThemeClasses } from '../../styles/themeClasses';
import { PackingResult, VehicleDefinition } from '../../types/cargo';

interface TechnicalViewsProps {
  vehicle: VehicleDefinition;
  packingResult: PackingResult;
  theme?: AppTheme;
  lang?: Language;
}

export const TechnicalViews: React.FC<TechnicalViewsProps> = ({
  vehicle,
  packingResult,
  theme = 'dark',
  lang = 'fa',
}) => {
  const { placedBoxes, balance, voidSpaces } = packingResult;
  const vL = vehicle.internalLength;
  const vW = vehicle.internalWidth;
  const vH = vehicle.internalHeight;

  const t = translations[lang];
  const tc = getThemeClasses(theme);

  const svgCanvasBg =
    theme === 'light'
      ? 'bg-slate-100 border-slate-300'
      : theme === 'contrast'
      ? 'bg-black border-yellow-400'
      : 'bg-slate-950 border-slate-700';

  const floorFill = theme === 'light' ? '#e2e8f0' : '#1e293b';

  return (
    <div className="space-y-4">
      {/* 1. Top View (پلان از بالا) */}
      <div className={`${tc.card} rounded-xl p-3.5 shadow-md`}>
        <div className="flex items-center justify-between mb-2">
          <h4 className="text-xs font-bold text-sky-500 flex items-center gap-2">
            <span>📐 {t.topViewTitle}</span>
            <span className={`text-[10px] font-normal ${tc.textSecondary}`}>
              {t.lengthLabel} {(vL / 1000).toFixed(2)} {t.meters} | {t.widthLabel} {(vW / 1000).toFixed(2)} {t.meters}
            </span>
          </h4>
          <span className={`text-[10px] px-2 py-0.5 rounded font-mono ${tc.innerBox}`}>
            {t.lateralCGOffset} {balance.cgLateralOffsetMm} mm
          </span>
        </div>

        <div className={`relative w-full h-36 ${svgCanvasBg} border rounded-lg overflow-hidden flex items-center justify-center p-2`}>
          <svg
            className="w-full h-full"
            viewBox={`0 0 ${vL} ${vW}`}
            preserveAspectRatio="none"
          >
            {/* Background vehicle floor */}
            <rect x="0" y="0" width={vL} height={vW} fill={floorFill} stroke="#0284c7" strokeWidth="30" />

            {/* Void space regions */}
            {voidSpaces.map((vs, idx) => (
              <rect
                key={`void-${idx}`}
                x={vs.x}
                y={vs.z}
                width={vs.dimX}
                height={vs.dimZ}
                fill="#ef4444"
                fillOpacity="0.2"
                stroke="#ef4444"
                strokeWidth="15"
                strokeDasharray="40,20"
              />
            ))}

            {/* Boxes (Top layer projected) */}
            {placedBoxes.map((b) => (
              <rect
                key={b.id}
                x={b.x}
                y={b.z}
                width={b.dimX}
                height={b.dimZ}
                fill={b.color}
                stroke={theme === 'light' ? '#334155' : '#0f172a'}
                strokeWidth="15"
              />
            ))}

            {/* Center of Gravity (CG) indicator */}
            {balance.totalCargoWeightKg > 0 && (
              <g transform={`translate(${vL / 2 + balance.cgLongitudinalOffsetMm}, ${vW / 2 + balance.cgLateralOffsetMm})`}>
                <circle r="70" fill="#ef4444" fillOpacity="0.8" />
                <line x1="-120" y1="0" x2="120" y2="0" stroke="#ffffff" strokeWidth="20" />
                <line x1="0" y1="-120" x2="0" y2="120" stroke="#ffffff" strokeWidth="20" />
              </g>
            )}

            {/* Vehicle longitudinal center axis */}
            <line x1="0" y1={vW / 2} x2={vL} y2={vW / 2} stroke="#38bdf8" strokeWidth="10" strokeDasharray="50,30" />
          </svg>
        </div>
      </div>

      {/* 2. Side View (نمای مقطع طولی از پهلو) */}
      <div className={`${tc.card} rounded-xl p-3.5 shadow-md`}>
        <div className="flex items-center justify-between mb-2">
          <h4 className="text-xs font-bold text-amber-500 flex items-center gap-2">
            <span>📐 {t.sideViewTitle}</span>
            <span className={`text-[10px] font-normal ${tc.textSecondary}`}>
              {t.lengthLabel} {(vL / 1000).toFixed(2)} {t.meters} | {t.heightLabel} {(vH / 1000).toFixed(2)} {t.meters}
            </span>
          </h4>
          <span className={`text-[10px] px-2 py-0.5 rounded font-mono ${tc.innerBox}`}>
            {t.longitudinalCGOffset} {balance.cgLongitudinalOffsetMm} mm
          </span>
        </div>

        <div className={`relative w-full h-36 ${svgCanvasBg} border rounded-lg overflow-hidden flex items-center justify-center p-2`}>
          <svg
            className="w-full h-full"
            viewBox={`0 0 ${vL} ${vH}`}
            preserveAspectRatio="none"
          >
            {/* Background vehicle elevation */}
            <rect x="0" y="0" width={vL} height={vH} fill={floorFill} stroke="#f59e0b" strokeWidth="30" />

            {/* Void spaces */}
            {voidSpaces.map((vs, idx) => (
              <rect
                key={`void-side-${idx}`}
                x={vs.x}
                y={vH - vs.y - vs.dimY}
                width={vs.dimX}
                height={vs.dimY}
                fill="#ef4444"
                fillOpacity="0.2"
                stroke="#ef4444"
                strokeWidth="15"
                strokeDasharray="40,20"
              />
            ))}

            {/* Boxes */}
            {placedBoxes.map((b) => (
              <rect
                key={`side-${b.id}`}
                x={b.x}
                y={vH - b.y - b.dimY}
                width={b.dimX}
                height={b.dimY}
                fill={b.color}
                stroke={theme === 'light' ? '#334155' : '#0f172a'}
                strokeWidth="15"
              />
            ))}

            {/* Bogie Positions (for rail wagon) */}
            {vehicle.category === 'wagon' && (
              <>
                <circle
                  cx={vL / 2 - ((vehicle.bogieDistance || vL * 0.7) / 2)}
                  cy={vH - 30}
                  r="60"
                  fill="#f59e0b"
                />
                <circle
                  cx={vL / 2 + ((vehicle.bogieDistance || vL * 0.7) / 2)}
                  cy={vH - 30}
                  r="60"
                  fill="#f59e0b"
                />
              </>
            )}
          </svg>
        </div>
      </div>
    </div>
  );
};
