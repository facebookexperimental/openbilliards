// Copyright (c) Meta Platforms, Inc. and affiliates.

// GH-1177 / GH-1204: exercise the production deferred loader and controller
// without a DOM, WebGL, network, real timers, or a browser. Geometry/radiance
// and the partial-fade ray arms are in test-fixture-construction.mjs.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { registerHooks } from 'node:module';
import * as THREE from '../vendor/three.module.min.js';

const hostSource = fs.readFileSync(new URL('../scene/lightingvisuals.js', import.meta.url), 'utf8');
const leafSource = fs.readFileSync(new URL('../scene/pendantfixtures.js', import.meta.url), 'utf8');
const hostStart = hostSource.indexOf('  // GH-1204: only the shipped meshes');
const hostEnd = hostSource.indexOf('  /** Re-write the venue term for the current state. */', hostStart);
const leafStart = leafSource.indexOf('function startFixtureDetail(');
const leafEnd = leafSource.indexOf('export const FIXTURE_GEOMETRY_VERSION', leafStart);
assert(hostStart >= 0 && hostEnd > hostStart && leafStart >= 0 && leafEnd > leafStart);
const hostBody = hostSource.slice(hostStart, hostEnd);
const leafBody = leafSource.slice(leafStart, leafEnd);
const importLine = "import('./pendantfixtures.js')";
assert.equal(hostBody.split(importLine).length, 2, 'one optional import site');
const tick = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };
const deferred = () => {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
};
class EventBus {
  listeners = new Map();
  addEventListener(type, fn) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type).add(fn);
  }
  removeEventListener(type, fn) { this.listeners.get(type)?.delete(fn); }
  dispatchEvent(event) { for (const fn of [...(this.listeners.get(event.type) ?? [])]) fn(event); }
  count() { return [...this.listeners.values()].reduce((n, row) => n + row.size, 0); }
}
function clock() {
  let now = 0, id = 0;
  const jobs = new Map();
  return {
    setTimeout(fn, delay) { const key = ++id; jobs.set(key, { fn, at: now + delay }); return key; },
    clearTimeout(key) { jobs.delete(key); },
    count: () => jobs.size,
    now: () => now,
    async advance(ms = 0) {
      now += ms;
      for (let guard = 0; guard < 100; guard++) {
        const next = [...jobs.entries()].filter(([, job]) => job.at <= now)
          .sort((a, b) => a[1].at - b[1].at || a[0] - b[0])[0];
        if (!next) { await tick(); return; }
        jobs.delete(next[0]); next[1].fn(); await tick();
      }
      throw new Error('unbounded synthetic task queue');
    },
  };
}
function meshSet(name) {
  const group = new THREE.Group(); group.name = name;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshBasicMaterial());
  group.add(face);
  return { group, faces: [face] };
}
function harness({ body = hostBody, controller = leafBody, load, build, fadeReady = true,
  fadeValue = 0.3, studio = false, budget = 50, afterChange, refreshError = false, withScene = false, startup } = {}) {
  const win = new EventBus(), timers = clock(), api = {};
  const root = new THREE.Group(), initial = meshSet('current'); root.add(initial.group);
  const scene = withScene ? new THREE.Scene() : null;
  scene?.add(root);
  const owner = { lightRefs: { group: root } };
  const state = { fixture: 'pendant_bar', brightness: 1, look: 'tournament' };
  const emitters = Object.freeze([Object.freeze({ x: -0.8, z: 0, y: 0.9, w: 0.33, d: 0.33 }),
    Object.freeze({ x: 0, z: 0, y: 0.9, w: 0.33, d: 0.33 }),
    Object.freeze({ x: 0.8, z: 0, y: 0.9, w: 0.33, d: 0.33 })]);
  const rig = Object.freeze({ emitters });
  const lights = emitters.map(e => {
    const light = new THREE.RectAreaLight(0xffb875, 21, e.w, e.d);
    light.position.set(e.x, e.y, e.z); root.add(light); return light;
  });
  owner.lightRefs.rectLights = lights;
  const lightRecord = () => lights.map(light => ({ position: light.position.toArray(),
    color: light.color.toArray(), intensity: light.intensity, width: light.width, height: light.height }));
  const lightBytes = JSON.stringify(lightRecord());
  const events = [], disposed = [], constructions = [];
  let runner, activeOwner = owner, studioOn = studio, offlineOn = false, landed = false;
  const fade = { vertexRadiance: 1, value: () => fadeValue, refresh() {
    if (refreshError) throw new Error('planted fade failure');
    for (const mesh of runner.group.children) {
      mesh.material.opacity = fadeValue;
      mesh.material.visible = fadeValue > 0;
    }
    events.push('fade');
  } };
  win.__lighting = api; win.__lampfade = fadeReady ? fade : null;
  const construct = fixture => f => {
    assert(landed, 'detailed construction must follow the lighting continuation');
    assert.strictEqual(f, rig); assert(Object.isFrozen(f.emitters));
    events.push('build:' + fixture); constructions.push(fixture);
    return build ? build(fixture, f) : meshSet('detail:' + fixture);
  };
  const startFixtureDetail = new Function('window', 'buildPendantMeshes', 'buildRingMeshes', 'THREE',
    controller + '\nreturn startFixtureDetail;')(win, construct('pendant_bar'), construct('perimeter_ring'), THREE);
  const module = { FIXTURE_GEOMETRY_VERSION: 1, startFixtureDetail };
  const loader = () => {
    events.push('load');
    return load ? load(module) : Promise.resolve(module);
  };
  const factory = new Function('window', 'budgetMs', 'setTimeout', 'clearTimeout', 'loadFixtureLeaf',
    'room', 'state', 'api', 'lightingProfile', 'keyTrim', 'rigFor', 'disposeGroup', 'rigWindowOpen',
    'offlineRenderOpen', 'venueReapply', 'scheduleRebake', 'CustomEvent', 'initial', 'performance', 'startup',
    'let fixtureGroup = initial.group, fixtureFaces = initial.faces;\n'
    + body.replace(importLine, 'loadFixtureLeaf()')
    + `\nreturn { queueFixtureDetail, prefetchFixtureDetail,
      get status() { return { ...fixtureDetail }; },
      get group() { return fixtureGroup; }, get faces() { return fixtureFaces; },
      setActive(built) { fixtureGroup = built.group; fixtureFaces = built.faces; }
    };`);
  runner = factory(win, budget, timers.setTimeout, timers.clearTimeout, loader,
    () => activeOwner, state, api,
    (_id, brightness) => ({ face: [9, 8, 7].map(c => c * brightness) }),
    () => 0.75, () => rig, group => { disposed.push(group); }, () => studioOn, () => offlineOn,
    () => { events.push('venue'); if (afterChange) afterChange(); },
    () => { events.push('rebake'); }, class { constructor(type) { this.type = type; } }, initial,
    { now: timers.now }, startup);
  win.addEventListener('ob:relight', () => {
    events.push('relight');
    for (const mesh of runner.group.children) assert.equal(mesh.material.opacity, fadeValue,
      'new geometry must adopt the current fade before relight observers run');
  });
  const result = {
    win, timers, state, root, scene, initial, runner, fade, module, events, disposed, constructions, lights,
    queue() { runner.queueFixtureDetail(state.fixture); },
    prefetch(id = state.fixture) { return runner.prefetchFixtureDetail(id); },
    land() { landed = true; },
    setStudio(value) { studioOn = value; win.dispatchEvent({ type: 'ob:cinelight' }); },
    // offline-render.js announces only the release
    setOffline(value) { offlineOn = value; if (!value) win.dispatchEvent({ type: 'ob:offline-render' }); },
    publishFade() { win.__lampfade = fade; win.dispatchEvent({ type: 'ob:lampfade-ready' }); },
    replaceOwner() { activeOwner = { lightRefs: { group: new THREE.Group() } }; },
    activate(id) {
      root.remove(runner.group);
      const next = meshSet('current:' + id); root.add(next.group);
      state.fixture = id; runner.setActive(next); runner.queueFixtureDetail(id);
      return next;
    },
    unchangedLights() {
      assert.equal(JSON.stringify(lightRecord()), lightBytes); assert.strictEqual(rig.emitters, emitters);
      assert.strictEqual(owner.lightRefs.rectLights, lights);
      for (const light of lights) assert.strictEqual(light.parent, root);
      assert.deepEqual(root.children.filter(o => o.isLight), lights);
    },
    onlyPersistentListener() { assert.equal(win.count(), 1, 'only the test relight observer remains'); },
  };
  return result;
}
async function startsAfterLighting(body = hostBody) {
  const h = harness({ body }); h.queue();
  assert.equal(h.events.length, 0, 'queue must not import or construct synchronously');
  assert.strictEqual(h.runner.group, h.initial.group);
  assert.equal(h.runner.status.pending, true);
  h.land(); await h.timers.advance();
  assert.equal(h.runner.status.phase, 'ready');
  assert.deepEqual(h.constructions, ['pendant_bar']);
  assert.deepEqual(h.events, ['load', 'build:pendant_bar', 'fade', 'venue', 'rebake', 'relight']);
  h.unchangedLights(); h.onlyPersistentListener(); assert.equal(h.timers.count(), 0);
}
async function constructionDefersAfterPrefetch(body = hostBody) {
  const h = harness({ body });
  h.prefetch(); await tick();
  assert.deepEqual(h.events, ['load'], 'selection starts the import before commit');
  h.queue(); await tick();
  assert.equal(h.runner.status.phase, 'loading', 'construction must remain queued before the lighting continuation');
  assert.strictEqual(h.runner.group, h.initial.group);
  assert.equal(h.constructions.length, 0);
  h.land(); await h.timers.advance();
  assert.equal(h.runner.status.phase, 'ready');
  assert.equal(h.events.filter(e => e === 'load').length, 1, 'real commit reuses the early import');
  assert.deepEqual(h.constructions, ['pendant_bar']);
}
async function onlyMetalPrefetches(body = hostBody) {
  const h = harness({ body });
  for (const fixture of ['canopy_panel', 'snooker_luminaire', 'carom_luminaire', 'joy_lowrect', 'pdt_studio', 'unknown']) {
    assert.equal(h.prefetch(fixture), null, 'other fixtures never start the detail import');
  }
  await tick(); assert.deepEqual(h.events, []);
  const pendant = h.prefetch('pendant_bar'), ring = h.prefetch('perimeter_ring');
  assert.strictEqual(pendant, ring, 'the two metal families share the same optional module request');
  await tick(); assert.deepEqual(h.events, ['load']);
  assert.deepEqual(h.constructions, []);
}
async function lateImportCannotInstall(body = hostBody) {
  const wait = deferred(); let module;
  const h = harness({ body, load: m => { module = m; return wait.promise; } });
  h.queue(); h.land(); await h.timers.advance(); await h.timers.advance(50);
  assert.equal(h.runner.status.reason, 'load-budget');
  wait.resolve(module); await tick();
  assert.strictEqual(h.runner.group, h.initial.group);
  assert.equal(h.constructions.length, 0);
  assert.equal(h.runner.status.phase, 'unavailable');
  assert.equal(h.timers.count(), 0); h.onlyPersistentListener();
}
function pendingIsHonest(body = hostBody) {
  const h = harness({ body }); h.queue();
  assert.equal(h.runner.status.pending, true);
  assert.equal(h.runner.status.phase, 'loading');
}
async function installedFadeIsCurrent(controller = leafBody) {
  const h = harness({ controller, fadeValue: 0.3 });
  h.queue(); h.land(); await h.timers.advance();
  assert.equal(h.runner.status.phase, 'ready');
  assert.equal(h.runner.faces[0].material.opacity, 0.3);
  assert.equal(h.runner.faces[0].material.visible, true);
  h.onlyPersistentListener();
}

// main.js's startup seam as the host reads it (fixtureStartup: the signal and
// the detached compile). Each compile records the group it was handed and
// whether that group hung anywhere, and settles only when the test says so.
function seam({ done = true } = {}) {
  const calls = [];
  const startup = { done, prepare(group, alive) {
    const call = { group, alive, parent: group.parent, ...deferred() };
    calls.push(call); return call.promise;
  } };
  const receipt = (current = true) => ({ ready: true, isCurrent: () => current, cpuMs: 1, waitMs: 1, programs: 1, variants: [] });
  return { startup, calls, receipt };
}
// After the signal the detached group is compiled through the seam, the current
// fixture hangs until that compile settles, and the install announces nothing.
async function seamAfterSignal(body = hostBody, controller = leafBody, fixture = 'pendant_bar') {
  const s = seam(), h = harness({ body, controller, startup: s.startup });
  h.state.fixture = fixture; h.queue(); h.land(); await h.timers.advance();
  assert.equal(s.calls.length, 1, 'after the startup signal the detail must be compiled through the seam');
  const [call] = s.calls;
  assert.strictEqual(h.runner.group, h.initial.group, 'the detail installed before its compile settled');
  assert.strictEqual(call.parent, null, 'the seam must be handed the detached group');
  assert.equal(call.alive(), true, 'a wanted compile must read as alive');
  assert.deepEqual([h.runner.status.phase, h.runner.status.pending], ['compiling', true]);
  assert.deepEqual(h.events, ['load', 'build:' + fixture]);
  call.resolve(s.receipt()); await tick();
  assert.equal(h.runner.status.phase, 'ready');
  assert.strictEqual(h.runner.group, call.group, 'the compiled group is the installed group');
  assert.deepEqual(h.events, ['load', 'build:' + fixture, 'fade', 'venue', 'rebake'],
    'a prepared install announces nothing on ob:relight');
  assert.equal(call.alive(), false, 'the install retires the compile');
  h.unchangedLights(); h.onlyPersistentListener(); assert.equal(h.timers.count(), 0);
}
// Before the signal (the boot detail, inside readiness) the seam is not asked
// and the install keeps its one announcement.
async function bootDetailBeforeSignal(body = hostBody, fixture = 'pendant_bar') {
  const s = seam({ done: false }), h = harness({ body, startup: s.startup });
  const signal = []; h.win.addEventListener('ob:relight', () => signal.push(s.startup.done));
  h.state.fixture = fixture; h.queue(); h.land(); await h.timers.advance();
  assert.equal(s.calls.length, 0, 'before the startup signal the seam must not be asked');
  assert.equal(h.runner.status.phase, 'ready');
  assert.deepEqual(h.events, ['load', 'build:' + fixture, 'fade', 'venue', 'rebake', 'relight'],
    'the boot detail announces once');
  assert.deepEqual(signal, [false], 'the boot announcement comes before the startup signal');
}
// The line is the signal as read at the install, not when the detail was queued.
async function signalReadAtInstall(body = hostBody) {
  const s = seam({ done: false }), h = harness({ body, startup: s.startup });
  h.queue(); s.startup.done = true; h.land(); await h.timers.advance();
  assert.equal(s.calls.length, 1, 'a detail queued before the signal and installed after it must be compiled through the seam');
  s.calls[0].resolve(s.receipt()); await tick();
  assert.equal(h.runner.status.phase, 'ready');
  assert(!h.events.includes('relight'), 'a detail installed after the signal announced on ob:relight');
}
// Without the seam (an older cached main, or no compile lent) the detail
// installs, and announces, as before.
async function noSeamInstallsAsBefore(body = hostBody) {
  for (const startup of [undefined, { done: true }, { done: true, prepare: null }]) {
    const h = harness({ body, startup }); h.queue(); h.land(); await h.timers.advance();
    assert.equal(h.runner.status.phase, 'ready');
    assert.deepEqual(h.events, ['load', 'build:pendant_bar', 'fade', 'venue', 'rebake', 'relight'],
      'without the seam the detail installs and announces as before');
  }
}
// A compile whose fixture was replaced installs nothing and frees its group.
async function supersededCompileInstallsNothing(body = hostBody) {
  const s = seam(), h = harness({ body, startup: s.startup });
  h.queue(); h.land(); await h.timers.advance();
  const [first] = s.calls;
  h.activate('perimeter_ring');
  assert.equal(first.alive(), false, 'a superseded compile must read as cancelled');
  await h.timers.advance();
  assert.equal(s.calls.length, 2, 'the new fixture compiles its own detail');
  first.resolve(s.receipt()); await tick();
  assert.equal(first.group.parent, null, 'a superseded compile installed its group');
  assert(h.disposed.includes(first.group), 'a superseded compile kept its group');
  s.calls[1].resolve(s.receipt()); await tick();
  assert.deepEqual([h.runner.status.fixture, h.runner.status.phase], ['perimeter_ring', 'ready']);
  assert.strictEqual(h.runner.group, s.calls[1].group);
  assert.deepEqual(h.constructions, ['pendant_bar', 'perimeter_ring']);
  assert(!h.events.includes('relight')); h.unchangedLights(); h.onlyPersistentListener();
}
// The studio window or an offline render parks a detail whose compile it
// overlaps: that compile installs nothing, and the release builds and compiles
// again. A studio window that opens and closes inside one compile still voids it.
async function parkedCompileInstallsNothing(body = hostBody, controller = leafBody) {
  const s = seam(), h = harness({ body, controller, startup: s.startup });
  h.queue(); h.land(); await h.timers.advance();
  const [first] = s.calls;
  h.setStudio(true); await tick();
  assert.equal(first.alive(), false, 'the studio window must cancel the compile');
  first.reject(new Error('construction-cancelled')); await tick();
  assert.deepEqual([h.runner.status.phase, h.runner.status.pending], ['parked', true]);
  assert.equal(first.group.parent, null, 'a parked compile installed its group');
  assert(h.disposed.includes(first.group));
  h.setStudio(false); await tick();
  assert.equal(s.calls.length, 2, 'the studio close builds and compiles again');
  s.calls[1].resolve(s.receipt()); await tick();
  assert.equal(h.runner.status.phase, 'ready'); assert.strictEqual(h.runner.group, s.calls[1].group);
  assert(!h.events.includes('relight')); h.onlyPersistentListener();

  const t = seam(), g = harness({ body, controller, startup: t.startup });
  g.queue(); g.land(); await g.timers.advance();
  g.setStudio(true); g.setStudio(false); await tick();
  t.calls[0].resolve(t.receipt()); await tick();
  assert.equal(t.calls[0].group.parent, null, 'a compile that a park passed over installed its group');
  assert.equal(t.calls.length, 2, 'a park that passed during the compile builds and compiles again');
  t.calls[1].resolve(t.receipt()); await tick();
  assert.equal(g.runner.status.phase, 'ready'); assert.strictEqual(g.runner.group, t.calls[1].group);
  assert(!g.events.includes('relight'));

  const u = seam(), k = harness({ body, controller, startup: u.startup });
  k.queue(); k.land(); await k.timers.advance();
  k.setOffline(true);
  u.calls[0].resolve(u.receipt()); await tick();
  assert.deepEqual([k.runner.status.phase, u.calls[0].group.parent], ['parked', null],
    'a compile that settled inside an offline render installed its group');
  k.setOffline(false); await tick();
  assert.equal(u.calls.length, 2, 'the render release builds and compiles again');
  u.calls[1].resolve(u.receipt()); await tick();
  assert.equal(k.runner.status.phase, 'ready'); assert(!k.events.includes('relight'));
}
// Where the seam exists a compile that fails, whose context moved, that settles
// with no receipt, or that outlives the load budget keeps the current fixture.
// A browser without parallel compile installs in the task (below).
async function refusedCompileKeepsCurrent(body = hostBody) {
  for (const [end, reason] of [[(c) => c.reject(new Error('compile-timeout')), 'compile-timeout'],
    [(c, s) => c.resolve(s.receipt(false)), 'render-context-changed'], [(c) => c.resolve(null), 'render-context-changed']]) {
    const s = seam(), h = harness({ body, startup: s.startup });
    h.queue(); h.land(); await h.timers.advance();
    end(s.calls[0], s); await tick();
    assert.deepEqual([h.runner.status.phase, h.runner.status.pending, h.runner.status.reason], ['unavailable', false, reason]);
    assert.strictEqual(h.runner.group, h.initial.group, 'a refused compile must keep the current fixture');
    assert(h.disposed.includes(s.calls[0].group), 'a refused compile kept its group');
    assert(!h.events.includes('relight')); assert.equal(h.timers.count(), 0); h.onlyPersistentListener();
  }
  const s = seam(), h = harness({ body, startup: s.startup });
  h.queue(); h.land(); await h.timers.advance(); await h.timers.advance(50);
  assert.equal(h.runner.status.reason, 'load-budget'); assert.equal(s.calls[0].alive(), false);
  s.calls[0].resolve(s.receipt()); await tick();
  assert.strictEqual(h.runner.group, h.initial.group, 'a compile past the load budget installed');
  assert(h.disposed.includes(s.calls[0].group)); h.onlyPersistentListener();
}
// A browser without parallel compile: the seam refuses before any compile, so
// the detail installs in the task, under the same fresh snapshot as a prepared
// install, and announces nothing. A park at the refusal still parks, and the
// release asks the seam again and installs the same way.
async function noParallelCompileInstallsInTask(body = hostBody, controller = leafBody) {
  const s = seam(), h = harness({ body, controller, startup: s.startup });
  h.queue(); h.land(); await h.timers.advance();
  const [call] = s.calls;
  h.state.brightness = 1.4;
  call.reject(new Error('parallel-compile-unavailable')); await tick();
  assert.deepEqual([h.runner.status.phase, h.runner.status.pending, h.runner.status.reason], ['ready', false, null],
    'without parallel compile the detail must install in the task');
  assert.strictEqual(h.runner.group, call.group, 'the built group is the installed group');
  assert.deepEqual(h.runner.faces[0].material.color.toArray(), [9, 8, 7].map(c => c * 1.4 * 0.75),
    'the install reads a fresh snapshot');
  assert.deepEqual(h.events, ['load', 'build:pendant_bar', 'fade', 'venue', 'rebake'],
    'an install without parallel compile announces nothing on ob:relight');
  h.unchangedLights(); h.onlyPersistentListener(); assert.equal(h.timers.count(), 0);

  const t = seam(), g = harness({ body, controller, startup: t.startup });
  g.queue(); g.land(); await g.timers.advance();
  g.setOffline(true);
  t.calls[0].reject(new Error('parallel-compile-unavailable')); await tick();
  assert.deepEqual([g.runner.status.phase, t.calls[0].group.parent], ['parked', null],
    'a refusal inside an offline render installed its group');
  assert(g.disposed.includes(t.calls[0].group));
  g.setOffline(false); await tick();
  assert.equal(t.calls.length, 2, 'the render release builds and asks the seam again');
  t.calls[1].reject(new Error('parallel-compile-unavailable')); await tick();
  assert.equal(g.runner.status.phase, 'ready'); assert.strictEqual(g.runner.group, t.calls[1].group);
  assert(!g.events.includes('relight')); g.onlyPersistentListener();
}
// A throw inside settle (the snapshot, or the receipt's isCurrent(), which
// visits the hall states again) frees the group and ends the detail, as the
// luminaire's attach does: no pending phase and no unhandled rejection.
async function throwInsideSettle(body = hostBody, controller = leafBody) {
  const unhandled = [], seen = (reason) => { unhandled.push(reason); };
  process.on('unhandledRejection', seen);
  try {
    for (const where of ['receipt', 'snapshot']) {
      const s = seam(), h = harness({ body, controller, startup: s.startup });
      h.queue(); h.land(); await h.timers.advance();
      const [call] = s.calls, message = 'planted ' + where + ' failure';
      if (where === 'snapshot') {
        Object.defineProperty(h.state, 'brightness', { get() { throw new Error(message); } });
        call.resolve(s.receipt());
      } else call.resolve({ ...s.receipt(), isCurrent: () => { throw new Error(message); } });
      await tick(); await new Promise((resolve) => setImmediate(resolve));
      assert.deepEqual(unhandled, [], 'a throw inside settle left an unhandled rejection');
      assert.deepEqual([h.runner.status.phase, h.runner.status.pending, h.runner.status.reason], ['unavailable', false, message],
        'a throw inside settle must end the detail, not leave it compiling');
      assert.strictEqual(h.runner.group, h.initial.group); assert.equal(call.group.parent, null);
      assert(h.disposed.includes(call.group), 'a throw inside settle kept its group');
      assert(!h.events.includes('relight')); assert.equal(h.timers.count(), 0); h.onlyPersistentListener();
    }
  } finally { process.off('unhandledRejection', seen); }
}
// An offline render that starts inside the compile cancels it: the alive() the
// host lends reads the park, the detail parks with its budget paused, and the
// render's release builds and compiles again.
async function offlineRenderCancelsCompile(body = hostBody) {
  const s = seam(), h = harness({ body, startup: s.startup });
  h.queue(); h.land(); await h.timers.advance();
  const [first] = s.calls;
  assert.equal(first.alive(), true);
  h.setOffline(true);
  assert.equal(first.alive(), false, 'an offline render that starts inside the compile must cancel it');
  first.reject(new Error('construction-cancelled')); await tick();
  assert.deepEqual([h.runner.status.phase, h.runner.status.pending, first.group.parent], ['parked', true, null]);
  await h.timers.advance(500);
  assert.equal(h.runner.status.phase, 'parked', 'the load budget ran through the park');
  h.setOffline(false); await tick();
  assert.equal(s.calls.length, 2, 'the render release builds and compiles again');
  s.calls[1].resolve(s.receipt()); await tick();
  assert.equal(h.runner.status.phase, 'ready'); assert.strictEqual(h.runner.group, s.calls[1].group);
  assert(h.disposed.includes(first.group)); assert(!h.events.includes('relight')); h.onlyPersistentListener();
}

// The integrated host runs in full here: the seam can compile and restore a
// temporary rig, hang it without following up yet, or supersede it on rebuild.
// Only the optional leaf is a recorder; the separate controller/geometry arms
// above exercise its real construction, fade adoption and cancellation.
let stageArm = 0;
async function stagedHarness(source = hostSource, { fixture = 'canopy_panel', importGate = null,
  importError = false, budgetMs = 5000, leaf = leafBody } = {}) {
  const timers = clock(), win = new EventBus(), loaded = [], imports = [], bakes = [];
  const saved = new Map(['window', 'location', '__fixtureStage'].map(k => [k,
    Object.getOwnPropertyDescriptor(globalThis, k)]));
  const scene = new THREE.Scene(), group = new THREE.Group(); scene.add(group);
  const rect = new THREE.RectAreaLight(0xffffff, 7.6, 2.05, 0.66);
  const fill = new THREE.PointLight(0xffffff, 2.2);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 0.22);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial());
  const hood = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
  group.add(rect, fill, hemi, face, hood);
  const room = { rectLight: rect, hemi,
    lightRefs: { group, fill, rectLights: [rect], lampFace: face, hood, rods: [] } };
  const build = id => () => { loaded.push(id); return meshSet('detail:' + id); };
  win.__lampfade = { vertexRadiance: 1, refresh() {}, value: () => 1 };
  const startFixtureDetail = new Function('window', 'buildPendantMeshes', 'buildRingMeshes', 'THREE',
    leaf + '\nreturn startFixtureDetail;')(win, build('pendant_bar'), build('perimeter_ring'), THREE);
  const state = { room, table: 'pool_pro_9ft', timers, loaded, imports, importGate, importError, startFixtureDetail };
  globalThis.window = win;
  globalThis.location = { search: '?venue=off', href: 'http://localhost/?venue=off' };
  globalThis.__fixtureStage = state;
  const url = new URL('../scene/lightingvisuals.js', import.meta.url).href + '?fixture-stage=' + ++stageArm;
  const three = new URL('../vendor/three.module.min.js', import.meta.url).href;
  const stubs = {
    './room.js': 'export const activeRoom = { get instance() { return globalThis.__fixtureStage.room; } }; export const VENUE_PROTOCOL = 2;',
    './table.js': 'export const activeTableId = () => globalThis.__fixtureStage.table; export const specFor = () => ({ kernel: { length: 3.569, width: 1.778 } });',
    './shading.js': 'export const SPIKE_EMITTERS = { count: 1 }; export const VENUE_PROTOCOL = 2;',
    './pendantfixtures.js': `const state = globalThis.__fixtureStage;
      state.imports.push(state.timers.now());
      if (state.importGate) await state.importGate.promise;
      if (state.importError) throw new Error('planted import failure');
      export const FIXTURE_GEOMETRY_VERSION = 1;
      export function startFixtureDetail(options) { return state.startFixtureDetail(options); }`,
  };
  const hooks = registerHooks({
    resolve(specifier, context, next) {
      if (specifier === 'three') return { url: three, shortCircuit: true };
      if (context.parentURL === url && Object.hasOwn(stubs, specifier)) {
        return { url: 'data:text/javascript,' + encodeURIComponent(stubs[specifier]) + '#stage=' + stageArm, shortCircuit: true };
      }
      return next(specifier, context);
    },
    load(target, context, next) {
      if (target === url) return { format: 'module', shortCircuit: true,
        source: 'const { setTimeout, clearTimeout, now } = globalThis.__fixtureStage.timers; const performance = { now };\n' + source };
      return next(target, context);
    },
  });
  const close = () => {
    hooks.deregister();
    for (const [key, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  };
  try {
    const stages = [];
    win.__obStage = { version: 1, lightSet(change) {
      const done = deferred(); stages.push({ change, done }); return done.promise;
    } };
    const mod = await import(url);
    const light = mod.createLighting({ scene,
      shared: { uLightPos: { value: new THREE.Vector3() }, uRoomMax: { value: new THREE.Vector3(4, 2, 4) } },
      gi: { setGain() {}, setFixture() {} }, rebakeEnv() {
        bakes.push({ at: timers.now(), fixture: light.state().fixture,
          phase: light.fixtureConstruction().phase,
          detail: group.children.some(o => o.name.startsWith('detail:')) });
      }, fixture, brightness: 1, look: 'default', protocol: 2, budgetMs });
    const flush = async () => { await tick(); await new Promise(setImmediate); await tick(); };
    const runDetail = async () => { await timers.advance(); await flush(); };
    const compile = stage => { stage.change.apply(); stage.change.revert(); };
    const land = async stage => { stage.change.apply(); stage.done.resolve('staged'); await flush(); };
    const drain = async () => {
      for (let n = 0; stages.length; n++) {
        assert(n < 32, 'staged changes drain');
        const stage = stages.shift(); compile(stage); await land(stage);
      }
      await runDetail();
    };
    return { light, stages, timers, loaded, imports, bakes, state, win, group, compile, land, flush, runDetail, drain, close };
  } catch (error) { close(); throw error; }
}

async function detailFollowsRealStage(source = hostSource) {
  const h = await stagedHarness(source);
  try {
    h.light.apply('pendant_bar', 1);
    const stage = h.stages.shift();
    assert(stage, 'the rig goes through main\'s seam');
    assert.equal(h.light.state().venue.pending, true);
    const before = h.group.children.slice();
    h.compile(stage);
    assert.equal(h.light.fixtureConstruction().phase, 'current', 'compile cannot queue optional detail');
    await h.runDetail();
    assert.deepEqual(h.group.children, before, 'compile restores the current scene');
    assert.equal(h.light.fixtureConstruction().phase, 'current', 'compile cannot queue optional detail');
    assert.deepEqual(h.loaded, []);
    stage.change.apply(); await h.runDetail();
    assert.equal(h.light.fixtureConstruction().phase, 'current', 'hang alone is not the real follow-up');
    stage.done.resolve('staged'); await h.flush();
    assert.equal(h.light.fixtureConstruction().phase, 'loading', 'real follow-up must queue detail');
    assert.equal(h.light.state().venue.pending, true, 'detail pending joins staged readiness');
    await h.drain();
    assert.deepEqual(h.loaded, ['pendant_bar']);
    assert.equal(h.light.fixtureConstruction().phase, 'ready');
  } finally { h.close(); }
}

async function studioDefersDetail() {
  const h = await stagedHarness();
  try {
    h.light.apply('pendant_bar', 1);
    const stage = h.stages.shift(); h.compile(stage);
    h.win.__cinelight = true;
    h.win.dispatchEvent({ type: 'ob:cinelight' });
    await h.land(stage); await h.runDetail();
    assert.equal(h.light.state().fixture, 'canopy_panel');
    assert.equal(h.light.state().venue.pending, true);
    assert.equal(h.light.fixtureConstruction().phase, 'current');
    assert.deepEqual(h.loaded, []);
    h.win.__cinelight = false;
    h.win.dispatchEvent({ type: 'ob:cinelight' });
    await h.flush(); await h.drain();
    assert.deepEqual(h.loaded, ['pendant_bar']);
    assert.equal(h.light.state().fixture, 'pendant_bar');
  } finally { h.close(); }
}

async function rebuildSupersedesDetailStage() {
  const h = await stagedHarness();
  try {
    h.light.apply('pendant_bar', 1);
    const stale = h.stages.shift(); h.compile(stale);
    h.state.table = 'snooker_12ft';
    h.light.tableChanged(); await h.runDetail();
    const installed = h.group.children.slice();
    assert.deepEqual(h.loaded, ['pendant_bar'], 'the rebuilt table loads its real rig once');
    h.compile(stale); await h.land(stale); await h.drain();
    assert.deepEqual(h.group.children, installed, 'the older stage cannot restore the previous rig');
    assert.deepEqual(h.loaded, ['pendant_bar'], 'stale completion cannot restart or cancel current detail');
    assert.equal(h.light.fixtureConstruction().phase, 'ready');
  } finally { h.close(); }
}

async function initialBakeOnce(source = hostSource, { late = false, fixture = 'pendant_bar' } = {}) {
  const gate = late ? deferred() : null;
  const h = await stagedHarness(source, { fixture, importGate: gate });
  try {
    await h.flush();
    assert.equal(h.imports.length, 1, 'initial selection starts the import while its rig is still staged');
    assert.deepEqual(h.loaded, [], 'prefetch cannot build an uncommitted rig');
    await h.drain();
    if (late) {
      await h.timers.advance(120);
      assert.deepEqual(h.bakes, [], 'initial automatic bake must wait for final geometry');
      assert.equal(h.light.state().venue.pending, true);
      await h.timers.advance(75);
      gate.resolve(); await h.flush(); await h.runDetail();
    } else {
      await h.timers.advance(119);
      assert.deepEqual(h.bakes, [], 'coalescing must preserve the staged debounce');
      assert.equal(h.light.state().venue.pending, true);
      await h.timers.advance(1);
    }
    assert.equal(h.bakes.length, 1, 'final bake keeps the original deadline without another debounce');
    assert.equal(h.bakes[0].at, late ? 195 : 120);
    assert.equal(h.bakes[0].detail, true, 'the owed bake must see installed final geometry');
    assert.equal(h.bakes[0].phase, 'ready');
    assert.equal(h.light.state().venue.pending, false, 'readiness waits for the final bake');
    await h.timers.advance(250);
    assert.equal(h.bakes.length, 1, 'detail does not queue a second automatic boot bake');
  } finally { gate?.resolve(); await h.flush(); h.close(); }
}

async function laterChangesKeepDebounce(source = hostSource) {
  const gate = deferred();
  const h = await stagedHarness(source, { importGate: gate });
  try {
    h.light.apply('pendant_bar', 1); await h.drain();
    await h.timers.advance(120);
    assert.equal(h.bakes.length, 1, 'a later user change retains its ordinary intermediate bake');
    assert.equal(h.bakes[0].detail, false);
    gate.resolve(); await h.flush(); await h.runDetail();
    assert.equal(h.bakes.length, 1, 'a later detail install retains its debounce');
    await h.timers.advance(120);
    assert.equal(h.bakes.length, 2); assert.equal(h.bakes[1].detail, true);
  } finally { gate.resolve(); await h.flush(); h.close(); }
}

async function studioTimeoutKeepsBakeParked(source = hostSource) {
  const gate = deferred();
  const h = await stagedHarness(source, { fixture: 'pendant_bar', importGate: gate, budgetMs: 200 });
  try {
    await h.drain();
    h.win.__cinelight = true; h.win.dispatchEvent({ type: 'ob:cinelight' });
    await h.timers.advance(120);
    assert.equal(h.light.fixtureConstruction().pending, true);
    assert.deepEqual(h.bakes, []);
    await h.timers.advance(80);
    assert.equal(h.light.fixtureConstruction().reason, 'load-budget');
    assert.equal(h.light.fixtureConstruction().pending, false, 'the detail hold has ended');
    assert.deepEqual(h.bakes, [], 'the studio window alone must defer the bake after the detail budget expires');
    assert.equal(h.light.state().venue.pending, true);
    await h.timers.advance(500);
    assert.deepEqual(h.bakes, [], 'the bake must stay parked for the whole studio window');
    h.win.__cinelight = false; h.win.dispatchEvent({ type: 'ob:cinelight' });
    await h.flush(); await h.drain();
    await h.timers.advance(119); assert.deepEqual(h.bakes, []);
    await h.timers.advance(1);
    assert.deepEqual(h.bakes.map(b => [b.at, b.detail]), [[820, false]],
      'studio close releases exactly one debounced current-geometry bake');
    assert.equal(h.light.state().venue.pending, false);
    gate.resolve(); await h.flush(); await h.runDetail(); await h.timers.advance(500);
    assert.deepEqual(h.loaded, [], 'the expired import cannot install after studio close');
    assert.equal(h.bakes.length, 1, 'late import completion cannot add another bake');
  } finally { gate.resolve(); await h.flush(); h.close(); }
}

// An offline render (offline-render.js renderTimeline) owns the scene as the
// studio window does: a detail that resolves inside it parks, the load budget
// stops while it is parked, and the install lands after the render's release,
// never inside the release's own dispatch.
async function offlineRenderParksDetail(source = hostSource, leaf = leafBody) {
  const gate = deferred();
  const h = await stagedHarness(source, { fixture: 'pendant_bar', importGate: gate, budgetMs: 200, leaf });
  try {
    await h.drain();
    // renderTimeline fires the queued bake first, then opens its window.
    assert.equal(h.light.flushRebake(), true); h.win.__offlineRender = true;
    gate.resolve(); await h.flush(); await h.runDetail();
    assert.equal(h.light.fixtureConstruction().phase, 'parked', 'a detail that resolves inside an offline render must park');
    assert.deepEqual(h.loaded, [], 'a detail that resolves inside an offline render must park');
    await h.timers.advance(500);
    assert.equal(h.light.fixtureConstruction().phase, 'parked', 'a park outlived the load budget');
    assert.equal(h.light.fixtureConstruction().pending, true);
    assert.deepEqual(h.loaded, []); assert.deepEqual(h.bakes.map(b => b.detail), [false]);
    h.win.__offlineRender = false; h.win.dispatchEvent({ type: 'ob:offline-render' });
    assert.deepEqual(h.loaded, [], 'the detail installed inside the release dispatch');
    await h.flush();
    assert.deepEqual(h.loaded, ['pendant_bar'], 'the release must install the parked detail');
    assert.equal(h.light.fixtureConstruction().phase, 'ready');
    await h.timers.advance(119); assert.deepEqual(h.bakes.map(b => b.detail), [false]);
    await h.timers.advance(1);
    assert.deepEqual(h.bakes.map(b => b.detail), [false, true], 'one final-geometry bake after the release');
    assert.equal(h.light.state().venue.pending, false);
  } finally { gate.resolve(); await h.flush(); h.close(); }
}

// The studio park takes the same rule: a studio window longer than the load
// budget no longer ends the detail as unavailable; it installs at the close.
async function studioParkOutlastsBudget(source = hostSource) {
  const gate = deferred();
  const h = await stagedHarness(source, { fixture: 'pendant_bar', importGate: gate, budgetMs: 200 });
  try {
    await h.drain();
    h.win.__cinelight = true; h.win.dispatchEvent({ type: 'ob:cinelight' });
    gate.resolve(); await h.flush(); await h.runDetail();
    assert.equal(h.light.fixtureConstruction().phase, 'parked');
    await h.timers.advance(500);
    assert.equal(h.light.fixtureConstruction().phase, 'parked', 'a studio park outlived the load budget');
    assert.deepEqual(h.loaded, []); assert.deepEqual(h.bakes, []);
    h.win.__cinelight = false; h.win.dispatchEvent({ type: 'ob:cinelight' });
    await h.flush(); await h.drain(); await h.timers.advance(120);
    assert.deepEqual(h.loaded, ['pendant_bar']);
    assert.equal(h.light.fixtureConstruction().phase, 'ready');
    assert.deepEqual(h.bakes.map(b => b.detail), [true], 'one final-geometry bake after the studio close');
  } finally { gate.resolve(); await h.flush(); h.close(); }
}

// The studio's close announce precedes its restores (cinelight.js revert: the
// announce, then the graded materials, lights and environment, then
// 'ob:cinelight-restored'). A detail parked in the studio installs after them,
// never inside the announce.
async function studioCloseInstallsAfterRestores(source = hostSource, leaf = leafBody) {
  const gate = deferred();
  const h = await stagedHarness(source, { fixture: 'pendant_bar', importGate: gate, leaf });
  try {
    await h.drain();
    const rect = h.state.room.rectLight, native = rect.intensity;
    h.win.__cinelight = true; h.win.dispatchEvent({ type: 'ob:cinelight' });
    rect.intensity = native * 0.4; // graded by the studio
    gate.resolve(); await h.flush(); await h.runDetail();
    assert.equal(h.light.fixtureConstruction().phase, 'parked');
    const relit = [];
    h.win.addEventListener('ob:relight', () => relit.push(rect.intensity));
    h.win.__cinelight = false; h.win.dispatchEvent({ type: 'ob:cinelight' });
    assert.deepEqual(h.loaded, [], 'the detail installed inside the close announce, before the restores');
    rect.intensity = native; h.win.dispatchEvent({ type: 'ob:cinelight-restored' });
    await h.flush();
    assert.deepEqual(h.loaded, ['pendant_bar'], 'the close must install the parked detail');
    assert.equal(h.light.fixtureConstruction().phase, 'ready');
    assert.deepEqual(relit, [native], 'the install announced its change before the restores');
  } finally { gate.resolve(); await h.flush(); h.close(); }
}

// A park keeps what is left of the budget: after the release, a detail that
// still waits for its fade has the rest of the budget, not all of it again.
async function parkKeepsBudgetLeft(source = hostSource) {
  const gate = deferred();
  const h = await stagedHarness(source, { fixture: 'pendant_bar', importGate: gate, budgetMs: 200 });
  try {
    await h.drain(); await h.timers.advance(100);
    assert.equal(h.light.flushRebake(), true); h.win.__offlineRender = true;
    gate.resolve(); await h.flush(); await h.runDetail();
    assert.equal(h.light.fixtureConstruction().phase, 'parked');
    await h.timers.advance(1000);
    h.win.__lampfade = null;
    h.win.__offlineRender = false; h.win.dispatchEvent({ type: 'ob:offline-render' }); await h.flush();
    assert.equal(h.light.fixtureConstruction().phase, 'waiting-for-fade');
    await h.timers.advance(99);
    assert.equal(h.light.fixtureConstruction().pending, true, 'the rest of the budget was cut short');
    await h.timers.advance(1);
    assert.equal(h.light.fixtureConstruction().reason, 'load-budget', 'the park restarted the whole budget');
    assert.deepEqual(h.loaded, []);
  } finally { gate.resolve(); await h.flush(); h.close(); }
}

if (process.argv.includes('--selftest')) {
  test('plant: optional detail in compile apply violates the real-stage boundary', async () => {
    const plant = hostSource.replace('change.commit(); queueFixtureDetail(next, initialDetail);', 'change.commit();')
      .replace('        appliedFixture = next;', '        appliedFixture = next; queueFixtureDetail(next);');
    assert.notEqual(plant, hostSource);
    await assert.rejects(detailFollowsRealStage(plant), /compile cannot queue optional detail/);
  });
  test('plant: omitted real-stage follow-up leaves detail unloaded', async () => {
    const plant = hostSource.replace('change.commit(); queueFixtureDetail(next, initialDetail);', 'change.commit();');
    assert.notEqual(plant, hostSource);
    await assert.rejects(detailFollowsRealStage(plant), /real follow-up must queue detail/);
  });
  test('plant: eager construction fails even when its import was prefetched', async () => {
    const eager = hostBody.replace('fixtureDetailTimer = setTimeout(async () => {',
      'fixtureDetailTimer = (async () => {').replace('    }, 0);', '    })();');
    assert.notEqual(eager, hostBody);
    await assert.rejects(constructionDefersAfterPrefetch(eager), /construction must remain queued/);
  });
  test('plant: expired import cannot be accepted by removing pending guard', async () => {
    const stale = hostBody.replace(' && fixtureDetail.pending', '');
    assert.notEqual(stale, hostBody);
    await assert.rejects(lateImportCannotInstall(stale));
  });
  test('plant: placeholder must not report ready', () => {
    const falseReady = hostBody.replace("    report('loading');", "    report('ready');");
    assert.notEqual(falseReady, hostBody);
    assert.throws(() => pendingIsHonest(falseReady));
  });
  test('plant: omitting fade adoption fails the installed appearance check', async () => {
    const flash = leafBody.replace('        fade.refresh();', '        /* planted omission */');
    assert.notEqual(flash, leafBody);
    await assert.rejects(installedFadeIsCurrent(flash));
  });
  test('plant: early imports for another fixture are refused', async () => {
    const plant = hostBody.replace("    if (next !== 'pendant_bar' && next !== 'perimeter_ring') return null;", '');
    assert.notEqual(plant, hostBody);
    await assert.rejects(onlyMetalPrefetches(plant), /other fixtures never start/);
  });
  test('plant: waiting until real commit to import loses the staging overlap', async () => {
    const plant = hostSource.replace('    prefetchFixtureDetail(next); // overlap the optional import with main\'s rig staging', '');
    assert.notEqual(plant, hostSource);
    await assert.rejects(initialBakeOnce(plant), /initial selection starts the import/);
  });
  test('plant: the old two-bake boot path fails the final-geometry transaction', async () => {
    const plant = hostSource.replace(' || fixtureDetailBakePending()', '')
      .replace('if (!initial || venue.rebakePending !== true) scheduleRebake();', 'scheduleRebake();');
    assert.notEqual(plant, hostSource);
    await assert.rejects(initialBakeOnce(plant, { late: true }), /initial automatic bake must wait/);
  });
  test('plant: resetting the detail debounce misses the already owed deadline', async () => {
    const plant = hostSource.replace('if (!initial || venue.rebakePending !== true) scheduleRebake();', 'scheduleRebake();');
    assert.notEqual(plant, hostSource);
    await assert.rejects(initialBakeOnce(plant, { late: true }), /final bake keeps the original deadline/);
  });
  test('plant: omitting the final automatic bake cannot settle readiness', async () => {
    const plant = hostSource.replace('    fireRebake();\n  };', '    /* planted missing final bake */\n  };');
    assert.notEqual(plant, hostSource);
    await assert.rejects(initialBakeOnce(plant), /final bake keeps the original deadline/);
  });
  test('plant: treating a later fixture change as boot changes its existing debounce', async () => {
    const plant = hostSource.replace('  fixtureDetailBoot = false;', '  /* planted missing boot boundary */');
    assert.notEqual(plant, hostSource);
    await assert.rejects(laterChangesKeepDebounce(plant), /later user change retains/);
  });
  test('plant: missing studio bake deferral is caught after the detail budget expires', async () => {
    const guard = 'const fireRebake = () => { if (rigWindowOpen() || offlineRenderOpen()) {';
    assert.equal(hostSource.split(guard).length, 2, 'one studio bake guard');
    const plant = hostSource.replace(guard, 'const fireRebake = () => { if (offlineRenderOpen()) {');
    await assert.rejects(studioTimeoutKeepsBakeParked(plant),
      /the studio window alone must defer the bake after the detail budget expires/);
  });
  test('plant: an install that ignores the offline render is caught', async () => {
    const term = 'const parked = s => s.studio || s.offlineRender;';
    assert.equal(leafBody.split(term).length, 2, 'one offline park term');
    const plant = leafBody.replace(term, 'const parked = s => s.studio;');
    await assert.rejects(offlineRenderParksDetail(hostSource, plant), /must park/);
  });
  test('plant: an install inside the render release dispatch is caught', async () => {
    const queued = 'const afterRender = () => { parks++; queueMicrotask(attempt); };';
    assert.equal(leafBody.split(queued).length, 2, 'one queued release retry');
    const plant = leafBody.replace(queued, 'const afterRender = () => { parks++; attempt(); };');
    await assert.rejects(offlineRenderParksDetail(hostSource, plant), /inside the release dispatch/);
  });
  test('plant: an install inside the studio close announce is caught', async () => {
    const queued = 'const afterStudio = () => { parks++; queueMicrotask(attempt); };';
    assert.equal(leafBody.split(queued).length, 2, 'one queued studio retry');
    const plant = leafBody.replace(queued, 'const afterStudio = () => { parks++; attempt(); };');
    await assert.rejects(studioCloseInstallsAfterRestores(hostSource, plant), /inside the close announce/);
  });
  test('plant: a load budget that runs through a park is caught', async () => {
    const pause = "if (phase === 'parked') {";
    assert.equal(hostSource.split(pause).length, 2, 'one park pause');
    const plant = hostSource.replace(pause, 'if (false) {');
    await assert.rejects(offlineRenderParksDetail(plant), /park outlived the load budget/);
  });
  test('plant: a prepared detail install that still announces is caught', async () => {
    const term = "if (install?.silent !== true) window.dispatchEvent(new CustomEvent('ob:relight'));";
    assert.equal(hostBody.split(term).length, 2, 'one detail announcement site');
    const plant = hostBody.replace(term, "window.dispatchEvent(new CustomEvent('ob:relight'));");
    await assert.rejects(seamAfterSignal(plant), /announces nothing/);
  });
  test('plant: a detail that skips the seam after the startup signal is caught', async () => {
    const term = 'prepare: (group, alive) => (startup?.done === true';
    assert.equal(hostBody.split(term).length, 2, 'one seam line');
    const plant = hostBody.replace(term, 'prepare: (group, alive) => (false');
    await assert.rejects(seamAfterSignal(plant), /compiled through the seam/);
  });
  test('plant: a detail installed before its compile settles is caught', async () => {
    const term = "compiling = true; report('compiling');";
    assert.equal(leafBody.split(term).length, 2, 'one compile start');
    const plant = leafBody.replace(term, 'install(built, previous, true); return;');
    await assert.rejects(seamAfterSignal(hostBody, plant), /installed before its compile/);
  });
  test('plant: a compile that a park passed over cannot install', async () => {
    const term = 'if (stopped || epoch !== parks || !current()) return null;';
    assert.equal(leafBody.split(term).length, 2, 'one install condition');
    const plant = leafBody.replace(term, 'if (stopped || !current()) return null;');
    await assert.rejects(parkedCompileInstallsNothing(hostBody, plant), /a park passed over/);
  });
  test('plant: a detail that reads the startup signal when it is queued is caught', async () => {
    const term = 'prepare: (group, alive) => (startup?.done === true', queued = "    report('loading');";
    assert.equal(hostBody.split(term).length, 2, 'one seam line');
    assert.equal(hostBody.split(queued).length, 2, 'one queued report');
    const plant = hostBody.replace(queued, queued + ' const signalAtQueue = startup?.done === true;')
      .replace(term, 'prepare: (group, alive) => (signalAtQueue');
    await assert.rejects(signalReadAtInstall(plant), /must be compiled through the seam/);
  });
  test('plant: an install without parallel compile that announces is caught', async () => {
    const term = 'held = false; install(built, live, true); return;';
    assert.equal(leafBody.split(term).length, 2, 'one fresh install');
    const plant = leafBody.replace(term, 'held = false; install(built, live, !inline); return;');
    await assert.rejects(noParallelCompileInstallsInTask(hostBody, plant), /announces nothing/);
  });
  test('plant: a settle whose guard ends nothing is caught', async () => {
    const term = "if (!stopped) { stop(); report('unavailable', thrown?.message || 'construction-error'); }";
    assert.equal(leafBody.split(term).length, 2, 'one settle guard');
    const plant = leafBody.replace(term, '/* planted: the guard ends nothing */');
    await assert.rejects(throwInsideSettle(hostBody, plant), /must end the detail/);
  });
  test('plant: a lent alive() that ignores an offline render is caught', async () => {
    const term = 'startup.prepare(group, () => alive() && !rigWindowOpen() && !offlineRenderOpen())';
    assert.equal(hostBody.split(term).length, 2, 'one lent alive');
    const plant = hostBody.replace(term, 'startup.prepare(group, alive)');
    await assert.rejects(offlineRenderCancelsCompile(plant), /must cancel it/);
  });
} else {
  test('integrated host loads detail only after its real staged commit', () => detailFollowsRealStage());
  test('integrated host keeps optional detail out of the studio window', studioDefersDetail);
  test('integrated host discards stale detail work after a table rebuild', rebuildSupersedesDetailStage);
  test('optional geometry starts after the synchronous lighting continuation', () => startsAfterLighting());
  test('prefetch overlaps staging while construction remains in its later task', () => constructionDefersAfterPrefetch());
  test('only pendant and ring selections prefetch the detail leaf', () => onlyMetalPrefetches());
  test('initial pendant detail uses one final-geometry bake at the owed deadline', () => initialBakeOnce());
  test('initial ring detail uses one final-geometry bake at the owed deadline', () => initialBakeOnce(hostSource, { fixture: 'perimeter_ring' }));
  test('a late initial import releases the owed bake without another debounce', () => initialBakeOnce(hostSource, { late: true }));
  test('a later fixture change retains its ordinary debounce', () => laterChangesKeepDebounce());
  test('integrated selections of every other fixture do not import metal detail', async () => {
    const h = await stagedHarness();
    try {
      for (const fixture of ['canopy_panel', 'snooker_luminaire', 'carom_luminaire', 'joy_lowrect', 'pdt_studio', 'unknown']) {
        h.light.apply(fixture, 1); await h.drain();
        assert.deepEqual(h.imports, [], 'no metal import for ' + fixture);
      }
    } finally { h.close(); }
  });
  test('a rejected early import is handled before commit and bakes the current fallback once', async () => {
    const h = await stagedHarness(hostSource, { fixture: 'pendant_bar', importError: true });
    try {
      await h.flush(); assert.equal(h.imports.length, 1); assert.deepEqual(h.loaded, []);
      await h.drain();
      assert.equal(h.light.fixtureConstruction().reason, 'geometry-load-or-build');
      await h.timers.advance(120);
      assert.deepEqual(h.bakes.map(b => b.detail), [false]);
      assert.equal(h.light.state().venue.pending, false);
      await h.timers.advance(5000); assert.equal(h.imports.length, 1);
    } finally { h.close(); }
  });
  test('the unchanged load budget releases the current fallback bake and refuses late installation', async () => {
    const gate = deferred();
    const h = await stagedHarness(hostSource, { fixture: 'pendant_bar', importGate: gate, budgetMs: 200 });
    try {
      await h.drain(); await h.timers.advance(120);
      assert.deepEqual(h.bakes, []); assert.equal(h.light.state().venue.pending, true);
      await h.timers.advance(80);
      assert.equal(h.light.fixtureConstruction().reason, 'load-budget');
      assert.deepEqual(h.bakes.map(b => [b.at, b.detail]), [[200, false]]);
      assert.equal(h.light.state().venue.pending, false);
      gate.resolve(); await h.flush(); await h.runDetail();
      assert.deepEqual(h.loaded, []); assert.equal(h.bakes.length, 1);
    } finally { gate.resolve(); await h.flush(); h.close(); }
  });
  test('a newer staged landing keeps its full debounce when initial detail completes', async () => {
    const gate = deferred();
    const h = await stagedHarness(hostSource, { fixture: 'pendant_bar', importGate: gate });
    try {
      await h.drain(); await h.timers.advance(100);
      h.light.apply('perimeter_ring', 1); await h.drain();
      gate.resolve(); await h.flush(); await h.runDetail();
      await h.timers.advance(119); assert.deepEqual(h.bakes, []);
      await h.timers.advance(1);
      assert.deepEqual(h.loaded, ['perimeter_ring']);
      assert.deepEqual(h.bakes.map(b => [b.at, b.fixture, b.detail]), [[220, 'perimeter_ring', true]]);
    } finally { gate.resolve(); await h.flush(); h.close(); }
  });
  test('a newer brightness request keeps its own deadline when initial detail completes', async () => {
    const gate = deferred();
    const h = await stagedHarness(hostSource, { fixture: 'pendant_bar', importGate: gate });
    try {
      await h.drain(); await h.timers.advance(80);
      h.light.apply('pendant_bar', 1.2); await h.drain();
      gate.resolve(); await h.flush(); await h.runDetail();
      await h.timers.advance(119); assert.deepEqual(h.bakes, []);
      await h.timers.advance(1);
      assert.deepEqual(h.bakes.map(b => [b.at, b.detail]), [[200, true]]);
    } finally { gate.resolve(); await h.flush(); h.close(); }
  });
  test('an explicit flush during initial loading stays immediate and still requires a final bake', async () => {
    const gate = deferred();
    const h = await stagedHarness(hostSource, { fixture: 'pendant_bar', importGate: gate });
    try {
      await h.drain(); assert.equal(h.light.flushRebake(), true);
      assert.deepEqual(h.bakes.map(b => b.detail), [false]);
      assert.equal(h.light.state().venue.pending, true);
      gate.resolve(); await h.flush(); await h.runDetail(); await h.timers.advance(120);
      assert.deepEqual(h.bakes.map(b => b.detail), [false, true]);
      assert.equal(h.light.state().venue.pending, false);
    } finally { gate.resolve(); await h.flush(); h.close(); }
  });
  test('a canceled fallback bake is not revived by a timeout', async () => {
    const gate = deferred();
    const h = await stagedHarness(hostSource, { fixture: 'pendant_bar', importGate: gate, budgetMs: 200 });
    try {
      await h.drain(); assert.equal(h.light.cancelRebake(), true);
      await h.timers.advance(200);
      assert.equal(h.light.fixtureConstruction().reason, 'load-budget');
      assert.equal(h.light.state().venue.pending, false); assert.deepEqual(h.bakes, []);
    } finally { gate.resolve(); await h.flush(); h.close(); }
  });
  test('detail installed after cancel requests the now-missing final bake', async () => {
    const gate = deferred();
    const h = await stagedHarness(hostSource, { fixture: 'pendant_bar', importGate: gate });
    try {
      await h.drain(); assert.equal(h.light.cancelRebake(), true);
      gate.resolve(); await h.flush(); await h.runDetail();
      assert.equal(h.light.state().venue.pending, true); assert.deepEqual(h.bakes, []);
      await h.timers.advance(120);
      assert.deepEqual(h.bakes.map(b => b.detail), [true]);
    } finally { gate.resolve(); await h.flush(); h.close(); }
  });
  test('held debounce is still released only by explicit flush', async () => {
    const h = await stagedHarness(hostSource, { fixture: 'pendant_bar' });
    try {
      h.light.holdDebounce(true); await h.drain(); await h.timers.advance(500);
      assert.equal(h.light.fixtureConstruction().phase, 'ready'); assert.deepEqual(h.bakes, []);
      assert.equal(h.light.state().venue.pending, true); assert.equal(h.light.flushRebake(), true);
      assert.deepEqual(h.bakes.map(b => b.detail), [true]);
    } finally { h.close(); }
  });
  test('studio ownership defers both initial detail and its owed bake', async () => {
    const gate = deferred();
    const h = await stagedHarness(hostSource, { fixture: 'pendant_bar', importGate: gate });
    try {
      await h.drain();
      h.win.__cinelight = true; h.win.dispatchEvent({ type: 'ob:cinelight' });
      gate.resolve(); await h.flush(); await h.runDetail();
      assert.equal(h.light.fixtureConstruction().phase, 'parked');
      assert.equal(h.light.flushRebake(), false);
      await h.timers.advance(300); assert.deepEqual(h.bakes, []); assert.deepEqual(h.loaded, []);
      h.win.__cinelight = false; h.win.dispatchEvent({ type: 'ob:cinelight' });
      await h.flush(); await h.drain(); await h.timers.advance(120);
      assert.deepEqual(h.bakes.map(b => b.detail), [true]);
    } finally { gate.resolve(); await h.flush(); h.close(); }
  });
  test('studio ownership still defers the owed bake after the initial detail budget expires',
    () => studioTimeoutKeepsBakeParked());
  test('an offline render parks the detail install until its release, past the load budget',
    () => offlineRenderParksDetail());
  test('a studio park past the load budget still installs at the close', () => studioParkOutlastsBudget());
  test('a studio close installs the parked detail after the studio restores', () => studioCloseInstallsAfterRestores());
  test('the load budget resumes with what was left after a park', () => parkKeepsBudgetLeft());
  const realBuilder = new Function('THREE', 'CEIL_Y', leafSource.slice(
    leafSource.indexOf('// GH-999: construction for the two metal fixture families.'), leafEnd)
    + '\nreturn buildPendantMeshes;')(THREE, 2.45);
  test('real deferred installation adds opaque rendering only after landing and releases it on a fixture swap', async () => {
    const h = harness({ withScene: true, fadeValue: 1, build: (_fixture, rig) => realBuilder(rig) });
    const before = h.scene.onBeforeRender, after = h.scene.onAfterRender;
    h.queue();
    assert.strictEqual(h.scene.onBeforeRender, before);
    h.land(); await h.timers.advance();
    assert.equal(h.runner.status.phase, 'ready');
    const authored = h.runner.group.children;
    assert.equal(authored.length, 12);
    const camera = new THREE.PerspectiveCamera(50, 1.6, 0.01, 100);
    camera.position.set(3.5, 1, -3.5); camera.lookAt(0, 1, 0);
    h.scene.updateMatrixWorld(true); camera.updateMatrixWorld(true);
    h.scene.onBeforeRender({ xr: { isPresenting: false } }, h.scene, camera, null);
    assert.equal(h.runner.group.children.length, 6);
    h.scene.onAfterRender(null, h.scene, camera);
    assert.strictEqual(h.runner.group.children, authored);
    h.activate('perimeter_ring');
    assert.strictEqual(h.scene.onBeforeRender, before);
    assert.strictEqual(h.scene.onAfterRender, after);
    h.unchangedLights();
  });
  test('failed fade adoption after aggregation setup rolls back the original scene and hooks', async () => {
    const h = harness({ withScene: true, refreshError: true, build: (_fixture, rig) => realBuilder(rig) });
    const before = h.scene.onBeforeRender, after = h.scene.onAfterRender;
    h.queue(); h.land(); await h.timers.advance();
    assert.equal(h.runner.status.phase, 'unavailable');
    assert.strictEqual(h.runner.group, h.initial.group);
    assert.strictEqual(h.initial.group.parent, h.root);
    assert.strictEqual(h.scene.onBeforeRender, before);
    assert.strictEqual(h.scene.onAfterRender, after);
    h.unchangedLights(); h.onlyPersistentListener();
  });
  test('current geometry remains while loading, and current brightness wins', async () => {
    const wait = deferred(); let module;
    const h = harness({ load: m => { module = m; return wait.promise; } });
    h.queue(); h.land(); await h.timers.advance();
    assert.strictEqual(h.runner.group, h.initial.group); assert.equal(h.runner.status.pending, true);
    h.state.brightness = 1.4;
    wait.resolve(module); await tick();
    assert.equal(h.runner.status.phase, 'ready');
    assert.deepEqual(h.runner.faces[0].material.color.toArray(), [9, 8, 7].map(c => c * 1.4 * 0.75));
    h.unchangedLights();
  });
  test('switching fixture cancels old work and retains the new family', async () => {
    const wait = deferred(); let module;
    const h = harness({ load: m => { module = m; return wait.promise; } });
    h.queue(); h.land(); await h.timers.advance();
    h.activate('perimeter_ring'); await h.timers.advance();
    wait.resolve(module); await tick();
    assert.deepEqual(h.constructions, ['perimeter_ring']);
    assert.equal(h.runner.status.fixture, 'perimeter_ring'); assert.equal(h.runner.status.phase, 'ready');
    h.unchangedLights(); h.onlyPersistentListener();
  });
  test('a same-id table rebuild supersedes the old group', async () => {
    const wait = deferred(); let module;
    const h = harness({ load: m => { module = m; return wait.promise; } });
    h.queue(); h.land(); await h.timers.advance();
    const replacement = h.activate('pendant_bar'); await h.timers.advance();
    wait.resolve(module); await tick();
    assert.equal(h.constructions.length, 1);
    assert(h.disposed.includes(replacement.group));
    assert(!h.disposed.includes(h.initial.group));
  });
  test('switching to a different fixture family cancels all new work', async () => {
    const h = harness(); h.queue(); h.activate('canopy_panel'); h.land(); await h.timers.advance(100);
    assert.equal(h.events.length, 0); assert.equal(h.runner.status.phase, 'current');
    assert.equal(h.runner.status.pending, false); assert.equal(h.timers.count(), 0);
  });
  test('late import after its unchanged budget cannot install', () => lateImportCannotInstall());
  test('import failure retains the current geometry without a retry', async () => {
    const h = harness({ load: () => Promise.reject(new Error('missing leaf')) });
    h.queue(); h.land(); await h.timers.advance(); await h.timers.advance(100);
    assert.strictEqual(h.runner.group, h.initial.group); assert.equal(h.runner.status.phase, 'unavailable');
    assert.equal(h.events.filter(e => e === 'load').length, 1); assert.equal(h.timers.count(), 0);
  });
  test('stale namespace degrades without constructing a partial replacement', async () => {
    const h = harness({ load: () => Promise.resolve({ FIXTURE_GEOMETRY_VERSION: 0 }) });
    h.queue(); h.land(); await h.timers.advance();
    assert.equal(h.runner.status.reason, 'stale-geometry-leaf');
    assert.strictEqual(h.runner.group, h.initial.group); assert.equal(h.constructions.length, 0);
  });
  test('stale fade capability waits without a geometry build and releases on its event', async () => {
    const h = harness({ fadeReady: false }); h.queue(); h.land(); await h.timers.advance();
    assert.equal(h.runner.status.phase, 'waiting-for-fade'); assert.equal(h.runner.status.pending, true);
    assert.equal(h.constructions.length, 0);
    h.publishFade();
    assert.equal(h.runner.status.phase, 'ready'); assert.equal(h.constructions.length, 1);
    h.onlyPersistentListener();
  });
  test('missing fade capability expires and cannot restart after the cap', async () => {
    const h = harness({ fadeReady: false }); h.queue(); h.land(); await h.timers.advance();
    await h.timers.advance(50); h.publishFade();
    assert.equal(h.runner.status.reason, 'load-budget'); assert.equal(h.constructions.length, 0);
    assert.strictEqual(h.runner.group, h.initial.group); h.onlyPersistentListener();
  });
  test('studio ownership parks construction and resumes only after closing', async () => {
    const h = harness({ studio: true }); h.queue(); h.land(); await h.timers.advance();
    assert.equal(h.runner.status.phase, 'parked'); assert.equal(h.constructions.length, 0);
    h.setStudio(false); await tick(); assert.equal(h.runner.status.phase, 'ready');
    assert.equal(h.constructions.length, 1); h.onlyPersistentListener();
  });
  test('studio opening during an import prevents its late construction', async () => {
    const wait = deferred(); let module;
    const h = harness({ load: m => { module = m; return wait.promise; } });
    h.queue(); h.land(); await h.timers.advance(); h.setStudio(true);
    wait.resolve(module); await tick();
    assert.equal(h.runner.status.phase, 'parked'); assert.equal(h.constructions.length, 0);
    h.setStudio(false); await tick(); assert.equal(h.runner.status.phase, 'ready');
    assert.equal(h.events.filter(e => e === 'load').length, 1);
  });
  test('pending construction is included in both venue-readiness branches', () => {
    pendingIsHonest();
    assert.equal(hostSource.split('pending: fixtureDetail.pending || venue.pending').length, 3);
  });
  test('existing root transform and visibility survive installation', async () => {
    const h = harness(); const old = h.initial.group;
    old.position.set(1, 2, 3); old.rotation.y = 0.4; old.scale.set(2, 3, 4);
    old.updateMatrix(); old.matrixAutoUpdate = false; old.visible = false; old.layers.set(2);
    h.queue(); h.land(); await h.timers.advance();
    const next = h.runner.group;
    assert.deepEqual(next.position.toArray(), old.position.toArray());
    assert.deepEqual(next.quaternion.toArray(), old.quaternion.toArray());
    assert.deepEqual(next.matrix.toArray(), old.matrix.toArray());
    assert.equal(next.matrixAutoUpdate, false); assert.equal(next.visible, false); assert.equal(next.layers.mask, old.layers.mask);
  });
  test('replacement adopts the current partial fade before relight', () => installedFadeIsCurrent());
  test('fully faded replacement stays hidden before any relight consumer', async () => {
    const h = harness({ fadeValue: 0 }); h.queue(); h.land(); await h.timers.advance();
    assert.equal(h.runner.status.phase, 'ready'); assert.equal(h.runner.faces[0].material.visible, false);
  });
  test('a failed fade handoff rolls back the entire geometry replacement', async () => {
    const h = harness({ refreshError: true }); h.queue(); h.land(); await h.timers.advance();
    assert.strictEqual(h.runner.group, h.initial.group); assert.strictEqual(h.runner.faces, h.initial.faces);
    assert.equal(h.runner.status.phase, 'unavailable'); assert.equal(h.root.children.length, h.lights.length + 1);
    assert.equal(h.disposed.length, 1); assert.notStrictEqual(h.disposed[0], h.initial.group);
    assert(!h.events.includes('rebake')); h.unchangedLights(); h.onlyPersistentListener();
  });
  test('invalid geometry leaves no partly installed replacement', async () => {
    const h = harness({ build: () => ({ group: new THREE.Group(), faces: [] }) });
    h.queue(); h.land(); await h.timers.advance();
    assert.strictEqual(h.runner.group, h.initial.group); assert.equal(h.runner.status.phase, 'unavailable');
    assert.equal(h.disposed.length, 1); h.onlyPersistentListener();
  });
  test('loss of room ownership prevents any late replacement', async () => {
    const wait = deferred(); let module;
    const h = harness({ load: m => { module = m; return wait.promise; } });
    h.queue(); h.land(); await h.timers.advance(); h.replaceOwner();
    wait.resolve(module); await tick(); await h.timers.advance(50);
    assert.equal(h.constructions.length, 0); assert.strictEqual(h.runner.group, h.initial.group);
  });
  test('post-install side-effect failure is distinct from current-geometry fallback', async () => {
    const h = harness({ afterChange: () => { throw new Error('planted venue failure'); } });
    h.queue(); h.land(); await h.timers.advance();
    assert.notStrictEqual(h.runner.group, h.initial.group);
    assert.equal(h.runner.status.phase, 'failed-after-install');
    assert.equal(h.runner.status.reason, 'post-install-effects'); assert.equal(h.runner.status.pending, false);
  });
  test('no supplied budget means no new leaf import', async () => {
    // Explicit NaN avoids the test helper's default value.
    const missing = harness({ budget: NaN }); assert.equal(missing.prefetch(), null);
    missing.queue(); missing.land(); await missing.timers.advance();
    assert.equal(missing.runner.status.reason, 'missing-load-budget'); assert.equal(missing.events.length, 0);
  });
  test('the detailed leaf is never a static lighting import', () => {
    assert(!/^import\s.*(?:from\s*)?['"].*pendantfixtures\.js['"]/m.test(hostSource));
    assert.equal(hostSource.split(importLine).length, 2);
  });
  test('a boot detail announces once, before the startup signal; after it the same detail compiles through the seam and announces nothing', async () => {
    for (const fixture of ['pendant_bar', 'perimeter_ring']) {
      await bootDetailBeforeSignal(hostBody, fixture);
      await seamAfterSignal(hostBody, leafBody, fixture);
    }
  });
  test('the startup signal is read at the install, not when the detail was queued', () => signalReadAtInstall());
  test('without the seam the detail installs and announces as before', () => noSeamInstallsAsBefore());
  test('a compile whose fixture was replaced installs nothing', () => supersededCompileInstallsNothing());
  test('a studio window or an offline render over the compile installs nothing; the release compiles again',
    () => parkedCompileInstallsNothing());
  test('where the seam exists a refused, stale or expired compile keeps the current fixture', () => refusedCompileKeepsCurrent());
  test('without parallel compile the detail installs in the task, from a fresh snapshot, and announces nothing',
    () => noParallelCompileInstallsInTask());
  test('a throw inside settle frees the group and leaves no pending phase or unhandled rejection', () => throwInsideSettle());
  test('an offline render that starts inside the compile cancels it; the release compiles again', () => offlineRenderCancelsCompile());
  test("the rig wire keeps main's staged announcement and the boot detail's; no furniture install announces after the signal", () => {
    assert.equal(hostSource.split("dispatchEvent(new CustomEvent('ob:relight'").length - 1, 2, 'two announcement sites');
    assert.equal(hostSource.split("if (late) window.dispatchEvent(new CustomEvent('ob:relight'));").length, 2, "main's one staged site");
    assert.equal(hostSource.split("if (install?.silent !== true) window.dispatchEvent(new CustomEvent('ob:relight'));").length, 2,
      'the detail announces only an install that is not silent');
    const a = hostSource.indexOf('    const attach = (prepared) => {'), b = hostSource.indexOf('    const prepare = async () => {', a);
    assert(a > 0 && b > a && !hostSource.slice(a, b).includes('ob:relight'), 'the luminaire attach announces nothing');
  });
}
