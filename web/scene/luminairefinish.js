// Copyright (c) Meta Platforms, Inc. and affiliates.

// GH-1000: opaque submission batching. Partial fades draw the authored originals,
// with the cable and hardware bins drawn part by part (splitParts). No geometry
// simplification, lighting or scheduling here.
import * as THREE from '../vendor/three.module.min.js';

const FINISHES = new Set(['housing', 'hardware', 'cable', 'cord', 'seal'].map((s) => 'obLuminaire-' + s));
const EARLY = 'obLuminaire-finishes-early', LATE = 'obLuminaire-finishes-late';
const BATCHES = new Set([EARLY, LATE]);

export function luminaireFinishMaterial() {
  const material = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 1 });
  material.onBeforeCompile = (shader) => {
    // A flat varying transfers the exact uniform-width float for a part. A
    // smooth color varying would introduce unnecessary interpolation rounding.
    const vary = '\nflat varying vec3 vObFinishColor;\nflat varying vec2 vObFinishFactors;';
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>' + vary + '\nattribute vec3 obFinishColor;\nattribute vec2 obFinishFactors;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvObFinishColor = obFinishColor;\nvObFinishFactors = obFinishFactors;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>' + vary)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vObFinishColor;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = vObFinishFactors.x;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = vObFinishFactors.y;');
  };
  material.customProgramCacheKey = () => 'ob-luminaire-standard-finishes-v1';
  return material;
}

function mergeFinishes(meshes, material, name) {
  const vertexCount = meshes.reduce((n, m) => n + m.geometry.attributes.position.count, 0);
  const indexCount = meshes.reduce((n, m) => n + m.geometry.index.count, 0);
  const geometry = new THREE.BufferGeometry(), ranges = [], parts = [];
  for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2], ['obFinishColor', 3], ['obFinishFactors', 2]]) {
    geometry.setAttribute(name, new THREE.BufferAttribute(new Float32Array(vertexCount * size), size));
  }
  const indices = vertexCount <= 65536 ? new Uint16Array(indexCount) : new Uint32Array(indexCount);
  let vertexAt = 0, indexAt = 0;
  for (const mesh of meshes) {
    const source = mesh.geometry, count = source.attributes.position.count, mat = mesh.material;
    for (const name of ['position', 'normal', 'uv']) {
      const a = source.getAttribute(name), dest = geometry.getAttribute(name);
      dest.array.set(a.array, vertexAt * a.itemSize);
    }
    const color = mat.color.toArray(), factors = [mat.roughness, mat.metalness];
    for (let i = vertexAt; i < vertexAt + count; i++) {
      geometry.attributes.obFinishColor.array.set(color, i * 3);
      geometry.attributes.obFinishFactors.array.set(factors, i * 2);
    }
    for (let i = 0; i < source.index.count; i++) indices[indexAt + i] = vertexAt + source.index.getX(i);
    ranges.push({ name: mesh.name, start: indexAt, count: source.index.count });
    for (const part of mesh.userData.obLuminaireParts) parts.push({ ...part, vertexStart: indexAt + part.vertexStart });
    vertexAt += count; indexAt += source.index.count;
  }
  geometry.setIndex(new THREE.BufferAttribute(indices, 1));
  geometry.computeBoundingBox(); geometry.computeBoundingSphere();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = name;
  mesh.userData.obLuminaireFinishRanges = ranges;
  mesh.userData.obLuminaireParts = parts;
  return mesh;
}

// GH-1000 (review F3): a partial fade keeps the authored depthWrite (lampfade.js),
// which holds only for convex, separated shells that three sorts back to front.
// The cable and hardware bins join the parts of every station, so inside one bin
// triangle order, not distance, decided which part wrote depth first. The faded
// layout draws each of their parts as its own mesh: compact geometry with its
// own bounds for the sort, the role material shared, the triangle order kept.
// Derived here on first use and never packed; fade 1 and studio originals keep
// today's meshes.
const SPLIT = new Set(['obLuminaire-cable', 'obLuminaire-hardware']);
function splitParts(mesh) {
  const source = mesh.geometry, index = source.index;
  return mesh.userData.obLuminaireParts.map((part) => {
    const remap = new Map(), indices = [];
    for (let i = part.vertexStart; i < part.vertexStart + part.vertexCount; i++) {
      const v = index.getX(i);
      if (!remap.has(v)) remap.set(v, remap.size);
      indices.push(remap.get(v));
    }
    const geometry = new THREE.BufferGeometry();
    for (const [name, a] of Object.entries(source.attributes)) {
      const out = new a.array.constructor(remap.size * a.itemSize);
      for (const [v, at] of remap) out.set(a.array.subarray(v * a.itemSize, (v + 1) * a.itemSize), at * a.itemSize);
      geometry.setAttribute(name, new THREE.BufferAttribute(out, a.itemSize, a.normalized));
    }
    geometry.setIndex(indices);
    geometry.computeBoundingBox(); geometry.computeBoundingSphere();
    const piece = new THREE.Mesh(geometry, mesh.material);
    piece.name = mesh.name + ':' + part.name;
    piece.userData.obLuminaireParts = [{ ...part, vertexStart: 0 }];
    for (const key of ['castShadow', 'receiveShadow', 'frustumCulled', 'renderOrder', 'visible']) piece[key] = mesh[key];
    piece.layers.mask = mesh.layers.mask;
    piece.position.copy(mesh.position); piece.quaternion.copy(mesh.quaternion); piece.scale.copy(mesh.scale);
    piece.updateMatrix(); piece.matrixAutoUpdate = false;
    return piece;
  });
}

/** Build in the worker; on restore only reconnect the transferred scene shells.
 * Originals remain owned here for transparent sorting and deterministic disposal.
 * The non-enumerable handle is not userData and never enters the worker packet. */
export function installLuminaireFinishBatch(group, { restored = false, earlyMaterial, lateMaterial } = {}) {
  const originals = group.children.filter((m) => !BATCHES.has(m.name));
  const finishes = originals.filter((m) => FINISHES.has(m.name));
  if (finishes.length !== 5) throw new Error('invalid-luminaire-finish-set');
  const housing = finishes.filter((m) => m.name === 'obLuminaire-housing');
  const later = finishes.filter((m) => m.name !== 'obLuminaire-housing');
  let early = group.children.find((m) => m.name === EARLY);
  let late = group.children.find((m) => m.name === LATE);
  if ((!early || !late) && restored) throw new Error('missing-worker-finish-batch');
  if ((!early && !earlyMaterial) || (!late && !lateMaterial)) throw new Error('missing-ordered-finish-material');
  early ??= mergeFinishes(housing, earlyMaterial, EARLY);
  late ??= mergeFinishes(later, lateMaterial, LATE);
  const meshes = [...originals, early, late];
  const opaque = [];
  for (const mesh of originals) {
    if (!FINISHES.has(mesh.name)) opaque.push(mesh);
    else if (mesh === housing[0]) opaque.push(early);
    else if (mesh === later[0]) opaque.push(late);
  }
  // All source transforms have been authored already, including the lens
  // translation. Keep matrixWorldAutoUpdate: a room or parent may still move.
  for (const object of [group, ...meshes]) { object.updateMatrix(); object.matrixAutoUpdate = false; }
  const studio = typeof window === 'undefined' ? null : window;
  let active = null, disposed = false, latestFade = 1, faded = null;
  let studioPinned = studio?.__cinelight === true;
  const select = (fade) => {
    latestFade = fade;
    const list = fade > 0 && fade < 1 ? (faded ??= originals.flatMap((m) => (SPLIT.has(m.name) ? splitParts(m) : [m])))
      : !studioPinned && fade >= 1 ? opaque : originals;
    if (active === list) return;
    group.clear(); group.add(...list); active = list;
  };
  // Studio renders the exact authored material uniforms and ordering, without
  // the extra float32 multiply in the opaque batches; a partial fade draws the
  // faded layout there too. These hooks only select layouts; the rig-window
  // announce keeps its order. Gameplay preparation compiles opaque batches and
  // the faded layout (the original materials), not every studio light key.
  const prepareStudio = () => { studioPinned = true; select(latestFade); };
  const restoreStudio = () => { studioPinned = false; select(latestFade); };
  studio?.addEventListener?.('ob:cinelight-prepare', prepareStudio);
  studio?.addEventListener?.('ob:cinelight-restored', restoreStudio);
  const disposeDetached = () => {
    if (disposed) return;
    disposed = true;
    studio?.removeEventListener?.('ob:cinelight-prepare', prepareStudio);
    studio?.removeEventListener?.('ob:cinelight-restored', restoreStudio);
    // The lighting leaf's ordinary traversal owns the currently attached list.
    // Faded parts share the original materials, so it gets the originals back
    // and only the parts' own geometry is disposed here.
    if (faded && active === faded) { group.clear(); group.add(...originals); active = originals; }
    for (const mesh of faded ?? []) if (!originals.includes(mesh)) mesh.geometry.dispose();
    for (const mesh of meshes) if (mesh.parent !== group) { mesh.geometry.dispose(); mesh.material.dispose(); }
  };
  Object.defineProperty(group, 'obLuminaireBatch', { value: { originals, meshes, select, disposeDetached } });
  select(1);
}
