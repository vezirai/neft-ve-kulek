/* Bölmə məntiqi: əmrlər, toplayıcı, qüllələr, mərmilər. */

import { B, MULT, TURRET_U, U } from './data/rules.js';
import { frand } from './rng.js';
import { atan2, cos, hypot, sin } from './dmath.js';
import { S } from './state.js';
import {
  CAP,
  MW,
  T,
  adiff,
  armOf,
  byId,
  canHit,
  collide,
  dist,
  human,
  navOf,
  pass,
  passW,
  res,
  turn,
  wpnOf
} from './core.js';
import { dock } from './entities.js';
import { moveAlong, pathTo } from './pathfinding.js';
import { boom, edgeDist, findEnemy, fire, hurt } from './combat.js';
import { sfx } from './audio.js';

/**
 * Hücum gedərkən daha vacib hədəf: bölmə uzaqdakı hədəfə "yapışıb" yanında ona atəş açana baxmamazlıq etməsin (sahilə
 * düşən piyada gəmini cavabsız batırırdı). Özü seçdiyi hədəf atəş məsafəsində deyilsə və ya silahsızdırsa, məsafədəki
 * silahlı düşmənə keçir. Oyunçunun göstərdiyi hədəf dəyişmir, yalnız bölmə ora yaxınlaşa bilməyib dayanıbsa (halt).
 */
function betterTarget(u, tg, r) {
  const o = u.order,
    far = edgeDist(u, tg) > r;
  if (!o.guard && !o.resume && !(far && o.halt)) return null;
  if (!far && wpnOf(tg)) return null;
  return findEnemy(u, r, true) || (far ? findEnemy(u, r) : null);
}
export function updUnit(u, dt) {
  const d = U[u.type];
  u.cool = Math.max(0, u.cool - dt);
  u.moving = false;
  u.mining = false;
  if (u.ghost > 0) u.ghost -= dt;
  if (u.rank === 2 && u.hp < u.maxhp) u.hp = Math.min(u.maxhp, u.hp + u.maxhp * 0.02 * dt);
  if (u.type === 'harv') {
    updHarv(u, dt);
    return;
  }
  if (d.fix) fixNear(u, d, dt);
  const o = u.order;
  u.scanT -= dt;
  if (o.t === 'board') {
    const tr = byId.get(o.id);
    if (!tr || tr.dead || tr.team !== u.team || !fits(u, tr)) {
      u.order = { t: 'idle' };
      u.path = [];
      return;
    }
    if (dist(u, tr) < tr.r + u.r + 14) {
      embark(u, tr);
      return;
    }
    u.repath -= dt;
    if (u.repath <= 0 || !u.path.length) {
      u.repath = 1;
      pathTo(u, tr.x, tr.y, tr);
      // Yol nəqliyyatın xanasına qədər çatmırsa (xananın kənarında dayanır), son addım düz ona doğru.
      const L = u.path[u.path.length - 1];
      if (!L || hypot(L[0] - tr.x, L[1] - tr.y) > 8) u.path.push([tr.x, tr.y]);
    }
    moveAlong(u, dt);
    return;
  }
  if (o.t === 'attack') {
    const tg = byId.get(o.id);
    if (!tg || tg.dead) {
      if (o.resume) {
        u.order = { t: 'amove', x: o.resume.x, y: o.resume.y };
        pathTo(u, o.resume.x, o.resume.y);
      } else if (o.guard) {
        u.order = { t: 'move', x: u.guard.x, y: u.guard.y };
        pathTo(u, u.guard.x, u.guard.y);
      } else {
        u.order = { t: 'idle' };
        u.path = [];
        u.guard = { x: u.x, y: u.y };
      }
      return;
    }
    if (!canHit(u, tg)) {
      u.order = { t: 'idle' };
      u.path = [];
      return;
    }
    if (u.scanT <= 0) {
      u.scanT = 0.5;
      const e = betterTarget(u, tg, d.range * T);
      if (e) {
        u.order = { t: 'attack', id: e.id, guard: o.guard, resume: o.resume };
        // Çatmadığı hədəfi əl ilə göstərmişdisə, sonra yenə ona qayıdır.
        if (!o.guard && !o.resume) u.order.resume = { x: tg.x, y: tg.y };
        return;
      }
    }
    if (edgeDist(u, tg) <= d.range * T) {
      o.halt = false;
      u.path = [];
      aim(u, tg, dt);
    } else {
      if (o.guard && hypot(u.x - u.guard.x, u.y - u.guard.y) > d.sight * T * 1.6) {
        u.order = { t: 'move', x: u.guard.x, y: u.guard.y };
        pathTo(u, u.guard.x, u.guard.y);
        return;
      }
      u.repath -= dt;
      // Hədəfə yol yoxdursa hər addımda yox, 1.2 saniyədən bir yoxlanır.
      if (u.repath <= 0 || (!u.path.length && u.reach !== false)) {
        u.repath = 1.2;
        pathTo(u, tg.x, tg.y, tg);
        o.halt = !u.path.length;
      }
      moveAlong(u, dt);
    }
  } else if (o.t === 'move') {
    if (moveAlong(u, dt)) {
      u.order = { t: 'idle' };
      u.guard = { x: u.x, y: u.y };
    }
  } else if (o.t === 'amove') {
    if (u.scanT <= 0) {
      u.scanT = 0.4;
      const e = findEnemy(u, d.sight * T);
      if (e) {
        u.order = { t: 'attack', id: e.id, resume: { x: o.x, y: o.y } };
        return;
      }
    }
    if (moveAlong(u, dt)) {
      u.order = { t: 'idle' };
      u.guard = { x: u.x, y: u.y };
    }
  } else if (u.scanT <= 0) {
    u.scanT = 0.5;
    const e = findEnemy(u, d.sight * T);
    if (e) u.order = { t: 'attack', id: e.id, guard: true };
  }
  if (TURRET_U.has(u.type) && o.t !== 'attack') u.ta = turn(u.ta, u.a, 2.5 * dt);
}
/* ---------- Nəqliyyat: Ceyran-8 piyada, hoverkraft piyada və texnika daşıyır ---------- */

/** Yer tutumu: piyada 1, texnika 2. */
export const slotOf = k => (U[k].arm === 'inf' ? 1 : 2);
const used = tr => (tr.pass || []).reduce((n, p) => n + slotOf(p.type), 0);
/** Bu bölmə bu nəqliyyata minə bilərmi (növ və boş yer)? */
export function fits(u, tr) {
  const t = U[tr.type],
    d = U[u.type];
  if (!t.cargo || u === tr || u.team !== tr.team) return false;
  const ok =
    d.arm === 'inf' ||
    (t.carryVeh && d.arm === 'veh' && !d.cargo && !d.amph && u.type !== 'harv' && u.type !== 'mcv');
  return ok && used(tr) + slotOf(u.type) <= t.cargo;
}
export const cargoText = tr => used(tr) + '/' + U[tr.type].cargo;
function embark(u, tr) {
  (tr.pass ||= []).push(u);
  // Sərnişin dünyadan çıxır (S.ents süzgəcindən keçmir), nəqliyyat düşürəndə geri qayıdır.
  u.dead = true;
  u.aboard = tr.id;
  u.path = [];
  u.order = { t: 'idle' };
  byId.delete(u.id);
  S.sel = S.sel.filter(s => s !== u);
  if (tr.team === S.me) sfx('click', tr.x, tr.y);
}
/** Sərnişinlərin düşə biləcəyi quru xanalar (ən çoxu 2 xana aralıda); boşdursa, burada düşmək olmaz. */
export function dropCells(tr) {
  const cx = (tr.x / T) | 0,
    cy = (tr.y / T) | 0,
    cells = [];
  S.NAV = false;
  for (let r = 0; r <= 2 && cells.length < 6; r++)
    for (let y = cy - r; y <= cy + r; y++)
      for (let x = cx - r; x <= cx + r; x++)
        if (Math.max(Math.abs(x - cx), Math.abs(y - cy)) === r && pass(x, y)) cells.push([x, y]);
  return cells;
}
/** Sərnişinləri yaxındakı quruya düşürür. Qaytarır: düşənlərin sayı (quru uzaqdırsa 0). */
export function disembark(tr) {
  if (!tr.pass || !tr.pass.length) return 0;
  const cells = dropCells(tr);
  if (!cells.length) return 0;
  const out = tr.pass;
  tr.pass = [];
  out.forEach((p, i) => {
    const [x, y] = cells[i % cells.length],
      k = (i / cells.length) | 0;
    p.dead = false;
    p.aboard = 0;
    p.x = x * T + 16 + ((k % 2) - 0.5) * 10 * Math.min(k, 1);
    p.y = y * T + 16 + (((k >> 1) % 2) - 0.5) * 10 * Math.min(k, 1);
    p.lx = p.x;
    p.ly = p.y;
    p.path = [];
    p.order = { t: 'idle' };
    p.guard = { x: p.x, y: p.y };
    p.ghost = 1;
    S.ents.push(p);
    byId.set(p.id, p);
  });
  if (tr.team === S.me) sfx('ack', tr.x, tr.y);
  return out.length;
}

/* ---------- Təmir maşını: ətrafdakı texnikanı təmir edir, boşdursa zədəliyə yaxınlaşır ---------- */
function fixNear(u, d, dt) {
  const R = d.fix * T;
  u.fixT = (u.fixT ?? 0) - dt;
  const look = u.fixT <= 0 && u.order.t === 'idle';
  if (look) u.fixT = 1;
  let need = null,
    nd = 1e9;
  for (const o of S.ents) {
    if (o.dead || o.team !== u.team || o.cat !== 'u' || o === u || U[o.type].arm !== 'veh' || o.hp >= o.maxhp)
      continue;
    const dd = dist(u, o);
    if (dd < R) {
      o.hp = Math.min(o.maxhp, o.hp + o.maxhp * FIX_RATE * dt);
      if (frand() < dt * 2) S.fx.push({ k: 'tx', x: o.x, y: o.y - 14, l: 0.7, m: 0.7, s: '+', c: '#ffd36b' });
    } else if (look && dd < d.sight * T && dd < nd) {
      nd = dd;
      need = o;
    }
  }
  if (need) {
    u.order = { t: 'move', x: need.x, y: need.y };
    pathTo(u, need.x, need.y, need);
  }
}
const FIX_RATE = 0.04; // saniyədə canın 4%-i

function aim(u, tg, dt) {
  const ang = atan2(tg.y - u.y, tg.x - u.x);
  if (TURRET_U.has(u.type)) {
    u.ta = turn(u.ta, ang, 3.5 * dt);
    if (Math.abs(adiff(u.ta, ang)) < 0.12 && u.cool <= 0) fire(u, tg);
  } else {
    u.a = turn(u.a, ang, (u.type === 'scout' ? 6 : 14) * dt);
    if (Math.abs(adiff(u.a, ang)) < 0.2 && u.cool <= 0) fire(u, tg);
  }
}
function nearestRes(u) {
  let best = -1,
    bd = 1e9;
  for (const i of S.resTiles) {
    if (!res[i]) continue;
    const x = (i % MW) * T + 16,
      y = ((i / MW) | 0) * T + 16;
    let d = hypot(x - u.x, y - u.y);
    for (const o of S.ents)
      if (o !== u && o.type === 'harv' && !o.dead && o.rt === i && (o.hs === 'go' || o.hs === 'mine'))
        d += 96;
    if (d < bd) {
      bd = d;
      best = i;
    }
  }
  return best;
}
export function nearestOwn(u, type) {
  let b = null,
    bd = 1e9;
  for (const e of S.ents)
    if (!e.dead && e.team === u.team && e.type === type && e.bt >= 1) {
      const d = dist(u, e);
      if (d < bd) {
        bd = d;
        b = e;
      }
    }
  return b;
}
function updHarv(u, dt) {
  const o = u.order;
  if (o.t === 'move') {
    if (moveAlong(u, dt)) {
      u.order = { t: 'harvest' };
      u.hs = u.cargo >= CAP ? 'ret' : 'seek';
    }
    return;
  }
  const tc = i => [(i % MW) * T + 16, ((i / MW) | 0) * T + 16];
  switch (u.hs) {
    case 'seek': {
      if (u.cargo >= CAP) {
        u.hs = 'ret';
        break;
      }
      const t = nearestRes(u);
      if (t < 0) {
        if (u.cargo > 0) u.hs = 'ret';
        break;
      }
      u.rt = t;
      const c = tc(t);
      pathTo(u, c[0], c[1]);
      u.hs = 'go';
      break;
    }
    case 'go': {
      if (!res[u.rt]) {
        u.hs = 'seek';
        break;
      }
      if (moveAlong(u, dt)) {
        const c = tc(u.rt);
        u.hs = hypot(u.x - c[0], u.y - c[1]) < 22 ? 'mine' : 'seek';
        u.mt = 0;
      }
      break;
    }
    case 'mine': {
      u.mining = true;
      u.mt += dt;
      if (u.mt >= 0.25) {
        u.mt = 0;
        const take = Math.min(25, res[u.rt], CAP - u.cargo);
        res[u.rt] -= take;
        u.cargo += take;
        if (frand() < 0.6)
          S.fx.push({
            k: 'du',
            x: u.x + cos(u.a) * 12,
            y: u.y + sin(u.a) * 12,
            vx: (frand() - 0.5) * 20,
            vy: (frand() - 0.5) * 20,
            l: 0.6,
            m: 0.6,
            s: 4
          });
        if (u.cargo >= CAP) u.hs = 'ret';
        else if (!res[u.rt]) u.hs = 'seek';
      }
      break;
    }
    case 'ret': {
      const r = nearestOwn(u, 'refinery');
      if (!r) break;
      u.ref = r.id;
      const dk = dock(r);
      pathTo(u, dk[0], dk[1]);
      u.hs = 'goret';
      break;
    }
    case 'goret': {
      const r = byId.get(u.ref);
      if (!r || r.dead) {
        u.hs = 'ret';
        break;
      }
      if (moveAlong(u, dt)) {
        const dk = dock(r);
        if (hypot(u.x - dk[0], u.y - dk[1]) < 26) {
          u.hs = 'unload';
          u.mt = 0;
        } else u.hs = 'ret';
      }
      break;
    }
    case 'unload': {
      u.mt += dt;
      u.a = turn(u.a, -Math.PI / 2, 3 * dt);
      if (u.mt >= 1.2) {
        const v = Math.round(u.cargo * (human(u.team) ? 1 : S.AI.inc));
        S.P[u.team].credits += v;
        S.P[u.team].oil += v;
        if (u.team === S.me) {
          S.fx.push({ k: 'tx', x: u.x, y: u.y - 20, l: 1.4, m: 1.4, s: '+₼' + v });
          sfx('cash');
        }
        u.cargo = 0;
        u.hs = 'seek';
      }
      break;
    }
  }
}
export function updTurret(b, dt) {
  b.cool -= dt;
  b.scan -= dt;
  const d = B[b.type];
  if (b.scan <= 0) {
    b.scan = 0.4;
    const e = findEnemy(b, d.range * T);
    b.tg = e ? e.id : 0;
  }
  const tg = byId.get(b.tg);
  if (tg && !tg.dead && edgeDist(b, tg) <= d.range * T) {
    const ang = atan2(tg.y - b.y, tg.x - b.x);
    b.ta = turn(b.ta, ang, 3 * dt);
    if (Math.abs(adiff(b.ta, ang)) < 0.1 && b.cool <= 0) fire(b, tg);
  }
}
export function updProj(dt) {
  for (const p of S.proj) {
    if (p.dl > 0) {
      p.dl -= dt; // yaylımda raketlər bir-bir çıxır
      continue;
    }
    const tg = byId.get(p.id);
    if (p.k === 'rocket' && !p.free && tg && !tg.dead) {
      p.tx = tg.x;
      p.ty = tg.y;
    }
    const dx = p.tx - p.x,
      dy = p.ty - p.y,
      d = hypot(dx, dy),
      st = p.sp * dt;
    if (d <= st) {
      p.dead = true;
      boom(p.tx, p.ty, p.k === 'shell' ? 0.55 : 0.45);
      if (p.c) S.fx.push({ k: 'gl', x: p.tx, y: p.ty, l: 0.45, m: 0.45, s: 16, c: p.c }); // görünüşün partlayış rəngi
      if (tg && !tg.dead) {
        const hit =
          tg.cat === 'b'
            ? Math.abs(p.tx - tg.x) < (tg.w * T) / 2 + 6 && Math.abs(p.ty - tg.y) < (tg.h * T) / 2 + 6
            : hypot(tg.x - p.tx, tg.y - p.ty) < tg.r + 10;
        if (hit) hurt(tg, p.dmg, byId.get(p.src));
      }
      if (p.spl) {
        boom(p.tx, p.ty, 0.8);
        for (const o of S.ents)
          if (
            !o.dead &&
            o !== tg &&
            o.team !== p.tm &&
            !(o.cat === 'u' && U[o.type].fly) &&
            hypot(o.x - p.tx, o.y - p.ty) < 40
          )
            hurt(o, p.spl * 0.45 * MULT[p.k][armOf(o)], byId.get(p.src));
      }
    } else {
      p.x += (dx / d) * st;
      p.y += (dy / d) * st;
      p.a = atan2(dy, dx);
      if (p.k === 'rocket' && frand() < 0.7)
        S.fx.push({ k: 'sm', x: p.x, y: p.y, vx: 0, vy: 0, l: 0.5, m: 0.5, s: 2.5 });
    }
  }
  S.proj = S.proj.filter(p => !p.dead);
}
export function separate() {
  const cell = 48,
    grid = new Map();
  for (const e of S.ents)
    if (e.cat === 'u' && !e.dead) {
      const k = ((e.x / cell) | 0) + ((e.y / cell) | 0) * 100;
      let a = grid.get(k);
      if (!a) grid.set(k, (a = []));
      a.push(e);
    }
  for (const e of S.ents) {
    if (e.cat !== 'u' || e.dead) continue;
    S.NAV = navOf(e.type);
    const cx = (e.x / cell) | 0,
      cy = (e.y / cell) | 0;
    for (let oy = -1; oy <= 1; oy++)
      for (let ox = -1; ox <= 1; ox++) {
        const a = grid.get(cx + ox + (cy + oy) * 100);
        if (!a) continue;
        for (const o of a) {
          if (o.id <= e.id || !collide(e, o)) continue;
          const dx = o.x - e.x,
            dy = o.y - e.y,
            d = hypot(dx, dy) || 0.01,
            m = (e.r + o.r) * 0.8;
          if (d >= m) continue;
          const push = (m - d) / 2,
            nx = (dx / d) * push,
            ny = (dy / d) * push,
            ef = e.mining || e.hs === 'unload' ? 0 : 1,
            of = o.mining || o.hs === 'unload' ? 0 : 1,
            ek = of ? 1 : 2,
            ok = ef ? 1 : 2;
          if (of && passW(o.x + nx * ok, o.y + ny * ok)) {
            o.x += nx * ok;
            o.y += ny * ok;
          }
          if (ef && passW(e.x - nx * ek, e.y - ny * ek)) {
            e.x -= nx * ek;
            e.y -= ny * ek;
          }
        }
      }
  }
  S.NAV = false;
}
