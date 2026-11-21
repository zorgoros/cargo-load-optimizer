import React from 'react';
import { Language, translations } from '../../i18n/translations';
import { PackingResult, VehicleDefinition } from '../../types/cargo';

interface PrintableSchematicsProps {
  vehicle: VehicleDefinition;
  result: PackingResult;
  showTop: boolean;
  showSide: boolean;
  showFront: boolean;
  lang: Language;
  title?: string; // the option these plans belong to, when several are compared
}

export const PrintableSchematics: React.FC<PrintableSchematicsProps> = ({
  vehicle,
  result,
  showTop,
  showSide,
  showFront,
  lang,
  title,
}) => {
  const t = translations[lang];
  const { placedBoxes, balance, voidSpaces } = result;
  const vL = vehicle.internalLength;
  const vW = vehicle.internalWidth;
  const vH = vehicle.allowOverHeight && vehicle.maxLoadingHeight
    ? vehicle.maxLoadingHeight
    : vehicle.internalHeight;

  if (!showTop && !showSide && !showFront) return null;

  return (
    <div className="space-y-4 printable-schematics">
      <h4 className="font-bold text-slate-800 text-xs border-b border-slate-300 pb-1 flex items-center gap-1.5">
        <span>{t.schemTitle}{title ? ` — ${title}` : ''}</span>
      </h4>

      <div className="grid grid-cols-1 gap-4">
        {/* 1. Top View (پلان از بالا) */}
        {showTop && (
          <div className="border border-slate-300 rounded-lg p-2.5 bg-white">
            <div className="flex justify-between items-center text-[10px] text-slate-600 font-bold mb-1 border-b border-slate-200 pb-1">
              <span>{t.schemTop}</span>
              <span>
                {t.schemLength}: {(vL / 1000).toFixed(2)}m × {t.schemWidth}: {(vW / 1000).toFixed(2)}m | {t.schemCgLateral}: {balance.cgLateralOffsetMm} mm
              </span>
            </div>
            <div className="w-full h-28 bg-slate-50 border border-slate-200 rounded flex items-center justify-center p-1">
              <svg className="w-full h-full" viewBox={`0 0 ${vL} ${vW}`} preserveAspectRatio="none">
                {/* Vehicle border */}
                <rect x="0" y="0" width={vL} height={vW} fill="#f8fafc" stroke="#334155" strokeWidth="25" />

                {/* Void regions */}
                {voidSpaces.map((vs, i) => (
                  <rect
                    key={`v-top-${i}`}
                    x={vs.x}
                    y={vs.z}
                    width={vs.dimX}
                    height={vs.dimZ}
                    fill="#fee2e2"
                    stroke="#ef4444"
                    strokeWidth="12"
                    strokeDasharray="30,20"
                  />
                ))}

                {/* Placed Boxes */}
                {placedBoxes.map((b) => (
                  <rect
                    key={`b-top-${b.id}`}
                    x={b.x}
                    y={b.z}
                    width={b.dimX}
                    height={b.dimZ}
                    fill="#bae6fd"
                    stroke="#0284c7"
                    strokeWidth="12"
                  />
                ))}

                {/* Center of Gravity */}
                <g transform={`translate(${vL / 2 + balance.cgLongitudinalOffsetMm}, ${vW / 2 + balance.cgLateralOffsetMm})`}>
                  <circle r="60" fill="#ef4444" />
                  <line x1="-100" y1="0" x2="100" y2="0" stroke="#ffffff" strokeWidth="15" />
                  <line x1="0" y1="-100" x2="0" y2="100" stroke="#ffffff" strokeWidth="15" />
                </g>

                {/* Center line */}
                <line x1="0" y1={vW / 2} x2={vL} y2={vW / 2} stroke="#94a3b8" strokeWidth="8" strokeDasharray="40,20" />
              </svg>
            </div>
          </div>
        )}

        {/* 2. Side View (مقطع طولی از پهلو) */}
        {showSide && (
          <div className="border border-slate-300 rounded-lg p-2.5 bg-white">
            <div className="flex justify-between items-center text-[10px] text-slate-600 font-bold mb-1 border-b border-slate-200 pb-1">
              <span>{t.schemSide}</span>
              <span>
                {t.schemLength}: {(vL / 1000).toFixed(2)}m × {t.schemHeight}: {(vH / 1000).toFixed(2)}m | {t.schemCgLongitudinal}: {balance.cgLongitudinalOffsetMm} mm
              </span>
            </div>
            <div className="w-full h-28 bg-slate-50 border border-slate-200 rounded flex items-center justify-center p-1">
              <svg className="w-full h-full" viewBox={`0 0 ${vL} ${vH}`} preserveAspectRatio="none">
                <rect x="0" y="0" width={vL} height={vH} fill="#f8fafc" stroke="#334155" strokeWidth="25" />

                {/* Physical wagon wall line if over-height */}
                {vehicle.allowOverHeight && vehicle.internalHeight < vH && (
                  <line
                    x1="0"
                    y1={vH - vehicle.internalHeight}
                    x2={vL}
                    y2={vH - vehicle.internalHeight}
                    stroke="#f59e0b"
                    strokeWidth="15"
                    strokeDasharray="40,20"
                  />
                )}

                {/* Void regions */}
                {voidSpaces.map((vs, i) => (
                  <rect
                    key={`v-side-${i}`}
                    x={vs.x}
                    y={vH - vs.y - vs.dimY}
                    width={vs.dimX}
                    height={vs.dimY}
                    fill="#fee2e2"
                    stroke="#ef4444"
                    strokeWidth="12"
                    strokeDasharray="30,20"
                  />
                ))}

                {/* Placed Boxes */}
                {placedBoxes.map((b) => (
                  <rect
                    key={`b-side-${b.id}`}
                    x={b.x}
                    y={vH - b.y - b.dimY}
                    width={b.dimX}
                    height={b.dimY}
                    fill="#fef08a"
                    stroke="#ca8a04"
                    strokeWidth="12"
                  />
                ))}

                {/* Bogies */}
                {vehicle.category === 'wagon' && (
                  <>
                    <circle cx={vL / 2 - ((vehicle.bogieDistance || vL * 0.7) / 2)} cy={vH - 30} r="50" fill="#475569" />
                    <circle cx={vL / 2 + ((vehicle.bogieDistance || vL * 0.7) / 2)} cy={vH - 30} r="50" fill="#475569" />
                  </>
                )}
              </svg>
            </div>
          </div>
        )}

        {/* 3. Front View (نمای روبرو / دهانه درب) */}
        {showFront && (
          <div className="border border-slate-300 rounded-lg p-2.5 bg-white">
            <div className="flex justify-between items-center text-[10px] text-slate-600 font-bold mb-1 border-b border-slate-200 pb-1">
              <span>{t.schemFront}</span>
              <span>
                {t.schemWidth}: {(vW / 1000).toFixed(2)}m × {t.schemHeight}: {(vH / 1000).toFixed(2)}m
              </span>
            </div>
            <div className="w-full h-28 bg-slate-50 border border-slate-200 rounded flex items-center justify-center p-1">
              <svg className="w-full h-full" viewBox={`0 0 ${vW} ${vH}`} preserveAspectRatio="none">
                <rect x="0" y="0" width={vW} height={vH} fill="#f8fafc" stroke="#334155" strokeWidth="25" />

                {placedBoxes.map((b) => (
                  <rect
                    key={`b-front-${b.id}`}
                    x={b.z}
                    y={vH - b.y - b.dimY}
                    width={b.dimZ}
                    height={b.dimY}
                    fill="#bbf7d0"
                    stroke="#16a34a"
                    strokeWidth="12"
                  />
                ))}
              </svg>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
