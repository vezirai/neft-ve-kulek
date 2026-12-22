/*
 * Oyunçunun əmrləri. Simulyasiyanı oyunçu tərəfdən dəyişən HƏR şey buradan keçir:
 *
 *   interfeys (input.js, ui.js) → issue(əmr) → exec(tərəf, əmr)
 *
 * Tək oyunda əmr dərhal icra olunur. Onlayn döyüşdə (S.NET) əmr serverə gedir, hər iki telefon onu eyni addımda
 * icra edir (net.js). Buna görə exec yalnız simulyasiyanın vəziyyətinə baxa bilər: S.me, S.sel, S.META, vis/expl kimi
 * bu telefona aid dəyərləri oxumaq iki telefonu ayırar. Əmr adi JSON-dur; rəqibdən gələn əmrə etibar edilmir:
 * hər sahə yoxlanır, yanlış əmr səssizcə atılır. Səhv mesajlarını (vəsait çatmır və s.) interfeys özü, əvvəlcədən göstərir.
 */
import { B, LIST, SUPT, TUPC, U, UT } from './data/rules.js';
import { S } from './state.js';
import { I, MH, MW, T, WH, WW, byId, canHit, navOf, popCap, popOf, popUsed, res } from './core.js';
import { addB, hasB, relocB, reqOk } from './entities.js';
import { moveGroup, pathTo } from './pathfinding.js';
import { canPlace, canReloc } from './production.js';
import { disembark, fits } from './units.js';
import { deployMCV, fireSuper, sellB } from './ai.js';
import { endNet } from './loop.js';

const MAX_IDS = 400,
  QMAX = 6;
const num = v => typeof v === 'number' && Number.isFinite(v);
const clampX = x => Math.max(0, Math.min(WW - 1, x)),
  clampY = y => Math.max(0, Math.min(WH - 1, y));

/** Bu tərəfin sağ bölmələri, əmrdəki sıra ilə (sıra düzülüşə təsir edir). */
function unitsOf(team, ids) {
  if (!Array.isArray(ids)) return [];
  const out = new Set();
  for (const id of ids.slice(0, MAX_IDS)) {
    const u = byId.get(id);
    if (u && !u.dead && u.cat === 'u' && u.team === team) out.add(u);
  }
  return [...out];
}
/** Bu tərəfin tikilib bitmiş binası. */
function bldOf(team, id) {
  const b = byId.get(id);
  return b && !b.dead && b.cat === 'b' && b.team === team && b.bt >= 1 ? b : null;
}

const RUN = {
  /** Hərəkət (a: hücumla hərəkət). Neft üstünə göndərilən toplayıcı orada hasilata başlayır. */
  mv(t, c) {
    if (!num(c.x) || !num(c.y)) return;
    const us = unitsOf(t, c.ids),
      wx = clampX(c.x),
      wy = clampY(c.y),
      ti = I(Math.min(MW - 1, (wx / T) | 0), Math.min(MH - 1, (wy / T) | 0)),
      harvs = us.filter(u => u.type === 'harv'),
      fight = us.filter(u => u.type !== 'harv');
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
        c.a ? 'amove' : 'move'
      );
  },
  /** Hədəfə hücum. */
  atk(t, c) {
    const e = byId.get(c.id);
    if (!e || e.dead || e.team === t) return;
    for (const u of unitsOf(t, c.ids))
      if (u.type !== 'harv' && canHit(u, e)) {
        u.order = { t: 'attack', id: e.id };
        u.repath = 0;
        u.raid = false;
      }
  },
  /** Nəqliyyata minmək. */
  brd(t, c) {
    const tr = byId.get(c.id);
    if (!tr || tr.dead || tr.cat !== 'u' || tr.team !== t || !U[tr.type].cargo) return;
    for (const u of unitsOf(t, c.ids))
      if (fits(u, tr)) {
        u.order = { t: 'board', id: tr.id };
        u.repath = 0;
        u.path = [];
      }
  },
  /** Nəqliyyatdan düşmək. */
  unl(t, c) {
    for (const u of unitsOf(t, c.ids)) disembark(u);
  },
  /** Geri çəkilmək: quru bölmələri Qərargaha, gəmilər Tərsanəyə. */
  bak(t, c) {
    const hq = S.ents.find(e => !e.dead && e.team === t && e.type === 'hq' && e.bt >= 1);
    if (!hq) return;
    const us = unitsOf(t, c.ids),
      land = us.filter(u => !U[u.type].nav && u.type !== 'harv' && u.type !== 'mcv'),
      sea = us.filter(u => U[u.type].nav);
    // Qərargahın önünə (ekranda aşağı), binanın içinə yox.
    moveGroup(land, hq.x, hq.y + (hq.h * T) / 2 + T, 'move');
    const yard = S.ents.find(e => !e.dead && e.team === t && e.type === 'shipyard' && e.bt >= 1);
    if (sea.length && yard) moveGroup(sea, yard.x, yard.y, 'move');
    for (const u of [...land, ...sea]) u.raid = false;
  },
  /** Hazır bölmələrin toplanma nöqtəsi. */
  rly(t, c) {
    const b = bldOf(t, c.id);
    if (b && num(c.x) && num(c.y) && (b.type === 'barracks' || b.type === 'factory' || b.type === 'helipad'))
      b.rally = { x: clampX(c.x), y: clampY(c.y) };
  },
  /** Qərargah maşınını yerləşdirmək. */
  dep(t, c) {
    const u = byId.get(c.id);
    if (u && !u.dead && u.team === t && u.type === 'mcv') deployMCV(u);
  },
  /** Tikintini başlamaq. */
  bld(t, c) {
    const pl = S.P[t];
    if (!LIST[S.fac[t]].b.includes(c.b) || pl.bq || !reqOk(t, c.b) || pl.credits < B[c.b].cost) return;
    pl.credits -= B[c.b].cost;
    pl.bq = { type: c.b, p: 0, done: false };
  },
  /** Hazır binanı xəritəyə qoymaq. */
  plc(t, c) {
    const pl = S.P[t];
    if (!pl.bq || !pl.bq.done || pl.bq.type !== c.b || !Number.isInteger(c.x) || !Number.isInteger(c.y))
      return;
    if (!canPlace(t, c.b, c.x, c.y)) return;
    addB(t, c.b, c.x, c.y, true);
    pl.bq = null;
  },
  /** Binanı köçürmək. */
  rel(t, c) {
    const b = bldOf(t, c.id);
    if (!b || b.vip || b.type === 'mine' || !Number.isInteger(c.x) || !Number.isInteger(c.y)) return;
    if (canReloc(b, c.x, c.y)) relocB(b, c.x, c.y);
  },
  /** Bölmə sifarişi. */
  trn(t, c) {
    const pl = S.P[t];
    if (!LIST[S.fac[t]].u.includes(c.u)) return;
    const d = U[c.u],
      q = pl.q[d.from];
    if (!hasB(t, d.from) || q.length >= QMAX || pl.credits < d.cost) return;
    if (S.SKM && ((UT[c.u] || 1) > pl.tier || popUsed(t) + popOf(c.u) > popCap(t))) return;
    pl.credits -= d.cost;
    q.push({ type: c.u, p: 0 });
  },
  /** Gedən tikintini və ya növbədəki son belə bölməni ləğv etmək; pul qayıdır. */
  cnl(t, c) {
    const pl = S.P[t];
    if (pl.bq && pl.bq.type === c.w) {
      pl.credits += B[c.w].cost;
      pl.bq = null;
      return;
    }
    if (!LIST[S.fac[t]].u.includes(c.w)) return;
    const q = pl.q[U[c.w].from];
    for (let i = q.length - 1; i >= 0; i--)
      if (q[i].type === c.w) {
        q.splice(i, 1);
        pl.credits += U[c.w].cost;
        return;
      }
  },
  /** Qərargahın səviyyəsi: on — yüksəltməyə başla, yoxsa ləğv et. */
  tup(t, c) {
    const p = S.P[t];
    if (!S.SKM) return;
    if (!c.on) {
      if (p.tup) {
        p.credits += p.tup.c;
        p.tup = null;
      }
      return;
    }
    const cost = TUPC[p.tier];
    if (p.tup || p.tier >= 3 || p.credits < cost || !hasB(t, 'hq')) return;
    p.credits -= cost;
    p.tup = { p: 0, c: cost };
  },
  /** Binanın təmiri. */
  rep(t, c) {
    const b = bldOf(t, c.id);
    if (b) b.repair = !!c.on && b.hp < b.maxhp;
  },
  /** Binanın satışı. */
  sel(t, c) {
    const b = bldOf(t, c.id);
    if (b && b.type !== 'hq' && !b.vip) sellB(b);
  },
  /** Super silah. */
  sup(t, c) {
    if (S.P[t].sup >= SUPT && hasB(t, 'super') && num(c.x) && num(c.y))
      fireSuper(t, clampX(c.x), clampY(c.y));
  },
  /** Onlayn döyüşdən çıxmaq: təslim (oyunçu) və ya server bildirir (why: left, net). */
  end(t, c) {
    if (S.NET) endNet(1 - t, c.why === 'left' || c.why === 'net' ? c.why : 'end');
  }
};

/** Əmri icra edir. Naməlum və ya yanlış əmr heç nə etmir. */
export function exec(team, c) {
  if (!c || S.over || !S.P[team]) return;
  if (Object.prototype.hasOwnProperty.call(RUN, c.k)) RUN[c.k](team, c);
}

/** Bu telefondakı oyunçunun əmri. */
export function issue(c) {
  if (S.NET) S.NET.send(c);
  else exec(S.me, c);
}
/** Əmr üçün bölmələrin nömrələri. */
export const idsOf = us => us.map(u => u.id);
