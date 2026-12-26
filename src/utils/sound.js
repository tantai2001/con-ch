// Loud & Punchy Web Audio API Arcade, Frog, Meme SFX & DJ Pad Synthesizer

let audioCtx = null;
let masterGain = null;

async function ensureCtx() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    audioCtx = new AudioContext();

    const compressor = audioCtx.createDynamicsCompressor();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = 0.88;
    compressor.connect(masterGain);
    masterGain.connect(audioCtx.destination);
    audioCtx._out = compressor;
  }
  if (audioCtx.state === 'suspended') {
    try {
      await audioCtx.resume();
    } catch {
      // Ignore autoplay restriction errors
    }
  }
  return audioCtx;
}

async function playTone(freq, duration, type = 'square', volume = 0.35, delay = 0) {
  const ctx = await ensureCtx();
  if (!ctx || !ctx._out) return;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const startAt = ctx.currentTime + delay;

  osc.type = type;
  osc.frequency.setValueAtTime(freq, startAt);

  gain.gain.setValueAtTime(0.001, startAt);
  gain.gain.linearRampToValueAtTime(volume, startAt + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.001, startAt + duration);

  osc.connect(gain);
  gain.connect(ctx._out);

  osc.start(startAt);
  osc.stop(startAt + duration + 0.03);
}

export function vibrate(pattern = 30) {
  if (typeof navigator !== 'undefined' && navigator.vibrate) {
    navigator.vibrate(pattern);
  }
}

export const arcadeSfx = {
  async click(enabled = true) {
    if (!enabled) return;
    await playTone(620, 0.06, 'square', 0.25);
    vibrate(15);
  },

  async start(enabled = true) {
    if (!enabled) return;
    await playTone(440, 0.09, 'square', 0.32, 0);
    playTone(554.37, 0.09, 'square', 0.32, 0.08);
    playTone(659.25, 0.09, 'square', 0.32, 0.16);
    playTone(880, 0.18, 'square', 0.36, 0.24);
    vibrate([25, 30, 35]);
  },

  async pause(enabled = true) {
    if (!enabled) return;
    await playTone(520, 0.09, 'triangle', 0.38, 0);
    playTone(340, 0.16, 'triangle', 0.36, 0.09);
    vibrate(40);
  },

  async frog(enabled = true) {
    if (!enabled) return;
    const ctx = await ensureCtx();
    if (!ctx || !ctx._out) return;

    [0, 0.2].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const startAt = ctx.currentTime + offset;

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(175, startAt);
      osc.frequency.exponentialRampToValueAtTime(420, startAt + 0.09);
      osc.frequency.exponentialRampToValueAtTime(220, startAt + 0.14);

      gain.gain.setValueAtTime(0.01, startAt);
      gain.gain.linearRampToValueAtTime(0.42, startAt + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.15);

      osc.connect(gain);
      gain.connect(ctx._out);

      osc.start(startAt);
      osc.stop(startAt + 0.16);
    });
    vibrate([30, 45, 30]);
  },

  async bonk(enabled = true) {
    if (!enabled) return;
    const ctx = await ensureCtx();
    if (!ctx || !ctx._out) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = ctx.currentTime;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(480, t);
    osc.frequency.exponentialRampToValueAtTime(110, t + 0.14);
    gain.gain.setValueAtTime(0.65, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(gain);
    gain.connect(ctx._out);
    osc.start(t);
    osc.stop(t + 0.18);
    vibrate([40, 20]);
  },

  async bruh(enabled = true) {
    if (!enabled) return;
    const ctx = await ensureCtx();
    if (!ctx || !ctx._out) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = ctx.currentTime;
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, t);
    osc.frequency.exponentialRampToValueAtTime(75, t + 0.38);
    gain.gain.setValueAtTime(0.45, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
    osc.connect(gain);
    gain.connect(ctx._out);
    osc.start(t);
    osc.stop(t + 0.42);
    vibrate(60);
  },

  async boing(enabled = true) {
    if (!enabled) return;
    const ctx = await ensureCtx();
    if (!ctx || !ctx._out) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = ctx.currentTime;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(660, t + 0.12);
    osc.frequency.exponentialRampToValueAtTime(340, t + 0.24);
    osc.frequency.exponentialRampToValueAtTime(560, t + 0.34);
    gain.gain.setValueAtTime(0.5, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
    osc.connect(gain);
    gain.connect(ctx._out);
    osc.start(t);
    osc.stop(t + 0.38);
    vibrate(25);
  },

  async coin(enabled = true) {
    if (!enabled) return;
    await playTone(987.77, 0.08, 'square', 0.32, 0);
    playTone(1318.51, 0.28, 'square', 0.35, 0.08);
    vibrate([20, 20]);
  },

  async airhorn(enabled = true) {
    if (!enabled) return;
    const freqs = [392, 415, 587];
    await playTone(freqs[0], 0.32, 'sawtooth', 0.26, 0);
    freqs.slice(1).forEach((f) => playTone(f, 0.32, 'sawtooth', 0.26, 0));
    playTone(freqs[0], 0.42, 'sawtooth', 0.26, 0.36);
    freqs.slice(1).forEach((f) => playTone(f, 0.42, 'sawtooth', 0.26, 0.36));
    vibrate([60, 40, 100]);
  },

  async rimshot(enabled = true) {
    if (!enabled) return;
    await djSfx.kick();
    setTimeout(() => djSfx.snare(), 140);
    setTimeout(() => djSfx.hihat(), 260);
  },

  async complete(enabled = true) {
    if (!enabled) return;
    const notes = [
      [523.25, 0.1, 0],
      [659.25, 0.1, 0.09],
      [783.99, 0.1, 0.18],
      [1046.5, 0.3, 0.27],
    ];
    await playTone(notes[0][0], notes[0][1], 'square', 0.35, notes[0][2]);
    notes.slice(1).forEach(([f, d, delay]) => playTone(f, d, 'square', 0.35, delay));
    vibrate([45, 45, 90]);
  },

  async alarm(enabled = true) {
    if (!enabled) return;
    await playTone(880, 0.12, 'square', 0.42, 0);
    for (let i = 0; i < 3; i++) {
      const base = i * 0.35;
      playTone(880, 0.12, 'square', 0.42, base);
      playTone(1174.66, 0.16, 'square', 0.42, base + 0.12);
    }
    vibrate([120, 60, 120, 60, 180]);
  },

  async remove(enabled = true) {
    if (!enabled) return;
    await playTone(360, 0.08, 'sawtooth', 0.3, 0);
    playTone(180, 0.15, 'sawtooth', 0.3, 0.07);
    vibrate(30);
  },

  async randomMeme(enabled = true) {
    if (!enabled) return;
    const fns = [
      () => this.frog(true),
      () => this.bonk(true),
      () => this.boing(true),
      () => this.coin(true),
      () => this.bruh(true),
      () => this.airhorn(true),
      () => this.rimshot(true),
    ];
    await fns[Math.floor(Math.random() * fns.length)]();
  },
};

export const djSfx = {
  async kick() {
    const ctx = await ensureCtx();
    if (!ctx || !ctx._out) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = ctx.currentTime;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    gain.gain.setValueAtTime(0.65, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    osc.connect(gain);
    gain.connect(ctx._out);
    osc.start(t);
    osc.stop(t + 0.2);
    vibrate(25);
  },

  async snare() {
    const ctx = await ensureCtx();
    if (!ctx || !ctx._out) return;
    const bufferSize = ctx.sampleRate * 0.14;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 900;

    const gain = ctx.createGain();
    const t = ctx.currentTime;
    gain.gain.setValueAtTime(0.4, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx._out);
    noise.start(t);
    vibrate(15);
  },

  async hihat() {
    const ctx = await ensureCtx();
    if (!ctx || !ctx._out) return;
    const bufferSize = ctx.sampleRate * 0.06;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 5000;

    const gain = ctx.createGain();
    const t = ctx.currentTime;
    gain.gain.setValueAtTime(0.28, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx._out);
    noise.start(t);
  },

  async laser() {
    const ctx = await ensureCtx();
    if (!ctx || !ctx._out) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = ctx.currentTime;
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(980, t);
    osc.frequency.exponentialRampToValueAtTime(140, t + 0.18);
    gain.gain.setValueAtTime(0.32, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
    osc.connect(gain);
    gain.connect(ctx._out);
    osc.start(t);
    osc.stop(t + 0.2);
    vibrate(20);
  },

  async synth(freq = 523.25) {
    await playTone(freq, 0.22, 'triangle', 0.38, 0);
    vibrate(15);
  },

  async clap() {
    await djSfx.snare();
    setTimeout(() => djSfx.snare(), 45);
  },
};

// Background Beat Sequencer (Lo-fi Chill & Arcade)
let bgTimer = null;
let bgStep = 0;
let bgMode = 'off';

const LOFI_NOTES = [261.63, 0, 329.63, 392.0, 293.66, 0, 349.23, 440.0];
const ARCADE_NOTES = [523.25, 659.25, 783.99, 659.25, 587.33, 698.46, 880.0, 783.99];

export const bgMusic = {
  getMode() {
    return bgMode;
  },

  stop() {
    if (bgTimer) {
      clearInterval(bgTimer);
      bgTimer = null;
    }
    bgMode = 'off';
  },

  async start(mode = 'lofi') {
    this.stop();
    await ensureCtx();
    bgMode = mode;
    bgStep = 0;
    const tempoMs = mode === 'arcade' ? 210 : 340;

    bgTimer = setInterval(() => {
      const step = bgStep % 8;
      if (mode === 'lofi') {
        if (step === 0 || step === 3 || step === 4) djSfx.kick();
        if (step === 2 || step === 6) djSfx.snare();
        if (step % 2 === 1) djSfx.hihat();
        const note = LOFI_NOTES[step];
        if (note) playTone(note, 0.35, 'sine', 0.14, 0);
      } else {
        if (step % 2 === 0) djSfx.kick();
        if (step === 2 || step === 6) djSfx.snare();
        djSfx.hihat();
        const note = ARCADE_NOTES[step];
        if (note) playTone(note, 0.14, 'square', 0.11, 0);
      }
      bgStep += 1;
    }, tempoMs);
  },
};
