// The packing engine on hand-checked loads. `npm test` bundles this with esbuild (no test framework added) and runs node:test.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { packMixed, packVehicle } from '../src/engine/packer';
import { STANDARD_WAGONS } from '../src/presets/wagons';
import { CargoItemDefinition } from '../src/types/cargo';
import { comparisonTables } from '../src/utils/reportTables';

const highSided = STANDARD_WAGONS.find((w) => w.id === 'wagon_high_sided_4axle')!; // 12770 × 2780 × 1960 mm, 67 t
const euroPallet: CargoItemDefinition = {
  id: 'p', name: 'Euro pallet', category: 'pallet', length: 1200, width: 800, height: 1450,
  weightKg: 650, rotation: 'upright_only', color: '#38bdf8', requestedQuantity: 0,
};

test('gaps: what each alignment leaves on each side, and the load face it is braced against', () => {
  // 10 pallets along (12000 mm), 3 across (2400 mm), one layer (1450 mm).
  const front = packVehicle(highSided, euroPallet, undefined, { longitudinal: 'front', lateral: 'left' });
  assert.equal(front.totalBoxesCount, 30);
  assert.deepEqual(front.gaps, { front: 0, rear: 770, left: 0, right: 380, top: 510, loadLength: 12000, loadWidth: 2400, loadHeight: 1450 });
  const centred = packVehicle(highSided, euroPallet, undefined, { longitudinal: 'center', lateral: 'center' });
  assert.deepEqual([centred.gaps!.front, centred.gaps!.rear, centred.gaps!.left, centred.gaps!.right], [385, 385, 190, 190]);
  const rear = packVehicle(highSided, euroPallet, undefined, { longitudinal: 'rear', lateral: 'right' });
  assert.deepEqual([rear.gaps!.front, rear.gaps!.rear, rear.gaps!.left, rear.gaps!.right], [770, 0, 380, 0]);
  const none = packVehicle(highSided, { ...euroPallet, length: 13000 }, undefined, { longitudinal: 'front', lateral: 'left' });
  assert.equal(none.gaps, null, 'nothing loaded, nothing to brace');
});

test('total weight: the space sets the count, each package carries an even share, over the payload is flagged', () => {
  const total = { ...euroPallet, weightKg: 0, weightMode: 'total' as const, totalWeightKg: 40000 };
  const r = packVehicle(highSided, total, undefined, { longitudinal: 'balanced_axles', lateral: 'center' });
  assert.equal(r.totalBoxesCount, 30, 'as many as fit: the weight no longer limits the count');
  assert.ok(Math.abs(r.totalWeightKg - 40000) < 1e-6);
  assert.ok(r.placedBoxes.every((b) => Math.abs(b.weightKg - 40000 / 30) < 1e-9));
  assert.ok(Math.abs(r.balance.frontBogiePercent - 50) <= 1, 'balanced on the bogies with the shared weight');
  const capped = packVehicle(highSided, { ...total, requestedQuantity: 20 }, undefined, { longitudinal: 'front', lateral: 'left' });
  assert.equal(capped.totalBoxesCount, 20, 'a requested count still caps it');
  assert.ok(Math.abs(capped.placedBoxes[0].weightKg - 2000) < 1e-9);
  const heavy = packVehicle(highSided, { ...total, totalWeightKg: 80000 }, undefined, { longitudinal: 'front', lateral: 'left' });
  assert.equal(heavy.stopReason, 'over_payload', '80 t on a 67 t wagon');
  const none = packVehicle(highSided, { ...total, totalWeightKg: 0 }, undefined, { longitudinal: 'balanced_axles', lateral: 'center' });
  assert.ok(none.placedBoxes.every((b) => Number.isFinite(b.x)), 'no weight given: no NaN in the balanced shift');
});

const cottonBale: CargoItemDefinition = {
  id: 'b', name: 'Cotton bale', category: 'bale', length: 1400, width: 530, height: 700,
  weightKg: 225, rotation: 'full_3d', color: '#fef08a', requestedQuantity: 0,
};

test('mixed: each type in its own block along the length, in list order, the shortest block for its count', () => {
  const r = packMixed(highSided, [{ ...euroPallet, requestedQuantity: 20 }, { ...cottonBale, requestedQuantity: 30 }], undefined,
    { longitudinal: 'front', lateral: 'left' });
  // Pallets two across (1200 mm) in ten slabs of 800 mm = 8000 mm; bales five across, two high, three slabs of 1400 = 4200 mm.
  assert.deepEqual(r.perCargo!.map((p) => p.count), [20, 30]);
  assert.equal(r.stopReason, 'quantity_fulfilled');
  assert.equal(r.totalWeightKg, 20 * 650 + 30 * 225);
  const pallets = r.placedBoxes.filter((b) => b.cargoDefId === 'p#0'), bales = r.placedBoxes.filter((b) => b.cargoDefId === 'b#1');
  assert.equal(Math.max(...pallets.map((b) => b.x + b.dimX)), 8000);
  assert.ok(bales.every((b) => b.x >= 8000), 'the second type starts where the first ends');
  assert.deepEqual([r.gaps!.front, r.gaps!.rear, r.gaps!.right], [0, 570, 130], 'the widest block (bales, 2650 mm) sets the side gap');
  for (const a of r.placedBoxes) for (const b of r.placedBoxes) if (a !== b) {
    const overlap = a.x < b.x + b.dimX && b.x < a.x + a.dimX && a.y < b.y + b.dimY && b.y < a.y + a.dimY && a.z < b.z + b.dimZ && b.z < a.z + a.dimZ;
    assert.ok(!overlap, `${a.id} and ${b.id} overlap`);
  }
});

test('mixed: a type that does not all fit says so; a total weight is shared within its own type', () => {
  const r = packMixed(highSided, [{ ...euroPallet, requestedQuantity: 40 }, { ...cottonBale, requestedQuantity: 30 }], undefined,
    { longitudinal: 'center', lateral: 'center' });
  assert.deepEqual(r.perCargo!.map((p) => p.count), [30, 5], '30 pallets fill 12 m; five bales stand on end in the last 770 mm');
  assert.equal(r.stopReason, 'volume_full');
  const t = packMixed(highSided, [{ ...euroPallet, requestedQuantity: 20 }, { ...cottonBale, requestedQuantity: 30, weightMode: 'total', totalWeightKg: 9000 }]);
  assert.ok(t.placedBoxes.filter((b) => b.cargoDefId === 'b#1').every((b) => Math.abs(b.weightKg - 300) < 1e-9));
  assert.ok(Math.abs(t.totalWeightKg - (13000 + 9000)) < 1e-6);
});

test('mixed without counts: the packages share the length equally, so none is left out (owner, 2026-11-19)', () => {
  const r = packMixed(highSided, [cottonBale, euroPallet], undefined, { longitudinal: 'front', lateral: 'left' });
  // Half the 12770 mm each (6385): 45 bales on end take 6300 (nine slabs of 700); the 85 mm they leave goes to the
  // pallets, whose 6470 mm hold 16 (eight slabs of 800, two across).
  assert.deepEqual(r.perCargo!.map((p) => p.count), [45, 16]);
  const fixedFirst = packMixed(highSided, [{ ...euroPallet, requestedQuantity: 6 }, cottonBale, { ...cottonBale, id: 'b2' }]);
  assert.equal(fixedFirst.perCargo![0].count, 6, 'a count is kept');
  assert.ok(fixedFirst.perCargo![1].count > 0 && fixedFirst.perCargo![2].count > 0, 'both uncounted types get space');
  const fixedLast = packMixed(highSided, [cottonBale, { ...euroPallet, requestedQuantity: 6 }]);
  assert.equal(fixedLast.perCargo![1].count, 6, 'space is kept for a counted type further down the list');
});

test('report: every compared option is a row in every section, a mix a row per type (owner, 2026-11-21)', () => {
  const big = { ...euroPallet, id: 'q', name: 'Big', length: 1200, width: 1200, color: '#fef08a' };
  const mixed = packMixed(highSided, [euroPallet, big], undefined, { longitudinal: 'front', lateral: 'center' });
  const options = [
    { label: '1. euro', vehicle: highSided, cargo: euroPallet, result: packVehicle(highSided, euroPallet, undefined, { longitudinal: 'front', lateral: 'left' }) },
    { label: '2. mix', vehicle: highSided, cargo: euroPallet, mix: [{ cargo: euroPallet, count: 3 }, { cargo: big, count: 2 }], result: mixed },
  ];
  const { specs, balance } = comparisonTables(options, 'en', (v) => v);
  const [vehicles, cargo, results] = specs;
  for (const table of [vehicles, results, ...balance]) {
    assert.deepEqual(table.rows.map((r) => r[0]), ['1. euro', '2. mix'], table.title);
    for (const r of table.rows) assert.equal(r.length, table.head.length, table.title);
  }
  assert.deepEqual(cargo.rows.map((r) => r[0]), ['1. euro', '2. mix', '']);
  assert.equal(balance[1].rows[0][6], '12000×2400×1450'); // the loaded block, length × width × height
});
