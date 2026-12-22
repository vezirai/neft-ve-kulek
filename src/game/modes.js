/* Sərbəst döyüş rejimləri: qələbə şərtləri, müdafiə dalğaları, neft yarışı.
   Rejim matçın əvvəlində seçilir (S.MODE); simulyasiyaya təsir edən hər şey rand() ilədir (determinizm). */
import { DIFF } from './data/rules.js';
import * as Voice from './voice.js';
import { rand } from './rng.js';
import { hypot } from './dmath.js';
import { S } from './state.js';
import { I, MH, MW, T, fmt } from './core.js';
import { reach } from './map.js';
import { aiTarget } from './ai.js';
import { pathTo } from './pathfinding.js';
import { ping } from './combat.js';
import { sfx } from './audio.js';
import { toast } from './ui.js';
import { endGame, endNet, spawnNear } from './loop.js';

export const MODES = {
  pts: { n: 'Nöqtələr', d: 'Bayraqlı nöqtələr gəlir verir. Düşmənin bütün binalarını dağıt.' },
  annih: { n: 'Tam məhv', d: 'Nöqtə yoxdur. Düşmənin bütün binalarını və ordusunu məhv et.' },
  waves: { n: 'Müdafiə', d: 'Düşmən bazası yoxdur, ordusu dalğa-dalğa gəlir. 10 dalğaya döz.' },
  oil: { n: 'Neft yarışı', d: 'Kim əvvəl 20 000 neft hasil etsə, qalib gəlir. Toplayıcıları qoru.' },
  hq: { n: 'Qərargahı qoru', d: 'Qərargahını itirən dərhal uduzur. Düşmən qərargahını dağıt.' }
};
export const OIL_GOAL = 20000,
  WAVES = 10;
const WFIRST = [100, 80, 60],
  WEVERY = [80, 70, 60],
  WBASE = [3, 4, 5],
  WGROW = [1.3, 1.7, 2.2];

const diffIx = () => Math.max(0, DIFF.indexOf(S.D));

/** setup()-un sonunda (bazalar qurulandan sonra) çağırılır. */
export function modeSetup() {
  if (S.MODE === 'annih') S.PTS = [];
  if (S.MODE === 'waves') {
    const d = diffIx();
    S.WV = { n: 0, next: WFIRST[d], from: waveSpawns() };
    Object.assign(S.AI, { noBuild: true, noAttack: true, noTrain: true });
  } else S.WV = null;
}

/** Dalğaların çıxış nöqtələri: düşmən bazasının yeri və iki cinah; hamısı oyunçunun bazasına quru yolla bağlıdır. */
function waveSpawns() {
  const R = reach(S.PB),
    [ex, ey] = S.EB,
    [px, py] = S.PB,
    out = [];
  for (const [cx, cy] of [
    [ex + 3, ey + 3],
    [ex + 3, py + 3],
    [px + 3, ey + 3]
  ]) {
    let best = null;
    for (let r = 0; r <= 12 && !best; r++)
      for (let y = cy - r; y <= cy + r && !best; y++)
        for (let x = cx - r; x <= cx + r; x++) {
          if (x < 1 || y < 1 || x > MW - 2 || y > MH - 2 || !R[I(x, y)]) continue;
          best = [x, y];
          break;
        }
    if (best && hypot(best[0] - px, best[1] - py) > 18) out.push(best);
  }
  return out.length ? out : [[ex + 3, ey + 3]];
}

function wavePool(n) {
  const sp = S.fac[1] === 'green' ? 'drone' : 'flame',
    order = ['rifle', 'rocket', 'scout', 'apc', 'tank', sp, 'sniper', 'heli', 'arty', 'heavy'];
  return order.slice(0, Math.min(order.length, 2 + n));
}

function spawnWave() {
  const W = S.WV,
    n = W.n,
    d = diffIx(),
    from = W.from[n % W.from.length],
    pool = wavePool(n),
    k = WBASE[d] + Math.floor(n * WGROW[d]),
    list = [];
  for (let i = 0; i < k; i++) list.push(pool[Math.floor(rand() * pool.length)]);
  if (n === WAVES - 1) list.push('heavy', 'heavy');
  const tg = aiTarget({ x: from[0] * T, y: from[1] * T });
  for (const ty of list) {
    const u = spawnNear(1, ty, from[0] + (rand() - 0.5) * 4, from[1] + (rand() - 0.5) * 4);
    u.raid = true;
    if (tg) {
      u.order = { t: 'amove', x: tg.x, y: tg.y };
      pathTo(u, tg.x, tg.y);
    }
  }
  W.n++;
  W.next = W.n < WAVES ? S.time + WEVERY[d] : Infinity;
  toast(
    W.n === WAVES
      ? 'Son dalğa! Ağır tanklar da gəlir.'
      : 'Düşmən dalğası yaxınlaşır! (' + W.n + '/' + WAVES + ')',
    'bad'
  );
  Voice.say('enemy_approaching');
  ping(from[0] * T, from[1] * T);
  sfx('alarm');
}

/** Hər kadr (update) çağırılır. */
export function modeTick() {
  const W = S.WV;
  if (!W) return;
  if (S.time >= W.next) spawnWave();
  // Hədəfi dağılmış basqınçılar növbəti binaya yönəlir.
  for (const u of S.ents)
    if (!u.dead && u.team === 1 && u.raid && u.order.t === 'idle') {
      const tg = aiTarget(u);
      if (tg) {
        u.order = { t: 'amove', x: tg.x, y: tg.y };
        pathTo(u, tg.x, tg.y);
      }
    }
}

const alive = (team, f) => S.ents.some(e => !e.dead && e.team === team && f(e));
const hasHQ = team => alive(team, e => e.type === 'hq' || e.type === 'mcv');
const armyOf = team => S.ents.filter(e => !e.dead && e.team === team && e.cat === 'u');

/**
 * Rejimin qələbə/məğlubiyyət yoxlaması (saniyədə bir). true — matç bitdi və ya standart yoxlama lazım deyil.
 * pb/pu — oyunçunun binası/ordusu var, eb — düşmənin binası var.
 */
export function modeCheck(pb, pu, eb) {
  switch (S.MODE) {
    case 'annih':
      if (!pb && !pu) endGame(false);
      else if (!eb && !armyOf(1).length) endGame(true);
      return true;
    case 'waves':
      if (!pb && !pu) endGame(false, 'Bazamız düşdü.');
      else if (S.WV.n >= WAVES && !armyOf(1).length) endGame(true, 'Bütün dalğalar dəf edildi!');
      return true;
    case 'oil':
      if (S.P[0].oil >= OIL_GOAL) {
        endGame(true, num(OIL_GOAL) + ' neft hasil etdik. Yarışı qazandıq!');
        return true;
      }
      if (S.P[1].oil >= OIL_GOAL) {
        endGame(false, 'Düşmən ' + num(OIL_GOAL) + ' nefti bizdən əvvəl hasil etdi.');
        return true;
      }
      return false;
    case 'hq':
      if (!hasHQ(0)) {
        endGame(false, 'Qərargahımız düşdü.');
        return true;
      }
      if (!hasHQ(1)) {
        endGame(true, 'Düşmən qərargahı dağıdıldı!');
        return true;
      }
      return false;
  }
  return false;
}

/** Onlayn döyüşdə tərəf uduzubmu. Hər iki tərəf üçün eyni qayda. */
function lost(t) {
  // Yerləşdirilməmiş Qərargah maşını da bazadır (döyüş onunla başlayır).
  const base = alive(t, e => (e.cat === 'b' && e.type !== 'mine') || e.type === 'mcv');
  if (S.MODE === 'annih') return !base && !alive(t, e => e.cat === 'u' && e.type !== 'harv');
  if (S.MODE === 'hq') return !hasHQ(t);
  if (S.MODE === 'oil' && S.P[1 - t].oil >= OIL_GOAL) return true;
  return !base;
}
/** Onlayn döyüşün saniyədə bir yoxlaması. İkisi eyni anda uduzubsa heç-heçədir. */
export function netCheck() {
  const a = lost(0),
    b = lost(1);
  if (a || b) endNet(a && b ? -1 : a ? 1 : 0, 'base');
}
/** Nəticənin bu telefondakı oyunçuya izahı. why: base, end (təslim), left (çıxdı), net (bağlantı kəsildi). */
export function netReason(winner, why) {
  const win = winner === S.me,
    foe = S.NET.names[1 - S.me];
  if (winner < 0) return 'Hər iki tərəf eyni anda uduzdu.';
  if (why === 'end') return win ? foe + ' təslim oldu.' : 'Təslim oldun.';
  if (why === 'left') return win ? foe + ' döyüşdən çıxdı.' : 'Döyüşdən çıxdın.';
  if (why === 'net') return win ? foe + ' bağlantını itirdi və vaxtında qayıtmadı.' : 'Bağlantın kəsildi.';
  if (S.MODE === 'oil' && S.P[winner].oil >= OIL_GOAL)
    return win ? num(OIL_GOAL) + ' neft hasil etdik. Yarışı qazandıq!' : foe + ' neft yarışını qazandı.';
  if (S.MODE === 'hq') return win ? foe + ' Qərargahını itirdi.' : 'Qərargahımız düşdü.';
  return win ? foe + ' bazasını itirdi.' : 'Bazamız düşdü.';
}

const num = v => String(Math.floor(v)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const bar = (v, c) =>
  `<span class="mbar"><b style="width:${Math.min(100, (v / OIL_GOAL) * 100)}%;background:${c}"></b></span>`;

/** Tapşırıqlar panelinin (#objs) mətni; '' — panel gizlənir. */
export function modeObjs() {
  switch (S.MODE) {
    case 'annih': {
      const foe = 1 - S.me,
        nb = S.ents.filter(e => !e.dead && e.team === foe && e.cat === 'b' && e.type !== 'mine').length;
      return `<div class="oh">Tam məhv</div><div class="ob"><i></i><span>Düşmən: ${nb} bina · ${armyOf(foe).length} bölmə</span></div>`;
    }
    case 'waves': {
      const W = S.WV,
        left = armyOf(1).length;
      const nx =
        W.n < WAVES
          ? `<div class="ot">Növbəti dalğa: <b>${fmt(Math.max(0, W.next - S.time))}</b></div>`
          : '<div class="ot"><b>Son dalğa!</b> Qalanları məhv et</div>';
      return `<div class="oh">Müdafiə · dalğa ${W.n}/${WAVES}</div>${nx}<div class="ob pro"><i></i><span>Bazanı qoru · düşmən: ${left}</span></div>`;
    }
    case 'oil':
      return `<div class="oh">Neft yarışı · ${num(OIL_GOAL)}</div><div class="ob oil"><span>Biz ${num(S.P[S.me].oil)}</span>${bar(S.P[S.me].oil, '#58e6a8')}</div><div class="ob oil"><span>Düşmən ${num(S.P[1 - S.me].oil)}</span>${bar(S.P[1 - S.me].oil, '#ff7a5c')}</div>`;
    case 'hq':
      return `<div class="oh">Qərargahı qoru</div><div class="ob pro"><i></i><span>Öz qərargahını qoru</span></div><div class="ob"><i></i><span>Düşmən qərargahını dağıt</span></div>`;
  }
  return '';
}

export const modeName = m => (MODES[m] || MODES.pts).n;
