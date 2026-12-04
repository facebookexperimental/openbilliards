// Copyright (c) Meta Platforms, Inc. and affiliates.

// Plain Node, real vendored Three resources, no browser or renderer. The red
// plant removes the actual fixtureChange release call in an in-memory copy:
// OB_TEST_FIXTURE_NO_DISPOSE=1 node --test --test-concurrency=1 web/tools/test-fixture-disposal-observer.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import * as THREE from '../vendor/three.module.min.js';
import { checkFixtureLiveSwitch, observeFixtureDisposal } from './lib/fixture-disposal-observer.mjs';

const source = fs.readFileSync(new URL('../scene/lightingvisuals.js', import.meta.url), 'utf8');
function between(start, end) {
  assert.equal(source.split(start).length, 2, 'unique production start anchor');
  assert.equal(source.split(end).length, 2, 'unique production end anchor');
  const from = source.indexOf(start), to = source.indexOf(end, from + start.length);
  assert.ok(to > from, 'ordered production anchors');
  return source.slice(from, to);
}
const disposeGroupSource = between('function disposeGroup(group) {', '\n\n/** Flag every spike-injected material');
// Main stages the real apply/revert pair, then commits in a later task. Run
// those production bodies; only shader/GI writes and task delivery are inert.
const detachSource = between('  function detachFrom(group, objs) {', '\n\n  /** The swap to `next`');
const changeSource = between('  function fixtureChange(r, next) {', '\n\n  /** Swap the visible fixture');
const disposeCall = 'disposeGroup(replaced);';
assert.equal(changeSource.split(disposeCall).length, 2, 'one actual fixture disposal call');

function fixture(count) {
  const group = new THREE.Group();
  const geometries = [new THREE.BoxGeometry(), new THREE.CylinderGeometry()];
  const materials = [new THREE.MeshStandardMaterial(), new THREE.MeshBasicMaterial(), new THREE.MeshBasicMaterial()];
  for (let i = 0; i < count; i++) {
    // The third material appears only in a material array. Repeated geometry
    // and material references exercise unique-resource rather than mesh counts.
    const mesh = new THREE.Mesh(geometries[i % 2], i % 3 === 0 ? [materials[0], materials[2]] : materials[i % 2]);
    mesh.name = i === 0 ? 'obStudioHousing0' : 'fixture-part-' + i;
    group.add(mesh);
  }
  const resources = [...geometries, ...materials], registered = new Map();
  let priorEvents = 0;
  const priorListener = () => { priorEvents++; };
  for (const resource of resources) {
    resource.addEventListener('dispose', priorListener);
    registered.set(resource, []);
    const add = resource.addEventListener;
    resource.addEventListener = function (type, listener) {
      if (type === 'dispose') registered.get(this).push(listener);
      return add.call(this, type, listener);
    };
  }
  const meshes = [];
  group.traverse(object => { if (object.isMesh) meshes.push(object); });
  function listenersRemoved() {
    for (const resource of resources) {
      assert.equal(registered.get(resource).length, 1, 'one observer per unique resource');
      for (const listener of registered.get(resource)) assert.equal(resource.hasEventListener('dispose', listener), false);
      assert.equal(resource.hasEventListener('dispose', priorListener), true, 'pre-existing listener retained');
    }
  }
  return { group, geometries, materials, meshes, listenersRemoved, priorEvents: () => priorEvents };
}

function arm({ disableDisposal = false, missing = null, leaveVisible = false, rebuiltCount = 20,
  throwOnSwitch = false, staged = true, settleFailure = false } = {}) {
  const expectedMeshes = 20, outgoing = fixture(expectedMeshes), scene = new THREE.Scene();
  scene.add(outgoing.group);
  if (missing) outgoing[missing][0].dispose = () => {};
  const room = { rectLight: new THREE.RectAreaLight(), lightRefs: {
    group: scene, lampFace: new THREE.Object3D(), hood: new THREE.Object3D(), rods: [], rectLights: [],
  } };
  const realm = vm.createContext({
    THREE, scene, fixtureGroup: outgoing.group, fixtureLights: [], fixtureFaces: [], appliedFixture: 'pdt_studio',
    rigFor: () => ({ emitters: [{ x: 0, y: 1, z: 0, w: 2, d: 1 }] }),
    shared: { uLightPos: { value: new THREE.Vector3() }, uRoomMax: { value: new THREE.Vector3(1, 2, 1) } },
    shadingMod: {}, snapEmitters: () => null, restoreEmitters() {}, recompileSpike() {}, gi: null,
    // The luminaire's deferred-construction hooks (NS4-HC-01), called by the
    // real commit; a canopy or studio switch builds no detail, so inert here.
    cancelConstruction() {}, deferConstruction() {},
  });
  realm.window = realm;
  const change = disableDisposal ? changeSource.replace(disposeCall, 'void 0;') : changeSource;
  vm.runInContext(disposeGroupSource + '\n' + detachSource + '\n' + change, realm);
  let activeFixture = 'pdt_studio';
  let pending = null;
  realm.__dbg = { scene };
  realm.__lighting = {
    state: () => ({ fixture: activeFixture }),
    fixtureMeshes: () => {
      if (!realm.fixtureGroup) return null;
      const meshes = [];
      realm.fixtureGroup.traverse(object => { if (object.isMesh) meshes.push(object); });
      return meshes;
    },
    apply: next => {
      if (next === 'canopy_panel') {
        const swap = realm.fixtureChange(room, next);
        const land = () => {
          swap.apply(); swap.commit();
          if (throwOnSwitch) throw new Error('Switch failed after teardown');
          if (leaveVisible) scene.add(outgoing.group);
          activeFixture = next;
        };
        if (staged) {
          swap.apply(); swap.revert(); // temporary shader compile, no teardown
          assert.equal(outgoing.priorEvents(), 0, 'compile pass keeps outgoing resources live');
          pending = land;
        } else land();
      } else {
        assert.equal(next, 'auto');
        realm.fixtureGroup = fixture(rebuiltCount).group;
        scene.add(realm.fixtureGroup);
        activeFixture = 'pdt_studio';
      }
      return true;
    },
  };
  const c = { eval: async expression => JSON.parse(JSON.stringify(vm.runInContext(expression, realm))) };
  const waitSettled = async () => {
    await Promise.resolve();
    if (pending) { const land = pending; pending = null; land(); }
    return !settleFailure;
  };
  return { outgoing, realm, run: () => checkFixtureLiveSwitch(c, waitSettled, expectedMeshes) };
}

for (const staged of [false, true]) test(`${staged ? 'staged' : 'immediate'} outgoing disposal passes with unique resource counts`, async () => {
  const run = arm({ staged, disableDisposal: process.env.OB_TEST_FIXTURE_NO_DISPOSE === '1' });
  const result = await run.run();
  assert.equal(result.absent, true);
  assert.equal(result.rebuilt, true);
  assert.equal(result.ok, true, JSON.stringify(result.disposal));
  assert.deepEqual(result.disposal, {
    geometries: { total: 2, disposed: 2, missing: [] },
    materials: { total: 3, disposed: 3, missing: [] }, ok: true,
  });
  assert.ok(run.outgoing.priorEvents() > 5, 'real shared-resource dispose events may repeat');
  run.outgoing.listenersRemoved();
});

test('deleting the production disposeGroup call fails even when removal and rebuild pass', async () => {
  const run = arm({ disableDisposal: true });
  const result = await run.run();
  assert.equal(result.absent && result.rebuilt, true, 'the previous arm would pass');
  assert.equal(result.ok, false);
  assert.equal(result.disposal.geometries.disposed, 0);
  assert.equal(result.disposal.materials.disposed, 0);
  assert.deepEqual(result.disposal.geometries.missing, run.outgoing.geometries.map(resource => resource.uuid));
  assert.deepEqual(new Set(result.disposal.materials.missing), new Set(run.outgoing.materials.map(resource => resource.uuid)));
  assert.equal(run.outgoing.priorEvents(), 0, 'the observer did not manufacture disposal');
  run.outgoing.listenersRemoved();
});

for (const missing of ['geometries', 'materials']) test('one undisposed ' + missing + ' resource fails', async () => {
  const run = arm({ missing });
  const result = await run.run();
  assert.equal(result.absent && result.rebuilt, true);
  assert.equal(result.ok, false);
  assert.equal(result.disposal[missing].disposed, result.disposal[missing].total - 1);
  assert.deepEqual(result.disposal[missing].missing, [run.outgoing[missing][0].uuid]);
  run.outgoing.listenersRemoved();
});

for (const staged of [false, true]) test(`a thrown ${staged ? 'staged' : 'immediate'} switch removes every observer listener`, async () => {
  const run = arm({ staged, throwOnSwitch: true });
  await assert.rejects(run.run(), /Switch failed after teardown/);
  run.outgoing.listenersRemoved();
  assert.equal(run.realm.__obFixtureDisposal998, undefined);
});

test('a failed settle removes every observer listener', async () => {
  const run = arm({ settleFailure: true });
  await assert.rejects(run.run(), /Canopy switch did not settle/);
  run.outgoing.listenersRemoved();
  assert.equal(run.realm.__obFixtureDisposal998, undefined);
});

for (const [name, options] of [['old housing still visible', { leaveVisible: true }], ['wrong rebuilt count', { rebuiltCount: 19 }]])
  test(name + ' still fails with correct disposal', async () => {
    const run = arm(options), result = await run.run();
    assert.equal(result.disposal.ok, true);
    assert.equal(result.ok, false);
    run.outgoing.listenersRemoved();
  });

test('empty outgoing meshes cannot give vacuous disposal success', () => {
  let switched = false;
  assert.throws(() => observeFixtureDisposal([], () => { switched = true; }), /Outgoing fixture meshes are required/);
  assert.equal(switched, false);
});
