/* Süni intellekt rəqib. */

import { B, DIFF, SUPT, U } from './data/rules.js';
import { frand, rand } from './rng.js';
import * as Voice from './voice.js';
import { S } from './state.js';
import { I, MW, T, byId, dist, inb, nameOf, occ, pass, passW, popCap, popUsed, res, ter } from './core.js';
import { nearWater } from './named-maps.js';
import { aiPts } from './points.js';
import { addB, addU, hasB, nearestFree, recalcPower, reqOk } from './entities.js';
import { pathTo } from './pathfinding.js';
import { boom, edgeDist, hurt, ping } from './combat.js';
import { canPlace } from './production.js';
import { toast } from './ui.js';
import { MUS, sfx } from './audio.js';

export function aiInit() {
  const X = S.fac[1] === 'green' ? 'laser' : 'turret';
  S.AI = {
    i: 0,
    // Sərbəst döyüşdə yeni binalar da tikilir (kampaniya missiyalarının balansı dəyişməsin deyə yalnız orada).
    order: S.SKM
      ? [
          'factory',
          'power',
          'turret',
          'refinery',
          'power',
          X,
          'bunker',
          'turret',
          'power',
          'radar',
          'super',
          X
        ].concat(['power', 'sam', 'helipad', X, 'power', 'bunker'])
      : ['factory', 'power', 'turret', 'refinery', 'power', X, 'turret', 'power', 'super', X, 'power', X],
    next: S.D.first,
    wave: S.D.wave,
    rally: { x: 16 * T, y: 15 * T },
    inc: S.D.inc,
    spd: S.D.spd,
    threat: null,
    mineT: 120,
    navT: S.D.first + 150
  };
}
export function aiThink() {
  const pl = S.P[1],
    my = S.ents.filter(e => e.team === 1 && !e.dead);
  if (!my.some(e => e.cat === 'b')) return;
  const has = t => my.some(e => e.type === t && (e.cat === 'u' || e.bt >= 1)),
    cnt = t => my.filter(e => e.type === t).length;
  if (!S.AI.noBuild && !pl.bq && has('hq')) {
    let ty = null;
    if (pl.use > pl.pow - 4 && pl.credits >= 300) ty = 'power';
    else
      for (const k of ['refinery', 'barracks'])
        if (!has(k) && reqOk(1, k)) {
          ty = k;
          break;
        }
    if (!ty && S.AI.i > 0 && !has('factory') && reqOk(1, 'factory')) ty = 'factory';
    if (!ty && S.AI.i < S.AI.order.length) {
      const c = S.AI.order[S.AI.i];
      if (reqOk(1, c)) {
        if (pl.credits >= B[c].cost + 150) {
          ty = c;
          S.AI.i++;
        }
      } else S.AI.i++;
    }
    if (ty && reqOk(1, ty) && pl.credits >= B[ty].cost) {
      pl.credits -= B[ty].cost;
      pl.bq = { type: ty, p: 0, done: false };
    }
  }
  if (pl.bq && pl.bq.done) {
    const s = aiSpot(pl.bq.type);
    if (s) {
      addB(1, pl.bq.type, s[0], s[1], true);
      pl.bq = null;
    }
  }
  if (
    !S.AI.noBuild &&
    has('factory') &&
    cnt('harv') < Math.min(4, cnt('refinery') + 1) &&
    !pl.q.factory.some(q => q.type === 'harv') &&
    pl.credits >= U.harv.cost
  ) {
    pl.credits -= U.harv.cost;
    pl.q.factory.push({ type: 'harv', p: 0 });
  }
  const reserve = S.AI.i < S.AI.order.length ? 350 : 0;
  // Ordu həddi: Sərbəst döyüşdə Qərargahın səviyyəsinə görə, kampaniyada missiyanın öz həddi (campaign.js: cap +
  // capG × dəqiqə). Hədd olmayanda düşmən 8 dəqiqəyə 100 bölmə yığırdı.
  const cap = S.SKM
      ? popCap(1) * [1, 1.25, 1.5][Math.max(0, DIFF.indexOf(S.D))]
      : (S.AI.cap ?? Infinity) + ((S.AI.capG || 0) * S.time) / 60,
    capd = popUsed(1) >= cap,
    saving =
      capd ||
      (!has('hq') && !S.AI.noBuild && has('factory')) ||
      (S.MAPID && S.MAPNAV && !S.AI.noBuild && !S.AI.noAttack && S.time > S.AI.navT && has('factory'));
  if (!saving && !S.AI.noTrain && has('barracks') && pl.q.barracks.length < 2) {
    const r0 = rand(),
      ty = S.SKM && pl.tier >= 2 && r0 < 0.15 ? 'sniper' : r0 < 0.6 ? 'rifle' : 'rocket';
    if (pl.credits >= U[ty].cost + reserve) {
      pl.credits -= U[ty].cost;
      pl.q.barracks.push({ type: ty, p: 0 });
    }
  }
  if (!saving && !S.AI.noTrain && has('factory') && pl.q.factory.length < 2) {
    const rr = rand(),
      // Oyunçunun havada bölməsi varsa zenit maşını da hazırlanır.
      air =
        S.SKM && pl.tier >= 2 && S.ents.some(e => !e.dead && e.team === 0 && e.cat === 'u' && U[e.type].fly),
      ty =
        S.SKM && pl.tier >= 3 && rr < 0.14
          ? rr < 0.07
            ? 'mlrs'
            : 'arty'
          : air && rr < 0.3
            ? 'aa'
            : S.SKM && rr > 0.92
              ? 'apc'
              : S.fac[1] === 'green'
                ? rr < 0.5
                  ? 'tank'
                  : rr < 0.78
                    ? 'drone'
                    : 'scout'
                : rr < 0.55
                  ? 'tank'
                  : rr < 0.85
                    ? 'flame'
                    : 'scout';
    if (pl.credits >= U[ty].cost + reserve) {
      pl.credits -= U[ty].cost;
      pl.q.factory.push({ type: ty, p: 0 });
    }
  }
  if (S.SKM && !saving && !S.AI.noTrain && pl.tier >= 2 && has('helipad') && !pl.q.helipad.length) {
    if (pl.credits >= U.heli.cost + reserve) {
      pl.credits -= U.heli.cost;
      pl.q.helipad.push({ type: 'heli', p: 0 });
    }
  }
  if (!has('hq') && !S.AI.noBuild) {
    const mc = my.find(e => e.type === 'mcv');
    if (mc) {
      if (mc.order.t === 'idle' && !deployMCV(mc)) {
        const f = my.find(e => e.cat === 'b') || mc;
        const x = f.x + (rand() - 0.5) * 260,
          y = f.y + (rand() - 0.5) * 260;
        mc.order = { t: 'move', x, y };
        pathTo(mc, x, y);
      }
    } else if (has('factory') && !pl.q.factory.some(q => q.type === 'mcv') && pl.credits >= U.mcv.cost) {
      pl.credits -= U.mcv.cost;
      pl.q.factory.unshift({ type: 'mcv', p: 0 });
    }
  }
  const army = my.filter(e => e.cat === 'u' && e.type !== 'harv' && e.type !== 'mcv'),
    home = army.filter(e => !e.raid),
    hq = my.find(e => e.type === 'hq') || my.find(e => e.cat === 'b');
  let th = S.AI.threat && S.time - S.AI.threat.t < 8 ? byId.get(S.AI.threat.id) : null;
  if (!th)
    for (const e of S.ents)
      if (!e.dead && e.team === 0 && e.cat === 'u' && dist(e, hq) < 12 * T) {
        th = e;
        break;
      }
  if (th && !th.dead)
    for (const u of home)
      if (!U[u.type].nav && (u.order.t === 'idle' || u.order.t === 'move'))
        u.order = { t: 'attack', id: th.id };
  if (!S.AI.noAttack) aiPts(my, home);
  const wv = home.filter(u => !U[u.type].nav && !u.cap);
  if (!S.AI.noAttack && S.time >= S.AI.next) {
    if (wv.length >= S.AI.wave) {
      const tg = aiTarget(hq);
      if (tg) {
        for (const u of wv) {
          u.raid = true;
          u.order = { t: 'amove', x: tg.x, y: tg.y };
          pathTo(u, tg.x, tg.y);
        }
        toast('Düşmən ordusu hücuma keçdi!', 'bad');
        Voice.say('enemy_approaching');
        sfx('alarm');
        S.AI.wave += 2;
        S.AI.next = S.time + S.D.gap;
      }
    } else S.AI.next = S.time + 12;
  }
  for (const u of army)
    if (u.raid && u.order.t === 'idle') {
      const tg = aiTarget(u);
      if (tg) {
        u.order = { t: 'amove', x: tg.x, y: tg.y };
        pathTo(u, tg.x, tg.y);
      }
    }
  if (!S.AI.noBuild && S.fac[1] === 'iron' && S.time > S.AI.mineT && pl.credits >= 400 && has('barracks')) {
    S.AI.mineT = S.time + 25;
    for (let k = 0; k < 30; k++) {
      const a = Math.PI / 4 + (rand() - 0.5) * 1.4,
        r = 6 + rand() * 7,
        tx = Math.round(hq.tx + 1 + Math.cos(a) * r),
        ty = Math.round(hq.ty + 1 + Math.sin(a) * r);
      if (canPlace(1, 'mine', tx, ty)) {
        pl.credits -= 150;
        addB(1, 'mine', tx, ty);
        break;
      }
    }
  }
  for (const b of my) if (b.cat === 'b' && b.hp < b.maxhp * 0.6 && pl.credits > 800) b.repair = true;
  if (
    !capd &&
    !S.AI.noBuild &&
    !S.AI.noAttack &&
    S.time > S.AI.navT &&
    has('factory') &&
    pl.credits >= (S.MAPID ? 1200 : 1900)
  ) {
    S.AI.navT = S.time + (S.MAPID ? 130 : 170);
    if (S.MAPID && !S.MAPNAV) S.AI.navT = 1e9;
    let sp;
    if (S.MAPID) {
      const w = hq ? nearWater(hq.tx + 1, hq.ty + 1) : null;
      S.NAV = true;
      sp = w && (nearestFree(w[0], w[1], w[0], w[1]) || (pass(w[0], w[1]) ? w : null));
      S.NAV = false;
    } else {
      S.NAV = true;
      sp = nearestFree(MW - 1, 1, MW - 1, 1) || (pass(MW - 2, 2) ? [MW - 2, 2] : null);
      S.NAV = false;
    }
    if (sp) {
      pl.credits -= S.MAPID ? 1200 : 1900;
      const tg = aiTarget({ x: sp[0] * T, y: sp[1] * T });
      for (const t of S.SKM ? ['gunboat', 'mboat', 'frigate'] : ['gunboat', 'gunboat', 'frigate']) {
        S.NAV = true;
        const q = nearestFree(sp[0], sp[1] + 1, sp[0], sp[1] + 1) || sp;
        S.NAV = false;
        const u = addU(1, t, q[0] * T + 16 + (rand() - 0.5) * 20, q[1] * T + 16 + (rand() - 0.5) * 20);
        if (S.MAPID && S.PTS.some(p => p.sea)) continue;
        u.raid = true;
        if (tg) {
          u.order = { t: 'amove', x: tg.x, y: tg.y };
          pathTo(u, tg.x, tg.y);
        }
      }
      toast(S.MAPID ? 'Düşmən donanması dənizə çıxdı!' : 'Düşmən donanması şimal-şərqdən yaxınlaşır!', 'bad');
      Voice.say('enemy_fleet');
      ping(sp[0] * T, sp[1] * T);
      sfx('alarm');
    }
  }
  if (pl.sup >= SUPT && hasB(1, 'super')) {
    const tg = superTarget(0);
    if (tg) fireSuper(1, tg.x, tg.y);
  }
}
function superTarget(team) {
  let best = null,
    bs = -1;
  for (const e of S.ents)
    if (!e.dead && e.team === team && e.cat === 'b' && e.type !== 'mine') {
      let sc = 0;
      for (const o of S.ents)
        if (!o.dead && o.team === team && o.cat === 'b' && dist(o, e) < 160)
          sc += o.type === 'factory' || o.type === 'refinery' || o.type === 'super' ? 2 : 1;
      if (sc > bs) {
        bs = sc;
        best = e;
      }
    }
  return best;
}
export function fireSuper(team, x, y) {
  S.P[team].sup = 0;
  if (S.fac[team] === 'green') {
    S.specials.push({ k: 'tor', x, y, cx: x, cy: y, t: 10, team, a: 0 });
    sfx('tornado');
  } else {
    S.specials.push({ k: 'nuke', x, y, t: 3.2, team });
    sfx('incoming');
  }
  MUS.int = 1;
  if (team === 1) {
    toast(S.fac[1] === 'green' ? 'Düşmən tornado buraxdı!' : 'Düşmən raketi gəlir!', 'bad');
    Voice.say(S.fac[1] === 'green' ? 'tornado_detected' : 'missile_launch');
    ping(x, y);
    sfx('alarm');
  } else sfx('ack');
}
export function updSpecials(dt) {
  for (const s of S.specials) {
    s.t -= dt;
    if (s.k === 'tor') {
      s.a += dt;
      s.x = s.cx + Math.cos(s.a * 0.9) * 36 + Math.sin(s.a * 2.1) * 14;
      s.y = s.cy + Math.sin(s.a * 0.7) * 36;
      for (const e of S.ents) {
        if (e.dead || e.team === s.team || e.type === 'mine') continue;
        const d = e.cat === 'b' ? edgeDist(s, e) : dist(s, e);
        if (d < 64) {
          hurt(e, (e.cat === 'b' ? 150 : 230) * dt, null);
          if (e.cat === 'u' && !e.dead && !U[e.type].fly) {
            const a = Math.atan2(e.y - s.y, e.x - s.x) + 1.2,
              nx = e.x + Math.cos(a) * 40 * dt,
              ny = e.y + Math.sin(a) * 40 * dt;
            if (passW(nx, ny)) {
              e.x = nx;
              e.y = ny;
            }
          }
        }
      }
      if (frand() < 0.8)
        S.fx.push({
          k: 'du',
          x: s.x + (frand() - 0.5) * 60,
          y: s.y + (frand() - 0.5) * 60,
          vx: (frand() - 0.5) * 60,
          vy: -30,
          l: 0.8,
          m: 0.8,
          s: 6
        });
      if (s.t <= 0) s.dead = true;
    } else if (s.k === 'nuke' && s.t <= 0) {
      s.dead = true;
      for (let i = 0; i < 14; i++)
        boom(s.x + (frand() - 0.5) * 160, s.y + (frand() - 0.5) * 160, 1.6, frand() * 0.5);
      boom(s.x, s.y, 3);
      S.scorch.push({ x: s.x, y: s.y, r: 130 });
      sfx('bigboom');
      for (const e of S.ents) {
        if (e.dead || e.team === s.team || e.type === 'mine') continue;
        const d = e.cat === 'b' ? edgeDist(s, e) : dist(s, e);
        if (d < 160) hurt(e, (e.cat === 'b' ? 1300 : 750) * (1 - d / 200), null);
      }
    }
  }
  S.specials = S.specials.filter(s => !s.dead);
}
/** Qərargah maşınının dayandığı yerdə Qərargahın tutacağı sahə və orada qurula bilib-bilməyəcəyi. */
export function deploySpot(u) {
  const tx = Math.round(u.x / T - 1.5),
    ty = Math.round(u.y / T - 1.5);
  return { tx, ty, ok: canDeploy(u, tx, ty) };
}
function canDeploy(u, tx, ty) {
  for (let y = ty; y < ty + 3; y++)
    for (let x = tx; x < tx + 3; x++) {
      if (!inb(x, y) || ter[I(x, y)] >= 2 || occ[I(x, y)] || res[I(x, y)]) return false;
    }
  for (const e of S.ents)
    if (
      e.cat === 'u' &&
      !e.dead &&
      e.team !== u.team &&
      e.x > tx * T - 6 &&
      e.x < (tx + 3) * T + 6 &&
      e.y > ty * T - 6 &&
      e.y < (ty + 3) * T + 6
    )
      return false;
  return true;
}
export function deployMCV(u) {
  const { tx, ty, ok } = deploySpot(u);
  if (!ok) return false;
  const first = !S.P[u.team].hadHQ;
  u.dead = true;
  S.dirty = true;
  byId.delete(u.id);
  S.sel = S.sel.filter(x => x !== u);
  const hq = addB(u.team, 'hq', tx, ty, true);
  if (u.team === 0) {
    S.sel = [hq]; // tikinti sərhədi dərhal görünsün
    toast(
      first
        ? 'Qərargah quruldu! Yaşıl xəttin içində tik: əvvəlcə ' + nameOf('power', 0) + ', sonra Emal zavodu.'
        : 'Qərargah yenidən quruldu!'
    );
    Voice.say(first ? 'construction_complete' : 'hq_online');
    sfx('place');
  }
  return true;
}
export function sellB(b) {
  if (b.type === 'hq' || b.vip) {
    toast(b.vip ? 'Bu turbini satmaq olmaz' : 'Qərargahı satmaq olmaz');
    sfx('err');
    return;
  }
  const v = Math.round((B[b.type].cost * 0.5 * b.hp) / b.maxhp);
  S.P[b.team].credits += v;
  b.dead = true;
  S.dirty = true;
  byId.delete(b.id);
  S.sel = S.sel.filter(x => x !== b);
  if (!B[b.type].mine)
    for (let y = 0; y < b.h; y++)
      for (let x = 0; x < b.w; x++) if (occ[I(b.tx + x, b.ty + y)] === b.id) occ[I(b.tx + x, b.ty + y)] = 0;
  recalcPower();
  S.fx.push({ k: 'tx', x: b.x, y: b.y, l: 1.4, m: 1.4, s: '+₼' + v });
  for (let i = 0; i < 4; i++)
    S.fx.push({
      k: 'sm',
      x: b.x + (frand() - 0.5) * b.w * T,
      y: b.y + (frand() - 0.5) * b.h * T,
      vx: 0,
      vy: -10,
      l: 1.2,
      m: 1.2,
      s: 8
    });
  if (b.w * b.h >= 4) {
    const f = nearestFree(b.tx, b.ty + b.h, b.tx, b.ty + b.h);
    if (f) addU(b.team, 'rifle', f[0] * T + 16, f[1] * T + 16);
  }
  sfx('cash');
}
export function aiTarget(from) {
  let b = null,
    bd = 1e9;
  if (S.AI.vipFirst)
    for (const e of S.ents)
      if (!e.dead && e.vip) {
        const d = dist(from, e);
        if (d < bd) {
          bd = d;
          b = e;
        }
      }
  if (b) return b;
  for (const e of S.ents)
    if (e.team === 0 && !e.dead && e.cat === 'b' && e.type !== 'mine') {
      const d = dist(from, e);
      if (d < bd) {
        bd = d;
        b = e;
      }
    }
  if (!b)
    for (const e of S.ents)
      if (e.team === 0 && !e.dead) {
        const d = dist(from, e);
        if (d < bd) {
          bd = d;
          b = e;
        }
      }
  return b;
}
function aiSpot(type) {
  const an = S.ents.filter(e => e.team === 1 && !e.dead && e.cat === 'b'),
    hq = an.find(e => e.type === 'hq') || an[0];
  if (!hq) return null;
  const d = B[type];
  for (let k = 0; k < 400; k++) {
    const r = 2 + k / 25,
      a = type === 'turret' ? Math.PI / 4 + (rand() - 0.5) * 1.8 : rand() * 6.283,
      tx = Math.round(hq.tx + 1 + Math.cos(a) * r * 1.3 - d.w / 2),
      ty = Math.round(hq.ty + 1 + Math.sin(a) * r - d.h / 2);
    if (canPlace(1, type, tx, ty, 1)) return [tx, ty];
  }
  return null;
}
