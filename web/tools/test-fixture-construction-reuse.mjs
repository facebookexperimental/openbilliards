// Copyright (c) Meta Platforms, Inc. and affiliates.

// GH-998: construction may get cheaper; the dd8b06d7 mesh bytes, ownership,
// transform order, material graph and separate fade stations must not change.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fixtureBuilders, fixtureSnapshot, trackGeometry, meshesOf, disposeFixture,
  readRoom, studioEmitters } from './lib/fixture-construction-in-node.mjs';

const reference = JSON.parse(fs.readFileSync(new URL('./fixtures/fixture-buffers-dd8b06d7.json', import.meta.url)));
const build = (kind, three) => {
  const builders = fixtureBuilders(readRoom(), three);
  return kind === 'canopy' ? builders.canopy() : builders.studio(studioEmitters);
};
const owned = (made, group) => {
  const final = meshesOf(group).map(mesh => mesh.geometry);
  assert.equal(new Set(final).size, final.length, 'each final mesh owns a separate geometry');
  const finalSet = new Set(final);
  for (const geometry of final) assert.ok(made.has(geometry), 'final geometry was observed');
  for (const row of made.values()) assert.equal(row.disposals, finalSet.has(row.geometry) ? 0 : 1,
    `${row.type}: final geometry stays live; every temporary is disposed exactly once`);
};

for (const kind of ['canopy', 'studio']) {
  test(`${kind}: every final buffer and the material/transform graph match dd8b06d7`, () => {
    const { result: built, made } = trackGeometry(three => build(kind, three));
    try { assert.deepEqual(fixtureSnapshot(built.group), reference.snapshots[kind]); owned(made, built.group); }
    finally { disposeFixture(built.group); }
    assert.ok([...made.values()].every(row => row.disposals === 1), 'no double-disposed or leaked geometry');
  });

  test(`${kind}: construct at most half as many primitives as dd8b06d7`, () => {
    const { result: built, made } = trackGeometry(three => build(kind, three));
    try {
      const primitives = [...made.values()].filter(row => row.type !== 'BufferGeometry').length;
      assert.ok(primitives <= reference.primitiveCounts[kind] / 2,
        `${primitives} primitives; baseline ${reference.primitiveCounts[kind]}`);
      assert.ok([...made.values()].every(row => !row.copied || row.type === 'BufferGeometry'),
        'copying a template must not reconstruct a primitive first');
    } finally { disposeFixture(built.group); }
  });

  test(`${kind}: separately built fixtures never share a final geometry or attribute buffer`, () => {
    const { result: pair, made } = trackGeometry(three => [build(kind, three), build(kind, three)]);
    try {
      const meshes = pair.flatMap(built => meshesOf(built.group));
      assert.equal(new Set(meshes.map(mesh => mesh.geometry)).size, meshes.length);
      const arrays = meshes.flatMap(mesh => [...Object.values(mesh.geometry.attributes), mesh.geometry.index]
        .filter(Boolean).map(a => a.array.buffer));
      assert.equal(new Set(arrays).size, arrays.length, 'no backing buffer crosses mesh/build ownership');
      for (const mesh of meshesOf(pair[0].group)) mesh.geometry.dispose();
      for (const mesh of meshesOf(pair[1].group)) assert.equal(made.get(mesh.geometry).disposals, 0);
      assert.deepEqual(fixtureSnapshot(pair[1].group), reference.snapshots[kind]);
    } finally {
      for (const built of pair) for (const geometry of new Set(meshesOf(built.group).map(mesh => mesh.geometry))) {
        if (!made.get(geometry).disposals) geometry.dispose();
      }
      for (const material of new Set(pair.flatMap(built => meshesOf(built.group)).flatMap(mesh =>
        Array.isArray(mesh.material) ? mesh.material : [mesh.material]))) material.dispose();
    }
    assert.ok([...made.values()].every(row => row.disposals === 1));
  });
}

for (const key of ['position', 'normal', 'uv', 'color', 'index']) {
  test(`buffer plant: one changed ${key} bit refuses parity`, () => {
    const { result: built } = trackGeometry(three => build('canopy', three));
    try {
      const mesh = meshesOf(built.group).find(mesh => key === 'index' ? mesh.geometry.index : mesh.geometry.attributes[key]);
      assert.ok(mesh, `plant finds ${key}`);
      const a = key === 'index' ? mesh.geometry.index : mesh.geometry.attributes[key];
      new Uint8Array(a.array.buffer, a.array.byteOffset, a.array.byteLength)[0] ^= 1;
      assert.throws(() => assert.deepEqual(fixtureSnapshot(built.group), reference.snapshots.canopy), assert.AssertionError);
    } finally { disposeFixture(built.group); }
  });
}

test('ownership plants: a shared final geometry and a leaked temporary both refuse', () => {
  const { result: built, made } = trackGeometry(three => build('canopy', three));
  const meshes = meshesOf(built.group), saved = meshes[1].geometry;
  try {
    meshes[1].geometry = meshes[0].geometry;
    assert.throws(() => owned(made, built.group), /separate geometry/);
    meshes[1].geometry = saved;
    const temporary = [...made.values()].find(row => row.disposals === 1);
    assert.ok(temporary);
    temporary.disposals = 0;
    assert.throws(() => owned(made, built.group), /every temporary/);
    temporary.disposals = 2;
    assert.throws(() => owned(made, built.group), /every temporary/);
    temporary.disposals = 1;
  } finally { meshes[1].geometry = saved; disposeFixture(built.group); }
});

test('material plant: a changed metal roughness refuses parity', () => {
  const { result: built } = trackGeometry(three => build('studio', three));
  try {
    meshesOf(built.group).find(mesh => mesh.name.includes('Suspension')).material.roughness += 0.01;
    assert.throws(() => assert.deepEqual(fixtureSnapshot(built.group), reference.snapshots.studio), assert.AssertionError);
  } finally { disposeFixture(built.group); }
});

test('cache scope: an aborted consumer still releases its templates once', () => {
  const { made } = trackGeometry(three => {
    const builders = fixtureBuilders(readRoom(), three);
    assert.equal(typeof builders.withSuspensions, 'function', 'local suspension-template owner');
    const abort = new Error('consumer aborted');
    assert.throws(() => builders.withSuspensions(suspension => {
      const geometry = suspension([[0.2, -0.3]], 1.062);
      geometry.dispose(); // The consumer continues to own each returned result.
      throw abort;
    }), error => error === abort);
  });
  assert.ok(made.size > 0);
  assert.ok([...made.values()].every(row => row.disposals === 1), 'aborted callback leaked/double-disposed a template');
});
