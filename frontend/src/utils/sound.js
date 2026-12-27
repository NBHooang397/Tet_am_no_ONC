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

// ===== ÂM THANH LỬA CỦI CHÁY LÁCH TÁCH KHI NẤU BÁNH CHƯNG =====
let fireRumbleSrc = null;
let fireMasterGain = null;
let firePopTimer = null;

export function startFireCrackleSound(volume = 0.45) {
  const ctx = ensureCtx();
  if (!ctx) return;
  if (fireMasterGain) {
    setFireCrackleVolume(volume);
    return;
  }

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.001, ctx.currentTime);
  master.gain.linearRampToValueAtTime(Math.max(0.001, Math.min(1, volume)), ctx.currentTime + 0.55);
  master.connect(ctx.destination);
  fireMasterGain = master;

  // Lớp nền lửa rì rầm ấm áp (filtered brown-ish noise loop)
  const loopLen = ctx.sampleRate * 3;
  const buf = ctx.createBuffer(1, loopLen, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < loopLen; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.045 * white) / 1.045;
    data[i] = last * 2.8;
  }

  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.loop = true;

  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(240, ctx.currentTime);

  const rumbleGain = ctx.createGain();
  rumbleGain.gain.value = 0.34;

  src.connect(lp);
  lp.connect(rumbleGain);
  rumbleGain.connect(master);
  src.start();
  fireRumbleSrc = src;

  // Lớp tiếng củi nổ lách tách ngẫu nhiên
  const schedulePop = () => {
    if (!fireMasterGain || !audioCtx) return;
    const now = audioCtx.currentTime;
    const popCount = Math.random() < 0.35 ? 2 : 1;
    for (let k = 0; k < popCount; k++) {
      const t = now + k * (0.02 + Math.random() * 0.06);
      const dur = 0.012 + Math.random() * 0.026;
      const samples = Math.max(64, Math.floor(audioCtx.sampleRate * dur));
      const pBuf = audioCtx.createBuffer(1, samples, audioCtx.sampleRate);
      const pd = pBuf.getChannelData(0);
      for (let i = 0; i < samples; i++) {
        const env = Math.pow(1 - i / samples, 2.4);
        pd[i] = (Math.random() * 2 - 1) * env;
      }

      const pSrc = audioCtx.createBufferSource();
      pSrc.buffer = pBuf;

      const bp = audioCtx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1400 + Math.random() * 2400, t);
      bp.Q.value = 1.6 + Math.random() * 2.0;

      const pg = audioCtx.createGain();
      pg.gain.setValueAtTime(0.08 + Math.random() * 0.14, t);

      pSrc.connect(bp);
      bp.connect(pg);
      pg.connect(master);
      pSrc.start(t);
    }

    const nextMs = 110 + Math.random() * 440;
    firePopTimer = setTimeout(schedulePop, nextMs);
  };
  schedulePop();
}

export function setFireCrackleVolume(volume) {
  if (!fireMasterGain || !audioCtx) return;
  const v = Math.max(0.001, Math.min(1, volume));
  fireMasterGain.gain.cancelScheduledValues(audioCtx.currentTime);
  fireMasterGain.gain.linearRampToValueAtTime(v, audioCtx.currentTime + 0.3);
}

export function stopFireCrackleSound() {
  if (firePopTimer) {
    clearTimeout(firePopTimer);
    firePopTimer = null;
  }
  const src = fireRumbleSrc;
  const master = fireMasterGain;
  fireRumbleSrc = null;
  fireMasterGain = null;
  if (src) {
    try {
      src.stop();
      src.disconnect();
    } catch {
      // ignore if already stopped
    }
  }
  if (master) {
    try {
      master.disconnect();
    } catch {
      // ignore
    }
  }
}

export function playFireWhooshBurst() {
  const ctx = ensureCtx();
  if (!ctx) return;
  const dur = 0.52;
  const samples = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, samples, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < samples; i++) {
    const t = i / samples;
    const env = Math.sin(t * Math.PI) * Math.pow(1 - t, 0.5);
    d[i] = (Math.random() * 2 - 1) * env * 0.4;
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const bp = ctx.createBiquadFilter();
  bp.type = 'lowpass';
  bp.frequency.setValueAtTime(220, ctx.currentTime);
  bp.frequency.exponentialRampToValueAtTime(920, ctx.currentTime + dur * 0.35);
  bp.frequency.exponentialRampToValueAtTime(180, ctx.currentTime + dur);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(0.28, ctx.currentTime + 0.08);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  src.connect(bp);
  bp.connect(gain);
  gain.connect(ctx.destination);
  src.start();
}
