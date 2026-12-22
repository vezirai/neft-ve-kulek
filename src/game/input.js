/* Giriş: siçan, toxunuş, klaviatura. */

import { B, U } from './data/rules.js';
import * as Voice from './voice.js';
import { S } from './state.js';
import {
  $,
  I,
  MH,
  MW,
  T,
  WH,
  WW,
  armOf,
  byId,
  cam,
  canHit,
  cv,
  keys,
  mini,
  nameOf,
  navOf,
  res
} from './core.js';
import { addB, relocB } from './entities.js';
import { moveGroup, pathTo } from './pathfinding.js';
import { canPlaceHere } from './production.js';
import { fits } from './units.js';
import { fireSuper } from './ai.js';
import { seen } from './vision.js';
import { showTab, toast } from './ui.js';
import { audioInit, sfx } from './audio.js';
import { togglePause } from './loop.js';
import { centerOn, clampCam, fromMini, inView, toScreen, toWorld, zoomAt } from './view.js';

const world = toWorld;
export { clampCam };
export const center = centerOn;
function pickAt(wx, wy, touch) {
  const tol = touch ? 12 : 5;
  let best = null,
    bd = 1e9;
  for (const e of S.ents) {
    if (e.dead || e.cat !== 'u' || !seen(e)) continue;
    const d = Math.hypot(e.x - wx, e.y - wy);
    if (d < e.r + tol && d < bd) {
      bd = d;
      best = e;
    }
  }
  if (best) return best;
  for (const e of S.ents) {
    if (e.dead || e.cat !== 'b' || !seen(e)) continue;
    if (wx >= e.tx * T && wx < (e.tx + e.w) * T && wy >= e.ty * T && wy < (e.ty + e.h) * T) return e;
  }
  return null;
}
export function click(wx, wy, shift, touch) {
  if (S.targeting) {
    S.targeting = false;
    fireSuper(0, wx, wy);
    return;
  }
  if (S.placing) {
    const d = B[S.placing],
      tx = Math.round(wx / T - d.w / 2),
      ty = Math.round(wy / T - d.h / 2);
    const mv = S.relocB ? byId.get(S.relocB) : null;
    if (canPlaceHere(S.placing, tx, ty)) {
      if (mv && !mv.dead && mv.type === S.placing) {
        relocB(mv, tx, ty);
        toast(nameOf(mv.type, 0) + ' köçürülür: ' + Math.round(mv.rbT) + ' saniyə');
        S.sel = [mv];
      } else {
        addB(0, S.placing, tx, ty, true);
        S.P[0].bq = null;
      }
      S.placing = null;
      S.relocB = 0;
      sfx('place');
    } else {
      toast(
        d.coast
          ? nameOf(S.placing, 0) + ' sahildə tikilir: yaşıl xəttin içində dənizə toxunan boş yer seç.'
          : 'Bura tikmək olmaz: yaşıl xəttin içində boş yer seç.'
      );
      Voice.say('cannot_deploy');
      sfx('err');
    }
    return;
  }
  const e = pickAt(wx, wy, touch),
    units = S.sel.filter(s => s.cat === 'u' && !s.dead);
  // Seçilmiş piyadanı (hoverkraftda texnikanı da) öz nəqliyyatına toxunanda mindirir.
  if (e && e.team === 0 && e.cat === 'u' && U[e.type].cargo && !shift) {
    const ride = units.filter(u => fits(u, e));
    if (ride.length) {
      for (const u of ride) {
        u.order = { t: 'board', id: e.id };
        u.repath = 0;
        u.path = [];
      }
      S.fx.push({ k: 'mk', x: e.x, y: e.y, l: 0.5, m: 0.5, c: '#7dffc0' });
      sfx('ack');
      Voice.ack('move', ride, armOf);
      return;
    }
  }
  if (e && e.team === 0) {
    const now = performance.now();
    if (e.cat === 'u' && now - S.lastClick.t < 380 && S.lastClick.type === e.type) {
      S.sel = S.ents.filter(o => !o.dead && o.team === 0 && o.type === e.type && inView(o.x, o.y));
    } else if (shift) {
      S.sel = S.sel.includes(e) ? S.sel.filter(s => s !== e) : [...S.sel, e];
    } else S.sel = [e];
    S.lastClick = { t: now, type: e.type };
    sfx('click');
    if (e.cat === 'u') Voice.ack('select', S.sel, armOf);
    return;
  }
  if (units.length) {
    if (e && e.team === 1) {
      for (const u of units)
        if (u.type !== 'harv' && canHit(u, e)) {
          u.order = { t: 'attack', id: e.id };
          u.repath = 0;
          u.raid = false;
        }
      S.fx.push({ k: 'mk', x: e.x, y: e.y, l: 0.5, m: 0.5, c: '#ff6a4a' });
      sfx('ack');
      Voice.ack('attack', units, armOf);
      return;
    }
    const ti = I(Math.max(0, Math.min(MW - 1, (wx / T) | 0)), Math.max(0, Math.min(MH - 1, (wy / T) | 0))),
      harvs = units.filter(u => u.type === 'harv'),
      fight = units.filter(u => u.type !== 'harv');
    if (harvs.length && res[ti]) {
      for (const h of harvs) {
        h.order = { t: 'harvest' };
        h.rt = ti;
        h.hs = 'go';
        pathTo(h, (ti % MW) * T + 16, ((ti / MW) | 0) * T + 16);
      }
    } else moveGroup(harvs, wx, wy, 'move');
    // Quru, dəniz və suda-quruda gedənlər ayrı qruplardır: hər birinin keçə bildiyi xanalar başqadır.
    for (const nv of [false, true, 'amph'])
      moveGroup(
        fight.filter(u => navOf(u.type) === nv),
        wx,
        wy,
        S.amode ? 'amove' : 'move'
      );
    S.fx.push({ k: 'mk', x: wx, y: wy, l: 0.5, m: 0.5, c: S.amode ? '#ffb347' : '#7dffc0' });
    sfx('ack');
    Voice.ack(S.amode ? 'attack' : 'move', units, armOf);
    return;
  }
  const sb = S.sel.length === 1 && S.sel[0].cat === 'b' && !S.sel[0].dead ? S.sel[0] : null;
  if (sb && (sb.type === 'barracks' || sb.type === 'factory' || sb.type === 'helipad')) {
    sb.rally = { x: wx, y: wy };
    S.fx.push({ k: 'mk', x: wx, y: wy, l: 0.5, m: 0.5, c: '#7dffc0' });
    sfx('ack');
    return;
  }
  S.sel = [];
}
function boxSelect(b, shift) {
  // Ekrandakı düzbucaqlı dünyada rombdur: bölmələri ekrana proyeksiya edib yoxlayırıq.
  const x0 = Math.min(b.x0, b.x1),
    x1 = Math.max(b.x0, b.x1),
    y0 = Math.min(b.y0, b.y1),
    y1 = Math.max(b.y0, b.y1);
  let got = S.ents.filter(e => {
    if (e.dead || e.team !== 0 || e.cat !== 'u') return false;
    const p = toScreen(e.x, e.y);
    return p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1;
  });
  if (got.some(e => e.type !== 'harv')) got = got.filter(e => e.type !== 'harv');
  S.sel = shift ? [...new Set([...S.sel, ...got])] : got;
  if (got.length) {
    sfx('click');
    Voice.ack('select', got, armOf);
  }
}
const ptrs = new Map();
const HOLD_MS = 320;
export let g = null;
cv.addEventListener('pointerdown', e => {
  try {
    cv.setPointerCapture(e.pointerId);
  } catch (_) {}
  audioInit();
  ptrs.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
  const touch = e.pointerType !== 'mouse';
  if (ptrs.size === 2) {
    const [a, b] = [...ptrs.values()];
    g = {
      k: 'pinch',
      d0: Math.hypot(a.x - b.x, a.y - b.y) || 1,
      z0: cam.z,
      cx: (a.x + b.x) / 2,
      cy: (a.y + b.y) / 2,
      camX: cam.x,
      camY: cam.y
    };
    S.dragBox = null;
    return;
  }
  if (!touch && e.button === 2) {
    if (S.targeting) S.targeting = false;
    else if (S.placing) S.placing = null;
    else if (S.amode) S.amode = false;
    else S.sel = [];
    return;
  }
  if (!touch && e.button === 1) {
    g = { k: 'press', sx: e.offsetX, sy: e.offsetY, moved: true, mode: 'pan', camX: cam.x, camY: cam.y };
    return;
  }
  S.hover = world(e.offsetX, e.offsetY);
  g = {
    k: 'press',
    sx: e.offsetX,
    sy: e.offsetY,
    moved: false,
    mode: S.placing && touch ? 'ghost' : null,
    camX: cam.x,
    camY: cam.y,
    shift: e.shiftKey,
    touch,
    t0: performance.now()
  };
  // Basılı saxlayanda qısa titrəyiş: qutu seçimi hazırdır.
  if (touch && !S.placing) {
    const mine = g;
    setTimeout(() => {
      if (g === mine && !g.moved && navigator.vibrate) navigator.vibrate(12);
    }, HOLD_MS);
  }
});
cv.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') S.mouseAt = { x: e.offsetX, y: e.offsetY };
  S.hover = world(e.offsetX, e.offsetY);
  const p = ptrs.get(e.pointerId);
  if (p) {
    p.x = e.offsetX;
    p.y = e.offsetY;
  }
  if (!g) return;
  if (g.k === 'pinch' && ptrs.size >= 2) {
    const [a, b] = [...ptrs.values()],
      d = Math.hypot(a.x - b.x, a.y - b.y),
      cx = (a.x + b.x) / 2,
      cy = (a.y + b.y) / 2;
    cam.x = g.camX;
    cam.y = g.camY;
    cam.z = g.z0;
    zoomAt(g.cx, g.cy, (g.z0 * d) / g.d0);
    cam.x -= (cx - g.cx) / cam.z;
    cam.y -= (cy - g.cy) / cam.z;
    clampCam();
    return;
  }
  if (g.k !== 'press') return;
  const dx = e.offsetX - g.sx,
    dy = e.offsetY - g.sy;
  if (!g.moved && Math.hypot(dx, dy) > 8) {
    g.moved = true;
    // Toxunuşda: adi sürüşdürmə xəritəni gəzdirir; barmağı bir az basılı saxlayıb sürüşdürmək
    // (və ya "Qutu" rejimi) bölmələri qutu ilə seçir.
    const hold = g.touch && performance.now() - g.t0 > HOLD_MS;
    if (!g.mode) g.mode = (!g.touch || S.boxMode || hold) && !S.placing ? 'box' : 'pan';
  }
  if (g.mode === 'box') S.dragBox = { x0: g.sx, y0: g.sy, x1: e.offsetX, y1: e.offsetY };
  else if (g.mode === 'pan') {
    cam.x = g.camX - dx / cam.z;
    cam.y = g.camY - dy / cam.z;
    clampCam();
  }
});
const up = e => {
  ptrs.delete(e.pointerId);
  if (g && g.k === 'press') {
    if (g.mode === 'box' && S.dragBox) boxSelect(S.dragBox, g.shift);
    else if (!g.moved || g.mode === 'ghost') {
      const w = world(e.offsetX, e.offsetY);
      click(w.x, w.y, g.shift, g.touch);
    }
  }
  S.dragBox = null;
  g = null;
};
cv.addEventListener('pointerup', up);
cv.addEventListener('pointercancel', e => {
  ptrs.delete(e.pointerId);
  S.dragBox = null;
  g = null;
});
cv.addEventListener('pointerleave', e => {
  if (e.pointerType === 'mouse') S.mouseAt = null;
});
cv.addEventListener(
  'wheel',
  e => {
    e.preventDefault();
    zoomAt(e.offsetX, e.offsetY, cam.z * Math.pow(1.0015, -e.deltaY));
  },
  { passive: false }
);
cv.addEventListener('contextmenu', e => e.preventDefault());
const miniGo = e => {
  const r = mini.getBoundingClientRect(),
    w = fromMini(
      ((e.clientX - r.left) / r.width) * mini.width,
      ((e.clientY - r.top) / r.height) * mini.height
    );
  center(Math.max(0, Math.min(WW, w.x)), Math.max(0, Math.min(WH, w.y)));
};
mini.addEventListener('pointerdown', e => {
  try {
    mini.setPointerCapture(e.pointerId);
  } catch (_) {}
  miniGo(e);
});
mini.addEventListener('pointermove', e => {
  if (e.buttons) miniGo(e);
});
addEventListener('keydown', e => {
  if (!S.running) return;
  keys[e.key.toLowerCase()] = true;
  const k = e.key.toLowerCase();
  if (k === 'escape') {
    S.placing = null;
    S.targeting = false;
    S.amode = false;
    S.sel = [];
  } else if (k === 'a' && !e.ctrlKey) {
    S.amode = !S.amode;
  } else if (k === ' ' || k === 'h') {
    const hq = S.ents.find(x => !x.dead && x.team === 0 && x.type === 'hq');
    if (hq) center(hq.x, hq.y);
    e.preventDefault();
  } else if (k === 'p') togglePause();
});
addEventListener('keyup', e => {
  keys[e.key.toLowerCase()] = false;
});
document
  .querySelectorAll('#side .tabs button')
  .forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab)));
$('aAll').onclick = () => {
  S.sel = S.ents.filter(
    e => !e.dead && e.team === 0 && e.cat === 'u' && e.type !== 'harv' && e.type !== 'mcv'
  );
  sfx('click');
};
$('aAtk').onclick = () => {
  S.amode = !S.amode;
};
$('aBox').onclick = () => {
  S.boxMode = !S.boxMode;
};
$('aX').onclick = () => {
  S.placing = null;
  S.targeting = false;
  S.amode = false;
  S.sel = [];
};
$('bMenu').onclick = () => togglePause();
document.addEventListener('visibilitychange', () => {
  if (document.hidden && S.running && !S.paused && !S.over) togglePause();
});
