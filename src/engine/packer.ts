import {
  AlignmentStrategy,
  CargoItemDefinition,
  PackingResult,
  PlacedBox,
  RotationAllowance,
  VehicleDefinition,
  WallClearance,
} from '../types/cargo';
import { calculateBalanceMetrics } from './balance';
import { calculateVoidSpaces } from './voidSpaces';

// shortcut: boxes under 5 cm are refused rather than packed; lower it if real cargo that small ever matters.
const MIN_BOX_MM = 50;
// shortcut: packing stops at this many boxes (a weightless or tiny box would otherwise place hundreds of thousands
// and stall the 3D view); real loads in these vehicles stay far below it. Raise it with an instanced 3D renderer.
const MAX_BOXES = 4000;

interface Orientation {
  name: string;
  dimX: number;
  dimY: number;
  dimZ: number;
}

function getPermittedOrientations(
  item: CargoItemDefinition,
  allowance: RotationAllowance
): Orientation[] {
  const { length: l, width: w, height: h } = item;

  switch (allowance) {
    case 'upright_only':
      return [
        { name: 'ایستاده - طولی', dimX: l, dimY: h, dimZ: w },
        { name: 'ایستاده - عرضی', dimX: w, dimY: h, dimZ: l },
      ];

    case 'side_tilt_allowed':
      return [
        { name: 'ایستاده - طولی', dimX: l, dimY: h, dimZ: w },
        { name: 'ایستاده - عرضی', dimX: w, dimY: h, dimZ: l },
        { name: 'خوابیده روی پهلو - طولی', dimX: l, dimY: w, dimZ: h },
        { name: 'خوابیده روی پهلو - عرضی', dimX: w, dimY: l, dimZ: h },
      ];

    case 'full_3d':
    default:
      return [
        { name: 'رو به بالا (L×H×W)', dimX: l, dimY: h, dimZ: w },
        { name: 'رو به بالا معکوس (W×H×L)', dimX: w, dimY: h, dimZ: l },
        { name: 'خوابیده طولی (L×W×H)', dimX: l, dimY: w, dimZ: h },
        { name: 'خوابیده عرضی (W×L×H)', dimX: w, dimY: l, dimZ: h },
        { name: 'عمود روی سر (H×W×L)', dimX: h, dimY: w, dimZ: l },
        { name: 'عمود روی پیشانی (H×L×W)', dimX: h, dimY: l, dimZ: w },
      ];
  }
}

export function packVehicle(
  vehicle: VehicleDefinition,
  cargoItem: CargoItemDefinition,
  clearance?: WallClearance,
  alignment?: AlignmentStrategy
): PackingResult {
  const frontCl = clearance?.enabled ? (clearance.isUniform ? clearance.uniformMm : clearance.frontMm) : 0;
  const rearCl = clearance?.enabled ? (clearance.isUniform ? clearance.uniformMm : clearance.rearMm) : 0;
  const leftCl = clearance?.enabled ? (clearance.isUniform ? clearance.uniformMm : clearance.leftMm) : 0;
  const rightCl = clearance?.enabled ? (clearance.isUniform ? clearance.uniformMm : clearance.rightMm) : 0;
  const topCl = clearance?.enabled ? (clearance.isUniform ? clearance.uniformMm : clearance.topMm) : 0;

  const effectiveClearance = {
    front: frontCl,
    rear: rearCl,
    left: leftCl,
    right: rightCl,
    top: topCl,
  };

  const orientations = getPermittedOrientations(cargoItem, cargoItem.rotation);

  let bestResult: PackingResult | null = null;
  let bestScore = -1;

  for (const orient of orientations) {
    const result = simulateGridPacking(
      vehicle,
      cargoItem,
      orient,
      effectiveClearance,
      alignment || { longitudinal: 'center', lateral: 'center' }
    );

    const score = result.volumeUtilizationPercent * 1000 + result.totalBoxesCount;

    if (score > bestScore) {
      bestScore = score;
      bestResult = result;
    }
  }

  return (
    bestResult || createEmptyResult(vehicle, 'dimension_exceeded', effectiveClearance)
  );
}

function simulateGridPacking(
  vehicle: VehicleDefinition,
  cargoItem: CargoItemDefinition,
  orient: Orientation,
  clearance: { front: number; rear: number; left: number; right: number; top: number },
  alignment: AlignmentStrategy
): PackingResult {
  const vL = vehicle.internalLength;
  const vW = vehicle.internalWidth;

  // Effective height considers over-height loading if enabled (حد لبه دیواره در برابر سقف مجاز بارگیری)
  const effectiveMaxH = (vehicle.allowOverHeight && vehicle.maxLoadingHeight && vehicle.maxLoadingHeight > 0)
    ? vehicle.maxLoadingHeight
    : vehicle.internalHeight;

  const maxPayload = vehicle.maxPayloadKg;

  const effL = Math.max(0, vL - (clearance.front + clearance.rear));
  const effW = Math.max(0, vW - (clearance.left + clearance.right));
  const effH = Math.max(0, effectiveMaxH - clearance.top);

  const { dimX, dimY, dimZ } = orient;

  // A field mid-edit can be empty (0) or a few mm: that would loop forever or place millions of boxes and freeze the page.
  if (!(dimX >= MIN_BOX_MM && dimY >= MIN_BOX_MM && dimZ >= MIN_BOX_MM)) {
    return createEmptyResult(vehicle, 'dimension_exceeded', clearance);
  }

  if (dimX > effL || dimY > effH || dimZ > effW) {
    return createEmptyResult(vehicle, 'dimension_exceeded', clearance);
  }

  // Check door clearance if specified
  if (vehicle.doorWidth && vehicle.doorHeight) {
    const fitsThroughDoor =
      (dimZ <= vehicle.doorWidth && dimY <= vehicle.doorHeight) ||
      (dimX <= vehicle.doorWidth && dimY <= vehicle.doorHeight);
    if (!fitsThroughDoor) {
      return createEmptyResult(vehicle, 'dimension_exceeded', clearance);
    }
  }

  const countX = Math.floor(effL / dimX);
  const countY = Math.floor(effH / dimY);
  const countZ = Math.floor(effW / dimZ);

  const maxGeometryCount = countX * countY * countZ;
  const targetQuantity =
    cargoItem.requestedQuantity > 0 ? cargoItem.requestedQuantity : maxGeometryCount;

  const rawBoxes: PlacedBox[] = [];
  let currentWeight = 0;
  let stopReason: PackingResult['stopReason'] = 'volume_full';
  let boxCounter = 1;

  let maxOccupiedX = 0;
  let maxOccupiedZ = 0;

  outerLoop: for (let layer = 0; layer < countY; layer++) {
    if (cargoItem.maxStackLayers && layer >= cargoItem.maxStackLayers) {
      break;
    }

    const yPos = layer * dimY;

    for (let ix = 0; ix < countX; ix++) {
      const xPos = ix * dimX;

      for (let iz = 0; iz < countZ; iz++) {
        const zPos = iz * dimZ;

        if (rawBoxes.length >= MAX_BOXES) {
          break outerLoop;
        }

        if (rawBoxes.length >= targetQuantity) {
          stopReason = 'quantity_fulfilled';
          break outerLoop;
        }

        if (currentWeight + cargoItem.weightKg > maxPayload) {
          stopReason = 'weight_limit_reached';
          break outerLoop;
        }

        rawBoxes.push({
          id: `box-${boxCounter++}`,
          cargoDefId: cargoItem.id,
          name: cargoItem.name,
          x: xPos,
          y: yPos,
          z: zPos,
          dimX,
          dimY,
          dimZ,
          weightKg: cargoItem.weightKg,
          layerIndex: layer + 1,
          orientationName: orient.name,
          color: cargoItem.color,
        });

        currentWeight += cargoItem.weightKg;

        if (xPos + dimX > maxOccupiedX) maxOccupiedX = xPos + dimX;
        if (zPos + dimZ > maxOccupiedZ) maxOccupiedZ = zPos + dimZ;
      }
    }
  }

  // Alignment shift
  let shiftX = clearance.front;
  let shiftZ = clearance.left;

  // Lateral Alignment
  const remainingLateralSpace = effW - maxOccupiedZ;
  if (alignment.lateral === 'center') {
    shiftZ = clearance.left + Math.max(0, Math.floor(remainingLateralSpace / 2));
  } else if (alignment.lateral === 'right') {
    shiftZ = vW - clearance.right - maxOccupiedZ;
  } else {
    shiftZ = clearance.left;
  }

  // Longitudinal Alignment
  const remainingLongitudinalSpace = effL - maxOccupiedX;

  if (alignment.longitudinal === 'center') {
    shiftX = clearance.front + Math.max(0, Math.floor(remainingLongitudinalSpace / 2));
  } else if (alignment.longitudinal === 'balanced_axles') {
    let sumWeightX = 0;
    for (const b of rawBoxes) {
      sumWeightX += b.weightKg * (b.x + b.dimX / 2);
    }
    const rawCgX = rawBoxes.length > 0 ? sumWeightX / currentWeight : 0;
    let optimalShift = vL / 2 - rawCgX;
    optimalShift = Math.max(clearance.front, Math.min(vL - clearance.rear - maxOccupiedX, optimalShift));
    shiftX = Math.floor(optimalShift);
  } else if (alignment.longitudinal === 'rear') {
    shiftX = vL - clearance.rear - maxOccupiedX;
  } else {
    shiftX = clearance.front;
  }

  const placedBoxes: PlacedBox[] = rawBoxes.map((b) => ({
    ...b,
    x: b.x + shiftX,
    z: b.z + shiftZ,
  }));

  const vehicleVolumeM3 = Number(((vL * vW * effectiveMaxH) / 1e9).toFixed(2));
  const singleBoxVolumeM3 = (dimX * dimY * dimZ) / 1e9;
  const totalVolumeM3 = Number((placedBoxes.length * singleBoxVolumeM3).toFixed(2));
  const volumeUtilizationPercent = Number(
    ((totalVolumeM3 / vehicleVolumeM3) * 100).toFixed(1)
  );
  const weightUtilizationPercent = Number(
    ((currentWeight / maxPayload) * 100).toFixed(1)
  );
  const remainingWeightKg = Math.max(0, maxPayload - currentWeight);
  const remainingVolumeM3 = Number(
    Math.max(0, vehicleVolumeM3 - totalVolumeM3).toFixed(2)
  );

  const balance = calculateBalanceMetrics(placedBoxes, vehicle);

  if (!balance.isAxleBalanced || !balance.isLateralBalanced) {
    balance.balanceRecommendation =
      'توزیع بار نامتقارن است. با کلیک روی دکمه «تراز خودکار مرکز ثقل» یا انتخاب حالت «مرکز واگن»، بار به صورت یکنواخت بین بوژی‌ها بالانس می‌شود.';
  } else {
    balance.balanceRecommendation =
      'توزیع بار کاملاً متعادل است. فشار بوژی جلو و عقب در محدوده استاندارد ریلی ۵۰:۵۰ قرار دارد.';
  }

  // Create virtual vehicle reference with effective height for void spaces calculation
  const virtualVehicle: VehicleDefinition = {
    ...vehicle,
    internalHeight: effectiveMaxH,
  };
  const voidSpaces = calculateVoidSpaces(placedBoxes, virtualVehicle);

  return {
    placedBoxes,
    totalBoxesCount: placedBoxes.length,
    totalWeightKg: currentWeight,
    totalVolumeM3,
    vehicleVolumeM3,
    maxPayloadKg: maxPayload,
    volumeUtilizationPercent,
    weightUtilizationPercent,
    remainingWeightKg,
    remainingVolumeM3,
    stopReason,
    balance,
    voidSpaces,
    maxLayers: countY,
    effectiveClearance: clearance,
  };
}

function createEmptyResult(
  vehicle: VehicleDefinition,
  stopReason: PackingResult['stopReason'],
  clearance: { front: number; rear: number; left: number; right: number; top: number }
): PackingResult {
  const effectiveMaxH = (vehicle.allowOverHeight && vehicle.maxLoadingHeight && vehicle.maxLoadingHeight > 0)
    ? vehicle.maxLoadingHeight
    : vehicle.internalHeight;

  const vVolume = Number(
    ((vehicle.internalLength * vehicle.internalWidth * effectiveMaxH) / 1e9).toFixed(2)
  );
  return {
    placedBoxes: [],
    totalBoxesCount: 0,
    totalWeightKg: 0,
    totalVolumeM3: 0,
    vehicleVolumeM3: vVolume,
    maxPayloadKg: vehicle.maxPayloadKg,
    volumeUtilizationPercent: 0,
    weightUtilizationPercent: 0,
    remainingWeightKg: vehicle.maxPayloadKg,
    remainingVolumeM3: vVolume,
    stopReason,
    balance: calculateBalanceMetrics([], vehicle),
    voidSpaces: calculateVoidSpaces([], vehicle),
    maxLayers: 0,
    effectiveClearance: clearance,
  };
}
