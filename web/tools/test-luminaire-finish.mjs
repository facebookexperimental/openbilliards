// Copyright (c) Meta Platforms, Inc. and affiliates.

// GH-1000: representation-only finish batching. The reference predates this
// change; geometry bytes, material inputs and the real fade owner are checked.
// No GL, browser, pixel-parity or performance result is claimed by this test.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { test as nodeTest } from 'node:test';
import vm from 'node:vm';
import * as THREE from '../vendor/three.module.min.js';
import { buildLuminaireMeshes, packLuminaireMeshes, restoreLuminaireMeshes } from '../scene/luminaires.js';

const test = (name, body) => nodeTest(name, async (t) => {
  try { await body(t); } catch (error) { throw new Error(String(error.message).slice(0, 512)); }
});

const reference = JSON.parse(readFileSync(new URL('./fixtures/luminaire-finish-parity.json', import.meta.url)));
const ordinary = new Set(['housing', 'hardware', 'cable', 'cord', 'seal'].map((s) => 'obLuminaire-' + s));
function sameObjects(actual, expected, message = 'object identity/order') {
  const a = Array.from(actual, (o) => o.id), b = Array.from(expected, (o) => o.id);
  assert.ok(a.length === b.length && a.every((id, i) => id === b[i]),
    `${message}: actual ids ${JSON.stringify(a)}, expected ${JSON.stringify(b)}`.slice(0, 512));
}
// The reference doubles were recorded on one V8. The color conversion (Math.pow)
// and the matrix compose may differ by an ulp on another node version (measured
// between 22.23.1 and 26.3.1), so a non-integer value is compared within 1e-12
// relative; integers and the array length stay exact.
function closeTo(actual, expected, message = 'reference doubles') {
  assert.equal(actual.length, expected.length, message + ': length');
  expected.forEach((e, i) => {
    const a = actual[i];
    if (Number.isInteger(e)) assert.equal(a, e, `${message} [${i}]`);
    else assert.ok(Math.abs(a - e) <= 1e-12 * Math.abs(e), `${message} [${i}]: actual ${a}, expected ${e}`);
  });
}
function expanded(g, start = 0, count = g.index?.count ?? g.attributes.position.count) {
  const hash = createHash('sha256');
  for (const name of ['position', 'normal', 'uv']) {
    const a = g.getAttribute(name), out = new Float32Array(count * a.itemSize);
    for (let i = 0; i < count; i++) {
      const j = g.index ? g.index.getX(start + i) : start + i;
      for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = a.array[j * a.itemSize + k];
    }
    hash.update(new Uint8Array(out.buffer));
  }
  return hash.digest('hex');
}
// GH-1000 (review F3): a partial fade draws every cable and hardware part as its
// own mesh, '<original>:<part>', with the original's triangles in order; every
// other original draws itself. The fade 0 and fade 1 layouts are unchanged.
const split = new Set(['obLuminaire-cable', 'obLuminaire-hardware']);
const refOf = (ref, mesh) => ref.meshes.find((r) => r.name === mesh.name.split(':')[0]);
function verifyFaded(group, ref) {
  const expected = [];
  for (const original of group.obLuminaireBatch.originals) {
    if (!split.has(original.name)) { expected.push(original); continue; }
    assert.equal(expanded(original.geometry), refOf(ref, original).expandedSha256, original.name + ' source geometry');
    let end = 0;
    for (const part of original.userData.obLuminaireParts) {
      const piece = group.children[expected.length];
      assert.equal(piece?.name, original.name + ':' + part.name, 'faded part order');
      assert.ok(piece.material === original.material && piece.matrixAutoUpdate === false, piece.name + ' shares the role material and a frozen matrix');
      assert.equal(part.vertexStart, end, original.name + ' parts tile its triangles'); end += part.vertexCount;
      assert.equal(expanded(piece.geometry), expanded(original.geometry, part.vertexStart, part.vertexCount), piece.name + ' geometry');
      expected.push(piece);
    }
    assert.equal(end, original.geometry.index.count, original.name + ' parts cover its triangles');
  }
  sameObjects(group.children, expected, 'faded layout');
}
function shader(mat, kind) {
  const s = { uniforms: {}, vertexShader: THREE.ShaderLib[kind].vertexShader,
    fragmentShader: THREE.ShaderLib[kind].fragmentShader };
  mat.onBeforeCompile(s);
  return s;
}
function verifyBatch(group, ref) {
  assert.equal(group.children.length, ref.meshes.length - 3, 'opaque draw count');
  for (const [name, early] of [['finishes-early', true], ['finishes-late', false]]) {
    const batch = group.children.find((m) => m.name === 'obLuminaire-' + name);
    assert.ok(batch, 'both ordered finish batches must have a draw');
    assert.equal(batch.material.isMeshStandardMaterial, true);
    assert.deepEqual(batch.material.color.toArray(), [1, 1, 1]);
    assert.equal(batch.frustumCulled, true, 'retain conservative frustum culling');
    const g = batch.geometry, ranges = batch.userData.obLuminaireFinishRanges;
    assert.deepEqual(Array.from(ranges, (r) => r.name), ref.meshes.filter((r) => ordinary.has(r.name) && (r.name === 'obLuminaire-housing') === early).map((r) => r.name));
    const color = g.getAttribute('obFinishColor'), factors = g.getAttribute('obFinishFactors');
    assert.equal(color.itemSize, 3); assert.equal(factors.itemSize, 2);
    let end = 0;
    for (const range of ranges) {
      const original = ref.meshes.find((m) => m.name === range.name);
      assert.equal(range.start, end, 'no omitted/duplicated triangle interval');
      assert.equal(range.count, original.triangles * 3); end += range.count;
      assert.equal(expanded(g, range.start, range.count), original.expandedSha256, range.name + ' geometry');
      for (let i = range.start; i < end; i++) {
        const v = g.index.getX(i);
        assert.deepEqual(Array.from(color.array.subarray(v * 3, v * 3 + 3)), original.color.map(Math.fround), range.name + ' linear color');
        assert.deepEqual(Array.from(factors.array.subarray(v * 2, v * 2 + 2)), [original.roughness, original.metalness].map(Math.fround), range.name + ' PBR factors');
      }
    }
    assert.equal(end, g.index.count);
    assert.ok(g.boundingBox && g.boundingSphere);
    const sh = shader(batch.material, 'standard');
    assert.match(sh.vertexShader, /flat varying vec3 vObFinishColor/);
    assert.match(sh.fragmentShader, /flat varying vec3 vObFinishColor/);
    assert.match(sh.vertexShader, /vObFinishColor = obFinishColor/);
    assert.match(sh.vertexShader, /vObFinishFactors = obFinishFactors/);
    assert.match(sh.fragmentShader, /diffuseColor\.rgb \*= vObFinishColor/);
    assert.match(sh.fragmentShader, /roughnessFactor = vObFinishFactors\.x/);
    assert.match(sh.fragmentShader, /metalnessFactor = vObFinishFactors\.y/);
    const vertexBody = sh.vertexShader
      .replace('\nflat varying vec3 vObFinishColor;\nflat varying vec2 vObFinishFactors;\nattribute vec3 obFinishColor;\nattribute vec2 obFinishFactors;', '')
      .replace('\nvObFinishColor = obFinishColor;\nvObFinishFactors = obFinishFactors;', '');
    assert.equal(vertexBody, THREE.ShaderLib.standard.vertexShader);
    // Only these three inputs may differ from the committed Standard shader.
    let body = sh.fragmentShader.replace(/\nflat varying vec3 vObFinishColor;\nflat varying vec2 vObFinishFactors;/, '')
      .replace('\ndiffuseColor.rgb *= vObFinishColor;', '')
      .replace('\nroughnessFactor = vObFinishFactors.x;', '')
      .replace('\nmetalnessFactor = vObFinishFactors.y;', '');
    assert.equal(body, THREE.ShaderLib.standard.fragmentShader);
  }
}

async function realFade(group, window = {}, transform = (source) => source) {
  const leaf = readFileSync(new URL('../scene/lightingvisuals.js', import.meta.url), 'utf8');
  const begin = leaf.indexOf('    fixtureMeshes('), end = leaf.indexOf('    profile:', begin);
  assert.ok(begin >= 0 && end > begin);
  const getter = vm.runInNewContext('({' + leaf.slice(begin, end) + '})', { fixtureGroup: group });
  window.__lighting = { ...getter, state: () => ({ clearanceY: 1.02 }) };
  const context = vm.createContext({ window });
  const source = transform(readFileSync(new URL('../scene/lampfade.js', import.meta.url), 'utf8'));
  const mod = new vm.SourceTextModule(source, { context });
  await mod.link((name) => {
    assert.equal(name, './room.js');
    return new vm.SyntheticModule(['activeRoom', 'LIGHT_POS'], function () {
      this.setExport('activeRoom', null); this.setExport('LIGHT_POS', { y: 1.02 });
    }, { context });
  });
  await mod.evaluate();
  return { fade: mod.namespace.createLampFade({ position: { y: 0 } }), window };
}

// GH-1000: the env bake leaves the carom luminaire's chrome cells out at every fade, and its undo restores the
// draw list and every visibility. Throws on the first difference (the plant below needs the throw).
async function bakeLeavesCellsOut(ref, transform) {
  const { group } = buildLuminaireMeshes(ref.id, ref.emitter, ref.ceilingY);
  const { fade, window } = await realFade(group, {}, transform);
  for (const f of [1, 0.5, 0]) {
    window.__lampfade.force(f); fade.update(1 / 60);
    const before = group.children.map((m) => [m.id, m.visible]);
    const undo = window.__lampfade.suspendForBake();
    for (const m of group.children) assert.equal(m.visible, m.name !== 'obLuminaire-reflector', `${m.name} in the bake at fade ${f}`);
    if (f === 1 && ref.id !== 'carom_luminaire') assert.equal(undo, null, 'no cells: nothing to undo at fade 1');
    undo?.();
    assert.deepEqual(group.children.map((m) => [m.id, m.visible]), before, 'the undo restores the draw list and every visibility');
  }
  return group;
}

// Run the entire cinematic installer and the real fade selector. Only the GL
// capture is replaced: its callback observes the exact scene submitted to the
// private cube bake, after grading and suspendForBake, before either unwind.
async function realStudio(input, onBake, ballMeshes = [], path = 'direct', { alreadyOpen = false, finishSource = null } = {}) {
  const window = new EventTarget(), events = [], snapshots = [], restoredStates = [], openStates = [];
  if (alreadyOpen) window.__cinelight = true;
  let prepared = false, attachments = 0, failSnapshot = false;
  let group, materials, scene, roots, environment, renderer, disposals = 0;
  // Observe event boundaries before the product listeners run. Assertions run
  // outside dispatch so EventTarget's exception reporting cannot hide failures.
  for (const name of ['ob:cinelight-prepare', 'ob:cinelight', 'ob:cinelight-restored']) {
    window.addEventListener(name, () => {
      events.push([name, window.__cinelight === true, window.__cinelightEnv === true]);
      if (name === 'ob:cinelight-prepare') prepared = true;
      if (name === 'ob:cinelight' && window.__cinelight === true && openStates.length === 0) {
        openStates.push({ snapshotCount: snapshots.length,
          colors: [...materials].filter(([m]) => !batches.some((b) => b.material === m))
            .map(([m, saved]) => ({ name: saved.name, color: m.color.toArray() })) });
      }
      if (name === 'ob:cinelight-restored') {
        prepared = false;
        restoredStates.push({ colors: [...materials].map(([m]) => m.color.toArray()),
          env: scene.environment?.uuid, envMaps: [...materials.keys()].map((m) => m.envMap?.uuid),
          roots: scene.children.map((o) => o.id), exposure: renderer.toneMappingExposure, disposals });
      }
    });
  }
  const context = vm.createContext({ window, Event });
  const synthetic = (values) => new vm.SyntheticModule(Object.keys(values), function () {
    for (const [key, value] of Object.entries(values)) this.setExport(key, value);
  }, { context });
  if (input.isGroup) group = input;
  else {
    // Bind the actual builder/restore and finish owner to this window, like the
    // page. A real module-worker packet supplies the restore-path case.
    const three = synthetic(THREE);
    const finish = new vm.SourceTextModule(finishSource ?? readFileSync(new URL('../scene/luminairefinish.js', import.meta.url), 'utf8'), { context });
    await finish.link(() => three); await finish.evaluate();
    const model = new vm.SourceTextModule(readFileSync(new URL('../scene/luminaires.js', import.meta.url), 'utf8'), { context });
    await model.link((name) => name === './luminairefinish.js' ? finish : three); await model.evaluate();
    const built = path === 'restore'
      ? model.namespace.restoreLuminaireMeshes(input.id, input.emitter,
        structuredClone(packLuminaireMeshes(buildLuminaireMeshes(input.id, input.emitter, input.ceilingY))))
      : model.namespace.buildLuminaireMeshes(input.id, input.emitter, input.ceilingY);
    group = built.group;
  }
  await realFade(group, window);
  const batches = group.obLuminaireBatch?.meshes.filter((m) => m.userData.obLuminaireFinishRanges) ?? [];
  const add = group.add;
  group.add = function (...objects) {
    if (prepared && objects.some((o) => batches.includes(o))) attachments++;
    return add.apply(this, objects);
  };
  scene = new THREE.Scene(); environment = new THREE.CubeTexture();
  scene.environment = environment;
  const rect = new THREE.RectAreaLight(0xffffff, 12), hemi = new THREE.HemisphereLight(0xffffff, 0x334455, 0.4);
  const fill = new THREE.PointLight(0xffeeee, 0.8);
  scene.add(group, rect, hemi, fill);
  roots = [...scene.children]; const lights = [rect, hemi, fill].map((l) => [l, l.intensity, l.color.clone()]);
  const meshes = group.obLuminaireBatch?.meshes ?? [];
  if (!group.obLuminaireBatch) group.traverse((o) => { if (o.isMesh) meshes.push(o); });
  materials = new Map();
  for (const mesh of meshes) for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
    m.envMap = environment; // exercise the by-reference swap for parked meshes too
    if (!materials.has(m)) materials.set(m, { color: m.color.clone(), name: mesh.name });
  }
  for (const [m, saved] of materials) {
    const clone = m.color.clone.bind(m.color);
    m.color.clone = () => {
      snapshots.push({ name: saved.name, prepared });
      if (failSnapshot) throw new Error('planted-material-snapshot-failure');
      return clone();
    };
  }
  const ballMaterials = new Set(ballMeshes.map((m) => m.material));
  renderer = { toneMappingExposure: 1.15 }; const camera = new THREE.PerspectiveCamera();
  camera.position.set(2, 1, 3);
  let captures = 0;
  const three = { ...THREE, CubeCamera: class extends THREE.CubeCamera {
    constructor(...args) { super(...args); this.renderTarget.addEventListener('dispose', () => { disposals++; }); }
    update(r, s) { assert.ok(r === renderer, 'capture renderer identity'); assert.equal(s.id, scene.id); captures++; onBake(); }
  } };
  const mod = new vm.SourceTextModule(readFileSync(new URL('../app/cinelight.js', import.meta.url), 'utf8'), { context });
  await mod.link((name) => {
    assert.equal(name, 'three');
    return synthetic(three);
  });
  await mod.evaluate();
  return {
    group, window, scene, environment, events, snapshots, captures: () => captures,
    failSnapshot: () => { failSnapshot = true; },
    install: () => mod.namespace.installCineLight({ scene, renderer, camera, ballMeshes,
      cubeCam: { renderTarget: { width: 8 }, near: 0.02, far: 40, position: new THREE.Vector3() } }),
    assertGrade(scale) {
      for (const [m, saved] of materials) {
        const expected = saved.color.clone().multiplyScalar(ballMaterials.has(m) || batches.some((b) => b.material === m) ? 1 : scale);
        assert.deepEqual(m.color.toArray(), expected.toArray(), saved.name + ' cinematic color');
      }
    },
    assertPrivateEnvironment() {
      assert.notEqual(scene.environment?.uuid, environment.uuid);
      for (const m of materials.keys()) assert.equal(m.envMap?.uuid, (batches.some((b) => b.material === m) ? environment : scene.environment)?.uuid);
    },
    assertOriginals(fade = 1) { // GH-1000 (review F3): a partial fade draws the faded layout in the studio too
      if (fade > 0 && fade < 1) verifyFaded(group, input);
      else sameObjects(group.children, group.obLuminaireBatch.originals, 'studio original layout');
      for (const batch of batches) assert.equal(batch.parent?.id ?? null, null, 'batch must stay parked throughout the studio window');
    },
    assertOpenOrder() {
      assert.equal(openStates.length, 1, 'one first open announce');
      assert.equal(openStates[0].snapshotCount, group.obLuminaireBatch.originals.length, 'announce preceded the complete snapshot');
      const expected = [...materials].filter(([m]) => !batches.some((b) => b.material === m))
        .map(([, saved]) => ({ name: saved.name, color: saved.color.clone().multiplyScalar(0.55).toArray() }));
      assert.deepEqual(openStates[0].colors, expected, 'first open announce must follow the grade');
    },
    assertSnapshot() {
      assert.ok(snapshots.every((s) => s.prepared), 'prepare precedes every material snapshot');
      assert.deepEqual(snapshots.map((s) => s.name).sort(), group.obLuminaireBatch.originals.map((m) => m.name).sort());
      assert.equal(attachments, 0, 'batch attached between prepare and restored');
    },
    assertRestored(expectedDisposals = 1) {
      for (const [m, saved] of materials) {
        assert.deepEqual(m.color.toArray(), saved.color.toArray(), saved.name + ' exact color restoration');
        assert.equal(m.envMap?.uuid, environment.uuid);
      }
      for (const [l, intensity, color] of lights) {
        assert.equal(l.intensity, intensity); assert.deepEqual(l.color.toArray(), color.toArray());
      }
      assert.equal(renderer.toneMappingExposure, 1.15); assert.equal(scene.environment?.uuid, environment.uuid);
      sameObjects(scene.children, roots, 'remove only the cinematic rim lights');
      const announced = events.some(([name]) => name === 'ob:cinelight');
      assert.equal(window.__cinelight, announced ? false : undefined);
      assert.equal(window.__cinelightEnv, announced ? false : undefined);
      assert.equal(disposals, expectedDisposals, 'private target disposed exactly once');
      assert.equal(restoredStates.length, 1, 'one restored event, including failure paths');
      const done = restoredStates[0];
      assert.deepEqual(done.colors, [...materials.values()].map((m) => m.color.toArray()));
      assert.equal(done.env, environment.uuid); assert.ok(done.envMaps.every((id) => id === environment.uuid));
      assert.deepEqual(done.roots, roots.map((o) => o.id)); assert.equal(done.exposure, 1.15); assert.equal(done.disposals, expectedDisposals);
      assert.equal(attachments, 0);
      assert.equal(events.at(-1)[0], 'ob:cinelight-restored', 'restored is the final synchronous act');
    },
  };
}

for (const [caseIndex, ref] of reference.cases.entries()) {
  test(`${ref.id}/${caseIndex}: exact geometry and finish inputs, opaque submission reduction`, () => {
    const built = buildLuminaireMeshes(ref.id, ref.emitter, ref.ceilingY);
    verifyBatch(built.group, ref);
    for (const old of ref.meshes.filter((m) => !ordinary.has(m.name))) {
      const m = built.group.children.find((x) => x.name === old.name);
      assert.equal(expanded(m.geometry), old.expandedSha256);
      closeTo(m.material.color.toArray(), old.color, old.name + ' color');
      assert.equal(m.material.side, old.side); assert.equal(m.frustumCulled, old.frustumCulled);
      if (old.name !== 'obLuminaire-diffuser') {
        assert.equal(shader(m.material, 'standard').fragmentShader, old.shader.fragment);
      }
    }
  });
  test(`${ref.id}/${caseIndex}: real fade uses original ordering, restores the shared draw`, async () => {
    const { group } = buildLuminaireMeshes(ref.id, ref.emitter, ref.ceilingY);
    const { fade, window } = await realFade(group);
    const originals = group.obLuminaireBatch?.originals;
    assert.ok(originals, 'retain original objects for transparent sorting');
    for (const f of [0.25, 0.5, 0, 0.9]) {
      window.__lampfade.force(f); fade.update(1 / 60);
      if (f > 0) verifyFaded(group, ref); else sameObjects(group.children, originals, 'original object IDs, order and bounds');
      for (const m of group.children) {
        const r = refOf(ref, m);
        if (m.name === r.name) assert.equal(expanded(m.geometry), r.expandedSha256);
        closeTo(m.material.color.toArray(), r.color, m.name + ' color');
        assert.equal(m.material.depthWrite, r.depthWrite);
      }
      const drawn = [...group.children], undo = window.__lampfade.suspendForBake();
      verifyBatch(group, ref);
      assert.equal(typeof undo, 'function'); undo();
      sameObjects(group.children, drawn, 'bake undo restores the transparent draw list synchronously');
    }
    window.__lampfade.force(1); fade.update(1 / 60); verifyBatch(group, ref);
    const layouts = [];
    fade.prepareDetached(group, (variant) => { layouts.push([variant, group.children.map((m) => m.name)]); });
    assert.equal(layouts[0][1].length, ref.meshes.length - 3);
    assert.deepEqual(originals.map((m) => m.name), ref.meshes.map((m) => m.name));
    assert.deepEqual(layouts[1][1], originals.flatMap((m) => (split.has(m.name) ? m.userData.obLuminaireParts.map((p) => m.name + ':' + p.name) : [m.name])));
    verifyBatch(group, ref);
  });
  test(`${ref.id}/${caseIndex}: the env bake leaves the chrome cells out; its undo puts them back`, async () => {
    const group = await bakeLeavesCellsOut(ref);
    assert.equal(group.children.filter((m) => m.name === 'obLuminaire-reflector').length, ref.id === 'carom_luminaire' ? 1 : 0,
      'only the carom luminaire hangs chrome cells');
  });
  if (ref.id === 'carom_luminaire') test(`${ref.id}/${caseIndex}: plant: a bake that keeps the chrome cells is caught`, async () => {
    const anchor = '{ m.visible = false; hidden.push(m); }';
    await assert.rejects(bakeLeavesCellsOut(ref, (source) => {
      assert.equal(source.split(anchor).length, 2, 'the plant anchor stands once in lampfade.js');
      return source.replace(anchor, '{ hidden.push(m); }');
    }), /obLuminaire-reflector in the bake/);
  });
  test(`${ref.id}/${caseIndex}: frozen local matrices still follow their parent; packet is exact`, () => {
    const built = buildLuminaireMeshes(ref.id, ref.emitter, ref.ceilingY);
    const packet = structuredClone(packLuminaireMeshes(built));
    const restored = restoreLuminaireMeshes(ref.id, ref.emitter, packet);
    verifyBatch(restored.group, ref);
    for (const group of [built.group, restored.group]) {
      assert.equal(group.matrixAutoUpdate, false);
      const parent = new THREE.Group(); parent.position.set(2, -1, 3); parent.rotation.set(0.1, 0.3, -0.2); parent.add(group);
      parent.updateMatrixWorld(true);
      for (const mesh of group.obLuminaireBatch.meshes) {
        assert.equal(mesh.matrixAutoUpdate, false);
      }
      group.obLuminaireBatch.select(0.5); parent.updateMatrixWorld(true); verifyFaded(group, ref);
      for (const mesh of group.children) {
        const r = refOf(ref, mesh);
        closeTo(mesh.matrix.toArray(), r.matrix, mesh.name + ' local matrix');
        const expected = new THREE.Matrix4().multiplyMatrices(parent.matrixWorld, new THREE.Matrix4().fromArray(r.matrix));
        closeTo(mesh.matrixWorld.toArray(), expected.toArray(), mesh.name + ' world matrix');
      }
      parent.position.x += 7; parent.updateMatrixWorld(true);
      assert.equal(group.matrixWorld.elements[12], 9, 'frozen local matrix is not frozen world matrix');
    }
  });
  test(`${ref.id}/${caseIndex}: lens specialization retains rim and JOY shader`, () => {
    const built = buildLuminaireMeshes(ref.id, ref.emitter, ref.ceilingY);
    const m = built.faces[0], sh = shader(m.material, 'basic');
    const old = ref.meshes.find((x) => x.name === m.name);
    if (ref.id === 'joy_lowrect') {
      assert.equal(sh.fragmentShader, old.shader.fragment); assert.equal(sh.vertexShader, old.shader.vertex);
    } else {
      assert.doesNotMatch(sh.fragmentShader, /obPrismatic|fwidth\(cell\)|fract\(cell\)/);
      assert.match(sh.fragmentShader, /vec2 edge = min\(vObLensUv, 1\.0 - vObLensUv\) \* obLensSize/);
      assert.match(sh.fragmentShader, /diffuseColor\.rgb \*= mix\(0\.82, 1\.0, rim\);/);
      assert.notEqual(m.material.customProgramCacheKey(), old.shader.key, 'specialized program has a distinct key');
      closeTo(m.material.color.toArray(), old.color, old.name + ' color');
    }
  });
  test(`${ref.id}/${caseIndex}: parity checks catch wrong packed color, factor and geometry`, () => {
    const { group } = buildLuminaireMeshes(ref.id, ref.emitter, ref.ceilingY);
    const batches = group.children.filter((m) => m.userData.obLuminaireFinishRanges);
    assert.equal(batches.length, 2);
    for (const batch of batches) for (const name of ['obFinishColor', 'obFinishFactors', 'position']) {
      const a = batch.geometry.attributes[name].array, saved = a[0];
      a[0] += 0.125;
      assert.throws(() => verifyBatch(group, ref), undefined, name + ' mutant must be caught');
      a[0] = saved;
    }
    verifyBatch(group, ref);
  });
  test(`${ref.id}/${caseIndex}: parity checks catch a 1e-9 change in a reference double`, () => {
    const { group } = buildLuminaireMeshes(ref.id, ref.emitter, ref.ceilingY);
    group.obLuminaireBatch.select(0.5);
    let planted = 0;
    for (const m of group.children) {
      const r = refOf(ref, m);
      for (const [actual, expected] of [[m.material.color.toArray(), r.color], [m.matrix.toArray(), r.matrix]]) {
        closeTo(actual, expected);
        for (const [k, e] of expected.entries()) {
          if (Number.isInteger(e)) continue;
          assert.throws(() => closeTo(actual, expected.map((x, j) => (j === k ? x + 1e-9 : x))), undefined, m.name + ' 1e-9 mutant must be caught');
          planted++;
        }
      }
    }
    assert.ok(planted > 0, 'the plant must reach a reference double');
  });
  test(`${ref.id}/${caseIndex}: real teardown disposes both active and parked resources once`, () => {
    const src = readFileSync(new URL('../scene/lightingvisuals.js', import.meta.url), 'utf8');
    const begin = src.indexOf('function disposeGroup(group) {'), end = src.indexOf('\n}\n', begin) + 2;
    assert.ok(begin >= 0 && end > begin);
    const dispose = vm.runInNewContext('(' + src.slice(begin, end) + ')');
    for (const f of [1, 0.5]) {
      const { group } = buildLuminaireMeshes(ref.id, ref.emitter, ref.ceilingY);
      assert.ok(group.obLuminaireBatch);
      group.obLuminaireBatch.select(f);
      const resources = new Set([...group.obLuminaireBatch.meshes, ...group.children].flatMap((m) => [m.geometry, m.material])); // with the faded parts' own geometry
      const counts = new Map([...resources].map((r) => [r, 0]));
      for (const r of resources) r.addEventListener('dispose', () => counts.set(r, counts.get(r) + 1));
      dispose(group);
      for (const count of counts.values()) assert.equal(count, 1, 'resource leaked or double-disposed');
    }
  });
  test(`${ref.id}/${caseIndex}: a group that faded and came back to fade 1 frees its parts once`, () => {
    // GH-1000 (review F3): the parts stay cached once built. Back at fade 1 the opaque
    // layout is drawn again; teardown frees each part's own geometry exactly once and
    // the shared role materials once, with the originals.
    const src = readFileSync(new URL('../scene/lightingvisuals.js', import.meta.url), 'utf8');
    const begin = src.indexOf('function disposeGroup(group) {'), end = src.indexOf('\n}\n', begin) + 2;
    assert.ok(begin >= 0 && end > begin);
    const dispose = vm.runInNewContext('(' + src.slice(begin, end) + ')');
    const { group } = buildLuminaireMeshes(ref.id, ref.emitter, ref.ceilingY);
    group.obLuminaireBatch.select(0.5); verifyFaded(group, ref);
    const parts = group.children.filter((m) => m.name.includes(':'));
    assert.ok(parts.length > 0, 'the faded layout built its parts');
    group.obLuminaireBatch.select(1); verifyBatch(group, ref);
    assert.ok(parts.every((m) => m.parent === null), 'no part stays attached at fade 1');
    const resources = new Set([...group.obLuminaireBatch.meshes, ...parts].flatMap((m) => [m.geometry, m.material]));
    const counts = new Map([...resources].map((r) => [r, 0]));
    for (const r of resources) r.addEventListener('dispose', () => counts.set(r, counts.get(r) + 1));
    dispose(group);
    for (const [r, count] of counts) assert.equal(count, 1, (r.isMaterial ? 'material' : 'geometry') + ' leaked or double-disposed');
  });
  for (const path of ['direct', 'restore']) test(`${ref.id}/${caseIndex}/${path}: cinematic prepare pins originals through private bake and crossings`, async () => {
    for (const initialFade of [1, 0.5, 0]) {
      const studio = await realStudio(ref, () => {
        assert.equal(studio.window.__cinelight, true);
        studio.assertOriginals();
        studio.assertGrade(0.55);
      }, [], path);
      const { group } = studio;
      studio.window.__lampfade.force(initialFade);
      const handle = studio.install();
      assert.equal(studio.captures(), 1); studio.assertSnapshot(); studio.assertOpenOrder();
      for (const fade of [1, 0.5, 0, 0.25, 1]) {
        studio.window.__lampfade.force(fade);
        studio.assertOriginals(fade); studio.assertGrade(0.55); studio.assertPrivateEnvironment();
      }
      assert.deepEqual(studio.events, [['ob:cinelight-prepare', false, false], ['ob:cinelight', true, false], ['ob:cinelight', true, true]]);
      handle.revert(); handle.revert(); studio.assertRestored();
      verifyBatch(group, ref); // last requested fade was 1; resumed synchronously after restoration
      studio.window.__lampfade.force(0.5); verifyFaded(group, ref);
      studio.window.__lampfade.force(1); verifyBatch(group, ref);
    }
  });
  test(`${ref.id}/${caseIndex}: cinematic restored resumes the latest fractional fade`, async () => {
    const studio = await realStudio(ref, () => { studio.assertOriginals(); studio.assertGrade(0.55); });
    const { group } = studio;
    studio.window.__lampfade.force(1);
    const handle = studio.install();
    studio.window.__lampfade.force(0.25); studio.assertOriginals(0.25); const drawn = [...group.children];
    handle.revert(); handle.revert(); studio.assertRestored();
    sameObjects(group.children, drawn, 'revert does not move the camera fade'); verifyFaded(group, ref);
    studio.window.__lampfade.force(1); verifyBatch(group, ref);
  });
  test(`${ref.id}/${caseIndex}: cinematic bake failure restores active and parked finishes`, async () => {
    const studio = await realStudio(ref, () => { studio.assertOriginals(); studio.assertGrade(0.55); throw new Error('planted-private-bake-failure'); });
    const { group } = studio;
    studio.window.__lampfade.force(1);
    assert.throws(() => studio.install(), /planted-private-bake-failure/);
    studio.assertRestored(); verifyBatch(group, ref);
    studio.window.__lampfade.force(0.5); verifyFaded(group, ref);
  });
  test(`${ref.id}/${caseIndex}: a material snapshot failure still releases the studio pin`, async () => {
    const studio = await realStudio(ref, () => assert.fail('snapshot failure must precede the bake'));
    studio.window.__lampfade.force(1); studio.failSnapshot();
    assert.throws(() => studio.install(), /planted-material-snapshot-failure/);
    assert.deepEqual(studio.events, [['ob:cinelight-prepare', false, false], ['ob:cinelight-restored', false, false]]);
    studio.assertRestored(0); verifyBatch(studio.group, ref);
  });
  for (const path of ['direct', 'restore']) for (const event of ['prepare', 'restored']) test(`${ref.id}/${caseIndex}/${path}: teardown removes studio ${event} listener`, async () => {
    const studio = await realStudio(ref, () => {}, [], path);
    const src = readFileSync(new URL('../scene/lightingvisuals.js', import.meta.url), 'utf8');
    const begin = src.indexOf('function disposeGroup(group) {'), end = src.indexOf('\n}\n', begin) + 2;
    assert.ok(begin >= 0 && end > begin);
    const dispose = vm.runInNewContext('(' + src.slice(begin, end) + ')');
    // Restored must start pinned to originals: a leaked listener would then
    // switch back to the opaque layout instead of taking select()'s no-op path.
    if (event === 'restored') studio.window.dispatchEvent(new Event('ob:cinelight-prepare'));
    const children = [...studio.group.children]; dispose(studio.group);
    studio.window.dispatchEvent(new Event('ob:cinelight-' + event));
    sameObjects(studio.group.children, children, 'disposed group reacted to ' + event);
  });
  test(`${ref.id}/${caseIndex}: restore during an already-open studio starts pinned`, async () => {
    const studio = await realStudio(ref, () => {}, [], 'restore', { alreadyOpen: true });
    for (const fade of [1, 0.999, 0.5, 0, 1]) {
      studio.window.__lampfade.force(fade); studio.assertOriginals(fade);
    }
    studio.window.__cinelight = false;
    studio.window.dispatchEvent(new Event('ob:cinelight-restored'));
    verifyBatch(studio.group, ref);
  });

}

for (const path of ['direct', 'restore']) for (const event of ['prepare', 'restored']) {
  test(`plant retained studio ${event} listener/${path}: teardown check detects a layout change`, async () => {
    const source = readFileSync(new URL('../scene/luminairefinish.js', import.meta.url), 'utf8');
    const callback = event === 'prepare' ? 'prepareStudio' : 'restoreStudio';
    const remove = `    studio?.removeEventListener?.('ob:cinelight-${event}', ${callback});`;
    assert.equal(source.split(remove).length, 2, 'one listener removal anchor');
    const studio = await realStudio(reference.cases[0], () => {}, [], path, { finishSource: source.replace(remove, '') });
    const leaf = readFileSync(new URL('../scene/lightingvisuals.js', import.meta.url), 'utf8');
    const begin = leaf.indexOf('function disposeGroup(group) {'), end = leaf.indexOf('\n}\n', begin) + 2;
    assert.ok(begin >= 0 && end > begin);
    const dispose = vm.runInNewContext('(' + leaf.slice(begin, end) + ')');
    if (event === 'restored') studio.window.dispatchEvent(new Event('ob:cinelight-prepare'));
    const children = [...studio.group.children]; dispose(studio.group);
    studio.window.dispatchEvent(new Event('ob:cinelight-' + event));
    assert.throws(() => sameObjects(studio.group.children, children, 'disposed group reacted'), /disposed group reacted/);
  });
}

test('cinematic legacy scene keeps material-array dedupe, ball exclusion and exact restoration', async () => {
  const group = new THREE.Group(), a = new THREE.MeshStandardMaterial({ color: 0x8899aa }),
    b = new THREE.MeshStandardMaterial({ color: 0xbb8866 });
  const arrayMesh = new THREE.Mesh(new THREE.BoxGeometry(), [a, b]); arrayMesh.name = 'array';
  const shared = new THREE.Mesh(new THREE.BoxGeometry(), a); shared.name = 'shared';
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.033), new THREE.MeshStandardMaterial({ color: 0xccbb99 }));
  ball.name = 'non-WPA-ball'; group.add(arrayMesh, shared, ball);
  const studio = await realStudio(group, () => { studio.assertGrade(0.55); assert.equal(ball.visible, false); }, [ball]);
  const handle = studio.install();
  studio.assertGrade(0.55); studio.assertPrivateEnvironment(); assert.equal(ball.visible, true);
  handle.revert(); handle.revert(); studio.assertRestored();
  sameObjects(group.children, [arrayMesh, shared, ball]);
});

test('offline-render refuses cinematic protocol 2 before install and accepts the live protocol 3', async () => {
  const source = readFileSync(new URL('../app/offline-render.js', import.meta.url), 'utf8');
  const begin = source.indexOf('        if (window.__cinelightCap !== '), end = source.indexOf('        const scene = window.__dbg?.scene;', begin);
  assert.ok(begin >= 0 && end > begin);
  const installAt = source.indexOf('cine = mod.installCineLight(', source.indexOf("const mod = await import('./cinelight.js');"));
  assert.ok(installAt > end, 'cap guard must precede the actual install call');
  const required = Number(source.slice(begin, end).match(/__cinelightCap !== (\d+)/)?.[1]);
  const live = await realStudio(reference.cases[0], () => {});
  assert.equal(live.window.__cinelightCap, required, 'producer and consumer protocol must agree');
  assert.equal(required, 3);
  let installs = 0;
  for (const cap of [undefined, 2, 3]) {
    const enter = vm.runInNewContext('(install => {' + source.slice(begin, end) + '\n return install(); })', { window: { __cinelightCap: cap } });
    if (cap !== 3) assert.throws(() => enter(() => { installs++; }), /cinelight protocol v3 required/);
    else enter(() => { installs++; });
  }
  assert.equal(installs, 1, 'a stale leaf must not partially install');
});

await import('./test-luminaire-draw-order.mjs');
