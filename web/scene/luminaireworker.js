// Copyright (c) Meta Platforms, Inc. and affiliates.

// Optional geometry work, requested only after the product startup boundary.
import { buildLuminaireMeshes, packLuminaireMeshes } from './luminaires.js';

self.onmessage = ({ data }) => {
  try {
    if (data?.protocol !== 1) throw new Error('worker-protocol');
    const t0 = performance.now();
    const packet = packLuminaireMeshes(buildLuminaireMeshes(data.id, data.emitter, data.ceilingY));
    const buffers = new Set();
    for (const mesh of packet.meshes) {
      for (const attribute of [...Object.values(mesh.attributes), ...(mesh.index ? [mesh.index] : [])]) {
        buffers.add(attribute.array.buffer);
      }
    }
    self.postMessage({ protocol: 1, packet, workerMs: performance.now() - t0 }, [...buffers]);
  } catch (error) {
    self.postMessage({ protocol: 1, error: error?.message || 'worker-build-error' });
  }
};
