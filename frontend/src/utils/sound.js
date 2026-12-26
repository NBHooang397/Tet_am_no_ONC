// Tổng hợp âm thanh Web Audio API (không cần file âm thanh ngoài)
let audioCtx = null;
let bgmTimer = null;
let bgmStep = 0;

// Giai điệu ngũ cung xuân nhẹ nhàng (C5 D5 E5 G5 A5)
const SPRING_NOTES = [
  523.25, 659.25, 587.33, 523.25,
  783.99, 659.25, 587.33, 0,
  659.25, 783.99, 880.0, 783.99,
  659.25, 523.25, 587.33, 0,
];

function ensureCtx() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playPageFlipSound() {
  const ctx = ensureCtx();
  if (!ctx) return;

  const duration = 0.24;
  const sampleCount = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i++) {
    const env = Math.sin((i / sampleCount) * Math.PI) * Math.pow(1 - i / sampleCount, 0.7);
    data[i] = (Math.random() * 2 - 1) * env * 0.28;
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1100, ctx.currentTime);
  filter.frequency.exponentialRampToValueAtTime(2400, ctx.currentTime + duration);
  filter.Q.value = 1.4;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(0.18, ctx.currentTime + 0.04);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  noise.start();
}

export function playBeadClickSound() {
  const ctx = ensureCtx();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(620, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(320, ctx.currentTime + 0.045);

  gain.gain.setValueAtTime(0.06, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.055);
}

export function startSpringBgm() {
  stopSpringBgm();
  const ctx = ensureCtx();
  if (!ctx) return;

  const playNote = () => {
    const freq = SPRING_NOTES[bgmStep % SPRING_NOTES.length];
    bgmStep++;
    if (!freq) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.025, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 1.0);
  };

  playNote();
  bgmTimer = setInterval(playNote, 680);
}

export function stopSpringBgm() {
  if (bgmTimer) {
    clearInterval(bgmTimer);
    bgmTimer = null;
  }
}

// Tiếng mèo kêu "meo~ meo~" bằng Web Audio API
export function playCatMeow() {
  const ctx = ensureCtx();
  if (!ctx) return;
  [0, 0.42].forEach((offset) => {
    const t = ctx.currentTime + offset;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc2.type = 'triangle';
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1100, t);
    filter.frequency.exponentialRampToValueAtTime(1650, t + 0.14);
    filter.frequency.exponentialRampToValueAtTime(880, t + 0.34);
    filter.Q.value = 3.2;

    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(790, t + 0.13);
    osc.frequency.exponentialRampToValueAtTime(460, t + 0.35);

    osc2.frequency.setValueAtTime(1040, t);
    osc2.frequency.exponentialRampToValueAtTime(1580, t + 0.13);
    osc2.frequency.exponentialRampToValueAtTime(920, t + 0.35);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.14, t + 0.05);
    gain.gain.linearRampToValueAtTime(0.11, t + 0.22);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc2.start(t);
    osc.stop(t + 0.38);
    osc2.stop(t + 0.38);
  });
}

// Tiếng chó sủa "gâu! gâu!" ấm gọn
export function playDogBark() {
  const ctx = ensureCtx();
  if (!ctx) return;
  [0, 0.26].forEach((offset) => {
    const t = ctx.currentTime + offset;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(290, t);
    osc.frequency.exponentialRampToValueAtTime(165, t + 0.15);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(950, t);
    filter.frequency.exponentialRampToValueAtTime(320, t + 0.15);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.24, t + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.17);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.19);
  });
}

// Tiếng gà kêu "cục cục tác!"
export function playChickenCluck() {
  const ctx = ensureCtx();
  if (!ctx) return;
  const seq = [
    { off: 0.0, f1: 680, f2: 420, dur: 0.09 },
    { off: 0.13, f1: 720, f2: 460, dur: 0.09 },
    { off: 0.28, f1: 580, f2: 1120, dur: 0.18 },
  ];
  seq.forEach((n) => {
    const t = ctx.currentTime + n.off;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(n.f1, t);
    osc.frequency.exponentialRampToValueAtTime(n.f2, t + n.dur);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.18, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, t + n.dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + n.dur + 0.02);
  });
}

// Tiếng vén rèm nhung lụa mềm mại khi khai mở màn hình
export function playCurtainOpenSound() {
  const ctx = ensureCtx();
  if (!ctx) return;
  const duration = 0.72;
  const sampleCount = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i++) {
    const t = i / sampleCount;
    const env = Math.sin(t * Math.PI) * (0.65 + 0.35 * Math.sin(t * 22));
    data[i] = (Math.random() * 2 - 1) * env * 0.22;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(420, ctx.currentTime);
  filter.frequency.exponentialRampToValueAtTime(1650, ctx.currentTime + duration * 0.65);
  filter.Q.value = 1.1;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(0.22, ctx.currentTime + 0.14);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start();
}
