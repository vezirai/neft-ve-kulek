/* Oyun dövrü, missiyalar, matçın qurulması və xarici API. */

import { B, DEF_FIELDS, DIFF, FAC, LIST, SUPT, TUPT, U, UT } from './data/rules.js';
import * as Voice from './voice.js';
import { frand, rand, seed as seedRand } from './rng.js';
import { IRON, MISSIONS } from './data/campaign.js';
import { hypot, sin } from './dmath.js';
import { S } from './state.js';
import { victoryHTML } from './victory.js';
import {
  $,
  CAP,
  I,
  MH,
  MW,
  N,
  ROM,
  STEP,
  T,
  byId,
  cam,
  ctx,
  cv,
  expl,
  fmt,
  hqInc,
  human,
  inb,
  keys,
  nameOf,
  occ,
  pass,
  popCap,
  popOf,
  res,
  res0,
  ter,
  vis
} from './core.js';
import { carve, genMap, reach, renderTerrain, tidyRocks } from './map.js';
import { MAPS, deco, genNamed, mapPreview } from './named-maps.js';
import { updPts } from './points.js';
import { MODES, modeCheck, modeObjs, modeSetup, modeTick, netCheck, netReason } from './modes.js';
import { TUT, tutEnd, tutNext, tutStart, tutTick } from './tutorial.js';
import { addB, addU, dock, hasB, mkPlayer, nearestFree } from './entities.js';
import { pathTo } from './pathfinding.js';
import { boom, hurt, kill, ping } from './combat.js';
import { nearestOwn, separate, updProj, updTurret, updUnit } from './units.js';
import { updProd } from './production.js';
import { issue } from './cmd.js';
import { Net, simHash } from './net.js';
import { aiInit, aiTarget, aiThink, deployMCV, fireSuper, sellB, updSpecials } from './ai.js';
import { computeVis, seen } from './vision.js';
import { drawUnit, render, renderMini, updFx } from './draw.js';
import { DESC, buildUI, drawIcon, onBtn, placeCtx, refreshUI, toast } from './ui.js';
import { initGroups, renderGroups, resetGroups } from './groups.js';
import { center, clampCam, click, g } from './input.js';
import { radial, stamp } from './glow.js';
import { MUS, OPT, ac, audioInit, musG, nb, sfx, sfxG, voG } from './audio.js';

import {
  drawModelView,
  loadSprites,
  spriteOpts,
  spriteScale,
  spriteSize,
  spriteStatus,
  wantSprite
} from './sprites.js';
import { SKINS, SKIN_PRICE } from './data/skins.js';

const HEAL_R = 7 * T, // Qərargahın sağaltma radiusu (px)
  HEAL_RATE = 0.05; // saniyədə canın 5%-i

function update(dt) {
  S.time += dt;
  for (const pl of S.P) {
    updProd(pl, dt);
    const sb = S.ents.find(e => !e.dead && e.team === pl.team && e.type === 'super' && e.bt >= 1);
    if (sb) {
      if (pl.sup < SUPT) pl.sup += dt * (pl.use > pl.pow ? 0.5 : 1) * (human(pl.team) ? 1 : S.AI.spd);
      if (pl.team === S.me && pl.sup >= SUPT && !pl.ann) {
        pl.ann = true;
        toast(nameOf('super', S.me) + ' hazırdır! Yuxarı sağdakı düyməyə bas.');
        Voice.say('superweapon_ready');
        sfx('ready');
      }
      if (pl.team !== S.me && pl.sup >= SUPT - 30 && !pl.warn) {
        pl.warn = true;
        toast('Düşmənin super silahı 30 saniyəyə hazır olacaq!', 'bad');
        Voice.say('enemy_launch_30');
        sfx('alarm');
        ping(sb.x, sb.y);
      }
    } else pl.sup = 0;
    if (pl.sup < SUPT - 30) {
      pl.ann = false;
      pl.warn = false;
    }
  }
  S.smT -= dt;
  const puff = S.smT <= 0;
  if (puff) S.smT = 0.15;
  // Qərargahın yanında (HEAL_R) bölmələrin canı yavaş-yavaş dolur, son 3 saniyədə zərbə almayıbsa.
  const hqs = S.ents.filter(e => !e.dead && e.type === 'hq' && e.bt >= 1);
  for (const e of S.ents) {
    if (e.dead) continue;
    if (e.cat === 'u') {
      updUnit(e, dt);
      if (!e.dead && e.hp < e.maxhp && S.time - (e.hitT ?? -99) > 3)
        for (const h of hqs)
          if (h.team === e.team && hypot(e.x - h.x, e.y - h.y) < HEAL_R) {
            e.hp = Math.min(e.maxhp, e.hp + e.maxhp * HEAL_RATE * dt);
            if (puff && frand() < 0.25)
              S.fx.push({ k: 'tx', x: e.x, y: e.y - 14, l: 0.7, m: 0.7, s: '+', c: '#6dffa8' });
            break;
          }
    } else {
      if (e.bt < 1) {
        // Köçürülən bina yavaş qalxır (rbT saniyə), yeni tikilən isə dərhal.
        e.bt = Math.min(1, e.bt + dt * (e.rbT ? 1 / e.rbT : 1.2));
        if (e.bt >= 1 && e.rbT) {
          e.rbT = 0;
          if (e.team === S.me) {
            toast(nameOf(e.type, S.me) + ' yeni yerində işə düşdü');
            sfx('place');
          }
        }
      }
      if (B[e.type].wpn && e.bt >= 1) updTurret(e, dt);
      if (e.type === 'mine' && e.bt >= 1) {
        for (const o of S.ents)
          if (
            !o.dead &&
            o.team !== e.team &&
            o.cat === 'u' &&
            !U[o.type].fly &&
            hypot(o.x - e.x, o.y - e.y) < 18
          ) {
            for (const q of S.ents)
              if (
                !q.dead &&
                q.team !== e.team &&
                q.cat === 'u' &&
                !U[q.type].fly &&
                hypot(q.x - e.x, q.y - e.y) < 46
              )
                hurt(q, 240, null);
            kill(e);
            boom(e.x, e.y, 1.4);
            if (o.team === S.me) toast('Mina partladı!', 'bad');
            break;
          }
      }
      if (e.repair && !e.dead) {
        if (e.hp >= e.maxhp) e.repair = false;
        else {
          const add = e.maxhp * (S.time - (e.hitT ?? -99) < 3 ? 0.012 : 0.035) * dt,
            cst = ((B[e.type].cost || 1500) * 0.3 * add) / e.maxhp;
          if (S.P[e.team].credits >= cst) {
            S.P[e.team].credits -= cst;
            e.hp = Math.min(e.maxhp, e.hp + add);
            if (frand() < 0.1)
              S.fx.push({
                k: 'mz',
                x: e.tx * T + frand() * e.w * T,
                y: e.ty * T + frand() * e.h * T,
                l: 0.12,
                m: 0.12,
                s: 2.5
              });
          } else e.repair = false;
        }
      }
      if (puff && e.hp < e.maxhp * 0.5 && frand() < 0.5)
        S.fx.push({
          k: 'sm',
          x: e.tx * T + frand() * e.w * T,
          y: e.ty * T + frand() * e.h * T,
          vx: 0,
          vy: -8,
          l: 1.5,
          m: 1.5,
          s: 5
        });
      if (puff && e.hp < e.maxhp * 0.25 && frand() < 0.4)
        S.fx.push({
          k: 'fi',
          x: e.tx * T + frand() * e.w * T,
          y: e.ty * T + frand() * e.h * T,
          vx: 0,
          vy: -12,
          l: 0.5,
          m: 0.7,
          s: 4
        });
      if (puff && e.type === 'power' && S.fac[e.team] === 'iron' && frand() < 0.5)
        S.fx.push({ k: 'sm', x: e.tx * T + 46, y: e.ty * T + 12, vx: 4, vy: -14, l: 2, m: 2, s: 4 });
    }
  }
  for (const pl of S.P)
    if (hasB(pl.team, 'hq')) pl.credits += hqInc(pl.team) * dt * (human(pl.team) ? 1 : S.AI.inc);
  if (S.SKM) {
    if (!human(1)) {
      const a = S.P[1],
        at = 1 + (S.time > S.D.first + 30) + (S.time > S.D.first + 330);
      if (at > a.tier) a.tier = at;
    }
    for (const p of S.P) if (human(p.team)) updTier(p, dt);
  }
  if (S.PTS.length) updPts(dt);
  if (S.WV) modeTick();
  S.ecoT -= dt;
  if (S.ecoT <= 0) {
    S.ecoT = 1;
    for (const pl of S.P) {
      const hv = S.ents.some(e => !e.dead && e.team === pl.team && e.type === 'harv'),
        rf = nearestOwn({ team: pl.team, x: S.PB[0] * T, y: S.PB[1] * T }, 'refinery');
      if (!hv && rf && !pl.q.factory.some(q => q.type === 'harv')) {
        if (pl.noH === 0 && pl.team === S.me)
          toast('Toplayıcı qalmadı. 20 saniyəyə ehtiyat toplayıcı gələcək.', 'bad');
        if (++pl.noH >= 20) {
          pl.noH = 0;
          const dk = dock(rf),
            h = addU(pl.team, 'harv', dk[0], dk[1]);
          h.order = { t: 'harvest' };
          h.hs = 'seek';
          if (pl.team === S.me) {
            toast('Ehtiyat toplayıcı gəldi.');
            sfx('ready');
          }
        }
      } else pl.noH = 0;
    }
  }
  MUS.int = Math.max(0.1, MUS.int - dt * 0.012);
  separate();
  updProj(dt);
  updSpecials(dt);
  updFx(dt);
  if (S.dirty) {
    S.ents = S.ents.filter(e => !e.dead);
    S.dirty = false;
  }
  S.visT -= dt;
  if (S.visT <= 0) {
    S.visT = 0.2;
    computeVis();
  }
  S.aiT -= dt;
  if (S.aiT <= 0) {
    S.aiT = 1;
    if (!S.NET) aiThink();
  }
  S.endT -= dt;
  if (S.endT <= 0) {
    S.endT = 1;
    checkEnd();
  }
}
/** Qərargahın səviyyəsinin yüksəlməsi (insan oyunçu). */
function updTier(p, dt) {
  if (!p.tup) return;
  const mine = p.team === S.me;
  if (!hasB(p.team, 'hq')) {
    p.credits += p.tup.c;
    p.tup = null;
    if (mine) toast('Qərargah itdi: yüksəltmə ləğv edildi.', 'bad');
    return;
  }
  p.tup.p += (dt / TUPT[p.tier]) * (p.use > p.pow ? 0.5 : 1);
  if (p.tup.p < 1) return;
  p.tup = null;
  p.tier++;
  if (!mine) return;
  sfx('ready');
  Voice.say('upgrade_complete');
  toast(
    'Qərargah ' +
      ROM[p.tier] +
      ' səviyyəsinə yüksəldi! Yeni bölmələr, +gəlir, ordu limiti ' +
      popCap(p.team) +
      '.'
  );
  const h = S.ents.find(e => !e.dead && e.team === p.team && e.type === 'hq');
  if (h) S.fx.push({ k: 'tx', x: h.x, y: h.y - 30, l: 2, m: 2, s: 'Səviyyə ' + ROM[p.tier] });
}
function checkEnd() {
  if (S.over) return;
  if (S.NET) {
    if (S.MODE !== 'pts') renderObjs();
    return netCheck();
  }
  const pb = S.ents.some(e => !e.dead && e.team === 0 && e.cat === 'b' && e.type !== 'mine'),
    pu = S.ents.some(e => !e.dead && e.team === 0 && e.cat === 'u' && e.type !== 'harv'),
    eb = S.ents.some(e => !e.dead && e.team === 1 && e.cat === 'b' && e.type !== 'mine');
  if (S.MS) {
    if (!pb && !pu) return endGame(false, 'Bütün qüvvələrimiz məhv edildi.');
    return missionTick();
  }
  if (S.SKM && S.MODE !== 'pts') renderObjs();
  if (S.SKM && modeCheck(pb, pu, eb)) return;
  if (!eb) endGame(true);
  else if (!pb && !pu) endGame(false);
}
S.wasTut = false;
let lastMap = null,
  nextMode = 'pts'; // Sərbəst döyüşün rejimi (modes.js); "Yenidən oyna" eyni rejimlə başlayır
const pickMode = m => {
  if (m !== undefined) nextMode = MODES[m] ? m : 'pts';
};
/** Onlayn döyüşün sonu; winner: 0/1, heç-heçədə -1. Hər iki telefonda eyni addımda çağırılır. */
export function endNet(winner, why) {
  if (S.over || !S.NET) return;
  S.NET.finish(winner);
  endGame(winner === S.me, netReason(winner, why));
}
/** Onlayn döyüş nəticəsiz dayandı (server bağlandı, vəziyyət fərqləndi). */
function abortNet(reason) {
  if (S.over || !S.NET) return;
  S.NET.winner = -1;
  endGame(false, reason);
}
export function endGame(win, reason) {
  if (S.over) return;
  const net = S.NET,
    draw = !!net && net.winner < 0;
  S.wasTut = !!TUT || (S.wasTut && false);
  if (TUT) tutEnd(false);
  S.over = true;
  Voice.say(win ? 'mission_accomplished' : 'mission_failed');
  let rwH = '';
  if (S.SKM && !net && !S.wasTut && api.onResult) {
    try {
      rwH =
        api.onResult({
          win,
          diff: DIFF.indexOf(S.D),
          time: S.time,
          killed: S.stats.killed,
          lost: S.stats.lost,
          built: S.stats.built,
          map: S.MAPID || 'custom',
          mode: S.MODE
        }) || '';
    } catch (e) {
      console.error(e);
    }
  }
  S.placing = null;
  S.targeting = false;
  sfx(win ? 'ready' : 'bigboom');
  if (S.MS && win) {
    const first = saveCamp(S.MS.i, S.MS.side);
    if (api.onMission)
      try {
        rwH = api.onMission({ win, first, i: S.MS.i, side: S.MS.side }) || '';
      } catch (e) {
        console.error(e);
      }
  }
  wxStop();
  setTimeout(() => {
    const s = $('endScr');
    const btns = S.MS
      ? win
        ? (S.MS.i < S.MS.list.length - 1
            ? '<button class="pri" data-a="next">Növbəti missiya</button>'
            : '') + '<button class="sec" data-a="camp">Kampaniya xəritəsi</button>'
        : '<button class="pri" data-a="again">Yenidən cəhd et</button><button class="sec" data-a="camp">Kampaniya xəritəsi</button>'
      : net
        ? '<button class="pri" data-a="room">Otağa qayıt</button><button class="sec" data-a="menu">Əsas menyu</button>'
        : '<button class="pri" data-a="again">Yenidən oyna</button><button class="sec" data-a="menu">Əsas menyu</button>';
    // Qələbə: tam ekran səhnə (victory.js); məğlubiyyət və təlim: adi kart.
    const vic = win && !S.wasTut;
    s.classList.toggle('vicScr', vic);
    if (vic)
      s.innerHTML = victoryHTML({
        badge: S.META && S.META.badge,
        fac: S.fac[S.me],
        eyebrow: S.MS
          ? 'MİSSİYA ' + (S.MS.i + 1) + ' · ' + S.MS.cfg.name.toUpperCase()
          : net
            ? 'DOSTLUQ DÖYÜŞÜ · RƏQİB: ' + net.names[1 - S.me].toLocaleUpperCase('az')
            : 'BU GÜN TARİX SƏNİN ADINI YAZIR',
        stats: [
          ['Vaxt', fmt(S.time)],
          ['Hazırlanan', S.stats.built],
          ['Məhv edilən', S.stats.killed],
          ['İtki', S.stats.lost]
        ],
        extra: rwH,
        btns
      });
    else
      s.innerHTML = `<div class="card"><h2></h2><p class="lead"></p><dl class="stt"><div><dt>Vaxt</dt><dd>${fmt(S.time)}</dd></div><div><dt>Hazırlanan birlik</dt><dd>${S.stats.built}</dd></div><div><dt>Məhv edilən düşmən</dt><dd>${S.stats.killed}</dd></div><div><dt>İtki</dt><dd>${S.stats.lost}</dd></div></dl>${rwH}${btns}</div>`;
    const h2 = s.querySelector('.card h2');
    if (h2)
      h2.textContent = S.wasTut
        ? win
          ? 'Təlim tamamlandı!'
          : 'Yenidən cəhd et'
        : S.MS
          ? win
            ? 'Missiya tamamlandı!'
            : 'Missiya uğursuz'
          : win
            ? 'Qələbə!'
            : draw
              ? 'Heç kim qalib deyil'
              : 'Məğlubiyyət';
    s.querySelector('.lead, .vlead').textContent = S.MS
      ? win
        ? S.MS.cfg.win + (S.MS.i === S.MS.list.length - 1 ? ' Kampaniya bitdi, təbriklər, komandir!' : '')
        : reason || 'Bazamız düşdü.'
      : net
        ? reason
        : win
          ? reason ||
            (S.fac[0] === 'green'
              ? 'Dəmir Birliyin bazası dağıdıldı. Xəzər sahili azaddır.'
              : 'Yaşıl Cəbhənin bazası dağıdıldı. Xəzərin nefti bizimdir.')
          : (reason ? reason + ' ' : 'Bazamız düşdü. ') + 'Amma müharibə hələ bitməyib.';
    if (S.wasTut && win)
      s.querySelector('.lead').textContent =
        'Əla iş, komandir! Artıq nöqtə tutmağı, baza qurmağı, ordu hazırlamağı və hücumu bilirsən. İndi Sərbəst döyüşdə və ya Kampaniyada özünü sına.';
    s.hidden = false;
  }, 1600);
}
/** Missiyanı keçilmiş kimi yazır; ilk dəfədirsə true qaytarır (mükafat üçün). */
function saveCamp(i, side) {
  const key = side === 'iron' ? 'neft-camp-iron' : 'neft-camp';
  try {
    const c = JSON.parse(localStorage.getItem(key) || '{}');
    const first = !(c.done || []).includes(i);
    c.done = [...new Set([...(c.done || []), i])];
    localStorage.setItem(key, JSON.stringify(c));
    return first;
  } catch (e) {
    return false;
  }
}
function evalObj(o) {
  switch (o.t) {
    case 'build':
      return hasB(0, o.type);
    case 'army':
      return S.ents.filter(e => !e.dead && e.team === 0 && e.cat === 'u' && e.type !== 'harv').length >= o.n;
    case 'destroy':
      return !S.ents.some(e => !e.dead && e.team === 1 && e.cat === 'b' && e.type !== 'mine');
    case 'destroyType':
      return !S.ents.some(e => !e.dead && e.team === 1 && e.type === o.type);
    case 'survive':
      return S.time >= o.s;
    case 'have':
      return S.ents.filter(e => !e.dead && e.team === 0 && e.type === o.type).length >= o.n;
  }
  return false;
}
function missionTick() {
  const c = S.MS.cfg;
  let all = true;
  for (let i = 0; i < S.MS.objs.length; i++) {
    const o = S.MS.objs[i];
    if (o.t === 'protect') {
      const alive = o.type === 'vip' ? S.ents.filter(e => !e.dead && e.vip).length : hasB(0, o.type) ? 1 : 0;
      o.cur = alive;
      if (alive < (o.min || 1)) return endGame(false, o.failTxt);
      continue;
    }
    if (o.done) continue;
    if (c.seq && S.MS.objs.slice(0, i).some(q => q.t !== 'protect' && !q.done)) {
      all = false;
      continue;
    }
    if (evalObj(o)) {
      o.done = true;
      sfx('ready');
      toast('Tapşırıq yerinə yetirildi: ' + o.txt);
      Voice.say('objective_complete');
      const nx = S.MS.objs.find(q => !q.done && q.t !== 'protect'),
        ref = S.MS;
      if (nx && nx.hint && OPT.hints)
        setTimeout(() => {
          if (!S.over && S.MS === ref) toast(nx.hint);
        }, 1800);
    } else all = false;
  }
  if (c.limit && S.time > c.limit && !all)
    return endGame(false, 'Vaxt bitdi. Düşmən emal zavodlarını qorudu.');
  if (c.waves && S.time >= S.MS.nextWave) {
    spawnWave(S.MS.wave++);
    S.MS.nextWave = S.time + c.waves.every;
  }
  for (const r of S.MS.reinf)
    if (!r.done && S.time >= r.t) {
      r.done = true;
      const sp = [Math.min(MW - 2, S.PB[0] + 4), MH - 2];
      for (const [t, n] of r.u)
        for (let k = 0; k < n; k++) spawnNear(0, t, sp[0] + (rand() - 0.5) * 4, sp[1] - rand() * 2);
      toast('Əlavə qüvvələr gəldi!');
      Voice.say('reinforcements');
      ping(sp[0] * T, sp[1] * T);
      sfx('ready');
    }
  for (const u of S.ents)
    if (!u.dead && u.team === 1 && u.raid && u.order.t === 'idle') {
      const tg = aiTarget(u);
      if (tg) {
        u.order = { t: 'amove', x: tg.x, y: tg.y };
        pathTo(u, tg.x, tg.y);
      }
    }
  if (all) return endGame(true);
  renderObjs();
}
export const small = () => innerWidth < 760 || innerHeight < 520;
function renderObjs() {
  const el = $('objs');
  if (!S.MS) {
    // Sərbəst döyüşün rejimi (dalğalar, neft yarışı və s.) öz tapşırıqlarını göstərir.
    const h = S.SKM ? modeObjs() : '';
    el.hidden = !h;
    if (h) {
      el.classList.toggle('sm', small());
      el.innerHTML = h;
    }
    return;
  }
  el.hidden = false;
  const c = S.MS.cfg;
  let h = '';
  if (S.MS.objOpen === undefined) S.MS.objOpen = !small();
  const sm = !S.MS.objOpen;
  const nDone = S.MS.objs.filter(o => o.done).length,
    nAll = S.MS.objs.filter(o => o.t !== 'protect').length;
  if (c.limit) h += `<div class="ot">Qalan vaxt: <b>${fmt(Math.max(0, c.limit - S.time))}</b></div>`;
  const cur = S.MS.objs.find(o => !o.done && o.t !== 'protect');
  S.MS.objs.forEach((o, i) => {
    if (sm && o !== cur && !(o.t === 'protect')) return;
    const lock = c.seq && S.MS.objs.slice(0, i).some(q => q.t !== 'protect' && !q.done);
    let extra = '';
    if (o.t === 'survive' && !o.done) extra = ' · ' + fmt(Math.max(0, o.s - S.time));
    if (o.t === 'protect' && o.type === 'vip') extra = ` · ${o.cur ?? 3}/3`;
    h += `<div class="ob ${o.done ? 'done' : ''} ${lock ? 'lock' : ''} ${o.t === 'protect' ? 'pro' : ''}"><i></i><span>${o.txt}${extra}</span></div>`;
  });
  el.classList.toggle('sm', small());
  el.innerHTML =
    '<div class="oh">Tapşırıqlar ' + nDone + '/' + nAll + (S.MS.objOpen ? ' ▴' : ' ▾') + '</div>' + h;
}
$('objs').addEventListener('click', () => {
  if (S.MS) {
    S.MS.objOpen = !S.MS.objOpen;
    renderObjs();
  }
});
export function spawnNear(team, type, tx, ty) {
  tx = Math.max(1, Math.min(MW - 2, Math.round(tx)));
  ty = Math.max(1, Math.min(MH - 2, Math.round(ty)));
  const p = pass(tx, ty) ? [tx, ty] : nearestFree(tx, ty, tx, ty) || [tx, ty];
  return addU(team, type, p[0] * T + 16 + (rand() - 0.5) * 10, p[1] * T + 16 + (rand() - 0.5) * 10);
}
function forceB(team, type, tx, ty) {
  const d = B[type];
  for (let r = 0; r < 8; r++)
    for (let y = ty - r; y <= ty + r; y++)
      for (let x = tx - r; x <= tx + r; x++) {
        if (Math.max(Math.abs(x - tx), Math.abs(y - ty)) !== r) continue;
        let ok = true;
        for (let yy = y - (team === 1 && type !== 'turret' ? 1 : 0); yy < y + d.h && ok; yy++)
          for (let xx = x; xx < x + d.w; xx++) {
            if (!inb(xx, yy) || ter[I(xx, yy)] >= 2 || occ[I(xx, yy)] || res[I(xx, yy)]) {
              ok = false;
              break;
            }
          }
        if (ok) return addB(team, type, x, y);
      }
  return null;
}
function spawnWave(n) {
  const W = S.MS.cfg.waves,
    k = W.base + Math.floor(n * W.grow),
    from = W.from[n % W.from.length],
    tg = aiTarget({ x: from[0] * T, y: from[1] * T });
  for (let i = 0; i < k; i++) {
    const ty = W.types[Math.floor(rand() * Math.min(W.types.length, 2 + n))];
    const u = spawnNear(1, ty, from[0] + (rand() - 0.5) * 4, from[1] + (rand() - 0.5) * 4);
    u.raid = true;
    if (tg) {
      u.order = { t: 'amove', x: tg.x, y: tg.y };
      pathTo(u, tg.x, tg.y);
    }
  }
  toast('Düşmən dalğası yaxınlaşır! (' + (n + 1) + ')', 'bad');
  Voice.say('enemy_approaching');
  ping(from[0] * T, from[1] * T);
  sfx('alarm');
}
function startCine(M) {
  const ef = S.MS.cfg.ebld.length
    ? { x: (S.EB[0] + 3) * T, y: (S.EB[1] + 3) * T }
    : { x: (S.MS.cfg.waves.from[0][0] + 6) * T, y: (S.MS.cfg.waves.from[0][1] + 6) * T };
  S.cine = { t: 0, dur: 7, from: ef, to: { x: (S.PB[0] + 1) * T, y: (S.PB[1] + 1) * T }, lines: M.brief };
  const c = $('cine');
  c.hidden = false;
  c.querySelector('.cn').textContent =
    (S.MS.side === 'iron' ? 'Dəmir Birlik · ' : '') + 'Missiya ' + (S.MS.i + 1) + ' · ' + M.tag;
  c.querySelector('h2').textContent = M.name;
  c.querySelector('.cl').textContent = '';
  requestAnimationFrame(() => c.classList.add('on'));
  center(ef.x, ef.y);
}
function cineTick(dt) {
  S.cine.t += dt;
  const k = Math.min(1, S.cine.t / (S.cine.dur - 1.5)),
    e = k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k);
  center(
    S.cine.from.x + (S.cine.to.x - S.cine.from.x) * e,
    S.cine.from.y + (S.cine.to.y - S.cine.from.y) * e
  );
  const n = Math.max(0, Math.floor((S.cine.t - 0.8) * 55));
  $('cine').querySelector('.cl').textContent = S.cine.lines.slice(0, n);
  if (S.cine.t >= S.cine.dur + Math.max(0, S.cine.lines.length / 55 - 5)) endCine();
}
function endCine() {
  if (!S.cine) return;
  center(S.cine.to.x, S.cine.to.y);
  S.cine = null;
  const c = $('cine');
  c.classList.remove('on');
  setTimeout(() => {
    c.hidden = true;
  }, 400);
  renderObjs();
  const o = S.MS && S.MS.objs.find(q => !q.done && q.t !== 'protect');
  if (o) {
    toast('Tapşırıq: ' + o.txt);
    Voice.say('new_objective');
  }
  const ref = S.MS;
  if (o && o.hint && OPT.hints)
    setTimeout(() => {
      if (!S.over && S.MS === ref) toast(o.hint);
    }, 2200);
}
$('cine').addEventListener('click', endCine);
initGroups();
export function drawWeather(t) {
  if (S.WX.night) {
    // Qaranlıq qatında yalnız yumşaq keçidlər var: yarım ölçüdə çəkilib böyüdüləndə fərq görünmür, iş 4 dəfə azdır.
    const Q = 0.5,
      nw = Math.ceil(cv.width * Q),
      nh = Math.ceil(cv.height * Q);
    if (!S.nightC) S.nightC = document.createElement('canvas');
    if (S.nightC.width !== nw || S.nightC.height !== nh) {
      S.nightC.width = nw;
      S.nightC.height = nh;
    }
    const n = S.nightC.getContext('2d');
    n.setTransform(1, 0, 0, 1, 0, 0);
    n.globalCompositeOperation = 'source-over';
    // Əvvəlki kadr silinməsə yarışəffaf qaranlıq üst-üstə yığılır və tam qaraya çatır.
    n.clearRect(0, 0, S.nightC.width, S.nightC.height);
    n.fillStyle = `rgba(4,8,26,${S.WX.dark || 0.66})`;
    n.fillRect(0, 0, S.nightC.width, S.nightC.height);
    n.globalCompositeOperation = 'destination-out';
    const light = radial('hole', [
      [0, 'rgba(0,0,0,1)'],
      [0.6, 'rgba(0,0,0,.7)'],
      [1, 'rgba(0,0,0,0)']
    ]);
    const k = S.dpr * cam.z * Q,
      hole = (x, y, r) => {
        // Dünyada dairə = ekranda 2:1 ellips
        const sx = (x - y - cam.x) * k,
          sy = ((x + y) / 2 - cam.y) * k,
          R = r * k * 1.41;
        if (sx < -R || sy < -R || sx > S.nightC.width + R || sy > S.nightC.height + R) return;
        n.setTransform(1, 0, 0, 0.5, sx, sy);
        n.drawImage(light, -R, -R, R * 2, R * 2);
        n.setTransform(1, 0, 0, 1, 0, 0);
      };
    for (const e of S.ents) {
      if (e.dead || e.type === 'mine') continue;
      if (e.team === S.me) hole(e.x, e.y, e.cat === 'b' ? Math.max(e.w, e.h) * T * 1.3 : 70);
      else if (seen(e) && e.cat === 'u') hole(e.x, e.y, 22);
    }
    for (const f of S.fx) if (f.k === 'fl' && !(f.w > 0)) hole(f.x, f.y, f.s * 3);
    for (const p of S.proj) hole(p.x, p.y, 26);
    for (const [x, y] of S.LAMPS) if (expl[I(x | 0, y | 0)]) hole(x * T, y * T, 110);
    for (const p of S.PTS) if (p.own === S.me) hole(p.x, p.y, p.r * 1.8); // tutulan nöqtə gecə də işıqlıdır
    ctx.drawImage(S.nightC, 0, 0, S.VW, S.VH);
    // Fənərlərin isti işığı (Bakı limanı): ekran koordinatında, toplama rejimində.
    if (S.LAMPS.length) {
      const k = S.dpr * cam.z,
        R = 90 * cam.z,
        warm = radial('lamp', [
          [0, 'rgba(255,196,120,.16)'],
          [1, 'rgba(255,196,120,0)']
        ]);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const [x, y] of S.LAMPS) {
        if (!expl[I(x | 0, y | 0)]) continue;
        const sx = (x * T - y * T - cam.x) * k,
          sy = ((x * T + y * T) / 2 - cam.y) * k;
        if (sx < -R * S.dpr || sy < -R * S.dpr || sx > cv.width + R * S.dpr || sy > cv.height + R * S.dpr)
          continue;
        ctx.setTransform(S.dpr, 0, 0, S.dpr * 0.5, sx, sy); // dairə → 2:1 ellips
        stamp(ctx, warm, 0, 0, R);
      }
      ctx.restore();
    }
  }
  if (S.WX.tint) {
    ctx.fillStyle = S.WX.tint;
    ctx.fillRect(0, 0, S.VW, S.VH);
  }
  if (S.WX.rain) {
    ctx.fillStyle = 'rgba(20,40,70,.16)';
    ctx.fillRect(0, 0, S.VW, S.VH);
    ctx.strokeStyle = 'rgba(200,220,250,.55)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    for (let i = 0; i < 280; i++) {
      const sx = (i * 0.618034) % 1,
        sy = (i * 0.754877) % 1,
        sp = 650 + (i % 7) * 70,
        x = ((sx * S.VW * 1.3 + t * 140) % (S.VW * 1.3)) - S.VW * 0.15,
        y = ((sy * S.VH * 1.2 + t * sp) % (S.VH * 1.2)) - S.VH * 0.1;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 5, y + 18);
    }
    ctx.stroke();
    if (frand() < 0.003) {
      ctx.fillStyle = 'rgba(220,230,255,.35)';
      ctx.fillRect(0, 0, S.VW, S.VH);
    }
  }
  if (S.WX.sand) {
    ctx.fillStyle = 'rgba(196,150,80,.24)';
    ctx.fillRect(0, 0, S.VW, S.VH);
    ctx.fillStyle = 'rgba(225,190,130,.35)';
    for (let i = 0; i < 120; i++) {
      const x = ((((i * 97.1) % 1) * S.VW * 1.5 + t * (300 + (i % 5) * 60)) % (S.VW * 1.5)) - S.VW * 0.25,
        y = ((i * 53.7) % 1) * S.VH + sin(t * 2 + i) * 10;
      ctx.fillRect(x, y, 20 + (i % 4) * 12, 1.5);
    }
  }
}
function wxStart() {
  wxStop();
  if (!ac || !(S.WX.rain || S.WX.sand)) return;
  try {
    const s = ac.createBufferSource();
    s.buffer = nb;
    s.loop = true;
    const f = ac.createBiquadFilter();
    f.type = S.WX.rain ? 'highpass' : 'bandpass';
    f.frequency.value = S.WX.rain ? 1800 : 500;
    const g = ac.createGain();
    g.gain.value = S.WX.rain ? 0.05 : 0.07;
    s.connect(f).connect(g).connect(sfxG);
    s.start();
    S.wxNode = s;
  } catch (e) {}
}
function wxStop() {
  try {
    S.wxNode && S.wxNode.stop();
  } catch (e) {}
  S.wxNode = null;
}
let giveT = 0; // "Təslim ol" iki dəfə basılır
export function togglePause() {
  if (S.over || !S.running) return;
  // Onlayn döyüş dayanmır: menyu açılır, oyun arxada davam edir.
  const open = $('pauseScr').hidden;
  S.paused = open && !S.NET;
  $('pauseScr').hidden = !open;
  $('pauseH').textContent = S.NET ? 'Menyu' : 'Fasilə';
  $('pauseNote').hidden = !S.NET;
  $('pauseAgain').hidden = !!S.NET;
  $('pauseExit').textContent = S.NET ? 'Təslim ol' : 'Əsas menyu';
  giveT = 0;
  nextFrame();
  $('musBtn').textContent = 'Musiqi: ' + (S.musOn ? 'açıq' : 'bağlı');
  $('sfxBtn').textContent = 'Səs effektləri: ' + (S.sfxOn ? 'açıq' : 'bağlı');
}
function onScreenBtn(e) {
  const a = e.target.closest('button')?.dataset.a;
  if (!a) return;
  if (a === 'resume') togglePause();
  else if (a === 'again') {
    $('pauseScr').hidden = true;
    $('endScr').hidden = true;
    if (S.MS) startMission(S.MS.i, S.MS.side);
    else if (S.CUSTOM) startCustom(S.CUSTOM, DIFF.indexOf(S.D));
    else if (S.wasTut) tutStart();
    else start(DIFF.indexOf(S.D), undefined, lastMap);
  } else if (a === 'next') {
    const i = S.MS.i + 1,
      sd = S.MS.side;
    stop();
    api.onCampaign && api.onCampaign(i, sd);
  } else if (a === 'camp' || (a === 'menu' && S.MS)) {
    const i = S.MS.i,
      sd = S.MS.side;
    stop();
    api.onCampaign && api.onCampaign(i, sd);
  } else if (a === 'menu' && S.NET && !S.over) {
    const now = performance.now();
    if (now - giveT < 3000) {
      togglePause();
      issue({ k: 'end' });
    } else {
      giveT = now;
      $('pauseExit').textContent = 'Əminsən? Yenə bas';
    }
  } else if (a === 'room') {
    stop();
    api.onRoom && api.onRoom();
  } else if (a === 'menu') {
    stop();
    api.onExit && api.onExit();
  } else if (a === 'mus') {
    S.musOn = !S.musOn;
    $('musBtn').textContent = 'Musiqi: ' + (S.musOn ? 'açıq' : 'bağlı');
  } else if (a === 'sfx') {
    S.sfxOn = !S.sfxOn;
    $('sfxBtn').textContent = 'Səs effektləri: ' + (S.sfxOn ? 'açıq' : 'bağlı');
  }
}
function setPanels() {
  const g = $('game');
  g.classList.toggle('noside', !!UIP.noside);
  g.classList.toggle('nomini', !!UIP.nomini);
  try {
    localStorage.setItem('neft-ui', JSON.stringify(UIP));
  } catch (e) {}
}
let UIP = {};
try {
  UIP = JSON.parse(localStorage.getItem('neft-ui') || '{}') || {};
} catch (e) {}
$('sideTog').onclick = () => {
  UIP.noside = 1;
  setPanels();
};
$('sideTab').onclick = () => {
  UIP.noside = 0;
  setPanels();
};
$('popBox').onclick = () => {
  const h = S.ents.find(e => !e.dead && e.team === S.me && e.type === 'hq');
  if (h) {
    S.sel = [h];
    center(h.x, h.y);
    refreshUI();
  } else toast('Qərargah yoxdur');
};
$('miniTog').onclick = () => {
  UIP.nomini = !UIP.nomini;
  setPanels();
};
$('coachNext').onclick = () => {
  if (TUT) tutNext();
};
$('coachSkip').onclick = () => {
  if (TUT) {
    tutEnd(false);
    toast('Təlim bağlandı. Menyudan istədiyin vaxt yenidən başlaya bilərsən.');
  }
};
$('bHide').onclick = () => {
  const all = UIP.noside && UIP.nomini;
  UIP.noside = UIP.nomini = all ? 0 : 1;
  if (S.MS) S.MS.objOpen = false;
  setPanels();
  renderObjs();
};
$('pauseScr').addEventListener('click', onScreenBtn);
$('endScr').addEventListener('click', onScreenBtn);
/*
 * Nə vaxt çəkirik: simulyasiya 60 addım/san-dır və aralıq hərəkət hesablanmır, yəni addım olmayan kadr əvvəlkinin
 * eynisidir (90/120 Hz ekranda hər ikinci-üçüncü kadr). Belə kadr çəkilmir: şəkil eynidir, telefon qızmır.
 * Kamera tərpənəndə isə hər kadr çəkilir ki, sürüşdürmə ekranın tam tezliyində hamar olsun.
 * Fasilədə və son ekranda səhnə, panel və mini-xəritə donur: yalnız ölçü (S.redraw) və ya kamera dəyişsə çəkilir.
 */
S.redraw = true;
let rt = 0, // çəkmə vaxtı (dəniz, bayraq, alov): fasilədə dayanır
  tutDt = 0;
const seenCam = { x: NaN, y: NaN, z: NaN };
let rafId = 0,
  slowId = 0;
/** Növbəti dövr. slow: səhnə donub — ekranı 120 Hz-də oyaq saxlamamaq üçün saniyədə ~10 dəfə yoxlanır. */
function nextFrame(slow) {
  cancelAnimationFrame(rafId); // həmişə bir dövr olsun
  clearTimeout(slowId);
  if (slow) slowId = setTimeout(nextFrame, 100);
  else rafId = requestAnimationFrame(loop);
}
function loop(now) {
  if (!S.running) return;
  // İlk kadrın vaxtı S.last-dan bir az əvvəl ola bilər: mənfi dt olmasın.
  const dt = Math.max(0, Math.min(0.05, (now - S.last) / 1000)),
    frozen = S.paused || (S.over && !$('endScr').hidden),
    still = frozen && !S.redraw;
  let step = false;
  nextFrame(still);
  S.last = now;
  if (!frozen) rt += dt;
  if (S.cine) cineTick(dt);
  else if (S.NET && !S.over) step = S.NET.advance(dt, update);
  else if (!S.paused && !S.over) {
    S.acc += dt;
    let n = 0;
    while (S.acc >= STEP && n++ < 5) {
      update(STEP);
      S.acc -= STEP;
      step = true;
    }
    if (n >= 5) S.acc = 0;
  }
  const sp = (650 / cam.z) * dt;
  if (keys['arrowleft'] || (keys['a'] && false)) cam.x -= sp;
  if (keys['arrowright']) cam.x += sp;
  if (keys['arrowup'] || keys['w']) cam.y -= sp;
  if (keys['arrowdown'] || keys['s']) cam.y += sp;
  if (keys['d']) cam.x += sp;
  if (S.mouseAt && !g && document.hasFocus()) {
    const m = 14;
    if (S.mouseAt.x < m) cam.x -= sp;
    if (S.mouseAt.x > S.VW - m) cam.x += sp;
    if (S.mouseAt.y < m) cam.y -= sp;
    if (S.mouseAt.y > S.VH - m) cam.y += sp;
  }
  clampCam();
  tutDt += dt;
  const live = !frozen && (S.cine || S.over); // simulyasiya dayanıb, amma səhnə hələ canlıdır
  if (step || live || S.redraw || cam.x !== seenCam.x || cam.y !== seenCam.y || cam.z !== seenCam.z) {
    S.redraw = false;
    Object.assign(seenCam, { x: cam.x, y: cam.y, z: cam.z });
    render(rt);
    placeCtx();
    if (TUT) tutTick(tutDt);
    tutDt = 0;
  }
  if (still) return; // panel və mini-xəritə də donur
  S.uiT -= dt;
  if (S.uiT <= 0) {
    S.uiT = 0.1;
    refreshUI();
    renderGroups();
  }
  S.miniTT -= dt;
  if (S.miniTT <= 0) {
    S.miniTT = 0.2;
    renderMini();
  }
}
function resize() {
  const r = $('view').getBoundingClientRect();
  S.dpr = Math.min(2, devicePixelRatio || 1);
  S.VW = Math.max(1, r.width);
  S.VH = Math.max(1, r.height);
  cv.width = Math.round(S.VW * S.dpr);
  cv.height = Math.round(S.VH * S.dpr);
  S.redraw = true; // ölçü dəyişəndə kanvas silinir
  clampCam();
}
const ro = new ResizeObserver(() => {
  if (S.running) resize();
});
ro.observe($('view'));
function loadCustom(m) {
  res.fill(0);
  res0.fill(0);
  const RV = [0, 200, 300, 400, 500];
  for (let i = 0; i < N; i++) {
    ter[i] = +m.t[i] || 0;
    res[i] = res0[i] = ter[i] < 2 ? RV[+m.r[i] || 0] : 0;
  }
  S.PB = [Math.max(1, Math.min(MW - 8, m.pb[0])), Math.max(1, Math.min(MH - 8, m.pb[1]))];
  S.EB = [Math.max(1, Math.min(MW - 8, m.eb[0])), Math.max(1, Math.min(MH - 8, m.eb[1]))];
  for (const b of [S.PB, S.EB])
    for (let y = b[1] - 2; y < b[1] + 9; y++)
      for (let x = b[0] - 2; x < b[0] + 10; x++)
        if (inb(x, y)) {
          ter[I(x, y)] = 0;
          res[I(x, y)] = res0[I(x, y)] = 0;
        }
  let s = reach(S.PB);
  if (!s[I(S.EB[0], S.EB[1])]) carve(S.PB, S.EB);
  S.resTiles = [];
  for (let i = 0; i < N; i++) if (res[i]) S.resTiles.push(i);
}
function genMapData(seed) {
  S.PB = [48, 36];
  S.EB = [9, 7];
  genMap(seed || 1000 + ((frand() * 90000) | 0));
  tidyRocks();
  return {
    t: Array.from(ter).join(''),
    r: Array.from(res)
      .map(v => (v >= 450 ? 4 : v >= 350 ? 3 : v >= 250 ? 2 : v > 0 ? 1 : 0))
      .join(''),
    pb: [48, 36],
    eb: [9, 7]
  };
}
const SETUP_T = 40;
/**
 * İnsan oyunçu Qərargah maşını ilə başlayır və bazanın yerini özü seçir. Düşmənin (AI) hazır stansiya və emal
 * zavodunun əvəzinə onların pulu verilir. Onlayn döyüşdə hər iki tərəf belə başlayır.
 */
function startForce(team, [bx, by]) {
  addU(team, 'mcv', (bx + 1.5) * T, (by + 1.5) * T);
  for (let i = 0; i < 4; i++) addU(team, 'rifle', (bx + 3.4 + i * 0.8) * T, (by + 3.5) * T);
  addU(team, 'tank', (bx + 4.4) * T, (by + 1.5) * T);
  S.P[team].credits += B.power.cost + B.refinery.cost;
}
function setup(M, custom, mapId) {
  // Hər matçın öz toxumu: eyni toxum = eyni oyun (təkrar və PvP üçün).
  loadSprites();
  S.matchSeed = S.NET ? S.NET.seed : (Math.random() * 2147483647) | 0;
  seedRand(S.matchSeed);
  S.SKM = !M && mapId !== 'tut';
  S.MODE = S.NET ? S.NET.mode : S.SKM ? nextMode : 'pts';
  S.ents = [];
  byId.clear();
  S.nid = 1;
  S.fx = [];
  S.proj = [];
  S.specials = [];
  S.targeting = false;
  S.scorch = [];
  S.pings = [];
  S.sel = [];
  S.time = 0;
  S.over = false;
  S.paused = false;
  S.placing = null;
  S.relocB = 0;
  S.amode = false;
  S.stats = { built: 0, lost: 0, killed: 0 };
  // Simulyasiya taymerləri: əvvəlki matçdan qalmasın.
  S.ecoT = S.visT = S.aiT = S.endT = S.smT = 0;
  S.alertT = S.harvAlertT = S.readyT = S.vetT = -99;
  S.PB = M ? M.pb : [48, 36];
  S.EB = M ? M.eb : [9, 7];
  S.FIELDS = DEF_FIELDS;
  S.WX = (M && M.weather) || {};
  const seed = M ? M.seed : 1000 + ((rand() * 90000) | 0);
  S.MAPID = null;
  S.MAPNAV = true;
  S.PAL = null;
  S.PTS = [];
  S.ROADS = [];
  S.ROADW = 0;
  S.CPROPS = null;
  S.LAMPS = [];
  S.STAINS = [];
  S.FLARES = [];
  deco.fill(0);
  if (custom) loadCustom(custom);
  else if (!M && mapId) genNamed(mapId === 'tut' ? 'abseron' : mapId, mapId === 'tut' ? 777 : seed);
  else {
    genMap(seed, M ? M.rock : 0.66);
    tidyRocks();
  }
  renderTerrain(seed);
  occ.fill(0);
  vis.fill(0);
  expl.fill(0);
  S.P = [mkPlayer(0, M ? M.credits : 2500), mkPlayer(1, M ? (M.ecredits ?? 2500) : 2500)];
  if (mapId === 'tut') {
    addU(0, 'mcv', (S.PB[0] + 1.5) * T, (S.PB[1] + 1.5) * T);
    for (let i = 0; i < 3; i++) addU(0, 'rifle', (S.PB[0] + 1 + i * 0.8) * T, (S.PB[1] + 4.2) * T);
    addU(0, 'tank', (S.PB[0] + 4) * T, (S.PB[1] + 4.6) * T);
    S.P[0].credits = 3000;
    const ex = S.EB[0] + 13,
      ey = S.EB[1] + 7;
    forceB(1, 'barracks', ex, ey);
    forceB(1, 'power', ex + 3, ey);
    for (let i = 0; i < 2; i++) spawnNear(1, 'rifle', ex + 1 + i, ey + 3);
    S.TUT_OUT = [ex, ey];
  } else if (!M) {
    startForce(0, S.PB);
    if (S.NET) startForce(1, S.EB);
    // Müdafiə rejimində düşmən bazası yoxdur: ordu dalğalarla gəlir (modes.js).
    else if (S.MODE !== 'waves') {
      addB(1, 'hq', S.EB[0], S.EB[1]);
      addB(1, 'power', S.EB[0] + 4, S.EB[1]);
      addB(1, 'refinery', S.EB[0], S.EB[1] + 4);
      addB(1, 'barracks', S.EB[0] + 4, S.EB[1] + 3);
      for (let i = 0; i < 3; i++) addU(1, 'rifle', (S.EB[0] + 5 + i) * T, (S.EB[1] + 7) * T);
      addU(1, 'rocket', (S.EB[0] + 7) * T, (S.EB[1] + 6) * T);
    }
  } else {
    for (const [t, dx, dy] of M.pbld) forceB(0, t, S.PB[0] + dx, S.PB[1] + dy);
    for (const [x, y] of M.vip || []) {
      const b = forceB(0, 'wturb', x, y);
      if (b) b.vip = true;
    }
    for (const [t, n] of M.punits)
      for (let i = 0; i < n; i++)
        spawnNear(
          0,
          t,
          S.PB[0] + 4 + (rand() - 0.5) * 5,
          S.PB[1] + (M.pbld.length ? 7 : 1) + (rand() - 0.5) * 4
        );
    for (const [t, dx, dy] of M.ebld) forceB(1, t, S.EB[0] + dx, S.EB[1] + dy);
    for (const [t, n] of M.eunits)
      for (let i = 0; i < n; i++)
        spawnNear(1, t, S.EB[0] + 6 + (rand() - 0.5) * 6, S.EB[1] + 7 + (rand() - 0.5) * 5);
  }
  aiInit();
  if (!M) {
    S.AI.rally = { x: (S.EB[0] + 7) * T, y: (S.EB[1] + 8) * T };
    if (S.MAPID && S.MAPNAV) S.AI.navT = S.D.first;
    if (mapId === 'tut') Object.assign(S.AI, { noBuild: true, noAttack: true, noTrain: true });
  }
  if (M) Object.assign(S.AI, M.ai || {});
  if (S.SKM) {
    modeSetup();
    // Bazanın yerini seçib qurmağa vaxt: ilk hücum və ilk dalğa bir az gec gəlir.
    S.AI.next += SETUP_T;
    if (S.WV) S.WV.next += SETUP_T;
  } else S.WV = null;
  computeVis();
}
export function theme(di) {
  $('game').dataset.fac = S.fac[S.me];
  $('facName').textContent = FAC[S.fac[S.me]].n;
  $('facSub').textContent = S.MS
    ? 'Missiya ' + (S.MS.i + 1) + ': ' + S.MS.cfg.name
    : 'Rəqib: ' + FAC[S.fac[1]].n + ' · ' + (['Asan', 'Normal', 'Çətin'][di] || '');
}
export function begin(M, custom, mapId) {
  Voice.reset();
  setPanels();
  $('toasts').innerHTML = '';
  $('game').hidden = false;
  $('endScr').hidden = true;
  $('pauseScr').hidden = true;
  audioInit();
  setup(M, custom, mapId);
  buildUI();
  resize();
  tryLandscape();
  cam.z = S.VW < 700 ? 0.95 : 1.2;
  const hq = S.ents.find(e => e.type === 'hq' && e.team === S.me),
    home = S.me ? S.EB : S.PB;
  if (hq) center(hq.x - 60, hq.y);
  else center((home[0] + 2) * T, (home[1] + 2) * T);
  // Qərargah maşını seçilmiş başlayır: "Yerləşdir" düyməsi və tikinti sərhədi dərhal görünsün.
  const mcv = !hq && S.ents.find(e => e.type === 'mcv' && e.team === S.me);
  if (mcv) S.sel = [mcv];
  S.running = true;
  S.redraw = true;
  S.last = performance.now();
  S.acc = 0;
  nextFrame();
  resetGroups();
  refreshUI();
  renderObjs();
  wxStart();
}
function start(di, fi, mapId, mode) {
  pickMode(mode);
  S.MS = null;
  S.CUSTOM = null;
  S.cine = null;
  $('cine').hidden = true;
  if (fi !== undefined) S.fac = fi === 1 ? ['iron', 'green'] : ['green', 'iron'];
  S.D = DIFF[di] || DIFF[1];
  if (!mapId || mapId === 'rand') mapId = MAPS[(Math.random() * MAPS.length) | 0].id;
  lastMap = mapId;
  S.wasTut = false;
  theme(di);
  begin(null, null, mapId);
  const mm = MAPS.find(q => q.id === mapId);
  $('facSub').textContent = mm.n + ' · ' + (['Asan', 'Normal', 'Çətin'][di] || '');
  toast(
    mm.n +
      ' · ' +
      MODES[S.MODE].n +
      ': ' +
      (S.MODE === 'pts' ? FAC[S.fac[1]].n + ' bazasını məhv et.' : MODES[S.MODE].d)
  );
  if (S.PTS.length)
    setTimeout(() => {
      if (S.running && !S.MS && S.time < 20)
        toast(
          'Bayraqlı nöqtələri tut: hər biri əlavə gəlir verir.' +
            (S.PTS.some(q => q.sea) ? ' Dəniz platformalarını yalnız gəmilər tuta bilər.' : '')
        );
    }, 7000);
  setTimeout(() => {
    if (S.running && !S.MS && S.time < 10)
      toast(
        'Qərargah maşınını sərfəli yerə sür və "Yerləşdir" düyməsinə bas. Yaşıl xətt tikinti sərhədidir.'
      );
  }, 3200);
}
/**
 * Onlayn döyüş. net — net.js-in matç obyekti: { me, seed, mode, map, fac: [tərəf 0, tərəf 1], names, looks, ... }.
 * Çağırandan sonra səhnə qurulub, amma simulyasiya serverin ilk növbəsini gözləyir.
 */
function startNet(net) {
  S.MS = null;
  S.CUSTOM = null;
  S.cine = null;
  $('cine').hidden = true;
  S.NET = net;
  S.me = net.me;
  S.fac = net.fac;
  S.D = DIFF[1];
  S.wasTut = false;
  theme(1);
  begin(null, null, net.map);
  const mm = MAPS.find(q => q.id === net.map);
  $('facSub').textContent = mm.n + ' · rəqib: ' + net.names[1 - S.me];
  toast(mm.n + ' · ' + MODES[S.MODE].n + '. Rəqib: ' + net.names[1 - S.me]);
  toast('Qərargah maşınını sərfəli yerə sür və "Yerləşdir" düyməsinə bas. Yaşıl xətt tikinti sərhədidir.');
}
function startCustom(map, di, fi, mode) {
  pickMode(mode);
  S.MS = null;
  S.CUSTOM = map;
  S.cine = null;
  $('cine').hidden = true;
  if (fi !== undefined) S.fac = fi === 1 ? ['iron', 'green'] : ['green', 'iron'];
  S.D = DIFF[di] || DIFF[1];
  theme(di);
  $('facSub').textContent = 'Xüsusi xəritə · ' + (['Asan', 'Normal', 'Çətin'][di] || '');
  begin(null, map);
  toast('Xüsusi xəritə · ' + MODES[S.MODE].n + ': ' + MODES[S.MODE].d);
}
function tryLandscape() {
  try {
    if (matchMedia('(pointer:coarse)').matches && document.fullscreenEnabled && !document.fullscreenElement) {
      document.documentElement
        .requestFullscreen()
        .then(
          () =>
            screen.orientation &&
            screen.orientation.lock &&
            screen.orientation.lock('landscape').catch(() => {})
        )
        .catch(() => {});
    }
  } catch (e) {}
}
function startMission(i, side = 'green') {
  S.CUSTOM = null;
  const L = side === 'iron' ? IRON : MISSIONS,
    M = L[i];
  S.fac = side === 'iron' ? ['iron', 'green'] : ['green', 'iron'];
  S.D = DIFF[M.diff];
  S.MS = {
    i,
    side,
    list: L,
    cfg: M,
    objs: M.obj.map(o => ({ ...o, done: false })),
    reinf: (M.reinf || []).map(r => ({ ...r })),
    wave: 0,
    nextWave: M.waves ? M.waves.start : 1e9
  };
  theme(M.diff);
  begin(M);
  startCine(M);
}
function stop() {
  if (TUT) tutEnd(false);
  S.running = false;
  S.cine = null;
  // Onlayn döyüşdən qalan tərəf menyuya və növbəti tək oyuna keçməsin.
  if (S.NET) S.NET.close();
  S.NET = null;
  S.me = 0;
  wxStop();
  $('game').hidden = true;
}
function setOpts(o) {
  Object.assign(OPT, o);
  if (o.vlang) Voice.setLang(o.vlang);
  if (ac) {
    sfxG.gain.value = OPT.sfx;
    musG.gain.value = 0.42 * OPT.mus;
    voG.gain.value = 0.9 * OPT.vo;
  }
  S.musOn = OPT.mus > 0;
  S.sfxOn = OPT.sfx > 0;
}
export const api = {
  startTutorial: tutStart,
  sfx,
  setMeta: m => {
    S.META = m;
  },
  U,
  B,
  UT,
  LIST,
  DESC,
  popOf,
  drawIcon,
  SKINS,
  SKIN_PRICE,
  drawModelView,
  spriteScale,
  spriteSize,
  wantSprite,
  drawUnitAt: (c, type, team, x, y, s, a, ta, t, mv) => {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    drawUnit(
      c,
      {
        x: 0,
        y: 0,
        a,
        ta: ta ?? a,
        team,
        type,
        moving: !!mv,
        anim: t,
        cargo: CAP * 0.6,
        r: 8,
        mining: false,
        id: 1
      },
      t
    );
    c.restore();
  },
  setFac: f => {
    S.fac = f === 1 ? ['iron', 'green'] : ['green', 'iron'];
  },
  onResult: null,
  onMission: null,
  MODES: Object.entries(MODES).map(([id, m]) => ({ id, n: m.n, d: m.d })),
  MAPS: MAPS.map(m => ({ id: m.id, n: m.n, d: m.d, nav: !m.nonav })),
  mapPreview,
  setOpts,
  start,
  startMission,
  startCustom,
  startNet,
  abortNet,
  onRoom: null,
  genMapData,
  MISSIONS,
  IRON,
  stop,
  onExit: null,
  onCampaign: null,
  _dbg: {
    update: dt => update(dt),
    get S() {
      return S;
    },

    sprites: spriteOpts,
    // Onlayn döyüşün testi (tests/net.mjs)
    Net,
    simHash,
    issue,
    addB,
    spriteStatus,
    addU,
    get ents() {
      return S.ents;
    },
    get P() {
      return S.P;
    },
    get time() {
      return S.time;
    },
    click: (x, y) => click(x, y, false, false),
    get sel() {
      return S.sel;
    },
    set sel(v) {
      S.sel = v;
    },
    onBtn,
    center,
    cam,
    get placing() {
      return S.placing;
    },
    kill: e => kill(e, null),
    get MS() {
      return S.MS;
    },
    missionTick,
    fireSuper,
    get fac() {
      return S.fac;
    },
    get PTS() {
      return S.PTS;
    },
    get coast() {
      return S.coast;
    },
    get AI() {
      return S.AI;
    },
    get MODE() {
      return S.MODE;
    },
    get WV() {
      return S.WV;
    },
    reveal: v => {
      S.REVEAL = v;
      computeVis();
    },
    sellB,
    deploy: () => deployMCV(S.ents.find(e => !e.dead && e.team === 0 && e.type === 'mcv')),
    voice: Voice.played
  }
};
