// Copyright (c) Meta Platforms, Inc. and affiliates.

// NS4-HC-01: real lighting, fade and detached compiler; verbatim main consumer
// bodies (AST-selected, including the native frame, venue/readiness, relight,
// compile holds and env tail). Only GL, DOM and task delivery are controlled.
// No browser, pixels or frame-pacing claim. --cpu-probe reports synchronous
// Node/Three build/attach spans, not browser, HTTP-cache or GPU performance.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { registerHooks } from 'node:module';
import { performance as wall } from 'node:perf_hooks';
import { Worker as NodeWorker } from 'node:worker_threads';
import vm from 'node:vm';
import { parse } from '../../tools/render/lib/vendor/acorn/acorn.mjs';

const fixtures = ['snooker_luminaire', 'carom_luminaire', 'joy_lowrect'];
const cpuFixture = process.argv.find((a) => a.startsWith('--cpu-probe='))?.split('=')[1];
assert.ok(process.argv.slice(2).every((a) => a === '--selftest' || a === '--cpu-probe=' + cpuFixture), 'unknown argument');
if (cpuFixture) assert.ok(fixtures.includes(cpuFixture), 'unknown CPU probe fixture');
registerHooks({ resolve(specifier, context, next) {
  return specifier === 'three'
    ? { url: new URL('../vendor/three.module.min.js', import.meta.url).href, shortCircuit: true }
    : next(specifier, context);
} });
const THREE = await import('three');
const detail = await import('../scene/luminaires.js');
const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const originals = { lighting: read('../scene/lightingvisuals.js'), main: read('../app/main.js'), idle: read('../app/idlegate.js'),
  prepare: read('../scene/fixtureprepare.js'), fade: read('../scene/lampfade.js'),
  builder: read('../scene/luminairebuild.js'), worker: read('../scene/luminaireworker.js'), cine: read('../app/cinelight.js'),
  page: read('../../tools/render/lib/lighting-page.mjs'), matrix: read('./lib/lighting-matrix.mjs'),
  capture: read('../../tools/render/lighting-capture.mjs'), render: read('../app/offline-render.js'),
  pendant: read('../scene/pendantfixtures.js') };
let sources = originals;
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
assert.match(originals.main, /const HOLD_CAP_TICKS = 7;/, 'native seven-tick bound changed');
// GH-1000 (review F1): the public snapshot prepends its licence header to
// luminaires.js. The pin covers the labelled body either way, and it is not
// the file's raw hash, which the snapshot's pin-drift check would refuse.
const exportHeader = `// ${['Copyright (c)', 'Meta Platforms, Inc.', 'and affiliates.'].join(' ')}\n\n`;
const geometryBody = (text) => (text.startsWith(exportHeader) ? text.slice(exportHeader.length) : text);
assert.equal(sha('luminaires-geometry-v1\n' + geometryBody(read('../scene/luminaires.js'))),
  '5c150e57e62c78fdbd6899251215e2cdf29c1f56328fea335d331c2ce5d4dee6', 'reviewed geometry changed');

function walk(node, fn) {
  if (!node || typeof node !== 'object') return;
  if (node.type) fn(node);
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) for (const child of value) walk(child, fn);
    else if (value?.type) walk(value, fn);
  }
}
function one(list, predicate, label) {
  const hits = list.filter(predicate); assert.equal(hits.length, 1, 'source anchor: ' + label); return hits[0];
}
function consumerSource(src) {
  const ast = parse(src, { ecmaVersion: 'latest', sourceType: 'module' });
  const text = (node) => src.slice(node.start, node.end);
  const fn = (name) => one(ast.body, (n) => n.type === 'FunctionDeclaration' && n.id.name === name, name);
  const boot = fn('boot').body.body, loop = fn('startLoop').body.body;
  const decl = (body, name) => text(one(body, (n) => n.type === 'VariableDeclaration'
    && n.declarations.some((d) => d.id.name === name), name));
  const assignment = (body, target) => text(one(body, (n) => n.type === 'ExpressionStatement'
    && n.expression.type === 'AssignmentExpression' && text(n.expression.left) === target, target));
  const between = (label) => {
    const a = src.indexOf('// >>> ' + label), b = src.indexOf('// <<< ' + label, a);
    assert.ok(a >= 0 && b > a, label); return src.slice(a, b);
  };
  const nested = []; walk(fn('boot'), (n) => nested.push(n));
  const createApi = text(one(nested, (n) => n.type === 'VariableDeclaration' && n.declarations.length === 1
    && n.declarations[0].id.name === 'api' && /m\.createLighting/.test(text(n)), 'createLighting actual arguments'));
  const testAssign = one(loop, (n) => n.type === 'ExpressionStatement'
    && n.expression.type === 'AssignmentExpression' && text(n.expression.left) === 'window.__test', '__test');
  const ready = text(one(testAssign.expression.right.properties, (n) => n.key.name === 'ready', 'ready getter'));
  const pipelineStart = one(loop, (n) => n.type === 'VariableDeclaration'
    && n.declarations.some((d) => d.id.name === 'maxProgramId'), 'compile pipeline start');
  const prepare = one(loop, (n) => n.type === 'IfStatement' && text(n.test) === 'fixtureStartup', 'prepare binding');
  // Keep #1202's complete compile/stage/quiet pipeline, verbatim. Its real
  // readiness getter and frame consumer must see its warm draws and fences.
  const pipeline = src.slice(pipelineStart.start, prepare.end);
  const bootVars = ['holdLightMs', 'bootVenueOn', 'lightingLanded', 'renderGate', 'venueSettled', 'fixtureStartup'];
  const globals = ['compileHold', 'compileCensus', 'COMPILE_HOLD_CAP_MS', 'COMPILE_PENDING_CAP_MS',
    'STAGE_STUCK_MS', 'stageImpl', 'arrivalDeltaImpl'];
  const loopVars = ['heldFrames', 'renderedFrames', 'fixtureReadyFrame', 'HOLD_CAP_TICKS', 'holdCapped', 'SWITCH_HOLD_CAP_TICKS',
    'switchHolds', 'deliveredWaiters', 'ticks', 'keyWarm', 'keyHandle', 'gate', 'hallKeysAlt', 'hallKeys',
    'last', 'clubHold'];
  const functions = ['warmKeys', 'frame'].map((name) => text(one(loop,
    (n) => n.type === 'FunctionDeclaration' && n.id.name === name, name)));
  return `export function make(deps) {
    const { renderer, scene, camera, composer, cubeCam, cubeRT, gi, shared, lampFade,
      bakeEnvOnce, reportError, m, shadingMod, idleGateNs, venueOn, scripted, budgetMs } = deps;
    const VENUE_GI_WINDOW_MS = budgetMs, VENUE_PROTOCOL = 2, bootQ = new URLSearchParams(location.search);
    const holdLight = false, lampFadeBroken = false, frameTimes = [], renderTimes = [];
    const game = { clock: 0, update() { this.clock += 1; } }, hud = { slowmo: () => 1 }, machine = { emit() {}, on() {} };
    const gpuGate = null, settingsCtx = {};
    let compileAheadImpl = null, censusSite = null, manual = false, liveManual = false, resizeHeld = false, pendingResize = false;
    const resizeLive = () => {};
    ${globals.map((n) => decl(ast.body, n)).join('\n')}
    ${between('env-tail scheduler')}
    ${bootVars.map((n) => decl(boot, n)).join('\n')}
    ${assignment(boot, 'fixtureStartup.ready')}
    ${loopVars.map((n) => decl(loop, n)).join('\n')}
    ${pipeline}
    ${between('env-tail arm wait')}
    ${decl(loop, 'idleGate')}
    ${functions.join('\n')}
    window.__test = { ${ready} };
    requestAnimationFrame(frame);
    return {
      fixtureStartup, compileHold, compileCensus, frame, venueSettled, renderGate, envTail, rebakeEnv,
      idle: () => idleGate?.census() ?? null,
      counts: () => ({ heldFrames, renderedFrames, holdCapped, ticks, gameFrames: game.clock }),
      land: () => { lightingLanded = true; },
      pending: () => { lightingLanded = false; },
      boot(bootFixture) {
        const bootBrightness = 1, bootLook = 'tournament', bootFixtureAuto = false;
        const protocol = { ok: true }, lvStalled = false, degradeVenue = (why) => reportError('degrade: ' + why);
        ${createApi}
        window.dispatchEvent(new CustomEvent('ob:relight'));
        lightingLanded = true;
        return api;
      },
      joinHall() { hallKeys({ join: () => deps.hallJoin(), remove: () => deps.hallRemove() }); },
    };
  }`;
}
function deferred() {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}
async function drain() { for (let i = 0; i < 32; i += 1) await Promise.resolve(); }
const meshes = (group) => { const out = []; group.traverse((o) => { if (o.isMesh) out.push(o); }); return out; };
function geometrySignature(list) {
  return sha(JSON.stringify(list.map((m) => [m.name,
    Object.entries(m.geometry.attributes).map(([name, a]) => [name, a.itemSize, a.normalized,
      sha(new Uint8Array(a.array.buffer, a.array.byteOffset, a.array.byteLength))]),
    m.geometry.index ? sha(new Uint8Array(m.geometry.index.array.buffer)) : null,
    m.position.toArray(), m.quaternion.toArray(), m.scale.toArray(), m.userData,
    m.material.type, m.material.roughness, m.material.metalness, m.material.side,
    m.material.transparent, m.material.opacity, m.material.depthWrite])));
}

async function runtime({ moduleKind = 'real', budget = 15000, table = 'pool_pro_9ft', scripted = false,
  khr = true, cpu = false, bootOverlay = true, venueOn = true, workerMode = 'normal', studioRig = false, pendant = 'real' } = {}) {
  const tasks = new Map(), rafs = new Map(); let taskId = 0, clock = 0;
  const now = () => cpu ? wall.now() : clock;
  const imported = deferred(), importCalls = [], builds = [], relights = [], compiles = [], syncLinks = [], errors = [];
  let overlay = bootOverlay, loop, target = null, targetFace = 0, targetMip = 0, lost = false;
  const window = new EventTarget();
  window.performance = { now };
  window.location = { search: '?' + [scripted ? 'obtool=1' : '', venueOn ? '' : 'venue=off'].filter(Boolean).join('&') };
  window.__rebakeEnv = { tailBakes: 0 };
  const document = { visibilityState: 'visible', documentElement: { hasAttribute: () => false },
    getElementById: (id) => id === 'ob-boot' && overlay ? { classList: { contains: () => false } } : null };
  const camera = new THREE.PerspectiveCamera(); camera.position.y = 0.5;
  const group = new THREE.Group();
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial());
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial());
  const rect = new THREE.RectAreaLight(), fill = new THREE.HemisphereLight();
  group.add(face, hood, rect, fill);
  const room = { lightRefs: { group, lampFace: face, hood, rods: [], fill, rectLights: [rect] }, rectLight: rect };
  const roomSlot = { instance: room }, scene = new THREE.Scene(); scene.add(group);
  if (studioRig) scene.add(new THREE.PointLight()); // the actual cinelight rig requires its point fill
  const legacy = new THREE.LightProbe(); legacy.name = 'obPdtVenueAmbient'; scene.add(legacy);
  const hall = new THREE.Group();
  for (let i = 0; i < 2; i++) { const light = new THREE.SpotLight(); light.layers.set(1); hall.add(light); }
  const shared = { uLightPos: { value: new THREE.Vector3() }, uRoomMax: { value: new THREE.Vector3(4, 3, 4) } };
  const gi = { setFixture() {}, setGain() {}, state: { loadRequested: true, ready: true, applySeq: 1, appliedSeq: 1 } };
  window.__gi = gi;
  const viewTarget = new THREE.WebGLRenderTarget(8, 8), cubeRT = new THREE.WebGLCubeRenderTarget(8, { type: THREE.HalfFloatType });
  const cubeCam = new THREE.CubeCamera(0.02, 40, cubeRT); scene.environment = cubeRT.texture;
  const props = new WeakMap(), programs = new Map();
  const property = (mat) => { if (!props.has(mat)) props.set(mat, { programs: new Map() }); return props.get(mat); };
  const gl = { isContextLost: () => lost,
    SYNC_GPU_COMMANDS_COMPLETE: 1, SYNC_STATUS: 2, SIGNALED: 3, UNSIGNALED: 4,
    fenceSync: () => ({ at: clock }), getSyncParameter: (f) => clock > f.at ? 3 : 4, deleteSync() {} };
  const renderer = {
    info: { programs: [] }, properties: { get: property }, capabilities: { isWebGL2: true },
    extensions: { get: (name) => name === 'KHR_parallel_shader_compile' && !khr ? null : {},
      has: (name) => name !== 'KHR_parallel_shader_compile' || khr },
    coordinateSystem: THREE.WebGLCoordinateSystem, xr: { enabled: false },
    shadowMap: { enabled: false, type: 1 }, clippingPlanes: [], outputColorSpace: 'srgb', toneMapping: 1, toneMappingExposure: 1,
    getContext: () => gl, getRenderTarget: () => target, getActiveCubeFace: () => targetFace, getActiveMipmapLevel: () => targetMip,
    setRenderTarget(t, f = 0, mip = 0) { target = t; targetFace = f; targetMip = mip; },
    compile(objects, cam, sourceScene) { return compile(objects, cam, sourceScene, false); },
    render(objects, cam) { compile(objects, cam, objects, true); },
    readRenderTargetPixels(_rt, _x, _y, _w, _h, data) { data.fill(0.2); },
  };
  function compile(objects, cam, sourceScene, render) {
    const lights = [];
    sourceScene.traverseVisible((o) => { if (o.isLight && o.layers.test(cam.layers)) lights.push(o.type); });
    lights.sort(); const materials = new Set();
    const visit = (o) => {
      if (!o.isMesh || (render && !o.layers.test(cam.layers))) return;
      for (const mat of [].concat(o.material ?? [])) {
        if (render && !mat.visible) continue;
        materials.add(mat);
        const key = [mat.type, mat.transparent, mat.side, mat.customProgramCacheKey(), lights.join(','),
          target?.isWebGLCubeRenderTarget ? 'cube' : 'view', renderer.toneMapping].join('|');
        let p = programs.get(key);
        if (!p) {
          const detailed = o.name.startsWith('obLuminaire');
          p = { id: programs.size, type: mat.type, detailed, ready: !detailed, isReady() { return this.ready; } };
          programs.set(key, p); renderer.info.programs.push(p);
        }
        const mp = property(mat); mp.programs.set(key, p); mp.currentProgram = p;
        if (render && !p.ready) { syncLinks.push({ key, phase: window.__lighting?.state?.().construction.phase }); p.ready = true; }
      }
    };
    if (render) objects.traverseVisible(visit); else objects.traverse(visit);
    const lighting = window.__lighting?.state?.();
    compiles.push({ render, detached: objects.parent === null && objects !== scene, target,
      boundary: loop?.fixtureStartup.done ?? false, detailed: [...materials].some((m) => property(m).currentProgram.detailed),
      fixture: lighting?.fixture, targetFixture: lighting?.targetFixture,
      construction: lighting?.construction ? { ...lighting.construction } : null,
      imports: importCalls.length, builds: builds.length,
      workerStops: workers.map((worker) => worker.stopped) });
    return materials;
  }
  const composer = { readBuffer: viewTarget, render() {
    const old = target; renderer.setRenderTarget(viewTarget);
    try { renderer.render(scene, camera); } finally { renderer.setRenderTarget(old); }
  } };
  const workers = [], terminations = [], transfers = [];
  class VmWorker {
    constructor(url, options) {
      assert.equal(loop.fixtureStartup.done, true, 'worker started before startup boundary');
      assert.equal(options.type, 'module'); assert.ok(url.href.endsWith('/scene/luminaireworker.js'));
      this.stopped = false; workers.push(this);
      const self = { postMessage: (data, transfer = []) => {
        const bytes = transfer.reduce((n, b) => n + b.byteLength, 0);
        const cloned = structuredClone(data, { transfer });
        transfers.push({ buffers: transfer.length, bytes, detached: transfer.every((b) => b.byteLength === 0) });
        if (workerMode === 'protocol') cloned.protocol = 0;
        if (workerMode === 'mismatch') cloned.packet.root.userData.obLuminaire.aperture.w += 1;
        queueMicrotask(() => { if (!this.stopped) this.onmessage?.({ data: cloned }); });
      } };
      this.self = self;
      const ctx = vm.createContext({ self, Set, performance: { now } });
      const dependency = new vm.SyntheticModule(Object.keys(detail), function () {
        for (const [key, value] of Object.entries(detail)) this.setExport(key, value);
      }, { context: ctx });
      const worker = new vm.SourceTextModule(sources.worker, { context: ctx });
      this.ready = worker.link((specifier) => { assert.equal(specifier, './luminaires.js'); return dependency; })
        .then(() => worker.evaluate());
    }
    postMessage(data) {
      if (workerMode === 'stall') return;
      if (workerMode === 'error') { queueMicrotask(() => this.onerror?.({ preventDefault() {} })); return; }
      this.ready.then(() => { if (!this.stopped) this.self.onmessage({ data: structuredClone(data) }); })
        .catch(() => { if (!this.stopped) this.onerror?.({ preventDefault() {} }); });
    }
    terminate() { this.stopped = true; }
  }
  class NativeWorker {
    constructor(url, options) {
      assert.equal(loop.fixtureStartup.done, true); assert.equal(options.type, 'module');
      this.stopped = false; workers.push(this);
      this.native = new NodeWorker(`
        const { parentPort, workerData } = require('node:worker_threads');
        globalThis.self = { postMessage: (data, transfer) => parentPort.postMessage(data, transfer) };
        import(workerData).then(() => parentPort.on('message', data => self.onmessage({ data })));
      `, { eval: true, workerData: url.href });
      this.native.on('message', (data) => this.onmessage?.({ data }));
      this.native.on('error', () => this.onerror?.({ preventDefault() {} }));
      this.native.on('messageerror', () => this.onmessageerror?.());
    }
    postMessage(data) { this.native.postMessage(data); }
    terminate() { this.stopped = true; terminations.push(this.native.terminate()); }
  }
  class MessageChannel {
    constructor() {
      let closed = false;
      this.port1 = { onmessage: null, close() { closed = true; } };
      this.port2 = { close() { closed = true; }, postMessage: () => {
        const id = ++taskId;
        tasks.set(id, { at: clock, fn: () => { if (!closed) this.port1.onmessage?.({ data: 0 }); } });
      } };
    }
  }
  const context = vm.createContext({ window, document, location: window.location, URLSearchParams, Event, CustomEvent, Set, Map, MessageChannel,
    AbortController, URL, Worker: workerMode === 'unavailable' ? undefined : cpu ? NativeWorker : VmWorker,
    queueMicrotask, sessionStorage: { getItem: () => null }, console: { info() {}, warn() {}, error() {} },
    performance: { now },
    setTimeout(fn, delay = 0) { const id = ++taskId; tasks.set(id, { fn, at: clock + delay }); return id; },
    clearTimeout(id) { tasks.delete(id); },
    requestAnimationFrame(fn) { const id = ++taskId; rafs.set(id, fn); return id; },
    cancelAnimationFrame(id) { rafs.delete(id); },
  });
  function synthetic(exports) {
    return new vm.SyntheticModule(Object.keys(exports), function () {
      for (const [name, value] of Object.entries(exports)) this.setExport(name, value);
    }, { context });
  }
  const shadingMod = { VENUE_PROTOCOL: 2, SPIKE_EMITTERS: { count: 1 },
    setEmitters(_shared, positions) { this.SPIKE_EMITTERS.count = positions.length; }, setBallKnee() {} };
  const dependencies = new Map([
    ['three', synthetic(THREE)], ['./room.js', synthetic({ activeRoom: roomSlot, VENUE_PROTOCOL: 2 })],
    ['./shading.js', synthetic(shadingMod)],
    ['./table.js', synthetic({ activeTableId: () => table, specFor: () => ({ kernel: { length: 2.54, width: 1.27 } }) })],
  ]);
  // GH-1204: the pendant and the ring load their own detail leaf. It resolves
  // as in the product: the real module, linked to the same three. `pendant`
  // 'missing' rejects its import; 'held' never settles it.
  let pendantLeaf = null;
  const loadPendantLeaf = () => (pendantLeaf ??= (async () => {
    const m = new vm.SourceTextModule(sources.pendant, { context });
    await m.link((specifier) => {
      assert.equal(specifier, 'three', 'unexpected pendant leaf dependency ' + specifier); return dependencies.get('three');
    });
    await m.evaluate(); return m;
  })());
  const leaf = new vm.SourceTextModule(sources.lighting, { context,
    importModuleDynamically(specifier) {
      importCalls.push({ specifier, boundary: loop.fixtureStartup.done, frame: loop.counts().renderedFrames });
      if (specifier === './pendantfixtures.js') {
        return pendant === 'missing' ? Promise.reject(new Error('planted pendant leaf absence'))
          : pendant === 'held' ? new Promise(() => {}) : loadPendantLeaf();
      }
      return imported.promise;
    },
  });
  await leaf.link((specifier) => {
    assert.notEqual(specifier, './luminaires.js', 'detail module is a startup dependency');
    const found = dependencies.get(specifier); assert.ok(found, 'unexpected dependency ' + specifier); return found;
  });
  await leaf.evaluate();
  const fadeModule = new vm.SourceTextModule(sources.fade, { context });
  await fadeModule.link((specifier) => dependencies.get(specifier)); await fadeModule.evaluate();
  const cineModule = new vm.SourceTextModule(sources.cine, { context });
  await cineModule.link((specifier) => dependencies.get(specifier)); await cineModule.evaluate();
  const idleModule = new vm.SourceTextModule(sources.idle, { context });
  await idleModule.link(() => { throw new Error('unexpected idle gate import'); }); await idleModule.evaluate();
  const pageModule = new vm.SourceTextModule(sources.page, { context });
  await pageModule.link(() => { throw new Error('unexpected capture-page import'); }); await pageModule.evaluate();
  const captureDeps = new Map([
    ['../cdp.mjs', synthetic({ sleep: async () => { await drain(); }, cdpReplyDetail: () => null })],
    ['../../../tools/render/lib/lighting-page.mjs', pageModule],
    ['./lighting-guard.mjs', synthetic({ within: (a, b, e) => Math.abs(a - b) <= e,
      envTailState: () => { throw new Error('unexpected env-tail consumer'); } })],
  ]);
  const matrixModule = new vm.SourceTextModule(sources.matrix, { context });
  await matrixModule.link((specifier) => { const m = captureDeps.get(specifier); assert.ok(m, specifier); return m; });
  await matrixModule.evaluate();
  const captureAst = parse(sources.capture, { ecmaVersion: 'latest', sourceType: 'module' });
  const stableNode = one(captureAst.body, (n) => n.type === 'FunctionDeclaration' && n.id.name === 'waitSettleStable', 'capture stable consumer');
  const stableModule = new vm.SourceTextModule('const SETTLE_SRC = ' + JSON.stringify(pageModule.namespace.SETTLE_SRC)
    + '; const sleep = async () => {}; export ' + sources.capture.slice(stableNode.start, stableNode.end), { context });
  await stableModule.link(() => {}); await stableModule.evaluate();
  const lampFade = fadeModule.namespace.createLampFade({ camera });
  const helper = new vm.SourceTextModule(sources.prepare, { context }); await helper.link(() => {}); await helper.evaluate();
  const buildModule = new vm.SourceTextModule(sources.builder, { context,
    initializeImportMeta(meta) { meta.url = new URL('../scene/luminairebuild.js', import.meta.url).href; },
  });
  const geometry = synthetic({ ...detail, buildLuminaireMeshes() { throw new Error('geometry-built-on-main'); } });
  await buildModule.link((specifier) => { assert.equal(specifier, './luminaires.js'); return geometry; });
  await buildModule.evaluate();
  const mainModule = new vm.SourceTextModule(consumerSource(sources.main), { context,
    importModuleDynamically(specifier) {
      assert.equal(specifier, '../scene/fixtureprepare.js');
      assert.equal(loop.fixtureStartup.done, true, 'compile helper requested before startup boundary'); return helper;
    },
  });
  await mainModule.link(() => {}); await mainModule.evaluate();
  const exported = moduleKind === 'missing' ? {} : { buildLuminaireMeshes(...args) {
    const record = { args, boundary: loop.fixtureStartup.done, studio: window.__cinelight === true }; builds.push(record);
    if (moduleKind === 'throws') throw new Error('planted-builder-error');
    if (moduleKind === 'malformed') return { group: {}, faces: [] };
    record.promise = buildModule.namespace.buildLuminaireMeshes(...args).then((out) => { record.group = out.group; return out; });
    return record.promise;
  } };
  const loaded = synthetic(exported); await loaded.link(() => {}); await loaded.evaluate();
  const bakeEnvOnce = () => {
    const restore = window.__lampfade?.suspendForBake?.();
    try { cubeCam.update(renderer, scene); } finally { restore?.(); }
  };
  loop = mainModule.namespace.make({ renderer, scene, camera, composer, cubeCam, cubeRT, gi, shared, lampFade,
    bakeEnvOnce, reportError: (error) => errors.push(error), m: leaf.namespace, shadingMod,
    idleGateNs: idleModule.namespace, venueOn, scripted, budgetMs: budget,
    hallJoin: () => scene.add(hall), hallRemove: () => scene.remove(hall) });
  window.addEventListener('ob:relight', () => relights.push(window.__lighting?.state?.()?.construction?.phase));
  if (!scripted) loop.joinHall();
  const tasksAt = async (at) => {
    assert.ok(at >= clock, 'clock reversal'); let count = 0;
    while (true) {
      const due = [...tasks.entries()].filter(([, t]) => t.at <= at).sort((a, b) => a[1].at - b[1].at)[0];
      if (!due) break;
      assert.ok(++count < 10000, 'virtual timer loop');
      const [id, t] = due; tasks.delete(id); clock = t.at; t.fn(); await drain();
    }
    clock = at; await drain();
  };
  const tick = async () => {
    await tasksAt(clock + 16);
    const due = [...rafs.entries()];
    for (const [id, fn] of due) if (rafs.delete(id)) { fn(clock); await drain(); }
  };
  const openBoundary = async () => {
    for (let n = 0; n < 240 && !window.__test.ready; n++) await tick();
    assert.equal(window.__test.ready, true, 'main readiness blocked by optional construction');
    overlay = false;
    for (let n = 0; n < 240 && !loop.fixtureStartup.done; n++) await tick();
    assert.equal(loop.fixtureStartup.done, true, 'product startup boundary did not release');
  };
  const lights = () => group.children.filter((o) => o.isLight).map((o) => ({ id: o.id,
    position: o.position.toArray(), quaternion: o.quaternion.toArray(), color: o.color.toArray(),
    intensity: o.intensity, width: o.width, height: o.height }));
  const link = async (filter = () => true) => {
    for (const p of programs.values()) if (filter(p)) p.ready = true;
    await tasksAt(clock + 10); await drain();
  };
  const captureClient = { send: async () => {}, eval: async (expr) => {
    if (expr === pageModule.namespace.SETTLE_SRC) return vm.runInContext(expr, context);
    if (expr === pageModule.namespace.SNK_OCCL_FLUSH_SRC) return { seam: 'unit', pending: 0 };
    if (expr.includes('document.readyState') || expr.includes('localStorage.clear()')
      || expr.includes('activeTableId()') || expr.includes('changeEquipment(')) return true;
    if (expr === 'window.__test?.ready === true') return window.__test.ready;
    throw new Error('unexpected capture read after refusal: ' + expr.slice(0, 100));
  } };
  return { boot: (fixture = 'snooker_luminaire') => loop.boot(fixture), window, room, roomSlot, scene, gi, loop, camera, workers, transfers,
    tasks, tasksAt, tick, openBoundary, importCalls, builds, lights, relights, renderer, compiles, syncLinks, errors,
    time: () => clock, removeOverlay: () => { overlay = false; }, link,
    loseContext: () => { lost = true; }, programs,
    openStudio: () => cineModule.namespace.installCineLight({ scene, renderer, camera, cubeCam }),
    settle: () => vm.runInContext(pageModule.namespace.SETTLE_SRC, context),
    waitCapture: (evaluate, tries = 8) => matrixModule.namespace.waitSettled({ eval: evaluate }, tries),
    bootCapture: () => matrixModule.namespace.bootCell(captureClient, 'http://unit.invalid',
      { table: 'pool_pro_9ft', fixture: 'snooker_luminaire', b: 1 }),
    switchCapture: () => matrixModule.namespace.switchTable(captureClient, 'pool_pro_9ft'),
    waitStableCapture: (evaluate, tries = 8) => stableModule.namespace.waitSettleStable({ eval: evaluate }, { tries, need: 4 }),
    measure: () => vm.runInContext(matrixModule.namespace.MEASURE_SRC({ cam: 'player', png: false }), context,
      { importModuleDynamically: (specifier) => {
        const m = dependencies.get(specifier === './scene/table.js' ? './table.js'
          : specifier === './scene/room.js' ? './room.js' : specifier);
        assert.ok(m, specifier); return m;
      } }),
    joinedWorkers: () => Promise.all(terminations),
    resolve: async () => { imported.resolve(loaded); await drain(); },
    reject: async () => { imported.reject(new Error('planted import rejection')); await drain(); } };
}

if (cpuFixture) {
  const r = await runtime({ cpu: true }); const api = r.boot(cpuFixture);
  await r.openBoundary(); await r.resolve(); await r.builds[0].promise; await drain(); await r.link();
  assert.equal(api.state().construction.phase, 'ready'); const cold = api.state().construction;
  api.apply('canopy_panel', 1); api.apply(cpuFixture, 1); await drain();
  await r.builds[1].promise; await drain(); await r.link();
  assert.equal(api.state().construction.phase, 'ready'); const warm = api.state().construction;
  await r.joinedWorkers();
  console.log(JSON.stringify({ scope: 'Node/Three main-thread worker request and buffer restoration; fresh worker for each build; no HTTP, GPU or browser timing',
    fixture: cpuFixture, cold, warm, syncLinks: r.syncLinks, errors: r.errors }));
} else {
  let passed = 0;
  const checks = new Map();
  async function check(name, fn) {
    checks.set(name, fn);
    try { await fn(); } catch (error) { throw new Error(String(error.message).slice(0, 512)); }
    passed++; console.log('OK', name);
  }
  const assertClean = (r) => { assert.deepEqual(r.errors, [], 'consumer error'); assert.deepEqual(r.syncLinks, [], 'synchronous render link'); };
  // Never pass a live Three graph to the assertion formatter: parents and
  // resources have cycles. IDs retain the identity/order check with bounded output.
  const sameObjects = (actual, expected, label = 'fixture identity/order') => {
    const a = Array.from(actual ?? [], (o) => o.id), b = Array.from(expected ?? [], (o) => o.id);
    assert.ok(actual != null && expected != null && a.length === b.length && a.every((id, i) => id === b[i]),
      `${label}: actual ${JSON.stringify(a)}, expected ${JSON.stringify(b)}`.slice(0, 512));
  };
  const first = 'exact geometry, light identity and post-boundary compile: snooker_luminaire';
  for (const fixture of fixtures) {
    await check('exact geometry, light identity and post-boundary compile: ' + fixture, async () => {
      const r = await runtime(); const api = r.boot(fixture);
      assert.equal(api.state().venue.on, true); assert.equal(api.state().venue.derivable, true);
      assert.equal(api.state().construction.pending, true, 'queued construction must be disclosed');
      const current = api.fixtureMeshes(), lightState = r.lights(), lightRefs = r.room.lightRefs.rectLights;
      let disposed = 0; for (const m of current) m.geometry.addEventListener('dispose', () => { disposed++; });
      await r.resolve(); await r.tasksAt(120);
      assert.equal(r.importCalls.length, 0, 'timer delivered module request before first frame');
      assert.equal(r.builds.length, 0, 'construction before first frame');
      await r.openBoundary();
      assert.equal(r.importCalls.length, 1); assert.equal(r.importCalls[0].boundary, true);
      assert.equal(r.builds.length, 1); assert.equal(r.builds[0].boundary, true);
      assert.ok(r.workers.every((w) => w.stopped), 'completed worker was not retired');
      assert.ok(r.transfers.length === 1 && r.transfers[0].bytes > 0 && r.transfers[0].detached, 'geometry buffers were not transferred');
      assert.equal(api.state().construction.phase, 'compiling', 'attached before compiler completed');
      sameObjects(api.fixtureMeshes(), current); assert.equal(disposed, 0);
      const held = r.loop.compileHold.heldTotal, frames = r.loop.counts().renderedFrames;
      for (let i = 0; i < 5; i++) await r.tick();
      assert.equal(r.loop.compileHold.heldTotal, held, 'detached compile added a render hold');
      assert.ok(r.loop.counts().renderedFrames > frames, 'play stopped during detached compile');
      assert.equal(r.window.__test.ready, true, 'detached compile held readiness');
      const relit = r.relights.length;
      await r.link(); assert.equal(api.state().construction.phase, 'ready');
      assert.equal(r.relights.length, relit, 'the luminaire attach announced furniture on the rig wire');
      const expected = detail.buildLuminaireMeshes(fixture, api.profile(fixture, 1, 'tournament').emitters[0], 2.45);
      assert.equal(geometrySignature(api.fixtureMeshes()), geometrySignature(meshes(expected.group)), 'geometry changed');
      assert.deepEqual(r.lights(), lightState, 'emitter values changed');
      assert.ok(r.room.lightRefs.rectLights === lightRefs, 'light reference array changed');
      assert.equal(disposed, current.length, 'old fixture was not disposed');
      assert.equal(api.state().construction.pending, false); assert.equal(api.state().venue.rebakeQueued, true);
      assert.equal(r.loop.compileHold.pending, 0, 'the attach added a compile hold');
      await r.tick(); await r.tasksAt(r.time() + 130);
      r.window.__lampfade.force(0.5); await r.tick();
      r.camera.layers.enable(1); await r.tick();
      assertClean(r);
    });
  }
  await check('native idle gate remains active around delayed construction', async () => {
    const r = await runtime(); const api = r.boot(); await r.openBoundary();
    assert.equal(api.state().construction.phase, 'loading');
    assert.ok(r.loop.idle(), 'native idle gate absent');
    await r.tasksAt(r.time() + 6000);
    for (let i = 0; i < 30; i++) await r.tick();
    const before = r.loop.idle();
    assert.equal(before.error, null, 'idle gate entered its fallback');
    assert.equal(before.armed, true, 'idle gate did not arm after the native boot tail');
    assert.ok(before.skipped > 0, 'delayed construction disabled idle rendering');
    assert.equal(r.window.__test.ready, true);
    await r.resolve(); await r.link();
    assert.equal(api.state().construction.phase, 'ready');
    await r.tasksAt(r.time() + 3000);
    for (let i = 0; i < 30; i++) await r.tick();
    const after = r.loop.idle();
    assert.equal(after.error, null, 'attachment broke the idle gate');
    assert.ok(after.skipped > before.skipped, 'idle rendering did not resume after attachment');
    assert.equal(r.window.__test.ready, true);
    assertClean(r);
  });
  await check('staged compile keeps construction owned by the installed fixture', async () => {
    const r = await runtime(); const api = r.boot();
    await r.openBoundary(); await r.resolve(); await r.link();
    const generation = api.state().construction.generation, count = r.compiles.length;
    api.apply('perimeter_ring', 1);
    const waiting = api.state();
    assert.equal(waiting.fixture, 'snooker_luminaire');
    assert.equal(waiting.targetFixture, 'perimeter_ring');
    assert.equal(waiting.emitters, 1, 'pending target changed installed emitter count');
    assert.equal(waiting.clearanceY, 1.15, 'pending target changed installed clearance');
    await drain();
    const transient = r.compiles.slice(count).filter((c) => !c.render && c.fixture === 'perimeter_ring'
      && c.construction?.fixture === 'snooker_luminaire');
    assert.ok(transient.length > 0, 'temporary compile must retain the old construction state');
    for (const c of transient) assert.equal(c.construction.generation, generation, 'temporary compile cancelled construction');
    assert.equal(api.state().fixture, 'perimeter_ring');
    assert.equal(api.state().emitters, 4);
    assert.equal(api.state().clearanceY, 45 * 0.0254);
    assert.equal(api.state().construction.phase, 'native');
    const before = r.builds.length;
    api.apply('snooker_luminaire', 1);
    assert.equal(api.state().fixture, 'perimeter_ring');
    assert.equal(api.state().targetFixture, 'snooker_luminaire');
    await drain(); await r.link();
    assert.equal(r.builds.length, before + 1, 'only the fresh real commit builds the selected fixture');
    assert.equal(api.state().construction.phase, 'ready');
    assertClean(r);

    // The public generation is a creation-time snapshot. Exercise an owned,
    // pending worker as well: temporary apply/revert must not abort its work.
    const pending = await runtime({ workerMode: 'stall' }); const active = pending.boot();
    await pending.openBoundary(); await pending.resolve();
    assert.equal(active.state().construction.phase, 'building');
    assert.equal(pending.workers.length, 1);
    assert.equal(pending.workers[0].stopped, false);
    const compileStart = pending.compiles.length;
    active.apply('perimeter_ring', 1); await drain();
    const pendingTransient = pending.compiles.slice(compileStart).filter((c) => !c.render
      && c.fixture === 'perimeter_ring' && c.construction?.fixture === 'snooker_luminaire');
    assert.ok(pendingTransient.length > 0, 'temporary compile must observe the pending worker');
    for (const c of pendingTransient) {
      assert.equal(c.workerStops.length, 1, 'temporary compile changed the worker set');
      assert.equal(c.workerStops[0], false, 'temporary compile cancelled construction');
    }
    assert.equal(active.state().fixture, 'perimeter_ring');
    assert.equal(active.state().construction.phase, 'native');
    assert.equal(pending.workers[0].stopped, true, 'real commit did not retire the old worker');
    assertClean(pending);
  });
  await check('a pending rig stage fences an older import completion', async () => {
    const r = await runtime(); const api = r.boot(); await r.openBoundary();
    assert.equal(api.state().construction.phase, 'loading');
    // Hold the real stage's captured programs unlinked until the old import
    // resolves. Already-linked fake programs otherwise let the real commit's
    // generation guard retire that import before the stage fence is exercised.
    const compile = r.renderer.compile;
    r.renderer.compile = (...args) => {
      const materials = compile(...args);
      for (const material of materials) r.renderer.properties.get(material).currentProgram.ready = false;
      return materials;
    };
    api.apply('carom_luminaire', 1);
    assert.equal(api.state().fixture, 'snooker_luminaire');
    await drain();
    assert.ok(api.state().staging.pending > 0, 'rig stage must still be waiting for its programs');
    await r.resolve();
    assert.equal(r.builds.length, 0, 'old import built ahead of the pending rig stage');
    assert.equal(api.state().construction.phase, 'parked');
    r.renderer.compile = compile;
    await r.link(); await r.link();
    assert.deepEqual(r.builds.map((b) => b.args[0]), ['carom_luminaire'], 'old import built ahead of the pending rig stage');
    assert.equal(api.state().fixture, 'carom_luminaire');
    assert.equal(api.state().construction.phase, 'ready');
    assertClean(r);
  });
  for (const reopen of [false, true]) await check('studio close drains staged rig before construction, reopen=' + reopen, async () => {
    const r = await runtime({ studioRig: true }); const api = r.boot(); await r.openBoundary();
    const environment = r.scene.environment;
    let studio = r.openStudio();
    api.apply('carom_luminaire', 1); await drain(); await r.resolve();
    assert.equal(r.builds.length, 0);
    assert.ok(api.state().staging.parked > 0, 'the staged follow-up must park inside the real studio');
    assert.equal(api.state().construction.phase, 'parked');
    studio.revert();
    assert.ok(r.scene.environment === environment, 'studio restoration must precede either resume');
    if (reopen) {
      studio = r.openStudio(); await drain();
      assert.equal(r.builds.length, 0, 'construction resumed inside the second studio');
      studio.revert();
    }
    await drain(); await r.link();
    assert.deepEqual(r.builds.map((b) => b.args[0]), ['carom_luminaire'], 'studio close resumed obsolete construction before the rig');
    assert.ok(r.builds.every((b) => b.studio === false));
    assert.equal(api.state().staging.pending, 0);
    assert.equal(api.state().construction.phase, 'ready');
    assertClean(r);
  });
  await check('delayed module does not hold venue, env tail or overlay release', async () => {
    for (const table of ['pool_pro_9ft', 'pool_pro_9ft_metal_rim']) {
      const r = await runtime({ table }); const api = r.boot(); await r.openBoundary();
      assert.equal(api.state().venue.on, true); assert.equal(api.state().venue.derivable, true);
      if (table.includes('metal')) assert.equal(api.state().venue.derived, true, 'real venue capture was not exercised');
      assert.equal(r.loop.envTail.bootDone(), true); assert.equal(r.window.__test.ready, true);
      assert.equal(api.state().construction.phase, 'loading'); assert.equal(r.builds.length, 0);
      assert.equal(api.state().venue.pending, false, 'construction coupled to venue');
      await r.tasksAt(r.time() + 4000); await r.tick();
      assert.equal(r.window.__test.ready, true); assert.equal(r.loop.compileHold.pending, 0);
      assertClean(r);
    }
  });
  await check('overlay, actual render gate and compile hold independently fence the signal', async () => {
    // Venue-off is a real boot mode: its settled predicate is already true.
    // This isolates the native gate; venue-on coverage is exercised above.
    const r = await runtime({ venueOn: false }); r.boot(); await r.resolve();
    for (let i = 0; i < 15; i++) await r.tick();
    assert.equal(r.window.__test.ready, true);
    for (let i = 0; i < 4; i++) await r.tick();
    assert.equal(r.importCalls.length, 0, 'overlay did not fence request');
    r.removeOverlay(); r.loop.pending();
    for (let i = 0; i < 10; i++) await r.tick();
    assert.equal(r.loop.counts().holdCapped, true); assert.equal(r.importCalls.length, 0, 'capped native hold released construction');
    r.loop.land(); r.loop.compileHold.pending = 1;
    for (let i = 0; i < 100; i++) await r.tick();
    assert.equal(r.loop.compileHold.capped, true); assert.equal(r.importCalls.length, 0, 'capped compile hold released construction');
    r.loop.compileHold.pending = 0; await r.tick();
    assert.equal(r.importCalls.length, 0, 'the first uncovered startup frame did not get a presentation turn');
    await r.tick(); assert.equal(r.importCalls.length, 1);
  });
  await check('warm delivery still waits for an earlier delivered frame without an overlay', async () => {
    const r = await runtime({ scripted: true, bootOverlay: false }); r.boot(); await r.resolve();
    await r.tasksAt(150); assert.equal(r.importCalls.length, 0);
    await r.tick(); assert.equal(r.loop.counts().renderedFrames, 1); assert.equal(r.importCalls.length, 0);
    await r.openBoundary(); assert.equal(r.importCalls[0].boundary, true);
  });
  await check('other fixtures never request the detail module', async () => {
    for (const fixture of ['canopy_panel', 'pdt_studio']) {
      const r = await runtime(); const api = r.boot(fixture); await r.openBoundary();
      assert.equal(r.importCalls.length, 0); assert.equal(r.builds.length, 0); assert.equal(api.state().construction.phase, 'native');
    }
  });
  await check('pendant fixtures take only their own detail leaf, never the luminaire module', async () => {
    // GH-1204: pendant_bar and perimeter_ring hold the initial bake until their
    // own detail leaf resolves; the luminaire construction stays native for them.
    for (const fixture of ['pendant_bar', 'perimeter_ring']) {
      const r = await runtime(); const api = r.boot(fixture); await r.openBoundary();
      await r.tasksAt(r.time() + 4000); await r.tick();
      assert.deepEqual(r.importCalls.map((c) => c.specifier), ['./pendantfixtures.js'], 'the pendant detail leaf must be the only import');
      assert.equal(r.builds.length, 0, 'a pendant fixture built luminaire geometry');
      assert.equal(api.state().construction.phase, 'native', 'a pendant fixture queued luminaire construction');
      const d = api.fixtureConstruction();
      assert.deepEqual([d.fixture, d.phase, d.pending, d.reason], [fixture, 'ready', false, null],
        'the pendant detail did not reach its normal terminal phase');
      assertClean(r);
    }
  });
  const seamCheck = 'the boot pendant detail announces once, before the startup signal; a ring detail after it compiles through the seam and announces nothing';
  await check(seamCheck, async () => {
    // The boot detail installs inside readiness, so it cannot wait for the seam
    // (the seam refuses until the signal, and the signal waits for readiness).
    const r = await runtime(); const api = r.boot('pendant_bar'); const seen = [];
    r.window.addEventListener('ob:relight', () => seen.push([r.loop.fixtureStartup.done, api.fixtureConstruction().fixture]));
    await r.openBoundary();
    assert.deepEqual(seen, [[false, 'pendant_bar']], 'the boot detail must announce once, before the startup signal');
    assert.equal(api.fixtureConstruction().phase, 'ready');
    // Hold main's seam after its detached compile: the install must wait for its answer.
    const prepare = r.loop.fixtureStartup.prepare, held = deferred(), before = r.compiles.length;
    r.loop.fixtureStartup.prepare = async (group, alive) => { const receipt = await prepare(group, alive); await held.promise; return receipt; };
    api.apply('perimeter_ring', 1); await drain();
    for (let n = 0; n < 60 && api.fixtureConstruction().phase !== 'compiling'; n++) await r.tick();
    assert.equal(api.fixtureConstruction().phase, 'compiling', 'the ring detail did not wait for its compile');
    assert.ok(r.compiles.slice(before).some((c) => c.detached && c.boundary && c.fixture === 'perimeter_ring'),
      'the ring detail was not compiled through the seam');
    for (let i = 0; i < 3; i++) await r.tick();
    assert.equal(api.fixtureConstruction().phase, 'compiling', 'the ring detail installed before its compile settled');
    held.resolve();
    for (let n = 0; n < 60 && api.fixtureConstruction().phase !== 'ready'; n++) await r.tick();
    const d = api.fixtureConstruction();
    assert.deepEqual([d.fixture, d.phase, d.pending, d.reason], ['perimeter_ring', 'ready', false, null],
      'the ring detail did not install after its compile');
    assert.deepEqual(seen.slice(1), [[true, 'perimeter_ring']], "after the signal only main's staged announcement");
    assertClean(r);
  });
  await check('switch before boundary avoids the fetch', async () => {
    const r = await runtime(); const api = r.boot(); api.apply('canopy_panel', 1); await r.openBoundary();
    assert.equal(r.importCalls.length, 0); assert.ok(api.fixtureMeshes() === null, 'native fixture must have no detailed meshes');
  });
  await check('switch during import suppresses obsolete construction', async () => {
    const r = await runtime(); const api = r.boot(); await r.openBoundary(); api.apply('canopy_panel', 1); await r.resolve();
    assert.equal(r.builds.length, 0); assert.ok(api.fixtureMeshes() === null, 'native fixture must have no detailed meshes'); assert.equal(api.state().construction.phase, 'native');
  });
  await check('ABA switch, shared import, latest generation only', async () => {
    const r = await runtime(); const api = r.boot(); await r.openBoundary();
    api.apply('carom_luminaire', 1); await drain(); api.apply('snooker_luminaire', 1); await drain();
    await r.resolve(); await r.link();
    assert.equal(r.importCalls.length, 1); assert.equal(r.builds.length, 1); assert.equal(r.builds[0].args[0], 'snooker_luminaire');
    assert.equal(api.state().construction.phase, 'ready');
  });
  await check('warm module rebuild still waits for linked variants', async () => {
    const r = await runtime(); const api = r.boot(); await r.openBoundary(); await r.resolve(); await r.link();
    for (const p of r.programs.values()) if (p.detailed) p.ready = false;
    api.apply('canopy_panel', 1); api.apply('snooker_luminaire', 1);
    assert.equal(r.builds.length, 1); await drain();
    assert.equal(r.builds.length, 2); assert.equal(r.importCalls.length, 1);
    assert.equal(api.state().construction.moduleCache, 'warm'); assert.equal(api.state().construction.phase, 'compiling');
    await r.link(); assert.equal(api.state().construction.phase, 'ready');
  });
  await check('brightness/look at attachment, after delayed compilation', async () => {
    const r = await runtime(); const api = r.boot(); await r.openBoundary(); await r.resolve();
    api.apply('snooker_luminaire', 0.4); api.regrade('default'); const lights = r.lights(); await r.link();
    const face = api.fixtureMeshes().find((m) => m.name === 'obLuminaire-diffuser');
    assert.deepEqual(face.material.color.toArray(), Array.from(api.profile('snooker_luminaire', 0.4, 'default').face));
    assert.deepEqual(r.lights(), lights);
  });
  await check('studio parks construction and attachment', async () => {
    const r = await runtime(); const api = r.boot(); await r.openBoundary();
    r.window.__cinelight = true; r.window.dispatchEvent(new CustomEvent('ob:cinelight')); await r.resolve();
    assert.equal(r.builds.length, 0); assert.equal(api.state().construction.phase, 'parked');
    r.window.__cinelight = false; r.window.dispatchEvent(new CustomEvent('ob:cinelight')); await drain();
    assert.equal(r.builds.length, 1); assert.equal(r.builds[0].studio, false);
    r.window.__cinelight = true; r.window.dispatchEvent(new CustomEvent('ob:cinelight')); await r.link();
    assert.equal(api.state().construction.phase, 'parked');
    assert.ok(api.fixtureMeshes().every((m) => !m.name.startsWith('obLuminaire')));
    api.apply('snooker_luminaire', 0.6);
    r.window.__cinelight = false; r.window.dispatchEvent(new CustomEvent('ob:cinelight')); await drain();
    assert.equal(api.state().construction.phase, 'ready');
    const face = api.fixtureMeshes().find((m) => m.name === 'obLuminaire-diffuser');
    assert.deepEqual(face.material.color.toArray(), Array.from(api.profile('snooker_luminaire', 0.6, 'tournament').face));
  });
  await check('an offline render parks construction and env re-bakes until it ends', async () => {
    // GH-1000 (review F2): renderTimeline's try opens by firing a queued env
    // re-bake and raising the flag, before manual mode and the first frame (its
    // setup awaits come earlier); its finally releases the flag after the
    // cinelight revert and before manual mode ends. A non-studio export must
    // not attach a pending construction or re-bake the shared environment
    // until then.
    const render = sources.render;
    const at = (text, from = 0) => {
      const i = render.indexOf(text, from);
      assert.ok(i >= 0 && render.indexOf(text, i + 1) < 0, 'offline-render anchor: ' + text); return i;
    };
    const raise = at('window.__lighting?.flushRebake?.(); window.__offlineRender = true; window.__test.setManual(true);');
    const release = at("finally { window.__offlineRender = false; window.dispatchEvent(new Event('ob:offline-render')); }");
    const opened = render.lastIndexOf('  try {', raise);
    assert.ok(at('async function renderTimeline(') < opened && !render.slice(opened, raise).includes('await'), 'the try opens with the flush and the raise');
    assert.ok(at('try { cine?.revert(); } catch (e) {') < release && release < render.indexOf('    window.__test.setManual(false);', release),
      'released after the revert, before manual mode ends');
    assert.ok(sources.lighting.includes('if (rigWindowOpen() || offlineRenderOpen()) { // C2-FIX1 A: no capture inside the studio window'),
      'the venue capture does not park inside an offline render'); // read, not run: the harness table starts no capture after the attach
    const r = await runtime(); const api = r.boot(); await r.openBoundary();
    r.window.__offlineRender = true; await r.resolve();
    assert.equal(r.builds.length, 0, 'construction built inside an offline render'); assert.equal(api.state().construction.phase, 'parked');
    r.window.__offlineRender = false; r.window.dispatchEvent(new Event('ob:offline-render')); await drain();
    assert.equal(r.builds.length, 1, 'construction did not resume after the offline render');
    r.window.__offlineRender = true; await r.link();
    assert.equal(api.state().construction.phase, 'parked', 'construction attached inside an offline render');
    assert.ok(api.fixtureMeshes().every((m) => !m.name.startsWith('obLuminaire')));
    r.window.__offlineRender = false; r.window.dispatchEvent(new Event('ob:offline-render')); await drain(); await r.link();
    assert.equal(api.state().construction.phase, 'ready'); assert.equal(r.builds.length, 1);
    assert.equal(api.state().venue.rebakeQueued, true);
    const baked = api.state().venue.lastBakeAt;
    r.window.__offlineRender = true; await r.tick(); await r.tasksAt(r.time() + 400); // a frame too, under the flag
    assert.equal(api.state().venue.lastBakeAt, baked, 'an environment re-bake fired inside an offline render');
    assert.equal(api.state().venue.rebakeDeferred, true);
    r.window.__offlineRender = false; r.window.dispatchEvent(new Event('ob:offline-render')); await r.tasksAt(r.time() + 130);
    assert.ok(api.state().venue.lastBakeAt > baked, 'the deferred re-bake did not fire after the offline render');
    assertClean(r);
  });
  await check('a compile an offline render refused resumes, even when the render ends before the refusal lands', async () => {
    // GH-1000 (review round 2): the render ends between the compile's refusal and the leaf's catch. The release moves the
    // construction epoch, so the catch parks and retries instead of keeping the legacy fixture for the session.
    const r = await runtime(); const api = r.boot(); await r.openBoundary();
    const startup = r.loop.fixtureStartup, prepare = startup.prepare; let refused = 0;
    startup.prepare = (group, alive) => prepare(group, alive).catch((error) => {
      if (refused++ === 0) { r.window.__offlineRender = false; r.window.dispatchEvent(new Event('ob:offline-render')); }
      throw error;
    });
    await r.resolve(); assert.equal(api.state().construction.phase, 'compiling');
    r.window.__offlineRender = true; await r.tasksAt(r.time() + 20); await drain();
    assert.equal(refused, 1, 'the offline render did not refuse the compile');
    assert.notEqual(api.state().construction.phase, 'fallback', 'an interrupted compile fell back after the offline render');
    await drain(); await r.link();
    assert.equal(api.state().construction.phase, 'ready');
    assert.equal(r.builds.length, 1, 'the retry rebuilt geometry instead of preparing the detached group');
    assertClean(r);
  });
  await check('real studio mutations park linking and resume after restoration', async () => {
    const r = await runtime({ studioRig: true }); const api = r.boot();
    await r.openBoundary(); await r.resolve();
    const current = api.fixtureMeshes(), group = r.builds[0].group;
    const environment = r.scene.environment, roots = [...r.scene.children], lightState = r.lights();
    const exposure = r.renderer.toneMappingExposure;
    let closingBeforeRestore = 0;
    r.window.addEventListener('ob:cinelight', () => {
      if (r.window.__cinelight !== false) return;
      closingBeforeRestore++;
      assert.ok(r.scene.environment !== environment, 'the actual close event precedes env restoration');
      assert.ok(r.scene.children.length > roots.length, 'the actual close event precedes rim removal');
      sameObjects(api.fixtureMeshes(), current, 'attachment ran inside the studio restore');
    });
    const studio = r.openStudio();
    assert.equal(r.window.__cinelight, true);
    assert.ok(r.scene.environment !== environment, 'real cinelight must swap the environment');
    assert.equal(r.scene.children.length, roots.length + 2, 'real cinelight must add both rim lights');
    await r.link();
    assert.equal(api.state().construction.phase, 'parked', 'studio interruption became permanent fallback');
    sameObjects(api.fixtureMeshes(), current);
    await r.tasksAt(r.time() + 6000); // a parked export outlasts a compile attempt, without a render hold
    assert.equal(api.state().construction.phase, 'parked');
    studio.revert();
    assert.equal(closingBeforeRestore, 1);
    assert.ok(r.scene.environment === environment, 'studio environment identity changed');
    sameObjects(r.scene.children, roots, 'scene root identity/order');
    assert.equal(r.renderer.toneMappingExposure, exposure); assert.deepEqual(r.lights(), lightState);
    await drain(); await r.link();
    assert.equal(api.state().construction.phase, 'ready', 'restored gameplay never regained the detailed fixture');
    assert.equal(r.builds.length, 1, 'studio resume rebuilt geometry instead of preparing the detached group');
    assert.ok(group.parent); assert.equal(api.state().construction.pending, false);
    assert.equal(r.loop.compileHold.pending, 0); assertClean(r);
  });
  await check('capture settlement waits for construction without holding native ready', async () => {
    const r = await runtime(); const api = r.boot(); await r.openBoundary();
    assert.equal(r.window.__test.ready, true);
    assert.equal(api.state().construction.phase, 'loading');
    assert.equal(r.settle().settled, false, 'capture accepted an unfinished luminaire import');
    await r.resolve(); assert.equal(api.state().construction.phase, 'compiling');
    assert.equal(r.settle().settled, false, 'capture accepted an unlinked luminaire');
    await r.link();
    for (let i = 0; i < 100 && !r.settle().settled; i++) await r.tick();
    const state = r.settle(); assert.equal(state.settled, true, 'completed construction never settled');
    assert.equal(state.construction.phase, 'ready'); assert.equal(state.construction.pending, false);
    assert.equal(state.construction.fixture, api.state().fixture);
    assert.equal(state.construction.generation, api.state().construction.generation);
  });
  await check('capture fallback is a named refusal, not a settled fixture', async () => {
    const r = await runtime({ moduleKind: 'missing' }); const api = r.boot(); await r.openBoundary(); await r.resolve();
    assert.equal(r.window.__test.ready, true); assert.equal(api.state().construction.reason, 'missing-export');
    const state = r.settle(); assert.equal(state.settled, false, 'fallback was accepted as captured geometry');
    assert.match(state.constructionError, /snooker_luminaire.*fallback.*missing-export/);
    let calls = 0;
    const stopped = await r.waitCapture(async () => { calls++; return state; });
    assert.equal(calls, 1, 'matrix waited out a terminal construction failure');
    assert.equal(stopped.settled, false); assert.equal(stopped.constructionError, state.constructionError);
    calls = 0;
    const stable = await r.waitStableCapture(async () => { calls++; return state; });
    assert.equal(calls, 1, 'capture driver waited out a terminal construction failure');
    assert.equal(stable.stable, false); assert.equal(stable.state.constructionError, state.constructionError);
    const boot = await r.bootCapture(); assert.equal(boot.ok, false); assert.equal(boot.light, null);
    assert.ok(boot.mismatch.includes(state.constructionError), 'boot did not name the product refusal');
    const switched = await r.switchCapture(); assert.equal(switched.failed, true); assert.equal(switched.light, null);
    assert.equal(switched.why, state.constructionError, 'table switch did not name the product refusal');
  });
  await check('capture refuses a failed pendant detail by name, and waits for a pending one', async () => {
    // GH-1204: the pendant and the ring keep their own detail census; the
    // luminaire census reads native for them whatever their detail does.
    const r = await runtime({ pendant: 'missing' }); const api = r.boot('pendant_bar'); await r.openBoundary();
    await r.tasksAt(r.time() + 4000); await r.tick();
    const d = api.fixtureConstruction();
    assert.deepEqual([d.fixture, d.phase, d.pending, d.reason], ['pendant_bar', 'unavailable', false, 'geometry-load-or-build']);
    const state = r.settle(); assert.equal(state.settled, false, 'a failed pendant detail was accepted as captured geometry');
    assert.match(state.constructionError ?? '', /pendant_bar: detail unavailable: geometry-load-or-build/, 'the failed pendant detail is not a named refusal');
    let calls = 0;
    const stopped = await r.waitCapture(async () => { calls++; return state; });
    assert.equal(calls, 1, 'matrix waited out a failed pendant detail'); assert.equal(stopped.constructionError, state.constructionError);
    calls = 0;
    const stable = await r.waitStableCapture(async () => { calls++; return state; });
    assert.equal(calls, 1, 'capture driver waited out a failed pendant detail'); assert.equal(stable.state.constructionError, state.constructionError);
    const boot = await r.bootCapture(); assert.equal(boot.ok, false); assert.equal(boot.light, null);
    assert.ok(boot.mismatch.includes(state.constructionError), 'boot did not name the failed pendant detail');
    const switched = await r.switchCapture(); assert.equal(switched.failed, true); assert.equal(switched.light, null);
    assert.equal(switched.why, state.constructionError, 'table switch did not name the failed pendant detail');
    // The real leaf: settled once its detail is ready (the pending branch:
    // the held import below).
    const s = await runtime(); const live = s.boot('pendant_bar'); await s.openBoundary();
    for (let i = 0; i < 300 && !s.settle().settled; i++) await s.tick();
    const done = s.settle(); assert.equal(done.settled, true, 'a ready pendant detail never settled');
    assert.deepEqual([done.detail.fixture, done.detail.phase, done.detail.pending, done.detail.reason], ['pendant_bar', 'ready', false, null]);
    assert.equal(done.detailRule, 'explicit'); assert.equal(live.fixtureConstruction().phase, 'ready');
  });
  await check('a capture that waits out on a pending or never-installed pendant detail names it', async () => {
    // A detail that stays pending or 'current' holds settled false without
    // an error, so each caller's wait-out text carries the detail census.
    // The venue census also folds a pending detail in; a detail superseded
    // at its attempt (the native model left hanging) is held by the detail
    // census alone.
    for (const [kind, phase, pending, reason] of [['held', 'loading', true, null], ['superseded', 'current', false, 'superseded']]) {
      const r = await runtime({ pendant: kind === 'held' ? 'held' : 'real', venueOn: false }); const api = r.boot('pendant_bar');
      if (kind === 'superseded') {
        // the native group is off its root when the detail attempts, as under
        // a temporary stage apply, and back on it afterwards
        const root = r.room.lightRefs.group, native = root.children.find((o) => o.isGroup);
        assert.ok(native, 'the native pendant group is not on its root'); root.remove(native);
        await r.tasksAt(r.time()); root.add(native);
      }
      await r.openBoundary();
      for (let i = 0; i < 20; i++) await r.tick();
      const d = api.fixtureConstruction();
      assert.deepEqual([d.fixture, d.phase, d.pending, d.reason], ['pendant_bar', phase, pending, reason]);
      const state = r.settle();
      assert.equal(state.settled, false, `a ${kind} pendant detail was accepted as captured geometry`);
      assert.equal(state.constructionError, null, `a ${kind} pendant detail is not a refusal`);
      const named = JSON.stringify({ fixture: 'pendant_bar', phase, pending, reason });
      assert.equal(JSON.stringify(state.detail), named);
      await assert.rejects(r.measure(), (e) => e.message.startsWith('capture not settled: ') && e.message.includes('"detail":' + named),
        `the measurement refusal does not name the ${kind} detail`);
      const switched = await r.switchCapture(); assert.equal(switched.failed, false); assert.equal(switched.light, null);
      assert.equal(switched.why, 'the lighting never settled: detail ' + named, `the table switch wait-out does not name the ${kind} detail`);
      const boot = await r.bootCapture(); assert.equal(boot.ok, false);
      assert.ok(boot.mismatch.includes('never settled: detail ' + named), `the boot wait-out does not name the ${kind} detail: ` + boot.mismatch.join(' | '));
    }
  });
  await check('the capture driver names the pendant detail census in every wait-out text', async () => {
    // Its poke texts cut the state's JSON at 300 characters, before the
    // census; detailNote names it after the cut.
    const ast = parse(sources.capture, { ecmaVersion: 'latest', sourceType: 'module' });
    const node = one(ast.body, (n) => n.type === 'VariableDeclaration' && n.declarations[0]?.id?.name === 'detailNote', 'capture detail note');
    const init = node.declarations[0].init;
    const detailNote = vm.runInNewContext('(' + sources.capture.slice(init.start, init.end) + ')');
    const detail = { fixture: 'pendant_bar', phase: 'loading', pending: true, reason: null };
    assert.equal(detailNote({ detail }), '; detail ' + JSON.stringify(detail));
    assert.equal(detailNote({ detail: null }), ''); assert.equal(detailNote(null), '');
    const texts = sources.capture.split('\n').filter((l) => l.includes('never settled') && l.includes('throw new Error('));
    assert.equal(texts.length, 4, 'the capture driver wait-out texts moved');
    for (const l of texts) {
      assert.ok(/JSON\.stringify\((?:st|s2|w2\.state)\)\}/.test(l) || /\.slice\(0, 300\)\}\$\{detailNote\((?:s2|w2\.state)\)\}/.test(l),
        'a capture wait-out text cuts the state before the detail census: ' + l.trim().slice(0, 90));
    }
  });
  await check('capture distinguishes legacy absence, native fixtures and malformed detail states', async () => {
    const r = await runtime(); const api = r.boot('canopy_panel'); await r.openBoundary();
    const native = api.state(); assert.equal(r.settle().settled, true); assert.equal(r.settle().construction.phase, 'native');
    r.window.__lighting = { state: () => ({ ...native, construction: undefined }) };
    assert.equal(r.settle().settled, true); assert.equal(r.settle().construction, null);
    assert.equal(r.settle().constructionRule, 'unreported', 'old source was mislabeled as detailed construction');
    for (const construction of [
      { fixture: 'other', phase: 'ready', pending: false },
      { fixture: 'snooker_luminaire', phase: 'native', pending: false },
      { fixture: 'snooker_luminaire', phase: 'building', pending: false },
      { fixture: 'snooker_luminaire', phase: 'error', pending: false, reason: 'relight-error' },
    ]) {
      r.window.__lighting = { state: () => ({ ...native, fixture: 'snooker_luminaire', construction }) };
      assert.equal(r.settle().settled, false); assert.equal(typeof r.settle().constructionError, 'string');
    }
  });
  await check('capture stability includes the construction generation', async () => {
    const r = await runtime();
    const state = (generation) => ({ settled: true, gi: { ready: true }, rig: { fixture: 'snooker_luminaire', brightness: 1 },
      venue: { captures: 1 }, construction: { fixture: 'snooker_luminaire', generation, phase: 'ready', pending: false, reason: null } });
    let calls = 0;
    await r.waitCapture(async () => state(++calls <= 2 ? 1 : 2));
    assert.equal(calls, 5, 'matrix kept stable credit across a fixture reconstruction');
    calls = 0;
    await r.waitStableCapture(async () => state(++calls <= 2 ? 1 : 2));
    assert.equal(calls, 6, 'capture driver kept stable credit across a fixture reconstruction');
  });
  await check('the measurement task refuses unfinished construction before reading pixels', async () => {
    const r = await runtime(); r.boot(); await r.openBoundary();
    await assert.rejects(r.measure(), /capture not settled.*construction/, 'measurement reached scene reads before construction settled');
  });
  await check('cancel during compile disposes detached resources without attachment', async () => {
    const r = await runtime(); const api = r.boot(); await r.openBoundary(); await r.resolve();
    const group = r.builds[0].group; let disposed = 0;
    for (const m of meshes(group)) m.geometry.addEventListener('dispose', () => { disposed++; });
    api.apply('canopy_panel', 1); await r.link();
    assert.equal(disposed, meshes(group).length); assert.equal(group.parent?.id ?? null, null, 'disposed group must be detached'); assert.ok(api.fixtureMeshes() === null, 'native fixture must have no detailed meshes');
    assert.equal(api.state().construction.phase, 'native'); assertClean(r);
  });
  await check('slow worker leaves play running and cancellation retires only that worker', async () => {
    const r = await runtime({ workerMode: 'stall' }); const api = r.boot(); await r.openBoundary(); await r.resolve();
    assert.equal(api.state().construction.phase, 'building'); const before = r.loop.counts().renderedFrames;
    const held = r.loop.compileHold.heldTotal;
    for (let i = 0; i < 10; i++) await r.tick();
    assert.equal(r.window.__test.ready, true); assert.ok(r.loop.counts().renderedFrames > before);
    assert.equal(r.loop.compileHold.heldTotal, held); assert.equal(r.workers[0].stopped, false);
    api.apply('canopy_panel', 1); await drain();
    assert.equal(r.workers[0].stopped, true, 'cancelled worker was not retired');
    assert.ok(api.fixtureMeshes() === null, 'native fixture must have no detailed meshes'); assert.equal(api.state().construction.phase, 'native'); assertClean(r);
  });
  await check('worker timeout keeps the current fixture and releases its worker', async () => {
    const r = await runtime({ workerMode: 'stall' }); const api = r.boot(); await r.openBoundary(); await r.resolve();
    const current = api.fixtureMeshes(); await r.tasksAt(r.time() + 15000);
    assert.equal(api.state().construction.reason, 'worker-timeout'); assert.equal(r.workers[0].stopped, true);
    sameObjects(api.fixtureMeshes(), current); assert.equal(r.window.__test.ready, true);
  });
  for (const [workerMode, reason] of [['unavailable', 'worker-unavailable'], ['error', 'worker-load-error'],
    ['protocol', 'worker-protocol'], ['mismatch', 'worker-construction-mismatch']]) {
    await check('worker fail-closed: ' + workerMode, async () => {
      const r = await runtime({ workerMode }); const api = r.boot(); await r.openBoundary(); await r.resolve();
      assert.equal(api.state().construction.phase, 'fallback'); assert.equal(api.state().construction.reason, reason);
      assert.ok(api.fixtureMeshes().every((m) => !m.name.startsWith('obLuminaire')));
      assert.ok(r.workers.every((w) => w.stopped)); assert.equal(r.window.__test.ready, true);
    });
  }
  await check('superseded room rejects obsolete target', async () => {
    const r = await runtime(); const api = r.boot(); await r.openBoundary(); r.roomSlot.instance = { ...r.room }; await r.resolve();
    assert.equal(r.builds.length, 0); assert.equal(api.state().construction.reason, 'superseded-target');
  });
  await check('superseded lighting owner cannot attach', async () => {
    const r = await runtime(); r.boot(); await r.openBoundary(); r.window.__lighting = {}; await r.resolve();
    assert.equal(r.builds.length, 0);
  });
  for (const [kind, reason] of [['missing', 'missing-export'], ['throws', 'planted-builder-error'], ['malformed', 'invalid-construction']]) {
    await check('named fallback: ' + kind, async () => {
      const r = await runtime({ moduleKind: kind }); const api = r.boot(), current = api.fixtureMeshes();
      await r.openBoundary(); await r.resolve(); assert.equal(api.state().construction.phase, 'fallback');
      assert.equal(api.state().construction.reason, reason); assert.equal(api.state().construction.pending, false);
      sameObjects(api.fixtureMeshes(), current);
    });
  }
  await check('rejected import is disclosed without retry', async () => {
    const r = await runtime(); const api = r.boot(); await r.openBoundary(); await r.reject();
    assert.equal(api.state().construction.reason, 'module-rejected');
    api.apply('carom_luminaire', 1); await drain();
    assert.equal(r.importCalls.length, 1); assert.equal(api.state().construction.reason, 'module-rejected');
  });
  await check('bounded import and late completion remain fallback', async () => {
    const r = await runtime(); const api = r.boot(); await r.openBoundary();
    const start = r.time(); await r.tasksAt(start + 14999); assert.equal(api.state().construction.phase, 'loading');
    await r.tasksAt(start + 15000); assert.equal(api.state().construction.reason, 'module-timeout');
    await r.resolve(); assert.equal(r.builds.length, 0); assert.equal(api.state().construction.phase, 'fallback');
  });
  await check('compile timeout refuses and never attaches late', async () => {
    const r = await runtime(); const api = r.boot(); await r.openBoundary(); await r.resolve(); const current = api.fixtureMeshes();
    await r.tasksAt(r.time() + 5000); assert.equal(api.state().construction.reason, 'compile-timeout');
    await r.link(); sameObjects(api.fixtureMeshes(), current); assert.equal(api.state().construction.phase, 'fallback');
    assert.equal(r.loop.compileHold.pending, 0);
  });
  await check('all compiled variants must link, not only currentProgram', async () => {
    const r = await runtime(); const api = r.boot(); await r.openBoundary(); await r.resolve();
    const old = [...r.programs.values()].find((p) => p.detailed);
    assert.ok(old); await r.link((p) => p !== old);
    assert.equal(api.state().construction.phase, 'compiling', 'an earlier program was still pending');
    await r.link(); assert.equal(api.state().construction.phase, 'ready');
  });
  await check('context loss or changed shader context refuses attachment', async () => {
    for (const change of ['context', 'key']) {
      const r = await runtime(); const api = r.boot(); await r.openBoundary(); await r.resolve(); const current = api.fixtureMeshes();
      if (change === 'context') r.loseContext(); else r.renderer.toneMapping++;
      await r.link(); assert.equal(api.state().construction.phase, 'fallback'); sameObjects(api.fixtureMeshes(), current);
      assert.equal(api.state().construction.reason, change === 'context' ? 'context-lost' : 'render-context-changed');
    }
  });
  await check('no parallel compiler keeps the current fixture by name', async () => {
    const r = await runtime({ khr: false }); const api = r.boot(); await r.openBoundary(); await r.resolve();
    assert.equal(api.state().construction.reason, 'parallel-compile-unavailable');
    assert.ok(api.fixtureMeshes().every((m) => !m.name.startsWith('obLuminaire')));
  });
  await check('missing caller signal or budget fails closed', async () => {
    const r = await runtime({ budget: 0 }); const api = r.boot();
    assert.equal(api.state().construction.reason, 'missing-budget'); assert.equal(r.importCalls.length, 0);
    const s = await runtime(); s.loop.fixtureStartup.prepare = null; const other = s.boot();
    assert.equal(other.state().construction.reason, 'missing-startup-signal'); assert.equal(s.importCalls.length, 0);
  });
  let plants = 0;
  if (process.argv.includes('--selftest')) {
    const replace = (text, before, after, count = 1) => {
      assert.equal(text.split(before).length - 1, count, 'plant site: ' + before); return text.replaceAll(before, after);
    };
    const cases = [
      ['capture construction fence removed', 'capture settlement waits for construction without holding native ready', 'page',
        '&& venueOk && constructionOk', '&& venueOk', /capture accepted an unfinished luminaire import/],
      ['matrix construction refusal ignored', 'capture fallback is a named refusal, not a settled fixture', 'matrix',
        '    if (s?.constructionError) return s;', '', /matrix waited out a terminal construction failure/],
      ['capture driver construction refusal ignored', 'capture fallback is a named refusal, not a settled fixture', 'capture',
        '    if (st?.constructionError) return { state: st, stable: false, polls: i + 1 };', '', /capture driver waited out a terminal construction failure/],
      ['matrix reconstruction stability omitted', 'capture stability includes the construction generation', 'matrix',
        's.venue?.captures, s.construction', 's.venue?.captures', /matrix kept stable credit/],
      ['capture reconstruction stability omitted', 'capture stability includes the construction generation', 'capture',
        '[st.venue, st.gi, st.construction]', '[st.venue, st.gi]', /capture driver kept stable credit/],
      ['pendant detail census ignored', 'capture refuses a failed pendant detail by name, and waits for a pending one', 'page',
        'const metal = /^(pendant_bar|perimeter_ring)$/.test(rig);', 'const metal = false;', /failed pendant detail was accepted/],
      ['never-installed pendant detail settled', 'a capture that waits out on a pending or never-installed pendant detail names it', 'page',
        '&& constructionOk && detailOk);', '&& constructionOk);', /superseded pendant detail was accepted/],
      ['matrix wait-out text omits the detail', 'a capture that waits out on a pending or never-installed pendant detail names it', 'matrix',
        "return s?.detail ? ': detail ' + JSON.stringify(s.detail) : '';", "return '';", /table switch wait-out does not name the held detail/],
      ['measurement refusal omits the detail', 'a capture that waits out on a pending or never-installed pendant detail names it', 'matrix',
        'construction: settle.construction, detail: settle.detail, gi:', 'construction: settle.construction, gi:', /measurement refusal does not name the held detail/],
      ['capture driver poke text cuts the detail', 'the capture driver names the pendant detail census in every wait-out text', 'capture',
        '${JSON.stringify(w2.state).slice(0, 300)}${detailNote(w2.state)}', '${JSON.stringify(w2.state).slice(0, 300)}', /cuts the state before the detail census/],
      ['measurement construction fence removed', 'the measurement task refuses unfinished construction before reading pixels', 'matrix',
        'if (!settle.settled) throw new Error', 'if (false && !settle.settled) throw new Error', /measurement reached scene reads/],
      ['studio interruption made permanent', 'real studio mutations park linking and resume after restoration', 'lighting',
        "if (studioEpoch !== constructionStudioEpoch || constructionBlocked()) parkPreparation();\n        else fallback(error?.message || 'construction-error');",
        "fallback(error?.message || 'construction-error');", /studio interruption became permanent fallback/],
      ['restored static dependency', first, 'lighting', "import * as tableMod from './table.js';",
        "import * as tableMod from './table.js';\nimport * as luminaireMod from './luminaires.js';", /startup dependency/],
      ['restored pre-frame timer', first, 'lighting', 'startup.ready.then((receipt) => {',
        'new Promise((resolve) => setTimeout(() => resolve({ frame: 0, at: performance.now() }), 0)).then((receipt) => {', /before first frame/],
      ['pending recoupled to readiness', 'delayed module does not hold venue, env tail or overlay release', 'lighting',
        'pending: fixtureDetail.pending || venue.pending ||', 'pending: construction.pending || fixtureDetail.pending || venue.pending ||', /readiness blocked/, 2],
      ['attach before compile completed', first, 'prepare', 'if (!program.isReady())', 'if (false && !program.isReady())', /attached before compiler completed/],
      ['overlay bypass', 'overlay, actual render gate and compile hold independently fence the signal', 'main',
        "&& !document.getElementById('ob-boot')", '&& true', /overlay did not fence/],
      ['native gate bypass', 'overlay, actual render gate and compile hold independently fence the signal', 'main',
        'renderedFrames > 1 && gate()', 'renderedFrames > 1', /capped native hold released/],
      ['compile hold bypass', 'overlay, actual render gate and compile hold independently fence the signal', 'main',
        '&& compileHold.pending === 0 && (venueSettled', '&& (venueSettled', /capped compile hold released/],
      ['first uncovered frame bypass', 'overlay, actual render gate and compile hold independently fence the signal', 'main',
        'fixtureReadyFrame !== null && renderedFrames > fixtureReadyFrame', 'true', /first uncovered startup frame/],
      ['only the last variant awaited', 'all compiled variants must link, not only currentProgram', 'prepare',
        'for (const program of props.programs.values()) {', 'programs.clear(); for (const program of [props.currentProgram]) {', /earlier program was still pending/],
      ['removed generation guard', 'bounded import and late completion remain fallback', 'lighting',
        'generation === constructionGeneration && window.__lighting === api', 'window.__lighting === api', /strictly equal/],
      ['removed owner guard', 'superseded lighting owner cannot attach', 'lighting',
        'generation === constructionGeneration && window.__lighting === api', 'generation === constructionGeneration', /strictly equal/],
      ['late join after deadline', 'bounded import and late completion remain fallback', 'lighting',
        "cancelConstruction();\n      construction = { ...construction, phase: 'fallback'", "construction = { ...construction, phase: 'fallback'", /strictly equal/],
      ['assembly inside studio', 'studio parks construction and attachment', 'lighting',
        "if (constructionBlocked()) { construction.phase = 'parked'; constructionCommit = () => { void construct(module); }; return; }", '', /strictly equal/],
      ['temporary stage cancels construction', 'staged compile keeps construction owned by the installed fixture', 'lighting',
        '        appliedFixture = next;', '        appliedFixture = next; cancelConstruction();', /temporary compile cancelled construction/],
      ['state clearance reads pending target', 'staged compile keeps construction owned by the installed fixture', 'lighting',
        'clearanceY: FIXTURES[appliedFixture].clearanceY', 'clearanceY: FIXTURES[state.fixture].clearanceY', /pending target changed installed clearance/],
      ['state emitter count reads pending target', 'staged compile keeps construction owned by the installed fixture', 'lighting',
        'emitters: rigFor(appliedFixture).emitters.length', 'emitters: rigFor(state.fixture).emitters.length', /pending target changed installed emitter count/],
      ['staged rig fence removed', 'a pending rig stage fences an older import completion', 'lighting',
        'const constructionBlocked = () => rigWindowOpen() || offlineRenderOpen() || livePending();',
        'const constructionBlocked = () => rigWindowOpen() || offlineRenderOpen();', /old import built ahead of the pending rig stage/],
      ['offline render construction fence removed', 'an offline render parks construction and env re-bakes until it ends', 'lighting',
        'const constructionBlocked = () => rigWindowOpen() || offlineRenderOpen() || livePending();',
        'const constructionBlocked = () => rigWindowOpen() || livePending();', /construction built inside an offline render/],
      ['offline render re-bake fence removed', 'an offline render parks construction and env re-bakes until it ends', 'lighting',
        'const fireRebake = () => { if (rigWindowOpen() || offlineRenderOpen()) {', 'const fireRebake = () => { if (rigWindowOpen()) {',
        /re-bake fired inside an offline render/],
      ['offline render resume omitted', 'an offline render parks construction and env re-bakes until it ends', 'lighting',
        'venue.rigResumedAt = performance.now(); queueMicrotask(resumeConstruction); if (!rigWindowOpen())',
        'venue.rigResumedAt = performance.now(); if (!rigWindowOpen())', /did not resume after the offline render/],
      ['offline render deferred re-bake dropped', 'an offline render parks construction and env re-bakes until it ends', 'lighting',
        'if (!rigWindowOpen()) { if (venue.rebakeDeferred && venue.rebakePending === true) {',
        'if (false) { if (venue.rebakeDeferred && venue.rebakePending === true) {', /deferred re-bake did not fire after the offline render/],
      ['offline render release event renamed', 'an offline render parks construction and env re-bakes until it ends', 'render',
        "window.dispatchEvent(new Event('ob:offline-render'));", "window.dispatchEvent(new Event('ob:offline-render-end'));", /offline-render anchor/],
      ['offline render release omitted', 'an offline render parks construction and env re-bakes until it ends', 'render',
        "finally { window.__offlineRender = false; window.dispatchEvent(new Event('ob:offline-render')); }", 'finally { /* planted */ }', /offline-render anchor/],
      ['offline render queued re-bake left held', 'an offline render parks construction and env re-bakes until it ends', 'render',
        'window.__lighting?.flushRebake?.(); window.__offlineRender = true;', 'window.__offlineRender = true;', /offline-render anchor/],
      ['offline render capture park removed', 'an offline render parks construction and env re-bakes until it ends', 'lighting',
        'if (rigWindowOpen() || offlineRenderOpen()) { // C2-FIX1 A: no capture inside the studio window',
        'if (rigWindowOpen()) { // C2-FIX1 A: no capture inside the studio window', /venue capture does not park inside an offline render/],
      ['offline render epoch bump removed', 'a compile an offline render refused resumes, even when the render ends before the refusal lands', 'lighting',
        'if (offlineRenderOpen()) return; constructionStudioEpoch++;', 'if (offlineRenderOpen()) return;', /interrupted compile fell back after the offline render/],
      ['pendant fixture asks for the luminaire module', 'pendant fixtures take only their own detail leaf, never the luminaire module', 'lighting',
        "const detail = next === 'snooker_luminaire' || next === 'carom_luminaire' || next === 'joy_lowrect';",
        "const detail = next === 'snooker_luminaire' || next === 'carom_luminaire' || next === 'joy_lowrect' || next === 'pendant_bar';",
        /the pendant detail leaf must be the only import|queued luminaire construction/],
      ['luminaire attach announces furniture', first, 'lighting', 'construction.reapplyMs = performance.now() - relightAt;',
        "construction.reapplyMs = performance.now() - relightAt; window.dispatchEvent(new CustomEvent('ob:relight'));",
        /the luminaire attach announced furniture on the rig wire/],
      ['boot detail goes silent', seamCheck, 'lighting',
        "if (install?.silent !== true) window.dispatchEvent(new CustomEvent('ob:relight'));", '', /announce once, before the startup signal/],
      ['detail after the signal announces', seamCheck, 'lighting',
        "if (install?.silent !== true) window.dispatchEvent(new CustomEvent('ob:relight'));",
        "window.dispatchEvent(new CustomEvent('ob:relight'));", /only main's staged announcement/],
      ['detail after the signal skips the seam', seamCheck, 'lighting',
        'prepare: (group, alive) => (startup?.done === true', 'prepare: (group, alive) => (false', /did not wait for its compile/],
      ['old resources leaked', first, 'lighting', 'disposeGroup(previousGroup);', '', /not disposed/],
      ['hidden pending construction', first, 'lighting', 'pending: detail, reason: null', 'pending: false, reason: null', /must be disclosed/],
      ['emitter intensity moved', first, 'lighting', '        fixtureGroup = built.group; fixtureFaces = built.faces;',
        '        fixtureGroup = built.group; fixtureFaces = built.faces; fixtureLights[0].intensity *= 2;', /emitter values changed/],
      ['geometry moved', first, 'lighting', '        fixtureGroup = built.group; fixtureFaces = built.faces;',
        '        fixtureGroup = built.group; fixtureFaces = built.faces; built.group.children[0].position.x += 0.001;', /geometry changed/],
      ['native idle gate disabled', 'native idle gate remains active around delayed construction', 'main',
        'const idleGate = scripted ||', 'const idleGate = true ||', /native idle gate absent/],
      ['arrival grade omitted', 'brightness/look at attachment, after delayed compilation', 'lighting',
        'for (const face of built.faces) face.material.color.setRGB(...p.face.map((c) => c * trim));', '', /deep-equal/, 2],
      ['fade variant omitted', first, 'fade', "compile('faded');", '', /compile hold|synchronous render link/],
      ['context check bypass', 'context loss or changed shader context refuses attachment', 'prepare',
        '&& output === renderer.outputColorSpace && contextKey === contexts()', '&& output === renderer.outputColorSpace', /strictly equal/],
      ['worker cancellation omitted', 'slow worker leaves play running and cancellation retires only that worker', 'builder',
        "signal?.addEventListener('abort', abort, { once: true });", '', /cancelled worker was not retired/],
      ['transfer list omitted', first, 'worker', '}, [...buffers]);', '});', /geometry buffers were not transferred/],
    ];
    for (const [name, checkName, file, before, after, expected, count = 1] of cases) {
      sources = { ...originals, [file]: replace(originals[file], before, after, count) };
      parse(sources[file], { ecmaVersion: 'latest', sourceType: 'module' }); // invalid edits never earn plant credit
      try { await assert.rejects(checks.get(checkName), expected); }
      finally { sources = originals; }
      plants++; console.log('PLANT CAUGHT', name);
    }
  }
  console.log(`LUMINAIRE-STARTUP: ${passed} OK / 0 RED; ${plants} planted regression(s) caught`);
  // The same hosted CI step also checks the representation against the frozen
  // authored geometry/material reference. The optional CPU probe stays separate.
  await import('./test-luminaire-finish.mjs');
}
