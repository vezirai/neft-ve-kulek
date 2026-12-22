/* Döyüş: hədəf seçimi, atəş, zərər, ölüm. */

import { B, MULT, TURRET_U, U } from './data/rules.js';
import { frand, rand } from './rng.js';
import * as Voice from './voice.js';
import { cos, hypot, sin } from './dmath.js';
import { S } from './state.js';
import { I, T, armOf, byId, canHit, col, dist, occ, wpnOf } from './core.js';
import { recalcPower } from './entities.js';
import { disembark } from './units.js';
import { toast } from './ui.js';
import { MUS, OPT, sfx } from './audio.js';

export function edgeDist(a, b) {
  if (b.cat === 'b') {
    const dx = Math.max(Math.abs(a.x - b.x) - (b.w * T) / 2, 0),
      dy = Math.max(Math.abs(a.y - b.y) - (b.h * T) / 2, 0);
    return hypot(dx, dy);
  }
  return Math.max(0, dist(a, b) - b.r * 0.5);
}
const aaFirst = s => {
  const w = (s.cat === 'u' ? U[s.type] : B[s.type]).wpn;
  return w === 'flak' || w === 'sam';
};
/** Ən yaxın hədəf; armed: yalnız silahlı düşmənlər. */
export function findEnemy(s, r, armed) {
  let best = null,
    bd = 1e9;
  for (const e of S.ents) {
    if (e.dead || e.team === s.team || e.type === 'mine' || !canHit(s, e)) continue;
    if (armed && !wpnOf(e)) continue;
    let d = edgeDist(s, e);
    if (d > r) continue;
    if (e.cat === 'b') d += r * 0.6;
    if (e.type === 'harv') d += r * 0.3;
    // Zenit silahı əvvəlcə havadakı hədəfi seçir (yer hədəfini yalnız hava boşdursa vurur).
    if (aaFirst(s) && armOf(e) !== 'air') d += r * 2;
    if (d < bd) {
      bd = d;
      best = e;
    }
  }
  return best;
}
export function fire(s, tg) {
  const d = s.cat === 'u' ? U[s.type] : B[s.type],
    pl = S.P[s.team];
  s.cool = d.rof * (s.cat === 'b' && pl.use > pl.pow ? 2 : 1) * (0.9 + rand() * 0.2);
  const turr = TURRET_U.has(s.type) || s.cat === 'b',
    a = turr ? s.ta : s.a,
    ml =
      {
        arty: 27,
        sniper: 12,
        tank: 16,
        heavy: 20,
        flame: 14,
        turret: 18,
        laser: 12,
        scout: 9,
        drone: 6,
        frigate: 20,
        gunboat: 12,
        aa: 12,
        mlrs: 10,
        apc: 8,
        heli: 14,
        mboat: 10,
        sam: 10,
        bunker: 10
      }[s.type] || 8,
    mx = s.x + cos(a) * ml,
    my = s.y + sin(a) * ml;
  const dmg = d.dmg * (1 + (s.rank || 0) * 0.25) * (s.lvm || 1) * MULT[d.wpn][armOf(tg)];
  if (d.salvo) {
    // Raket yaylımı: hədəfin ətrafına səpələnir, özünü yönəltmir, hər raket ətrafa da zərər verir.
    for (let i = 0; i < d.salvo; i++) {
      const sx = tg.x + (rand() - 0.5) * 56,
        sy = tg.y + (rand() - 0.5) * 56;
      S.proj.push({
        k: 'rocket',
        x: mx + (frand() - 0.5) * 6,
        y: my + (frand() - 0.5) * 6,
        tx: sx,
        ty: sy,
        id: tg.id,
        sp: 230,
        dmg,
        src: s.id,
        a,
        spl: d.dmg * (s.lvm || 1),
        free: true,
        dl: i * 0.12,
        tm: s.team
      });
    }
    sfx('rocket', s.x, s.y);
    return;
  }
  if (d.wpn === 'bullet' || d.wpn === 'flak') {
    S.fx.push({
      k: 'tr',
      x: mx,
      y: my,
      x2: tg.x + (frand() - 0.5) * 8,
      y2: tg.y + (frand() - 0.5) * 8,
      l: 0.07,
      m: 0.07,
      c: s.fxc
    });
    S.fx.push({ k: 'mz', x: mx, y: my, l: 0.05, m: 0.05, s: 3, c: s.fxc });
    hurt(tg, dmg, s);
    sfx('shot', s.x, s.y);
  } else if (d.wpn === 'laser') {
    S.fx.push({ k: 'lz', x: mx, y: my, x2: tg.x, y2: tg.y, l: 0.14, m: 0.14, c: col(s.team).l });
    hurt(tg, dmg, s);
    sfx('laser', s.x, s.y);
  } else if (d.wpn === 'fire') {
    for (let i = 0; i < 5; i++) {
      const k = 0.2 + frand() * 0.8;
      S.fx.push({
        k: 'fi',
        x: mx + (tg.x - mx) * k,
        y: my + (tg.y - my) * k,
        vx: (frand() - 0.5) * 24,
        vy: (frand() - 0.5) * 24,
        l: 0.35,
        m: 0.7,
        s: 3 + frand() * 4
      });
    }
    hurt(tg, dmg, s);
    for (const o of S.ents)
      if (
        !o.dead &&
        o !== tg &&
        o.team !== s.team &&
        o.cat === 'u' &&
        !U[o.type].fly &&
        hypot(o.x - tg.x, o.y - tg.y) < 24
      )
        hurt(o, dmg * 0.5, s);
    sfx('flame', s.x, s.y);
  } else {
    S.proj.push({
      k: d.wpn === 'sam' ? 'rocket' : d.wpn,
      x: mx,
      y: my,
      tx: tg.x,
      ty: tg.y,
      id: tg.id,
      sp: d.wpn === 'shell' ? (s.type === 'arty' ? 300 : 440) : d.wpn === 'sam' ? 380 : 250,
      dmg,
      src: s.id,
      a,
      spl: s.type === 'arty' ? d.dmg * (s.lvm || 1) : 0,
      tm: s.team,
      c: s.fxc
    });
    S.fx.push({ k: 'mz', x: mx, y: my, l: 0.08, m: 0.08, s: d.wpn === 'shell' ? 6 : 4, c: s.fxc });
    sfx(d.wpn === 'shell' ? 'cannon' : 'rocket', s.x, s.y);
  }
}
export function hurt(tg, dmg, src) {
  if (tg.dead) return;
  tg.hp -= dmg;
  tg.hitT = S.time;
  if (tg.team === S.me || (src && src.team === S.me)) MUS.int = Math.min(1, MUS.int + 0.025);
  if (tg.team === S.me) {
    if (tg.cat === 'b' && S.time - S.alertT > 12) {
      S.alertT = S.time;
      toast('Bazamız hücum altındadır!', 'bad');
      Voice.say('base_under_attack');
      ping(tg.x, tg.y);
      sfx('alarm');
    } else if (tg.type === 'harv' && S.time - S.harvAlertT > 15) {
      S.harvAlertT = S.time;
      toast('Toplayıcımız hücum altındadır!', 'bad');
      Voice.say('harvester_under_attack');
      ping(tg.x, tg.y);
    }
  }
  if (
    src &&
    !src.dead &&
    tg.cat === 'u' &&
    tg.type !== 'harv' &&
    (tg.order.t === 'idle' || (tg.order.t === 'attack' && tg.order.guard && !byId.get(tg.order.id)))
  )
    tg.order = { t: 'attack', id: src.id, guard: true };
  if (tg.team === 1 && src && !src.dead) S.AI.threat = { id: src.id, t: S.time };
  if (tg.hp <= 0) kill(tg, src);
}
export function boom(x, y, s0 = 1, w = 0) {
  const s = s0 * (OPT.fxq ? 1 : 0.55);
  S.fx.push({ k: 'fl', x, y, l: 0.35, m: 0.35, s: 26 * s, w });
  for (let i = 0; i < 8 * s + 3; i++) {
    const a = frand() * 6.28,
      v = (20 + frand() * 60) * s;
    S.fx.push({
      k: 'fi',
      x,
      y,
      vx: cos(a) * v,
      vy: sin(a) * v,
      l: 0.4 + frand() * 0.3,
      m: 0.7,
      s: (3 + frand() * 4) * s,
      w
    });
  }
  for (let i = 0; i < 5 * s + 2; i++) {
    const a = frand() * 6.28,
      v = (8 + frand() * 25) * s;
    S.fx.push({
      k: 'sm',
      x,
      y,
      vx: cos(a) * v,
      vy: sin(a) * v - 8,
      l: 1 + frand(),
      m: 2,
      s: (5 + frand() * 6) * s,
      w: w + 0.1
    });
  }
}
export function kill(e, src) {
  e.dead = true;
  S.dirty = true;
  byId.delete(e.id);
  S.sel = S.sel.filter(s => s !== e);
  if (src && !src.dead && src.cat === 'u' && src.team !== e.team) {
    src.kills++;
    const nr = src.kills >= 7 ? 2 : src.kills >= 3 ? 1 : 0;
    if (nr > src.rank) {
      src.rank = nr;
      src.maxhp = Math.round(src.base * (1 + nr * 0.25));
      src.hp = src.maxhp;
      S.fx.push({ k: 'tx', x: src.x, y: src.y - 18, l: 1.4, m: 1.4, s: nr === 2 ? 'Elit!' : 'Veteran!' });
      if (src.team === S.me && S.time - S.vetT > 4) {
        S.vetT = S.time;
        toast(U[src.type].n + ' rütbə qazandı: ' + (nr === 2 ? 'elit' : 'veteran'));
        Voice.say('unit_promoted');
      }
    }
  }
  if (e.cat === 'b') {
    for (let y = 0; y < e.h; y++)
      for (let x = 0; x < e.w; x++) if (occ[I(e.tx + x, e.ty + y)] === e.id) occ[I(e.tx + x, e.ty + y)] = 0;
    for (let i = 0; i < e.w * e.h + 2; i++)
      boom(e.tx * T + frand() * e.w * T, e.ty * T + frand() * e.h * T, 1.3, i * 0.12);
    S.scorch.push({ x: e.x, y: e.y, r: Math.max(e.w, e.h) * T * 0.7 });
    recalcPower();
    sfx('bigboom', e.x, e.y);
  } else {
    const veh = U[e.type].arm === 'veh';
    boom(e.x, e.y, veh ? 1.2 : 0.45);
    if (veh) S.scorch.push({ x: e.x, y: e.y, r: 16 });
    sfx(veh ? 'boom' : 'shot', e.x, e.y);
  }
  if (e.type === 'hq' && e.team === S.me && !S.over)
    toast('Qərargah dağıldı! Texnika zavodunda Səyyar qərargah hazırla və yenidən qur.', 'bad');
  if (e.type === 'harv' && e.cargo > 0) {
    const w = src && src.team !== e.team ? src.team : 1 - e.team,
      v = Math.round(e.cargo / 2);
    S.P[w].credits += v;
    if (w === S.me) {
      S.fx.push({ k: 'tx', x: e.x, y: e.y - 16, l: 1.6, m: 1.6, s: '+₼' + v });
      toast('Düşmən toplayıcısından ₼' + v + ' qənimət!');
      sfx('cash');
    }
  }
  if (e.pass && e.pass.length) {
    // Nəqliyyat partlayanda sərnişinlər yaralı çıxır; quru yoxdursa (dənizdə) onunla birlikdə məhv olur.
    const ps = e.pass;
    for (const p of ps) p.hp = Math.max(1, p.hp * 0.5);
    if (!disembark(e)) {
      e.pass = [];
      for (const p of ps) {
        p.x = e.x;
        p.y = e.y;
        kill(p, src);
      }
    }
  }
  if (e.team === S.me) {
    S.stats.lost++;
    if (S.running && !S.over && e.type !== 'mine')
      Voice.say(e.type === 'hq' ? 'hq_destroyed' : e.cat === 'b' ? 'structure_lost' : 'unit_lost');
  } else S.stats.killed++;
  if (S.scorch.length > 80) S.scorch.shift();
}
export function ping(x, y) {
  S.pings.push({ x, y, t: S.time });
}
