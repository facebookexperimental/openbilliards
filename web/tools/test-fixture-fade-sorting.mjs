// Copyright (c) Meta Platforms, Inc. and affiliates.

// GH-998: run the real fixture builders and lamp-fade material writes in Node.
// Ray intersections follow the vendored renderer's transparent draw order and
// each geometry's triangle order. A near station must not depth-reject a far
// station during a partial fade. This is a geometry/depth regression, not a
// browser pixel or performance measurement.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as THREE from '../vendor/three.module.min.js';
import { buildLuminaireMeshes } from '../scene/luminaires.js';
import { parse } from '../../tools/render/lib/vendor/acorn/acorn.mjs';

const read = relative => fs.readFileSync(new URL(relative, import.meta.url), 'utf8');
const source = process.env.OB_FIXTURE_ROOM_SOURCE
  ? fs.readFileSync(process.env.OB_FIXTURE_ROOM_SOURCE, 'utf8') : read('../scene/room.js');
const span = (text, first, next) => {
  const start = text.indexOf(first), end = text.indexOf(next, start);
  assert.ok(start >= 0 && end > start, `source anchors: ${first} -> ${next}`);
  assert.equal(text.indexOf(first, start + first.length), -1, `unique start: ${first}`);
  return text.slice(start, end);
};
const noExport = text => text.replace(/^export /gm, '');
const fixtureSource = noExport(span(source, 'export const FIXTURE_CONSTRUCTION', 'export function buildRoom'));
const lightSource = noExport(span(source, 'export const LIGHT_POS', 'const FLOOR_Y'));
const ceilingSource = source.match(/^const CEIL_Y = [^;]+;/m)?.[0];
assert.ok(ceilingSource, 'source ceiling declaration');
const supportsSource = span(source, '  const rodMat = new THREE.MeshStandardMaterial', '  const rectLight =');
const builders = new Function('THREE', `${lightSource}\n${ceilingSource}\n${fixtureSource}
  function canopy() {
    const group = new THREE.Group(), p = FIXTURE_CONSTRUCTION;
    // The only omitted room dependency applies dressing colours; it cannot
    // change geometry, sorting or the default material depth-write behavior.
    const op = () => {}, hoodMat = null;
    ${supportsSource}
    return { group, rods };
  }
  return { canopy, studio: buildStudioFixtureVisual };
`)(THREE);
const fadeSource = noExport(read('../scene/lampfade.js').replace(/^import .*;\n/gm, ''));
const createFade = new Function('roomMod', 'window', `${fadeSource}\nreturn createLampFade;`);

// Use the actual MIT-licensed vendored Three.js reverse-painter comparator.
const vendor = read('../vendor/three.module.min.js');
const sortSource = vendor.match(/function \w+\(t,e\)\{return t\.groupOrder!==e\.groupOrder\?t\.groupOrder-e\.groupOrder:t\.renderOrder!==e\.renderOrder\?t\.renderOrder-e\.renderOrder:t\.z!==e\.z\?e\.z-t\.z:t\.id-e\.id\}/)?.[0];
assert.ok(sortSource, 'vendored transparent comparator is available');
const transparentSort = new Function(`return (${sortSource});`)();
const drawing = JSON.parse(read('../../docs/fidelity/fixture-construction.json'));
const emitters = drawing.studio.optical_mm.map(row => Object.fromEntries(
  Object.entries(row).map(([key, value]) => [key, value / 1000])));

function assembly(kind) {
  const built = kind === 'canopy' ? builders.canopy() : builders.studio(emitters);
  const meshes = []; built.group.traverse(o => { if (o.isMesh) meshes.push(o); });
  const win = { __lighting: { fixtureMeshes: () => kind === 'studio' ? meshes : null } };
  const room = { activeRoom: { instance: { lightRefs: { rods: built.rods ?? [] } } } };
  createFade(room, win)({ camera: new THREE.PerspectiveCamera() });
  built.group.updateMatrixWorld(true);
  return { ...built, meshes, fade: value => win.__lampfade.force(value) };
}

function contributingSurfaces(meshes, origin, direction) {
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 20);
  camera.position.copy(origin); camera.lookAt(origin.clone().add(direction));
  camera.updateMatrixWorld(true);
  const project = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  const ray = new THREE.Raycaster(origin, direction);
  const draws = meshes.map(mesh => {
    assert.equal(mesh.material.transparent, true);
    assert.equal(mesh.material.depthWrite, true, 'exercise the unchanged fade depth contract');
    mesh.geometry.computeBoundingSphere();
    // WebGLRenderer r170 projects the geometry sphere's center for sorting.
    const z = mesh.geometry.boundingSphere.center.clone().applyMatrix4(mesh.matrixWorld).applyMatrix4(project).z;
    return { object: mesh, material: mesh.material, id: mesh.id, groupOrder: 0,
      renderOrder: mesh.renderOrder, z };
  }).sort(transparentSort);
  let depth = Infinity;
  const accepted = new Set(), rejected = [];
  for (const { object } of draws) {
    // Raycaster returns distance order; restore actual index/primitive order.
    const hits = ray.intersectObject(object, false).sort((a, b) => a.faceIndex - b.faceIndex);
    for (const hit of hits) {
      if (hit.distance <= depth + 1e-10) {
        accepted.add(Math.round(hit.distance * 1e6)); depth = Math.min(depth, hit.distance);
      } else rejected.push({ mesh: object.name, distance: hit.distance });
    }
  }
  return { count: accepted.size, rejected, drawOrder: draws.map(row => row.object.name) };
}

for (const kind of ['canopy', 'studio']) {
  test(`${kind}: both ends of each suspension row retain every faded station`, () => {
    const built = assembly(kind);
    try {
      built.fade(0.5);
      const supports = built.meshes.filter(m => /Suspension/.test(m.name));
      const xs = kind === 'canopy' ? [-0.75, 0.75] :
        [emitters[0].x - emitters[0].w / 2 + 0.12, emitters[0].x + emitters[0].w / 2 - 0.12];
      const zs = kind === 'canopy' ? [-0.3425, 0.3425] : emitters.map(e => e.z);
      for (const x of xs) for (const sign of [-1, 1]) {
        const result = contributingSurfaces(supports, new THREE.Vector3(x + 0.00023, 1.731, sign * 3),
          new THREE.Vector3(0, 0, -sign));
        assert.equal(result.count, zs.length, `${kind} x=${x} view=${sign}z: ${JSON.stringify(result)}`);
      }
      for (const z of zs) for (const sign of [-1, 1]) {
        const result = contributingSurfaces(supports, new THREE.Vector3(sign * 3, 1.731, z + 0.00023),
          new THREE.Vector3(-sign, 0, 0));
        assert.equal(result.count, xs.length, `${kind} z=${z} view=${sign}x: ${JSON.stringify(result)}`);
      }
      built.fade(0);
      assert.ok(built.meshes.every(m => m.material.visible === false));
      built.fade(1);
      assert.ok(built.meshes.every(m => m.material.visible && !m.material.transparent && m.material.opacity === 1));
    } finally {
      for (const mesh of built.meshes) { mesh.geometry.dispose(); mesh.material.dispose(); }
    }
  });
}

test('studio: power leads also remain sortable from both ends', () => {
  const built = assembly('studio');
  try {
    built.fade(0.5);
    const power = built.meshes.filter(m => /Power/.test(m.name));
    const x = emitters[0].x - emitters[0].w / 2 + 0.12 + drawing.parameters.gripDiameter.mm / 1000;
    for (const sign of [-1, 1]) {
      const result = contributingSurfaces(power, new THREE.Vector3(x + 0.00071, 1.731, sign * 3),
        new THREE.Vector3(0, 0, -sign));
      assert.equal(result.count, emitters.length, JSON.stringify(result));
    }
  } finally {
    for (const mesh of built.meshes) { mesh.geometry.dispose(); mesh.material.dispose(); }
  }
});

test('studio sorting units retain indexed geometry within the declared storage budget', () => {
  const built = assembly('studio');
  try {
    const budget = drawing.budgets.pdt_studio;
    assert.ok(built.meshes.every(m => m.geometry.index !== null));
    assert.ok(built.meshes.length <= budget.max_meshes);
    const vertices = built.meshes.reduce((sum, m) => sum + m.geometry.attributes.position.count, 0);
    const triangles = built.meshes.reduce((sum, m) => sum + m.geometry.index.count / 3, 0);
    assert.ok(vertices <= budget.max_vertices, `${vertices} vertices exceed ${budget.max_vertices}`);
    assert.ok(triangles <= budget.max_triangles, `${triangles} triangles exceed ${budget.max_triangles}`);
  } finally {
    for (const mesh of built.meshes) { mesh.geometry.dispose(); mesh.material.dispose(); }
  }
});

// GH-1000 (review F3): the shipped luminaire rigs (the real catalog and rigFor,
// evaluated as test-luminaire-draw-order.mjs does) through the real
// fixtureMeshes(fade) getter and lamp-fade writes. A partial fade draws every
// cable and hardware part as its own mesh; inside one merged bin, triangle
// order let a near part reject the parts behind it from one end of a row.
const lighting = read('../scene/lightingvisuals.js');
const lightingTop = parse(lighting, { ecmaVersion: 'latest', sourceType: 'module' }).body;
const declaration = name => {
  const nodes = lightingTop.filter(n => (n.type === 'VariableDeclaration' && n.declarations.some(d => d.id.name === name))
    || (n.type === 'FunctionDeclaration' && n.id.name === name));
  assert.equal(nodes.length, 1, `shipped rig source anchor: ${name}`);
  return lighting.slice(nodes[0].start, nodes[0].end);
};
const rigs = vm.runInNewContext(['IN', 'CEIL_Y', 'FIXTURES', 'pendantEmitters', 'rigFor'].map(declaration).join('\n')
  + "\n['snooker_luminaire', 'carom_luminaire', 'joy_lowrect'].map(id => ({ id, emitters: rigFor(id).emitters, ceilingY: CEIL_Y }))",
  { tableMod: {} });
const getterStart = lighting.indexOf('    fixtureMeshes('), getterEnd = lighting.indexOf('    profile:', getterStart);
assert.ok(getterStart >= 0 && getterEnd > getterStart, 'lighting fixtureMeshes getter');

function luminaire({ id, emitters, ceilingY }) {
  assert.equal(emitters.length, 1, `${id}: review a changed emitter topology`);
  const { group } = buildLuminaireMeshes(id, emitters[0], ceilingY);
  const win = { __lighting: vm.runInNewContext(`({${lighting.slice(getterStart, getterEnd)}})`, { fixtureGroup: group }) };
  const room = { activeRoom: { instance: { lightRefs: { rods: [] } } } };
  createFade(room, win)({ camera: new THREE.PerspectiveCamera() });
  const original = role => group.obLuminaireBatch.originals.find(m => m.name === `obLuminaire-${role}`);
  const box = (role, name) => {
    const part = original(role).userData.obLuminaireParts.find(p => p.name === name);
    assert.ok(part, `${id} part ${name}`);
    return new THREE.Box3(new THREE.Vector3(...part.min), new THREE.Vector3(...part.max));
  };
  return { id, group, original, box, opaque: [...group.children],
    parts: role => group.children.filter(m => m.name.startsWith(`obLuminaire-${role}:`)),
    fade: value => { win.__lampfade.force(value); group.updateMatrixWorld(true); } };
}

// Rows of like parts: the suspensions and ceiling cups of all stations, and
// station 0's balance pair and mount pair. A pair spread along x (carom) puts
// every station's pair on the same ray.
function rows(lamp) {
  const center = (role, name) => lamp.box(role, name).getCenter(new THREE.Vector3());
  const hangers = lamp.original('cable').userData.obLuminaireParts.filter(p => p.name.startsWith('suspension-')).length;
  const station = center('cable', 'suspension-0'), v = lamp.box('cable', 'balance-0-1');
  const pair = (role, name, y) => {
    const a = center(role, `${name}--1`), b = center(role, `${name}-1`);
    const axis = Math.abs(a.x - b.x) > Math.abs(a.z - b.z) ? 'x' : 'z';
    return [axis, new THREE.Vector3(station.x, y, station.z), axis === 'x' ? 2 * hangers : 2];
  };
  return [
    ['suspension row', 'cable', 'x', station, hangers],
    ['ceiling cup row', 'hardware', 'x', center('hardware', 'ceiling-cup-0'), hangers],
    ['balance pair', 'cable', ...pair('cable', 'balance-0', v.min.y + 0.4 * (v.max.y - v.min.y))],
    ['mount pair', 'hardware', ...pair('hardware', 'mount-0', center('hardware', 'mount-0-1').y)],
  ];
}
const ray = (axis, at, sign) => axis === 'x'
  ? [new THREE.Vector3(sign * 3, at.y, at.z + 0.00023), new THREE.Vector3(-sign, 0, 0)]
  : [new THREE.Vector3(at.x + 0.00023, at.y, sign * 3), new THREE.Vector3(0, 0, -sign)];

for (const rig of rigs) {
  test(`${rig.id}: both ends of every cable and hardware row retain each faded part`, t => {
    const lamp = luminaire(rig);
    const fade1 = lamp.group.children.length;
    lamp.fade(0.5);
    t.diagnostic(JSON.stringify({ fixture: rig.id, fade1Draws: fade1, fadedDraws: lamp.group.children.length,
      fadedDrawsBefore: lamp.group.obLuminaireBatch.originals.length }));
    for (const [name, role, axis, at, expected] of rows(lamp)) for (const sign of [-1, 1]) {
      const result = contributingSurfaces(lamp.parts(role), ...ray(axis, at, sign));
      assert.equal(result.count, expected, `${rig.id} ${name} view=${sign}${axis}: ${JSON.stringify(result)}`);
    }
    lamp.fade(0);
    assert.ok([...lamp.group.obLuminaireBatch.meshes, ...lamp.group.children].every(m => m.material.visible === false));
    lamp.fade(1);
    assert.deepEqual(lamp.group.children.map(m => m.id), lamp.opaque.map(m => m.id), 'fade 1 keeps the opaque batches');
    assert.ok(['cable', 'hardware'].map(lamp.original).every(m => m.material.visible && !m.material.transparent && m.material.opacity === 1));
  });
}

test('plant: one merged cable or hardware bin loses the far parts of a row from one end', () => {
  for (const rig of rigs) {
    const lamp = luminaire(rig);
    lamp.fade(0.5);
    for (const [name, role, axis, at, expected] of rows(lamp)) {
      const merged = lamp.original(role);
      merged.updateMatrixWorld(true);
      const counts = [-1, 1].map(sign => contributingSurfaces([merged], ...ray(axis, at, sign)).count);
      assert.ok(Math.min(...counts) < expected && Math.max(...counts) === expected,
        `${rig.id} ${name}: the merged ${role} bin must lose a far part from exactly one end: ${JSON.stringify(counts)}`);
    }
  }
});
