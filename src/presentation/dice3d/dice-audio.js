// Pure Web Audio API 3D Dice Sound Synthesizer (zero external assets, offline & MV3 safe)
const MUTE_KEY = 'ronda_dice_audio_muted';
let audioCtx = null;
let unlockBound = false;

export function isDiceSoundMuted() {
  try { return localStorage.getItem(MUTE_KEY) === '1'; } catch { return false; }
}

export function toggleDiceSoundMuted() {
  const next = !isDiceSoundMuted();
  try { localStorage.setItem(MUTE_KEY, next ? '1' : '0'); } catch {}
  return next;
}

function ensureCtx() {
  if (isDiceSoundMuted()) return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  return audioCtx;
}

export function isDiceAudioSuspended() {
  if (isDiceSoundMuted()) return false;
  const ctx = ensureCtx();
  return !!ctx && ctx.state === 'suspended';
}

export function unlockDiceAudio() {
  const tryUnlock = () => {
    const ctx = ensureCtx();
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  };
  tryUnlock();
  if (unlockBound || typeof window === 'undefined') return;
  unlockBound = true;
  ['pointerdown', 'keydown', 'touchstart'].forEach(ev => {
    window.addEventListener(ev, tryUnlock, { passive: true });
  });
}

function withActiveCtx(fn) {
  const ctx = ensureCtx();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    ctx.resume().then(() => fn(ctx)).catch(() => {});
    return;
  }
  fn(ctx);
}

function playClack(ctx, when, freq = 520, vol = 0.16, dur = 0.045) {
  const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < sampleCount; i += 1) {
    const env = Math.pow(1 - i / sampleCount, 2.4);
    data[i] = (Math.random() * 2 - 1) * env;
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buf;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(freq, when);
  filter.Q.setValueAtTime(3.2, when);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, when);
  gain.gain.exponentialRampToValueAtTime(0.001, when + dur);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  noise.start(when);

  const osc = ctx.createOscillator();
  const oGain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq * 0.42, when);
  osc.frequency.exponentialRampToValueAtTime(freq * 0.18, when + dur * 0.8);
  oGain.gain.setValueAtTime(vol * 0.55, when);
  oGain.gain.exponentialRampToValueAtTime(0.001, when + dur * 0.8);
  osc.connect(oGain);
  oGain.connect(ctx.destination);
  osc.start(when);
  osc.stop(when + dur);
}

export function playDiceThrowSound(diceCount = 1) {
  withActiveCtx(ctx => {
    const now = ctx.currentTime;
    const bursts = Math.min(6, Math.max(2, diceCount + 1));
    for (let i = 0; i < bursts; i += 1) {
      const t = now + i * 0.042 + Math.random() * 0.018;
      playClack(ctx, t, 460 + Math.random() * 440, 0.13 + Math.random() * 0.06, 0.042);
    }
  });
}

export function playDiceBounceSound(intensity = 0.6) {
  withActiveCtx(ctx => {
    const clamped = Math.max(0.15, Math.min(1, Number(intensity) || 0.5));
    const freq = 380 + Math.random() * 480;
    playClack(ctx, ctx.currentTime, freq, clamped * 0.24, 0.036 + clamped * 0.025);
  });
}

export function playDiceSettleSound({ isCrit = false, isFumble = false, hitOutcome = null } = {}) {
  withActiveCtx(ctx => {
    const now = ctx.currentTime;
    if (isCrit) {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        const t = now + idx * 0.065;
        osc.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(0.14, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
        osc.connect(g); g.connect(ctx.destination);
        osc.start(t); osc.stop(t + 0.44);
      });
      return;
    }

    if (isFumble) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(62, now + 0.34);
      g.gain.setValueAtTime(0.12, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(now); osc.stop(now + 0.38);
      return;
    }

    if (hitOutcome === 'hit') {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.14);
      g.gain.setValueAtTime(0.085, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(now); osc.stop(now + 0.24);
    }
  });
}
