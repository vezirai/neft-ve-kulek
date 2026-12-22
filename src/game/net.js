/*
 * Onlayn döyüşün mühərriki (iki telefon, eyni simulyasiya).
 *
 * Server hər 100 ms-dən bir növbə göndərir: o anda yığılmış əmrlər (server/src/room.js). Bir növbə TURN addımdır.
 * Telefon yalnız gəlmiş növbələri hesablayır, ona görə iki tərəf həmişə eyni döyüşü görür. Şəbəkənin titrəməsinə
 * görə bir neçə addımlıq ehtiyat saxlanılır; geridə qalan telefon oyunu tezləşdirib çatır, yenidən qoşulan isə
 * əvvəlki əmrləri alıb döyüşü sürətlə keçir. Vəziyyətin izi (hash) vaxtaşırı müqayisə olunur.
 */
import { exec } from './cmd.js';
import { STEP, res } from './core.js';
import { SKINS } from './data/skins.js';
import { rngState } from './rng.js';
import { S } from './state.js';

export const TURN = 6; // 100 ms (server: TURN_MS)
const HASH_EVERY = 20 * TURN, // 2 saniyə
  BUF_MIN = 4,
  BUF_MAX = 18,
  FAST = 90, // bu qədər addım geridədirsə, səssiz və tam sürətlə çatır
  CAUGHT = 60; // bundan az qalanda "çatdım" bildirilir

const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
/** Rəqibdən gələn görünüş seçimi: yalnız tanış kolleksiyalar. */
function cleanLook(l) {
  const skin = {};
  for (const [k, v] of Object.entries((l && l.skin) || {})) if (own(SKINS, v)) skin[k] = v;
  return { skin, badge: l && own(SKINS, l.badge) ? l.badge : '' };
}
const cleanName = n =>
  String(n || '')
    .replace(/[<>&"'`]/g, '')
    .slice(0, 16)
    .trim() || 'Rəqib';

export class Net {
  /**
   * @param {object} m serverin "start" mesajı
   * @param {(m: object) => void} post serverə göndərmək
   */
  constructor(m, post) {
    this.id = m.m;
    this.me = m.me === 1 ? 1 : 0;
    this.seed = m.seed | 0;
    this.map = m.map;
    this.mode = m.mode;
    this.fac = m.fac.map(f => (f === 1 ? 'iron' : 'green'));
    this.names = m.names.map(cleanName);
    this.looks = m.looks.map(cleanLook);
    this.post = post;
    this.cmds = new Map(); // növbə → əmrlər (yalnız boş olmayanlar)
    this.have = 0; // gəlmiş növbələr
    this.asked = -1; // bu növbədən sonrası yenidən istənilib
    this.tick = 0; // hesablanmış addımlar
    this.buf = BUF_MIN + 2;
    this.acc = 0;
    this.on = false; // ehtiyat yığılıb, oyun gedir
    this.hold = 0;
    this.calm = 0;
    this.stall = 0; // neçə saniyədir növbə gözləyirik
    this.fast = false;
    this.joining = true;
    this.winner = null;
    this.closed = false;
  }

  /* ---------- serverdən ---------- */
  turn(n, c) {
    if (n > this.have && this.asked !== this.have) {
      // Arada növbə itib: siyahını yenidən istə (hər boşluq üçün bir dəfə).
      this.asked = this.have;
      this.post({ t: 'need', from: this.have });
    }
    if (n !== this.have) return; // təkrar (yenidən qoşulanda)
    if (c) this.cmds.set(n, c);
    this.have++;
  }
  log(have, list) {
    for (const [n, c] of list) if (n >= this.have) this.cmds.set(n, c);
    this.have = Math.max(this.have, have);
  }
  /** Yenidən qoşulanda: qalan növbələri istə, çatanda bildir. */
  rejoin() {
    this.joining = true;
    this.post({ t: 'need', from: this.have });
  }

  /* ---------- oyundan ---------- */
  send(c) {
    this.post({ t: 'cmd', c });
  }
  /** Hesablanmağı gözləyən addımlar. */
  get left() {
    return this.have * TURN - this.tick;
  }
  /** Bir kadr: vaxtı çatan addımlar. Qaytarır: simulyasiya tərpəndimi. */
  advance(dt, update) {
    const left = this.left;
    if (this.joining && left < CAUGHT) {
      this.joining = false;
      this.post({ t: 'loaded' });
    }
    if (left <= 0) {
      if (this.on) {
        this.on = false;
        this.hold = this.calm = 0;
        this.buf = Math.min(BUF_MAX, this.buf + 3); // şəbəkə titrəyir: ehtiyat böyüyür
      }
      this.stall += dt;
      this.fast = false;
      this.acc = 0;
      return false;
    }
    this.stall = 0;
    if (!this.on) {
      // Ehtiyatın yığılması (son növbədən sonra heç nə gəlməyə bilər: çox gözləmirik).
      this.hold += dt;
      if (left < this.buf && this.hold < 0.4) return false;
      this.on = true;
    }
    this.calm += dt;
    if (this.calm > 15) {
      this.calm = 0;
      this.buf = Math.max(BUF_MIN, this.buf - 1);
    }
    const extra = left - this.buf - TURN;
    this.fast = extra > FAST;
    if (this.fast) {
      const end = performance.now() + (extra > 600 ? 40 : 14);
      this.acc = 0;
      while (this.left > this.buf + TURN && !S.over && performance.now() < end) this.step(update);
      return true;
    }
    // Bir az geridədirsə, gözə görünməyən tezləşmə ilə çatır.
    this.acc += dt * (extra > 0 ? 1 + extra / 20 : 1);
    let moved = false;
    while (this.acc >= STEP && this.left > 0 && !S.over) {
      this.acc -= STEP;
      this.step(update);
      moved = true;
    }
    if (this.left <= 0) this.acc = 0;
    return moved;
  }
  step(update) {
    if (this.tick % TURN === 0) {
      const n = this.tick / TURN,
        cs = this.cmds.get(n);
      if (cs) {
        this.cmds.delete(n);
        for (const [team, c] of cs)
          try {
            exec(team === 1 ? 1 : 0, c);
          } catch (e) {
            console.error(e); // hər iki telefonda eyni yerdə olur
          }
        if (S.over) return;
      }
    }
    update(STEP);
    this.tick++;
    if (this.tick % HASH_EVERY === 0) this.post({ t: 'hash', n: this.tick, h: simHash() });
  }
  /** Döyüş bitdi (loop.js → endNet). */
  finish(winner) {
    this.winner = winner;
    this.fast = false;
    this.post({ t: 'over', w: winner });
  }
  close() {
    this.closed = true;
  }
}

const f64 = new Float64Array(1),
  u32 = new Uint32Array(f64.buffer);
/** Simulyasiyanın vəziyyətinin izi: bir bit fərq də görünür. */
export function simHash() {
  let h = 0x811c9dc5;
  const mix = v => {
    f64[0] = v === v ? v : 0;
    h = Math.imul(h ^ u32[0], 0x01000193);
    h = Math.imul(h ^ u32[1], 0x01000193);
    h ^= h >>> 15;
  };
  mix(rngState());
  mix(S.nid);
  for (const p of S.P) {
    mix(p.credits);
    mix(p.oil);
    mix(p.sup);
    mix(p.tier);
  }
  for (const p of S.PTS) mix(p.prog);
  for (const e of S.ents) {
    mix(e.id);
    mix(e.x);
    mix(e.y);
    mix(e.hp);
    if (e.cat === 'u') {
      mix(e.a);
      mix(e.path.length);
    }
  }
  let r = 0;
  for (const i of S.resTiles) r += res[i];
  mix(r);
  return h | 0;
}
