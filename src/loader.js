/*
 * Yükləmə ekranı: şriftlər, anqar şəkli, sprite atlasları, yer teksturaları və səs effektləri yüklənənə qədər göstərilir.
 * Bar həqiqi irəliləyişi göstərir (sprites.js sayır), amma ən azı MIN_MS çəkir ki, ilk məsləhət oxunsun.
 */
import art from './assets/ui/hangar.webp';
import { TIPS } from './tips.js';
import { loadProgress, loadSprites } from './game/sprites.js';
import { audioProgress, loadAudio } from './game/sound.js';

const MIN_MS = 2600, // keşdən sürətli yüklənəndə də bar görünərək dolsun
  MAX_MS = 30000, // nə isə ilişib qalsa, oyunu bloklama
  TIP_MS = 4200;

const $ = id => document.getElementById(id);
const scr = $('loadScr');

if (scr) {
  const t0 = performance.now();
  let fontsOk = false,
    artOk = false,
    shown = 0,
    last = t0,
    tipAt = t0,
    tip = Math.floor(Math.random() * TIPS.length);

  const tipEl = $('ldTip');
  tipEl.textContent = TIPS[tip];

  document.fonts.ready.then(() => (fontsOk = true));
  const img = new Image();
  img.src = art;
  img
    .decode()
    .catch(() => {})
    .then(() => (artOk = true));
  loadSprites();
  loadAudio();

  /** Həqiqi irəliləyiş 0..1. Manifest gələnə qədər atlasların sayı bilinmir — 10%-dən yuxarı qalxmır. */
  const real = () => {
    const p = loadProgress(),
      a = audioProgress();
    const v = (p.done + a.done + fontsOk + artOk) / (p.total + a.total + 2);
    return p.manifest && a.manifest ? v : Math.min(0.1, v);
  };
  const stage = () => {
    if (!fontsOk) return 'Şriftlər yüklənir';
    if (!artOk) return 'Anqar hazırlanır';
    if (!loadProgress().manifest) return 'Texnika siyahısı';
    if (loadProgress().done < loadProgress().total) return 'Texnika modelləri yüklənir';
    if (real() < 1) return 'Səslər yüklənir';
    // Fayllar hazırdır, bar isə minimum vaxta görə hələ dolur.
    return 'Döyüş meydanı hazırlanır';
  };
  const nextTip = () => {
    tipEl.classList.add('swap');
    setTimeout(() => {
      tip = (tip + 1) % TIPS.length;
      tipEl.textContent = TIPS[tip];
      tipEl.classList.remove('swap');
    }, 350);
  };
  const finish = () => {
    $('ldStage').textContent = 'Hazırdır';
    $('ldPct').textContent = '100%';
    $('ldFill').style.width = '100%';
    setTimeout(() => {
      scr.classList.add('done');
      scr.setAttribute('aria-busy', 'false');
      setTimeout(() => (scr.hidden = true), 650);
    }, 250);
  };

  const frame = now => {
    const dt = Math.min(0.1, (now - last) / 1000),
      el = now - t0;
    last = now;
    const target = el > MAX_MS ? 1 : Math.min(real(), el / MIN_MS);
    shown = Math.min(1, Math.max(shown, shown + (target - shown) * Math.min(1, dt * 6)));
    if (target >= 1 && shown > 0.995) return finish();
    const pct = Math.floor(shown * 100);
    $('ldFill').style.width = shown * 100 + '%';
    $('ldPct').textContent = pct + '%';
    $('ldBar').setAttribute('aria-valuenow', pct);
    $('ldStage').textContent = stage();
    if (now - tipAt > TIP_MS) {
      tipAt = now;
      nextTip();
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
