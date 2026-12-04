// Copyright (c) Meta Platforms, Inc. and affiliates.

// GH-1177 / GH-1204: optional detailed metal fixtures. Loaded after the
// lighting runtime returns, never as a static lighting boot dependency.
// Geometry consumes the existing rig; analytic emitters remain host-owned.
import * as THREE from 'three';

const CEIL_Y = 2.45;

// GH-999: construction for the two metal fixture families. Dimensions and
// photo rulers: docs/verification/fixture-construction-999/README.md. These
// builders consume the rig; they never resize/move its analytic emitters.
// Batch static parts by finish so real joints/chain links do not cost a draw
// each. Pendant shades and optical parts stay separate for transparent sorting.
// Only owned, temporary geometries enter the batch (no shared assets).
function craftedLampBatch(group) {
  const batches = new Map();
  return {
    add(name, material, geometry, position = [0, 0, 0], independentlySorted = false) {
      const g = geometry;
      g.translate(...position);
      // GH-1177: sorting one material batch cannot order separate shades.
      // A distinct key retains the same vertex/material data in its own mesh.
      const key = independentlySorted ? Symbol(name) : material;
      let batch = batches.get(key);
      if (!batch) {
        batch = { material, geometries: [], parts: [], vertices: 0 };
        batches.set(key, batch);
      }
      const count = g.index?.count ?? g.attributes.position.count;
      batch.parts.push({ name, start: batch.vertices, count });
      batch.geometries.push(g);
      batch.vertices += count;
    },
    finish() {
      const meshes = new Map();
      for (const batch of batches.values()) {
        const { material } = batch;
        const geometry = new THREE.BufferGeometry();
        // GH-1204: reuse only byte-identical complete vertex tuples. Index
        // order still describes every authored triangle, including winding
        // and duplicates; part offsets address that sequence. Read indexed
        // inputs directly, avoiding an expanded copy and per-vertex strings.
        // Hash collisions are resolved by comparing every attribute word.
        const keys = material.vertexColors ? ['position', 'normal', 'color'] : ['position', 'normal'];
        const data = keys.map(() => new Uint32Array(batch.vertices * 3));
        const tuple = new Uint32Array(keys.length * 3), links = new Int32Array(batch.vertices);
        const seen = new Map(), indices = new Uint32Array(batch.vertices);
        let vertices = 0, element = 0;
        for (const g of batch.geometries) {
          const words = keys.map(key => {
            const a = g.getAttribute(key)?.array;
            if (!a) return null;
            const floats = a instanceof Float32Array ? a : new Float32Array(a);
            return new Uint32Array(floats.buffer, floats.byteOffset, floats.length);
          });
          const count = g.index?.count ?? g.attributes.position.count;
          const remap = g.index ? new Int32Array(g.attributes.position.count).fill(-1) : null;
          for (let i = 0; i < count; i++) {
            const vertex = g.index?.getX(i) ?? i;
            if (remap && remap[vertex] >= 0) { indices[element++] = remap[vertex]; continue; }
            const source = vertex * 3;
            let hash = 0x811c9dc5;
            for (let j = 0; j < keys.length; j++) for (let k = 0; k < 3; k++) {
              const word = words[j]?.[source + k] ?? (keys[j] === 'color' ? 0x3f800000 : 0);
              tuple[j * 3 + k] = word;
              hash = Math.imul(hash ^ word, 0x01000193);
            }
            let index = seen.get(hash);
            while (index !== undefined && index >= 0) {
              let same = true;
              for (let j = 0; j < keys.length && same; j++) for (let k = 0; k < 3; k++) {
                if (data[j][index * 3 + k] !== tuple[j * 3 + k]) { same = false; break; }
              }
              if (same) break;
              index = links[index];
            }
            if (index === undefined || index < 0) {
              index = vertices++;
              links[index] = seen.get(hash) ?? -1;
              seen.set(hash, index);
              for (let j = 0; j < keys.length; j++) for (let k = 0; k < 3; k++)
                data[j][index * 3 + k] = tuple[j * 3 + k];
            }
            if (remap) remap[vertex] = index;
            indices[element++] = index;
          }
        }
        for (const [j, key] of keys.entries()) {
          const compact = data[j].slice(0, vertices * 3);
          geometry.setAttribute(key, new THREE.BufferAttribute(new Float32Array(compact.buffer), 3));
        }
        geometry.setIndex(new THREE.BufferAttribute(vertices > 65535 ? indices : new Uint16Array(indices), 1));
        geometry.userData.parts = batch.parts;
        // Build the culling bound here, off the visible frame path.
        geometry.computeBoundingSphere();
        for (const g of batch.geometries) g.dispose();
        const mesh = new THREE.Mesh(geometry, material);
        // Part coordinates are baked into vertices; only the parent moves.
        mesh.updateMatrix();
        mesh.matrixAutoUpdate = false;
        mesh.name = material.name;
        group.add(mesh);
        if (!meshes.has(material)) meshes.set(material, []);
        meshes.get(material).push(mesh);
      }
      return meshes;
    },
  };
}

function craftedLampLathe(points, segments = 48) {
  return new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), segments);
}

function craftedLampRod(a, b, radius, segments = 8) {
  const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
  const direction = end.clone().sub(start);
  return new THREE.CylinderGeometry(radius, radius, direction.length(), segments)
    .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0), direction.normalize()))
    .translate(...start.add(end).multiplyScalar(0.5).toArray());
}

// Sweep a section around a rectangular, mitered perimeter. u=0 is the
// outside edge, u=1 the inside edge. Separate quads retain the section's
// crisp folds; there are no overlapping corner boxes or zero-thickness lips.
function craftedLampRing(ox, oz, ix, iz, profile, splitLongSides = false) {
  const positions = [], colors = [];
  const corner = (p, i) => {
    const hx = ox + (ix - ox) * p[0], hz = oz + (iz - oz) * p[0];
    return [[-hx, p[1], -hz], [hx, p[1], -hz], [hx, p[1], hz], [-hx, p[1], hz]][i];
  };
  for (let s = 0; s < profile.length - 1; s++) {
    const p = profile[s], q = profile[s + 1];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      const a = corner(p, i), b = corner(p, j), c = corner(q, j), d = corner(q, i);
      // The long sides meet at the two center covers. Preserve those
      // six abutting member spans even when one material batch draws them.
      const cuts = splitLongSides && i % 2 === 0 ? [0, 0.5, 1] : [0, 1];
      const mix = (v, w, t) => v.map((x, k) => x + (w[k] - x) * t);
      for (let k = 0; k < cuts.length - 1; k++) {
        const aa = mix(a, b, cuts[k]), bb = mix(a, b, cuts[k + 1]);
        const dd = mix(d, c, cuts[k]), cc = mix(d, c, cuts[k + 1]);
        for (const [v, light] of [[aa, p[2]], [dd, q[2]], [bb, p[2]], [bb, p[2]], [dd, q[2]], [cc, q[2]]]) {
          positions.push(...v);
          colors.push(light ?? 1, light ?? 1, light ?? 1);
        }
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function buildRingMeshes(f) {
  const group = new THREE.Group();
  const batch = craftedLampBatch(group);
  const coat = new THREE.MeshStandardMaterial({ color: 0x202221, roughness: 0.48, metalness: 0 });
  coat.name = 'ring-powder-coated-aluminum';
  const steel = new THREE.MeshStandardMaterial({ color: 0xb2b5b7, roughness: 0.3, metalness: 1 });
  steel.name = 'ring-suspension-steel';
  const rubber = new THREE.MeshStandardMaterial({ color: 0x111211, roughness: 0.82, metalness: 0 });
  rubber.name = 'ring-supply-cord';
  const lens = new THREE.MeshBasicMaterial({ vertexColors: true });
  lens.name = 'ring-opal-diffuser';

  const es = f.emitters;
  const y = es[0].y;
  const ox = Math.max(...es.map(e => Math.abs(e.x) + e.w / 2));
  const oz = Math.max(...es.map(e => Math.abs(e.z) + e.d / 2));
  const ix = Math.max(...es.filter(e => Math.abs(e.x) > 0).map(e => Math.abs(e.x) - e.w / 2));
  const iz = Math.max(...es.filter(e => Math.abs(e.z) > 0).map(e => Math.abs(e.z) - e.d / 2));
  const edge = 0.003, height = 0.06096, bottom = -0.004, top = bottom + height;
  const width = ((ox - ix) + (oz - iz)) / 2 + 2 * edge;
  const wall = 0.0015 / width, groove = 0.0008 / width, lip = edge / width;
  const lensRebate = 0.001 / width;
  // The hanger's flange slides behind a real retaining lip (manual 2/9).
  // This integral T-slot joins the tray web; a terminal in an open trough
  // alone would float above the extrusion. Clearances follow its 12 mm head.
  const track = distance => 0.5 + distance / width;
  const profile = [
    [0, bottom + 0.0007], [0, bottom + 0.017], [groove, bottom + 0.018],
    [groove, bottom + 0.020], [0, bottom + 0.021],
    [0, bottom + 0.048], [groove, bottom + 0.049], [groove, bottom + 0.051],
    [0, bottom + 0.052], [0, top - 0.0007], [groove, top],
    [wall, top], [wall, 0.008],
    [track(-0.0083), 0.008], [track(-0.0083), top - 0.002],
    [track(-0.0032), top - 0.002], [track(-0.0032), top - 0.004],
    [track(-0.0063), top - 0.004], [track(-0.0063), 0.010],
    [track(0.0063), 0.010], [track(0.0063), top - 0.004],
    [track(0.0032), top - 0.004], [track(0.0032), top - 0.002],
    [track(0.0083), top - 0.002], [track(0.0083), 0.008],
    [1 - wall, 0.008], [1 - wall, top],
    [1 - groove, top], [1, top - 0.0007],
    [1, bottom + 0.052], [1 - groove, bottom + 0.051], [1 - groove, bottom + 0.049],
    [1, bottom + 0.048], [1, bottom + 0.021],
    [1 - groove, bottom + 0.020], [1 - groove, bottom + 0.018], [1, bottom + 0.017],
    [1, bottom + 0.0007], [1 - groove, bottom], [1 - lip, bottom],
    [1 - lip, 0], [1 - lip + lensRebate, 0],
    [1 - lip + lensRebate, 0.0032], [1 - lip, 0.0032], [1 - lip, 0.004],
    [lip, 0.004], [lip, 0.0032], [lip - lensRebate, 0.0032],
    [lip - lensRebate, 0], [lip, 0], [lip, bottom], [groove, bottom], [0, bottom + 0.0007],
  ];
  batch.add('mitered-channel', coat, craftedLampRing(ox + edge, oz + edge, ix - edge, iz - edge, profile, true), [0, y, 0]);

  // The 3 mm opal panel slides into 1 mm deep side rebates. Its 0.8 mm
  // captured edges bear on the lower lips with 0.2 mm top/end clearance.
  // Those hidden edges extend into the existing rim, so the emitting
  // aperture, underside plane and its restrained edge loss stay unchanged.
  const capture = 0.0008 / (width - 2 * edge);
  const lensProfile = [
    [-capture, 0, 0.25], [-capture, 0.003, 0.2],
    [1 + capture, 0.003, 0.2], [1 + capture, 0, 0.25], [1, 0, 0.25],
    [0.984, 0, 0.8], [0.94, 0, 1], [0.06, 0, 1], [0.016, 0, 0.8], [0, 0, 0.25],
    [-capture, 0, 0.25],
  ];
  batch.add('recessed-3mm-lens', lens, craftedLampRing(ox, oz, ix, iz, lensProfile, true), [0, y, 0]);

  // Six sections: each long side has a central splice; the four corners
  // use folded cover plates (manufacturer installation steps 8–13).
  const plateY = y + bottom + 0.0275;
  const screw = (name, x, z, face, sign) => {
    const g = new THREE.SphereGeometry(0.0025, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2);
    if (face === 'z') g.rotateX(sign * Math.PI / 2);
    else g.rotateZ(-sign * Math.PI / 2);
    batch.add(name, coat, g, [x, plateY - 0.009, z]);
  };
  for (const sz of [-1, 1]) {
    for (const [z, facing] of [[sz * (oz + edge + 0.0005), sz], [sz * (iz - edge - 0.0005), -sz]]) {
      batch.add('center-splice-cover', coat, new THREE.BoxGeometry(0.04, 0.055, 0.001), [0, plateY, z]);
      for (const x of [-0.013, 0.013]) screw('splice-screw', x, z + facing * 0.0005, 'z', facing);
    }
    for (const sx of [-1, 1]) {
      for (const [hx, hz, facing] of [[ox + edge + 0.0005, oz + edge + 0.0005, 1], [ix - edge - 0.0005, iz - edge - 0.0005, -1]]) {
        const cx = sx * hx, cz = sz * hz;
        batch.add('folded-corner-x', coat, new THREE.BoxGeometry(0.025, 0.055, 0.001), [cx - sx * 0.012, plateY, cz]);
        batch.add('folded-corner-z', coat, new THREE.BoxGeometry(0.001, 0.055, 0.025), [cx, plateY, cz - sz * 0.012]);
        screw('corner-screw-x', cx - sx * 0.017, cz + sz * facing * 0.0005, 'z', sz * facing);
        screw('corner-screw-z', cx + sx * facing * 0.0005, cz - sz * 0.017, 'x', sx * facing);
      }
    }
  }

  const hangZ = (oz + iz) / 2;
  const tops = [];
  for (const sz of [-1, 1]) for (const t of [-0.88, -0.32, 0.32, 0.88]) {
    const x = ox * t, z = sz * hangZ;
    tops.push([x, z]);
    // Bottom sleeve slides into the top channel; gripper/plunger is at
    // the ceiling, as in the manufacturer's installation diagram.
    batch.add('track-terminal', steel, craftedLampLathe([
      [0, 0], [0.006, 0], [0.006, 0.002], [0.003, 0.002], [0.003, 0.012], [0, 0.012],
    ], 12), [x, y + top - 0.006, z]);
    batch.add('suspension-cable', steel, craftedLampRod([x, y + top + 0.005, z], [x, CEIL_Y - 0.028, z], 0.00075));
    batch.add('ceiling-gripper', steel, craftedLampLathe([
      [0, 0], [0.002, 0], [0.002, 0.004], [0.005, 0.004], [0.005, 0.027],
      [0.0065, 0.027], [0.0065, 0.029], [0, 0.029],
    ], 12), [x, CEIL_Y - 0.029, z]);
  }
  const supplyX = -ox * 0.32 + 0.018;
  // Splice straps sit on the cable-tray floor. Their fasteners and the
  // six daisy-chain connectors remain below the side wall (manual 10–15).
  for (const sz of [-1, 1]) {
    for (const offset of [-0.023, 0, 0.023]) {
      const floorRaise = offset === 0 ? 0.002 : 0;
      batch.add('internal-splice-strap', steel, new THREE.BoxGeometry(0.04, 0.0015, 0.01), [0, y + 0.00875 + floorRaise, sz * hangZ + offset]);
      for (const x of [-0.014, 0.014]) batch.add('tray-fastener', coat,
        new THREE.CylinderGeometry(0.0025, 0.0025, 0.001, 8), [x, y + 0.01 + floorRaise, sz * hangZ + offset]);
    }
    for (const sx of [-1, 1]) {
      batch.add('internal-corner-strap-x', steel, new THREE.BoxGeometry(0.04, 0.0015, 0.01), [sx * ((ox + ix) / 2 - 0.015), y + 0.01075, sz * hangZ]);
      batch.add('internal-corner-strap-z', steel, new THREE.BoxGeometry(0.01, 0.0015, 0.04), [sx * (ox + ix) / 2, y + 0.01075, sz * (hangZ - 0.015)]);
    }
  }
  // Keep electrical connectors in the adjacent tray, clear of the load track.
  const wireX = (ox + ix) / 2 - 0.018, wireZ = hangZ - 0.018;
  const harness = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-wireX + 0.02, y + 0.014, -wireZ),
    new THREE.Vector3(wireX - 0.02, y + 0.014, -wireZ),
    new THREE.Vector3(wireX, y + 0.014, -wireZ + 0.02),
    new THREE.Vector3(wireX, y + 0.014, wireZ - 0.02),
    new THREE.Vector3(wireX - 0.02, y + 0.014, wireZ),
    new THREE.Vector3(-wireX + 0.02, y + 0.014, wireZ),
    new THREE.Vector3(-wireX, y + 0.014, wireZ - 0.02),
    new THREE.Vector3(-wireX, y + 0.014, -wireZ + 0.02),
  ], true, 'catmullrom', 0);
  // Keep all eight route knots: equal arc-length samples can skip a short
  // corner chamfer and leave its connector beside the emitted wire. Six
  // parameter intervals per span preserve the path without adding triangles.
  harness.getPointAt = (u, target) => harness.getPoint(u, target);
  harness.getTangentAt = (u, target) => harness.getTangent(u, target);
  batch.add('concealed-daisy-chain', rubber, new THREE.TubeGeometry(harness, 48, 0.00225, 4, true));
  for (const [x, z, angle] of [[0, -wireZ, Math.PI / 2], [0, wireZ, Math.PI / 2],
    [-wireX, -wireZ + 0.08, 0], [wireX, -wireZ + 0.08, 0], [-wireX, wireZ - 0.08, 0], [wireX, wireZ - 0.08, 0]]) {
    batch.add('section-power-connector', rubber, new THREE.CylinderGeometry(0.004, 0.004, 0.018, 12)
      .rotateX(Math.PI / 2).rotateY(angle), [x, y + 0.014, z]);
  }
  const cord = new THREE.CatmullRomCurve3([
    new THREE.Vector3(supplyX + 0.06, y + 0.014, -wireZ),
    new THREE.Vector3(supplyX, y + top + 0.025, -hangZ),
    new THREE.Vector3(supplyX - 0.018, CEIL_Y - 0.2, -hangZ),
    new THREE.Vector3(supplyX, CEIL_Y, -hangZ),
  ]);
  batch.add('supply-flex', rubber, new THREE.TubeGeometry(cord, 24, 0.00225, 6, false));
  batch.add('ceiling-cord-entry', rubber, new THREE.CylinderGeometry(0.006, 0.006, 0.004, 12), [supplyX, CEIL_Y - 0.002, -hangZ]);
  const meshes = batch.finish();
  // The cable tops, in the steel batch's own frame (batch meshes keep identity
  // transforms), for a look that draws its own ceiling: the arena hangs them on
  // pipes (club/arena/rig/luminaire.js), as for the native ring's cables.
  meshes.get(steel)[0].userData.hang = { y: CEIL_Y, points: tops };
  return { group, faces: meshes.get(lens) };
}

function buildPendantMeshes(f) {
  const group = new THREE.Group();
  const batch = craftedLampBatch(group);
  const black = new THREE.MeshStandardMaterial({ color: 0x171a18, roughness: 0.4, metalness: 0 });
  black.name = 'pendant-painted-steel';
  const green = new THREE.MeshStandardMaterial({ color: 0x143b25, roughness: 0.35, metalness: 0 });
  green.name = 'pendant-green-enamel';
  const inside = new THREE.MeshBasicMaterial({ vertexColors: true });
  inside.name = 'pendant-inner-reflector';
  const glass = new THREE.MeshBasicMaterial({ vertexColors: true });
  glass.name = 'pendant-frosted-lamps';
  const nickel = new THREE.MeshStandardMaterial({ color: 0xb5b6b3, roughness: 0.3, metalness: 1 });
  nickel.name = 'pendant-socket-hardware';
  const flex = new THREE.MeshStandardMaterial({ color: 0x121411, roughness: 0.8, metalness: 0 });
  flex.name = 'pendant-woven-supply';

  const es = f.emitters, span = es[es.length - 1].x - es[0].x;
  const y = es[0].y, barY = y + 0.218;
  batch.add('round-bar', black, new THREE.CylinderGeometry(0.029, 0.029, span + 0.22, 32).rotateZ(Math.PI / 2), [0, barY, 0]);
  for (const sx of [-1, 1]) {
    batch.add('turned-end-finial', black, craftedLampLathe([
      [0.029, 0], [0.034, 0.008], [0.034, 0.014], [0.027, 0.02],
      [0.02, 0.025], [0.016, 0.045], [0.008, 0.048], [0.008, 0.056], [0, 0.065],
    ], 24).rotateZ(-sx * Math.PI / 2), [sx * (span / 2 + 0.11), barY, 0]);
  }

  for (let i = 0; i < es.length; i++) {
    const e = es[i];
    // Keep the lighting S1 370 mm aperture; add material around it. The
    // lower return is genuinely closed, not a double-sided paper cone.
    batch.add('shade-shell-' + i, green, craftedLampLathe([
      [0.187, 0.001], [0.1892, 0.001], [0.19, 0.002], [0.19, 0.004],
      [0.188, 0.006], [0.045, 0.158], [0.0438, 0.158],
    ]), [e.x, e.y, e.z], true);
    const reflector = craftedLampLathe([
      [0.0438, 0.158], [0.1867, 0.005], [0.185, 0.004], [0.185, 0.002], [0.187, 0.001],
    ]);
    const rc = new Float32Array(reflector.attributes.position.count * 3);
    for (let v = 0; v < reflector.attributes.position.count; v++) {
      // White enamel lit from inside the shade: the analytic table light
      // points down, so this local reflected radiance is represented by
      // the existing HDR face law, including brightness and blackout.
      const h = reflector.attributes.position.getY(v) / 0.158;
      const c = 0.06 + 0.38 * h;
      rc.set([c, c, c], v * 3);
    }
    reflector.setAttribute('color', new THREE.BufferAttribute(rc, 3));
    batch.add('enamel-reflector-' + i, inside, reflector, [e.x, e.y, e.z], true);
    batch.add('socket-cap-' + i, black, craftedLampLathe([
      [0.019, 0.158], [0.0438, 0.158], [0.0455, 0.161], [0.0455, 0.165], [0.035, 0.174],
      [0.023, 0.18], [0.023, 0.19], [0, 0.19],
    ], 32), [e.x, e.y, e.z]);
    batch.add('socket-body-' + i, black, new THREE.CylinderGeometry(0.019, 0.018, 0.045, 24), [e.x, e.y + 0.138, e.z]);
    batch.add('socket-retaining-ring-' + i, nickel, craftedLampLathe([
      [0.013, 0.112], [0.022, 0.112], [0.022, 0.115], [0.019, 0.118], [0.013, 0.118], [0.013, 0.112],
    ], 24), [e.x, e.y, e.z]);
    const bulb = craftedLampLathe([
      [0, 0.027], [0.011, 0.029], [0.02, 0.035], [0.027, 0.045],
      [0.0301625, 0.056], [0.0295, 0.066], [0.0245, 0.08], [0.019, 0.091],
      [0.016, 0.101], [0.016, 0.107], [0.013, 0.108],
    ], 32);
    const bc = new Float32Array(bulb.attributes.position.count * 3);
    for (let v = 0; v < bulb.attributes.position.count; v++) {
      const h = (bulb.attributes.position.getY(v) - 0.027) / 0.081;
      // The globe replaces the old 370 mm luminous closing disk. Its
      // smaller projected area needs higher radiance; together with the
      // reflector this preserves the existing nominal radiant aperture.
      // This is appearance only: the analytic lights/profile stay intact.
      const c = 30 * (1 - 0.3 * Math.max(0, h - 0.5));
      bc.set([c, c, c], v * 3);
    }
    bulb.setAttribute('color', new THREE.BufferAttribute(bc, 3));
    batch.add('frosted-A19-' + i, glass, bulb, [e.x, e.y, e.z], true);
    batch.add('E26-base-' + i, nickel, new THREE.CylinderGeometry(0.013, 0.013, 0.0216, 24), [e.x, e.y + 0.1178, e.z]);
  }

  const eyeTop = y + 0.3429 * (0.38 / 0.3556), eyeY = eyeTop - 0.03;
  for (const sx of [-1, 1]) {
    const x = sx * span * 0.283;
    batch.add('suspension-stud', black, new THREE.CylinderGeometry(0.014, 0.014, 0.038, 16), [x, barY + 0.027, 0]);
    batch.add('suspension-saddle', black, craftedLampLathe([
      [0.02, 0], [0.042, 0.005], [0.045, 0.013], [0.039, 0.021],
      [0.022, 0.028], [0.021, 0.035], [0.014, 0.043], [0.014, 0.054], [0.009, 0.067],
    ], 32), [x, barY + 0.025, 0]);
    batch.add('bar-chain-eye', black, new THREE.TorusGeometry(0.0275, 0.0025, 6, 24), [x, eyeY, 0]);
    const to = new THREE.Vector3(sx * 0.073, CEIL_Y - 0.032, 0);
    const from = new THREE.Vector3(x, eyeTop - 0.002, 0);
    const direction = to.clone().sub(from), length = direction.length();
    const axis = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize());
    class LinkCurve extends THREE.Curve {
      getPoint(t, point = new THREE.Vector3()) {
        const a = 2 * Math.PI * t;
        return point.set(0.0084 * Math.cos(a), 0.0154 * Math.sin(a), 0);
      }
    }
    const link = new THREE.TubeGeometry(new LinkCurve(), 12, 0.0016, 4, true);
    const count = Math.ceil(length / 0.0276);
    for (let i = 0; i < count; i++) {
      const pos = from.clone().addScaledVector(direction, (i + 0.5) / count);
      batch.add('interlocking-chain-link', black, link.clone().rotateY((i % 2) * Math.PI / 2).applyQuaternion(axis), pos.toArray());
    }
    link.dispose();
    batch.add('canopy-chain-eye', black, new THREE.TorusGeometry(0.0085, 0.0015, 6, 24), [sx * 0.073, CEIL_Y - 0.024, 0]);
    if (sx === -1) {
      const points = [];
      points.push(new THREE.Vector3(x, barY + 0.04, 0.004));
      points.push(new THREE.Vector3(x + 0.006, eyeY, 0.005));
      for (let i = 0; i <= 18; i++) {
        const p = from.clone().lerp(to, i / 18);
        p.z = 0.0035 * Math.sin(i * Math.PI / 2);
        points.push(p);
      }
      points.push(new THREE.Vector3(-0.073, CEIL_Y - 0.008, 0));
      batch.add('chain-woven-flex', flex, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 72, 0.0015, 5, false));
    }
  }
  // 8 × 4.5 in oblong canopy. The shallow lip seats against the existing
  // ceiling plane; chain attachment eyes and cable terminate in this shell.
  const hx = 0.2032 / 2 - 0.001, hz = 0.1143 / 2 - 0.001, r = hz;
  const canopyShape = new THREE.Shape();
  canopyShape.moveTo(-hx + r, -hz);
  canopyShape.lineTo(hx - r, -hz);
  canopyShape.absarc(hx - r, 0, r, -Math.PI / 2, Math.PI / 2, false);
  canopyShape.lineTo(-hx + r, hz);
  canopyShape.absarc(-hx + r, 0, r, Math.PI / 2, 3 * Math.PI / 2, false);
  canopyShape.closePath();
  // Snap the sampled closing vertex onto its first point. Trigonometric
  // roundoff otherwise leaves a near-zero edge whose bevel forms a notch.
  const outline = canopyShape.getPoints(16).filter((p, i, points) =>
    i === 0 || p.distanceToSquared(points[i - 1]) > 1e-16);
  if (outline[0].distanceToSquared(outline[outline.length - 1]) < 1e-16) outline.pop();
  const canopy = new THREE.Shape(outline);
  canopy.closePath();
  batch.add('ceiling-canopy', black, new THREE.ExtrudeGeometry(canopy, {
    depth: 0.016, bevelEnabled: true, bevelThickness: 0.001,
    bevelSize: 0.001, bevelSegments: 1, curveSegments: 16, steps: 1,
  }).rotateX(Math.PI / 2), [0, CEIL_Y - 0.001, 0]);
  batch.add('canopy-cap-nut', black, craftedLampLathe([[0, 0], [0.008, 0.003], [0.008, 0.008], [0.005, 0.011], [0, 0.011]], 16), [0, CEIL_Y - 0.029, 0]);
  const meshes = batch.finish();
  // Each lamp sorts independently, while its nested surfaces retain authored
  // shell-first occlusion during a camera fade. Independently rounded centers
  // of the concentric shell/reflector can otherwise swap by ~1e-8 m and expose
  // a bright liner on just one lamp. A shared conservative bound gives these
  // three draws an exact depth tie; their stable creation order resolves it.
  for (let i = 0; i < f.emitters.length; i++) {
    const optical = [meshes.get(green)[i], meshes.get(inside)[i], meshes.get(glass)[i]];
    const bounds = new THREE.Box3();
    for (const mesh of optical) {
      mesh.geometry.computeBoundingBox();
      bounds.union(mesh.geometry.boundingBox);
    }
    const sphere = bounds.getBoundingSphere(new THREE.Sphere());
    for (const mesh of optical) mesh.geometry.boundingSphere = sphere.clone();
  }
  return { group, faces: [...meshes.get(glass), ...meshes.get(inside)] };
}

// This controller and every detailed builder are evaluated only after the
// host's queued import. Nothing here joins the synchronous lighting graph.
function startFixtureDetail({ current, report, snapshot, replace, dispose, changed, prepare }) {
  let stopped = false, compiling = false, parks = 0;
  // An offline render's release only queues work (offline-render.js): the
  // install lands after the render's restores, as the host's construction does.
  const afterRender = () => { parks++; queueMicrotask(attempt); };
  // The studio's close announce precedes its restores (cinelight.js revert):
  // the install lands after them, as the host's construction resumes.
  const afterStudio = () => { parks++; queueMicrotask(attempt); };
  const stop = () => {
    stopped = true;
    window.removeEventListener('ob:lampfade-ready', attempt);
    window.removeEventListener('ob:cinelight', afterStudio);
    window.removeEventListener('ob:offline-render', afterRender);
  };
  // The studio window and an offline render each own the scene until they end.
  const parked = s => s.studio || s.offlineRender;
  const fadeReady = fade => fade?.vertexRadiance === 1 && typeof fade.refresh === 'function';
  function attempt() {
    if (stopped || compiling) return;
    if (!current()) { stop(); report('current', 'superseded'); return; }
    const previous = snapshot();
    if (parked(previous)) { report('parked'); return; }
    if (!fadeReady(previous.fade)) { report('waiting-for-fade'); return; }
    let built = null;
    try {
      const build = previous.fixture === 'pendant_bar' ? buildPendantMeshes : buildRingMeshes;
      built = build(previous.rig);
      if (!built?.group?.isGroup || !Array.isArray(built.faces)
        || !built.faces.length || built.faces.some(face => !face?.material?.color)) {
        throw new Error('invalid fixture geometry');
      }
    } catch {
      if (built?.group?.traverse) dispose(built.group);
      stop(); report('unavailable', 'geometry-build-or-install'); return;
    }
    // After main's startup signal the host lends its seam (the luminaire's
    // detached compile) and the group installs only once its programs are
    // ready. Before the signal there is no seam: the boot detail installs in
    // this task, inside readiness, as it always has.
    const epoch = parks;
    let compile = null;
    try { compile = typeof prepare === 'function' ? prepare(built.group, () => !stopped && epoch === parks && current()) : null; }
    catch (error) { compile = Promise.reject(error); }
    if (!compile) { install(built, previous, false); return; }
    compiling = true; report('compiling');
    // The install conditions, read when the compile settles: not stopped, no
    // park since this attempt, still current, nothing parked, the fade ready.
    const fresh = () => {
      if (stopped || epoch !== parks || !current()) return null;
      const now = snapshot();
      return !parked(now) && fadeReady(now.fade) ? now : null;
    };
    const settle = (prepared, error) => {
      compiling = false;
      // Every exit installs the group or frees it. A throw in here (the
      // snapshot, or the receipt's isCurrent(), which visits the hall states
      // again) frees it and ends the detail as a refusal does, as the
      // luminaire's attach does: no pending phase, no unhandled rejection.
      let held = true;
      try {
        // Without parallel compile the seam refuses before any compile, and
        // main.js links every re-key in the render there: the detail installs
        // in this task, as silently as a prepared one. Every other refusal
        // keeps the current fixture.
        const inline = error?.message === 'parallel-compile-unavailable';
        const live = !error || inline ? fresh() : null;
        if (live && (inline || (prepared?.ready === true
          && typeof prepared.isCurrent === 'function' && prepared.isCurrent()))) {
          held = false; install(built, live, true); return;
        }
        held = false; dispose(built.group);
        if (stopped) return;
        if (!current()) { stop(); report('current', 'superseded'); return; }
        const now = snapshot();
        // A park that held or passed during the compile: build and compile again
        // once the scene is the live one (the luminaire's parkPreparation).
        if (parked(now)) { report('parked'); return; }
        if (epoch !== parks) { queueMicrotask(attempt); return; }
        if (!fadeReady(now.fade)) { report('waiting-for-fade'); return; }
        stop(); report('unavailable', error?.message || 'render-context-changed');
      } catch (thrown) {
        if (held) dispose(built.group);
        if (!stopped) { stop(); report('unavailable', thrown?.message || 'construction-error'); }
      }
    };
    Promise.resolve(compile).then(prepared => settle(prepared, null),
      error => settle(null, error instanceof Error ? error : new Error('compile-rejected')));
  }
  function install(built, previous, silent) {
    let installed = false;
    try {
      for (const face of built.faces) face.material.color.setRGB(...previous.faceColor);
      const group = built.group, original = previous.group, fade = previous.fade;
      group.position.copy(original.position); group.quaternion.copy(original.quaternion);
      group.scale.copy(original.scale); group.matrix.copy(original.matrix);
      group.matrixAutoUpdate = original.matrixAutoUpdate;
      group.visible = original.visible; group.layers.mask = original.layers.mask;
      group.userData = { ...original.userData, obVenueClass: 'fixture' };
      previous.root.add(group); previous.root.remove(original);
      replace(built);
      try {
        if (previous.fixture === 'pendant_bar') installPendantAggregation(group, fade);
        fade.refresh();
      }
      catch (error) {
        previous.root.remove(group); previous.root.add(original);
        replace({ group: original, faces: previous.faces });
        throw error;
      }
      built = null; installed = true;
      stop(); report('ready');
      dispose(original);
      // Analytic emitter objects and GI identity were never replaced. A
      // silent install says so: the seam compiled its programs before this
      // task, or the browser has no parallel compile for main.js to use.
      changed({ silent });
    } catch {
      if (built?.group?.traverse) dispose(built.group);
      stop();
      report(installed ? 'failed-after-install' : 'unavailable',
        installed ? 'post-install-effects' : 'geometry-build-or-install');
    }
  }
  window.addEventListener('ob:lampfade-ready', attempt);
  window.addEventListener('ob:cinelight', afterStudio);
  window.addEventListener('ob:offline-render', afterRender);
  attempt();
  return stop;
}

// Opaque rendering does not need per-lamp transparency sorting. Preserve the
// authored meshes for the fade writer, ray queries, hiding and disposal; use
// three additional material batches only during an eligible scene render.
// All buffers and both child lists are built after lightingLanded. No vertex
// data, material, emitter or pre-flag host is changed by this render adapter.
function installPendantAggregation(group, fade) {
  const ancestry = [];
  let scene = group;
  while (scene && !scene.isScene) {
    ancestry.push({ node: scene, parent: scene.parent });
    scene = scene.parent;
  }
  if (!scene || typeof fade?.value !== 'function') return null;
  let authored = group.children;
  const members = authored.slice(), memberMaterials = members.map(mesh => mesh.material), byMaterial = new Map();
  for (const mesh of authored) {
    if (!mesh.isMesh || Array.isArray(mesh.material)) return null;
    if (!byMaterial.has(mesh.material)) byMaterial.set(mesh.material, []);
    byMaterial.get(mesh.material).push(mesh);
  }
  const families = [...byMaterial.values()].filter(parts => parts.length > 1);
  if (byMaterial.size !== 6 || families.length !== 3) return null;
  const materials = [...byMaterial.keys()];
  const records = families.flat().map(mesh => ({
    mesh, geometry: mesh.geometry, material: mesh.material, index: mesh.geometry.index,
    indexVersion: mesh.geometry.index.version, bound: mesh.geometry.boundingSphere.clone(),
    attributes: Object.entries(mesh.geometry.attributes).map(([name, attribute]) =>
      ({ name, attribute, version: attribute.version, array: attribute.array,
        itemSize: attribute.itemSize, normalized: attribute.normalized, gpuType: attribute.gpuType })),
  }));
  const batches = [];
  try {
    for (const parts of families) {
      const geometry = new THREE.BufferGeometry();
      // Record ownership before allocating attributes so a failed build also
      // disposes every partial aggregate; source geometry remains host-owned.
      const mesh = new THREE.Mesh(geometry, parts[0].material);
      batches.push({ mesh, parts });
      mesh.name = parts[0].name;
      mesh.updateMatrix(); mesh.matrixAutoUpdate = false;
      // Eligibility already applies the original per-lamp frustum tests.
      mesh.frustumCulled = false;
      const vertices = parts.reduce((n, m) => n + m.geometry.attributes.position.count, 0);
      const elements = parts.reduce((n, m) => n + m.geometry.index.count, 0);
      for (const [name, first] of Object.entries(parts[0].geometry.attributes)) {
        const array = new first.array.constructor(vertices * first.itemSize);
        const bytes = new Uint8Array(array.buffer);
        let offset = 0;
        for (const part of parts) {
          const attribute = part.geometry.getAttribute(name);
          if (!attribute || attribute.isInterleavedBufferAttribute || attribute.itemSize !== first.itemSize
            || attribute.normalized !== first.normalized || attribute.array.constructor !== first.array.constructor)
            throw new Error('incompatible pendant attributes');
          const source = new Uint8Array(attribute.array.buffer, attribute.array.byteOffset, attribute.array.byteLength);
          bytes.set(source, offset); offset += source.length;
        }
        const attribute = new THREE.BufferAttribute(array, first.itemSize, first.normalized);
        attribute.setUsage(first.usage); attribute.gpuType = first.gpuType;
        geometry.setAttribute(name, attribute);
      }
      const indices = vertices > 65535 ? new Uint32Array(elements) : new Uint16Array(elements);
      let vertex = 0, element = 0;
      geometry.userData.parts = [];
      for (const part of parts) {
        const source = part.geometry;
        for (const piece of source.userData.parts)
          geometry.userData.parts.push({ ...piece, start: element + piece.start });
        for (let i = 0; i < source.index.count; i++) indices[element++] = source.index.getX(i) + vertex;
        vertex += source.attributes.position.count;
      }
      geometry.setIndex(new THREE.BufferAttribute(indices, 1));
      geometry.computeBoundingSphere();
    }
  } catch (error) {
    for (const batch of batches) batch.mesh.geometry.dispose();
    throw error;
  }
  const optical = new Set(records.map(record => record.mesh));
  const opaque = members.filter(mesh => !optical.has(mesh)).concat(batches.map(batch => batch.mesh));
  const projection = new THREE.Matrix4(), frustum = new THREE.Frustum(), sphere = new THREE.Sphere();
  const before = scene.onBeforeRender, after = scene.onAfterRender, update = group.updateMatrixWorld;
  let active = false, stopped = false;

  function restore() {
    if (!active) return;
    group.children = authored;
    for (let i = 0; i < records.length; i++) records[i].mesh.parent = group;
    for (let i = 0; i < batches.length; i++) batches[i].mesh.parent = null;
    active = false;
  }
  function fullyOpaque() {
    // suspendForBake can temporarily restore materials while value() stays
    // partial. It deliberately keeps the original authored bake graph.
    if (fade.value() !== 1) return false;
    for (let i = 0; i < materials.length; i++) {
      const material = materials[i];
      if (material.transparent || material.opacity !== 1 || !material.visible || !material.depthWrite
        || !material.depthTest || material.wireframe || material.alphaTest !== 0
        || material.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile) return false;
    }
    return true;
  }
  function eligible(renderer, camera) {
    if (!fullyOpaque()) return false;
    if (!scene.visible || !camera?.isCamera || camera.isArrayCamera || renderer.xr?.isPresenting || scene.overrideMaterial) return false;
    if (authored.length !== members.length || group.children !== authored) return false;
    for (let i = 0; i < ancestry.length; i++) {
      const { node, parent } = ancestry[i];
      if (!node.visible || node.parent !== parent) return false;
    }
    for (let i = 0; i < members.length; i++) {
      const mesh = members[i];
      if (authored[i] !== mesh || mesh.parent !== group || !mesh.visible || !mesh.layers.test(camera.layers)
        || mesh.material !== memberMaterials[i] || mesh.castShadow
        || mesh.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender
        || mesh.onAfterRender !== THREE.Object3D.prototype.onAfterRender
        || mesh.material.onBeforeRender !== THREE.Material.prototype.onBeforeRender) return false;
    }
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(projection);
    for (let i = 0; i < records.length; i++) {
      const record = records[i], mesh = record.mesh, geometry = mesh.geometry;
      if (!mesh.visible || !mesh.layers.test(camera.layers) || geometry !== record.geometry
        || mesh.material !== record.material || geometry.index !== record.index
        || geometry.index.version !== record.indexVersion || geometry.groups.length
        || geometry.drawRange.start !== 0 || geometry.drawRange.count !== Infinity
        || !geometry.boundingSphere?.equals(record.bound)) return false;
      for (let j = 0; j < record.attributes.length; j++) {
        const { name, attribute, version, array, itemSize, normalized, gpuType } = record.attributes[j];
        if (geometry.attributes[name] !== attribute || attribute.version !== version || attribute.array !== array
          || attribute.itemSize !== itemSize || attribute.normalized !== normalized || attribute.gpuType !== gpuType) return false;
      }
      let attributeCount = 0;
      for (const _name in geometry.attributes) attributeCount++;
      if (attributeCount !== record.attributes.length) return false;
      if (mesh.frustumCulled && !frustum.intersectsSphere(sphere.copy(record.bound).applyMatrix4(mesh.matrixWorld))) return false;
    }
    for (let i = 0; i < batches.length; i++) {
      const { parts } = batches[i], first = parts[0];
      for (let j = 1; j < parts.length; j++) {
        const mesh = parts[j];
        if (!mesh.matrixWorld.equals(first.matrixWorld) || mesh.renderOrder !== first.renderOrder
          || mesh.layers.mask !== first.layers.mask || mesh.castShadow !== first.castShadow
          || mesh.receiveShadow !== first.receiveShadow) return false;
      }
    }
    return true;
  }
  function beforeRender(renderer, renderScene, camera, target) {
    restore();
    before.call(this, renderer, renderScene, camera, target);
    if (stopped || renderScene !== scene || !eligible(renderer, camera)) return;
    // These private lists and matrices already exist. The authored graph is
    // restored before after-render observers; no visibility/material writer
    // or per-frame array/buffer allocation is added.
    for (let i = 0; i < records.length; i++) records[i].mesh.parent = null;
    for (let i = 0; i < batches.length; i++) {
      const { mesh, parts } = batches[i], first = parts[0];
      mesh.parent = group; mesh.matrixWorld.copy(first.matrixWorld);
      mesh.renderOrder = first.renderOrder; mesh.layers.mask = first.layers.mask;
      mesh.castShadow = first.castShadow; mesh.receiveShadow = first.receiveShadow;
    }
    group.children = opaque; active = true;
  }
  function afterRender(renderer, renderScene, camera) {
    restore();
    return after.call(this, renderer, renderScene, camera);
  }
  function updateWorld(force) {
    // Renderer exceptions can skip onAfterRender. Restore before the next
    // matrix traversal too, including when another scene hook supersedes us.
    restore();
    return update.call(this, force);
  }
  function stop() {
    if (stopped) return;
    stopped = true; restore();
    if (scene.onBeforeRender === beforeRender) scene.onBeforeRender = before;
    if (scene.onAfterRender === afterRender) scene.onAfterRender = after;
    if (group.updateMatrixWorld === updateWorld) group.updateMatrixWorld = update;
    for (const { node } of ancestry) node.removeEventListener('removed', stop);
    for (const batch of batches) batch.mesh.geometry.dispose();
    // A later foreign hook may still chain this now-inert callback. Do not
    // retain a disposed fixture's arrays/parents through that foreign owner.
    batches.length = records.length = materials.length = members.length = memberMaterials.length = ancestry.length = opaque.length = 0;
    authored = group = scene = null;
  }
  scene.onBeforeRender = beforeRender; scene.onAfterRender = afterRender;
  group.updateMatrixWorld = updateWorld;
  for (const { node } of ancestry) node.addEventListener('removed', stop);
  return stop;
}

export const FIXTURE_GEOMETRY_VERSION = 1;
export { buildPendantMeshes, buildRingMeshes, startFixtureDetail };
