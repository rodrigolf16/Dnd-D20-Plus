import { polylineToWallSegments, simplifyPolylineRdp } from './wall-geometry.js';

// Pure Marching Squares lookup: edges per 4-bit corner code (tl=8, tr=4, br=2, bl=1)
// Edge IDs: 0=top, 1=right, 2=bottom, 3=left
const MS_TABLE = [
  [], [[3, 2]], [[2, 1]], [[3, 1]],
  [[0, 1]], [[0, 3], [2, 1]], [[0, 2]], [[0, 3]],
  [[0, 3]], [[0, 2]], [[0, 1], [3, 2]], [[0, 1]],
  [[3, 1]], [[2, 1]], [[3, 2]], []
];

function morphFilter(mask, cols, rows, requireSolid) {
  const out = new Uint8Array(cols * rows);
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      let match = requireSolid ? 1 : 0;
      for (let dy = -1; dy <= 1; dy += 1) {
        const ny = y + dy;
        if (ny < 0 || ny >= rows) continue;
        for (let dx = -1; dx <= 1; dx += 1) {
          const nx = x + dx;
          if (nx < 0 || nx >= cols) continue;
          const v = mask[ny * cols + nx];
          if (requireSolid && !v) { match = 0; break; }
          if (!requireSolid && v) { match = 1; break; }
        }
        if ((requireSolid && !match) || (!requireSolid && match)) break;
      }
      out[y * cols + x] = match;
    }
  }
  return out;
}

export function cleanSolidWallMask(rawMask, cols, rows) {
  // Opening (erode then dilate) removes thin tile mortar lines & noise while keeping real solid rock walls
  const eroded = morphFilter(rawMask, cols, rows, true);
  return morphFilter(eroded, cols, rows, false);
}

function edgeMidpoint(cx, cy, edgeId, step) {
  if (edgeId === 0) return { x: (cx + 0.5) * step, y: cy * step, k: `h:${cx}:${cy}` };
  if (edgeId === 1) return { x: (cx + 1) * step, y: (cy + 0.5) * step, k: `v:${cx + 1}:${cy}` };
  if (edgeId === 2) return { x: (cx + 0.5) * step, y: (cy + 1) * step, k: `h:${cx}:${cy + 1}` };
  return { x: cx * step, y: (cy + 0.5) * step, k: `v:${cx}:${cy}` };
}

function stitchContours(edges) {
  const adj = new Map();
  edges.forEach((e, idx) => {
    if (!adj.has(e.a.k)) adj.set(e.a.k, []);
    if (!adj.has(e.b.k)) adj.set(e.b.k, []);
    adj.get(e.a.k).push({ idx, other: e.b });
    adj.get(e.b.k).push({ idx, other: e.a });
  });

  const used = new Uint8Array(edges.length);
  const chains = [];

  for (let i = 0; i < edges.length; i += 1) {
    if (used[i]) continue;
    used[i] = 1;
    const pts = [edges[i].a, edges[i].b];

    const extend = (fromEnd) => {
      let cur = fromEnd ? pts[pts.length - 1] : pts[0];
      while (true) {
        const list = adj.get(cur.k) || [];
        const next = list.find(n => !used[n.idx]);
        if (!next) break;
        used[next.idx] = 1;
        cur = next.other;
        if (fromEnd) pts.push(cur);
        else pts.unshift(cur);
      }
    };

    extend(true);
    extend(false);
    const closed = pts.length >= 4 && pts[0].k === pts[pts.length - 1].k;
    if (closed) pts.pop();
    chains.push({ pts, closed });
  }
  return chains;
}

function smoothChainPoints(pts, closed) {
  if (pts.length < 4) return pts;
  const n = pts.length;
  const out = [];
  for (let i = 0; i < n; i += 1) {
    if (!closed && (i === 0 || i === n - 1)) { out.push(pts[i]); continue; }
    const prev = pts[(i - 1 + n) % n];
    const cur = pts[i];
    const next = pts[(i + 1) % n];
    out.push({
      x: prev.x * 0.25 + cur.x * 0.5 + next.x * 0.25,
      y: prev.y * 0.25 + cur.y * 0.5 + next.y * 0.25
    });
  }
  return out;
}

function simplifyClosedLoop(pts, eps) {
  if (pts.length <= 4) return pts;
  const half = Math.floor(pts.length / 2);
  const partA = simplifyPolylineRdp(pts.slice(0, half + 1), eps);
  const partB = simplifyPolylineRdp([...pts.slice(half), pts[0]], eps);
  return [...partA.slice(0, -1), ...partB.slice(0, -1)];
}

export function extractWallSegmentsFromMask(rawMask, cols, rows, step, { simplifyEps = 7, minPerimeterPx = 42, groupId = 'auto-detect' } = {}) {
  const mask = cleanSolidWallMask(rawMask, cols, rows);
  const edges = [];

  for (let y = 0; y < rows - 1; y += 1) {
    for (let x = 0; x < cols - 1; x += 1) {
      const code = (mask[y * cols + x] ? 8 : 0)
        | (mask[y * cols + x + 1] ? 4 : 0)
        | (mask[(y + 1) * cols + x + 1] ? 2 : 0)
        | (mask[(y + 1) * cols + x] ? 1 : 0);
      const pairs = MS_TABLE[code];
      for (let p = 0; p < pairs.length; p += 1) {
        const a = edgeMidpoint(x, y, pairs[p][0], step);
        const b = edgeMidpoint(x, y, pairs[p][1], step);
        edges.push({ a, b });
      }
    }
  }

  const chains = stitchContours(edges);
  const allSegs = [];
  chains.forEach(({ pts, closed }) => {
    let perim = 0;
    for (let i = 1; i < pts.length; i += 1) perim += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    if (perim < minPerimeterPx) return;
    const smooth = smoothChainPoints(pts, closed);
    const simp = closed ? simplifyClosedLoop(smooth, simplifyEps) : simplifyPolylineRdp(smooth, simplifyEps);
    if (simp.length < 2) return;
    allSegs.push(...polylineToWallSegments(simp, groupId, closed));
  });
  return allSegs;
}
