/*
 * Render olunmuş sprite-lar (tools/render → public/sprites).
 *
 * sprites.json: { model: { kind, scale, pages, factions, layers: { ad: {dirs, frames, fps, start, offset} }, cells } }
 * Kadr = cells[start + kadr · dirs + istiqamət] = [səhifə, x, y, en, hündürlük, ox, oy]; (ox, oy) — kəsilmiş şəklin
 * lövbərə (bölmənin yerə toxunduğu nöqtəyə / binanın mərkəzinə) görə yeri, render pikseli ilə (oyunda × scale).
 * İstiqamət k = oyunda bucaq k · 2π / dirs. Atlas yoxdursa və ya hələ yüklənməyibsə, çəkmə funksiyaları false
 * qaytarır və köhnə prosedur çəkmə işləyir.
 */
import { U } from './data/rules.js';
import { S } from './state.js';
import { T, cam } from './core.js';

const BASE = import.meta.env.BASE_URL + 'sprites/';
const TAU = Math.PI * 2;

let manifest = null;
/**
 * Fototeksturanı neytral boz detal xəritəsinə çevirir: orta parlaqlıq 128 olur (overlay rejimində rəngi
 * dəyişmir), sapma k dəfə gücləndirilir. Rəngi xəritənin palitrası verir, tekstura yalnız dən/çat əlavə edir.
 */
function detailMap(img, k) {
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height),
    px = d.data;
  let mean = 0;
  for (let i = 0; i < px.length; i += 4) mean += px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11;
  mean /= px.length / 4;
  for (let i = 0; i < px.length; i += 4) {
    const v = 128 + (px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11 - mean) * k;
    px[i] = px[i + 1] = px[i + 2] = v < 0 ? 0 : v > 255 ? 255 : v;
  }
  g.putImageData(d, 0, 0);
  return c;
}
/** Yer teksturaları (Poly Haven, CC0): xəritə qurulanda relyefə naxış kimi əlavə olunur. */
export const textures = {};
const atlases = {}; // 'tank_green' → [Image, ...] (bütün səhifələr yüklənəndə)
let loading = null;
export const spriteOpts = { on: true };

/** Yükləmə irəliləyişi (yükləmə ekranı üçün): total manifest gələndə atlas səhifələrinin sayı qədər artır. */
const progress = { done: 0, total: 1, manifest: false };
export const loadProgress = () => progress;

const loadImage = src => {
  progress.total++;
  return new Promise(res => {
    const img = new Image();
    const end = v => {
      progress.done++;
      res(v);
    };
    img.onload = () => end(img);
    img.onerror = () => end(null);
    img.src = src;
  });
};

/** Manifesti və atlasları bir dəfə yükləyir. Oyun gözləmir: hazır olan model dərhal istifadə olunur. */
export function loadSprites() {
  if (loading) return loading;
  for (const [name, k] of [
    ['sand', 3.2],
    ['concrete', 1.6]
  ])
    loadImage(`${import.meta.env.BASE_URL}textures/${name}.jpg`).then(img => {
      if (img) textures[name] = detailMap(img, k);
    });
  loading = fetch(BASE + 'sprites.json')
    .then(r => (r.ok ? r.json() : {}))
    .catch(() => ({}))
    .then(m => {
      manifest = m;
      progress.manifest = true;
      progress.done++;
      const jobs = [];
      // Görünüşlər (d.skin) başlanğıcda yüklənmir: yalnız seçiləndə və ya mağazada baxılanda (wantSprite).
      for (const [model, d] of Object.entries(m)) if (!d.skin) jobs.push(loadModel(model, loadImage));
      return Promise.all(jobs);
    });
  return loading;
}
function loadModel(model, load) {
  const d = manifest[model],
    jobs = [];
  for (const fac of d.factions) {
    const pages = [];
    for (let p = 0; p < d.pages; p++) pages.push(load(`${BASE}${model}_${fac}_${p}.webp`));
    jobs.push(
      Promise.all(pages).then(imgs => {
        if (imgs.every(Boolean)) atlases[model + '_' + fac] = imgs;
      })
    );
  }
  return Promise.all(jobs);
}
const wanted = new Map();
/** Modelin atlaslarını (hər iki fraksiya) sonradan yükləyir; yükləmə ekranının irəliləyişinə düşmür. */
export function wantSprite(model) {
  if (!wanted.has(model))
    wanted.set(
      model,
      (loading || loadSprites()).then(() =>
        manifest[model]
          ? loadModel(
              model,
              src =>
                new Promise(res => {
                  const img = new Image();
                  img.onload = () => res(img);
                  img.onerror = () => res(null);
                  img.src = src;
                })
            )
          : null
      )
    );
  return wanted.get(model);
}

export const spriteStatus = () => ({
  models: manifest ? Object.keys(manifest) : null,
  atlases: Object.keys(atlases)
});

const dirIndex = (a, dirs) => ((Math.round((a / TAU) * dirs) % dirs) + dirs) % dirs;

/** team: 0/1 (oyunçu) və ya fraksiya adı ('neutral' və s.). Modeldə bu fraksiya yoxdursa, ilki götürülür. */
function atlasOf(type, team) {
  const m = manifest && manifest[type];
  if (!m || !spriteOpts.on) return null;
  const want = typeof team === 'string' ? team : S.fac[team];
  const fac = m.factions.includes(want) ? want : m.factions[0];
  const imgs = atlases[type + '_' + fac];
  return imgs ? { m, imgs } : null;
}

/** Qatın kadrını (px, py) proyeksiya nöqtəsinə çəkir; kanvas screenMatrix-dədir. */
function blit(c, m, imgs, layer, frame, a, px, py) {
  const L = m.layers[layer];
  const cell = m.cells[L.start + (frame % L.frames) * L.dirs + (L.dirs > 1 ? dirIndex(a, L.dirs) : 0)];
  const s = m.scale;
  c.drawImage(
    imgs[cell[0]],
    cell[1],
    cell[2],
    cell[3],
    cell[4],
    px + cell[5] * s,
    py + cell[6] * s,
    cell[3] * s,
    cell[4] * s
  );
  return cell;
}

function screenSpace(c) {
  const k = S.dpr * cam.z;
  c.setTransform(k, 0, 0, k, -cam.x * k, -cam.y * k);
}

/**
 * Bölməni sprite ilə çəkir (kanvas istənilən matrisdə ola bilər — öz matrisini qurur və bərpa edir).
 * @returns {boolean} çəkildisə true
 */
export function drawUnitSprite(c, u) {
  // Görünüş atlası hələ yüklənməyibsə, adi model çəkilir (yükləmə arxada başlayır).
  let at = u.skin ? atlasOf(u.skin, u.team) : null;
  if (u.skin && !at) wantSprite(u.skin);
  at = at || atlasOf(u.type, u.team);
  if (!at) return false;
  const { m, imgs } = at;
  c.save();
  screenSpace(c);
  const px = u.x - u.y,
    py = (u.x + u.y) / 2;
  if (m.layers.walk) {
    // Piyada: atəşdən sonrakı ilk anlar — atəş pozası, hərəkətdə — yeriş, yoxsa dayanır.
    const since = U[u.type].rof - u.cool;
    if (u.cool > 0 && since < 0.22) blit(c, m, imgs, 'fire', since < 0.07 ? 0 : 1, u.a, px, py);
    else if (u.moving) blit(c, m, imgs, 'walk', Math.floor(u.anim * m.layers.walk.fps), u.a, px, py);
    else blit(c, m, imgs, 'idle', 0, u.a, px, py);
  } else {
    for (const name of Object.keys(m.layers)) {
      const L = m.layers[name];
      const a = name === 'turret' ? u.ta : u.a;
      let x = px,
        y = py;
      if (L.offset[0] || L.offset[1]) {
        // Qüllənin gövdədəki yeri gövdə ilə birlikdə fırlanır.
        const ca = Math.cos(u.a),
          sa = Math.sin(u.a),
          dx = (L.offset[0] * ca - L.offset[1] * sa) * T,
          dy = (L.offset[0] * sa + L.offset[1] * ca) * T;
        x += dx - dy;
        y += (dx + dy) / 2;
      }
      // Çoxkadrlı qat (helikopterin pərləri) vaxta görə fırlanır; fasilədə dayanır.
      blit(c, m, imgs, name, L.frames > 1 ? Math.floor(S.time * L.fps + u.id) : 0, a, x, y);
    }
  }
  c.restore();
  return true;
}

/**
 * Binanı sprite ilə çəkir. Tikinti gedirsə (b.bt < 1), bina aşağıdan yuxarı "qalxır".
 * Yerləşdirmə önizləməsində b.x/b.y olmur — mərkəz yer planından hesablanır.
 */
export function drawBuildingSprite(c, b, t) {
  // Görünüş (kosmetik): atlası gələnə qədər adi bina.
  let at = b.skin ? atlasOf(b.skin, b.team) : null;
  if (b.skin && !at) wantSprite(b.skin);
  at = at || atlasOf(b.type, b.team);
  if (!at) return false;
  const { m, imgs } = at;
  const cx = (b.tx + b.w / 2) * T,
    cy = (b.ty + b.h / 2) * T,
    px = cx - cy,
    py = (cx + cy) / 2;
  c.save();
  screenSpace(c);
  const L = m.layers.base;
  const frame = L.frames > 1 ? Math.floor(t * L.fps) : 0;
  if (b.bt < 1) {
    const cell = m.cells[L.start],
      top = py + cell[6] * m.scale,
      h = cell[4] * m.scale;
    c.beginPath();
    c.rect(px - 1e4, top + h * (1 - b.bt), 2e4, h * b.bt + 2);
    c.clip();
  }
  blit(c, m, imgs, 'base', frame, 0, px, py);
  if (m.layers.turret) {
    // Qüllənin oxu yer planının ortasında olmaya bilər (ZRK): offset xana ilə, bina fırlanmır.
    const [ox, oy] = m.layers.turret.offset || [0, 0];
    blit(c, m, imgs, 'turret', 0, b.ta, px + (ox - oy) * T, py + ((ox + oy) * T) / 2);
  }
  if (b.flag && b.bt >= 1) {
    // Kolleksiya bayrağı binanın sol küncünün yanında (dərinlikcə binanın mərkəzi ilə eyni xətdə).
    const f = atlasOf(b.flag, b.team);
    if (f) blit(c, f.m, f.imgs, 'base', 0, 0, px - ((b.w + b.h) / 2 + 0.5) * T, py);
    else wantSprite(b.flag);
  }
  c.restore();
  return true;
}

/** Bütün bu modellərin atlasları hazırdırmı? (xəritə bəzəkləri üçün: ya hamısı sprite, ya hamısı yastı) */
export const hasSprites = names =>
  spriteOpts.on && names.every(n => manifest && manifest[n] && atlasOf(n, 0));

/**
 * Məşəl qülləsinin alovu (Codex modelində alov yoxdur): (x, y) — qüllənin yeri (dünya pikseli), h — başının
 * ekrandakı hündürlüyü (39 piksel = 1 xana hündürlük), t — vaxt (titrəmə).
 */
export function drawFlame(c, x, y, h, t) {
  c.save();
  screenSpace(c);
  c.globalCompositeOperation = 'lighter';
  const px = x - y,
    py = (x + y) / 2 - h,
    f = 1 + Math.sin(t * 13) * 0.08 + Math.sin(t * 29 + 1) * 0.05;
  let g = c.createRadialGradient(px, py - 8, 0, px, py - 8, 46 * f);
  g.addColorStop(0, 'rgba(255,170,70,.35)');
  g.addColorStop(1, 'rgba(255,90,20,0)');
  c.fillStyle = g;
  c.fillRect(px - 50, py - 60, 100, 100);
  for (let k = 0; k < 3; k++) {
    const w = (9 - k * 2.5) * f,
      hh = (26 - k * 6) * f * (1 + Math.sin(t * 17 + k * 2) * 0.12),
      sway = Math.sin(t * 5 + k) * 3;
    g = c.createLinearGradient(px, py, px, py - hh);
    g.addColorStop(0, ['rgba(255,120,30,.85)', 'rgba(255,190,80,.85)', 'rgba(255,245,200,.9)'][k]);
    g.addColorStop(1, 'rgba(255,80,20,0)');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(px - w, py);
    c.quadraticCurveTo(px - w * 0.6 + sway, py - hh * 0.6, px + sway * 1.5, py - hh);
    c.quadraticCurveTo(px + w * 0.6 + sway, py - hh * 0.6, px + w, py);
    c.fill();
  }
  c.restore();
}

/** Xəritə bəzəyi: p = { k: model, v: variant/kadr, x, y, a?: bucaq, fac?: fraksiya (neft nöqtəsinin sahibi) }. */
export function drawProp(c, p) {
  const at = atlasOf(p.k, p.fac || 'neutral');
  if (!at) return;
  c.save();
  screenSpace(c);
  blit(c, at.m, at.imgs, 'base', p.v, p.a || 0, p.x - p.y, (p.x + p.y) / 2);
  c.restore();
}

/** İkonlarda bölmənin istiqaməti: ekranda sola-aşağı baxır (3/4 görünüş, yan və ön tərəf görünür). */
const ICON_A = Math.PI * 0.62;

const iconCache = new Map(); // 'tank_green' → görünən piksellərə qədər kəsilmiş kanvas

/** Modelin ikon görünüşünü (bütün qatlar, ICON_A istiqaməti) ayrıca kanvasa yığır və boş kənarları kəsir. */
function iconImage(type, team) {
  const at = atlasOf(type, team);
  if (!at) return null;
  const { m, imgs } = at,
    key = type + '_' + imgs[0].src;
  if (iconCache.has(key)) return iconCache.get(key);
  const parts = [];
  const add = (layer, a, dx = 0, dy = 0) => {
    const L = m.layers[layer];
    const cell = m.cells[L.start + (L.dirs > 1 ? dirIndex(a, L.dirs) : 0)];
    parts.push([cell, dx + cell[5], dy + cell[6]]);
  };
  if (m.layers.idle) add('idle', ICON_A);
  else
    for (const name of Object.keys(m.layers)) {
      const L = m.layers[name];
      const a = m.kind === 'building' && name !== 'turret' ? 0 : ICON_A;
      // Qatın yeri (xana) → render pikseli: oyunda T piksel = 1 / scale render pikseli.
      const ca = Math.cos(ICON_A),
        sa = Math.sin(ICON_A),
        ox = ((L.offset[0] * ca - L.offset[1] * sa) * T) / m.scale,
        oy = ((L.offset[0] * sa + L.offset[1] * ca) * T) / m.scale;
      add(name, a, ox - oy, (ox + oy) / 2);
    }
  let x0 = Infinity,
    y0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity;
  for (const [cell, x, y] of parts) {
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x + cell[3]);
    y1 = Math.max(y1, y + cell[4]);
  }
  const W = Math.ceil(x1 - x0),
    H = Math.ceil(y1 - y0);
  const full = document.createElement('canvas');
  full.width = W;
  full.height = H;
  const g = full.getContext('2d', { willReadFrequently: true });
  for (const [cell, x, y] of parts)
    g.drawImage(imgs[cell[0]], cell[1], cell[2], cell[3], cell[4], x - x0, y - y0, cell[3], cell[4]);
  // Görünən (alfa > 8) piksellərin sərhədi.
  const px = g.getImageData(0, 0, W, H).data;
  let a0 = W,
    b0 = H,
    a1 = 0,
    b1 = 0;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (px[(y * W + x) * 4 + 3] > 8) {
        if (x < a0) a0 = x;
        if (x > a1) a1 = x;
        if (y < b0) b0 = y;
        if (y > b1) b1 = y;
      }
  if (a1 < a0) return null;
  const out = document.createElement('canvas');
  out.width = a1 - a0 + 1;
  out.height = b1 - b0 + 1;
  out.getContext('2d').drawImage(full, -a0, -b0);
  iconCache.set(key, out);
  return out;
}

/**
 * Modeli istənilən kanvasa çəkir (mağazadakı baxış): a — bucaq, (x, y) — lövbər (yerə toxunma nöqtəsi),
 * k — render pikselinə miqyas (oyunda m.scale), t — vaxt (pərlərin kadrı). Atlas hazır deyilsə false.
 */
export function drawModelView(c, model, team, a, x, y, k, t = 0) {
  const at = atlasOf(model, team);
  if (!at) return false;
  const { m, imgs } = at,
    ca = Math.cos(a),
    sa = Math.sin(a);
  for (const name of Object.keys(m.layers)) {
    if (m.layers.idle && name !== 'idle') continue;
    const L = m.layers[name],
      ox = ((L.offset[0] * ca - L.offset[1] * sa) * T) / m.scale,
      oy = ((L.offset[0] * sa + L.offset[1] * ca) * T) / m.scale,
      fr = L.frames > 1 ? Math.floor(t * L.fps) % L.frames : 0,
      cell = m.cells[L.start + fr * L.dirs + (L.dirs > 1 ? dirIndex(a, L.dirs) : 0)];
    c.drawImage(
      imgs[cell[0]],
      cell[1],
      cell[2],
      cell[3],
      cell[4],
      x + (ox - oy + cell[5]) * k,
      y + ((ox + oy) / 2 + cell[6]) * k,
      cell[3] * k,
      cell[4] * k
    );
  }
  return true;
}
/** Modelin ikon görünüşünün ölçüsü (render pikseli): mağaza baxışında modeli kadra sığdırmaq üçün. */
export function spriteSize(model, team) {
  const img = iconImage(model, team);
  return img ? [img.width, img.height] : null;
}
/** Atlasın render miqyası (oyunda 1 render pikseli = scale ekran pikseli). */
export const spriteScale = model => (manifest && manifest[model] ? manifest[model].scale : 0.5);

/**
 * Menyu/panel ikonu: model kvadrat kanvasa sığdırılıb ortalanır.
 * @param {HTMLCanvasElement} cn
 * @param {string} type bölmə və ya bina
 * @param {number|string} team 0/1 və ya fraksiya adı
 * @returns {boolean} çəkildisə true (atlas hazır deyilsə false)
 */
export function drawIconSprite(cn, type, team = 0) {
  const img = iconImage(type, team);
  if (!img) return false;
  const W = cn.width,
    H = cn.height,
    k = Math.min((W * 0.9) / img.width, (H * 0.86) / img.height);
  const c = cn.getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, W, H);
  c.imageSmoothingQuality = 'high';
  c.drawImage(img, (W - img.width * k) / 2, (H - img.height * k) / 2, img.width * k, img.height * k);
  return true;
}

/** Atlaslar yüklənəndə (və ya artıq yüklənibsə) fn çağırılır. */
export const whenSprites = fn => (loading || loadSprites()).then(fn);
