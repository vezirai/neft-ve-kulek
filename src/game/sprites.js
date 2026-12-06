/*
 * Render olunmuş sprite-lar (tools/render → public/sprites).
 *
 * Atlas: hər model və fraksiya üçün bir PNG; hər qat (gövdə, qüllə) dirs / cols sətir tutur, kadrlar sətir-sətir düzülür.
 * İstiqamət k = oyunda bucaq k · 2π / dirs. Lövbər — bölmənin yerə toxunduğu nöqtə (kadrın mərkəzi).
 * Sprite hələ yüklənməyibsə və ya yoxdursa, çəkmə funksiyası false qaytarır və köhnə prosedur çəkmə işləyir.
 */
import { S } from './state.js';
import { cam } from './core.js';

const BASE = import.meta.env.BASE_URL + 'sprites/units/';
const TAU = Math.PI * 2;

let manifest = null;
const atlases = {}; // 'tank_green' → Image
let loading = null;
export const spriteOpts = { on: true };

/** Manifesti və atlasları bir dəfə yükləyir. Oyun gözləmir: hazır olanlar dərhal istifadə olunur. */
export function loadSprites() {
  if (loading) return loading;
  loading = fetch(BASE + 'units.json')
    .then(r => (r.ok ? r.json() : {}))
    .then(m => {
      manifest = m;
      const jobs = [];
      for (const model of Object.keys(m))
        for (const fac of ['green', 'iron']) {
          const img = new Image();
          const key = model + '_' + fac;
          jobs.push(
            new Promise(res => {
              img.onload = () => {
                atlases[key] = img;
                res();
              };
              img.onerror = () => res();
            })
          );
          img.src = BASE + key + '.png';
        }
      return Promise.all(jobs);
    })
    .catch(() => {
      manifest = {};
    });
  return loading;
}

export const spriteStatus = () => ({
  models: manifest ? Object.keys(manifest) : null,
  atlases: Object.keys(atlases)
});

const dirIndex = (a, dirs) => ((Math.round((a / TAU) * dirs) % dirs) + dirs) % dirs;

/**
 * Bölməni sprite ilə çəkir (kanvas istənilən matrisdə ola bilər — öz matrisini qurur və bərpa edir).
 * @returns {boolean} çəkildisə true
 */
export function drawUnitSprite(c, u) {
  if (!spriteOpts.on || !manifest) return false;
  const m = manifest[u.type];
  const img = m && atlases[u.type + '_' + S.fac[u.team]];
  if (!img) return false;
  const { frame: F, dirs, layers, anchor, scale } = m;
  const cols = m.cols || dirs,
    rows = dirs / cols;
  const k = S.dpr * cam.z;
  c.save();
  c.setTransform(k, 0, 0, k, (u.x - u.y - cam.x) * k, ((u.x + u.y) / 2 - cam.y) * k);
  for (let li = 0; li < layers.length; li++) {
    const d = dirIndex(layers[li] === 'turret' ? u.ta : u.a, dirs);
    c.drawImage(
      img,
      (d % cols) * F,
      (li * rows + ((d / cols) | 0)) * F,
      F,
      F,
      -anchor[0] * scale,
      -anchor[1] * scale,
      F * scale,
      F * scale
    );
  }
  c.restore();
  return true;
}
