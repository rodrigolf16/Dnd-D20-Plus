// Geometrías 3D puras de los 6 poliedros D&D (d4, d6, d8, d10, d12, d20)
const PHI = (1 + Math.sqrt(5)) / 2;

function norm(v) {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}

function buildD4() {
  const v = [[1, 1, 1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1]].map(norm);
  return { vertices: v, faces: [[0, 2, 1], [0, 1, 3], [0, 3, 2], [1, 2, 3]] };
}

function buildD6() {
  const v = [
    [-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1],
    [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]
  ].map(norm);
  return {
    vertices: v,
    faces: [[4, 5, 6, 7], [1, 0, 3, 2], [5, 1, 2, 6], [0, 4, 7, 3], [7, 6, 2, 3], [0, 1, 5, 4]]
  };
}

function buildD8() {
  const v = [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]];
  return {
    vertices: v,
    faces: [[0, 2, 4], [0, 4, 3], [0, 3, 5], [0, 5, 2], [1, 4, 2], [1, 3, 4], [1, 5, 3], [1, 2, 5]]
  };
}

function buildD10() {
  const v = [[0, 0, 1], [0, 0, -1]];
  for (let i = 0; i < 10; i += 1) {
    const a = (i * Math.PI) / 5;
    const z = i % 2 === 0 ? 0.16 : -0.16;
    v.push(norm([Math.cos(a), Math.sin(a), z]));
  }
  const faces = [];
  for (let i = 0; i < 5; i += 1) {
    const t0 = 2 + i * 2;
    const b0 = 2 + ((i * 2 + 1) % 10);
    const t1 = 2 + ((i * 2 + 2) % 10);
    const b1 = 2 + ((i * 2 + 3) % 10);
    faces.push([0, t0, b0, t1]);
    faces.push([1, b1, t1, b0]);
  }
  return { vertices: v, faces };
}

function buildD20() {
  const raw = [
    [-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0],
    [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI],
    [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1]
  ].map(norm);
  const faces = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
    [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
    [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]
  ];
  return { vertices: raw, faces };
}

function buildD12() {
  const ico = buildD20();
  const centers = ico.faces.map(f => norm([
    (ico.vertices[f[0]][0] + ico.vertices[f[1]][0] + ico.vertices[f[2]][0]) / 3,
    (ico.vertices[f[0]][1] + ico.vertices[f[1]][1] + ico.vertices[f[2]][1]) / 3,
    (ico.vertices[f[0]][2] + ico.vertices[f[1]][2] + ico.vertices[f[2]][2]) / 3
  ]));
  const faces = ico.vertices.map((vert, vi) => {
    const adj = [];
    ico.faces.forEach((f, fi) => { if (f.includes(vi)) adj.push(fi); });
    const axis = vert;
    const ref = Math.abs(axis[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
    const ux = norm([axis[1] * ref[2] - axis[2] * ref[1], axis[2] * ref[0] - axis[0] * ref[2], axis[0] * ref[1] - axis[1] * ref[0]]);
    const uy = norm([axis[1] * ux[2] - axis[2] * ux[1], axis[2] * ux[0] - axis[0] * ux[2], axis[0] * ux[1] - axis[1] * ux[0]]);
    adj.sort((a, b) => {
      const ca = centers[a]; const cb = centers[b];
      return Math.atan2(ca[0] * uy[0] + ca[1] * uy[1] + ca[2] * uy[2], ca[0] * ux[0] + ca[1] * ux[1] + ca[2] * ux[2]) -
        Math.atan2(cb[0] * uy[0] + cb[1] * uy[1] + cb[2] * uy[2], cb[0] * ux[0] + cb[1] * ux[1] + cb[2] * ux[2]);
    });
    return adj;
  });
  return { vertices: centers, faces };
}

export const POLYHEDRA = { 4: buildD4(), 6: buildD6(), 8: buildD8(), 10: buildD10(), 12: buildD12(), 20: buildD20() };

export const DICE_THEMES = {
  gold: { base: [198, 162, 74], edge: '#f8e6a8', text: '#16130b', glow: 'rgba(218, 184, 96, 0.55)' },
  emerald: { base: [82, 138, 86], edge: '#d8f0b2', text: '#f6fae9', glow: 'rgba(154, 210, 122, 0.5)' },
  crimson: { base: [168, 56, 48], edge: '#f5b8ad', text: '#fff5f2', glow: 'rgba(223, 110, 96, 0.55)' },
  arcane: { base: [92, 86, 174], edge: '#d3ccff', text: '#f8f6ff', glow: 'rgba(154, 140, 232, 0.55)' },
  obsidian: { base: [44, 52, 42], edge: '#bad28b', text: '#ecf2dc', glow: 'rgba(186, 210, 139, 0.45)' }
};

export function rotatePoint3D(p, rx, ry, rz) {
  let [x, y, z] = p;
  const cx = Math.cos(rx), sx = Math.sin(rx);
  [y, z] = [y * cx - z * sx, y * sx + z * cx];
  const cy = Math.cos(ry), sy = Math.sin(ry);
  [x, z] = [x * cy + z * sy, -x * sy + z * cy];
  const cz = Math.cos(rz), sz = Math.sin(rz);
  [x, y] = [x * cz - y * sz, x * sz + y * cz];
  return [x, y, z];
}

export function faceNormalAndCenter(pts) {
  let cx = 0, cy = 0, cz = 0;
  pts.forEach(p => { cx += p[0]; cy += p[1]; cz += p[2]; });
  const n = pts.length;
  cx /= n; cy /= n; cz /= n;
  const ax = pts[1][0] - pts[0][0], ay = pts[1][1] - pts[0][1], az = pts[1][2] - pts[0][2];
  const bx = pts[2][0] - pts[0][0], by = pts[2][1] - pts[0][1], bz = pts[2][2] - pts[0][2];
  let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
  if (nx * cx + ny * cy + nz * cz < 0) { nx = -nx; ny = -ny; nz = -nz; }
  const len = Math.hypot(nx, ny, nz) || 1;
  return { center: [cx, cy, cz], normal: [nx / len, ny / len, nz / len] };
}
