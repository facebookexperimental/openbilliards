// Copyright (c) Meta Platforms, Inc. and affiliates.

// Test-only execution of the actual fixture blocks, with the vendored Three.js.
// Room textures/dressing are outside these blocks. A fixed texture stands in for
// lampFaceTexture here; this is buffer/graph evidence, never rendered-pixel proof.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import * as THREE from '../../vendor/three.module.min.js';

export { THREE };
export const readRoom = () => fs.readFileSync(process.env.OB_FIXTURE_ROOM_SOURCE
  ?? new URL('../../scene/room.js', import.meta.url), 'utf8');
const span = (text, first, next) => {
  const start = text.indexOf(first), end = text.indexOf(next, start);
  assert.ok(start >= 0 && end > start, `fixture source anchors: ${first} -> ${next}`);
  assert.equal(text.indexOf(first, start + first.length), -1, `unique anchor: ${first}`);
  return text.slice(start, end);
};
const noExport = text => text.replace(/^export /gm, '');
const drawing = JSON.parse(fs.readFileSync(new URL('../../../docs/fidelity/fixture-construction.json', import.meta.url)));
export const studioEmitters = drawing.studio.optical_mm.map(row => Object.fromEntries(
  Object.entries(row).map(([key, value]) => [key, value / 1000])));

export function fixtureBuilders(source = readRoom(), three = THREE) {
  const light = noExport(span(source, 'export const LIGHT_POS', 'const FLOOR_Y'));
  const ceiling = source.match(/^const CEIL_Y = [^;]+;/m)?.[0];
  assert.ok(ceiling, 'ceiling declaration');
  const helpers = noExport(span(source, 'export const FIXTURE_CONSTRUCTION', 'export function buildRoom'));
  const canopy = span(source, '  // ---- light box (visual)', '  const rectLight =');
  return new Function('THREE', `${light}\n${ceiling}\n${helpers}
    function canopy() {
      const group = new THREE.Group(), op = () => {};
      const lampFaceTexture = () => new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
      ${canopy}
      return { group, faces: [lampFace], rods };
    }
    return { canopy, studio: buildStudioFixtureVisual,
      withSuspensions: typeof withFixtureSuspensions === 'function' ? withFixtureSuspensions : null };
  `)(three);
}

// Track primitive construction as well as BufferGeometry.copy/clone. In Three,
// CylinderGeometry.clone() reconstructs a cylinder before copying it: counting
// just calls through the exported constructors would miss that regression.
export function trackGeometry(run) {
  const made = new Map();
  const track = geometry => {
    if (!made.has(geometry)) {
      const row = { geometry, type: geometry.type, disposals: 0, copied: false };
      geometry.addEventListener('dispose', () => row.disposals++);
      made.set(geometry, row);
    }
    return geometry;
  };
  const three = { ...THREE };
  for (const [name, Class] of Object.entries(THREE)) {
    if (typeof Class === 'function' && (Class === THREE.BufferGeometry
      || Class.prototype instanceof THREE.BufferGeometry)) {
      three[name] = new Proxy(Class, {
        construct(target, args, newTarget) { return track(Reflect.construct(target, args, newTarget)); },
      });
    }
  }
  const copy = THREE.BufferGeometry.prototype.copy;
  THREE.BufferGeometry.prototype.copy = function (source) {
    const geometry = track(copy.call(this, source)); made.get(geometry).copied = true; return geometry;
  };
  try { return { result: run(three), made }; }
  finally { THREE.BufferGeometry.prototype.copy = copy; }
}

export const meshesOf = group => {
  const meshes = []; group.traverse(object => { if (object.isMesh) meshes.push(object); }); return meshes;
};
export const disposeFixture = group => {
  const meshes = meshesOf(group);
  for (const geometry of new Set(meshes.map(mesh => mesh.geometry))) geometry.dispose();
  const materials = new Set(meshes.flatMap(mesh => Array.isArray(mesh.material) ? mesh.material : [mesh.material]));
  for (const material of materials) material.dispose();
};
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const attribute = a => a == null ? null : ({
  itemSize: a.itemSize, count: a.count, normalized: a.normalized, usage: a.usage,
  gpuType: a.gpuType, arrayType: a.array.constructor.name, byteLength: a.array.byteLength,
  sha256: sha(Buffer.from(a.array.buffer, a.array.byteOffset, a.array.byteLength)),
});

export function fixtureSnapshot(group) {
  group.updateMatrixWorld(true);
  const materials = [], identities = new Map(), uuids = new Map();
  // Generated UUIDs have no rendering meaning. Preserve every reference edge
  // with a stable ordinal, rather than discarding material/texture sharing.
  const stable = value => {
    if (typeof value === 'number') return Object.is(value, -0) ? '-0' : Number.isFinite(value) ? value : String(value);
    if (typeof value === 'string' && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value)) {
      if (!uuids.has(value)) uuids.set(value, `uuid-${uuids.size}`); return uuids.get(value);
    }
    if (Array.isArray(value)) return value.map(stable);
    if (value && typeof value === 'object') return Object.fromEntries(
      Object.keys(value).sort().map(key => [key, stable(value[key])]));
    return value;
  };
  const materialIndex = material => {
    if (!identities.has(material)) {
      identities.set(material, materials.length); materials.push(stable(material.toJSON()));
    }
    return identities.get(material);
  };
  const meshes = meshesOf(group).map(mesh => ({
    name: mesh.name, matrix: stable(mesh.matrix.toArray()), matrixWorld: stable(mesh.matrixWorld.toArray()),
    renderOrder: mesh.renderOrder, layers: mesh.layers.mask, visible: mesh.visible,
    castShadow: mesh.castShadow, receiveShadow: mesh.receiveShadow, frustumCulled: mesh.frustumCulled,
    userData: stable(mesh.userData), material: Array.isArray(mesh.material) ? mesh.material.map(materialIndex) : materialIndex(mesh.material),
    geometry: {
      type: mesh.geometry.type,
      attributes: Object.fromEntries(Object.entries(mesh.geometry.attributes).map(([key, a]) => [key, attribute(a)])),
      index: attribute(mesh.geometry.index), groups: stable(mesh.geometry.groups),
      drawRange: stable(mesh.geometry.drawRange), morphTargetsRelative: mesh.geometry.morphTargetsRelative,
      morphAttributes: Object.fromEntries(Object.entries(mesh.geometry.morphAttributes).map(([key, a]) => [key, a.map(attribute)])),
    },
  }));
  return { meshes, materials };
}
