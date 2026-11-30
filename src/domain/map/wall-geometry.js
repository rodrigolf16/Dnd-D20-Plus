export function clampWallPoint(pt, map) {
  const maxW = Number(map?.width) || 1280;
  const maxH = Number(map?.height) || 840;
  return {
    x: Math.max(0, Math.min(maxW, Math.round(pt.x))),
    y: Math.max(0, Math.min(maxH, Math.round(pt.y)))
  };
}

export function findNearestWallVertex(x, y, walls = [], extraPoints = [], thresholdPx = 14) {
  let best = null;
  let bestDist = thresholdPx;
  const check = (vx, vy) => {
    const d = Math.hypot(vx - x, vy - y);
    if (d <= bestDist) {
      bestDist = d;
      best = { x: vx, y: vy };
    }
  };
  for (let i = 0; i < walls.length; i += 1) {
    const w = walls[i];
    check(w.x1, w.y1);
    check(w.x2, w.y2);
  }
  for (let i = 0; i < extraPoints.length; i += 1) {
    const p = extraPoints[i];
    if (p) check(p.x, p.y);
  }
  return best;
}

export function evalCubicBezier(p0, c1, c2, p3, t) {
  const mt = 1 - t;
  const mt2 = mt * mt;
  const t2 = t * t;
  return {
    x: mt2 * mt * p0.x + 3 * mt2 * t * c1.x + 3 * mt * t2 * c2.x + t2 * t * p3.x,
    y: mt2 * mt * p0.y + 3 * mt2 * t * c1.y + 3 * mt * t2 * c2.y + t2 * t * p3.y
  };
}

export function sampleCubicBezierWall(p0, c1, c2, p3, groupId) {
  const approxLen = Math.hypot(c1.x - p0.x, c1.y - p0.y)
    + Math.hypot(c2.x - c1.x, c2.y - c1.y)
    + Math.hypot(p3.x - c2.x, p3.y - c2.y);
  const steps = Math.max(6, Math.min(18, Math.round(approxLen / 26)));
  const pts = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    if (i === 0) pts.push({ x: Math.round(p0.x), y: Math.round(p0.y) });
    else if (i === steps) pts.push({ x: Math.round(p3.x), y: Math.round(p3.y) });
    else {
      const p = evalCubicBezier(p0, c1, c2, p3, t);
      pts.push({ x: Math.round(p.x), y: Math.round(p.y) });
    }
  }
  const segs = [];
  for (let i = 0; i < pts.length - 1; i += 1) {
    const a = pts[i];
    const b = pts[i + 1];
    if (Math.hypot(b.x - a.x, b.y - a.y) < 3) continue;
    segs.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, groupId });
  }
  return segs;
}

export function weldNearbyWallEndpoints(walls = [], tolerancePx = 12) {
  if (!Array.isArray(walls) || walls.length < 2) return 0;
  const refs = [];
  walls.forEach((w, idx) => {
    refs.push({ idx, end: 1, x: w.x1, y: w.y1 });
    refs.push({ idx, end: 2, x: w.x2, y: w.y2 });
  });

  const visited = new Uint8Array(refs.length);
  let weldedPoints = 0;

  for (let i = 0; i < refs.length; i += 1) {
    if (visited[i]) continue;
    const cluster = [refs[i]];
    visited[i] = 1;
    for (let j = i + 1; j < refs.length; j += 1) {
      if (visited[j]) continue;
      if (Math.hypot(refs[j].x - refs[i].x, refs[j].y - refs[i].y) <= tolerancePx) {
        visited[j] = 1;
        cluster.push(refs[j]);
      }
    }
    if (cluster.length < 2) continue;
    const alreadyExact = cluster.every(r => r.x === cluster[0].x && r.y === cluster[0].y);
    if (alreadyExact) continue;
    const avgX = Math.round(cluster.reduce((s, r) => s + r.x, 0) / cluster.length);
    const avgY = Math.round(cluster.reduce((s, r) => s + r.y, 0) / cluster.length);
    cluster.forEach(r => {
      const w = walls[r.idx];
      if (r.end === 1) { w.x1 = avgX; w.y1 = avgY; }
      else { w.x2 = avgX; w.y2 = avgY; }
    });
    weldedPoints += 1;
  }
  return weldedPoints;
}

function perpDist(p, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 1e-6) return Math.hypot(p.x - a.x, p.y - a.y);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

export function simplifyPolylineRdp(points, epsilon = 6) {
  if (!Array.isArray(points) || points.length <= 2) return points || [];
  let maxDist = 0;
  let maxIdx = 0;
  const last = points.length - 1;
  for (let i = 1; i < last; i += 1) {
    const d = perpDist(points[i], points[0], points[last]);
    if (d > maxDist) { maxDist = d; maxIdx = i; }
  }
  if (maxDist > epsilon) {
    const left = simplifyPolylineRdp(points.slice(0, maxIdx + 1), epsilon);
    const right = simplifyPolylineRdp(points.slice(maxIdx), epsilon);
    return [...left.slice(0, -1), ...right];
  }
  return [points[0], points[last]];
}

export function polylineToWallSegments(points, groupId = null, closed = false) {
  if (!Array.isArray(points) || points.length < 2) return [];
  // Collapse consecutive near-duplicate vertices FIRST so we never skip a segment and leave a pinhole gap
  const deduped = [];
  for (let i = 0; i < points.length; i += 1) {
    const pt = { x: Math.round(points[i].x), y: Math.round(points[i].y) };
    const prev = deduped[deduped.length - 1];
    if (!prev || Math.hypot(pt.x - prev.x, pt.y - prev.y) >= 4) deduped.push(pt);
  }
  if (closed && deduped.length > 2) {
    const first = deduped[0];
    const last = deduped[deduped.length - 1];
    if (Math.hypot(last.x - first.x, last.y - first.y) < 4) deduped.pop();
  }
  if (deduped.length < 2) return [];

  const segs = [];
  const count = closed ? deduped.length : deduped.length - 1;
  for (let i = 0; i < count; i += 1) {
    const a = deduped[i];
    const b = deduped[(i + 1) % deduped.length];
    if (a.x === b.x && a.y === b.y) continue;
    const seg = { x1: a.x, y1: a.y, x2: b.x, y2: b.y };
    if (groupId) seg.groupId = groupId;
    segs.push(seg);
  }
  return segs;
}
