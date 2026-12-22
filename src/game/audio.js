/* Səs effektləri və musiqi: fayllar (sound.js), yüklənməyibsə sintez. */

import { frand } from './rng.js';
import * as Voice from './voice.js';
import { S } from './state.js';
import { cam } from './core.js';
import { musicTick as fileMusic, musicVisible, sfxBuf, soundInit } from './sound.js';

export let OPT = { mus: 0.7, sfx: 1, vo: 1, fxq: 1, hints: 1 };
export let voG = null;
S.sfxOn = true;
S.musOn = true;
export let ac = null,
  nb = null,
  sfxG = null,
  musG = null,
  rev = null;
export const sl = {},
  MUS = { next: 0, step: 0, int: 0.1, timer: 0 };
export function audioInit() {
  if (ac) {
    if (ac.state === 'suspended') ac.resume();
    return;
  }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = nb.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = frand() * 2 - 1;
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 4;
    comp.connect(ac.destination);
    const bus = ac.createGain();
    bus.gain.value = 0.9;
    bus.connect(comp);
    sfxG = ac.createGain();
    sfxG.gain.value = OPT.sfx;
    sfxG.connect(bus);
    musG = ac.createGain();
    musG.gain.value = 0.42 * OPT.mus;
    musG.connect(bus);
    voG = ac.createGain();
    voG.gain.value = 0.9 * OPT.vo;
    voG.connect(bus);
    Voice.init(ac, voG);
    soundInit(ac);
    rev = ac.createConvolver();
    const L = (ac.sampleRate * 1.8) | 0,
      ir = ac.createBuffer(2, L, ac.sampleRate);
    for (let c = 0; c < 2; c++) {
      const ch = ir.getChannelData(c);
      for (let i = 0; i < L; i++) ch[i] = (frand() * 2 - 1) * Math.pow(1 - i / L, 3);
    }
    rev.buffer = ir;
    const rg = ac.createGain();
    rg.gain.value = 0.28;
    rev.connect(rg).connect(bus);
    MUS.next = ac.currentTime + 0.4;
    MUS.timer = setInterval(musTick, 90);
  } catch (e) {
    ac = null;
  }
}
function route(g, wet, dest) {
  g.connect(dest || sfxG);
  if (wet) {
    const w = ac.createGain();
    w.gain.value = wet;
    g.connect(w);
    w.connect(rev);
  }
}
function nz(t0, dur, f, type, v, o = {}) {
  const s = ac.createBufferSource();
  s.buffer = nb;
  const fl = ac.createBiquadFilter();
  fl.type = type;
  fl.frequency.setValueAtTime(f, t0);
  if (o.f2) fl.frequency.exponentialRampToValueAtTime(o.f2, t0 + dur);
  fl.Q.value = o.q || 1;
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t0 + (o.att || 0.005));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  s.connect(fl).connect(g);
  route(g, o.wet, o.dest);
  s.start(t0, frand() * 1.4);
  s.stop(t0 + dur + 0.05);
}
function tn(t0, f1, f2, dur, v, type, o = {}) {
  const os = ac.createOscillator();
  os.type = type;
  os.frequency.setValueAtTime(f1, t0);
  if (f2 !== f1) os.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t0 + (o.att || 0.005));
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  os.connect(g);
  route(g, o.wet, o.dest);
  os.start(t0);
  os.stop(t0 + dur + 0.05);
}
let voices = 0;
const MAX_VOICES = 28;
/** Fayl effekti: dünyadakı səslərə yüngül ton fərqi və əks-səda, interfeys səsləri olduğu kimi. */
function playBuf(fb, v, world) {
  if (voices >= MAX_VOICES) return;
  try {
    const s = ac.createBufferSource();
    s.buffer = fb.buf;
    if (world) s.playbackRate.value = 0.94 + frand() * 0.12;
    const g = ac.createGain();
    g.gain.value = fb.vol * v;
    s.connect(g);
    route(g, world ? 0.12 : 0);
    voices++;
    s.onended = () => voices--;
    s.start();
  } catch (e) {}
}
export function sfx(k, x, y) {
  if (!ac || !S.sfxOn || S.NET?.fast) return; // fast: onlayn döyüşdə buraxılmış hissə sürətlə keçir
  const now = ac.currentTime,
    lim =
      {
        laser: 0.08,
        flame: 0.12,
        shot: 0.06,
        cannon: 0.09,
        rocket: 0.12,
        boom: 0.07,
        bigboom: 0.25,
        cash: 0.15
      }[k] || 0.04;
  if (sl[k] && now - sl[k] < lim) return;
  let v = 1;
  if (x !== undefined) {
    const cx = cam.x + S.VW / cam.z / 2,
      cy = cam.y + S.VH / cam.z / 2;
    v = Math.max(0, 1 - Math.hypot(x - y - cx, (x + y) / 2 - cy) / ((S.VW / cam.z) * 1.1));
    if (v < 0.05) return;
  }
  sl[k] = now;
  const fb = sfxBuf(k);
  if (fb) return playBuf(fb, v, x !== undefined);
  const r = () => 0.9 + frand() * 0.2;
  try {
    switch (k) {
      case 'shot':
        nz(now, 0.07, 2600 * r(), 'highpass', 0.1 * v, { wet: 0.15 });
        nz(now, 0.035, 900 * r(), 'bandpass', 0.08 * v, { q: 3 });
        break;
      case 'cannon':
        tn(now, 150 * r(), 40, 0.32, 0.38 * v, 'sine', { wet: 0.3 });
        nz(now, 0.45, 1500, 'lowpass', 0.32 * v, { f2: 180, wet: 0.35 });
        nz(now, 0.05, 3200, 'highpass', 0.08 * v);
        break;
      case 'rocket':
        nz(now, 0.55, 500, 'bandpass', 0.18 * v, { q: 2, f2: 2400, wet: 0.2 });
        tn(now, 280, 900, 0.2, 0.03 * v, 'sawtooth');
        break;
      case 'laser':
        tn(now, 2300 * r(), 300, 0.17, 0.07 * v, 'sine', { wet: 0.25 });
        tn(now, 2316, 320, 0.17, 0.035 * v, 'square');
        break;
      case 'flame':
        nz(now, 0.32, 700, 'bandpass', 0.16 * v, { q: 0.8, f2: 380, wet: 0.1 });
        nz(now, 0.25, 3200, 'highpass', 0.035 * v);
        break;
      case 'boom':
        tn(now, 85, 28, 0.75, 0.48 * v, 'sine', { wet: 0.4 });
        nz(now, 1.1, 1600, 'lowpass', 0.48 * v, { f2: 90, wet: 0.5 });
        for (let i = 0; i < 4; i++) nz(now + 0.05 + frand() * 0.3, 0.05, 4200, 'highpass', 0.05 * v);
        break;
      case 'bigboom':
        tn(now, 62, 22, 1.5, 0.62 * v, 'sine', { wet: 0.5 });
        nz(now, 2.3, 1200, 'lowpass', 0.62 * v, { f2: 55, wet: 0.6 });
        for (let i = 0; i < 8; i++) nz(now + 0.1 + frand() * 0.9, 0.06, 3600, 'highpass', 0.06 * v);
        break;
      case 'ready':
        [784, 988, 1319].forEach((f, i) => tn(now + i * 0.075, f, f, 0.4, 0.06, 'triangle', { wet: 0.35 }));
        break;
      case 'click':
        tn(now, 1500, 950, 0.035, 0.045, 'sine');
        break;
      case 'ack': {
        nz(now, 0.07, 2600, 'bandpass', 0.06, { q: 2 });
        const b = S.fac[S.me] === 'green' ? 880 : 620;
        tn(now + 0.06, b, b, 0.06, 0.05, 'square');
        tn(now + 0.13, b * 1.26, b * 1.26, 0.08, 0.05, 'square');
        break;
      }
      case 'err':
        tn(now, 220, 170, 0.2, 0.07, 'sawtooth');
        tn(now, 233, 180, 0.2, 0.05, 'sawtooth');
        break;
      case 'alarm':
        for (let i = 0; i < 2; i++) {
          tn(now + i * 0.46, 600, 900, 0.23, 0.07, 'sawtooth', { wet: 0.25 });
          tn(now + i * 0.46 + 0.23, 900, 600, 0.23, 0.07, 'sawtooth', { wet: 0.25 });
        }
        break;
      case 'place':
        tn(now, 170, 55, 0.28, 0.32, 'sine', { wet: 0.2 });
        nz(now, 0.16, 800, 'lowpass', 0.25);
        tn(now + 0.07, 1900, 1850, 0.18, 0.03, 'triangle', { wet: 0.35 });
        break;
      case 'cash':
        tn(now, 1568, 1568, 0.12, 0.05, 'sine', { wet: 0.25 });
        tn(now + 0.06, 2349, 2349, 0.2, 0.04, 'sine', { wet: 0.25 });
        break;
      case 'tornado':
        nz(now, 9.5, 260, 'bandpass', 0.28, { q: 1.4, f2: 950, wet: 0.45, att: 1 });
        nz(now, 9.5, 110, 'lowpass', 0.22, { wet: 0.3, att: 1 });
        break;
      case 'incoming':
        tn(now, 1900, 280, 3.1, 0.07, 'sine', { wet: 0.35 });
        break;
    }
  } catch (e) {}
}
const PROG = {
    green: [
      [50, 57, 62, 65],
      [46, 53, 58, 62],
      [48, 55, 60, 64],
      [45, 52, 57, 61]
    ],
    iron: [
      [40, 47, 52, 55],
      [36, 43, 48, 52],
      [43, 50, 55, 59],
      [38, 45, 50, 53]
    ]
  },
  mf = n => 440 * Math.pow(2, (n - 69) / 12);
function musTick() {
  if (!ac) return;
  const want = !S.musOn
    ? null
    : S.running
      ? S.over
        ? null
        : 'battle'
      : window.Intro && window.Intro.playing
        ? null
        : 'menu';
  if (fileMusic(ac, musG, want, S.paused)) return;
  if (!S.running || S.paused || S.over || !S.musOn) return;
  const spb = 60 / 92 / 2;
  if (MUS.next < ac.currentTime) MUS.next = ac.currentTime + 0.05;
  while (MUS.next < ac.currentTime + 0.3) {
    try {
      musStep(MUS.step, MUS.next);
    } catch (e) {}
    MUS.next += spb;
    MUS.step++;
  }
}
function musStep(st, t) {
  const ch = PROG[S.fac[S.me]][Math.floor(st / 16) % 4],
    s = st % 16,
    I = MUS.int,
    D = { dest: musG };
  if (s === 0)
    for (const n of ch.slice(1)) {
      const o = ac.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = mf(n);
      o.detune.value = (frand() - 0.5) * 14;
      const f = ac.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 650 + I * 1000;
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.045, t + 1.2);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 5.6);
      o.connect(f).connect(g);
      g.connect(musG);
      const w = ac.createGain();
      w.gain.value = 0.4;
      g.connect(w);
      w.connect(rev);
      o.start(t);
      o.stop(t + 5.8);
    }
  if (s === 0 || s === 6 || s === 8 || s === 14)
    tn(t, mf(ch[0] - 12), mf(ch[0] - 12), 0.5, 0.13, 'triangle', D);
  if (I > 0.15 && s % 2 === 0) {
    const n = ch[(s / 2) % 4] + 12 + (s >= 8 ? 12 : 0);
    tn(t, mf(n), mf(n), 0.25, 0.02 + I * 0.02, 'triangle', { dest: musG, wet: 0.3 });
  }
  if (I > 0.4) {
    if (s % 8 === 0) tn(t, 120, 40, 0.25, 0.35 * I, 'sine', D);
    if (s % 8 === 4) nz(t, 0.15, 1800, 'bandpass', 0.12 * I, { q: 0.7, dest: musG });
    if (s % 2 === 1) nz(t, 0.04, 7000, 'highpass', 0.035 * I, { dest: musG });
  }
}

// Brauzer səsi yalnız istifadəçi toxunandan sonra açır: ilk toxunuşda kontekst yaranır (menyu musiqisi də).
window.addEventListener('pointerdown', () => audioInit(), true);
window.addEventListener('keydown', () => audioInit(), true);
// Telefonda proqram arxa plana keçəndə səs dayansın.
document.addEventListener('visibilitychange', () => {
  if (!ac) return;
  const vis = !document.hidden;
  if (vis) ac.resume();
  else ac.suspend();
  musicVisible(vis);
});
