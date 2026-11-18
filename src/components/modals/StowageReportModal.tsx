import React from 'react';
import { CargoItemDefinition, PackingResult, VehicleDefinition } from '../../types/cargo';

interface StowageReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  vehicle: VehicleDefinition;
  cargo: CargoItemDefinition;
  result: PackingResult;
}

export const StowageReportModal: React.FC<StowageReportModalProps> = ({
  isOpen,
  onClose,
  vehicle,
  cargo,
  result,
}) => {
  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-3xl max-h-[90vh] rounded-2xl flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950">
          <div className="flex items-center gap-2">
            <span className="text-2xl">📋</span>
            <h3 className="text-base font-bold text-slate-100">
              گزارش رسمی طرح چیدمان و بارگیری (Stowage Plan)
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Printable Content */}
        <div className="p-6 overflow-y-auto space-y-6 text-slate-200 printable-content">
          {/* Header Banner */}
          <div className="border-b-2 border-sky-500 pb-3 flex justify-between items-end">
            <div>
              <h2 className="text-xl font-black text-sky-400">
                برگه فنی مانیفست و الگوی بارگیری ریلی/کانتینری
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                تولیدشده توسط سامانه هوشمند بهینه‌ساز چیدمان بار
              </p>
            </div>
            <div className="text-left text-xs text-slate-400">
              <p>تاریخ صدور: {new Date().toLocaleDateString('fa-IR')}</p>
              <p>شناسه ناوگان: {vehicle.id}</p>
            </div>
          </div>

          {/* Tables Section */}
          <div className="grid grid-cols-2 gap-4">
            {/* Vehicle Info */}
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 text-xs space-y-2">
              <h4 className="font-bold text-sky-400 border-b border-slate-800 pb-1">
                مشخصات بارگیر
              </h4>
              <p><strong>نام:</strong> {vehicle.name}</p>
              <p>
                <strong>ابعاد داخلی:</strong> {(vehicle.internalLength / 1000).toFixed(2)} × {(vehicle.internalWidth / 1000).toFixed(2)} × {(vehicle.internalHeight / 1000).toFixed(2)} متر
              </p>
              <p><strong>حجم مفید:</strong> {vehicle.volumeM3} متر مکعب</p>
              <p><strong>حداکثر تناژ مجاز:</strong> {(vehicle.maxPayloadKg / 1000).toFixed(1)} تن</p>
            </div>

            {/* Cargo Info */}
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 text-xs space-y-2">
              <h4 className="font-bold text-amber-400 border-b border-slate-800 pb-1">
                مشخصات محموله
              </h4>
              <p><strong>نوع بسته:</strong> {cargo.name}</p>
              <p>
                <strong>ابعاد بسته:</strong> {cargo.length} × {cargo.width} × {cargo.height} میلی‌متر
              </p>
              <p><strong>وزن هر بسته:</strong> {cargo.weightKg} کیلوگرم</p>
              <p><strong>قانون چرخش:</strong> {cargo.rotation}</p>
            </div>
          </div>

          {/* Results Summary */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 text-xs">
            <h4 className="font-bold text-emerald-400 border-b border-slate-800 pb-2 mb-3">
              خلاصه نتایج بارگیری
            </h4>
            <div className="grid grid-cols-3 gap-4 text-center">
              <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                <span className="text-slate-400 block mb-1">تعداد بسته‌های بارگیری‌شده:</span>
                <span className="text-xl font-bold font-mono text-sky-400">
                  {result.totalBoxesCount.toLocaleString('fa-IR')}
                </span>
              </div>
              <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                <span className="text-slate-400 block mb-1">وزن کل بارگیری‌شده:</span>
                <span className="text-xl font-bold font-mono text-amber-400">
                  {(result.totalWeightKg / 1000).toFixed(2)} تن
                </span>
                <span className="text-[10px] text-slate-400 block mt-0.5">
                  ({result.weightUtilizationPercent}% سقف وزنی)
                </span>
              </div>
              <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                <span className="text-slate-400 block mb-1">حجم کل بارگیری‌شده:</span>
                <span className="text-xl font-bold font-mono text-emerald-400">
                  {result.totalVolumeM3} متر مکعب
                </span>
                <span className="text-[10px] text-slate-400 block mt-0.5">
                  ({result.volumeUtilizationPercent}% حجم مفید)
                </span>
              </div>
            </div>
          </div>

          {/* Center of Gravity & Safety */}
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 text-xs space-y-2">
            <h4 className="font-bold text-sky-400 border-b border-slate-800 pb-1">
              وضعیت توازن محورها و مرکز ثقل
            </h4>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p><strong>بار بوژی جلو:</strong> {(result.balance.frontBogieLoadKg / 1000).toFixed(1)} تن ({result.balance.frontBogiePercent}%)</p>
                <p><strong>بار بوژی عقب:</strong> {(result.balance.rearBogieLoadKg / 1000).toFixed(1)} تن ({result.balance.rearBogiePercent}%)</p>
              </div>
              <div>
                <p><strong>انحراف طولی مرکز ثقل:</strong> {result.balance.cgLongitudinalOffsetMm} میلی‌متر</p>
                <p><strong>انحراف عرضی مرکز ثقل:</strong> {result.balance.cgLateralOffsetMm} میلی‌متر</p>
              </div>
            </div>
            <p className="mt-2 text-slate-400 italic">
              * استاندارد UIC 502: اختلاف بار بین بوژی‌های جلو و عقب نباید از نسبت ۶۰ به ۴۰ فراتر رود.
            </p>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-slate-800 flex justify-end gap-3 bg-slate-950">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800 transition-colors"
          >
            بستن
          </button>
          <button
            onClick={handlePrint}
            className="px-5 py-2 rounded-lg text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white flex items-center gap-1.5 shadow-lg transition-all"
          >
            <span>🖨️</span>
            <span>چاپ گزارش (Print / PDF)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
