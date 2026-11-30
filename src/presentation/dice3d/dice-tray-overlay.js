import { signed } from '../../domain/shared/formatters.js';
import { playDiceBounceSound, playDiceSettleSound, playDiceThrowSound } from './dice-audio.js';
import { drawDie3D, spawnBurstParticles, spawnDieBody, stepDieBody } from './dice-physics.js';

let canvasEl = null;
let bannerEl = null;
let animId = 0;
let hideTimer = null;

function ensureDiceOverlay() {
  if (!canvasEl) {
    canvasEl = document.createElement('canvas');
    canvasEl.id = 'dice3dCanvas';
    canvasEl.className = 'dice3d-canvas';
    canvasEl.hidden = true;
    document.body.append(canvasEl);
  }
  if (!bannerEl) {
    bannerEl = document.createElement('div');
    bannerEl.id = 'dice3dBanner';
    bannerEl.className = 'dice3d-banner';
    bannerEl.hidden = true;
    bannerEl.addEventListener('click', () => clearDice3D());
    document.body.append(bannerEl);
  }
}

export function clearDice3D() {
  cancelAnimationFrame(animId);
  clearTimeout(hideTimer);
  if (canvasEl) {
    canvasEl.getContext('2d')?.clearRect(0, 0, canvasEl.width, canvasEl.height);
    canvasEl.hidden = true;
  }
  if (bannerEl) bannerEl.hidden = true;
}

function expandDiceSpec(diceList = []) {
  const expanded = [];
  diceList.forEach(item => {
    const sides = Number(item.sides) || 20;
    const count = Math.max(1, Math.min(12, Number(item.count) || 1));
    for (let i = 0; i < count; i += 1) {
      const preset = Array.isArray(item.values) ? item.values[i] : item.value;
      const val = Number.isFinite(Number(preset)) ? Number(preset) : (1 + Math.floor(Math.random() * sides));
      expanded.push({ sides, value: val, theme: item.theme });
    }
  });
  return expanded;
}

function resolveHitVerdict({ chosenD20, total, targetAc, targetName, revealAc, explicitOutcome }) {
  let outcome = explicitOutcome || null;
  if (!outcome && targetAc != null && chosenD20 != null) {
    if (chosenD20 === 20) outcome = 'crit';
    else if (chosenD20 === 1) outcome = 'fumble';
    else outcome = total >= Number(targetAc) ? 'hit' : 'miss';
  }
  if (!outcome) return { outcome: null, text: '' };
  const vs = targetName ? ` a ${targetName}` : '';
  const acInfo = revealAc && targetAc != null ? ` (vs CA ${targetAc})` : '';
  if (outcome === 'crit') return { outcome, text: `💥 ¡IMPACTO CRÍTICO${vs}!${acInfo}` };
  if (outcome === 'fumble') return { outcome, text: `☠ PIFIA · FALLO${vs}${acInfo}` };
  if (outcome === 'hit') return { outcome, text: `✅ ¡IMPACTO${vs}!${acInfo}` };
  return { outcome, text: `✕ FALLO${vs}${acInfo}` };
}

export function rollDice3D({
  dice = [{ sides: 20, count: 1 }],
  modifier = 0,
  label = 'Tirada de dados',
  rollMode = 'normal',
  theme = 'gold',
  targetAc = null,
  targetName = '',
  revealAc = true,
  hitOutcome = null,
  onBroadcast = null
} = {}) {
  ensureDiceOverlay();
  clearDice3D();

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvasEl.width = Math.round(w * dpr);
  canvasEl.height = Math.round(h * dpr);
  canvasEl.style.width = `${w}px`;
  canvasEl.style.height = `${h}px`;
  canvasEl.hidden = false;

  const ctx = canvasEl.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const rolled = expandDiceSpec(dice);
  const d20Values = rolled.filter(r => r.sides === 20).map(r => r.value);
  let chosenD20 = d20Values[0] ?? null;
  if (d20Values.length >= 2) {
    chosenD20 = rollMode === 'advantage' ? Math.max(...d20Values) : rollMode === 'disadvantage' ? Math.min(...d20Values) : d20Values[0];
  }
  const diceSum = (d20Values.length >= 2 && rolled.every(r => r.sides === 20))
    ? chosenD20
    : rolled.reduce((acc, r) => acc + r.value, 0);
  const total = diceSum + (Number(modifier) || 0);
  const isCrit = chosenD20 === 20;
  const isFumble = chosenD20 === 1;
  const verdict = resolveHitVerdict({ chosenD20, total, targetAc, targetName, revealAc, explicitOutcome: hitOutcome });

  if (onBroadcast) {
    onBroadcast({
      dice: rolled.map(r => ({ sides: r.sides, count: 1, value: r.value, theme: r.theme || theme })),
      modifier,
      label,
      rollMode,
      theme,
      targetName,
      revealAc: false,
      hitOutcome: verdict.outcome
    });
  }

  const bodies = rolled.map((r, i) => spawnDieBody(r.sides, r.value, i, rolled.length, w, h, r.theme || theme));
  const particles = [];
  playDiceThrowSound(rolled.length);
  let lastBounceAudioAt = 0;

  return new Promise(resolve => {
    let settledFrames = 0;
    let announced = false;

    const frame = () => {
      ctx.clearRect(0, 0, w, h);
      let allSettled = true;
      bodies.forEach(b => {
        const ev = stepDieBody(b, w, h);
        if (ev?.bounced && performance.now() - lastBounceAudioAt > 45) {
          lastBounceAudioAt = performance.now();
          playDiceBounceSound(ev.intensity);
        }
        drawDie3D(ctx, b);
        if (!b.settled) allSettled = false;
      });

      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const p = particles[i];
        p.x += p.vx; p.y += p.vy; p.life -= 0.024;
        if (p.life <= 0) { particles.splice(i, 1); continue; }
        ctx.save();
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (allSettled) {
        settledFrames += 1;
        if (!announced) {
          announced = true;
          playDiceSettleSound({ isCrit, isFumble, hitOutcome: verdict.outcome });
          if (isCrit || isFumble) {
            const first = bodies[0];
            if (first) particles.push(...spawnBurstParticles(first.x, first.y, isCrit ? '#ffe066' : '#e06c60', 30));
          }
          const rollStr = rolled.map(r => `d${r.sides}:[${r.value}]`).join(' · ');
          const modStr = modifier ? ` ${signed(modifier)}` : '';
          bannerEl.className = `dice3d-banner${isCrit ? ' crit' : isFumble ? ' fumble' : ''}`;
          bannerEl.innerHTML = `<span class="d3-kicker"></span><div class="d3-total"></div><div class="d3-verdict" hidden></div><small class="d3-detail"></small>`;
          bannerEl.querySelector('.d3-kicker').textContent = `🎲 ${label}`;
          bannerEl.querySelector('.d3-total').textContent = String(total);
          const vEl = bannerEl.querySelector('.d3-verdict');
          if (verdict.text) {
            vEl.hidden = false;
            vEl.className = `d3-verdict ${verdict.outcome}`;
            vEl.textContent = verdict.text;
          }
          const isTv = document.body?.classList?.contains('player-map-body');
          bannerEl.querySelector('.d3-detail').textContent = `${rollStr}${modStr}${rollMode !== 'normal' ? ` (${rollMode === 'advantage' ? 'Ventaja' : 'Desventaja'})` : ''}${isTv ? '' : ' · clic para cerrar'}`;
          bannerEl.hidden = false;
          resolve({
            diceResults: rolled,
            chosenD20,
            diceSum,
            total,
            isCrit,
            isFumble,
            hitOutcome: verdict.outcome,
            didHit: verdict.outcome === 'hit' || verdict.outcome === 'crit'
          });
          hideTimer = setTimeout(() => clearDice3D(), 3800);
        }
      }

      if (!allSettled || settledFrames < 45 || particles.length > 0) animId = requestAnimationFrame(frame);
    };
    animId = requestAnimationFrame(frame);
  });
}
