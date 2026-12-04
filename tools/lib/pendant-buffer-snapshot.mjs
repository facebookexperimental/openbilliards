// Copyright (c) Meta Platforms, Inc. and affiliates.

// GH-1204: deterministic records of the authored pendant and its material
// batches. Expected records come from committed B1448078e data, never from
// installing the candidate adapter. This helper does not read/write a fixture.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';

const bytes = array => Buffer.from(array.buffer, array.byteOffset, array.byteLength);
const hash = data => createHash('sha256').update(data).digest('hex');
const format = attribute => ({
  arrayType: attribute.array.constructor.name, itemSize: attribute.itemSize,
  normalized: attribute.normalized, usage: attribute.usage, gpuType: attribute.gpuType ?? null,
});
const attributeRecord = attribute => ({ ...format(attribute), count: attribute.count,
  byteLength: attribute.array.byteLength, sha256: hash(bytes(attribute.array)) });

function materialRecord(material) {
  const { metadata, uuid, ...values } = material.toJSON();
  // toJSON encodes color as an sRGB integer. Keep the exact linear components
  // too, so a sub-integer material/radiance change cannot disappear there.
  return { ...values, linearColor: material.color.toArray(),
    linearEmissive: material.emissive?.toArray() ?? null };
}

export function authoredPendantBuffers(meshes) {
  return meshes.map(mesh => ({
    name: mesh.name, material: materialRecord(mesh.material),
    matrix: mesh.matrix.toArray(), matrixWorld: mesh.matrixWorld.toArray(),
    matrixAutoUpdate: mesh.matrixAutoUpdate, renderOrder: mesh.renderOrder,
    layers: mesh.layers.mask, visible: mesh.visible, frustumCulled: mesh.frustumCulled,
    castShadow: mesh.castShadow, receiveShadow: mesh.receiveShadow,
    geometry: {
      attributes: Object.fromEntries(Object.entries(mesh.geometry.attributes)
        .map(([name, attribute]) => [name, attributeRecord(attribute)])),
      index: attributeRecord(mesh.geometry.index),
      parts: structuredClone(mesh.geometry.userData.parts),
      groups: structuredClone(mesh.geometry.groups),
      drawRange: { start: mesh.geometry.drawRange.start,
        count: mesh.geometry.drawRange.count === Infinity ? 'Infinity' : mesh.geometry.drawRange.count },
      sphere: { center: mesh.geometry.boundingSphere.center.toArray(), radius: mesh.geometry.boundingSphere.radius },
    },
  }));
}

export function pendantMaterialBuffers(meshes) {
  const families = new Map();
  for (const mesh of meshes) {
    if (!families.has(mesh.material)) families.set(mesh.material, []);
    families.get(mesh.material).push(mesh);
  }
  const result = [];
  for (const [material, members] of families) {
    const first = members[0].geometry;
    const count = members.reduce((n, mesh) => n + mesh.geometry.index.count, 0);
    const index = Buffer.alloc(count * 4), parts = [], attributes = {};
    let vertexOffset = 0, elementOffset = 0;
    for (const mesh of members) {
      const geometry = mesh.geometry;
      assert.deepEqual(Object.keys(geometry.attributes), Object.keys(first.attributes));
      for (const part of geometry.userData.parts) parts.push({ ...part, start: part.start + elementOffset });
      for (let i = 0; i < geometry.index.count; i++)
        index.writeUInt32LE(geometry.index.getX(i) + vertexOffset, 4 * (elementOffset + i));
      elementOffset += geometry.index.count;
      vertexOffset += geometry.attributes.position.count;
    }
    for (const [name, attribute] of Object.entries(first.attributes)) {
      const stride = attribute.itemSize * attribute.array.BYTES_PER_ELEMENT;
      const stored = [], expanded = Buffer.alloc(count * stride);
      let offset = 0, vertices = 0;
      for (const mesh of members) {
        const a = mesh.geometry.attributes[name], raw = bytes(a.array);
        assert.deepEqual(format(a), format(attribute));
        stored.push(raw); vertices += a.count;
        for (let i = 0; i < mesh.geometry.index.count; i++) {
          const start = mesh.geometry.index.getX(i) * stride;
          raw.copy(expanded, offset, start, start + stride); offset += stride;
        }
      }
      const raw = Buffer.concat(stored);
      attributes[name] = { ...format(attribute), vertices, storedBytes: raw.length,
        storedSha256: hash(raw), expandedBytes: expanded.length, expandedSha256: hash(expanded) };
    }
    let radiance = null;
    if (material.vertexColors) {
      // Pin every drawn vertex's effective RGB at the authored material color,
      // rather than only a maximum that could hide a changed non-peak vertex.
      const values = Buffer.alloc(count * 3 * 8), rgb = material.color.toArray();
      let offset = 0;
      const peak = [-Infinity, -Infinity, -Infinity];
      for (const mesh of members) {
        const color = mesh.geometry.attributes.color;
        for (let i = 0; i < mesh.geometry.index.count; i++) {
          const vertex = mesh.geometry.index.getX(i);
          for (let channel = 0; channel < 3; channel++) {
            const component = channel === 0 ? color.getX(vertex) : channel === 1 ? color.getY(vertex) : color.getZ(vertex);
            const value = component * rgb[channel];
            values.writeDoubleLE(value, offset); offset += 8;
            peak[channel] = Math.max(peak[channel], value);
          }
        }
      }
      radiance = { basis: 'material.color * vertex RGB, authored opacity 1',
        samples: count * 3, sha256: hash(values), peak };
    }
    result.push({ material: materialRecord(material), vertices: vertexOffset,
      triangles: count / 3, parts, attributes, index: { count, sha256: hash(index) }, radiance });
  }
  return result.sort((a, b) => a.material.name < b.material.name ? -1 : a.material.name > b.material.name ? 1 : 0);
}
