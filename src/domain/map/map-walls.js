export function pointToSegmentDist(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq <= 1e-6) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

export function segmentsIntersect(ax, ay, bx, by, cx, cy, dx, dy) {
  const rX = bx - ax;
  const rY = by - ay;
  const sX = dx - cx;
  const sY = dy - cy;
  const denom = rX * sY - rY * sX;
  if (Math.abs(denom) < 1e-8) return false;
  const qpX = cx - ax;
  const qpY = cy - ay;
  const t = (qpX * sY - qpY * sX) / denom;
  const u = (qpX * rY - qpY * rX) / denom;
  return t > 0.0005 && t < 0.9995 && u >= -0.0005 && u <= 1.0005;
}

export function isBlockedByWalls(x1, y1, x2, y2, walls) {
  if (!Array.isArray(walls) || !walls.length) return false;
  const minX = Math.min(x1, x2) - 1;
  const maxX = Math.max(x1, x2) + 1;
  const minY = Math.min(y1, y2) - 1;
  const maxY = Math.max(y1, y2) + 1;
  for (let i = 0; i < walls.length; i += 1) {
    const w = walls[i];
    if (Math.max(w.x1, w.x2) < minX || Math.min(w.x1, w.x2) > maxX) continue;
    if (Math.max(w.y1, w.y2) < minY || Math.min(w.y1, w.y2) > maxY) continue;
    if (segmentsIntersect(x1, y1, x2, y2, w.x1, w.y1, w.x2, w.y2)) return true;
  }
  return false;
}

export function raySegmentIntersection(ox, oy, dx, dy, x1, y1, x2, y2) {
  const sX = x2 - x1;
  const sY = y2 - y1;
  const denom = dx * sY - dy * sX;
  if (Math.abs(denom) < 1e-9) return null;
  const qpX = x1 - ox;
  const qpY = y1 - oy;
  const t = (qpX * sY - qpY * sX) / denom;
  const u = (qpX * dy - qpY * dx) / denom;
  return (t >= 0 && u >= -0.004 && u <= 1.004) ? t : null;
}

export function computeVisibilityPolygon(ox, oy, radius, walls) {
  if (!Array.isArray(walls) || !walls.length || radius <= 0) return null;
  const minX = ox - radius;
  const maxX = ox + radius;
  const minY = oy - radius;
  const maxY = oy + radius;
  const nearby = [];
  for (let i = 0; i < walls.length; i += 1) {
    const w = walls[i];
    if (Math.max(w.x1, w.x2) < minX || Math.min(w.x1, w.x2) > maxX) continue;
    if (Math.max(w.y1, w.y2) < minY || Math.min(w.y1, w.y2) > maxY) continue;
    nearby.push(w);
  }
  if (!nearby.length) return null;

  const angles = [];
  const ringCount = 72;
  for (let i = 0; i < ringCount; i += 1) {
    angles.push((i / ringCount) * Math.PI * 2 - Math.PI);
  }
  const eps = 0.00025;
  const seenVerts = new Set();
  const addVert = (vx, vy) => {
    const key = `${vx},${vy}`;
    if (seenVerts.has(key)) return;
    seenVerts.add(key);
    const a = Math.atan2(vy - oy, vx - ox);
    angles.push(a - eps, a, a + eps);
  };
  for (let i = 0; i < nearby.length; i += 1) {
    const w = nearby[i];
    addVert(w.x1, w.y1);
    addVert(w.x2, w.y2);
  }
  angles.sort((a, b) => a - b);

  const pts = [];
  for (let i = 0; i < angles.length; i += 1) {
    const ang = angles[i];
    const dx = Math.cos(ang);
    const dy = Math.sin(ang);
    let closest = radius;
    for (let j = 0; j < nearby.length; j += 1) {
      const w = nearby[j];
      const t = raySegmentIntersection(ox, oy, dx, dy, w.x1, w.y1, w.x2, w.y2);
      if (t !== null && t < closest) closest = t;
    }
    pts.push({ x: ox + dx * closest, y: oy + dy * closest });
  }
  return pts;
}
