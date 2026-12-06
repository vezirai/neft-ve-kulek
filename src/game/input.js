/* Giriş: siçan, toxunuş, klaviatura. */

import { B, U } from './data/rules.js';
import * as Voice from './voice.js';
import { S } from './state.js';
import { $, I, MH, MW, T, WH, WW, armOf, cam, canHit, cv, keys, mini, res } from './core.js';
import { addB } from './entities.js';
import { moveGroup, pathTo } from './pathfinding.js';
import { canPlace } from './production.js';
import { fireSuper } from './ai.js';
import { seen } from './vision.js';
import { showTab, toast } from './ui.js';
import { audioInit, sfx } from './audio.js';
import { togglePause } from './loop.js';

const world = (sx, sy) => ({ x: cam.x + sx / cam.z, y: cam.y + sy / cam.z });
export function clampCam() {
  const vw = S.VW / cam.z,
    vh = S.VH / cam.z,
    mx = Math.max(140, vw * 0.3),
    my = Math.max(140, vh * 0.35);
  let lo = -mx,
    hi = WW - vw + mx;
  cam.x = hi < lo ? (WW - vw) / 2 : Math.max(lo, Math.min(hi, cam.x));
  lo = -my;
  hi = WH - vh + my;
  cam.y = hi < lo ? (WH - vh) / 2 : Math.max(lo, Math.min(hi, cam.y));
}
function zoomAt(sx, sy, nz) {
  nz = Math.max(0.35, Math.min(1.8, nz));
  const w = world(sx, sy);
  cam.z = nz;
  cam.x = w.x - sx / nz;
  cam.y = w.y - sy / nz;
  clampCam();
}
export function center(x, y) {
  cam.x = x - S.VW / cam.z / 2;
  cam.y = y - S.VH / cam.z / 2;
  clampCam();
}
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
    if (canPlace(0, S.placing, tx, ty)) {
      addB(0, S.placing, tx, ty, true);
      S.P[0].bq = null;
      S.placing = null;
      sfx('place');
    } else {
      toast('Bura tikmək olmaz. Öz binalarına yaxın, boş yer seç.');
      Voice.say('cannot_deploy');
      sfx('err');
    }
    return;
  }
  const e = pickAt(wx, wy, touch),
    units = S.sel.filter(s => s.cat === 'u' && !s.dead);
  if (e && e.team === 0) {
    const now = performance.now();
    if (e.cat === 'u' && now - S.lastClick.t < 380 && S.lastClick.type === e.type) {
      S.sel = S.ents.filter(
        o =>
          !o.dead &&
          o.team === 0 &&
          o.type === e.type &&
          o.x > cam.x &&
          o.x < cam.x + S.VW / cam.z &&
          o.y > cam.y &&
          o.y < cam.y + S.VH / cam.z
      );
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
    moveGroup(
      fight.filter(u => !U[u.type].nav),
      wx,
      wy,
      S.amode ? 'amove' : 'move'
    );
    moveGroup(
      fight.filter(u => U[u.type].nav),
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
  if (sb && (sb.type === 'barracks' || sb.type === 'factory')) {
    sb.rally = { x: wx, y: wy };
    S.fx.push({ k: 'mk', x: wx, y: wy, l: 0.5, m: 0.5, c: '#7dffc0' });
    sfx('ack');
    return;
  }
  S.sel = [];
}
function boxSelect(b, shift) {
  const a = world(Math.min(b.x0, b.x1), Math.min(b.y0, b.y1)),
    c = world(Math.max(b.x0, b.x1), Math.max(b.y0, b.y1));
  let got = S.ents.filter(
    e => !e.dead && e.team === 0 && e.cat === 'u' && e.x >= a.x && e.x <= c.x && e.y >= a.y && e.y <= c.y
  );
  if (got.some(e => e.type !== 'harv')) got = got.filter(e => e.type !== 'harv');
  S.sel = shift ? [...new Set([...S.sel, ...got])] : got;
  if (got.length) {
    sfx('click');
    Voice.ack('select', got, armOf);
  }
}
const ptrs = new Map();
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
    touch
  };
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
    if (!g.mode) g.mode = (!g.touch || S.boxMode) && !S.placing ? 'box' : 'pan';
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
  const r = mini.getBoundingClientRect();
  center(((e.clientX - r.left) / r.width) * WW, ((e.clientY - r.top) / r.height) * WH);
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
