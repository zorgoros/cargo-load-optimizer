import { BalanceMetrics, PlacedBox, VehicleDefinition } from '../types/cargo';

export function calculateBalanceMetrics(
  boxes: PlacedBox[],
  vehicle: VehicleDefinition
): BalanceMetrics {
  const totalWeight = boxes.reduce((sum, b) => sum + b.weightKg, 0);

  if (totalWeight === 0 || boxes.length === 0) {
    return {
      totalCargoWeightKg: 0,
      cgLongitudinalOffsetMm: 0,
      cgLateralOffsetMm: 0,
      cgVerticalMm: 0,
      frontBogieLoadKg: 0,
      rearBogieLoadKg: 0,
      frontBogiePercent: 50,
      rearBogiePercent: 50,
      isAxleBalanced: true,
      isLateralBalanced: true,
      safetyStatus: 'safe',
    };
  }

  // Calculate Center of Gravity (CG)
  let sumWeightedX = 0;
  let sumWeightedY = 0;
  let sumWeightedZ = 0;

  for (const b of boxes) {
    const centerX = b.x + b.dimX / 2;
    const centerY = b.y + b.dimY / 2;
    const centerZ = b.z + b.dimZ / 2;

    sumWeightedX += b.weightKg * centerX;
    sumWeightedY += b.weightKg * centerY;
    sumWeightedZ += b.weightKg * centerZ;
  }

  const cgX = sumWeightedX / totalWeight;
  const cgY = sumWeightedY / totalWeight;
  const cgZ = sumWeightedZ / totalWeight;

  const vehicleCenterX = vehicle.internalLength / 2;
  const vehicleCenterZ = vehicle.internalWidth / 2;

  const cgLongitudinalOffsetMm = Math.round(cgX - vehicleCenterX);
  const cgLateralOffsetMm = Math.round(cgZ - vehicleCenterZ);
  const cgVerticalMm = Math.round(cgY);

  // Bogie Load Calculation (for railway wagons or equivalent front/rear container axles)
  const bogieSpan = vehicle.bogieDistance || vehicle.internalLength * 0.7;
  const frontBogiePos = vehicleCenterX - bogieSpan / 2;
  const rearBogiePos = vehicleCenterX + bogieSpan / 2;

  // Moment balance around rear bogie to find front bogie load
  // FrontLoad * bogieSpan = totalWeight * (rearBogiePos - cgX)
  let frontLoad = totalWeight * ((rearBogiePos - cgX) / bogieSpan);
  let rearLoad = totalWeight - frontLoad;

  // Clamp loads if CG falls outside bogie span (extreme case)
  if (frontLoad < 0) frontLoad = 0;
  if (rearLoad < 0) rearLoad = 0;

  const frontPercent = Math.round((frontLoad / totalWeight) * 100);
  const rearPercent = Math.round((rearLoad / totalWeight) * 100);

  // Check safety limits
  // Railway safety standard (UIC 502 / ARA): Axle distribution ratio must not exceed 60:40
  const isAxleBalanced = Math.abs(frontPercent - 50) <= 10;
  // Lateral imbalance should not exceed 5% of internal width
  const lateralToleranceMm = vehicle.internalWidth * 0.05;
  const isLateralBalanced = Math.abs(cgLateralOffsetMm) <= lateralToleranceMm;

  let safetyStatus: 'safe' | 'warning' | 'danger' = 'safe';
  let warningMessage: string | undefined = undefined;

  if (Math.abs(frontPercent - 50) > 15 || Math.abs(cgLateralOffsetMm) > vehicle.internalWidth * 0.1) {
    safetyStatus = 'danger';
    warningMessage = 'عدم توازن شدید بار؛ خطر خروج واگن از ریل یا انحراف کانتینر در پیچ‌ها!';
  } else if (!isAxleBalanced || !isLateralBalanced) {
    safetyStatus = 'warning';
    warningMessage = 'توزیع بار نامتقارن است. پیشنهاد می‌شود بارگیری به شکل یکنواخت بازآرایی شود.';
  }

  return {
    totalCargoWeightKg: Math.round(totalWeight),
    cgLongitudinalOffsetMm,
    cgLateralOffsetMm,
    cgVerticalMm,
    frontBogieLoadKg: Math.round(frontLoad),
    rearBogieLoadKg: Math.round(rearLoad),
    frontBogiePercent: frontPercent,
    rearBogiePercent: rearPercent,
    isAxleBalanced,
    isLateralBalanced,
    safetyStatus,
    warningMessage,
  };
}
