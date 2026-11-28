import { DICE_THEMES, faceNormalAndCenter, POLYHEDRA, rotatePoint3D } from './dice-geometry.js';

export function spawnDieBody(sides, value, idx, total, width, height, themeName = 'obsidian') {
  const fromLeft = idx % 2 === 0;
  const spread = (idx - (total - 1) / 2) * 76;
  const targetX = width * 0.5 + spread + (Math.random() - 0.5) * 34;
  const targetY = height * 0.44 + (Math.random() - 0.5) * 60;
  const startX = fromLeft ? Math.max(40, width * 0.14) : Math.min(width - 40, width * 0.86);
  const startY = Math.max(60, height * 0.18 + (Math.random() - 0.5) * 40);
  return {
    sides: POLYHEDRA[sides] ? sides : 20,
    value,
    theme: DICE_THEMES[themeName] || DICE_THEMES.obsidian,
    x: startX,
    y: startY,
    z: 190 + Math.random() * 90,
    vx: (targetX - startX) / 26 + (Math.random() - 0.5) * 3.5,
    vy: (targetY - startY) / 26 + (Math.random() - 0.5) * 3.5,
    vz: -2 - Math.random() * 4,
    rx: Math.random() * Math.PI * 2,
    ry: Math.random() * Math.PI * 2,
    rz: Math.random() * Math.PI * 2,
    avx: (Math.random() > 0.5 ? 1 : -1) * (0.18 + Math.random() * 0.16),
    avy: (Math.random() > 0.5 ? 1 : -1) * (0.18 + Math.random() * 0.16),
    avz: (Math.random() - 0.5) * 0.18,
    radius: sides === 20 ? 34 : sides === 12 ? 32 : 29,
    bounces: 0,
    settled: false
  };
}

export function stepDieBody(d, width, height) {
  if (d.settled) return null;
  d.vz -= 0.92;
  d.x += d.vx;
  d.y += d.vy;
  d.z += d.vz;
  d.rx += d.avx;
  d.ry += d.avy;
  d.rz += d.avz;

  let bounceIntensity = 0;
  const pad = d.radius + 26;
  if (d.x < pad) { d.x = pad; d.vx = Math.abs(d.vx) * 0.65; bounceIntensity = Math.max(bounceIntensity, 0.35); }
  if (d.x > width - pad) { d.x = width - pad; d.vx = -Math.abs(d.vx) * 0.65; bounceIntensity = Math.max(bounceIntensity, 0.35); }
  if (d.y < pad + 30) { d.y = pad + 30; d.vy = Math.abs(d.vy) * 0.65; bounceIntensity = Math.max(bounceIntensity, 0.35); }
  if (d.y > height - pad - 90) { d.y = height - pad - 90; d.vy = -Math.abs(d.vy) * 0.65; bounceIntensity = Math.max(bounceIntensity, 0.35); }

  if (d.z <= 0) {
    d.z = 0;
    if (Math.abs(d.vz) > 2.2) {
      bounceIntensity = Math.max(bounceIntensity, Math.min(1, Math.abs(d.vz) / 14));
      d.vz = -d.vz * 0.48;
      d.bounces += 1;
      d.avx *= 0.72;
      d.avy *= 0.72;
      d.avz *= 0.72;
    } else {
      d.vz = 0;
    }
    d.vx *= 0.89;
    d.vy *= 0.89;
    d.avx *= 0.86;
    d.avy *= 0.86;
    d.avz *= 0.86;
  }

  const speed = Math.hypot(d.vx, d.vy, d.vz) + Math.abs(d.avx) + Math.abs(d.avy);
  if (d.z === 0 && speed < 0.24) {
    d.vx = d.vy = d.vz = d.avx = d.avy = d.avz = 0;
    d.settled = true;
  }
  return bounceIntensity > 0 ? { bounced: true, intensity: bounceIntensity } : null;
}

export function drawDie3D(ctx, d) {
  const mesh = POLYHEDRA[d.sides] || POLYHEDRA[20];
  const scale = d.radius * (1 + d.z * 0.0024);

  // Soft shadow on tabletop
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(d.x + d.z * 0.2, d.y + d.radius * 0.45 + d.z * 0.28, d.radius * 0.96, d.radius * 0.56, 0, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(0, 0, 0, ${Math.max(0.14, 0.46 - d.z * 0.0014)})`;
  ctx.fill();
  ctx.restore();

  const rotated = mesh.vertices.map(v => rotatePoint3D(v, d.rx, d.ry, d.rz));
  const faces = mesh.faces.map((f, idx) => {
    const pts = f.map(vi => rotated[vi]);
    const { center, normal } = faceNormalAndCenter(pts);
    return { idx, pts, center, normal };
  }).filter(f => f.normal[2] > -0.12).sort((a, b) => a.center[2] - b.center[2]);

  let topFace = faces[faces.length - 1] || null;
  faces.forEach(f => {
    if (!topFace || f.normal[2] > topFace.normal[2]) topFace = f;
  });

  const light = [-0.35, -0.45, 0.82];
  const [r0, g0, b0] = d.theme.base;

  faces.forEach(f => {
    const dot = Math.max(0.24, Math.min(1.25, f.normal[0] * light[0] + f.normal[1] * light[1] + f.normal[2] * light[2] + 0.32));
    ctx.beginPath();
    f.pts.forEach((p, i) => {
      const sx = d.x + p[0] * scale;
      const sy = d.y - p[1] * scale - d.z * 0.35;
      if (i === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    });
    ctx.closePath();
    ctx.fillStyle = `rgb(${Math.min(255, Math.round(r0 * dot))}, ${Math.min(255, Math.round(g0 * dot))}, ${Math.min(255, Math.round(b0 * dot))})`;
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = d.theme.edge;
    ctx.stroke();

    if (f.normal[2] > 0.35) {
      const cx = d.x + f.center[0] * scale;
      const cy = d.y - f.center[1] * scale - d.z * 0.35;
      const isTop = f === topFace;
      const num = isTop ? d.value : ((f.idx % d.sides) + 1);
      ctx.save();
      ctx.font = `700 ${Math.round(scale * (isTop ? 0.56 : 0.34))}px "DM Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = isTop && d.settled && d.sides === 20 && d.value === 20 ? '#ffe57f' : d.theme.text;
      ctx.globalAlpha = isTop ? 1 : 0.55;
      ctx.fillText(String(num), cx, cy);
      ctx.restore();
    }
  });
}

export function spawnBurstParticles(x, y, color = '#f3d26d', count = 26) {
  const out = [];
  for (let i = 0; i < count; i += 1) {
    const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
    const spd = 2.5 + Math.random() * 5.2;
    out.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, life: 1, color });
  }
  return out;
}
