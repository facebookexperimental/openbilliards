// Copyright (c) Meta Platforms, Inc. and affiliates.

// The selectable WPA nominal table's own indexed construction. No fitted-
// family compiler, artifact, purchased file or gameplay geometry is consumed.
import * as THREE from 'three';

export const DIRECT_CONSTRUCTION = 'wpa-spec-bed-return-u/1';

const area2 = p => p.reduce((sum, a, i) => {
  const b = p[(i + 1) % p.length];
  return sum + a.x * b.y - b.x * a.y;
}, 0);
const lerp = (a, b, f) => a + (b - a) * f;
function tableAt(rows, x) {
  if (x <= rows[0][0]) return rows[0][1];
  for (let i = 1; i < rows.length; i++) if (x <= rows[i][0]) {
    const f = (x - rows[i - 1][0]) / (rows[i][0] - rows[i - 1][0]);
    return rows[i - 1][1].map((v, j) => lerp(v, rows[i][1][j], f));
  }
  return rows[rows.length - 1][1];
}

export function build({G, outline, openings, frames}) {
  if (G.id !== 'wpa_spec_9ft' || G.render.pocketStyle !== 'wpa-spec-fitted'
    || frames.length !== 6) throw new Error('WPA_SPEC_DIRECT_ENTRY');
  const position = [], bedUv = [], planar = [], loops = [], returns = [], collars = [];
  const add = (x, y, z) => {
    const index = position.length / 3;
    position.push(Math.fround(x), Math.fround(y), Math.fround(z));
    return index;
  };
  // ShapeGeometry's input and rotateX(-PI/2) contract, including its tiny
  // cosine residue. The same planar UV and normal law covers the whole bed.
  const planarVertex = (x, y) => {
    x = Math.fround(x); y = Math.fround(y);
    const i = add(x, y * Math.cos(-Math.PI / 2), y * Math.sin(-Math.PI / 2));
    bedUv.push(x, y); planar.push(new THREE.Vector2(x, y)); return i;
  };
  const rounded = outline.map(p => new THREE.Vector2(Math.fround(p.x), Math.fround(p.y)));
  const outer = rounded.filter((p, i) => !i || !p.equals(rounded[i - 1]));
  if (outer.length > 1 && outer[0].equals(outer[outer.length - 1])) outer.pop();
  if (area2(outer) > 0) outer.reverse();
  const outerIds = outer.map(p => planarVertex(p.x, p.y));
  const holes = [];
  for (let pi = 0; pi < frames.length; pi++) {
    const frame = frames[pi], plan = openings[G.pockets[pi].corner ? 'corner' : 'side'];
    const hole = plan.contour.map(([u, w]) => new THREE.Vector2(
      Math.fround(frame.nx + u * frame.ux - w * frame.uz),
      Math.fround(-(frame.nz + u * frame.uz + w * frame.ux))));
    // Keep the aperture order for the returns. Earcut owns only its triangle
    // choices, not a second set of aperture points or a second index space.
    const ids = hole.map(p => planarVertex(p.x, p.y));
    loops.push({pocket: pi, ids, rearStart: plan.directRearStart, rearEnd: plan.directRearEnd});
    holes.push(hole);
  }
  const bedIndex = THREE.ShapeUtils.triangulateShape(outer, holes).flat();
  // Earcut may omit a collinear contour station. Restore that exact station
  // by splitting its spanning triangle edge; do not move or project it.
  const used = new Set(bedIndex), boundary = [...outerIds, ...loops.flatMap(p => p.ids)];
  for (const v of boundary) if (!used.has(v)) {
    const p = planar[v]; let restored = false;
    for (let j = 0; j < bedIndex.length && !restored; j += 3) {
      const tri = bedIndex.slice(j, j + 3);
      for (let k = 0; k < 3; k++) {
        const a = tri[k], b = tri[(k + 1) % 3], c = tri[(k + 2) % 3];
        const pa = planar[a], pb = planar[b];
        const cross = (pb.x - pa.x) * (p.y - pa.y) - (pb.y - pa.y) * (p.x - pa.x);
        if (cross !== 0 || p.x < Math.min(pa.x, pb.x) || p.x > Math.max(pa.x, pb.x)
          || p.y < Math.min(pa.y, pb.y) || p.y > Math.max(pa.y, pb.y)) continue;
        bedIndex.splice(j, 3, a, v, c); bedIndex.push(v, b, c);
        used.add(v); restored = true; break;
      }
    }
    if (!restored) throw new Error('WPA_SPEC_DIRECT_BOUNDARY_STATION');
  }
  const bedCount = position.length / 3;
  const world = (frame, u, y, w) => add(frame.nx + u * frame.ux - w * frame.uz,
    y, frame.nz + u * frame.uz + w * frame.ux);
  const meshSpec = () => ({index: [], uv: new Map(), normal: new Map()});
  for (let pi = 0; pi < frames.length; pi++) {
    const frame = frames[pi], kind = G.pockets[pi].corner ? 'corner' : 'side';
    const plan = openings[kind], loop = loops[pi], n = loop.ids.length;
    const bottom = [], lip = meshSpec(), distances = [0];
    for (let i = 0; i < n; i++) {
      const a = plan.contour[i], b = plan.contour[(i + 1) % n];
      distances.push(distances[i] + Math.hypot(b[0] - a[0], b[1] - a[1]));
      const top = loop.ids[i];
      // X/Z are copied from the actual bed submission, never independently
      // rounded from a reconstructed local coordinate.
      const low = add(position[3 * top], -plan.returnDepth, position[3 * top + 2]);
      bottom.push(low);
      lip.uv.set(top, [distances[i], 0]); lip.uv.set(low, [distances[i], plan.returnDepth]);
      const prev = plan.contour[(i + n - 1) % n];
      const da = Math.hypot(a[0] - prev[0], a[1] - prev[1]);
      const db = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const du = -(a[1] - prev[1]) / da - (b[1] - a[1]) / db;
      const dw = (a[0] - prev[0]) / da + (b[0] - a[0]) / db;
      const length = Math.hypot(du, dw);
      const normal = [(du * frame.ux - dw * frame.uz) / length, 0,
        (du * frame.uz + dw * frame.ux) / length];
      lip.normal.set(top, normal); lip.normal.set(low, normal);
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = loop.ids[i], b = loop.ids[j], c = bottom[i], d = bottom[j];
      if (plan.contour[i][1] + plan.contour[j][1] < 0) lip.index.push(a, c, d, a, d, b);
      else lip.index.push(a, c, b, b, c, d);
    }
    loop.bottom = bottom; returns.push(lip);
    const boot = meshSpec(), ring = plan.ring, model = G.render.bootSection;
    const topProfile = model.topProfile[kind], topRows = model.topProfile.rows;
    const sections = [], rear = [];
    const section = model.section;
    const joinHeights = [...new Set(ring.joinRows.map(r => r[0]))].sort((a, b) => a - b);
    const zeroSegment = section.findIndex((r, j) => r[1] <= 0 && section[j + 1]?.[1] > 0);
    if (zeroSegment < 0) throw new Error('WPA_SPEC_DIRECT_BED_SECTION');
    const aa = section[zeroSegment], bb = section[zeroSegment + 1];
    const tBed = lerp(aa[0], bb[0], -aa[1] / (bb[1] - aa[1]));
    for (let i = loop.rearStart; i <= loop.rearEnd; i++) {
      const [u, w] = plan.contour[i], sign = Math.sign(w);
      const arc = u >= plan.archU;
      const bearing = arc ? Math.asin(Math.max(-1, Math.min(1, w / (ring.rIn - plan.land))))
        / Math.asin(plan.width / (ring.rIn - plan.land)) : sign;
      const fraction = arc ? 1 : (u - ring.cutU(plan.width, 0))
        / (plan.archU - ring.cutU(plan.width, 0));
      const top = !arc && topProfile.legBySpan
        ? tableAt(topProfile.legBySpan, (1 - fraction) * (ring.uOut - ring.cutU(ring.rOut, 0)) * 1000)
        : tableAt(topProfile.byBearing, Math.abs(bearing) * 90);
      const base = [{t: tBed, y: 0, key: 0}];
      for (let j = zeroSegment + 1; j < section.length; j++) {
        const [t, height, group] = section[j]; let y = height / 1000;
        if (group >= 1 && group <= 4) {
          const k = topRows.findIndex(v => Math.abs(v - t) < 1e-9);
          if (k >= 0) y = top[k] / 1000;
          else {
            const q = topRows.findIndex(v => v > t);
            y = (top[q] - (topProfile.byBearing[0][1][q] - height)) / 1000;
          }
        }
        base.push({t, y, key: j <= 6 ? y : j});
      }
      // The cloth return, not an overlapping leather wall, supplies the
      // below-bed inner face. The leather underside ends at that same edge.
      base.push({t: tBed, y: -plan.returnDepth, key: section.length});
      const rows = [];
      for (let j = 0; j < base.length; j++) {
        const a = base[j], b = base[j + 1]; rows.push(a);
        if (!b || a.key >= 1 || b.key >= 1 || b.y <= a.y) continue;
        for (const y of joinHeights) if (y > a.y && y < b.y) {
          rows.push({t: lerp(a.t, b.t, (y - a.y) / (b.y - a.y)), y, key: y});
        }
      }
      const vertices = [];
      for (let j = 0; j < rows.length; j++) {
        const {t, y, key} = rows[j]; let vertex;
        if (j === 0) vertex = loop.ids[i];
        else if (j === rows.length - 1) vertex = bottom[i];
        else {
          let width = ring.wLeg;
          if (y >= 0 && y <= ring.zTop) {
            for (let k = 0; k < base.length - 1; k++) {
              const a = base[k], b = base[k + 1];
              if (a.key >= 1 || b.key >= 1 || y < a.y || y > b.y || b.y <= a.y) continue;
              const ti = lerp(a.t, b.t, (y - a.y) / (b.y - a.y));
              width = (Math.min(ring.wLeg, ring.joinAt(y)) - ti * ring.rOut) / (1 - ti);
              break;
            }
          }
          let pu, pw;
          if (arc) {
            const angle = bearing * Math.asin(Math.min(1, width / ring.rIn));
            const outerAngle = bearing * Math.PI / 2;
            pu = lerp(ring.uIn + ring.rIn * Math.cos(angle),
              ring.uOut + ring.rOut * Math.cos(outerAngle), t);
            pw = lerp(ring.rIn * Math.sin(angle), ring.rOut * Math.sin(outerAngle), t);
          } else {
            pw = sign * lerp(width, ring.rOut, t);
            const rootU = lerp(ring.uIn + Math.sqrt(Math.max(0, ring.rIn ** 2 - width ** 2)), ring.uOut, t);
            pu = lerp(ring.cutU(Math.abs(pw), y), rootU, fraction);
          }
          vertex = world(frame, Math.max(pu, ring.cutU(Math.abs(pw), y)), y, pw);
        }
        vertices.push({index: vertex, key});
        boot.uv.set(vertex, [distances[i], y]);
      }
      sections.push(vertices); rear.push(loop.ids[i]);
    }
    for (let i = 0; i < sections.length - 1; i++) {
      const a = sections[i], b = sections[i + 1]; let j = 0, k = 0;
      while (j < a.length - 1 || k < b.length - 1) {
        const ka = a[j + 1]?.key ?? Infinity, kb = b[k + 1]?.key ?? Infinity;
        if (Math.abs(ka - kb) < 1e-10) {
          if (i >= (sections.length - 1) / 2) boot.index.push(a[j].index, b[k].index, b[k + 1].index,
            a[j].index, b[k + 1].index, a[j + 1].index);
          else boot.index.push(a[j].index, b[k].index, a[j + 1].index,
            b[k].index, b[k + 1].index, a[j + 1].index);
          j++; k++;
        } else if (ka < kb) { boot.index.push(a[j].index, b[k].index, a[j + 1].index); j++; }
        else { boot.index.push(a[j].index, b[k].index, b[k + 1].index); k++; }
      }
    }
    // End caps reuse the actual loft indices; no coincident detached copy.
    for (const [side, column] of [[-1, sections[0]], [1, sections[sections.length - 1]]]) {
      const cap = column.map(v => {
        const x = position[3 * v.index] - frame.nx, z = position[3 * v.index + 2] - frame.nz;
        return new THREE.Vector2(Math.abs(-x * frame.uz + z * frame.ux), position[3 * v.index + 1]);
      });
      for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(cap, [])) {
        const indices = [column[a].index, column[b].index, column[c].index];
        if (side < 0) indices.reverse(); boot.index.push(...indices);
      }
    }
    boot.rear = rear; collars.push(boot);
  }
  const shared = new THREE.Float32BufferAttribute(position, 3);
  const finish = (spec, bed = false, compactReturn = false) => {
    const geometry = new THREE.BufferGeometry(), uv = new Float32Array(2 * shared.count);
    const normal = new Float32Array(3 * shared.count);
    geometry.setAttribute('position', shared); geometry.setIndex(spec.index);
    if (bed) {
      uv.set(bedUv);
      for (let i = 0; i < bedCount; i++) {
        normal[3 * i + 1] = 1; normal[3 * i + 2] = Math.cos(-Math.PI / 2);
      }
    } else for (const [i, v] of spec.uv) uv.set(v, i * 2);
    geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geometry.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
    if (!bed) {
      if (spec.normal.size) for (const [i, v] of spec.normal) normal.set(v, i * 3);
      else geometry.computeVertexNormals();
    }
    // Unused entries in the common buffer must not inflate a component's
    // render bounds. All identity and coverage queries use its index set.
    const points = [...new Set(spec.index)].map(i => new THREE.Vector3().fromBufferAttribute(shared, i));
    geometry.boundingBox = new THREE.Box3().setFromPoints(points);
    geometry.boundingSphere = geometry.boundingBox.getBoundingSphere(new THREE.Sphere());
    if (compactReturn) {
      // The club/hall lip reader consumes every attribute row. Keep only
      // this return's referenced vertices, copying the finished attributes
      // verbatim and preserving the triangle order and shared join values.
      const vertices = [...new Set(spec.index)];
      const local = new Map(vertices.map((source, index) => [source, index]));
      for (const [name, attribute] of Object.entries(geometry.attributes)) {
        const {array, itemSize, normalized} = attribute;
        const compact = new array.constructor(vertices.length * itemSize);
        for (let i = 0; i < vertices.length; i++) {
          const start = vertices[i] * itemSize;
          compact.set(array.subarray(start, start + itemSize), i * itemSize);
        }
        geometry.setAttribute(name, new THREE.BufferAttribute(compact, itemSize, normalized));
      }
      geometry.setIndex(spec.index.map(index => local.get(index)));
    }
    return geometry;
  };
  const bed = finish({index: bedIndex}, true);
  const metadata = {schema: DIRECT_CONSTRUCTION, outer: outerIds, loops,
    bedVertices: bedCount, positionCount: shared.count,
    returnUJoin: 'lower rear edge; bed-level upper edge also shared',
    commonSeamCompiler: false};
  bed.userData.wpaSpecDirect = metadata;
  return {bed, returns: returns.map(r => finish(r, false, true)), collars: collars.map(r => finish(r)), metadata};
}
