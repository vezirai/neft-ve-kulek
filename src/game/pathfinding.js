/* Yol tapma (A*) və hərəkət. */

import { U } from './data/rules.js';
import { frand } from './rng.js';
import { S } from './state.js';
import { I, MH, MW, N, T, WH, WW, adiff, collide, navOf, pass, passW, ter, turn } from './core.js';
import { nearestFree } from './entities.js';

const gS = new Float32Array(N),
  came = new Int32Array(N),
  stp = new Uint32Array(N),
  cls = new Uint32Array(N);
let gen = 0;
// Açıq siyahı: ikili yığın (heap). Hər xana bir dəfə bağlanır və ən çoxu 8 qonşu əlavə edir → 8N + 1 yer bəsdir.
// Bərabər f-lərin sırası yolu (və simulyasiya hash-ini) dəyişir: müqayisələrə (<=, <) toxunma.
const hI = new Int32Array(N * 8 + 8),
  hF = new Float64Array(N * 8 + 8);
let hn = 0;
function hpush(i, f) {
  let k = hn++;
  while (k > 0) {
    const p = (k - 1) >> 1;
    if (hF[p] <= f) break;
    hI[k] = hI[p];
    hF[k] = hF[p];
    k = p;
  }
  hI[k] = i;
  hF[k] = f;
}
function hpop() {
  const top = hI[0],
    li = hI[--hn],
    lf = hF[hn];
  let k = 0;
  for (;;) {
    const l = 2 * k + 1,
      r = l + 1;
    let m = k,
      mf = lf;
    if (l < hn && hF[l] < mf) {
      m = l;
      mf = hF[l];
    }
    if (r < hn && hF[r] < mf) m = r;
    if (m === k) break;
    hI[k] = hI[m];
    hF[k] = hF[m];
    k = m;
  }
  hI[k] = li;
  hF[k] = lf;
  return top;
}
const DX = [1, -1, 0, 0, 1, 1, -1, -1],
  DY = [0, 0, 1, -1, 1, -1, 1, -1],
  DC = [1, 1, 1, 1, 1.414, 1.414, 1.414, 1.414];
// Bir axtarış ərzində xananın keçilməsi dəyişmir: pass() hər xana üçün bir dəfə soruşulur.
const okG = new Uint32Array(N),
  okV = new Uint8Array(N);
function open(x, y) {
  if (x < 0 || y < 0 || x >= MW || y >= MH) return false;
  const i = y * MW + x;
  if (okG[i] !== gen) {
    okG[i] = gen;
    okV[i] = pass(x, y) ? 1 : 0;
  }
  return okV[i] === 1;
}
let reached = true, // son axtarış hədəfə çatdımı; çatmadısa end — hədəfə ən yaxın çatılan xana
  endI = 0;
function astar(sx, sy, gx, gy) {
  sx = Math.max(0, Math.min(MW - 1, sx));
  sy = Math.max(0, Math.min(MH - 1, sy));
  gx = Math.max(0, Math.min(MW - 1, gx));
  gy = Math.max(0, Math.min(MH - 1, gy));
  if (!pass(gx, gy)) {
    const f = nearestFree(gx, gy, sx, sy);
    if (!f) return null;
    gx = f[0];
    gy = f[1];
  }
  const s = I(sx, sy),
    goal = I(gx, gy);
  reached = true;
  endI = goal;
  if (s === goal) return [];
  gen++;
  hn = 0;
  const h = (x, y) => {
    const dx = Math.abs(x - gx),
      dy = Math.abs(y - gy);
    return Math.max(dx, dy) + 0.414 * Math.min(dx, dy);
  };
  stp[s] = gen;
  gS[s] = 0;
  came[s] = -1;
  hpush(s, h(sx, sy));
  let best = s,
    bh = h(sx, sy),
    it = 0,
    found = false;
  while (hn && it++ < 6000) {
    const c = hpop();
    if (c === goal) {
      found = true;
      break;
    }
    if (cls[c] === gen) continue;
    cls[c] = gen;
    const cx = c % MW,
      cy = (c / MW) | 0,
      hc = h(cx, cy);
    if (hc < bh) {
      bh = hc;
      best = c;
    }
    for (let k = 0; k < 8; k++) {
      const nx = cx + DX[k],
        ny = cy + DY[k];
      if (!open(nx, ny)) continue;
      if (k > 3 && (!open(nx, cy) || !open(cx, ny))) continue; // çəpinə: küncdən keçmə
      const n = I(nx, ny);
      if (cls[n] === gen) continue;
      const ng = gS[c] + DC[k];
      if (stp[n] !== gen || ng < gS[n]) {
        stp[n] = gen;
        gS[n] = ng;
        came[n] = c;
        hpush(n, ng + h(nx, ny));
      }
    }
  }
  const end = found ? goal : best;
  reached = found;
  endI = end;
  if (end === s) return [];
  const out = [];
  for (let c = end; c !== s && c !== -1; c = came[c]) out.push([c % MW, (c / MW) | 0]);
  return out.reverse();
}
function los(ax, ay, bx, by) {
  const d = Math.hypot(bx - ax, by - ay),
    n = Math.ceil(d / 8);
  for (let i = 1; i <= n; i++) {
    const x = ax + ((bx - ax) * i) / n,
      y = ay + ((by - ay) * i) / n;
    if (!passW(x - 7, y - 7) || !passW(x + 7, y - 7) || !passW(x - 7, y + 7) || !passW(x + 7, y + 7))
      return false;
  }
  return true;
}
export function pathTo(u, x, y, tgt) {
  S.NAV = U[u.type] ? navOf(u.type) : false;
  try {
    return pathTo0(u, x, y, tgt);
  } finally {
    S.NAV = false;
  }
}
function pathTo0(u, x, y, tgt) {
  if (U[u.type] && U[u.type].fly) {
    u.path = [[Math.max(8, Math.min(WW - 8, x)), Math.max(8, Math.min(WH - 8, y))]];
    u.stuck = 0;
    return true;
  }
  let sx = (u.x / T) | 0,
    sy = (u.y / T) | 0,
    out0 = null;
  // Bölmə bağlı xanaya düşübsə (qaya, bina), əvvəlcə ən yaxın boş xanaya çıxır (moveAlong0 buna icazə verir).
  if (!pass(sx, sy)) {
    out0 = nearestFree(sx, sy, sx, sy);
    if (out0) [sx, sy] = out0;
  }
  const p = astar(sx, sy, (x / T) | 0, (y / T) | 0);
  u.reach = reached;
  u.stuck = 0;
  u.prog = 0;
  u.lx = u.x;
  u.ly = u.y;
  if (!p) {
    u.path = [];
    return false;
  }
  const pts = p.map(([tx, ty]) => [tx * T + 16, ty * T + 16]);
  if (!tgt && reached && passW(x, y)) {
    if (pts.length) pts[pts.length - 1] = [x, y];
    else pts.push([x, y]);
  }
  const out = [];
  let cx = u.x,
    cy = u.y,
    i = 0;
  if (out0) {
    cx = out0[0] * T + 16;
    cy = out0[1] * T + 16;
    out.push([cx, cy]);
  }
  while (i < pts.length) {
    let j = pts.length - 1;
    while (j > i && !los(cx, cy, pts[j][0], pts[j][1])) j--;
    out.push(pts[j]);
    cx = pts[j][0];
    cy = pts[j][1];
    i = j + 1;
  }
  u.path = out;
  return true;
}
export function moveAlong(u, dt) {
  S.NAV = navOf(u.type);
  try {
    const r = moveAlong0(u, dt);
    if (
      (S.NAV === true || (S.NAV === 'amph' && ter[I((u.x / T) | 0, (u.y / T) | 0)] === 2)) &&
      u.moving &&
      frand() < 0.25
    )
      S.fx.push({
        k: 'wk',
        x: u.x - Math.cos(u.a) * u.r,
        y: u.y - Math.sin(u.a) * u.r,
        l: 1.2,
        m: 1.2,
        s: u.r * 0.5
      });
    return r;
  } finally {
    S.NAV = false;
  }
}
function moveAlong0(u, dt) {
  if (!u.path.length) return true;
  const [px, py] = u.path[0],
    dx = px - u.x,
    dy = py - u.y,
    dd = Math.hypot(dx, dy),
    lastP = u.path.length === 1;
  if (dd < (lastP ? 3 : 10)) {
    u.path.shift();
    return !u.path.length;
  }
  const d = U[u.type],
    veh = d.arm === 'veh';
  let ang = Math.atan2(dy, dx);
  if (!d.fly) {
    const o = blocker(u, ang);
    if (o) {
      const ox = o.x - u.x,
        oy = o.y - u.y,
        cr = Math.cos(ang) * oy - Math.sin(ang) * ox;
      ang -= (cr >= 0 ? 1 : -1) * 1.1;
    }
  }
  u.a = veh ? turn(u.a, ang, 4.5 * dt) : ang;
  const sp = d.spd * dt * (Math.abs(adiff(u.a, ang)) > 1 ? 0.25 : 1),
    nx = u.x + Math.cos(u.a) * sp,
    ny = u.y + Math.sin(u.a) * sp;
  if (d.fly || passW(nx, ny) || !passW(u.x, u.y)) {
    u.x = nx;
    u.y = ny;
  } else if (passW(nx, u.y)) u.x = nx;
  else if (passW(u.x, ny)) u.y = ny;
  u.moving = true;
  u.anim += dt;
  u.prog += dt;
  if (u.prog > 1) {
    const m = Math.hypot(u.x - u.lx, u.y - u.ly);
    u.lx = u.x;
    u.ly = u.y;
    u.prog = 0;
    if (m < 6) {
      u.ghost = 2.5;
      if (++u.stuck >= 2) {
        const L = u.path[u.path.length - 1];
        u.stuck = 0;
        if (!pathTo(u, L[0], L[1]) || !u.path.length) {
          u.path = [];
          return true;
        }
      }
    } else u.stuck = 0;
  }
  return false;
}
function blocker(u, ang) {
  const c = Math.cos(ang),
    s = Math.sin(ang);
  let best = null,
    bd = 1e9;
  for (const o of S.ents) {
    if (o === u || o.dead || o.cat !== 'u' || !collide(u, o)) continue;
    const ox = o.x - u.x,
      oy = o.y - u.y;
    if (Math.abs(ox) > 50 || Math.abs(oy) > 50) continue;
    const dd = Math.hypot(ox, oy),
      look = u.r + o.r + 10;
    if (dd > look || dd < 0.01) continue;
    if ((ox * c + oy * s) / dd < 0.55) continue;
    if (o.moving && Math.abs(adiff(o.a, ang)) < 0.7) continue;
    if (dd < bd) {
      bd = dd;
      best = o;
    }
  }
  return best;
}
export function moveGroup(us, wx, wy, kind) {
  if (!us.length) return;
  S.NAV = navOf(us[0].type);
  try {
    moveGroup0(us, wx, wy, kind);
  } finally {
    S.NAV = false;
  }
}
function moveGroup0(us, wx, wy, kind) {
  let gx = Math.max(0, Math.min(MW - 1, (wx / T) | 0)),
    gy = Math.max(0, Math.min(MH - 1, (wy / T) | 0));
  if (!pass(gx, gy)) {
    const f = nearestFree(gx, gy, gx, gy);
    if (!f) return;
    gx = f[0];
    gy = f[1];
  }
  // Hədəfə yol yoxdursa (su, binalarla bağlanmış yer), ordu ona ən yaxın çatılan yerdə düzülür, qayaya dirənmir.
  const far = u => Math.hypot(u.x - wx, u.y - wy),
    lead = us.filter(u => !U[u.type].fly).sort((a, b) => far(a) - far(b))[0];
  if (lead && pass((lead.x / T) | 0, (lead.y / T) | 0)) {
    astar((lead.x / T) | 0, (lead.y / T) | 0, gx, gy);
    if (!reached) {
      gx = endI % MW;
      gy = (endI / MW) | 0;
      wx = gx * T + 16;
      wy = gy * T + 16;
    }
  }
  const seen = new Uint8Array(N),
    q = [I(gx, gy)],
    tiles = [];
  seen[q[0]] = 1;
  for (let qi = 0; qi < q.length && tiles.length < us.length; qi++) {
    const c = q[qi];
    tiles.push(c);
    const x = c % MW,
      y = (c / MW) | 0;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ]) {
      const nx = x + dx,
        ny = y + dy;
      if (!pass(nx, ny)) continue;
      const n = I(nx, ny);
      if (!seen[n]) {
        seen[n] = 1;
        q.push(n);
      }
    }
  }
  const pts = tiles.map(c => [(c % MW) * T + 16, ((c / MW) | 0) * T + 16]);
  if (passW(wx, wy)) pts[0] = [wx, wy];
  const order = [...us].sort((a, b) => Math.hypot(a.x - wx, a.y - wy) - Math.hypot(b.x - wx, b.y - wy));
  for (const u of order) {
    let bi = -1,
      bd = 1e9;
    for (let i = 0; i < pts.length; i++) {
      if (!pts[i]) continue;
      const d = Math.hypot(pts[i][0] - u.x, pts[i][1] - u.y);
      if (d < bd) {
        bd = d;
        bi = i;
      }
    }
    const p = bi >= 0 ? pts[bi] : [wx, wy];
    if (bi >= 0) pts[bi] = null;
    u.order = { t: u.type === 'harv' ? 'move' : kind, x: p[0], y: p[1] };
    u.raid = false;
    pathTo(u, p[0], p[1]);
  }
}
