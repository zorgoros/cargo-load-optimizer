import { Language, translations } from '../i18n/translations';
import { CargoItemDefinition, PackingResult, VehicleDefinition } from '../types/cargo';

export function exportToWord(
  vehicle: VehicleDefinition,
  cargo: CargoItemDefinition,
  result: PackingResult,
  lang: Language,
  snapshot3D?: string,
  mix?: { cargo: CargoItemDefinition; count: number }[]
) {
  const t = translations[lang];
  const isRtl = lang === 'fa';
  const dir = isRtl ? 'rtl' : 'ltr';
  const textAlign = isRtl ? 'right' : 'left';
  const fontFamily = isRtl ? 'Tahoma, Vazirmatn, Arial, sans-serif' : 'Calibri, Arial, sans-serif';

  const htmlContent = `
    <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
    <head>
      <meta charset='utf-8'>
      <title>${t.appTitle}</title>
      <style>
        body {
          direction: ${dir};
          text-align: ${textAlign};
          font-family: ${fontFamily};
          color: #1e293b;
          line-height: 1.5;
        }
        h1 { color: #0284c7; font-size: 20pt; border-bottom: 2pt solid #0284c7; padding-bottom: 6pt; }
        h2 { color: #334155; font-size: 13pt; margin-top: 15pt; }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 8pt;
          margin-bottom: 12pt;
          direction: ${dir};
        }
        th, td {
          border: 1pt solid #cbd5e1;
          padding: 6pt 8pt;
          text-align: ${textAlign};
          font-size: 9.5pt;
        }
        th {
          background-color: #f1f5f9;
          font-weight: bold;
        }
        .highlight {
          background-color: #e0f2fe;
          font-weight: bold;
        }
        .meta-box {
          background-color: #f8fafc;
          border: 1pt solid #e2e8f0;
          padding: 8pt;
          margin-bottom: 12pt;
          font-size: 9.5pt;
        }
      </style>
    </head>
    <body>
      <h1>${t.appTitle}</h1>
      <div class="meta-box">
        <strong>${isRtl ? 'تاریخ صدور گزارش:' : 'Issue Date:'}</strong> ${new Date().toLocaleDateString(isRtl ? 'fa-IR' : 'en-US')}<br>
        <strong>${isRtl ? 'شناسه ناوگان:' : 'Vehicle ID:'}</strong> ${vehicle.id} | <strong>${vehicle.name}</strong>
      </div>

      ${
        snapshot3D
          ? `
        <h2>${isRtl ? 'تصویر پرسپکتیو سه‌بعدی بارگیری و فضای خالی واگن' : '3D Perspective Cargo Loading & Void Space'}</h2>
        <div style="text-align: center; margin: 12pt 0;">
          <img src="${snapshot3D}" style="width: 100%; max-width: 620px; border: 1pt solid #cbd5e1; border-radius: 6pt;" />
        </div>
      `
          : ''
      }

      <h2>${isRtl ? '۱. مشخصات فنی واگن / کانتینر و محموله' : '1. Fleet & Cargo Specifications'}</h2>
      <table>
        <tr>
          <th>${isRtl ? 'پارامتر' : 'Parameter'}</th>
          <th>${isRtl ? 'مقدار' : 'Value'}</th>
        </tr>
        <tr>
          <td>${isRtl ? 'نام واگن / کانتینر' : 'Vehicle Name'}</td>
          <td>${vehicle.name}</td>
        </tr>
        <tr>
          <td>${isRtl ? 'ابعاد مفید داخلی (متر)' : 'Internal Dimensions (m)'}</td>
          <td>${(vehicle.internalLength / 1000).toFixed(2)} × ${(vehicle.internalWidth / 1000).toFixed(2)} × ${(vehicle.internalHeight / 1000).toFixed(2)}</td>
        </tr>
        <tr>
          <td>${isRtl ? 'سقف مجاز ارتفاع بارگیری' : 'Max Allowable Loading Height'}</td>
          <td>${vehicle.allowOverHeight && vehicle.maxLoadingHeight ? `${vehicle.maxLoadingHeight} mm (${isRtl ? 'فراتر از لبه' : 'Over-height'})` : `${vehicle.internalHeight} mm (${isRtl ? 'محدود به لبه' : 'Wall Edge'})`}</td>
        </tr>
        <tr>
          <td>${isRtl ? 'حداکثر تناژ مجاز بارگیری' : 'Max Payload Capacity'}</td>
          <td>${(vehicle.maxPayloadKg / 1000).toFixed(2)} ${t.tons}</td>
        </tr>
        ${mix ? mix.map((m) => `<tr><td>${m.cargo.name}</td><td>${m.count} × ${m.cargo.length} × ${m.cargo.width} × ${m.cargo.height} mm · ${m.cargo.weightKg} ${t.kg}</td></tr>`).join('') : `
        <tr>
          <td>${isRtl ? 'نام بسته و کالا' : 'Cargo Package'}</td>
          <td>${cargo.name}</td>
        </tr>
        <tr>
          <td>${isRtl ? 'ابعاد هر بسته (میلی‌متر)' : 'Package Dimensions (mm)'}</td>
          <td>${cargo.length} × ${cargo.width} × ${cargo.height}</td>
        </tr>
        <tr>
          <td>${isRtl ? 'وزن هر واحد بسته' : 'Unit Weight'}</td>
          <td>${cargo.weightKg} ${t.kg}</td>
        </tr>`}
      </table>

      <h2>${isRtl ? '۲. خلاصه نتایج چیدمان، حجم و وزن' : '2. Loading & Utilization Summary'}</h2>
      <table>
        <tr class="highlight">
          <td>${isRtl ? 'تعداد کل بسته‌های جاگرفته' : 'Total Packages Fitted'}</td>
          <td>${result.totalBoxesCount.toLocaleString(isRtl ? 'fa-IR' : 'en-US')} ${t.boxesLoaded}</td>
        </tr>
        <tr>
          <td>${isRtl ? 'وزن کل بارگیری‌شده' : 'Total Loaded Weight'}</td>
          <td>${(result.totalWeightKg / 1000).toFixed(2)} ${t.tons} (${result.weightUtilizationPercent}% ${t.weightUtilization})</td>
        </tr>
        <tr>
          <td>${isRtl ? 'حجم کل اشغال‌شده' : 'Total Loaded Volume'}</td>
          <td>${result.totalVolumeM3} ${t.m3} (${result.volumeUtilizationPercent}% ${t.volumeUtilization})</td>
        </tr>
        <tr>
          <td>${t.remainingWeight}</td>
          <td>${(result.remainingWeightKg / 1000).toFixed(2)} ${t.tons}</td>
        </tr>
        <tr>
          <td>${t.remainingVolume}</td>
          <td>${result.remainingVolumeM3} ${t.m3}</td>
        </tr>
      </table>

      <h2>${isRtl ? '۳. توازن بار محوری بوژی‌ها و مرکز ثقل (استاندارد ریلی)' : '3. Axle Load Balance & Center of Gravity'}</h2>
      <table>
        <tr>
          <th>${isRtl ? 'شاخص ایمنی' : 'Metric'}</th>
          <th>${isRtl ? 'مقدار عددی' : 'Value'}</th>
        </tr>
        <tr>
          <td>${t.frontBogie}</td>
          <td>${(result.balance.frontBogieLoadKg / 1000).toFixed(2)} ${t.tons} (${result.balance.frontBogiePercent}%)</td>
        </tr>
        <tr>
          <td>${t.rearBogie}</td>
          <td>${(result.balance.rearBogieLoadKg / 1000).toFixed(2)} ${t.tons} (${result.balance.rearBogiePercent}%)</td>
        </tr>
        <tr>
          <td>${t.longitudinalOffset}</td>
          <td>${result.balance.cgLongitudinalOffsetMm} mm</td>
        </tr>
        <tr>
          <td>${t.lateralOffset}</td>
          <td>${result.balance.cgLateralOffsetMm} mm</td>
        </tr>
      </table>
${result.gaps ? `
      <h2>${t.gapsTitle}</h2>
      <table>
        ${([[t.front, result.gaps.front, result.gaps.loadWidth, result.gaps.loadHeight], [t.rear, result.gaps.rear, result.gaps.loadWidth, result.gaps.loadHeight],
          [t.left, result.gaps.left, result.gaps.loadLength, result.gaps.loadHeight], [t.right, result.gaps.right, result.gaps.loadLength, result.gaps.loadHeight],
          [t.top, result.gaps.top, result.gaps.loadLength, result.gaps.loadWidth]] as const).map(([side, gap, a, b]) =>
          `<tr><td>${side}</td><td>${gap} mm</td><td>${a} × ${b} mm</td></tr>`).join('')}
      </table>` : ''}

      <h2>${t.manifestTableTitle}</h2>
      <table>
        <thead>
          <tr>
            <th>${t.boxNumber}</th>
            <th>${t.boxName}</th>
            <th>${t.layer}</th>
            <th>${isRtl ? 'موقعیت فضایی (X, Y, Z)' : 'Coordinates (X, Y, Z)'}</th>
            <th>${isRtl ? 'ابعاد چیدمان' : 'Dimensions'}</th>
            <th>${t.weight}</th>
          </tr>
        </thead>
        <tbody>
          ${result.placedBoxes.slice(0, 100).map((b, idx) => `
            <tr>
              <td>${idx + 1}</td>
              <td>${b.name}</td>
              <td>${b.layerIndex}</td>
              <td>(${b.x}, ${b.y}, ${b.z})</td>
              <td>${b.dimX} × ${b.dimZ} × ${b.dimY}</td>
              <td>${b.weightKg} ${t.kg}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
      ${result.placedBoxes.length > 100 ? `<p><em>* و ${result.placedBoxes.length - 100} بسته دیگر در فایل اکسل مانیفست ضمیمه شده است.</em></p>` : ''}
    </body>
    </html>
  `;

  const blob = new Blob(['\ufeff', htmlContent], {
    type: 'application/msword;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `Stowage_Report_${vehicle.id}_${Date.now()}.doc`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
