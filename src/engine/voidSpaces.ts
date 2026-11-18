import { PlacedBox, VehicleDefinition, VoidSpace } from '../types/cargo';

export function calculateVoidSpaces(
  boxes: PlacedBox[],
  vehicle: VehicleDefinition
): VoidSpace[] {
  if (boxes.length === 0) {
    return [
      {
        x: 0,
        y: 0,
        z: 0,
        dimX: vehicle.internalLength,
        dimY: vehicle.internalHeight,
        dimZ: vehicle.internalWidth,
        volumeM3: Number(
          ((vehicle.internalLength * vehicle.internalHeight * vehicle.internalWidth) / 1e9).toFixed(2)
        ),
      },
    ];
  }

  const voids: VoidSpace[] = [];

  // 1. Find max extent of placed cargo
  let maxX = 0;
  let maxY = 0;
  let maxZ = 0;

  for (const b of boxes) {
    if (b.x + b.dimX > maxX) maxX = b.x + b.dimX;
    if (b.y + b.dimY > maxY) maxY = b.y + b.dimY;
    if (b.z + b.dimZ > maxZ) maxZ = b.z + b.dimZ;
  }

  // A. End space (between last cargo row and vehicle end door)
  const remainingLength = vehicle.internalLength - maxX;
  if (remainingLength > 200) {
    // at least 20 cm
    voids.push({
      x: maxX,
      y: 0,
      z: 0,
      dimX: remainingLength,
      dimY: vehicle.internalHeight,
      dimZ: vehicle.internalWidth,
      volumeM3: Number(
        ((remainingLength * vehicle.internalHeight * vehicle.internalWidth) / 1e9).toFixed(2)
      ),
    });
  }

  // B. Top clearance (between top of cargo and ceiling) over the loaded region
  const remainingHeight = vehicle.internalHeight - maxY;
  if (remainingHeight > 200 && maxX > 0) {
    voids.push({
      x: 0,
      y: maxY,
      z: 0,
      dimX: maxX,
      dimY: remainingHeight,
      dimZ: vehicle.internalWidth,
      volumeM3: Number(
        ((maxX * remainingHeight * vehicle.internalWidth) / 1e9).toFixed(2)
      ),
    });
  }

  // C. Side gap (between side of cargo and vehicle wall)
  const remainingWidth = vehicle.internalWidth - maxZ;
  if (remainingWidth > 150 && maxX > 0 && maxY > 0) {
    voids.push({
      x: 0,
      y: 0,
      z: maxZ,
      dimX: maxX,
      dimY: maxY,
      dimZ: remainingWidth,
      volumeM3: Number(
        ((maxX * maxY * remainingWidth) / 1e9).toFixed(2)
      ),
    });
  }

  return voids;
}
