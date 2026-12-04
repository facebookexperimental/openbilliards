// Copyright (c) Meta Platforms, Inc. and affiliates.

// GH-1000: visible construction of the three linear luminaires. No lights,
// scene writes, textures, timers, or table/physics dependencies live here.
// The emitter supplied by lightingvisuals.js is a READ-ONLY aperture datum.
// The source tags in these comments are listed in docs/fidelity/fixture-construction.md.
// Module workers do not inherit the page import map. This is the same URL the
// page maps 'three' to, so both paths use the committed renderer build.
import * as THREE from '../vendor/three.module.min.js';
import { installLuminaireFinishBatch, luminaireFinishMaterial } from './luminairefinish.js';

// All lengths are metres. Heights are published reference sections; smaller
// details are source-tagged construction interpretations, not photometry. The plan
// adapts those sections around the inherited aperture (which is not an OEM
// outside dimension). Do not silently turn this adaptation into a new emitter.
export const LUMINAIRE_SECTIONS = Object.freeze({
  snooker_luminaire: Object.freeze({
    height: 0.035, rim: 0.010, recess: 0.004, lens: 0.002,
    // Snooker reference installation guide p.3: 1140 / 500 / 1140 between four wires.
    hangers: Object.freeze([-1.390, -0.250, 0.250, 1.390]),
    modules: 2, fins: 18, gridPitch: 0,
  }),
  carom_luminaire: Object.freeze({
    height: 0.060, rim: 0.012, recess: 0.012, lens: 0.002,
    // Carom reference manufacturer image: 1300 mm between suspension points.
    hangers: Object.freeze([-0.650, 0.650]),
    modules: 1, fins: 0, gridPitch: 0.310 / 20,
  }),
  joy_lowrect: Object.freeze({
    // Retain the approved single-strip reduction. The panel reference's steel/PC
    // section corroborates the cn8 showroom reference's shallow framed construction;
    // it is not a claim that the showroom fixture is the panel reference's product.
    height: 0.060, rim: 0.010, recess: 0.006, lens: 0.002,
    hangers: Object.freeze([-1.200, 1.200]),
    modules: 1, fins: 0, gridPitch: 0,
  }),
});

// Cable stock: cable reference suspension guide p.2, 1/16-inch stainless cable.
// Fitting proportions: snooker reference parts B/G/H and the photographed wire kit.
const CABLE_D = 0.0254 / 16;
const BEVEL = 0.001; // PHOTO: sub-2 mm edge break; 1 mm chamfer approximation
const CAP = 0.001;   // PHOTO: folded/removable cover seam, 1 +/- 0.5 mm
const UP = new THREE.Vector3(0, 1, 0);

// Index fresh geometry before its first upload. Match every attribute byte,
// including normal/UV seams and signed zero; never weld by position alone.
// First-occurrence indices preserve the complete original triangle order.
function indexExactGeometry(geometry) {
  if (geometry.index) return geometry;
  const count = geometry.attributes.position.count;
  const streams = Object.values(geometry.attributes).map(attribute => ({
    attribute,
    bytes: new Uint8Array(attribute.array.buffer, attribute.array.byteOffset, attribute.array.byteLength),
    stride: attribute.itemSize * attribute.array.BYTES_PER_ELEMENT,
  }));
  const known = new Map(), first = [], indices = [];
  for (let i = 0; i < count; i++) {
    let key = '';
    for (const { bytes, stride } of streams) {
      key += String.fromCharCode(...bytes.subarray(i * stride, (i + 1) * stride));
    }
    let index = known.get(key);
    if (index === undefined) {
      index = first.length; known.set(key, index); first.push(i);
    }
    indices.push(index);
  }
  for (const { attribute, bytes, stride } of streams) {
    const array = new attribute.array.constructor(first.length * attribute.itemSize);
    const compact = new Uint8Array(array.buffer, array.byteOffset, array.byteLength);
    for (let i = 0; i < first.length; i++) {
      compact.set(bytes.subarray(first[i] * stride, (first[i] + 1) * stride), i * stride);
    }
    attribute.array = array;
    attribute.count = first.length;
  }
  geometry.setIndex(indices);
  return geometry;
}

// Merge static parts by finish. Each resulting mesh has ONE material, so the
// existing lampfade property owner can fade and restore the whole assembly.
// Metadata describes actual primitive bounds, rather than a second model.
// Part ranges address expanded triangle vertices, through the final index.
function batches(group, materials) {
  const bins = new Map();
  function add(role, name, geometry, position = [0, 0, 0], quaternion = null) {
    const q = quaternion ?? new THREE.Quaternion();
    geometry.applyMatrix4(new THREE.Matrix4().compose(
      new THREE.Vector3(...position), q, new THREE.Vector3(1, 1, 1)));
    geometry.computeBoundingBox();
    const box = geometry.boundingBox;
    const part = { name, min: box.min.toArray(), max: box.max.toArray() };
    let b = bins.get(role);
    if (!b) { b = { positions: [], normals: [], uvs: [], parts: [] }; bins.set(role, b); }
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    part.vertexStart = b.positions.length / 3;
    part.vertexCount = flat.getAttribute('position').count;
    for (const [key, attr] of [['positions', 'position'], ['normals', 'normal'], ['uvs', 'uv']]) {
      const a = flat.getAttribute(attr)?.array;
      if (a) for (const v of a) b[key].push(v);
      else if (key === 'uvs') for (let i = 0; i < flat.getAttribute('position').count; i++) b.uvs.push(0, 0);
    }
    b.parts.push(part);
    if (flat !== geometry) flat.dispose();
    geometry.dispose();
  }
  const box = (role, name, size, pos) => add(role, name, new THREE.BoxGeometry(...size), pos);
  function rod(role, name, a, b, diameter, segments = 10) {
    const av = new THREE.Vector3(...a), bv = new THREE.Vector3(...b);
    const delta = bv.clone().sub(av);
    add(role, name, new THREE.CylinderGeometry(diameter / 2, diameter / 2, delta.length(), segments),
      av.add(bv).multiplyScalar(0.5).toArray(), new THREE.Quaternion().setFromUnitVectors(UP, delta.normalize()));
  }
  function finish() {
    for (const [role, b] of bins) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.positions, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(b.normals, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uvs, 2));
      indexExactGeometry(g);
      g.computeBoundingBox();
      g.computeBoundingSphere();
      const m = new THREE.Mesh(g, materials[role]);
      m.name = `obLuminaire-${role}`;
      m.userData.obLuminaireParts = b.parts;
      group.add(m);
    }
  }
  return { add, box, rod, finish };
}

// A closed, hollow frame with an actual optical recess. The section is shared
// at every mating edge: bevels are geometry, never painted black outline cards.
function frameGeometry(w, d, height, rim) {
  const positions = [];
  const quad = (a, b, c, e) => positions.push(...a, ...b, ...c, ...a, ...c, ...e);
  const loop = (x, z, y, r) => [
    [-x + r, y, -z], [x - r, y, -z], [x, y, -z + r], [x, y, z - r],
    [x - r, y, z], [-x + r, y, z], [-x, y, z - r], [-x, y, -z + r],
  ];
  const hx = w / 2 + rim, hz = d / 2 + rim;
  const outer = [
    loop(hx - BEVEL, hz - BEVEL, 0, BEVEL),
    loop(hx, hz, BEVEL, 2 * BEVEL),
    loop(hx, hz, height - BEVEL, 2 * BEVEL),
    loop(hx - BEVEL, hz - BEVEL, height, BEVEL),
  ];
  // The smallest clear aperture is the inherited emitter. The tiny corner
  // chamfer sits OUTSIDE that rectangle, so no frame edge narrows the light.
  const inner = [loop(w / 2 + BEVEL, d / 2 + BEVEL, 0, BEVEL),
    loop(w / 2 + BEVEL, d / 2 + BEVEL, height, BEVEL)];
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    for (let k = 0; k < outer.length - 1; k++) quad(outer[k][i], outer[k + 1][i], outer[k + 1][j], outer[k][j]);
    quad(inner[0][i], inner[0][j], inner[1][j], inner[1][i]);
    quad(outer[0][i], outer[0][j], inner[0][j], inner[0][i]);
    quad(outer[3][i], inner[1][i], inner[1][j], outer[3][j]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.computeVertexNormals();
  return g;
}

// PHOTO carom reference: flared reflective cell walls, not flat vertical partitions.
// A folded-section approximation keeps the thin lower edge and broad upper
// shoulder. Its downward-facing normals also avoid reflecting the entire
// near-field rect source into a grazing eye. Dimensions remain appearance-only.
function louverGeometry(length, depth, blade, shoulder, alongX = false) {
  const shape = new THREE.Shape();
  shape.moveTo(-blade / 2, -depth); shape.lineTo(blade / 2, -depth);
  shape.lineTo(shoulder / 2, 0); shape.lineTo(-shoulder / 2, 0); shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, { depth: length, bevelEnabled: false, steps: 1, curveSegments: 1 });
  g.translate(0, 0, -length / 2);
  if (alongX) g.rotateY(Math.PI / 2);
  return g;
}

// Filter the normals of the 2 mm extrusion ribs when their width is below
// two pixels. Close views retain the modeled facets; distant views converge
// to the top surface's average normal instead of producing moire stripes.
function coatedExtrusionMaterial() {
  const mat = new THREE.MeshStandardMaterial({ color: 0xe2e5e0, roughness: 0.52, metalness: 0.15 });
  mat.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vObExtrusionWorld;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvObExtrusionWorld = (modelMatrix * vec4(position, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vObExtrusionWorld;')
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        float obPixelSpan = max(length(dFdx(vObExtrusionWorld)), length(dFdy(vObExtrusionWorld)));
        float obRibPixels = 0.002 / max(obPixelSpan, 0.000001);
        float obRibDetail = smoothstep(1.0, 2.0, obRibPixels);
        vec3 obTopNormal = normalize(mat3(viewMatrix) * vec3(0.0, 1.0, 0.0));
        if (dot(normal, obTopNormal) > -0.01) normal = normalize(mix(obTopNormal, normal, obRibDetail));
      `);
  };
  mat.customProgramCacheKey = () => 'ob-luminaire-coated-extrusion-v1';
  return mat;
}

// A restrained, derivative-filtered prism read: fine polycarbonate detail
// disappears below a pixel instead of crawling across phone frames. This is
// the visible lens only. It never writes light color, radiance or GI gain.
function lensMaterial(w, d, prismatic) {
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.obLensSize = { value: new THREE.Vector2(w, d) };
    if (prismatic) shader.uniforms.obPrismatic = { value: 1 };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vObLensUv;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvObLensUv = uv;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vObLensUv;\nuniform vec2 obLensSize;' + (prismatic ? '\nuniform float obPrismatic;' : ''))
      .replace('#include <color_fragment>', prismatic ? `#include <color_fragment>
        // PHOTO: fine prismatic sheet, approximately 2.5 mm pitch. The
        // amplitude is a material interpretation, not measured photometry.
        vec2 cell = vObLensUv * obLensSize / 0.0025;
        vec2 footprint = fwidth(cell);
        float resolved = obPrismatic * (1.0 - smoothstep(0.35, 0.9, max(footprint.x, footprint.y)));
        vec2 facet = abs(fract(cell) - 0.5) * 2.0;
        float prism = (facet.x + facet.y) * 0.5;
        vec2 edge = min(vObLensUv, 1.0 - vObLensUv) * obLensSize;
        float rim = smoothstep(0.0, 0.002, min(edge.x, edge.y));
        diffuseColor.rgb *= mix(0.82, 1.0, rim) * mix(1.0, 0.88 + 0.12 * prism, resolved);
      ` : `#include <color_fragment>
        vec2 edge = min(vObLensUv, 1.0 - vObLensUv) * obLensSize;
        float rim = smoothstep(0.0, 0.002, min(edge.x, edge.y));
        diffuseColor.rgb *= mix(0.82, 1.0, rim);
      `);
  };
  mat.customProgramCacheKey = () => prismatic ? 'ob-luminaire-lens-v2' : 'ob-luminaire-lens-rim-v1';
  return mat;
}

// GH-1022: the calibrated analytic rig and its visible source use different
// radiance scales. A near-field chrome cell otherwise reflects the stronger
// analytic source into the environment cube as a second, brighter lamp.
// Keep this material consistent with the authored visible-source proxy. This
// is a renderer contract, not an OEM BRDF or photometric measurement. Scale
// all channels together to preserve the reflected hue and chrome response.
function reflectorMaterial(visibleSourceColor) {
  const mat = new THREE.MeshStandardMaterial({ color: 0xc1c6c8, roughness: 0.14, metalness: 1 });
  mat.onBeforeCompile = shader => {
    // Retain the live Color object: lightingvisuals changes it in place at
    // every brightness/look update, including a transition to a dimmer rig.
    shader.uniforms.obVisibleSourceRadiance = { value: visibleSourceColor };
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 obVisibleSourceRadiance;')
      .replace('#include <opaque_fragment>', `
        vec3 obSourceRatio = outgoingLight / max(obVisibleSourceRadiance, vec3(0.000001));
        float obSourceScale = max(1.0, max(obSourceRatio.r, max(obSourceRatio.g, obSourceRatio.b)));
        outgoingLight /= obSourceScale;
        #include <opaque_fragment>
      `);
  };
  mat.customProgramCacheKey = () => 'ob-luminaire-reflector-visible-source-v1';
  return mat;
}

// The cn8 showroom reference's reduction keeps two retained panels. Split the actual optical
// sheet at the center mullion and its seals: a solid lamp-wide box would
// intersect the divider and leave an unsupported strip in front of light.
function dividedLensGeometry(w, d, thickness, gap) {
  const positions = [], normals = [], uvs = [];
  const panelW = (w - gap) / 2;
  for (const sign of [-1, 1]) {
    const indexed = new THREE.BoxGeometry(panelW, thickness, d);
    const g = indexed.toNonIndexed(); indexed.dispose();
    g.translate(sign * (w + gap) / 4, 0, 0);
    const p = g.attributes.position, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      positions.push(p.getX(i), p.getY(i), p.getZ(i));
      normals.push(n.getX(i), n.getY(i), n.getZ(i));
      // Preserve the physical prism pitch across both panel widths.
      uvs.push(p.getX(i) / w + 0.5, p.getZ(i) / d + 0.5);
    }
    g.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return indexExactGeometry(g);
}

function luminaireMaterials(id, e) {
  const carom = id === 'carom_luminaire', joy = id === 'joy_lowrect';
  const opticalMaterial = lensMaterial(e.w, e.d, joy);
  // The snooker reference's dealer specifies a white rigid housing with frosted PMMA. Its
  // ribbed top stays painted; only fittings and reflector cells read as bare metal.
  const materials = {
    // Opaque sorting uses material.id: housing stays before extrusion, while
    // hardware and the remaining finishes stay after it, even at depth ties.
    'finishes-early': luminaireFinishMaterial(),
    housing: new THREE.MeshStandardMaterial({ color: carom ? 0x202224 : 0xe8e9e5, roughness: 0.48, metalness: 0.12 }),
    extrusion: coatedExtrusionMaterial(),
    'finishes-late': luminaireFinishMaterial(),
    hardware: new THREE.MeshStandardMaterial({ color: 0xc2c5c5, roughness: 0.28, metalness: 0.9 }),
    cable: new THREE.MeshStandardMaterial({ color: 0x72797b, roughness: 0.42, metalness: 0.85 }),
    cord: new THREE.MeshStandardMaterial({ color: carom ? 0x252627 : 0xbec1bb, roughness: 0.76, metalness: 0 }),
    seal: new THREE.MeshStandardMaterial({ color: 0x414649, roughness: 0.82, metalness: 0 }),
    reflector: reflectorMaterial(opticalMaterial.color),
  };
  return { opticalMaterial, materials };
}

/** Build visible furniture around a frozen emitter {x,y,z,w,d}. Unknown ids
 * return null for the lighting leaf's mixed-cache fallback. */
export function buildLuminaireMeshes(id, emitter, ceilingY) {
  const s = Object.hasOwn(LUMINAIRE_SECTIONS, id) ? LUMINAIRE_SECTIONS[id] : null;
  if (!s) return null;
  const e = emitter;
  if (![e?.x, e?.y, e?.z, e?.w, e?.d, ceilingY].every(Number.isFinite)
      || e.w <= 0 || e.d <= 0 || ceilingY <= e.y + s.height) return null;
  const group = new THREE.Group();
  group.name = `obLuminaire-${id}`;
  group.userData.obLuminaire = { id, aperture: { ...e }, section: { ...s } };
  const carom = id === 'carom_luminaire', snooker = id === 'snooker_luminaire';
  const joy = id === 'joy_lowrect';
  const { opticalMaterial, materials } = luminaireMaterials(id, e);
  const b = batches(group, materials);
  const bottom = e.y - s.recess, top = bottom + s.height;
  const ow = e.w + 2 * s.rim, od = e.d + 2 * s.rim;
  const at = (x, y, z) => [e.x + x, y, e.z + z];
  b.add('housing', 'folded-frame', frameGeometry(e.w, e.d, s.height, s.rim), at(0, bottom, 0));
  // Back tray meets the frame's inside boundary and closes the cavity.
  b.box(snooker ? 'extrusion' : 'housing', 'back-tray', [e.w + 2 * BEVEL, CAP, e.d + 2 * BEVEL], at(0, top - CAP / 2, 0));
  for (const sign of [-1, 1]) {
    b.box('housing', `end-cover-${sign}`, [CAP, s.height - 2 * BEVEL, od - 2 * BEVEL],
      at(sign * (ow / 2 + CAP / 2), bottom + s.height / 2, 0));
    if (carom) for (const zsign of [-1, 1]) {
      // PHOTO carom reference end plate: two small recessed cover fasteners. Their
      // heads sit on the plate, with a real dark slot rather than a decal.
      const sx = sign * (ow / 2 + CAP), sy = bottom + s.height * 0.64, sz = zsign * od * 0.36;
      b.rod('hardware', `cover-screw-${sign}-${zsign}`, at(sx, sy, sz), at(sx + sign * CAP / 2, sy, sz), 0.010, 12);
      b.box('seal', `screw-slot-${sign}-${zsign}`, [CAP / 4, CAP, 0.006], at(sx + sign * CAP * 0.75, sy, sz));
    }
    // A retained lens has a finite side edge and a narrow gasket. Neither
    // the gasket nor the frame is put in front of its emitting rectangle.
    b.box('seal', `lens-seat-${sign}`, [e.w, s.lens, BEVEL], at(0, e.y + s.lens / 2, sign * (e.d / 2 + BEVEL / 2)));
  }
  const retainerW = 4 * CAP;
  const lensGeometry = joy ? dividedLensGeometry(e.w, e.d, s.lens, retainerW + 2 * CAP)
    : new THREE.BoxGeometry(e.w, s.lens, e.d);
  const lens = new THREE.Mesh(lensGeometry, opticalMaterial);
  lens.name = 'obLuminaire-diffuser';
  lens.position.set(e.x, e.y + s.lens / 2, e.z);
  lens.userData.obLuminaireParts = [{ name: 'diffuser', min: [e.x - e.w / 2, e.y, e.z - e.d / 2],
    max: [e.x + e.w / 2, e.y + s.lens, e.z + e.d / 2] }];
  group.add(lens);

  if (snooker) {
    // PHOTO snooker reference: eighteen shallow longitudinal extrusion ribs, two upper
    // driver boxes, and the two-unit center joint. Heights/ratios are in the
    // source measurement table; never reused as dimensions of another lamp.
    for (let i = 0; i < s.fins; i++) {
      const z = (i - (s.fins - 1) / 2) * e.d / s.fins;
      b.box('extrusion', `extrusion-rib-${i}`, [e.w, CAP, 2 * CAP], at(0, top + CAP / 2, z));
    }
    b.box('housing', 'module-joint', [2 * CAP, s.height, od - 2 * BEVEL], at(0, bottom + s.height / 2, 0));
    for (const sign of [-1, 1]) {
      const dx = sign * e.w / 4;
      const dh = s.height * 0.6, dw = e.d * 0.34, dl = (e.w / 2) * 0.11;
      b.box('housing', `driver-${sign}`, [dl, dh, dw], at(dx, top + CAP + dh / 2, 0));
      for (const zsign of [-1, 1]) {
        b.box('extrusion', `driver-foot-${sign}-${zsign}`, [dl, CAP, 2 * CAP], at(dx, top + CAP / 2, zsign * (dw / 2 + CAP)));
      }
    }
    // Four joining strips in the top channels (snooker reference manual, step 6).
    for (const z of [-0.4, -0.2, 0.2, 0.4]) b.box('hardware', `channel-joiner-${z}`, [e.d / 3, CAP, 3 * CAP], at(0, top + 1.5 * CAP, e.d * z));
  }

  if (carom) {
    // PHOTO carom reference: approximately twenty cells across the 310 mm section.
    // Keep that cell scale when adapting to the frozen 350 mm opening. The
    // real recessed grid is geometry, not a dark texture painted over light.
    const nx = Math.round(e.w / s.gridPitch), nz = Math.round(e.d / s.gridPitch);
    // PHOTO interpretation: a 40%-pitch shoulder keeps the folded cutoff
    // while exposing the retained diffuser between the chrome cells.
    const blade = CAP / 2, depth = s.recess * 2 / 3, shoulder = s.gridPitch * 0.4;
    for (let i = 1; i < nx; i++) b.add('reflector', `louver-x-${i}`, louverGeometry(e.d, depth, blade, shoulder), at(-e.w / 2 + e.w * i / nx, e.y, 0));
    for (let i = 1; i < nz; i++) b.add('reflector', `louver-z-${i}`, louverGeometry(e.w, depth, blade, shoulder, true), at(0, e.y, -e.d / 2 + e.d * i / nz));
  }
  if (joy) {
    // PHOTO cn8 showroom reference: retained panel divisions. The approved one-strip
    // reduction keeps one center mullion, seated into both frame sides and
    // the back tray. The two finite panels meet its real retaining seals;
    // the analytic light remains the same single, uninterrupted rectangle.
    b.box('housing', 'panel-retainer', [retainerW, s.height - CAP, e.d + 2 * BEVEL],
      at(0, bottom + (s.height - CAP) / 2, 0));
    for (const sign of [-1, 1]) b.box('seal', `panel-seal-${sign}`,
      [CAP, s.recess + s.lens, e.d + 2 * BEVEL],
      at(sign * (retainerW + CAP) / 2, bottom + (s.recess + s.lens) / 2, 0));
  }

  // Each load path is continuous: ceiling cup -> straight steel cable ->
  // adjuster -> transverse balance pair -> captive mounts -> top channel.
  // The source manual's sliding mounts allow independent ceiling positions.
  const spread = carom ? 0.310 / 2 : e.d * 0.4;
  // The carom reference's bridle runs along the long axis; the snooker reference's balance pair
  // crosses its two top channels. Do not turn them into the same support.
  const balanceRise = carom ? 0.310 : spread;
  const adjusterD = 4 * CABLE_D, adjusterH = 12 * CABLE_D;
  const cupD = 12 * CABLE_D, cupH = 10 * CABLE_D;
  for (const [i, x] of s.hangers.entries()) {
    const nodeY = top + CAP + balanceRise;
    b.rod('hardware', `ceiling-cup-${i}`, at(x, ceilingY - cupH, 0), at(x, ceilingY, 0), cupD, 12);
    b.rod('cable', `suspension-${i}`, at(x, nodeY + adjusterH, 0), at(x, ceilingY - cupH, 0), CABLE_D, 8);
    b.rod('hardware', `adjuster-${i}`, at(x, nodeY, 0), at(x, nodeY + adjusterH, 0), adjusterD, 12);
    for (const sign of [-1, 1]) {
      const mx = x + (carom ? spread * sign : 0), mz = carom ? 0 : spread * sign;
      b.rod('hardware', `mount-${i}-${sign}`, at(mx, top, mz), at(mx, top + 4 * CABLE_D, mz), 4 * CABLE_D, 12);
      b.rod('cable', `balance-${i}-${sign}`, at(mx, top + 4 * CABLE_D, mz), at(x, nodeY, 0), CABLE_D, 8);
    }
  }

  // PHOTO snooker reference: insulated supply cable has slack and is separate from the
  // load-bearing wires. This static cubic Bezier is cable routing, not motion.
  // Its endpoints are the ceiling entry and housing gland; bends scale from
  // the source's short section, rather than a large decorative hanging loop.
  const feedX = s.hangers[0], feedZ = -e.d * 0.4;
  const wireD = 3.5 * CABLE_D;
  const feedBottom = top + (snooker ? s.height * 0.6 + CAP : 0);
  const curve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(...at(feedX, ceilingY - cupH, feedZ)),
    new THREE.Vector3(...at(feedX + e.d / 2, ceilingY - (ceilingY - top) / 3, feedZ)),
    new THREE.Vector3(...at(feedX - e.d / 2, feedBottom + e.d / 2, 0)),
    new THREE.Vector3(...at(snooker ? -e.w / 4 : feedX, feedBottom, 0)));
  b.add('cord', 'supply-cable', new THREE.TubeGeometry(curve, 24, wireD / 2, 6, false));
  b.rod('hardware', 'supply-ceiling-entry', at(feedX, ceilingY - cupH, feedZ), at(feedX, ceilingY, feedZ), cupD, 12);
  b.rod('cord', 'supply-gland', at(snooker ? -e.w / 4 : feedX, feedBottom, 0),
    at(snooker ? -e.w / 4 : feedX, feedBottom + wireD, 0), 2 * wireD, 12);
  b.finish();
  installLuminaireFinishBatch(group, { earlyMaterial: materials['finishes-early'], lateMaterial: materials['finishes-late'] });
  // Dispose finishes unused by this variant; the active ones are owned and
  // disposed by the existing fixture-group teardown. No shared lifetime.
  const used = new Set(group.obLuminaireBatch.meshes.map((m) => m.material));
  for (const m of Object.values(materials)) if (!used.has(m)) m.dispose();
  return { group, faces: [lens] };
}

/** Transfer the finished geometry, not a recipe to rebuild on the main thread.
 * Typed arrays retain every bit, including signed zero. Shader closures are
 * recreated by the same material factories below, with the same live lens Color. */
export function packLuminaireMeshes(built) {
  if (!built?.group?.isGroup) throw new Error('invalid-worker-construction');
  const pose = (o) => ({ name: o.name, position: o.position.toArray(), quaternion: o.quaternion.toArray(),
    scale: o.scale.toArray(), visible: o.visible, layers: o.layers.mask, renderOrder: o.renderOrder, userData: o.userData });
  const attribute = (a) => ({ array: a.array, itemSize: a.itemSize, normalized: a.normalized, usage: a.usage, gpuType: a.gpuType });
  return { protocol: 1, root: pose(built.group), meshes: built.group.obLuminaireBatch.meshes.map((mesh) => {
    if (!mesh.isMesh || mesh.children.length) throw new Error('unsupported-worker-mesh');
    const g = mesh.geometry;
    // Finish these O(vertices) operations in the worker too. Nothing in the
    // frame path needs to discover the new assembly's bounds on its first draw.
    g.computeBoundingBox(); g.computeBoundingSphere();
    return { ...pose(mesh), castShadow: mesh.castShadow, receiveShadow: mesh.receiveShadow, frustumCulled: mesh.frustumCulled,
      attributes: Object.fromEntries(Object.entries(g.attributes).map(([name, a]) => [name, attribute(a)])),
      index: g.index ? attribute(g.index) : null, groups: g.groups, drawRange: g.drawRange,
      box: { min: g.boundingBox.min.toArray(), max: g.boundingBox.max.toArray() },
      sphere: { center: g.boundingSphere.center.toArray(), radius: g.boundingSphere.radius } };
  }) };
}

/** Restore the small scene/material shell around transferred buffers. No
 * indexing, primitive construction, merging, normal generation or bounds scan. */
export function restoreLuminaireMeshes(id, emitter, packet) {
  const meta = packet?.root?.userData?.obLuminaire;
  if (packet?.protocol !== 1 || meta?.id !== id || !Object.hasOwn(LUMINAIRE_SECTIONS, id)
    || !['x', 'y', 'z', 'w', 'd'].every((key) => Object.is(meta.aperture?.[key], emitter?.[key]))) {
    throw new Error('worker-construction-mismatch');
  }
  const { opticalMaterial, materials } = luminaireMaterials(id, emitter);
  const group = new THREE.Group(), faces = [], used = new Set();
  const pose = (o, record) => {
    o.name = record.name; o.position.fromArray(record.position); o.quaternion.fromArray(record.quaternion);
    o.scale.fromArray(record.scale); o.visible = record.visible; o.layers.mask = record.layers;
    o.renderOrder = record.renderOrder; o.userData = record.userData;
  };
  const attribute = (a) => {
    if (!ArrayBuffer.isView(a?.array) || !Number.isInteger(a.itemSize) || a.itemSize < 1) throw new Error('invalid-worker-attribute');
    const out = new THREE.BufferAttribute(a.array, a.itemSize, a.normalized);
    out.setUsage(a.usage); out.gpuType = a.gpuType;
    return out;
  };
  try {
    pose(group, packet.root);
    for (const record of packet.meshes) {
      const lens = record.name === 'obLuminaire-diffuser';
      const material = lens ? opticalMaterial : materials[record.name.slice('obLuminaire-'.length)];
      if (!material || !record.name.startsWith('obLuminaire-')) throw new Error('invalid-worker-finish');
      const g = new THREE.BufferGeometry();
      const mesh = new THREE.Mesh(g, material); group.add(mesh); used.add(material);
      for (const [name, a] of Object.entries(record.attributes)) g.setAttribute(name, attribute(a));
      if (record.index) g.setIndex(attribute(record.index));
      g.groups = record.groups; g.setDrawRange(record.drawRange.start, record.drawRange.count);
      g.boundingBox = new THREE.Box3(new THREE.Vector3().fromArray(record.box.min), new THREE.Vector3().fromArray(record.box.max));
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3().fromArray(record.sphere.center), record.sphere.radius);
      pose(mesh, record); mesh.castShadow = record.castShadow; mesh.receiveShadow = record.receiveShadow; mesh.frustumCulled = record.frustumCulled;
      if (lens) faces.push(mesh);
    }
    if (faces.length !== 1 || used.size !== packet.meshes.length) throw new Error('invalid-worker-assembly');
    installLuminaireFinishBatch(group, { restored: true });
    for (const material of [opticalMaterial, ...Object.values(materials)]) if (!used.has(material)) material.dispose();
    return { group, faces };
  } catch (error) {
    group.traverse((o) => { o.geometry?.dispose(); });
    for (const material of [opticalMaterial, ...Object.values(materials)]) material.dispose();
    throw error;
  }
}
