let audioCtx: AudioContext | null = null;
let isAudioMuted = false;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function setMuted(muted: boolean) {
  isAudioMuted = muted;
  if (musicMasterGain && audioCtx) {
    musicMasterGain.gain.setTargetAtTime(
      muted ? 0 : 0.22,
      audioCtx.currentTime,
      0.03
    );
  }
}

export function getMuted(): boolean {
  return isAudioMuted;
}

// ============================================================================
// Dynamic Geometry-Dash-Style Procedural EDM Sequencer
// ============================================================================
interface MusicState {
  stage: number;
  isBoss: boolean;
  inSanctuary: boolean;
  isPaused: boolean;
  enemyCount: number;
  killEnergy: number; // 0..1 decays over time, spiked on kills
  duckUntil: number;  // audioCtx.currentTime timestamp
}

const musicState: MusicState = {
  stage: 1,
  isBoss: false,
  inSanctuary: false,
  isPaused: false,
  enemyCount: 0,
  killEnergy: 0,
  duckUntil: 0,
};

let musicTimer: ReturnType<typeof setInterval> | null = null;
let musicStep = 0;
let nextNoteTime = 0;
let musicMasterGain: GainNode | null = null;
let musicFilter: BiquadFilterNode | null = null;
let noiseBuffer: AudioBuffer | null = null;

// Root frequencies per stage (E2, F#2, D2, C#2, E2)
const STAGE_ROOTS = [82.41, 92.5, 73.42, 69.3, 82.41];
// Minor pentatonic / natural minor semitone intervals for GD-style arps
const ARP_PATTERN_NORMAL = [0, 7, 12, 15, 19, 15, 12, 7, 0, 10, 12, 14, 15, 14, 12, 10];
const ARP_PATTERN_BOSS = [0, 1, 7, 12, 13, 12, 7, 1, 0, 7, 12, 15, 19, 15, 12, 8];
const BASS_OFFSETS = [0, 0, 12, 0, 0, 0, 12, 7, 3, 3, 15, 3, 5, 5, 17, 7];

function ensureMusicGraph(ctx: AudioContext) {
  if (!musicMasterGain) {
    musicMasterGain = ctx.createGain();
    musicMasterGain.gain.value = isAudioMuted ? 0 : 0.22;
    musicMasterGain.connect(ctx.destination);
  }
  if (!musicFilter) {
    musicFilter = ctx.createBiquadFilter();
    musicFilter.type = "lowpass";
    musicFilter.frequency.value = 3200;
    musicFilter.Q.value = 1.2;
    musicFilter.connect(musicMasterGain);
  }
  if (!noiseBuffer) {
    const len = Math.floor(ctx.sampleRate * 0.15);
    noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
  }
}

function scheduleKick(ctx: AudioContext, time: number, vol = 0.7) {
  if (!musicMasterGain) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(145, time);
  osc.frequency.exponentialRampToValueAtTime(42, time + 0.09);

  gain.gain.setValueAtTime(vol, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.13);

  osc.connect(gain);
  gain.connect(musicMasterGain);
  osc.start(time);
  osc.stop(time + 0.14);
}

function scheduleSnare(ctx: AudioContext, time: number, vol = 0.28) {
  if (!musicFilter || !noiseBuffer) return;
  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuffer;
  const bp = ctx.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.setValueAtTime(1800, time);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.11);

  noise.connect(bp);
  bp.connect(gain);
  gain.connect(musicFilter);
  noise.start(time);
  noise.stop(time + 0.12);
}

function scheduleHiHat(ctx: AudioContext, time: number, vol = 0.12) {
  if (!musicFilter || !noiseBuffer) return;
  const noise = ctx.createBufferSource();
  noise.buffer = noiseBuffer;
  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.setValueAtTime(7000, time);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.04);

  noise.connect(hp);
  hp.connect(gain);
  gain.connect(musicFilter);
  noise.start(time);
  noise.stop(time + 0.045);
}

function scheduleBass(ctx: AudioContext, time: number, freq: number, dur: number, vol = 0.24) {
  if (!musicFilter) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sawtooth";
  osc.frequency.setValueAtTime(freq, time);

  gain.gain.setValueAtTime(vol, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

  osc.connect(gain);
  gain.connect(musicFilter);
  osc.start(time);
  osc.stop(time + dur + 0.01);
}

function scheduleLead(
  ctx: AudioContext,
  time: number,
  freq: number,
  dur: number,
  vol = 0.16,
  wave: OscillatorType = "square"
) {
  if (!musicFilter) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = wave;
  osc.frequency.setValueAtTime(freq, time);

  gain.gain.setValueAtTime(vol, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

  osc.connect(gain);
  gain.connect(musicFilter);
  osc.start(time);
  osc.stop(time + dur + 0.01);
}

function scheduleMusicStep(ctx: AudioContext, step: number, time: number) {
  if (isAudioMuted) return;
  ensureMusicGraph(ctx);
  if (!musicFilter) return;

  // Decay kill energy smoothly
  musicState.killEnergy = Math.max(0, musicState.killEnergy - 0.03);

  const stageIdx = Math.max(0, Math.min(4, (musicState.stage - 1) % 5));
  const root = STAGE_ROOTS[stageIdx];
  const isDucking = time < musicState.duckUntil;

  // Dynamic filter cutoff based on game state
  let targetCutoff = 2400 + musicState.killEnergy * 3800 + Math.min(1, musicState.enemyCount / 10) * 1200;
  if (musicState.isBoss) targetCutoff += 1400;
  if (musicState.inSanctuary || musicState.isPaused) targetCutoff = 620;
  if (isDucking) targetCutoff = 260;

  musicFilter.frequency.setTargetAtTime(Math.min(7800, targetCutoff), time, 0.04);

  const s = step % 16;

  // Sanctuary / Paused: chill ambient arp only
  if (musicState.inSanctuary || musicState.isPaused) {
    if (s % 2 === 0) {
      const semi = ARP_PATTERN_NORMAL[s];
      const leadFreq = root * 4 * Math.pow(2, semi / 12);
      scheduleLead(ctx, time, leadFreq, 0.18, 0.09, "triangle");
    }
    if (s === 0 || s === 8) {
      scheduleBass(ctx, time, root, 0.35, 0.14);
    }
    return;
  }

  // Driving 4-on-the-floor kick
  if (s % 4 === 0) {
    scheduleKick(ctx, time, musicState.isBoss ? 0.78 : 0.65);
  }

  // Crisp EDM snare on beats 2 & 4
  if (s === 4 || s === 12) {
    scheduleSnare(ctx, time, musicState.isBoss ? 0.32 : 0.25);
  }

  // Hi-hats: offbeat normally, driving 16ths in Boss or high kill energy
  if (musicState.isBoss || musicState.killEnergy > 0.35) {
    scheduleHiHat(ctx, time, s % 2 === 1 ? 0.13 : 0.06);
  } else if (s % 2 === 1) {
    scheduleHiHat(ctx, time, 0.1);
  }

  // Rolling Geometry-Dash bassline
  const bassSemi = BASS_OFFSETS[s];
  const bassFreq = root * Math.pow(2, bassSemi / 12);
  scheduleBass(ctx, time, bassFreq, 0.095, 0.22);

  // Arpeggiated synth lead
  const pattern = musicState.isBoss ? ARP_PATTERN_BOSS : ARP_PATTERN_NORMAL;
  const arpSemi = pattern[s];
  const octaveMult = musicState.killEnergy > 0.55 && s % 4 === 2 ? 8 : 4;
  const leadFreq = root * octaveMult * Math.pow(2, arpSemi / 12);
  const leadVol = 0.11 + musicState.killEnergy * 0.06 + (musicState.isBoss ? 0.03 : 0);
  scheduleLead(ctx, time, leadFreq, 0.085, leadVol, musicState.isBoss ? "sawtooth" : "square");
}

export function startMusic() {
  if (typeof window === "undefined") return;
  const ctx = getAudioContext();
  if (!ctx) return;
  ensureMusicGraph(ctx);

  if (musicTimer !== null) return;
  nextNoteTime = ctx.currentTime + 0.05;

  musicTimer = setInterval(() => {
    const c = getAudioContext();
    if (!c) return;
    const bpm = musicState.isBoss
      ? 148
      : musicState.inSanctuary
      ? 112
      : 136 + (musicState.stage - 1) * 2;
    const stepDur = 60 / bpm / 4; // 16th note

    while (nextNoteTime < c.currentTime + 0.12) {
      scheduleMusicStep(c, musicStep, nextNoteTime);
      nextNoteTime += stepDur;
      musicStep = (musicStep + 1) % 64;
    }
  }, 25);
}

export function stopMusic() {
  if (musicTimer !== null) {
    clearInterval(musicTimer);
    musicTimer = null;
  }
  musicStep = 0;
  musicState.killEnergy = 0;
}

export function updateMusicState(next: {
  stage: number;
  isBoss: boolean;
  inSanctuary: boolean;
  isPaused: boolean;
  enemyCount: number;
}) {
  musicState.stage = next.stage;
  musicState.isBoss = next.isBoss;
  musicState.inSanctuary = next.inSanctuary;
  musicState.isPaused = next.isPaused;
  musicState.enemyCount = next.enemyCount;
}

export function notifyMusicKill() {
  musicState.killEnergy = Math.min(1, musicState.killEnergy + 0.42);
}

export function notifyMusicImpact() {
  const ctx = getAudioContext();
  if (ctx) {
    musicState.duckUntil = ctx.currentTime + 0.28;
  }
}

export function playLaserSound() {
  if (isAudioMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(120, ctx.currentTime + 0.12);

    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.12);
  } catch {}
}

export function playEnemyHitSound() {
  if (isAudioMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "square";
    osc.frequency.setValueAtTime(320, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(160, ctx.currentTime + 0.08);

    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.08);
  } catch {}
}

export function playExplosionSound() {
  if (isAudioMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const bufferSize = ctx.sampleRate * 0.25;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(600, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + 0.25);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    noise.start();
  } catch {}
}

export function playPlayerHitSound() {
  if (isAudioMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(180, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(50, ctx.currentTime + 0.2);

    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.2);
  } catch {}
}

export function playWaveClearSound() {
  if (isAudioMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.08);

      gain.gain.setValueAtTime(0.08, ctx.currentTime + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.08 + 0.12);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(ctx.currentTime + idx * 0.08);
      osc.stop(ctx.currentTime + idx * 0.08 + 0.12);
    });
  } catch {}
}

export function playGameOverSound() {
  if (isAudioMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const notes = [300, 260, 220, 160];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.15);

      gain.gain.setValueAtTime(0.1, ctx.currentTime + idx * 0.15);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.15 + 0.2);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(ctx.currentTime + idx * 0.15);
      osc.stop(ctx.currentTime + idx * 0.15 + 0.2);
    });
  } catch {}
}

export function playShopBuySound() {
  if (isAudioMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.05);

      gain.gain.setValueAtTime(0.09, ctx.currentTime + idx * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.05 + 0.1);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(ctx.currentTime + idx * 0.05);
      osc.stop(ctx.currentTime + idx * 0.05 + 0.1);
    });
  } catch {}
}

export function playEmpSound() {
  if (isAudioMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    osc.frequency.setValueAtTime(140, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(25, ctx.currentTime + 0.4);

    gain.gain.setValueAtTime(0.3, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.4);
  } catch {}
}

export function playPowerupPickupSound() {
  if (isAudioMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const notes = [587.33, 880, 1174.66];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.06);

      gain.gain.setValueAtTime(0.1, ctx.currentTime + idx * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.06 + 0.09);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(ctx.currentTime + idx * 0.06);
      osc.stop(ctx.currentTime + idx * 0.06 + 0.09);
    });
  } catch {}
}

export function playKeyPickupSound() {
  if (isAudioMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const notes = [783.99, 987.77, 1318.51];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.08);

      gain.gain.setValueAtTime(0.12, ctx.currentTime + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.08 + 0.15);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(ctx.currentTime + idx * 0.08);
      osc.stop(ctx.currentTime + idx * 0.08 + 0.15);
    });
  } catch {}
}

export function playBossAlertSound() {
  if (isAudioMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const freqs = [220, 180, 220, 180];
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.18);

      gain.gain.setValueAtTime(0.15, ctx.currentTime + idx * 0.18);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.18 + 0.16);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(ctx.currentTime + idx * 0.18);
      osc.stop(ctx.currentTime + idx * 0.18 + 0.16);
    });
  } catch {}
}

export function playBossHitSound() {
  if (isAudioMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(140, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(45, ctx.currentTime + 0.12);

    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start();
    osc.stop(ctx.currentTime + 0.12);
  } catch {}
}

export function playBossDefeatSound() {
  if (isAudioMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const notes = [392, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.1);

      gain.gain.setValueAtTime(0.14, ctx.currentTime + idx * 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.1 + 0.25);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(ctx.currentTime + idx * 0.1);
      osc.stop(ctx.currentTime + idx * 0.1 + 0.25);
    });
  } catch {}
}

export function playOverheatSound() {
  if (isAudioMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(520, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(110, ctx.currentTime + 0.28);

    gain.gain.setValueAtTime(0.11, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.28);
  } catch {}
}

export function playVentReadySound() {
  if (isAudioMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const notes = [440, 659.25];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.055);
      gain.gain.setValueAtTime(0.07, ctx.currentTime + idx * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.055 + 0.09);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.055);
      osc.stop(ctx.currentTime + idx * 0.055 + 0.09);
    });
  } catch {}
}

export function playStageWarpSound() {
  if (isAudioMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(180, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.35);

    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
  } catch {}
}

export function playBossPhaseSound() {
  if (isAudioMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const freqs = [150, 225, 130];
    freqs.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.09);
      gain.gain.setValueAtTime(0.13, ctx.currentTime + idx * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.09 + 0.14);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.09);
      osc.stop(ctx.currentTime + idx * 0.09 + 0.14);
    });
  } catch {}
}

export function playMineExplosionSound() {
  if (isAudioMuted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(135, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(34, ctx.currentTime + 0.32);

    gain.gain.setValueAtTime(0.22, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.32);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.32);
  } catch {}
}
