// Copyright (c) Meta Platforms, Inc. and affiliates.

// PROD-F3 / ruling 621ec9e7: preserve every coplanar draw-order tie.
// Four draws replace the conditional occlusion proof. No camera/near-plane
// exception, geometry omission or renderOrder override is permitted.
// Exact RGBA remains a separate GPU gate; this test does not render.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test as nodeTest } from 'node:test';
import vm from 'node:vm';
import * as THREE from '../vendor/three.module.min.js';
import { buildLuminaireMeshes, packLuminaireMeshes, restoreLuminaireMeshes } from '../scene/luminaires.js';
import { parse } from '../../tools/render/lib/vendor/acorn/acorn.mjs';

const test = (name, body) => nodeTest(name, async (t) => {
  try { await body(t); } catch (error) { throw new Error(String(error.message).slice(0, 512)); }
});

const reference = JSON.parse(readFileSync(new URL('./fixtures/luminaire-finish-parity.json', import.meta.url)));
// Evaluate the real catalog and rigFor, including the shipped JOY dimensions.
// The parity fixture also retains translated/alternate geometry as extra cases.
const lighting = readFileSync(new URL('../scene/lightingvisuals.js', import.meta.url), 'utf8');
const top = parse(lighting, { ecmaVersion: 'latest', sourceType: 'module' }).body;
const declaration = (name) => {
  const nodes = top.filter((n) => (n.type === 'VariableDeclaration' && n.declarations.some((d) => d.id.name === name))
    || (n.type === 'FunctionDeclaration' && n.id.name === name));
  assert.equal(nodes.length, 1, 'shipped rig source anchor: ' + name);
  return lighting.slice(nodes[0].start, nodes[0].end);
};
const ids = ['snooker_luminaire', 'carom_luminaire', 'joy_lowrect'];
const shipped = vm.runInNewContext(
  ['IN', 'CEIL_Y', 'FIXTURES', 'pendantEmitters', 'rigFor'].map(declaration).join('\n')
    + '\n' + JSON.stringify(ids) + '.map((id) => ({ id, emitters: rigFor(id).emitters, ceilingY: CEIL_Y }))',
  { tableMod: {} });
const cases = [...reference.cases, ...Array.from(shipped, (r) => {
  assert.equal(r.emitters.length, 1, 'review a changed luminaire emitter topology');
  return { ...reference.cases.find((c) => c.id === r.id), emitter: r.emitters[0], ceilingY: r.ceilingY, shipped: true };
})];
const authored = ['diffuser', 'housing', 'extrusion', 'hardware', 'cable', 'cord', 'seal', 'reflector'].map((s) => 'obLuminaire-' + s);
const vendor = readFileSync(new URL('../vendor/three.module.min.js', import.meta.url), 'utf8');
const requireTrue = (value, message) => assert.ok(value, message.slice(0, 512));
const begin = vendor.indexOf('function El('), end = vendor.indexOf('function Al(', begin);
assert.ok(begin >= 0 && end > begin, 'vendored opaque comparator moved; review its new definition');
const opaqueCompare = vm.runInNewContext('(' + vendor.slice(begin, end) + ')');
const ordered = (meshes) => meshes.map((object) => ({ object, material: object.material,
  id: object.id, groupOrder: 0, renderOrder: object.renderOrder, z: 0 })).sort(opaqueCompare).map((r) => r.object);

// Every float32 is an integer times 2^-149. BigInt avoids a coplanarity or
// overlap tolerance, including triangles whose faces share only an edge.
const f32 = new Float32Array(1), u32 = new Uint32Array(f32.buffer);
function exact(value) {
  f32[0] = value;
  const bits = u32[0], exponent = (bits >>> 23) & 255, fraction = bits & 0x7fffff;
  assert.notEqual(exponent, 255);
  const n = exponent ? BigInt(0x800000 | fraction) << BigInt(exponent - 1) : BigInt(fraction);
  return bits >>> 31 ? -n : n;
}
const sub = (a, b) => a.map((v, i) => v - b[i]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a.reduce((n, v, i) => n + v * b[i], 0n);
const abs = (n) => n < 0n ? -n : n;
function gcd(a, b) { a = abs(a); b = abs(b); while (b) [a, b] = [b, a % b]; return a; }
function plane(points) {
  const normal = cross(sub(points[1], points[0]), sub(points[2], points[0]));
  if (normal.every((n) => n === 0n)) return null;
  const equation = [...normal, -dot(normal, points[0])];
  const divisor = equation.reduce(gcd);
  // Keep the sign: opposite-facing triangles are not this test's depth tie.
  const coefficients = equation.map((n) => n / divisor);
  const key = coefficients.map((n) => n.toString(16)).join('/');
  const drop = normal.reduce((best, n, i) => abs(n) > abs(normal[best]) ? i : best, 0);
  return { key, coefficients, drop, xyz: points, points: points.map((p) => p.filter((_, i) => i !== drop)) };
}
const bounds = (points, axis) => points.reduce(([lo, hi], p) => [p[axis] < lo ? p[axis] : lo, p[axis] > hi ? p[axis] : hi], [points[0][axis], points[0][axis]]);
const separated = ([a0, a1], [b0, b1]) => a1 <= b0 || b1 <= a0;
function overlaps(a, b) {
  for (const axis of [0, 1]) if (separated(bounds(a, axis), bounds(b, axis))) return false;
  for (const p of [a, b]) for (let i = 0; i < 3; i++) {
    const d = sub(p[(i + 1) % 3], p[i]), n = [d[1], -d[0]];
    const projection = (triangle) => bounds(triangle.map((v) => [dot(v, n)]), 0);
    if (separated(projection(a), projection(b))) return false;
  }
  return true;
}
function triangles(mesh, aRank, bRank, bOffset) {
  const g = mesh.geometry, count = g.index?.count ?? g.attributes.position.count;
  const positions = Array.from({ length: g.attributes.position.count }, (_, i) => {
    const v = new THREE.Vector3().fromBufferAttribute(g.attributes.position, i).applyMatrix4(mesh.matrix);
    return v.toArray().map(exact);
  });
  const parts = mesh.userData.obLuminaireParts, out = [];
  for (const part of parts) {
    const first = part.vertexStart ?? 0, last = first + (part.vertexCount ?? count);
    for (let i = first; i < last; i += 3) {
      const points = [i, i + 1, i + 2].map((v) => positions[g.index ? g.index.getX(v) : v]);
      const p = plane(points);
      if (p) out.push({ ...p, mesh: mesh.name, part: part.name, partTriangleCount: (last - first) / 3,
        a: [aRank, i], b: [bRank, bOffset + i] });
    }
  }
  return out;
}
const order = (a, b) => Math.sign(a[0] - b[0] || a[1] - b[1]);

// No pair can be excused by an occluder or camera premise. Even a near plane
// clipping the tray must leave every exactly coplanar overlap in A's order.
const inwardPairs = {
  'extrusion-rib-1 / mount-0--1': 4, 'extrusion-rib-1 / mount-1--1': 4,
  'extrusion-rib-1 / mount-2--1': 6, 'extrusion-rib-1 / mount-3--1': 8,
  'extrusion-rib-16 / mount-0-1': 8, 'extrusion-rib-16 / mount-1-1': 6,
  'extrusion-rib-16 / mount-2-1': 4, 'extrusion-rib-16 / mount-3-1': 4,
};
function correspondence(original, batch, range) {
  const a = original.geometry, b = batch.geometry, count = a.index?.count ?? a.attributes.position.count;
  requireTrue(range.count === count, 'batch range changed');
  for (let i = 0; i < count; i++) {
    const ai = a.index ? a.index.getX(i) : i, bi = b.index.getX(range.start + i);
    for (let k = 0; k < 3; k++) requireTrue(Object.is(a.attributes.position.array[3 * ai + k], b.attributes.position.array[3 * bi + k]),
      'batch position differs from original');
  }
}
function inspect(group) {
  const handle = group.obLuminaireBatch, originals = handle.originals;
  handle.select(1);
  const actual = ordered(group.children);
  const batches = actual.filter((m) => m.userData.obLuminaireFinishRanges);
  assert.deepEqual(ordered(originals).map((m) => m.name), authored.filter((name) => originals.some((m) => m.name === name)));
  const planes = new Map();
  for (const mesh of originals) {
    const matches = batches.flatMap((batch) => batch.userData.obLuminaireFinishRanges
      .filter((range) => range.name === mesh.name).map((range) => ({ batch, range })));
    requireTrue(matches.length <= 1, 'finish duplicated across batches');
    const { batch, range } = matches[0] ?? {};
    if (range) correspondence(mesh, batch, range);
    const bRank = actual.indexOf(range ? batch : mesh);
    requireTrue(bRank >= 0, 'original missing from opaque layout');
    for (const tri of triangles(mesh, authored.indexOf(mesh.name), bRank, range?.start ?? 0)) {
      const bucket = planes.get(tri.key) ?? []; bucket.push(tri); planes.set(tri.key, bucket);
    }
  }
  const witnesses = new Map(), reversed = new Map();
  for (const bucket of planes.values()) for (let i = 0; i < bucket.length; i++) for (let j = i + 1; j < bucket.length; j++) {
    const a = bucket[i], b = bucket[j];
    if (a.mesh === b.mesh || !overlaps(a.points, b.points)) continue;
    const pair = [a.part, b.part].sort().join(' / ');
    witnesses.set(pair, (witnesses.get(pair) ?? 0) + 1);
    if (order(a.a, b.a) !== order(a.b, b.b)) reversed.set(pair, (reversed.get(pair) ?? 0) + 1);
  }
  const record = (map) => Object.fromEntries([...map].sort(([a], [b]) => a.localeCompare(b)));
  return { witnesses: record(witnesses), reversed: record(reversed) };
}
const materialContract = {
  depthTest: true, depthWrite: true, depthFunc: THREE.LessEqualDepth,
  side: THREE.FrontSide, polygonOffset: false, wireframe: false,
  transparent: false, alphaTest: 0, colorWrite: true,
};
const identity = new THREE.Matrix4().elements;
function checkContracts(group) {
  const handle = group.obLuminaireBatch;
  const selected = handle.meshes.filter((m) => m.userData.obLuminaireFinishRanges
    || m.name === 'obLuminaire-extrusion' || m.name === 'obLuminaire-reflector');
  const sourceNames = new Set(selected.flatMap((m) => m.userData.obLuminaireFinishRanges?.map((r) => r.name) ?? [m.name]));
  // Pin the originals too: the signed-plane order proof requires FrontSide,
  // default depth semantics and no mesh/group renderOrder override in A or B.
  const checked = [...new Set([...selected, ...handle.originals.filter((m) => sourceNames.has(m.name))])];
  for (const object of [group, ...checked]) {
    const label = 'draw-contract ' + (object.name || 'group');
    assert.equal(object.renderOrder, 0, label + ' renderOrder');
    assert.equal(object.layers.mask, 1, label + ' layers');
    assert.deepEqual(Array.from(object.matrix.elements), identity, label + ' local matrix');
    if (!object.isMesh) continue;
    const count = object.geometry.index?.count ?? object.geometry.attributes.position.count;
    assert.equal(object.geometry.drawRange.start, 0, label + ' drawRange.start');
    assert.ok(object.geometry.drawRange.count === Infinity || object.geometry.drawRange.count === count,
      label + ' drawRange.count');
    for (const [key, value] of Object.entries(materialContract)) {
      assert.equal(object.material[key], value, label + ' material.' + key);
    }
  }
}
function check(group) {
  checkContracts(group);
  const result = inspect(group);
  requireTrue(Object.keys(result.reversed).length === 0,
    'unclassified depth ties: ' + JSON.stringify(result.reversed));
  return result;
}
function build(ref, path = 'direct') {
  const built = buildLuminaireMeshes(ref.id, ref.emitter, ref.ceilingY);
  if (path === 'direct') return built.group;
  const packet = structuredClone(packLuminaireMeshes(built));
  const restored = restoreLuminaireMeshes(ref.id, ref.emitter, packet);
  for (const mesh of restored.group.obLuminaireBatch.meshes) {
    const sphere = packet.meshes.find((m) => m.name === mesh.name).sphere;
    assert.deepEqual(mesh.geometry.boundingSphere.center.toArray(), sphere.center, 'restore must keep packet sphere');
    assert.equal(mesh.geometry.boundingSphere.radius, sphere.radius);
  }
  return restored.group;
}
const named = (g, suffix) => g.obLuminaireBatch.meshes.find((m) => m.name === 'obLuminaire-' + suffix);
for (const [index, ref] of cases.entries()) for (const path of ['direct', 'restore']) {
  test(ref.id + '/' + index + '/' + path + ': exact coplanar order with empty classified set', (t) => {
    const group = build(ref, path), result = inspect(group);
    t.diagnostic(JSON.stringify({ fixture: ref.id, index, path, shipped: ref.shipped === true,
      emitter: ref.emitter, ceilingY: ref.ceilingY, ...result }));
    if (index === 0) assert.deepEqual(Object.fromEntries(Object.keys(inwardPairs).map((p) => [p, result.witnesses[p]])), inwardPairs,
      'both wide-FOV witnesses and all eight inward pairs must be examined');
    check(group);
  });
  test(ref.id + '/' + index + '/' + path + ': material allocation brackets extrusion', () => {
    const group = build(ref, path), lens = named(group, 'diffuser');
    const early = named(group, 'finishes-early'), late = named(group, 'finishes-late');
    assert.ok(early && late, 'both finish batches are required');
    assert.equal(early.material.id, lens.material.id + 1, 'housing batch immediately follows lens');
    assert.ok(early.material.id < late.material.id, 'finish batches reordered');
    const extrusion = named(group, 'extrusion'), reflector = named(group, 'reflector');
    if (extrusion) assert.ok(early.material.id < extrusion.material.id && extrusion.material.id < late.material.id,
      'extrusion must precede the late hardware batch');
    if (reflector) assert.ok(late.material.id < reflector.material.id, 'reflector must follow both batches');
    assert.equal(group.children.length, ref.meshes.length - 3, 'four-draw split (three for JOY)');
  });
}
const contractPlants = [
  ['renderOrder', (m) => { m.renderOrder = 1; }],
  ['layers', (m) => { m.layers.mask = 2; }],
  ['local matrix', (m) => { m.matrix.elements[12] = 1; }],
  ['drawRange.start', (m) => { m.geometry.drawRange.start = 3; }],
  ['drawRange.count', (m) => { m.geometry.drawRange.count = m.geometry.index.count - 3; }],
  ...Object.entries(materialContract).map(([key, value]) => ['material.' + key, (m) => {
    m.material[key] = typeof value === 'boolean' ? !value : value + 1;
  }]),
];
for (const path of ['direct', 'restore']) {
  for (const [key, plant] of contractPlants) {
    test('plant draw contract/' + path + '/' + key, () => {
      // Both batches and both unbatched opaque bins get every property plant.
      for (const [caseIndex, name] of [[0, 'finishes-early'], [0, 'finishes-late'], [0, 'extrusion'], [2, 'reflector']]) {
        const group = build(reference.cases[caseIndex], path);
        checkContracts(group);
        plant(named(group, name));
        assert.throws(() => checkContracts(group), (error) => String(error.message).includes(key));
      }
    });
  }
  for (const [key, plant] of contractPlants.slice(0, 3)) {
    test('plant group draw contract/' + path + '/' + key, () => {
      const group = build(reference.cases[0], path);
      checkContracts(group); plant(group);
      assert.throws(() => checkContracts(group), (error) => String(error.message).includes(key));
    });
  }
}
for (const path of ['direct', 'restore']) {
  test('plant late batch ahead of extrusion/' + path + ': both reviewed wide-FOV ties refuse', () => {
    const group = build(reference.cases[0], path); check(group);
    named(group, 'finishes-late').material = named(group, 'finishes-early').material;
    const result = inspect(group);
    assert.deepEqual(result.reversed, inwardPairs, 'the former eight exceptions must all fail');
    assert.throws(() => check(group), /unclassified depth ties.*extrusion-rib-1 \/ mount-0--1/);
    assert.equal(result.reversed['extrusion-rib-1 / mount-3--1'], 8, 'the unmirrored review witness must fail too');
  });
  test('plant housing batch after extrusion/' + path + ': cap ordering refuses', () => {
    const group = build(reference.cases[0], path); check(group);
    const early = named(group, 'finishes-early'), old = early.material;
    early.material = old.clone(); early.material.onBeforeCompile = old.onBeforeCompile;
    assert.throws(() => check(group), /unclassified depth ties/);
  });
}
