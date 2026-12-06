/*
 * Fayl əsaslı səslər (tools/audio/build.py → public/audio/audio.json):
 *  - effektlər: yükləmə ekranında baytlar endirilir, AudioContext yarananda buferə açılır;
 *  - musiqi: <audio> elementi ilə axın (uzun treki yaddaşa açmırıq), menyu və döyüş siyahısı.
 * Fayl/manifest yoxdursa audio.js köhnə sintezə qayıdır.
 */
import { frand } from './rng.js';

const BASE = import.meta.env.BASE_URL + 'audio/';
const progress = { done: 0, total: 1, manifest: false };
/** Yükləmə ekranı üçün: effekt fayllarının irəliləyişi. */
export const audioProgress = () => progress;

let man = null,
  loading = null,
  ctx = null;
const raw = {},
  bufs = {};

function decode(file) {
  const ab = raw[file];
  if (!ctx || !ab) return;
  delete raw[file];
  ctx.decodeAudioData(ab).then(
    b => (bufs[file] = b),
    () => {}
  );
}

export function loadAudio() {
  if (loading) return loading;
  loading = fetch(BASE + 'audio.json')
    .then(r => (r.ok ? r.json() : null))
    .catch(() => null)
    .then(m => {
      man = m;
      progress.manifest = true;
      progress.done++;
      if (!m) return;
      const files = Object.values(m.sfx).flatMap(s => s.files);
      progress.total += files.length;
      return Promise.all(
        files.map(f =>
          fetch(BASE + f)
            .then(r => (r.ok ? r.arrayBuffer() : null))
            .catch(() => null)
            .then(ab => {
              progress.done++;
              if (ab) {
                raw[f] = ab;
                decode(f);
              }
            })
        )
      );
    });
  return loading;
}

/** AudioContext yarananda çağırılır: artıq endirilmiş faylları açır. */
export function soundInit(ac) {
  ctx = ac;
  loadAudio();
  for (const f in raw) decode(f);
}

/** Açar üçün təsadüfi variant: { buf, vol } və ya null (hələ yüklənməyib → sintez). */
export function sfxBuf(k) {
  const s = man && man.sfx[k];
  if (!s) return null;
  const ready = s.files.filter(f => bufs[f]);
  if (!ready.length) return null;
  return { buf: bufs[ready[Math.floor(frand() * ready.length)]], vol: s.vol };
}

/* ---------- Musiqi ---------- */
const FADE = 1.2,
  LEVEL = 0.9,
  DUCK = 0.35; // fasilədə
let el = null,
  mg = null,
  cur = null, // hazırda çalan siyahı: 'menu' | 'battle' | null
  pending = undefined,
  failed = false,
  target = 0, // mg-nin getdiyi səviyyə
  timer = 0;
const idx = { menu: 0, battle: 0 };

function setSrc(list) {
  const files = man.music[list];
  if (list === 'battle') idx.battle = (idx.battle + 1) % files.length;
  el.src = BASE + files[idx[list] % files.length];
  el.loop = list === 'menu' || files.length === 1;
  el.play().catch(() => {});
}

function ensureEl(ac, dest) {
  if (el) return true;
  if (!man || !man.music || failed) return false;
  try {
    el = new Audio();
    el.preload = 'auto';
    el.crossOrigin = 'anonymous';
    mg = ac.createGain();
    mg.gain.value = 0;
    ac.createMediaElementSource(el).connect(mg).connect(dest);
    // Siyahının növbəti treki (döyüşdə) — menyu treki özü dövr edir.
    el.addEventListener('ended', () => cur && setSrc(cur));
    el.addEventListener('error', () => {
      failed = true;
      cur = null;
    });
    // Döyüş siyahısı hər matçda başqa trekdən başlasın.
    idx.battle = Math.floor(frand() * man.music.battle.length);
  } catch (e) {
    failed = true;
    el = null;
    return false;
  }
  return true;
}

/**
 * Hər 90 ms çağırılır. want: 'menu' | 'battle' | null (sus). Fayl musiqisi işləyirsə true qaytarır,
 * yoxsa false — onda audio.js sintez musiqisini çalır.
 */
export function musicTick(ac, dest, want, paused) {
  if (failed || !man || !man.music) return false;
  if (!ensureEl(ac, dest)) return false;
  const t = ac.currentTime,
    g = mg.gain;
  if (want !== cur && pending === undefined) {
    // Köhnəni söndür, sonra yenisini başlat.
    pending = want;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(0, t + (cur ? FADE : 0.01));
    target = 0;
    clearTimeout(timer);
    timer = setTimeout(
      () => {
        cur = pending;
        pending = undefined;
        if (!cur) return el.pause();
        setSrc(cur);
        const t2 = ac.currentTime;
        mg.gain.cancelScheduledValues(t2);
        mg.gain.setValueAtTime(0, t2);
        mg.gain.linearRampToValueAtTime(LEVEL, t2 + FADE);
        target = LEVEL;
      },
      cur ? FADE * 1000 : 10
    );
    return true;
  }
  if (cur && pending === undefined) {
    const lv = paused ? LEVEL * DUCK : LEVEL;
    if (lv !== target) {
      target = lv;
      g.cancelScheduledValues(t);
      g.setValueAtTime(g.value, t);
      g.linearRampToValueAtTime(lv, t + 0.4);
    }
  }
  return true;
}

/** Proqram arxa plana keçəndə (telefon) musiqini dayandır, qayıdanda davam et. */
export function musicVisible(vis) {
  if (!el || !cur) return;
  if (vis) el.play().catch(() => {});
  else el.pause();
}
