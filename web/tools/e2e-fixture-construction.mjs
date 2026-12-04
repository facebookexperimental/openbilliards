// Copyright (c) Meta Platforms, Inc. and affiliates.

// GH-998: measure the shipped fixture geometry against its provenance twin.
// Rays prove that the diffuser sits in an opening, and connected triangle
// spans prove that the suspension reaches both mating surfaces. A mesh-count
// check alone would accept the original floating rods and solid boxes.
// Run through run-gate.mjs --band <assigned range> --no-canary --no-belt.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchChrome, spawnStaticServer, stopStaticServer, sleep } from './cdp.mjs';
import { bootCell, waitSettled } from './lib/lighting-matrix.mjs';
import { checkFixtureLiveSwitch } from './lib/fixture-disposal-observer.mjs';

export const PORT_INVENTORY = { http: 1, cdp: 1 };
export const PORT_FLAGS = {};

/** Serialized into the real app; it never creates replacement geometry. */
export async function measureConstruction(doc) {
  const THREE = await import('three');
  const room = await import('./scene/room.js');
  const { scene, renderer, camera } = window.__dbg;
  const state = __lighting.state(), canopy = state.fixture === 'canopy_panel';
  const p = Object.fromEntries(Object.entries(doc.parameters).map(([k, v]) => [k, v.mm / 1000]));
  const tol = doc.gate_tolerance_mm / 1000, checks = [];
  const check = (id, ok, got, want) => checks.push({ id, ok: !!ok, got, want });
  const near = (a, b) => Number.isFinite(a) && Math.abs(a - b) <= tol;
  const lr = room.activeRoom.instance.lightRefs;
  const meshes = canopy ? [lr.hood, lr.lampFace, ...lr.rods] : __lighting.fixtureMeshes();
  const faces = canopy ? [lr.lampFace] : meshes.filter((m) => m.material.isMeshBasicMaterial);
  const housings = canopy ? [lr.hood] : meshes.filter((m) => !m.material.isMeshBasicMaterial
    && (/^obStudioHousing/.test(m.name) || m.geometry.type === 'BoxGeometry'));
  const supports = canopy ? lr.rods.filter((m) => m.name !== 'obCanopyPower')
    : meshes.filter((m) => /^obStudioSuspension/.test(m.name) || m.geometry.type === 'CylinderGeometry');
  const power = meshes.filter((m) => /Power$/.test(m.name));
  const optics = (canopy ? [doc.canopy.optical_mm] : doc.studio.optical_mm)
    .map((o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v / 1000])));
  __test.setManual(true); __lampfade.force(1);
  __test.camera(-2.1, 0.34, 1.35, 0, 1.31, 0, 53); __test.renderAt(0);
  scene.updateMatrixWorld(true);

  const rawLights = () => {
    const out = []; scene.traverse((o) => {
      if (o.isRectAreaLight) out.push({ visible: o.visible, w: o.width, d: o.height,
        p: o.position.toArray(), q: o.quaternion.toArray(), color: o.color.toArray(), intensity: o.intensity });
    }); return out;
  };
  const lightsBefore = rawLights();
  const live = lightsBefore.filter((o) => o.visible);
  const profile = __lighting.profile(state.fixture, state.brightness, state.look);
  check('optical rectangles and transforms', live.length === optics.length && live.every((l, i) => {
    const e = optics[i]; return l.w === e.w && l.d === e.d && l.p.every((v, j) => v === [e.x, e.y, e.z][j]);
  }), live, optics);
  check('live radiance equals lighting-owned profile', live.length === profile.emitters.length && live.every((l, i) => {
    const e = profile.emitters[i], c = new THREE.Color(e.color).toArray();
    return l.intensity === e.intensity && l.color.every((v, j) => v === c[j]);
  }), live.map((l) => ({ intensity: l.intensity, color: l.color })), profile.emitters);
  check('parameter twin', room.FIXTURE_CONSTRUCTION && Object.keys(p).every((k) => room.FIXTURE_CONSTRUCTION[k] === p[k]),
    room.FIXTURE_CONSTRUCTION ?? null, p);
  check('one housing and lens per emitter', housings.length === optics.length && faces.length === optics.length,
    { housings: housings.length, lenses: faces.length }, optics.length);

  const vertices = (m) => {
    const a = m.geometry.attributes.position, out = [];
    for (let i = 0; i < a.count; i++) out.push(new THREE.Vector3().fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld));
    return out;
  };
  const box = (m) => new THREE.Box3().setFromPoints(vertices(m));
  const triangles = (m) => {
    const a = vertices(m), ix = m.geometry.index?.array, n = ix?.length ?? a.length, out = [];
    for (let i = 0; i < n; i += 3) out.push([a[ix ? ix[i] : i], a[ix ? ix[i + 1] : i + 1], a[ix ? ix[i + 2] : i + 2]]);
    return out;
  };
  const hit = (m, x, y, z) => new THREE.Raycaster(new THREE.Vector3(x, y, z), new THREE.Vector3(0, 1, 0))
    .intersectObject(m, false)[0]?.point.y;
  const section = (m, x) => triangles(m).flatMap((t) => {
    const points = [];
    for (let i = 0; i < 3; i++) {
      const a = t[i], b = t[(i + 1) % 3];
      if (Math.abs(a.x - x) < 1e-10) points.push(a);
      if ((a.x - x) * (b.x - x) < 0) points.push(a.clone().lerp(b, (x - a.x) / (b.x - a.x)));
    }
    const unique = points.filter((a, i) => !points.slice(0, i).some((b) => a.distanceTo(b) < 1e-10));
    return unique.length === 2 ? [unique.map((a) => [a.z, a.y])] : [];
  });
  const height = canopy ? p.canopyHeight : p.studioHeight;
  const sheet = canopy ? p.canopySheet : p.studioSheet;
  const cases = [];
  for (const [i, e] of optics.entries()) {
    const body = housings[i], face = faces[i];
    if (!body || !face) continue;
    const b = box(body), f = box(face), sz = b.getSize(new THREE.Vector3());
    const w = e.w + (canopy ? 2 * p.canopyBorder : 4 * sheet);
    const d = canopy ? e.d + 2 * p.canopyBorder : p.studioWidth;
    check(`body ${i}: section and optical registration`, near(sz.x, w) && near(sz.y, height) && near(sz.z, d)
      && near((b.min.x + b.max.x) / 2, e.x) && near((b.min.z + b.max.z) / 2, e.z)
      && near(b.min.y, e.y - p.recess), b, { w, d, height, bottom: e.y - p.recess, x: e.x, z: e.z });
    check(`lens ${i}: physical thickness behind original plane`, near(f.min.y, e.y) && near(f.max.y, e.y + p.diffuser)
      && near(f.max.x - f.min.x, e.w) && near(f.max.z - f.min.z, e.d), f, { ...e, thickness: p.diffuser });
    const rays = [[0, 0], [-0.495, 0], [0.495, 0], [0, -0.495], [0, 0.495]].map(([u, v]) => {
      const x = e.x + e.w * u, z = e.z + e.d * v, y = e.y - 0.02;
      return { lens: hit(face, x, y, z), shell: hit(body, x, y, z) };
    });
    const lidUnderside = e.y - p.recess + height - sheet;
    check(`body ${i}: open aperture and hollow shell`, rays.every((r) => near(r.lens, e.y) && near(r.shell, lidUnderside)), rays,
      { lens: e.y, shell: lidUnderside });
    // Sample the middle of the return itself, clear of the deliberate
    // V seam where the wall and return meet at their beveled edges.
    const land = hit(body, e.x + (e.w + w - 2 * sheet) / 4, e.y - 0.02, e.z);
    check(`body ${i}: real lower return`, near(land, e.y - p.recess), land, e.y - p.recess);
    const landTop = new THREE.Raycaster(new THREE.Vector3(e.x + (e.w + w - 2 * sheet) / 4, e.y + 0.01, e.z),
      new THREE.Vector3(0, -1, 0)).intersectObject(body, false)[0]?.point.y;
    check(`body ${i}: lower return gauge`, near(landTop - land, sheet), landTop - land, sheet);
    const wallRays = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]].map((dir) => {
      const origin = new THREE.Vector3(e.x, e.y + height / 2, e.z);
      const distance = new THREE.Raycaster(origin, new THREE.Vector3(...dir)).intersectObject(body, false)[0]?.distance;
      const expected = (dir[0] ? w : d) / 2 - sheet;
      return { distance, expected };
    });
    check(`body ${i}: four wall gauges`, wallRays.every((r) => near(r.distance, r.expected)), wallRays, sheet);
    const edge = Math.min(p.edge, height / 4, sheet / 4);
    const edgeRays = [e.y - p.recess + edge / 2, e.y - p.recess + height - edge / 2].flatMap((y) =>
      [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([sx, sz]) => {
        const half = sx ? w / 2 : d / 2;
        const origin = new THREE.Vector3(e.x + sx * (half + 0.01), y, e.z + sz * (half + 0.01));
        const pt = new THREE.Raycaster(origin, new THREE.Vector3(-sx, 0, -sz)).intersectObject(body, false)[0]?.point;
        return { inset: pt ? half - (sx ? sx * (pt.x - e.x) : sz * (pt.z - e.z)) : null, expected: edge / 2 };
      }));
    check(`body ${i}: exterior 45-degree edge break`, edgeRays.every((r) => near(r.inset, r.expected)), edgeRays, edge);
    const retainer = Math.min(sheet, (w - 2 * sheet - e.w) / 2, (d - 2 * sheet - e.d) / 2);
    const retainerRays = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]].map((dir) => {
      const origin = new THREE.Vector3(e.x, e.y + p.diffuser / 2, e.z);
      const distance = new THREE.Raycaster(origin, new THREE.Vector3(...dir)).intersectObject(body, false)[0]?.distance;
      return { distance, expected: (dir[0] ? e.w : e.d) / 2 };
    });
    const retainerBottom = hit(body, e.x + e.w / 2 + retainer / 2, e.y - p.recess + sheet / 2, e.z);
    const retainerTop = new THREE.Raycaster(new THREE.Vector3(e.x + e.w / 2 + retainer / 2, e.y + p.diffuser + 0.001, e.z),
      new THREE.Vector3(0, -1, 0)).intersectObject(body, false)[0]?.point.y;
    check(`body ${i}: continuous retainer contacts all lens edges`, retainerRays.every((r) => near(r.distance, r.expected))
      && near(retainerBottom, e.y - p.recess + sheet) && near(retainerTop, e.y + p.diffuser),
    { retainerRays, retainerBottom, retainerTop }, { bottom: e.y - p.recess + sheet, top: e.y + p.diffuser });
    const retainerWidthRays = [-1, 1].map((s) => {
      const x = e.x + s * (e.w / 2 + retainer + w / 2 - sheet) / 2;
      const pt = new THREE.Raycaster(new THREE.Vector3(x, e.y + p.diffuser / 2, e.z),
        new THREE.Vector3(-s, 0, 0)).intersectObject(body, false)[0]?.point;
      return pt ? s * (pt.x - e.x) - e.w / 2 : null;
    });
    check(`body ${i}: retainer wall gauge`, retainerWidthRays.every((v) => near(v, retainer)), retainerWidthRays, retainer);
    check(`body ${i}: painted dielectric`, body.material.metalness === 0, body.material.metalness, 0);
    const col = face.geometry.attributes.color, nrm = face.geometry.attributes.normal;
    check(`lens ${i}: front radiance and attenuated solid edges`, col && [...Array(col.count).keys()].every((j) =>
      Math.abs(col.getX(j) - (nrm.getZ(j) > 0.5 ? 1 : 0.18)) < 1e-6),
    col ? { vertices: col.count, front: 1, edge: col.getX(0) } : null, 'front=1; edge=0.18');
    cases.push({ optical: e, bounds: b, rays, lowerReturn: land, lowerReturnTop: landTop, wallRays, edgeRays,
      retainerRays, retainerBottom, retainerTop, retainerWidthRays,
      section: { shell: section(body, e.x), lens: section(face, e.x) } });
  }

  // Each cylinder side supplies an actual vertical triangle span. Their
  // union must cover the full support, including both gripper transitions.
  const supportTriangles = supports.flatMap(triangles);
  const suspension = [];
  for (const e of optics) {
    const xs = canopy ? doc.canopy.support_x_mm.map((x) => x / 1000) : [e.x - e.w / 2 + 0.12, e.x + e.w / 2 - 0.12];
    const zs = canopy ? [-1, 1].map((s) => s * (e.d / 2 + p.canopyBorder / 2)) : [e.z];
    const top = e.y - p.recess + height, ceil = doc.assembly.ceiling_y_mm / 1000;
    for (const x of xs) for (const z of zs) {
      const ts = supportTriangles.filter((t) => t.every((v) => Math.abs(v.x - x) < p.gripDiameter && Math.abs(v.z - z) < p.gripDiameter));
      const spans = ts.map((t) => [Math.min(...t.map((v) => v.y)), Math.max(...t.map((v) => v.y))])
        .filter(([a, b]) => b - a > tol).sort((a, b) => a[0] - b[0]);
      let end = top, maxGap = 0;
      for (const [a, b] of spans) { maxGap = Math.max(maxGap, a - end); end = Math.max(end, b); }
      const start = spans[0]?.[0];
      check(`support ${x}/${z}: closed suspension path`, near(start, top) && near(end, ceil) && maxGap <= tol,
        { start, end, maxGap }, { start: top, end: ceil, maxGap: 0 });
      const at = (y) => {
        const points = ts.flatMap((t) => {
          const out = [];
          for (let j = 0; j < 3; j++) {
            const a = t[j], b = t[(j + 1) % 3];
            if ((a.y - y) * (b.y - y) < 0) out.push(a.clone().lerp(b, (y - a.y) / (b.y - a.y)));
          }
          return out;
        });
        return points.length ? new THREE.Box3().setFromPoints(points).getSize(new THREE.Vector3()).toArray() : [];
      };
      const barrelH = p.gripHeight - p.gripStemHeight;
      const levels = spans.flat().sort((a, b) => a - b).filter((v, i, a) => i === 0 || !near(v, a[i - 1]));
      const stations = [top, top + p.gripEdge, top + barrelH - p.gripEdge, top + barrelH, top + p.gripHeight,
        ceil - p.gripHeight, ceil - barrelH, ceil - barrelH + p.gripEdge, ceil - p.gripEdge, ceil];
      check(`support ${x}/${z}: barrel and plunger height stations`, levels.length === stations.length
        && levels.every((v, i) => near(v, stations[i])), levels, stations);
      const samples = [
        ['barrel', top + barrelH / 2, p.gripDiameter],
        ['lower chamfer', top + p.gripEdge / 2, p.gripDiameter - p.gripEdge],
        ['release plunger', top + barrelH + p.gripStemHeight / 2, p.gripStemDiameter],
        ['wire', (top + p.gripHeight + ceil - p.gripHeight) / 2, p.cableDiameter],
        ['ceiling barrel', ceil - barrelH / 2, p.gripDiameter],
        ['ceiling chamfer', ceil - p.gripEdge / 2, p.gripDiameter - p.gripEdge],
      ];
      for (const [part, y, diameter] of samples) {
        const sz = at(y); check(`support ${x}/${z}: ${part} diameter`, near(sz[0], diameter) && near(sz[2], diameter), sz, diameter);
      }
      suspension.push({ x, z, start, end, maxGap });
    }
  }
  const powerVertices = power.flatMap(vertices), leads = [];
  for (const e of optics) {
    const x = (canopy ? doc.canopy.support_x_mm[0] / 1000 : e.x - e.w / 2 + 0.12) + p.gripDiameter;
    const z = canopy ? -(e.d / 2 + p.canopyBorder / 2) : e.z;
    const points = powerVertices.filter((v) => Math.abs(v.x - x) < p.powerDiameter && Math.abs(v.z - z) < p.powerDiameter);
    const b = points.length ? new THREE.Box3().setFromPoints(points) : null;
    const sz = b?.getSize(new THREE.Vector3());
    check(`power ${z}: separate continuous lead`, b && near(b.min.y, e.y - p.recess + height)
      && near(b.max.y, doc.assembly.ceiling_y_mm / 1000) && near(sz.x, p.powerDiameter) && near(sz.z, p.powerDiameter), b,
    { diameter: p.powerDiameter, bottom: e.y - p.recess + height, top: doc.assembly.ceiling_y_mm / 1000 });
    leads.push(b);
  }
  let triangleCount = 0, invalid = 0;
  for (const m of meshes) for (const [a, b, c] of triangles(m)) {
    triangleCount++;
    const area2 = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).lengthSq();
    if (!Number.isFinite(area2) || area2 < 1e-24) invalid++;
  }
  const budget = doc.budgets[state.fixture];
  check('finite nondegenerate geometry', invalid === 0, invalid, 0);
  check('assembly budget', meshes.length <= budget.max_meshes && triangleCount <= budget.max_triangles,
    { meshes: meshes.length, triangles: triangleCount }, budget);
  const vertexBudget = { indexed: meshes.every((m) => !!m.geometry.index),
    vertices: meshes.reduce((n, m) => n + m.geometry.attributes.position.count, 0) };
  check('indexed assembly vertex budget', vertexBudget.indexed && vertexBudget.vertices <= budget.max_vertices,
    vertexBudget, { indexed: true, maxVertices: budget.max_vertices });
  if (canopy) check('housing omits invalid self-environment through explicit binding',
    lr.hood.material.envMapIntensity === 0 && lr.hood.material.envMap === scene.environment,
    { intensity: lr.hood.material.envMapIntensity, explicitlyBound: lr.hood.material.envMap === scene.environment }, { intensity: 0, explicitlyBound: true });
  for (const f of [0, 0.5, 1]) {
    __lampfade.force(f); __test.renderAt(0);
    check(`all assembly parts follow fade ${f}`, meshes.every((m) => f === 0 ? m.material.visible === false
      : f === 1 ? m.material.visible && m.material.opacity === 1 && !m.material.transparent
        : m.material.visible && m.material.transparent && m.material.opacity > 0 && m.material.opacity < 1),
    meshes.map((m) => ({ name: m.name, visible: m.material.visible, opacity: m.material.opacity, transparent: m.material.transparent })), f);
  }
  check('fade never mutates an emitter', JSON.stringify(lightsBefore) === JSON.stringify(rawLights()), rawLights(), lightsBefore);
  renderer.info.reset(); renderer.render(scene, camera);
  const render = { ...renderer.info.render };
  __test.renderAt(0); __lampfade.force(null); __test.setManual(false);
  return { fixture: state.fixture, checks, cases, suspension, leads,
    budget: { meshes: meshes.length, triangles: triangleCount, vertices: vertexBudget.vertices },
    render, boot: { mode: 'real-user', shellOpen: __shell.isOpen(), exposure: renderer.toneMappingExposure,
      viewport: [innerWidth, innerHeight, devicePixelRatio], brightness: state.brightness, look: state.look } };
}

async function main() {
  const here = path.dirname(fileURLToPath(import.meta.url)), web = path.resolve(here, '..');
  const port = Number(process.env.OB_E2E_PORT), cdpPort = Number(process.env.OB_E2E_CDP_PORT);
  if (![port, cdpPort].every((p) => Number.isInteger(p) && p > 0 && p <= 65535)) throw new Error('Assigned OB_E2E_PORT and OB_E2E_CDP_PORT are required');
  const minute = new Date().getUTCHours() * 60 + new Date().getUTCMinutes();
  if (minute >= 390 && minute < 480) throw new Error('Browser quiet window 06:30-08:00Z');
  const doc = JSON.parse(fs.readFileSync(path.resolve(web, '../docs/fidelity/fixture-construction.json'), 'utf8'));
  const outAt = process.argv.indexOf('--out');
  const out = path.resolve(outAt < 0 ? `/tmp/ob-fixture-construction-${process.pid}` : process.argv[outAt + 1]);
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'driver.pid'), `${process.pid}\n`);
  let server, c, failures = 0, completed = false;
  const errors = [], rows = [];
  try {
    server = spawnStaticServer(web, port, { bind: '127.0.0.1' });
    fs.writeFileSync(path.join(out, 'server.pid'), `${server.pid}\n`);
    const base = `http://127.0.0.1:${port}`;
    for (let i = 0; ; i++) {
      try { if ((await fetch(`${base}/README.md`)).ok) break; } catch { /* starting */ }
      if (i >= 60) throw new Error('Server did not become ready');
      await sleep(200);
    }
    c = await launchChrome(`${base}/README.md`, { port: cdpPort, width: 1280, height: 800, tool: false });
    fs.writeFileSync(path.join(out, 'chrome.pid'), `${c.pid}\n`);
    c.onEvent((m, p) => {
      if (m === 'Runtime.exceptionThrown') errors.push(p.exceptionDetails.exception?.description ?? p.exceptionDetails.text);
      if (m === 'Runtime.consoleAPICalled' && p.type === 'error') errors.push(p.args.map((a) => a.value ?? a.description).join(' '));
    });
    for (const [table, fixture] of [['pool_pro_9ft', 'canopy_panel'], ['pool_pro_9ft_metal_rim', 'auto']]) {
      const boot = await bootCell(c, base, { table, fixture, b: 1, look: 'sp', cloth: '' });
      if (!boot.ok) throw new Error(`STATE MISMATCH: ${boot.mismatch.join('; ')}`);
      const row = await c.eval(`(${measureConstruction.toString()})(${JSON.stringify(doc)})`);
      rows.push(row);
      console.log('BOOT', JSON.stringify(row.boot), row.fixture);
      for (const arm of row.checks) {
        console.log(`FIXTURE-CONSTRUCTION ${arm.ok ? 'PASS' : 'FAIL'} ${row.fixture}: ${arm.id}`,
          arm.ok ? '' : JSON.stringify({ got: arm.got, want: arm.want }));
        if (!arm.ok) failures++;
      }
      if (fixture === 'auto') {
        const switched = await checkFixtureLiveSwitch(c, waitSettled, doc.budgets.pdt_studio.max_meshes);
        console.log(`FIXTURE-CONSTRUCTION ${switched.ok ? 'PASS' : 'FAIL'} studio: dispose and rebuild on live fixture switch`,
          switched.ok ? '' : JSON.stringify(switched));
        rows.push({ switch: switched }); if (!switched.ok) failures++;
      }
    }
    // Remove only the new optional export from the response. This exercises
    // a real module-loader pairing without a production test flag or a new
    // critical boot dependency. The existing bar builder must still boot.
    let interceptions = 0;
    const source = fs.readFileSync(path.join(web, 'scene/room.js'), 'utf8');
    const oldCapability = source.replace('export function buildStudioFixtureVisual(', 'function buildStudioFixtureVisual(');
    const handler = async (m, p) => {
      if (m !== 'Fetch.requestPaused') return;
      try {
        if (new URL(p.request.url).pathname === '/scene/room.js') {
          interceptions++;
          await c.send('Fetch.fulfillRequest', { requestId: p.requestId, responseCode: 200,
            responseHeaders: [{ name: 'Content-Type', value: 'text/javascript' }], body: Buffer.from(oldCapability).toString('base64') });
        } else await c.send('Fetch.continueRequest', { requestId: p.requestId });
      } catch (e) { errors.push(`interceptor: ${e.message}`); }
    };
    c.onEvent(handler);
    await c.send('Network.setCacheDisabled', { cacheDisabled: true });
    await c.send('Fetch.enable', { patterns: [{ urlPattern: '*scene/room.js*' }] });
    const boot = await bootCell(c, base, { table: 'pool_pro_9ft_metal_rim', fixture: 'auto', b: 1, look: 'sp', cloth: '' });
    const fallback = await c.eval("import('./scene/room.js').then((m) => ({ absent: !m.buildStudioFixtureVisual, fixture: __lighting.state().fixture, meshes: __lighting.fixtureMeshes().length }))");
    await c.send('Fetch.disable');
    const ok = interceptions > 0 && boot.ok && fallback.absent && fallback.fixture === 'pdt_studio' && fallback.meshes === 16;
    rows.push({ fallback: { ...fallback, interceptions, ok } });
    console.log(`FIXTURE-CONSTRUCTION ${ok ? 'PASS' : 'FAIL'} studio: absent optional capability keeps legacy fixture working`, JSON.stringify(fallback));
    if (!ok) failures++;
    if (errors.length) { failures++; console.error('FIXTURE-CONSTRUCTION FAIL page errors', JSON.stringify(errors)); }
    else console.log('FIXTURE-CONSTRUCTION PASS zero page errors');
    completed = true;
  } finally {
    const teardown = { chrome: c ? await c.closeAndWait() : true,
      server: server ? await stopStaticServer(server) : true };
    if (!teardown.chrome || !teardown.server) {
      failures++; errors.push(`Unconfirmed teardown: ${JSON.stringify(teardown)}`);
    }
    fs.writeFileSync(path.join(out, 'result.json'), JSON.stringify({ completed, rows, errors, failures, teardown }, null, 2) + '\n');
  }
  if (failures) throw new Error(`${failures} fixture construction arm(s) failed`);
  console.log('FIXTURE-CONSTRUCTION OK');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => { console.error(e.stack ?? e); process.exitCode = 1; });
}
