// Copyright (c) Meta Platforms, Inc. and affiliates.

// GH-999: real geometry checks for metal lamp construction. This runs the
// production builders with the vendored Three.js; no DOM or WebGL is needed.
// --source <file> supports a planted red using the pre-fix source on a copy.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import * as THREE from '../vendor/three.module.min.js';
import { authoredPendantBuffers, pendantMaterialBuffers } from '../../tools/lib/pendant-buffer-snapshot.mjs';

// Produced from B's Git objects, not the selected --source or its installer.
// Normal runs have no update/bless mode; a changed fixture fails before tests.
const baselineBytes = fs.readFileSync(new URL('../../tools/fixtures/pendant-buffers-1448078e.json', import.meta.url));
assert.equal(createHash('sha256').update(baselineBytes).digest('hex'),
  'd1e53a88f9b14e83389f577e29fea9f5d3e23a88d7238329a291af63dbbad130', 'immutable B snapshot bytes');
function freezeBaseline(value) {
  if (value && typeof value === 'object') {
    for (const child of Object.values(value)) freezeBaseline(child);
    Object.freeze(value);
  }
  return value;
}
const pendantBaseline = freezeBaseline(JSON.parse(baselineBytes));
assert.equal(pendantBaseline.baseline, '1448078e79df1c6d253e2ff8dbd8eaeef9e959d2');

const args = process.argv.slice(2);
const sourcePath = args.includes('--source') ? args[args.indexOf('--source') + 1]
  : fileURLToPath(new URL('../scene/pendantfixtures.js', import.meta.url));
const source = fs.readFileSync(sourcePath, 'utf8');
// The optional geometry leaf shares the host's unchanged catalog/profile.
// Historical full-source plants still supply their own matching profile.
const lightingSource = source.includes('const FIXTURES = Object.freeze({') ? source
  : fs.readFileSync(new URL('../scene/lightingvisuals.js', import.meta.url), 'utf8');
const drawing = JSON.parse(fs.readFileSync(new URL('../../docs/verification/fixture-construction-999/drawing_measurements.json', import.meta.url), 'utf8'));
function loadBuilders(text) {
  const start = text.includes('const rodMatOf =') ? text.indexOf('const rodMatOf =')
    : text.indexOf('// GH-999: construction for the two metal fixture families.');
  const end = text.includes('function buildLuminaireMeshes(') ? text.indexOf('function buildLuminaireMeshes(')
    : text.indexOf('export const FIXTURE_GEOMETRY_VERSION');
  assert(start >= 0 && end > start, 'production mesh-builder section is present');
  return new Function('THREE', 'CEIL_Y', text.slice(start, end)
    + '\nreturn { buildPendantMeshes, buildRingMeshes, craftedLampBatch,'
    + ' installPendantAggregation: typeof installPendantAggregation === "function" ? installPendantAggregation : null };')(THREE, 2.45);
}
const builders = loadBuilders(source);
let failures = 0, passes = 0;
const check = (name, fn) => {
  try { fn(); passes++; console.log('PASS', name); }
  catch (e) { failures++; console.error('FAIL', name, '—', e.message); }
};
const near = (a, b, eps = 1e-5) => assert(Math.abs(a - b) < eps, `${a} != ${b} ± ${eps}`);
const freeze = f => Object.freeze({ emitters: Object.freeze(f.emitters.map(e => Object.freeze(e))) });
function ray(meshes, origin, direction, far = 10, bothSides = false) {
  const materials = [...new Set(meshes.flatMap(m => Array.isArray(m.material) ? m.material : [m.material]))];
  const sides = materials.map(m => m.side);
  if (bothSides) materials.forEach(m => { m.side = THREE.DoubleSide; });
  try { return new THREE.Raycaster(new THREE.Vector3(...origin), new THREE.Vector3(...direction), 0, far).intersectObjects(meshes, false); }
  finally { materials.forEach((m, i) => { m.side = sides[i]; }); }
}
function partBoxes(group, name) {
  const boxes = [];
  group.traverse(mesh => {
    if (!mesh.isMesh) return;
    const a = mesh.geometry.attributes.position;
    for (const p of mesh.geometry.userData.parts ?? []) {
      if (p.name !== name) continue;
      const box = new THREE.Box3();
      for (let i = p.start; i < p.start + p.count; i++) box.expandByPoint(new THREE.Vector3()
        .fromBufferAttribute(a, mesh.geometry.index?.getX(i) ?? i).applyMatrix4(mesh.matrixWorld));
      boxes.push(box);
    }
  });
  return boxes;
}
function verticesFor(group, name) {
  const parts = [];
  group.traverse(mesh => {
    if (!mesh.isMesh) return;
    const a = mesh.geometry.attributes.position;
    for (const p of mesh.geometry.userData.parts ?? []) {
      if (p.name !== name) continue;
      parts.push(Array.from({ length: p.count }, (_, i) => new THREE.Vector3()
        .fromBufferAttribute(a, mesh.geometry.index?.getX(p.start + i) ?? p.start + i).applyMatrix4(mesh.matrixWorld)));
    }
  });
  return parts;
}
function stationCheck(actual, expected) {
  const tolerance = drawing.tolerance.as_built_mm;
  const matches = (a, b) => Math.abs(a[0] - b[0]) <= tolerance && Math.abs(a[1] - b[1]) <= tolerance;
  assert(actual.length, 'the documented part must exist');
  for (const p of expected) assert(actual.some(v => matches(v, p)), `missing prescribed station ${p}`);
  for (const p of actual) assert(expected.some(v => matches(v, p)), `undocumented station ${p}`);
}
function drawingProfiles(built, f, kind) {
  const e = f.emitters[0];
  const span = f.emitters.at(-1).x - e.x;
  for (const [letter, spec] of Object.entries(drawing.lathe)) {
    if ((kind === 'pendant') !== letter.startsWith('P')) continue;
    check(`${kind}: drawing ${letter} entire section and sector count`, () => {
      const indexed = ['shade-shell', 'enamel-reflector', 'socket-cap', 'socket-retaining-ring', 'frosted-A19'].includes(spec.part);
      const points = verticesFor(built.group, spec.part + (indexed ? '-0' : ''))[0];
      assert(points, spec.part + ' must exist');
      let origin = new THREE.Vector3(e.x, e.y, e.z);
      if (spec.frame === 'bar-end') origin.set(-(span / 2 + 0.11), e.y + 0.218, 0);
      if (spec.frame === 'saddle-base') origin.set(-span * 0.283, e.y + 0.243, 0);
      if (spec.frame === 'canopy-nut-base') origin.set(0, 2.421, 0);
      if (spec.frame === 'track-terminal-base' || spec.frame === 'gripper-base') {
        const box = new THREE.Box3().setFromPoints(points), center = box.getCenter(new THREE.Vector3());
        origin.set(center.x, spec.frame === 'gripper-base' ? 2.421 : e.y + 0.05096, center.z);
      }
      const actual = points.map(v => {
        const p = v.clone().sub(origin).multiplyScalar(1000);
        return spec.axis === 'outward-x' ? [Math.hypot(p.y, p.z), -p.x] : [Math.hypot(p.x, p.z), p.y];
      });
      stationCheck(actual, spec.radius_height);
      assert.equal(points.length, (spec.radius_height.length - 1) * spec.sectors * 6);
    });
  }
  if (kind === 'pendant') {
    check('pendant: drawing C01 shell mating boundaries are identical', () => {
      assert.deepEqual(drawing.lathe.P01.radius_height.at(-1), drawing.lathe.P02.radius_height[0]);
      assert.deepEqual(drawing.lathe.P02.radius_height.at(-1), drawing.lathe.P01.radius_height[0]);
    });
    check('pendant: P15 projected radiant aperture survives the open-shade rebuild', () => {
      // Integrate actual visible vertex radiance through the nominal mouth.
      // This catches a dim reflector + unnormalized small globe even though
      // every geometric dimension and analytic light parameter still passes.
      const radius = 0.185, n = 64, step = 2 * radius / n;
      let radiantArea = 0;
      const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), bary = new THREE.Vector3();
      for (let ix = 0; ix < n; ix++) for (let iz = 0; iz < n; iz++) {
        const x = -radius + (ix + 0.5) * step, z = -radius + (iz + 0.5) * step;
        if (x * x + z * z > radius * radius) continue;
        const hit = ray(built.faces, [e.x + x, e.y - 0.005, e.z + z], [0, 1, 0], 0.3, true)[0];
        if (!hit) continue;
        const g = hit.object.geometry, p = g.attributes.position, color = g.attributes.color;
        let radiance = 1;
        if (color && hit.object.material.vertexColors) {
          a.fromBufferAttribute(p, hit.face.a); b.fromBufferAttribute(p, hit.face.b); c.fromBufferAttribute(p, hit.face.c);
          THREE.Triangle.getBarycoord(hit.point, a, b, c, bary);
          radiance = color.getX(hit.face.a) * bary.x + color.getX(hit.face.b) * bary.y + color.getX(hit.face.c) * bary.z;
        }
        radiantArea += radiance * step * step;
      }
      const ratio = radiantArea / (Math.PI * radius * radius);
      console.log('RADIANT_APERTURE', JSON.stringify({ ratio, referenceArea: Math.PI * radius * radius, radiantArea }));
      assert(ratio >= 0.9 && ratio <= 1.1, `radiant aperture ratio ${ratio} outside [0.9,1.1]`);
    });
  } else {
    const ox = Math.max(...f.emitters.map(q => Math.abs(q.x) + q.w / 2));
    const oz = Math.max(...f.emitters.map(q => Math.abs(q.z) + q.d / 2));
    const sw = f.emitters[0].d;
    check('ring: drawing R01 full closed section, including both groove walls', () => {
      const points = verticesFor(built.group, 'mitered-channel')[0];
      assert(points);
      const width = sw * 1000 + 6;
      const expected = drawing.ring.R01.stations.map(([side, d, h]) =>
        [side === 'o' ? d : side === 'c' ? width / 2 + d : width - d, h]);
      stationCheck(points.map(v => [Math.min(ox + 0.003 - Math.abs(v.x), oz + 0.003 - Math.abs(v.z)) * 1000, (v.y - e.y) * 1000]), expected);
      assert.equal(points.length, (expected.length - 1) * 6 * 6);
    });
    check('ring: drawing R02 full solid lens section', () => {
      const points = verticesFor(built.group, 'recessed-3mm-lens')[0];
      assert(points);
      const expected = drawing.ring.R02.stations_u_height_radiance.map(([u, h, _radiance, offset = 0]) => [u * sw * 1000 + offset, h]);
      stationCheck(points.map(v => [Math.min(ox - Math.abs(v.x), oz - Math.abs(v.z)) * 1000, (v.y - e.y) * 1000]), expected);
      assert.equal(points.length, (expected.length - 1) * 6 * 6);
    });
  }
  check(kind + ': documented finish classes and roughness', () => {
    for (const mesh of built.group.children) {
      const spec = drawing.finish[mesh.name];
      assert(spec, 'finish must have a provenance record: ' + mesh.name);
      assert.equal(mesh.material.type, spec.type);
      if (spec.srgb) assert.equal(mesh.material.color.getHexString(), spec.srgb);
      if (spec.roughness !== undefined) near(mesh.material.roughness, spec.roughness);
      if (spec.metalness !== undefined) near(mesh.material.metalness, spec.metalness);
      if (spec.vertexColors !== undefined) assert.equal(mesh.material.vertexColors, spec.vertexColors);
    }
  });
}
function budgetAndIntegrity(built, limit, calls, label) {
  built.group.updateMatrixWorld(true);
  const meshes = [];
  built.group.traverse(o => { if (o.isMesh) meshes.push(o); });
  check(label + ': finite indexed/non-indexed geometry and complete material ownership', () => {
    for (const m of meshes) {
      assert(m.geometry.attributes.normal, 'surface normals exist');
      for (const a of Object.values(m.geometry.attributes)) assert(a.array.every(Number.isFinite), 'all vertex data finite');
      assert(m.material && !Array.isArray(m.material), 'one material per static draw');
    }
    assert(built.faces.every(m => meshes.includes(m)), 'emissive faces belong to the assembly');
  });
  const triangles = meshes.reduce((n, m) => n + (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3, 0);
  check(label + ': bounded static cost', () => { assert(triangles <= limit, `${triangles} > ${limit} triangles`); assert(meshes.length <= calls, `${meshes.length} > ${calls} material draws`); });
  console.log('CENSUS', label, JSON.stringify({ triangles, materialDraws: meshes.length }));
  return meshes;
}

check('fixture indexing preserves complete vertex bytes, triangle order, seams and separate sort units', () => {
  const group = new THREE.Group(), batch = builders.craftedLampBatch(group);
  const material = new THREE.MeshBasicMaterial({ vertexColors: true });
  // Coincident positions with normal/color seams, signed-zero colors and
  // adjacent Float32 coordinates must not weld. Include reversed winding
  // and a degenerate triangle; neither may be reordered or discarded.
  const vertices = [
    [0, 0, 0, 0, 0, 1, 0, 0.5, 1],
    [1, 0, 0, 0, 0, 1, 0, 0.5, 1],
    [0, 1, 0, 0, 0, 1, 0, 0.5, 1],
    [0, 0, 0, 0, 1, 0, 0, 0.5, 1],
    [0, 0, 0, 0, 0, 1, 0.25, 0.5, 1],
    [0, 0, 0, 0, 0, 1, -0, 0.5, 1],
    [1 + 2 ** -23, 0, 0, 0, 0, 1, 0, 0.5, 1],
  ];
  const order = [0, 1, 2, 2, 1, 0, 0, 0, 1, 3, 1, 2, 4, 1, 2, 5, 1, 2, 0, 6, 2];
  const inputs = [order.slice(0, 9), order.slice(9), order.slice(0, 6)].map(sequence => {
    const g = new THREE.BufferGeometry();
    for (const [j, key] of ['position', 'normal', 'color'].entries()) {
      g.setAttribute(key, new THREE.Float32BufferAttribute(sequence.flatMap(i => vertices[i].slice(j * 3, j * 3 + 3)), 3));
    }
    return g;
  });
  batch.add('first', material, inputs[0]);
  batch.add('second', material, inputs[1]);
  batch.add('separate', material, inputs[2], [0, 0, 0], true);
  const meshes = batch.finish().get(material);
  assert.equal(meshes.length, 2);
  assert.deepEqual(group.children, meshes);
  assert(meshes.every(m => m.material === material));
  assert.deepEqual(meshes[0].geometry.userData.parts, [
    { name: 'first', start: 0, count: 9 }, { name: 'second', start: 9, count: 12 },
  ]);
  assert.deepEqual(meshes[1].geometry.userData.parts, [{ name: 'separate', start: 0, count: 6 }]);
  assert(meshes[0].geometry.index, 'exact indexing must reuse vertices');
  assert.deepEqual(Array.from(meshes[0].geometry.index.array), order);
  assert.deepEqual(Array.from(meshes[1].geometry.index.array), order.slice(0, 6));
  assert.equal(meshes[0].geometry.attributes.position.count, 7);
  assert.equal(meshes[1].geometry.attributes.position.count, 3);
  for (const [i, mesh] of meshes.entries()) {
    const originals = i === 0 ? inputs.slice(0, 2) : inputs.slice(2);
    for (const key of ['position', 'normal', 'color']) {
      const expected = originals.flatMap(g => Array.from(new Uint32Array(g.attributes[key].array.buffer)));
      const actual = new Uint32Array(mesh.geometry.attributes[key].array.buffer);
      assert.deepEqual(Array.from(mesh.geometry.index.array).flatMap(v => Array.from(actual.slice(v * 3, v * 3 + 3))), expected, key);
    }
    const expectedBox = new THREE.Box3();
    for (const g of originals) { g.computeBoundingBox(); expectedBox.union(g.boundingBox); }
    mesh.geometry.computeBoundingBox();
    assert.deepEqual(mesh.geometry.boundingBox, expectedBox);
  }
});

for (const [count, length] of [[3, 1.9812], [3, 2.54], [4, 3.569]]) {
  const label = `pendant ${count} / ${length} m table`;
  const f = freeze({ emitters: Array.from({ length: count }, (_, i) => ({ x: (i - (count - 1) / 2) * length / count, y: 0.9, z: 0, w: 0.33, d: 0.33 })) });
  const before = JSON.stringify(f), built = builders.buildPendantMeshes(f);
  // Three independently sortable optical draws per lamp, plus three hardware
  // finishes. GH-1177 restores the shipped bar's sortable draws after an
  // unshipped merged-mesh draft; triangle and dimensional limits stay fixed.
  const meshes = budgetAndIntegrity(built, 24000, 3 * count + 3, label);
  if (length === 2.54) drawingProfiles(built, f, 'pendant');
  check(label + ': emitter input unchanged', () => assert.equal(JSON.stringify(f), before));
  for (const [i, e] of f.emitters.entries()) {
    check(label + `: shade ${i} has an open optical mouth, not a luminous closing card`, () => {
      for (let a = 0; a < 8; a++) {
        const phi = a * Math.PI / 4;
        const hits = ray(meshes, [e.x + 0.10 * Math.cos(phi), e.y - 0.001, e.z + 0.10 * Math.sin(phi)], [0, 1, 0], 0.03, true);
        assert.equal(hits.length, 0, 'no surface may span the clear opening close to its plane');
      }
    });
    check(label + `: shade ${i} has a recessed curved luminous lamp`, () => {
      const hit = ray(built.faces, [e.x, e.y - 0.01, e.z], [0, 1, 0], 0.09, true)[0];
      assert(hit, 'internal lamp must be visible straight through the open mouth');
      near(hit.point.y - e.y, 0.027, 0.003);
    });
    check(label + `: shade ${i} has two steel-wall surfaces at mid-height`, () => {
      const hits = ray(meshes, [e.x + 0.13, e.y + 0.1, e.z], [-1, 0, 0], 0.07, true);
      const distances = [...new Set(hits.map(h => h.distance.toFixed(6)))].map(Number).sort((a, b) => a - b);
      assert(distances.length >= 2, 'outside and inside of a real shell must both intersect');
      const thickness = distances[1] - distances[0];
      assert(thickness > 0.00035 && thickness < 0.003, `wall thickness ${thickness} m`);
    });
    check(label + `: shade ${i} closes around its socket without a view through the neck`, () => {
      const hit = ray(meshes, [e.x + 0.029, e.y + 0.148, e.z], [0, 1, 0], 0.025, true)[0];
      assert(hit, 'the cap must close the annulus between the socket and shade neck');
      near(hit.point.y - e.y, 0.158, 0.001);
    });
  }
  check(label + ': chain suspension converges into an actual ceiling canopy', () => {
    const canopies = partBoxes(built.group, 'ceiling-canopy');
    assert.equal(canopies.length, 1);
    const size = canopies[0].getSize(new THREE.Vector3());
    near(size.x, 0.2032, 0.001); near(size.z, 0.1143, 0.001); near(canopies[0].max.y, 2.45, 1e-5);
    const links = partBoxes(built.group, 'interlocking-chain-link');
    assert(links.length >= 70 && links.length <= 110, 'two actual link chains are present');
    assert(links.every(b => b.getSize(new THREE.Vector3()).length() < 0.05), 'links are small hollow parts, not giant rods');
    const eyeBoxes = partBoxes(built.group, 'bar-chain-eye');
    assert.equal(eyeBoxes.length, 2);
    near(Math.max(...eyeBoxes.map(b => b.max.y)), 0.9 + 0.3429 * 0.38 / 0.3556, 0.0003);
  });
  check(label + ': supply flex enters the ceiling canopy', () => {
    const cords = partBoxes(built.group, 'chain-woven-flex');
    assert.equal(cords.length, 1);
    assert(cords[0].max.y > 2.432 && cords[0].max.y < 2.45,
      'the cable endpoint must enter the canopy, not stop at the lower chain eye');
  });
  check(label + ': capsule canopy bevel has no closing-seam notch', () => {
    const spec = drawing.pendant.P13;
    const points = verticesFor(built.group, 'ceiling-canopy')[0];
    assert(points, 'the ceiling canopy must exist');
    const radius = spec.capsule_outer_end_radius, bevel = spec.bevel_size_depth;
    const halfStraight = (spec.canopy_length_width_depth[0] - spec.canopy_length_width_depth[1]) / 2;
    const stations = [[radius - bevel, spec.top_y], [radius, spec.top_y - bevel],
      [radius, spec.top_y - bevel - spec.extrusion_depth],
      [radius - bevel, spec.top_y - spec.canopy_length_width_depth[2]]];
    for (const p of points) {
      const r = Math.hypot(Math.max(0, Math.abs(p.x * 1000) - halfStraight), p.z * 1000);
      const error = Math.min(...stations.map(([rr, yy]) => Math.hypot(r - rr, p.y * 1000 - yy)));
      assert(error <= drawing.tolerance.as_built_mm, `canopy section error ${error} mm`);
    }
  });
}

for (const scale of [0.78, 1, 1.3]) {
  const label = `ring footprint scale ${scale}`;
  const ox = 102.4 * 0.0254 * scale / 2, oz = 53 * 0.0254 * scale / 2, sw = 2.75 * 0.0254, y = 1.143;
  const f = freeze({ emitters: [
    { x: 0, z: -(2 * oz - sw) / 2, y, w: 2 * ox - 2 * sw, d: sw },
    { x: 0, z: (2 * oz - sw) / 2, y, w: 2 * ox - 2 * sw, d: sw },
    { x: -(2 * ox - sw) / 2, z: 0, y, w: sw, d: 2 * oz },
    { x: (2 * ox - sw) / 2, z: 0, y, w: sw, d: 2 * oz },
  ] });
  const before = JSON.stringify(f), built = builders.buildRingMeshes(f);
  const meshes = budgetAndIntegrity(built, 8000, 6, label);
  if (scale === 1) drawingProfiles(built, f, 'ring');
  check(label + ': emitter input unchanged', () => assert.equal(JSON.stringify(f), before));
  const x = ox * 0.52, z = oz - sw / 2;
  check(label + ': 60.96 mm section has an open top cable tray', () => {
    // Read the tray beside its power cable, not through the cable itself.
    const floor = ray(meshes, [x, y + 0.065, z + 0.014], [0, -1, 0], 0.08, true)[0];
    assert(floor); near(floor.point.y - y, 0.008, 0.0002);
    const wall = ray(meshes, [x, y + 0.055, oz + 0.012], [0, 0, -1], 0.02, true)[0];
    assert(wall, 'real side wall reaches the published 2.4 inch section height');
    near(wall.point.z, oz + 0.003, 0.001);
  });
  check(label + ': opal lens has thickness, a seat and a preserved optical plane', () => {
    const below = ray(built.faces, [x, y - 0.015, z], [0, 1, 0], 0.04, true)[0];
    const above = ray(built.faces, [x, y + 0.02, z], [0, -1, 0], 0.04, true)[0];
    assert(below && above); near(below.point.y, y); near(above.point.y - below.point.y, 0.003);
    const lip = ray(meshes, [x, y - 0.015, oz + 0.0015], [0, 1, 0], 0.04, true)[0];
    assert(lip); near(lip.point.y, y - 0.004, 0.0002);
  });
  check(label + ': diffuser edges are captured above load-bearing lips', () => {
    const channel = meshes.filter(m => m.name === 'ring-powder-coated-aluminum');
    const ix = ox - sw, iz = oz - sw;
    const probes = [];
    for (const side of [-1, 1]) {
      probes.push([x, side * (oz + 0.0004)], [x, side * (iz - 0.0004)]);
      probes.push([side * (ox + 0.0004), z * 0.52], [side * (ix - 0.0004), z * 0.52]);
    }
    for (const [px, pz] of probes) {
      const panel = ray(built.faces, [px, y - 0.0001, pz], [0, 1, 0], 0.005, true)[0];
      const seat = ray(channel, [px, y - 0.002, pz], [0, 1, 0], 0.008, true)[0];
      const roof = ray(channel, [px, y + 0.0038, pz], [0, -1, 0], 0.008, true)[0];
      assert(panel && seat && roof, 'both panel edges must enter real retaining rebates');
      near(panel.point.y, y, 1e-6);
      near(seat.point.y, panel.point.y, 1e-6);
      near(roof.point.y, y + 0.0032, 1e-6);
    }
  });
  check(label + ': eight thin cables connect the section to ceiling grippers', () => {
    const cables = partBoxes(built.group, 'suspension-cable');
    assert.equal(cables.length, 8, 'manufacturer specifies four cables on each long side');
    for (const b of cables) {
      const size = b.getSize(new THREE.Vector3());
      near(size.x, 0.0015, 1e-6); near(size.z, 0.0015, 1e-6);
      near(b.min.y, y + 0.06096 - 0.004 + 0.005, 1e-6); near(b.max.y, 2.45 - 0.028, 1e-6);
      assert(Math.abs(b.getCenter(new THREE.Vector3()).x) < ox, 'anchors follow the supplied footprint');
    }
    assert.equal(partBoxes(built.group, 'ceiling-gripper').length, 8);
    assert.equal(partBoxes(built.group, 'track-terminal').length, 8);
  });
  check(label + ': every hanger flange bears against the integral T-slot', () => {
    const channel = meshes.filter(m => m.name === 'ring-powder-coated-aluminum');
    const hardware = meshes.filter(m => m.name === 'ring-suspension-steel');
    const terminals = partBoxes(built.group, 'track-terminal');
    assert.equal(terminals.length, 8);
    for (const terminal of terminals) {
      const c = terminal.getCenter(new THREE.Vector3());
      for (const side of [-1, 1]) {
        const at = [c.x, y + 0.054, c.z + side * 0.0045];
        const flange = ray(hardware, at, [0, -1, 0], 0.01, true)[0];
        const seat = ray(channel, [at[0], y + 0.051, at[2]], [0, 1, 0], 0.01, true)[0];
        assert(flange && seat, 'the flange must contact a retaining lip on both sides');
        near(flange.point.y, y + 0.05296, 1e-6);
        near(seat.point.y, flange.point.y, 1e-6);
      }
    }
    const trackFloor = ray(channel, [x, y + 0.055, z], [0, -1, 0], 0.06, true)[0];
    assert(trackFloor); near(trackFloor.point.y, y + 0.010, 1e-6);
  });
  check(label + ': six-section joins have both inside and outside covers', () => {
    assert.equal(partBoxes(built.group, 'center-splice-cover').length, 4);
    assert.equal(partBoxes(built.group, 'folded-corner-x').length, 8);
    assert.equal(partBoxes(built.group, 'folded-corner-z').length, 8);
  });
  check(label + ': every power connector meets the emitted cable at both ends', () => {
    // Probe the actual tessellated wire outside each connector cap. A curve
    // prescription alone cannot prove contact when tube samples skip a turn.
    const parts = verticesFor(built.group, 'concealed-daisy-chain');
    assert.equal(parts.length, 1);
    const cable = new THREE.Mesh(new THREE.BufferGeometry().setFromPoints(parts[0]),
      new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    cable.updateMatrixWorld(true);
    const connectors = partBoxes(built.group, 'section-power-connector');
    assert.equal(connectors.length, 6);
    const misses = [];
    try {
      for (const [index, box] of connectors.entries()) {
        const center = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
        const axis = size.x > size.z ? 'x' : 'z';
        for (const side of [-1, 1]) {
          const probe = center.clone();
          probe[axis] += side * (size[axis] / 2 + 0.002);
          probe.y += 0.01;
          const hit = ray([cable], probe.toArray(), [0, -1, 0], 0.02)[0];
          if (!hit || Math.abs(hit.point.y - center.y) > 0.0023) misses.push({ index, side });
        }
      }
      console.log('CONNECTOR_CABLE_PROBES', JSON.stringify({ scale, probes: 12, misses }));
      assert.equal(misses.length, 0, 'all six connector axes must continue into real cable triangles');
    } finally {
      cable.geometry.dispose(); cable.material.dispose();
    }
  });
  check(label + ': midpoint splice straps bear on both joined members', () => {
    const channel = meshes.filter(m => m.name === 'ring-powder-coated-aluminum');
    const straps = partBoxes(built.group, 'internal-splice-strap');
    assert.equal(straps.length, 6);
    const section = verticesFor(built.group, 'mitered-channel')[0];
    assert(section.some(v => Math.abs(v.x) < 1e-7), 'the two long-side member seams exist at x=0');
    for (const strap of straps) {
      const c = strap.getCenter(new THREE.Vector3());
      for (const side of [-1, 1]) {
        const floor = ray(channel, [side * 0.014, strap.min.y - 0.001, c.z], [0, 1, 0], 0.004, true)[0];
        assert(floor, 'each strap must bridge supported surfaces on both sides of the joint');
        near(floor.point.y, strap.min.y, 1e-6);
      }
    }
  });
  check(label + ': screw caps protrude from every cover face', () => {
    for (const [coverName, screwName, axis, half, perCover] of [
      ['center-splice-cover', 'splice-screw', 'z', oz - sw / 2, 2],
      ['folded-corner-x', 'corner-screw-x', 'z', oz - sw / 2, 1],
      ['folded-corner-z', 'corner-screw-z', 'x', ox - sw / 2, 1],
    ]) {
      const covers = partBoxes(built.group, coverName), heads = partBoxes(built.group, screwName);
      assert(covers.length > 0, 'the documented joining covers must exist');
      assert.equal(heads.length, covers.length * perCover);
      covers.forEach((cover, i) => {
        const center = cover.getCenter(new THREE.Vector3())[axis];
        const normal = Math.sign(center) * (Math.abs(center) > half ? 1 : -1);
        const plane = normal > 0 ? cover.max[axis] : cover.min[axis];
        for (let j = 0; j < perCover; j++) {
          const head = heads[i * perCover + j];
          near(normal > 0 ? head.min[axis] : head.max[axis], plane, 1e-6);
          near(normal > 0 ? head.max[axis] : head.min[axis], plane + normal * 0.0025, 1e-6);
        }
      });
    }
  });
}
// Exercise the actual camera-fade writer on every vertex-colored part.
// Fade amount here is 0 = authored, 1 = gone; lampfade.value uses the
// complementary visibility fraction. No WebGL or room boot is needed.
const fadePath = args.includes('--fade-source') ? args[args.indexOf('--fade-source') + 1]
  : fileURLToPath(new URL('../scene/lampfade.js', import.meta.url));
const fadeSource = fs.readFileSync(fadePath, 'utf8');
const roomImport = "import * as roomMod from './room.js';";
assert.equal(fadeSource.split(roomImport).length, 2, 'one room import is replaced by the test room');
const fadeWindow = {};
const fadeModule = new Function('roomMod', 'window', fadeSource.replace(roomImport, '')
  .replace(/^export /gm, '') + '\nreturn { createLampFade };')({}, fadeWindow);
const catalogStart = lightingSource.indexOf('const FIXTURES = Object.freeze({');
const catalogEnd = lightingSource.indexOf('\n});', catalogStart) + 4;
assert(catalogStart >= 0 && catalogEnd > catalogStart, 'production fixture catalog is present');
const catalog = new Function('IN', lightingSource.slice(catalogStart, catalogEnd)
  + '\nreturn FIXTURES;')(0.0254);
const profileStart = lightingSource.indexOf('const LOOK_BASES =');
const profileEnd = lightingSource.indexOf('// ---- fixture mesh builders');
assert(profileStart >= 0 && profileEnd > profileStart, 'production lighting profile is present');
const profileFor = new Function('FIXTURES', 'rigFor', 'matchGain', 'BRIGHTNESS_MIN', 'BRIGHTNESS_MAX',
  lightingSource.slice(profileStart, profileEnd).replace(/^export /gm, '') + '\nreturn lightingProfile;')(
  catalog, id => catalog[id], () => 1, 0.6, 1.4);

function partRadiance(mesh, part) {
  const color = mesh.geometry.getAttribute('color');
  const rgb = mesh.material.color.toArray();
  const samples = [];
  for (let i = part.start; i < part.start + part.count; i++) {
    const vertex = mesh.geometry.index?.getX(i) ?? i;
    samples.push(rgb[0] * color.getX(vertex), rgb[1] * color.getY(vertex), rgb[2] * color.getZ(vertex));
  }
  return samples;
}

// Independent target in the existing endpoint-calibrated Reinhard space:
// R_L(H) = H / (1 + H - H/L), so authored R_L(L) is exactly 1. Invert
// the desired display fraction into HDR without invoking the alpha writer.
function compensatedTarget(radiance, fadeAmount) {
  const visibility = 1 - fadeAmount;
  const eased = visibility * visibility * (3 - 2 * visibility);
  if (radiance <= 1) return radiance * eased;
  return eased / (1 - eased * (1 - 1 / radiance));
}

let vertexParts = 0;
for (const [id, build] of [['pendant_bar', builders.buildPendantMeshes], ['perimeter_ring', builders.buildRingMeshes]]) {
  const built = build(catalog[id]);
  const profile = profileFor(id, 1, 'sp');
  for (const face of built.faces) face.material.color.setRGB(...profile.face);
  const meshes = [];
  built.group.traverse(mesh => { if (mesh.isMesh) meshes.push(mesh); });
  fadeWindow.__lighting = { state: () => ({ clearanceY: profile.clearanceY }), fixtureMeshes: () => meshes };
  fadeModule.createLampFade({ camera: { position: { y: 0 } } });
  const parts = meshes.filter(mesh => mesh.material.vertexColors).flatMap(mesh => {
    assert(mesh.geometry.getAttribute('color'), 'vertex-colored fixture must provide its color attribute');
    return mesh.geometry.userData.parts.map(part => ({ mesh, part, authored: partRadiance(mesh, part) }));
  });
  assert(parts.length > 0, 'each owned fixture has vertex-colored parts');
  vertexParts += parts.length;
  for (const fadeAmount of [0, 0.5, 1, 0]) {
    fadeWindow.__lampfade.force(1 - fadeAmount);
    for (const { mesh, part, authored } of parts) {
      check(`${id} ${part.name}: fade amount ${fadeAmount} preserves radiance and tracks compensated HDR`, () => {
        const current = partRadiance(mesh, part);
        assert.deepEqual(current, authored, 'fade must never rewrite calibrated vertex or material colors');
        const peak = Math.max(...authored);
        const actual = mesh.material.visible ? peak * mesh.material.opacity : 0;
        const expected = fadeAmount === 0 ? peak : compensatedTarget(peak, fadeAmount);
        console.log('PART_FADE_HDR', JSON.stringify({ fixture: id, part: part.name, brightness: 1,
          fadeAmount, authoredPeak: peak, opacity: mesh.material.opacity,
          visible: mesh.material.visible, actual, expected }));
        if (fadeAmount === 0) {
          assert.equal(actual, peak, 'unfaded HDR must equal its calibrated value exactly, including after restoration');
          assert.equal(mesh.material.transparent, false);
          assert.equal(mesh.material.userData.obLampFadeBase, undefined);
        } else near(actual, expected, 1e-10);
      });
    }
  }
}
check('fade coverage includes all six pendant optical parts and the ring diffuser', () => assert.equal(vertexParts, 7));

check('fade compensation follows live material color and updated vertex colors', () => {
  const geometry = new THREE.BufferGeometry();
  const color = new THREE.Float32BufferAttribute([30, 4, 2, 3, 12, 5], 3);
  geometry.setAttribute('color', color);
  const material = new THREE.MeshBasicMaterial({ vertexColors: true });
  material.color.setRGB(9, 3, 1);
  const mesh = new THREE.Mesh(geometry, material);
  fadeWindow.__lighting = { fixtureMeshes: () => [mesh] };
  fadeModule.createLampFade();
  const verify = peak => {
    fadeWindow.__lampfade.force(0.5);
    near(peak * material.opacity, compensatedTarget(peak, 0.5), 1e-10);
  };
  verify(270);
  // A live brightness/look change must not reuse the previous material RGB.
  material.color.setRGB(1, 4, 2);
  verify(48);
  // Updating the uploaded attribute invalidates its static peak cache.
  color.setXYZ(0, 60, 4, 2); color.needsUpdate = true;
  verify(60);
  // Replacing an attribute must also drop its previous extrema.
  geometry.setAttribute('color', new THREE.Float32BufferAttribute([2, 3, 4], 3));
  verify(12);
  material.vertexColors = false;
  verify(4);
});

// A transparent mesh is sorted as a whole; its triangles still draw in index
// order. Trace the production shade triangles in that order, including the
// depth buffer writes, to catch a near shade discarding the two farther ones.
function shadeContributors(meshes, eye) {
  const direction = new THREE.Vector3(-Math.sign(eye.x), 0, 0);
  const raycaster = new THREE.Raycaster(eye, direction);
  const draws = meshes.map(mesh => {
    if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
    const center = mesh.geometry.boundingSphere.center.clone().applyMatrix4(mesh.matrixWorld);
    return { mesh, depth: center.sub(eye).dot(direction) };
  }).sort((a, b) => b.depth - a.depth);
  let depth = Infinity;
  const contributors = new Set();
  for (const { mesh } of draws) {
    const mat = mesh.material;
    if (!mat.visible || mat.opacity <= 0) continue;
    const side = mat.side;
    try {
      for (const pass of side === THREE.DoubleSide ? [THREE.BackSide, THREE.FrontSide] : [side]) {
        mat.side = pass;
        const hits = raycaster.intersectObject(mesh, false).sort((a, b) => a.faceIndex - b.faceIndex);
        for (const hit of hits) {
          if (mat.depthTest && hit.distance > depth) continue;
          const part = mesh.geometry.userData.parts.find(p =>
            hit.faceIndex * 3 >= p.start && hit.faceIndex * 3 < p.start + p.count);
          assert(part, 'every intersected triangle belongs to a recorded part');
          contributors.add(part.name);
          if (mat.depthTest && mat.depthWrite) depth = hit.distance;
        }
      }
    } finally { mat.side = side; }
  }
  return [...contributors].sort();
}

for (const sign of [-1, 1]) {
  check(`pendant: all three shades contribute during partial fades from x=${sign * 3}`, () => {
    const h = aggregationHarness(3, 2.54, catalog.pendant_bar);
    const plane = catalog.pendant_bar.clearanceY;
    const rows = [];
    try {
      for (const rise of [0.06, 0.08, 0.10]) for (const z of [-0.02, 0, 0.02]) {
        const eye = h.camera.position.set(sign * 3, plane + rise, z);
        h.camera.lookAt(0, eye.y, z);
        h.fade.force(null); h.fade.snapNext(); h.controller.update(1 / 60, true);
        assert(h.fade.value() > 0 && h.fade.value() < 1);
        h.draw(meshes => {
          const shades = meshes.filter(m => m.geometry.userData.parts.some(p => p.name.startsWith('shade-shell-')));
          assert(shades.length, 'the actual shade geometry must be present');
          assert(shades.every(m => m.material.transparent && m.material.depthTest && m.material.opacity > 0 && m.material.opacity < 1));
          rows.push({ eye: eye.toArray(), fade: h.fade.value(), contributors: shadeContributors(shades, eye) });
        });
        h.fade.force(1);
      }
    } finally { h.dispose(); }
    console.log('PART_FADE_DEPTH', JSON.stringify({ end: sign, rows }));
    for (const row of rows) assert.deepEqual(row.contributors,
      ['shade-shell-0', 'shade-shell-1', 'shade-shell-2'], `missing translucent shade at ${row.eye}`);
  });
}

check('pendant: partial fades preserve internal surface occlusion on every lamp', () => {
  const rows = [];
  for (const [count, length] of [[3, 1.9812], [3, 2.54], [4, 3.569]]) {
    const plane = 0.9;
    const f = { emitters: Array.from({ length: count }, (_, i) => ({
      x: (i - (count - 1) / 2) * length / count, y: plane, z: 0, w: 0.33, d: 0.33,
    })) };
    const built = builders.buildPendantMeshes(f);
    built.group.updateMatrixWorld(true);
    const meshes = built.group.children;
    const optical = meshes.filter(m => m.geometry.userData.parts.some(p =>
      /^(shade-shell|enamel-reflector|frosted-A19)-/.test(p.name)));
    for (const sign of [-1, 1]) {
      const camera = new THREE.PerspectiveCamera(50, 1.6, 0.01, 100);
      camera.position.set(sign * 2.4, plane + 0.07, -2.2);
      camera.lookAt(0, plane + 0.1, 0);
      camera.updateMatrixWorld(true);
      const projection = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      fadeWindow.__lighting = { state: () => ({ clearanceY: plane }), fixtureMeshes: () => meshes };
      fadeModule.createLampFade({ camera }).update(1 / 60);
      near(fadeWindow.__lampfade.value(), 0.5, 1e-12);
      // Match the vendored renderer: project each existing bound, then break
      // exact depth ties by mesh id. Recomputing bounds here would discard the
      // production culling/sorting contract that this consumer arm exercises.
      const draws = optical.map(mesh => {
        if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
        const z = mesh.geometry.boundingSphere.center.clone().applyMatrix4(mesh.matrixWorld).applyMatrix4(projection).z;
        return { mesh, z };
      }).sort((a, b) => b.z - a.z || a.mesh.id - b.mesh.id);
      const partAt = hit => hit.object.geometry.userData.parts.find(p =>
        hit.faceIndex * 3 >= p.start && hit.faceIndex * 3 < p.start + p.count).name;
      for (const [i, e] of f.emitters.entries()) for (const dx of [-0.03, 0, 0.03]) for (const rise of [0.045, 0.075, 0.105]) {
        const target = new THREE.Vector3(e.x + dx, e.y + rise, e.z);
        const caster = new THREE.Raycaster(camera.position, target.clone().sub(camera.position).normalize());
        const nearest = caster.intersectObjects(optical, false)[0];
        assert(nearest && partAt(nearest) === 'shade-shell-' + i, 'the probe must enter through this lamp\'s actual outer shell');
        let depth = Infinity;
        const contributors = new Set();
        for (const { mesh } of draws) {
          const material = mesh.material;
          if (!material.visible || material.opacity <= 0) continue;
          for (const hit of caster.intersectObject(mesh, false).sort((a, b) => a.faceIndex - b.faceIndex)) {
            if (material.depthTest && hit.distance > depth) continue;
            contributors.add(partAt(hit));
            if (material.depthTest && material.depthWrite) depth = hit.distance;
          }
        }
        rows.push({ count, length, eye: camera.position.toArray(), target: target.toArray(),
          shell: 'shade-shell-' + i, contributors: [...contributors],
          order: draws.map(d => ({ parts: d.mesh.geometry.userData.parts.map(p => p.name), z: d.z })) });
      }
      fadeWindow.__lampfade.force(1);
    }
  }
  console.log('PART_FADE_INTERNAL', JSON.stringify(rows));
  assert.equal(rows.length, 180);
  for (const row of rows) assert.deepEqual(row.contributors, [row.shell],
    `camera fade exposed a hidden internal surface at ${row.target}, eye ${row.eye}`);
});

check('pendant: authored render bounds contain every vertex', () => {
  for (const [count, length] of [[3, 1.9812], [3, 2.54], [4, 3.569]]) {
    const f = { emitters: Array.from({ length: count }, (_, i) => ({
      x: (i - (count - 1) / 2) * length / count, y: 0.9, z: 0, w: 0.33, d: 0.33,
    })) };
    for (const mesh of builders.buildPendantMeshes(f).group.children) {
      if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
      const { center, radius } = mesh.geometry.boundingSphere;
      const p = mesh.geometry.attributes.position, v = new THREE.Vector3();
      for (let i = 0; i < p.count; i++) assert(v.fromBufferAttribute(p, i).distanceToSquared(center) <= radius * radius * (1 + 1e-12),
        'the sorting bound must remain conservative for renderer and raycaster culling');
    }
  }
});

check('pendant: near-authored fade preserves the nearest visible surface', () => {
  const built = builders.buildPendantMeshes(catalog.pendant_bar);
  built.group.updateMatrixWorld(true);
  const meshes = built.group.children, plane = catalog.pendant_bar.clearanceY;
  const eye = new THREE.Vector3(1.2, plane - 0.60, -1.5);
  const camera = { position: new THREE.Vector3(1.2, plane + 0.2, -1.5) };
  fadeWindow.__lighting = { state: () => ({ clearanceY: plane }), fixtureMeshes: () => meshes };
  const controller = fadeModule.createLampFade({ camera });
  controller.update(1 / 60);
  assert.equal(fadeWindow.__lampfade.value(), 0);
  camera.position.copy(eye);
  controller.update(0.2 * (1 - 1e-6));
  const partAt = hit => hit.object.geometry.userData.parts.find(p =>
    hit.faceIndex * 3 >= p.start && hit.faceIndex * 3 < p.start + p.count).name;
  const rows = [];
  for (const e of catalog.pendant_bar.emitters) for (const dx of [-0.11, 0, 0.11]) for (const dy of [0.04, 0.08, 0.12]) {
    const direction = new THREE.Vector3(e.x + dx, e.y + dy, e.z).sub(eye).normalize();
    const raycaster = new THREE.Raycaster(eye, direction);
    const nearest = raycaster.intersectObjects(meshes, false)[0];
    if (!nearest) continue;
    const draws = meshes.map(mesh => {
      if (!mesh.geometry.boundingSphere) mesh.geometry.computeBoundingSphere();
      const center = mesh.geometry.boundingSphere.center.clone().applyMatrix4(mesh.matrixWorld);
      return { mesh, depth: center.sub(eye).dot(direction) };
    }).sort((a, b) => b.depth - a.depth);
    let depth = Infinity, last = null;
    for (const { mesh } of draws) {
      const mat = mesh.material;
      assert(mat.opacity > 0.999999, 'all tested surfaces are almost opaque');
      for (const hit of raycaster.intersectObject(mesh, false).sort((a, b) => a.faceIndex - b.faceIndex)) {
        if (mat.depthTest && hit.distance > depth) continue;
        last = hit;
        if (mat.depthTest && mat.depthWrite) depth = hit.distance;
      }
    }
    rows.push({ target: [e.x + dx, e.y + dy, e.z], expected: partAt(nearest),
      actual: last && partAt(last), expectedDistance: nearest.distance, actualDistance: last?.distance });
  }
  console.log('PART_FADE_SURFACE', JSON.stringify(rows));
  assert(rows.length >= 15, 'probe enough actual shade/globe intersections');
  for (const row of rows) {
    assert.equal(row.actual, row.expected, `near-opaque surface changed at ${row.target}`);
    near(row.actualDistance, row.expectedDistance, 1e-9);
  }
});

for (const [id, build] of [['pendant_bar', builders.buildPendantMeshes], ['perimeter_ring', builders.buildRingMeshes]]) {
  check(`${id}: fade and environment bake restore every authored depth state`, () => {
    const meshes = build(catalog[id]).group.children;
    meshes[0].material.depthWrite = false; // Include a deliberately non-default authored state.
    const state = m => ({ transparent: m.transparent, opacity: m.opacity,
      depthWrite: m.depthWrite, depthTest: m.depthTest, visible: m.visible });
    const authored = meshes.map(m => state(m.material));
    fadeWindow.__lighting = { fixtureMeshes: () => meshes };
    fadeModule.createLampFade();
    fadeWindow.__lampfade.force(0.5);
    for (const [i, mesh] of meshes.entries()) {
      assert.equal(mesh.material.depthWrite, authored[i].depthWrite, 'near-opacity fades must retain authored surface occlusion');
      assert.equal(mesh.material.depthTest, authored[i].depthTest, 'opaque scene occlusion remains enabled');
    }
    const faded = meshes.map(m => state(m.material));
    const restoreFade = fadeWindow.__lampfade.suspendForBake();
    assert.deepEqual(meshes.map(m => state(m.material)), authored);
    restoreFade();
    assert.deepEqual(meshes.map(m => state(m.material)), faded);
    fadeWindow.__lampfade.force(0);
    assert(meshes.every(m => !m.material.visible));
    fadeWindow.__lampfade.force(1);
    assert.deepEqual(meshes.map(m => state(m.material)), authored);
    assert(meshes.every(m => m.material.userData.obLampFadeBase === undefined));
  });
}

check('separate fixture meshes keep their authored depth writes during fades', () => {
  for (const depthWrite of [true, false]) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ depthWrite }));
    fadeWindow.__lighting = { fixtureMeshes: () => [mesh] };
    fadeModule.createLampFade();
    fadeWindow.__lampfade.force(0.5);
    assert.equal(mesh.material.depthWrite, depthWrite);
    fadeWindow.__lampfade.force(1);
    assert.equal(mesh.material.depthWrite, depthWrite);
  }
});

check('indexed fixture inputs retain triangle bytes without an expanded temporary', () => {
  const geometry = new THREE.SphereGeometry(0.03, 16, 12);
  const expected = geometry.clone().translate(0.2, 0.7, -0.1);
  let expansions = 0;
  const expand = geometry.toNonIndexed;
  geometry.toNonIndexed = function () { expansions++; return expand.call(this); };
  const group = new THREE.Group(), material = new THREE.MeshStandardMaterial();
  const batch = builders.craftedLampBatch(group);
  batch.add('indexed-input', material, geometry, [0.2, 0.7, -0.1]);
  const actual = batch.finish().get(material)[0].geometry;
  for (const key of ['position', 'normal']) {
    const words = g => {
      const a = g.attributes[key].array;
      const bits = new Uint32Array(a.buffer, a.byteOffset, a.length);
      return Array.from(g.index.array).flatMap(i => Array.from(bits.subarray(i * 3, i * 3 + 3)));
    };
    assert.deepEqual(words(actual), words(expected), key + ' triangle bytes');
  }
  assert.equal(expansions, 0, 'do not allocate a full non-indexed copy before indexing it again');
  assert.equal(actual.index.count, expected.index.count);
  assert.equal(actual.index.array.BYTES_PER_ELEMENT, 2, 'retain the small element-buffer format');
});

check('fixture vertex hash collisions cannot weld color or normal seams', () => {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([
    0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0,
  ], 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute([
    0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 0, 1,
  ], 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute([
    0, 0.5, 1, 0, 0.5, 1, 0, 0.5, 1, 0, 0.5, 1, -0, 0.5, 1,
  ], 3));
  geometry.setIndex([0, 1, 2, 3, 1, 2, 4, 1, 2, 2, 1, 0]);
  const original = geometry.clone();
  const group = new THREE.Group(), material = new THREE.MeshBasicMaterial({ vertexColors: true });
  const batch = builders.craftedLampBatch(group);
  batch.add('colliding-input', material, geometry);
  const imul = Math.imul;
  let actual;
  try {
    Math.imul = () => 0; // Force every numeric hash into one bucket.
    actual = batch.finish().get(material)[0].geometry;
  } finally { Math.imul = imul; }
  assert.equal(actual.attributes.position.count, 5);
  assert.deepEqual(Array.from(actual.index.array), Array.from(original.index.array));
  for (const key of ['position', 'normal', 'color']) {
    assert.deepEqual(new Uint32Array(actual.attributes[key].array.buffer),
      new Uint32Array(original.attributes[key].array.buffer), key + ' collision safety');
  }
});

for (const [id, build] of [['pendant_bar', builders.buildPendantMeshes], ['perimeter_ring', builders.buildRingMeshes]]) {
  check(id + ': static parts need no local recomposition and have bounds before the first draw', () => {
    const { group } = build(catalog[id]);
    const meshes = group.children.filter(m => m.isMesh);
    const boundsReady = meshes.every(m => m.geometry.boundingSphere && Number.isFinite(m.geometry.boundingSphere.radius));
    let localComposes = 0;
    for (const mesh of meshes) {
      const compose = mesh.matrix.compose;
      mesh.matrix.compose = function (...args) { localComposes++; return compose.apply(this, args); };
    }
    for (let frame = 0; frame < 4; frame++) {
      group.position.set(frame * 0.1, 0.3, -0.2);
      group.rotation.y = frame * 0.2;
      group.scale.set(1.2, 0.8, 0.9);
      group.updateMatrixWorld(true);
      for (const mesh of meshes) assert.deepEqual(mesh.matrixWorld.elements, group.matrixWorld.elements,
        'parent movement must still reach every static part');
    }
    console.log('FIXTURE_FRAME_WORK', JSON.stringify({ id, meshes: meshes.length, frames: 4, localComposes, boundsReady }));
    assert.equal(localComposes, 0, 'static identity transforms must not be recomposed every frame');
    assert(boundsReady, 'frustum culling must not scan fixture vertices on the first visible frame');
  });
}

// GH-1204: exercise the actual render hooks with real Three scene objects.
// This counts render-list submissions and compares geometry; it is not a
// WebGL pixel result or a frame-time measurement.
function aggregationHarness(count = 3, length = 2.54, fixture = null, implementation = builders) {
  const rig = fixture ?? { emitters: Array.from({ length: count }, (_, i) => ({
    x: (i - (count - 1) / 2) * length / count, y: 0.9, z: 0, w: 0.33, d: 0.33,
  })) };
  const built = implementation.buildPendantMeshes(rig), authored = built.group.children;
  const scene = new THREE.Scene(), owner = new THREE.Group();
  scene.add(owner); owner.add(built.group);
  const camera = new THREE.PerspectiveCamera(50, 1.6, 0.01, 100);
  camera.position.set(3.5, 1, -3.5); camera.lookAt(0, 1, 0);
  const renderer = { xr: { isPresenting: false } };
  const observerCalls = [];
  const before = scene.onBeforeRender = function (r, s, c, target) {
    assert.strictEqual(this, scene); assert.strictEqual(r, renderer);
    assert.strictEqual(s, scene); assert.strictEqual(c, camera); assert.equal(target, null);
    assert(built.group.children === authored, 'before observers see authored meshes');
    observerCalls.push('before');
  };
  const after = scene.onAfterRender = function (r, s, c) {
    assert.strictEqual(this, scene); assert.strictEqual(r, renderer);
    assert.strictEqual(s, scene); assert.strictEqual(c, camera);
    assert(built.group.children === authored, 'after observers see authored meshes');
    observerCalls.push('after');
  };
  fadeWindow.__lighting = { state: () => ({ clearanceY: rig.clearanceY ?? 0.9 }), fixtureMeshes: () => built.group.children };
  const controller = fadeModule.createLampFade({ camera });
  const fade = fadeWindow.__lampfade;
  fade.force(1);
  // Instance-identity checks also retain a pre-install view. Geometry and
  // radiance truth still come from the immutable B fixture below.
  const beforeInstall = materialTriangles(authored);
  const stop = implementation.installPendantAggregation?.(built.group, fade);
  const begin = () => {
    scene.updateMatrixWorld(true); camera.updateMatrixWorld(true);
    scene.onBeforeRender(renderer, scene, camera, null);
  };
  const end = () => scene.onAfterRender(renderer, scene, camera);
  const draw = fn => { begin(); try { return fn(built.group.children); } finally { end(); } };
  return { built, authored, scene, owner, camera, renderer, fade, controller, stop, begin, end, draw,
    beforeInstall, observerCalls, before, after, dispose: () => scene.remove(owner) };
}

function materialTriangles(meshes) {
  const records = new Map();
  for (const mesh of meshes) {
    const geometry = mesh.geometry;
    let record = records.get(mesh.material);
    if (!record) { record = { parts: [], attributes: {} }; records.set(mesh.material, record); }
    record.parts.push(...geometry.userData.parts.map(({ name, count }) => ({ name, count })));
    for (const [name, attr] of Object.entries(geometry.attributes)) {
      const words = new Uint32Array(attr.array.buffer, attr.array.byteOffset, attr.array.byteLength / 4);
      const values = record.attributes[name] ??= [];
      for (let i = 0; i < geometry.index.count; i++) {
        const v = geometry.index.getX(i);
        for (let j = 0; j < attr.itemSize; j++) values.push(words[v * attr.itemSize + j]);
      }
    }
  }
  return records;
}

function equalMaterialTriangles(actual, expected) {
  assert.equal(actual.size, expected.size, 'same material owners');
  for (const [material, want] of expected) {
    assert(actual.has(material), 'aggregate must reuse the authored material instance');
    const got = actual.get(material);
    assert.deepEqual(got.parts, want.parts, material.name + ': same part names, order and triangle counts');
    assert.deepEqual(Object.keys(got.attributes), Object.keys(want.attributes), material.name + ': same attributes');
    for (const [name, words] of Object.entries(want.attributes)) {
      const values = got.attributes[name];
      assert.equal(values.length, words.length, material.name + '/' + name + ': expanded word count');
      const mismatch = values.findIndex((word, i) => word !== words[i]);
      assert(mismatch === -1, material.name + '/' + name + ': changed word at ' + mismatch);
    }
  }
}

function pinnedPendant(count, length) {
  const baseline = pendantBaseline.cases.find(row => row.count === count && row.length === length);
  assert(baseline, 'immutable B1448078e case is present');
  return baseline;
}
// The baseline's material.linearColor components come from the color conversion
// (Math.pow), which can differ by an ulp on another node version (measured between
// 22.23.1 and 26.3.1). Only a non-integer linearColor component is compared within
// 1e-12 relative to the pinned value, both finite; every other leaf, key, type and
// array length stays exact.
function closeDeep(actual, expected, message, path = '') {
  if (typeof expected === 'number' && !Number.isInteger(expected) && /\/material\/linearColor\/\d+$/.test(path)) {
    assert(Number.isFinite(actual) && Number.isFinite(expected) && Math.abs(actual - expected) <= 1e-12 * Math.abs(expected),
      `${message}: ${path} ${actual} != ${expected}`);
  } else if (expected === null || typeof expected !== 'object') {
    assert.equal(actual, expected, `${message}: ${path}`);
  } else {
    assert(actual !== null && typeof actual === 'object' && Array.isArray(actual) === Array.isArray(expected),
      `${message}: ${path} shape`);
    const keys = Object.keys(expected);
    assert.deepEqual(Object.keys(actual).sort(), [...keys].sort(), `${message}: ${path} keys`);
    for (const key of keys) closeDeep(actual[key], expected[key], message, path + '/' + key);
  }
}
function equalPinnedAuthored(meshes, baseline) {
  closeDeep(authoredPendantBuffers(meshes), baseline.authored,
    'immutable B1448078e authored geometry, attributes and materials after installation');
}
function equalPinnedMaterials(meshes, baseline) {
  closeDeep(pendantMaterialBuffers(meshes), baseline.materials,
    'immutable B1448078e material triangles, all attribute bytes and effective radiance');
}

for (const [count, length] of [[3, 1.9812], [3, 2.54], [4, 3.569]]) {
  check(`pendant aggregation ${count}/${length}: six opaque draws preserve every triangle, attribute and material`, () => {
    const h = aggregationHarness(count, length);
    const baseline = pinnedPendant(count, length);
    const faceHandles = h.built.faces.slice();
    try {
      equalPinnedAuthored(h.authored, baseline);
      equalPinnedMaterials(h.authored, baseline);
      h.draw(active => {
        assert.equal(active.length, 6, 'fully visible opaque pendant needs six material draws');
        equalPinnedMaterials(active, baseline);
        equalMaterialTriangles(materialTriangles(active), h.beforeInstall);
        assert(h.built.faces.length === faceHandles.length && h.built.faces.every((face, i) => face === faceHandles[i]), 'brightness/radiance handles remain stable');
        for (const mesh of active) {
          assert(mesh.parent === h.built.group, 'rendered mesh belongs to the fixture');
          assert.deepEqual(mesh.matrixWorld.elements, h.built.group.matrixWorld.elements);
        }
        console.log('PENDANT_OPAQUE_SUBMISSIONS', JSON.stringify({ count, length, before: h.authored.length, after: active.length,
          triangles: active.reduce((n, m) => n + m.geometry.index.count / 3, 0) }));
      });
      assert(h.built.group.children === h.authored, 'authored child list restored');
      for (const mesh of h.authored) assert(mesh.parent === h.built.group, 'rendered mesh belongs to the fixture');
      equalPinnedAuthored(h.authored, baseline);
      equalPinnedMaterials(h.authored, baseline);
      equalMaterialTriangles(materialTriangles(h.authored), h.beforeInstall);
      assert.deepEqual(h.observerCalls, ['before', 'after']);
    } finally { h.dispose(); }
  });
}

// Review's two installation-time plants changed both the old expected and
// actual values. Keep them as permanent controls of the fixed B assertions.
for (const [name, needle, insertion] of [
  ['source color',
    '          const source = new Uint8Array(attribute.array.buffer, attribute.array.byteOffset, attribute.array.byteLength);',
    "          if (name === 'color') attribute.array[0] += 0.000001; // review-only plant\n"],
  ['one triangle per shade', '  const materials = [...byMaterial.keys()];',
    '  for (const mesh of families[0]) {\n'
      + '    const g = mesh.geometry;\n'
      + '    g.setIndex(new THREE.BufferAttribute(g.index.array.slice(3), 1));\n'
      + '    g.userData.parts[0].count -= 3;\n'
      + '  }\n'],
]) {
  check(`immutable B baseline rejects installation-time ${name} in originals and aggregates`, () => {
    assert.equal(source.split(needle).length - 1, 1, 'unique installation-time plant site');
    const planted = loadBuilders(source.replace(needle, insertion + needle));
    const h = aggregationHarness(3, 2.54, null, planted), baseline = pinnedPendant(3, 2.54);
    try {
      assert.throws(() => equalPinnedAuthored(h.authored, baseline), /immutable B1448078e/);
      assert.throws(() => equalPinnedMaterials(h.authored, baseline), /immutable B1448078e/);
      h.draw(active => {
        assert.equal(active.length, 6);
        assert.throws(() => equalPinnedMaterials(active, baseline), /immutable B1448078e/);
      });
      console.log('INSTALLATION_PLANT_RED', JSON.stringify({ name, authored: true, opaque: true }));
    } finally { h.dispose(); }
  });
}

// The linearColor tolerance must still catch a real change: a 1e-9 move of a
// nonzero linearColor component, in an in-memory copy of the pinned record,
// fails both pinned checks.
check('immutable B baseline rejects a 1e-9 change in a linearColor component', () => {
  const h = aggregationHarness(3, 2.54), baseline = pinnedPendant(3, 2.54);
  try {
    for (const [field, equal] of [['authored', equalPinnedAuthored], ['materials', equalPinnedMaterials]]) {
      const copy = structuredClone(baseline);
      equal(h.authored, copy);
      const record = copy[field].find(r => r.material.linearColor.some(c => !Number.isInteger(c)));
      assert(record, field + ': a non-integer linearColor component to plant');
      const k = record.material.linearColor.findIndex(c => !Number.isInteger(c));
      record.material.linearColor[k] += 1e-9;
      assert.throws(() => equal(h.authored, copy), /immutable B1448078e/, field + ': a 1e-9 linearColor change must fail');
      console.log('LINEAR_COLOR_PLANT_RED', JSON.stringify({ field, material: record.material.name ?? null, component: k }));
    }
  } finally { h.dispose(); }
});

check('pendant aggregation: every partial fade and authored bake preserves the independent graph', () => {
  const h = aggregationHarness();
  try {
    for (const value of [0, 0.2, 0.5, 1 - 1e-6, 1, 0.5]) {
      h.fade.force(value);
      h.draw(active => {
        if (value < 1) assert(active === h.authored, 'partial fade keeps per-lamp sorting');
        else assert.equal(active.length, 6);
        if (value === 0) assert(active.every(m => !m.material.visible));
        if (value > 0 && value < 1) assert(active.every(m => m.material.transparent && m.material.depthWrite));
      });
    }
    const undo = h.fade.suspendForBake();
    h.draw(active => assert(active === h.authored, 'a suspended partial fade keeps the authored bake path'));
    undo();
    assert(h.authored.every(m => m.material.transparent && m.material.depthWrite));
  } finally { h.dispose(); }
});

check('pendant aggregation: visibility, frustum, layers, callbacks and dirty geometry refuse aggregation', () => {
  const h = aggregationHarness();
  const optical = h.authored.find(m => m.geometry.userData.parts[0].name === 'shade-shell-0');
  const refuse = (set, undo) => {
    set();
    try { h.draw(active => assert(active === h.authored, 'an ineligible surface must use original draws')); }
    finally { undo(); }
  };
  try {
    refuse(() => { optical.visible = false; }, () => { assert.equal(optical.visible, false); optical.visible = true; });
    refuse(() => { h.built.group.visible = false; }, () => { assert.equal(h.built.group.visible, false); h.built.group.visible = true; });
    refuse(() => { h.owner.visible = false; }, () => { assert.equal(h.owner.visible, false); h.owner.visible = true; });
    refuse(() => { h.scene.visible = false; }, () => { assert.equal(h.scene.visible, false); h.scene.visible = true; });
    refuse(() => { optical.layers.set(1); }, () => optical.layers.set(0));
    refuse(() => { optical.castShadow = true; }, () => { optical.castShadow = false; });
    refuse(() => { optical.position.x = 0.1; optical.updateMatrix(); }, () => { optical.position.x = 0; optical.updateMatrix(); });
    const callback = optical.onBeforeRender;
    refuse(() => { optical.onBeforeRender = () => {}; }, () => { optical.onBeforeRender = callback; });
    refuse(() => { optical.material.depthTest = false; }, () => { optical.material.depthTest = true; });
    refuse(() => { h.scene.overrideMaterial = new THREE.MeshBasicMaterial(); }, () => { h.scene.overrideMaterial.dispose(); h.scene.overrideMaterial = null; });
    refuse(() => { h.renderer.xr.isPresenting = true; }, () => { h.renderer.xr.isPresenting = false; });
    const eye = h.camera.position.clone(), orientation = h.camera.quaternion.clone();
    refuse(() => { h.camera.position.set(-2, 1, 0); h.camera.lookAt(-20, 1, 0); },
      () => { h.camera.position.copy(eye); h.camera.quaternion.copy(orientation); });
    refuse(() => {
      h.camera.fov = 10; h.camera.updateProjectionMatrix();
      h.camera.position.set(-2.54 / 3, 1, -1); h.camera.lookAt(-2.54 / 3, 1, 0);
      h.camera.updateMatrixWorld(true); h.scene.updateMatrixWorld(true);
      const frustum = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4()
        .multiplyMatrices(h.camera.projectionMatrix, h.camera.matrixWorldInverse));
      const shades = h.authored.filter(m => m.name === 'pendant-green-enamel');
      const visible = shades.filter(m => frustum.intersectsObject(m)).length;
      assert(visible > 0 && visible < shades.length, 'plant pose must cull some, but not all, lamps');
    }, () => { h.camera.fov = 50; h.camera.updateProjectionMatrix(); h.camera.position.copy(eye); h.camera.quaternion.copy(orientation); });
    const extra = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
    refuse(() => h.built.group.add(extra), () => { h.built.group.remove(extra); extra.geometry.dispose(); extra.material.dispose(); });
    refuse(() => optical.geometry.setAttribute('unused', new THREE.BufferAttribute(new Float32Array(3), 3)),
      () => optical.geometry.deleteAttribute('unused'));
    optical.geometry.attributes.position.needsUpdate = true;
    h.draw(active => assert(active === h.authored, 'a changed source buffer cannot use a stale aggregate'));
  } finally { h.dispose(); }
});

check('pendant aggregation: moved parents keep exact world transforms and no geometry changes', () => {
  const h = aggregationHarness();
  try {
    h.owner.position.set(0.2, 0.3, -0.4); h.owner.rotation.y = 0.3; h.owner.scale.set(1.1, 0.9, 0.8);
    h.draw(active => {
      assert.equal(active.length, 6);
      equalPinnedMaterials(active, pinnedPendant(3, 2.54));
      equalMaterialTriangles(materialTriangles(active), h.beforeInstall);
      for (const mesh of active) assert.deepEqual(mesh.matrixWorld.elements, h.built.group.matrixWorld.elements);
    });
  } finally { h.dispose(); }
});

check('pendant aggregation: live color and blackout retain the original optical material owners', () => {
  const h = aggregationHarness();
  try {
    for (const rgb of [[9, 8, 7], [12, 3, 2], [0, 0, 0]]) {
      for (const face of h.built.faces) face.material.color.setRGB(...rgb);
      h.draw(active => {
        assert.equal(active.length, 6);
        for (const mesh of active.filter(m => m.material.vertexColors)) {
          assert(h.built.faces.some(face => face.material === mesh.material));
          assert.deepEqual(mesh.material.color.toArray(), rgb);
        }
      });
    }
  } finally { h.dispose(); }
});

check('pendant aggregation: removal preserves subsequently installed foreign scene hooks', () => {
  const h = aggregationHarness();
  const ownBefore = h.scene.onBeforeRender, ownAfter = h.scene.onAfterRender;
  const foreignBefore = function (...args) { return ownBefore.apply(this, args); };
  const foreignAfter = function (...args) { return ownAfter.apply(this, args); };
  h.scene.onBeforeRender = foreignBefore; h.scene.onAfterRender = foreignAfter;
  h.dispose();
  assert.strictEqual(h.scene.onBeforeRender, foreignBefore);
  assert.strictEqual(h.scene.onAfterRender, foreignAfter);
  h.scene.onBeforeRender(h.renderer, h.scene, h.camera, null);
  h.scene.onAfterRender(h.renderer, h.scene, h.camera);
  assert(h.built.group.children === h.authored, 'authored child list restored');
  assert.deepEqual(h.observerCalls, ['before', 'after']);
});

check('pendant aggregation: draw failure, nested entry and disposal restore the authored graph and owned hooks', () => {
  const h = aggregationHarness();
  const originalUpdate = THREE.Group.prototype.updateMatrixWorld;
  const originalGeometries = new Set(h.authored.map(m => m.geometry));
  let disposedOriginal = 0, disposedAggregate = 0;
  for (const g of originalGeometries) g.addEventListener('dispose', () => disposedOriginal++);
  try {
    h.begin(); assert.equal(h.built.group.children.length, 6);
    for (const mesh of h.built.group.children) if (!originalGeometries.has(mesh.geometry))
      mesh.geometry.addEventListener('dispose', () => disposedAggregate++);
    // After an exception, the next main.js frame applies its fade before
    // renderer matrix traversal. Shared optical materials must still get the
    // exact compensated radiance, then the independent graph must return.
    h.fade.force(0.2);
    h.built.group.updateMatrixWorld(true);
    assert(h.built.group.children === h.authored, 'authored child list restored');
    for (const mesh of h.built.faces) for (const part of mesh.geometry.userData.parts) {
      const peak = Math.max(...partRadiance(mesh, part));
      near(peak * mesh.material.opacity, compensatedTarget(peak, 0.8), 1e-10);
    }
    h.draw(active => assert(active === h.authored, 'independent authored graph'));
    h.fade.force(1);
    h.draw(active => {
      assert.equal(active.length, 6);
      h.draw(nested => assert.equal(nested.length, 6));
      assert(h.built.group.children === h.authored, 'authored child list restored');
    });
    h.begin();
    h.dispose();
    assert(h.built.group.children === h.authored, 'authored child list restored');
    assert.strictEqual(h.scene.onBeforeRender, h.before);
    assert.strictEqual(h.scene.onAfterRender, h.after);
    assert.strictEqual(h.built.group.updateMatrixWorld, originalUpdate);
    assert.equal(disposedAggregate, 3, 'dispose exactly the three added buffers');
    assert.equal(disposedOriginal, 0, 'the host still owns original geometry disposal');
    h.stop?.(); assert.equal(disposedAggregate, 3, 'cleanup is idempotent');
  } finally { h.dispose(); }
});

console.log(`fixture-construction: ${passes} passed, ${failures} failed`);
process.exitCode = failures ? 1 : 0;
