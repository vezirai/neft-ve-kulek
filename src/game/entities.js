/* Bölmə və binaların yaradılması. */

import { SKINS, skinOf } from './data/skins.js';
import { B, U, UT } from './data/rules.js';
import * as Voice from './voice.js';
import { frand, rand } from './rng.js';
import { S } from './state.js';
import { I, ROM, T, byId, nameOf, occ, pass } from './core.js';
import { toast } from './ui.js';

export function mkPlayer(team, c) {
  return {
    team,
    tier: 1,
    tup: null,
    sup: 0,
    noH: 0,
    credits: c,
    hadHQ: false, // Qərargahı olubmu (maşın ilk dəfə qurulur, yoxsa bərpadır)
    oil: 0, // daşınan neft (Neft yarışı rejimi)
    pow: 0,
    use: 0,
    bq: null,
    q: { barracks: [], factory: [], shipyard: [], helipad: [] },
    shown: c
  };
}
/** Tərəfin kosmetik seçimi ({ skin, badge }): onlayn döyüşdə hər iki oyunçununku, yoxsa yalnız oyunçununku. */
const lookOf = team => (S.NET ? S.NET.looks[team] : team === 0 ? S.META : null);
export function recalcPower() {
  for (const p of S.P) {
    p.pow = 0;
    p.use = 0;
  }
  for (const e of S.ents)
    if (e.cat === 'b' && !e.dead) {
      const v = e.type === 'power' && S.fac[e.team] === 'green' ? 25 : B[e.type].pow;
      if (v > 0) S.P[e.team].pow += v;
      else S.P[e.team].use -= v;
    }
  const p0 = S.P[S.me];
  if (p0) {
    const low = p0.use > p0.pow;
    if (low && !p0.lowPow && S.running) Voice.say('low_power');
    p0.lowPow = low;
  }
}
/** Binanın yerindəki bölmələri ən yaxın boş xanaya çıxarır. */
function pushOut(tx, ty, w, h) {
  for (const u of S.ents)
    if (
      u.cat === 'u' &&
      !u.dead &&
      u.x > tx * T - 4 &&
      u.x < (tx + w) * T + 4 &&
      u.y > ty * T - 4 &&
      u.y < (ty + h) * T + 4
    ) {
      const f = nearestFree((u.x / T) | 0, (u.y / T) | 0, (u.x / T) | 0, (u.y / T) | 0);
      if (f) {
        u.x = f[0] * T + 16;
        u.y = f[1] * T + 16;
        u.path = [];
      }
    }
}
/** Köçürülən binanın yeni yerdə qalxma vaxtı (saniyə). */
export const relocT = type => Math.max(4, B[type].time * 0.5);
/**
 * Binanı yeni yerə köçürür: köhnə yer boşalır, yenisində bina tikinti vaxtının yarısı ərzində "qalxır"
 * (bt < 1 olan bina işləmir: istehsal, gəlir, atəş dayanır). Pulsuzdur.
 */
export function relocB(b, tx, ty) {
  for (let y = 0; y < b.h; y++)
    for (let x = 0; x < b.w; x++) if (occ[I(b.tx + x, b.ty + y)] === b.id) occ[I(b.tx + x, b.ty + y)] = 0;
  b.tx = tx;
  b.ty = ty;
  b.x = (tx + b.w / 2) * T;
  b.y = (ty + b.h / 2) * T;
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) occ[I(tx + x, ty + y)] = b.id;
  pushOut(tx, ty, b.w, b.h);
  b.bt = 0;
  b.rbT = relocT(b.type);
  b.repair = false;
  b.rally = null;
  S.dirty = true;
}
export function addB(team, type, tx, ty, anim) {
  const d = B[type],
    e = {
      id: S.nid++,
      cat: 'b',
      team,
      type,
      tx,
      ty,
      w: d.w,
      h: d.h,
      x: (tx + d.w / 2) * T,
      y: (ty + d.h / 2) * T,
      hp: d.hp,
      maxhp: d.hp,
      cool: 0,
      ta: Math.PI * 0.75,
      scan: 0,
      bt: anim ? 0 : 1,
      r: (Math.max(d.w, d.h) * T) / 2,
      tg: 0
    };
  // Görünüş (kosmetik, yalnız insanın binası) və Qərargahın yanında kolleksiya bayrağı.
  const look = lookOf(team);
  if (look) {
    const m = skinOf(look, type);
    if (m) e.skin = m;
    if (type === 'hq' && SKINS[look.badge]) e.flag = look.badge + '-flag';
  }
  S.ents.push(e);
  byId.set(e.id, e);
  if (!d.mine) {
    for (let y = 0; y < d.h; y++) for (let x = 0; x < d.w; x++) occ[I(tx + x, ty + y)] = e.id;
    pushOut(tx, ty, d.w, d.h);
  }
  if (type === 'hq') S.P[team].hadHQ = true;
  if (type === 'refinery') {
    const dk = dock(e),
      h = addU(team, 'harv', dk[0], dk[1]);
    h.order = { t: 'harvest' };
    h.hs = 'seek';
  }
  recalcPower();
  if (type === 'super') {
    S.P[team].sup = 0;
    if (team !== S.me && S.running) toast('Düşmən super silah tikdi! Onu dağıtmağa çalış.', 'bad');
    if (team !== S.me && S.running) Voice.say('enemy_superweapon');
  }
  return e;
}
export function addU(team, type, x, y) {
  const d = U[type],
    e = {
      id: S.nid++,
      cat: 'u',
      team,
      type,
      x,
      y,
      a: -Math.PI / 2,
      ta: -Math.PI / 2,
      hp: d.hp,
      maxhp: d.hp,
      r: d.r,
      path: [],
      order: { t: type === 'harv' ? 'harvest' : 'idle' },
      hs: 'seek',
      cargo: 0,
      cool: rand() * 0.5,
      scanT: rand() * 0.5,
      repath: 0,
      guard: { x, y },
      stuck: 0,
      prog: 0,
      lx: x,
      ly: y,
      anim: frand() * 9,
      moving: false,
      mining: false,
      kills: 0,
      rank: 0,
      base: d.hp
    };
  if (S.fac[team] === 'iron' && d.arm === 'veh') e.hp = e.maxhp = e.base = Math.round(d.hp * 1.15);
  // Onlayn döyüşdə kart səviyyələri bərabərdir: güc nə anqardan, nə də mağazadan gəlir.
  if (team === 0 && !S.NET && S.SKM && S.META && S.META.lv && S.META.lv[type] > 1) {
    e.lvm = 1 + 0.08 * (S.META.lv[type] - 1);
    e.hp = e.maxhp = e.base = Math.round(e.hp * e.lvm);
  }
  // Görünüş (kosmetik): yalnız insanın bölmələri, seçilmiş kolleksiyanın modeli və atəş rəngi.
  const look = lookOf(team),
    sk = look && look.skin ? SKINS[look.skin[type]] : null;
  if (sk && sk.units[type]) {
    e.skin = sk.units[type];
    e.fxc = sk.fx;
  }
  S.ents.push(e);
  byId.set(e.id, e);
  return e;
}
export const hasB = (team, type) =>
  S.ents.some(e => !e.dead && e.team === team && e.cat === 'b' && e.type === type && e.bt >= 1);
export const reqOk = (team, type) =>
  !(team === 0 && S.MS && S.MS.cfg.build === false) &&
  (!B[type].fac || B[type].fac === S.fac[team]) &&
  B[type].req.every(r => hasB(team, r));
export function reqName(k) {
  if (S.MS && S.MS.cfg.build === false) return 'bu missiyada yoxdur';
  if (B[k]) {
    const m = B[k].req.find(r => !hasB(S.me, r));
    return m ? nameOf(m, S.me) : '';
  }
  return S.SKM && (UT[k] || 1) > S.P[S.me].tier ? 'Qərargah ' + ROM[UT[k]] : nameOf(U[k].from, S.me);
}
export function dock(r) {
  let tx = r.tx + 1,
    ty = r.ty + r.h;
  if (!pass(tx, ty)) {
    const f = nearestFree(tx, ty, tx, ty);
    if (f) {
      tx = f[0];
      ty = f[1];
    }
  }
  return [tx * T + 16, ty * T + 16];
}
export function nearestFree(gx, gy, sx, sy) {
  for (let r = 1; r < 9; r++) {
    let best = null,
      bd = 1e9;
    for (let y = gy - r; y <= gy + r; y++)
      for (let x = gx - r; x <= gx + r; x++) {
        if (Math.max(Math.abs(x - gx), Math.abs(y - gy)) !== r || !pass(x, y)) continue;
        const d = (x - sx) * (x - sx) + (y - sy) * (y - sy);
        if (d < bd) {
          bd = d;
          best = [x, y];
        }
      }
    if (best) return best;
  }
  return null;
}
