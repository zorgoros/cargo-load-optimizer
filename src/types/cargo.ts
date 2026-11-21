export type VehicleCategory = 'wagon' | 'container';

export interface VehicleDefinition {
  id: string;
  name: string;
  category: VehicleCategory;
  description: string;
  // Dimensions in millimeters (mm)
  internalLength: number;
  internalWidth: number;
  internalHeight: number; // Wall height or base internal height
  // Over-height loading options (بارگیری فراتر از لبه واگن)
  allowOverHeight?: boolean;
  maxLoadingHeight?: number; // Max allowable loading gauge height (mm)
  // Max payload in kilograms (kg)
  maxPayloadKg: number;
  // Tare weight (empty weight) in kg
  tareWeightKg?: number;
  // Usable volume in m^3
  volumeM3: number;
  // Door clearance in mm
  doorWidth?: number;
  doorHeight?: number;
  // Bogie positions from center (for rail wagons) in mm
  bogieDistance?: number;
}

export type RotationAllowance = 
  | 'upright_only'      // Only rotate on Z-axis (This Side Up - standard orientation)
  | 'side_tilt_allowed' // Can tilt on long sides, but not upside down
  | 'full_3d';          // Can rotate in any of the 6 3D orientations

export interface CargoItemDefinition {
  id: string;
  name: string;
  category: 'pallet' | 'bale' | 'drum' | 'big_bag' | 'box' | 'custom';
  // Dimensions in millimeters (mm)
  length: number;
  width: number;
  height: number;
  // Weight in kilograms (kg): of one package, or ignored when weightMode is 'total'
  weightKg: number;
  // 'total': the user gives the whole cargo's weight; each package carries totalWeightKg / the count that fits
  weightMode?: 'per_package' | 'total';
  totalWeightKg?: number;
  // Rotation allowance
  rotation: RotationAllowance;
  // Max stacking layers (optional, 0 or undefined means unlimited by height)
  maxStackLayers?: number;
  // Color hex code for 3D visualization
  color: string;
  // Quantity to pack (0 means auto-calculate max possible)
  requestedQuantity: number;
}

export interface WallClearance {
  enabled: boolean;
  isUniform: boolean;
  uniformMm: number;
  frontMm: number;
  rearMm: number;
  leftMm: number;
  rightMm: number;
  topMm: number;
}

export type LongitudinalAlignment = 'center' | 'balanced_axles' | 'front' | 'rear';
export type LateralAlignment = 'center' | 'left' | 'right';

export interface AlignmentStrategy {
  longitudinal: LongitudinalAlignment;
  lateral: LateralAlignment;
}

export interface PlacedBox {
  id: string;
  cargoDefId: string;
  name: string;
  // Position in container coordinates (mm) - from bottom-front-left corner (0,0,0)
  x: number; // along length
  y: number; // along height (vertical)
  z: number; // along width
  // Effective dimensions in this orientation (mm)
  dimX: number;
  dimY: number;
  dimZ: number;
  weightKg: number;
  layerIndex: number;
  orientationName: string;
  color: string;
}

export interface VoidSpace {
  x: number;
  y: number;
  z: number;
  dimX: number;
  dimY: number;
  dimZ: number;
  volumeM3: number;
}

// The empty space between the load and each wall after alignment (mm), for bracing and dunnage, and the load's own size:
// a front or rear gap is braced against the load's width × height, a side gap against its length × height, the top against
// its length × width. Top is measured to the loading limit the packer used (the wall, or the loading gauge when allowed).
export interface LoadGaps {
  front: number;
  rear: number;
  left: number;
  right: number;
  top: number;
  loadLength: number;
  loadWidth: number;
  loadHeight: number;
}

export interface BalanceMetrics {
  totalCargoWeightKg: number;
  // Center of Gravity relative to vehicle internal center (-100% to +100%)
  cgLongitudinalOffsetMm: number; // + forward, - rear
  cgLateralOffsetMm: number;      // + right, - left
  cgVerticalMm: number;          // height from floor
  
  // Bogie / Axle load distribution (for wagons)
  frontBogieLoadKg: number;
  rearBogieLoadKg: number;
  frontBogiePercent: number; // e.g. 50%
  rearBogiePercent: number;
  isAxleBalanced: boolean;
  isLateralBalanced: boolean;
  safetyStatus: 'safe' | 'warning' | 'danger';
  warningMessage?: string;
  balanceRecommendation?: string;
}

export interface PackingResult {
  placedBoxes: PlacedBox[];
  totalBoxesCount: number;
  totalWeightKg: number;
  totalVolumeM3: number;
  vehicleVolumeM3: number;
  maxPayloadKg: number;
  volumeUtilizationPercent: number;
  weightUtilizationPercent: number;
  remainingWeightKg: number;
  remainingVolumeM3: number;
  stopReason: 'volume_full' | 'weight_limit_reached' | 'quantity_fulfilled' | 'dimension_exceeded' | 'over_payload';
  balance: BalanceMetrics;
  voidSpaces: VoidSpace[];
  gaps: LoadGaps | null; // null when nothing is loaded
  // Mixed loading only: what each package type got, in list order
  perCargo?: { name: string; color: string; requested: number; count: number; weightKg: number }[];
  maxLayers: number;
  effectiveClearance: {
    front: number;
    rear: number;
    left: number;
    right: number;
    top: number;
  };
}

// One loaded vehicle in a comparison: a case, or one package of a case packed alone. The 3D views, step 3's gaps,
// the print, Word and Excel all read the same list, so they cannot disagree (owner, 2026-11-21).
export interface LoadOption {
  label: string; // numbered: "1. name"
  vehicle: VehicleDefinition;
  cargo: CargoItemDefinition; // one package's weight resolved (total-weight mode spreads the total)
  mix?: { cargo: CargoItemDefinition; count: number }[]; // a mixed load: each type, its count, one package's weight
  result: PackingResult;
  clearance: WallClearance;
  active: boolean; // the one the steps edit
  open: () => void;
}
