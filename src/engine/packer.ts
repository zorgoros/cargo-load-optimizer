import {
  AlignmentStrategy,
  CargoItemDefinition,
  LoadGaps,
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

// Where the block of boxes (packed from 0,0) goes: along the length by the strategy, across by the lateral one.
function alignmentShift(
  boxes: PlacedBox[],
  alignment: AlignmentStrategy,
  clearance: { front: number; rear: number; left: number; right: number; top: number },
  vL: number, vW: number, effL: number, effW: number, maxOccupiedX: number, maxOccupiedZ: number, weight: number
): { shiftX: number; shiftZ: number } {
  const remainingLateralSpace = effW - maxOccupiedZ;
  const shiftZ = alignment.lateral === 'center' ? clearance.left + Math.max(0, Math.floor(remainingLateralSpace / 2))
    : alignment.lateral === 'right' ? vW - clearance.right - maxOccupiedZ
    : clearance.left;
  const remainingLongitudinalSpace = effL - maxOccupiedX;
  let shiftX = clearance.front;
  if (alignment.longitudinal === 'center') {
    shiftX = clearance.front + Math.max(0, Math.floor(remainingLongitudinalSpace / 2));
  } else if (alignment.longitudinal === 'balanced_axles') {
    let sumWeightX = 0;
    for (const b of boxes) sumWeightX += b.weightKg * (b.x + b.dimX / 2);
    const rawCgX = weight > 0 ? sumWeightX / weight : maxOccupiedX / 2;
    shiftX = Math.floor(Math.max(clearance.front, Math.min(vL - clearance.rear - maxOccupiedX, vL / 2 - rawCgX)));
  } else if (alignment.longitudinal === 'rear') {
    shiftX = vL - clearance.rear - maxOccupiedX;
  }
  return { shiftX, shiftZ };
}

export function loadGaps(boxes: PlacedBox[], length: number, width: number, height: number): LoadGaps | null {
  if (!boxes.length) return null;
  let minX = Infinity, maxX = 0, minZ = Infinity, maxZ = 0, maxY = 0;
  for (const b of boxes) {
    minX = Math.min(minX, b.x); maxX = Math.max(maxX, b.x + b.dimX);
    minZ = Math.min(minZ, b.z); maxZ = Math.max(maxZ, b.z + b.dimZ);
    maxY = Math.max(maxY, b.y + b.dimY);
  }
  return {
    front: Math.round(minX), rear: Math.round(length - maxX), left: Math.round(minZ), right: Math.round(width - maxZ),
    top: Math.round(height - maxY), loadLength: Math.round(maxX - minX), loadWidth: Math.round(maxZ - minZ), loadHeight: Math.round(maxY),
  };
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

  const totalMode = cargoItem.weightMode === 'total';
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

        if (!totalMode && currentWeight + cargoItem.weightKg > maxPayload) {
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

  // Total-weight mode: the space set the count; the given weight is shared evenly. More than the payload is flagged, not cut.
  if (totalMode && rawBoxes.length) {
    const each = Math.max(0, cargoItem.totalWeightKg || 0) / rawBoxes.length;
    for (const b of rawBoxes) b.weightKg = each;
    currentWeight = each * rawBoxes.length;
    if (currentWeight > maxPayload) stopReason = 'over_payload';
  }

  const { shiftX, shiftZ } = alignmentShift(rawBoxes, alignment, clearance, vL, vW, effL, effW, maxOccupiedX, maxOccupiedZ, currentWeight);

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
    gaps: loadGaps(placedBoxes, vL, vW, effectiveMaxH),
    maxLayers: countY,
    effectiveClearance: clearance,
  };
}

// Mixed loading (owner, 2026-11-19): the package types share one vehicle, each in its own block along the length, in list
// order from the front; the alignment then moves the whole load. Each type takes the orientation that fits its count in the
// shortest length. A block fills slab by slab across the full width and height, so a part-filled slab is only the last one.
// shortcut: blocks along the length only, no type stacked on another; upgrade when a real load needs layered mixing.
export function packMixed(
  vehicle: VehicleDefinition,
  cargos: CargoItemDefinition[],
  clearance?: WallClearance,
  alignment?: AlignmentStrategy
): PackingResult {
  const cl = (k: 'frontMm' | 'rearMm' | 'leftMm' | 'rightMm' | 'topMm') => clearance?.enabled ? (clearance.isUniform ? clearance.uniformMm : clearance[k]) : 0;
  const effectiveClearance = { front: cl('frontMm'), rear: cl('rearMm'), left: cl('leftMm'), right: cl('rightMm'), top: cl('topMm') };
  const vL = vehicle.internalLength, vW = vehicle.internalWidth;
  const effectiveMaxH = vehicle.allowOverHeight && vehicle.maxLoadingHeight && vehicle.maxLoadingHeight > 0 ? vehicle.maxLoadingHeight : vehicle.internalHeight;
  const effL = Math.max(0, vL - effectiveClearance.front - effectiveClearance.rear);
  const effW = Math.max(0, vW - effectiveClearance.left - effectiveClearance.right);
  const effH = Math.max(0, effectiveMaxH - effectiveClearance.top);
  const payload = vehicle.maxPayloadKg;

  const rawBoxes: PlacedBox[] = [];
  const perCargo: NonNullable<PackingResult['perCargo']> = [];
  let x0 = 0, weight = 0, maxLayers = 0, short: PackingResult['stopReason'] | null = null;

  // The best orientation of one type in a length budget: the most boxes, then the shortest block.
  const fit = (c: CargoItemDefinition, budget: number, weightSoFar: number, boxesSoFar: number) => {
    const total = c.weightMode === 'total';
    let best: { o: Orientation; n: number; perSlab: number; length: number; layers: number } | null = null;
    for (const o of getPermittedOrientations(c, c.rotation)) {
      if (!(o.dimX >= MIN_BOX_MM && o.dimY >= MIN_BOX_MM && o.dimZ >= MIN_BOX_MM) || o.dimY > effH || o.dimZ > effW || o.dimX > budget) continue;
      if (vehicle.doorWidth && vehicle.doorHeight && !((o.dimZ <= vehicle.doorWidth || o.dimX <= vehicle.doorWidth) && o.dimY <= vehicle.doorHeight)) continue;
      const layers = Math.min(Math.floor(effH / o.dimY), c.maxStackLayers || Infinity);
      const perSlab = layers * Math.floor(effW / o.dimZ);
      const room = Math.floor(budget / o.dimX) * perSlab;
      const byWeight = total || !(c.weightKg > 0) ? Infinity : Math.floor(Math.max(0, payload - weightSoFar) / c.weightKg);
      const n = Math.max(0, Math.min(c.requestedQuantity > 0 ? c.requestedQuantity : room, room, byWeight, MAX_BOXES - boxesSoFar));
      const length = Math.ceil(n / perSlab) * o.dimX;
      if (!best || n > best.n || (n === best.n && length < best.length)) best = { o, n, perSlab, length, layers };
    }
    return best;
  };
  // A type with a count takes the length it needs; the types without one share what is left equally (owner, 2026-11-19:
  // every preset has count 0, so "0 fills the rest" let the first type take the whole vehicle). Shares are worked out as
  // the load is placed, so a share one type cannot use goes to the next.
  const fixedLength = cargos.map((c) => (c.requestedQuantity > 0 ? fit(c, effL, 0, 0)?.length ?? 0 : 0));

  cargos.forEach((c, idx) => {
    const total = c.weightMode === 'total';
    const later = cargos.slice(idx + 1), reserved = fixedLength.slice(idx + 1).reduce((a, l) => a + l, 0);
    const sharers = 1 + later.filter((x) => !(x.requestedQuantity > 0)).length;
    const budget = c.requestedQuantity > 0 ? effL - x0 : Math.max(0, effL - x0 - reserved) / sharers;
    const best = fit(c, budget, weight, rawBoxes.length);
    const n = best?.n ?? 0, want = c.requestedQuantity > 0 ? c.requestedQuantity : n;
    if (n < want) short ??= !best ? 'dimension_exceeded' : !total && c.weightKg > 0 && weight + (n + 1) * c.weightKg > payload ? 'weight_limit_reached' : 'volume_full';
    const each = total ? (n ? Math.max(0, c.totalWeightKg || 0) / n : 0) : c.weightKg;
    if (best) {
      const across = Math.floor(effW / best.o.dimZ);
      for (let k = 0; k < n; k++) {
        const slab = Math.floor(k / best.perSlab), inSlab = k % best.perSlab, layer = Math.floor(inSlab / across), iz = inSlab % across;
        rawBoxes.push({
          id: `box-${rawBoxes.length + 1}`, cargoDefId: `${c.id}#${idx}`, name: c.name,
          x: x0 + slab * best.o.dimX, y: layer * best.o.dimY, z: iz * best.o.dimZ,
          dimX: best.o.dimX, dimY: best.o.dimY, dimZ: best.o.dimZ,
          weightKg: each, layerIndex: layer + 1, orientationName: best.o.name, color: c.color,
        });
      }
      if (n) maxLayers = Math.max(maxLayers, Math.min(best.layers, Math.ceil(n / across)));
      x0 += best.length;
    }
    weight += each * n;
    perCargo.push({ name: c.name, color: c.color, requested: c.requestedQuantity, count: n, weightKg: each * n });
  });

  const maxOccupiedZ = rawBoxes.reduce((m, b) => Math.max(m, b.z + b.dimZ), 0);
  const { shiftX, shiftZ } = alignmentShift(rawBoxes, alignment || { longitudinal: 'center', lateral: 'center' }, effectiveClearance, vL, vW, effL, effW, x0, maxOccupiedZ, weight);
  const placedBoxes = rawBoxes.map((b) => ({ ...b, x: b.x + shiftX, z: b.z + shiftZ }));

  const vehicleVolumeM3 = Number(((vL * vW * effectiveMaxH) / 1e9).toFixed(2));
  const totalVolumeM3 = Number((placedBoxes.reduce((a, b) => a + b.dimX * b.dimY * b.dimZ, 0) / 1e9).toFixed(2));
  const stopReason: PackingResult['stopReason'] = weight > payload ? 'over_payload' : short ?? (cargos.every((c) => c.requestedQuantity > 0) ? 'quantity_fulfilled' : 'volume_full');
  return {
    placedBoxes,
    totalBoxesCount: placedBoxes.length,
    totalWeightKg: weight,
    totalVolumeM3,
    vehicleVolumeM3,
    maxPayloadKg: payload,
    volumeUtilizationPercent: Number(((totalVolumeM3 / vehicleVolumeM3) * 100).toFixed(1)),
    weightUtilizationPercent: Number(((weight / payload) * 100).toFixed(1)),
    remainingWeightKg: Math.max(0, payload - weight),
    remainingVolumeM3: Number(Math.max(0, vehicleVolumeM3 - totalVolumeM3).toFixed(2)),
    stopReason,
    balance: calculateBalanceMetrics(placedBoxes, vehicle),
    voidSpaces: calculateVoidSpaces(placedBoxes, { ...vehicle, internalHeight: effectiveMaxH }),
    gaps: loadGaps(placedBoxes, vL, vW, effectiveMaxH),
    maxLayers,
    effectiveClearance,
    perCargo,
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
    gaps: null,
    maxLayers: 0,
    effectiveClearance: clearance,
  };
}
