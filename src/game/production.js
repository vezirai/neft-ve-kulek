/* İstehsal: tikinti və bölmə növbələri. */

import { B, U } from './data/rules.js';
import * as Voice from './voice.js';
import { rand } from './rng.js';
import { S } from './state.js';
import { I, T, byId, expl, human, inb, nameOf, navOf, occ, pass, res, ter } from './core.js';
import { addU, nearestFree } from './entities.js';
import { pathTo } from './pathfinding.js';
import { toast } from './ui.js';
import { sfx } from './audio.js';

/** Yeni bina öz binalarından ən çox bu qədər xana aralıda ola bilər (draw.js → tikinti sərhədi). */
export const BUILD_GAP = 5;

export function updProd(pl, dt) {
  const f = (pl.use > pl.pow ? 0.5 : 1) * (human(pl.team) ? 1 : S.AI.spd);
  if (pl.bq && !pl.bq.done) {
    pl.bq.p += (dt * f) / B[pl.bq.type].time;
    if (pl.bq.p >= 1) {
      pl.bq.p = 1;
      pl.bq.done = true;
      if (pl.team === S.me) {
        toast(nameOf(pl.bq.type, S.me) + ' hazırdır. Yerləşdirmək üçün aşağıdakı kartına bas.');
        // Müdafiə (atəş açan bina və ya mina) "Qurğu hazırdır", qalanları "Bina hazırdır".
        const b = B[pl.bq.type];
        Voice.say(b.dmg || b.mine ? 'defense_ready' : 'construction_complete');
        sfx('ready');
      }
    }
  }
  for (const k of ['barracks', 'factory', 'shipyard', 'helipad']) {
    const q = pl.q[k];
    if (!q.length) continue;
    const prod = S.ents.find(e => !e.dead && e.team === pl.team && e.type === k && e.bt >= 1);
    if (!prod) continue;
    const it = q[0];
    it.p += (dt * f) / U[it.type].time;
    if (it.p >= 1) {
      q.shift();
      spawnFrom(prod, it.type);
    }
  }
}
function spawnFrom(b, type) {
  if (U[type].nav || U[type].amph) {
    S.NAV = navOf(type);
    let q = null;
    for (let r = 1; r < 6 && !q; r++)
      for (let y = b.ty - r; y < b.ty + b.h + r && !q; y++)
        for (let x = b.tx - r; x < b.tx + b.w + r; x++)
          if (pass(x, y)) {
            q = [x, y];
            break;
          }
    S.NAV = false;
    if (!q) return;
    const u = addU(b.team, type, q[0] * T + 16, q[1] * T + 16);
    u.guard = { x: u.x, y: u.y };
    if (b.team === S.me) {
      S.stats.built++;
      if (S.time - S.readyT > 1.5) {
        S.readyT = S.time;
        toast(U[type].n + ' hazırdır');
        Voice.say('unit_ready');
      }
      sfx('ready');
    }
    return;
  }
  let best = null,
    bd = 1e9;
  if (U[type].fly)
    best = [b.tx + ((b.w - 1) >> 1), b.ty + ((b.h - 1) >> 1)]; // helikopter meydançanın ortasından qalxır
  else
    for (let y = b.ty - 1; y <= b.ty + b.h; y++)
      for (let x = b.tx - 1; x <= b.tx + b.w; x++) {
        if (x >= b.tx && x < b.tx + b.w && y >= b.ty && y < b.ty + b.h) continue;
        if (!pass(x, y)) continue;
        const d = Math.abs(x - (b.tx + b.w / 2 - 0.5)) + Math.abs(y - (b.ty + b.h)) * 0.5;
        if (d < bd) {
          bd = d;
          best = [x, y];
        }
      }
  if (!best) best = nearestFree(b.tx + 1, b.ty + b.h, b.tx + 1, b.ty + b.h) || [b.tx, b.ty + b.h];
  const u = addU(b.team, type, best[0] * T + 16, best[1] * T + 16);
  u.a = Math.PI / 2;
  if (type === 'harv') {
    u.order = { t: 'harvest' };
    u.hs = 'seek';
  } else if (human(b.team)) {
    const rp = b.rally || { x: u.x + (rand() - 0.5) * 48, y: u.y + 44 };
    u.order = { t: 'move', x: rp.x, y: rp.y };
    pathTo(u, rp.x, rp.y);
  } else if (type === 'mcv') {
  } else {
    const x = S.AI.rally.x + (rand() - 0.5) * 96,
      y = S.AI.rally.y + (rand() - 0.5) * 96;
    u.order = { t: 'move', x, y };
    pathTo(u, x, y);
  }
  if (b.team === S.me) {
    S.stats.built++;
    if (S.time - S.readyT > 1.5) {
      S.readyT = S.time;
      toast(U[type].n + ' hazırdır');
      Voice.say('unit_ready');
    }
    sfx('ready');
  }
}
/** Bu telefondakı oyunçunun yerləşdirmə yoxlaması (xəyal bina və toxunuş). Mina yalnız görülmüş yerə qoyulur. */
export function canPlaceHere(type, tx, ty) {
  if (B[type].mine && !(inb(tx, ty) && expl[I(tx, ty)])) return false;
  const b = S.relocB ? byId.get(S.relocB) : null;
  return b && !b.dead && b.type === type ? canReloc(b, tx, ty) : canPlace(S.me, type, tx, ty);
}
/** Bina bu yerə köçürülə bilərmi: köhnə yeri özünə mane olmasın. */
export function canReloc(b, tx, ty) {
  const cells = [];
  for (let y = 0; y < b.h; y++)
    for (let x = 0; x < b.w; x++) {
      const i = I(b.tx + x, b.ty + y);
      if (occ[i] === b.id) {
        cells.push(i);
        occ[i] = 0;
      }
    }
  b.dead = true; // "öz binalarına yaxın" yoxlamasında özünü saymasın
  const ok = canPlace(b.team, b.type, tx, ty) || nearOwn(b, tx, ty);
  b.dead = false;
  for (const i of cells) occ[i] = b.id;
  return ok && !(b.tx === tx && b.ty === ty);
}
/** Tək bina köçürülürsə (başqa bina yoxdur), köhnə yerindən BUILD_GAP xana içində yer seçmək olar. */
function nearOwn(b, tx, ty) {
  if (S.ents.some(e => e !== b && e.cat === 'b' && !e.dead && e.team === b.team)) return false;
  const d = B[b.type];
  for (let y = ty; y < ty + d.h; y++)
    for (let x = tx; x < tx + d.w; x++) {
      if (!inb(x, y)) return false;
      const i = I(x, y);
      if (occ[i] || ter[i] >= 2 || res[i]) return false;
    }
  const gx = Math.max(0, b.tx - (tx + d.w), tx - (b.tx + b.w)),
    gy = Math.max(0, b.ty - (ty + d.h), ty - (b.ty + b.h));
  return Math.max(gx, gy) <= BUILD_GAP;
}
export function canPlace(team, type, tx, ty, margin = 0) {
  const d = B[type];
  if (d.coast) {
    let ok = false;
    for (let y = ty - 1; y <= ty + d.h && !ok; y++)
      for (let x = tx - 1; x <= tx + d.w; x++)
        if (inb(x, y) && ter[I(x, y)] === 2) {
          ok = true;
          break;
        }
    if (!ok) return false;
  }
  if (d.mine) {
    if (!inb(tx, ty)) return false;
    const i = I(tx, ty);
    if (ter[i] >= 2 || occ[i]) return false;
    return !S.ents.some(e => !e.dead && e.type === 'mine' && e.tx === tx && e.ty === ty);
  }
  for (let y = ty - margin; y < ty + d.h + margin; y++)
    for (let x = tx - margin; x < tx + d.w + margin; x++) {
      if (!inb(x, y)) return false;
      const i = I(x, y),
        core = x >= tx && x < tx + d.w && y >= ty && y < ty + d.h;
      if (occ[i]) return false;
      if (core && (ter[i] >= 2 || res[i])) return false;
    }
  for (const e of S.ents)
    if (
      e.cat === 'u' &&
      !e.dead &&
      e.team !== team &&
      e.x > tx * T - 6 &&
      e.x < (tx + d.w) * T + 6 &&
      e.y > ty * T - 6 &&
      e.y < (ty + d.h) * T + 6
    )
      return false;
  for (const e of S.ents)
    if (e.cat === 'b' && !e.dead && e.team === team) {
      const gx = Math.max(0, e.tx - (tx + d.w), tx - (e.tx + e.w)),
        gy = Math.max(0, e.ty - (ty + d.h), ty - (e.ty + e.h));
      if (Math.max(gx, gy) <= BUILD_GAP) return true;
    }
  return false;
}
