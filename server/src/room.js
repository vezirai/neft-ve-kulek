/*
 * Otaq: iki oyunçunun "Dostla oyna" döyüşü. Bu fayl yalnız məntiqdir (nə WebSocket, nə Cloudflare), ona görə Node-da
 * da test olunur (test/room.test.mjs). Bağlantı `conn` obyektidir: { send(mətn), close() }.
 *
 * Server oyunu hesablamır. O, hər 100 ms-dən bir "növbə" göndərir: həmin anda yığılmış əmrlərin siyahısı. Hər iki
 * telefon eyni növbələri eyni ardıcıllıqla icra etdiyi üçün eyni döyüşü görür (src/game/net.js). Boş olmayan bütün
 * növbələr yadda qalır: bağlantısı kəsilən və ya oyunu yenidən açan oyunçu onları alıb döyüşə qayıdır.
 */
export const TURN_MS = 100;
const WAIT_MS = 90_000, // qırılan bağlantını bir dəfəyə gözləmə
  WAIT_ALL = 180_000, // bir oyunçu üçün matç ərzində cəmi
  LOAD_MS = 120_000, // səhnənin qurulmasını gözləmə
  SILENT_MS = 9_000, // bu qədər səs çıxmayan bağlantı kəsilmiş sayılır (müştəri 2 saniyədən bir yoxlayır)
  LOBBY_MS = 15 * 60_000, // lobbidə qayıtmayan oyunçunun yeri
  MATCH_TURNS = (2 * 3600_000) / TURN_MS, // ən uzun döyüş: 2 saat
  MAX_MSG = 8_192,
  MAX_LOG = 6_000_000, // yadda qalan əmrlərin həcmi (hərf)
  CMDS_PER_S = 25;

const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
const id = v => (typeof v === 'string' && /^[a-z0-9-]{1,24}$/i.test(v) ? v : '');
/** Görünüşlərin seçimi: { skin: { bölmə: kolleksiya }, badge }. Oyun özü də yoxlayır (net.js). */
function lookOf(l) {
  const o = { skin: {}, badge: id(l && l.badge) };
  if (l && l.skin && typeof l.skin === 'object')
    for (const [k, v] of Object.entries(l.skin).slice(0, 40)) if (id(k) && id(v)) o.skin[k] = v;
  return o;
}

export class Room {
  /**
   * @param {string} code otağın kodu
   * @param {object} o { now(): ms, rand(): [0,1), changed(): lobbi dəyişdi (yaddaşa yazmaq üçün) }
   */
  constructor(code, o) {
    this.code = code;
    this.now = o.now;
    this.rand = o.rand;
    this.changed = o.changed || (() => {});
    this.v = '';
    this.players = [null, null]; // 0 — otağın sahibi
    this.cfg = { map: 'rand', mode: 'pts', fac: 0 };
    this.state = 'new'; // new → lobby → load → play → lobby ...; dead
    this.match = 0;
    this.touched = this.now();
  }

  /* ---------- yaddaş: Durable Object yenidən başlasa, lobbi qalsın ---------- */
  save() {
    return {
      code: this.code,
      v: this.v,
      cfg: this.cfg,
      match: this.match,
      players: this.players.map(p => p && { token: p.token, name: p.name, look: p.look })
    };
  }
  static load(s, o) {
    const r = new Room(s.code, o);
    Object.assign(r, { v: s.v, cfg: s.cfg, match: s.match, state: 'lobby' });
    r.players = s.players.map(p => p && r.mkPlayer(p.token, p.name, p.look));
    return r;
  }
  mkPlayer(token, name, look) {
    return {
      token,
      name,
      look,
      conn: null,
      live: false,
      seen: this.now(),
      gone: this.now(),
      here: false,
      side: 0,
      wait: 0,
      bank: CMDS_PER_S
    };
  }

  /* ---------- göndərmək ---------- */
  tell(p, m) {
    if (!p || !p.conn) return;
    try {
      p.conn.send(typeof m === 'string' ? m : JSON.stringify(m));
    } catch {
      this.drop(p.conn);
    }
  }
  all(m) {
    const s = JSON.stringify(m);
    for (const p of this.players) this.tell(p, s);
  }
  /** Lobbinin vəziyyəti hər iki tərəfə. */
  sync() {
    this.players.forEach((p, i) =>
      this.tell(p, {
        t: 'room',
        code: this.code,
        you: i,
        state: this.state,
        cfg: this.cfg,
        players: this.players.map(q => q && { name: q.name, badge: q.look.badge, on: !!q.conn, here: q.here })
      })
    );
  }

  /* ---------- gələn mesajlar ---------- */
  /** Yeni bağlantının ilk mesajı "hi" olmalıdır. Qaytarır: qəbul olundumu. */
  join(conn, m) {
    const fail = e => {
      try {
        conn.send(JSON.stringify({ t: 'err', e }));
      } catch {}
      conn.close();
      return false;
    };
    const token = str(m.token, 64);
    if (this.state === 'dead' || token.length < 16) return fail('none');
    let p = this.players.find(q => q && q.token === token);
    if (!p) {
      if (this.state === 'new') this.v = str(m.v, 40);
      else if (this.v !== str(m.v, 40)) return fail('version');
      const i = this.players.indexOf(null);
      if (i < 0 || (this.state !== 'new' && this.state !== 'lobby')) return fail('full');
      p = this.players[i] = this.mkPlayer(token, '', null);
      if (this.state === 'new') this.state = 'lobby';
    } else if (this.v !== str(m.v, 40)) return fail('version'); // oyun bu arada yenilənib
    if (p.conn && p.conn !== conn) {
      const old = p.conn;
      p.conn = null;
      old.close(); // eyni oyunçunun köhnə bağlantısı
    }
    p.conn = conn;
    p.live = false;
    p.seen = this.now();
    p.gone = 0;
    if (this.state === 'lobby') {
      p.name = str(m.name, 16).trim() || 'Komandir';
      p.look = lookOf(m.look);
      this.changed();
    }
    this.sync();
    if (this.state === 'load' || this.state === 'play') this.tell(p, this.startMsg(p));
    this.tellWait();
    return true;
  }

  recv(conn, text) {
    const p = this.players.find(q => q && q.conn === conn);
    if (!p || typeof text !== 'string' || text.length > MAX_MSG) return;
    let m;
    try {
      m = JSON.parse(text);
    } catch {
      return;
    }
    if (!m || typeof m !== 'object') return;
    p.seen = this.touched = this.now();
    const host = p === this.players[0];
    switch (m.t) {
      case 'p': // yoxlama: müştəri gecikməni ölçür
        this.tell(p, { t: 'p', at: m.at });
        break;
      case 'cfg':
        if (!host || this.state !== 'lobby') break;
        this.cfg = {
          map: id(m.map) || this.cfg.map,
          mode: id(m.mode) || this.cfg.mode,
          fac: m.fac === 0 || m.fac === 1 ? m.fac : this.cfg.fac
        }; // gəlməyən sahə dəyişmir
        this.changed();
        this.sync();
        break;
      case 'go':
        if (host && this.state === 'lobby' && this.players.every(q => q && q.conn && q.here))
          this.start(id(m.map));
        break;
      case 'back': // nəticə ekranından lobbiyə qayıtdı
        if (this.state !== 'lobby' || p.here) break;
        p.here = true;
        this.sync();
        break;
      case 'need': // səhnə qurulub: bu növbədən sonrakıları göndər
        if (this.state === 'load' || this.state === 'play') this.sendLog(p, m.from | 0);
        break;
      case 'loaded': // çatdım, davam etmək olar
        p.ready = true;
        this.resume();
        break;
      case 'cmd':
        if (this.state === 'play' && p.bank >= 1 && m.c && typeof m.c === 'object') {
          p.bank--;
          this.queue.push([p.side, m.c]);
        }
        break;
      case 'hash':
        this.check(p, m.n | 0, m.h | 0);
        break;
      case 'over':
        this.finish();
        break;
      case 'bye':
        this.leave(p, 'left');
        break;
    }
  }

  /** Bağlantı kəsildi. */
  drop(conn) {
    const p = this.players.find(q => q && q.conn === conn);
    if (!p) return;
    p.conn = null;
    p.live = p.ready = false;
    p.gone = this.now();
    this.sync();
    this.tellWait();
  }

  /** Oyunçu otaqdan çıxır (özü, və ya vaxtında qayıtmadı). */
  leave(p, why) {
    const i = this.players.indexOf(p);
    if (i < 0) return;
    if (this.state === 'play') {
      // Son növbə: çıxan tərəf uduzur. Qalan telefon bunu adi əmr kimi, dəqiq addımda icra edir.
      this.queue.push([p.side, { k: 'end', why }]);
      this.turn();
      this.state = 'lobby';
    } else if (this.state === 'load') {
      this.state = 'lobby';
      this.all({ t: 'stop' });
    }
    this.players[i] = null;
    // Sahib çıxsa, qalan oyunçu sahib olur.
    if (!this.players[0] && this.players[1]) {
      this.players = [this.players[1], null];
      this.cfg = { ...this.cfg, fac: 1 - this.cfg.fac }; // öz tərəfi özündə qalsın
    }
    if (p.conn) {
      const c = p.conn;
      p.conn = null;
      c.close();
    }
    if (!this.players[0]) this.state = 'dead';
    this.changed();
    this.sync();
  }

  /* ---------- döyüş ---------- */
  start(map) {
    this.match++;
    this.state = 'load';
    this.seed = (this.rand() * 2147483646 + 1) | 0;
    // Xəritənin iki başı bir qədər fərqlidir: tərəflər hər döyüşdə püşklə bölünür.
    const flip = this.rand() < 0.5 ? 1 : 0;
    const [h, g] = this.players;
    h.side = flip;
    g.side = 1 - flip;
    for (const p of this.players)
      Object.assign(p, {
        here: false,
        ready: false,
        live: false,
        wait: 0,
        bank: CMDS_PER_S,
        seen: this.now()
      });
    this.map = this.cfg.map === 'rand' ? map || 'abseron' : this.cfg.map;
    this.queue = [];
    this.log = [];
    this.logSize = 0;
    this.n = 0; // göndərilmiş növbələrin sayı
    this.hashes = new Map();
    this.loadT = this.now();
    this.players.forEach(p => this.tell(p, this.startMsg(p)));
    this.sync();
  }
  startMsg(me) {
    const by = [0, 1].map(s => this.players.find(p => p.side === s)),
      hostSide = this.players[0].side,
      fac = [0, 0];
    fac[hostSide] = this.cfg.fac;
    fac[1 - hostSide] = 1 - this.cfg.fac; // rənglər qarışmasın deyə tərəflər həmişə fərqlidir
    return {
      t: 'start',
      m: this.match,
      me: me.side,
      seed: this.seed,
      map: this.map,
      mode: this.cfg.mode,
      fac,
      names: by.map(p => p.name),
      looks: by.map(p => p.look),
      have: this.n
    };
  }
  sendLog(p, from) {
    p.live = true;
    this.tell(p, { t: 'log', from, have: this.n, c: this.log.filter(([n]) => n >= from) });
  }
  /** Hər ikisi hazırdırsa döyüş başlayır və ya davam edir. */
  resume() {
    if (this.state !== 'load' && this.state !== 'play') return;
    if (!this.players.every(p => p && p.conn && p.live && p.ready)) return this.tellWait();
    this.state = 'play';
    this.t0 = this.now() - this.n * TURN_MS;
    this.all({ t: 'run' });
  }
  get running() {
    return this.state === 'play' && this.players.every(p => p && p.conn && p.ready);
  }
  /** Qalan oyunçuya: kimi və nə qədər gözləyirik. */
  tellWait() {
    if (this.state !== 'play') return;
    const p = this.players.find(q => q && !(q.conn && q.ready));
    if (p) this.all({ t: 'wait', side: p.side, left: Math.ceil(this.waitLeft(p) / 1000) });
  }
  waitLeft(p) {
    return Math.max(0, Math.min(WAIT_MS - (p.waitNow || 0), WAIT_ALL - p.wait));
  }

  turn() {
    const c = this.queue;
    this.queue = [];
    if (c.length) {
      this.log.push([this.n, c]);
      this.logSize += JSON.stringify(c).length;
    }
    const s = JSON.stringify(c.length ? { t: 't', n: this.n, c } : { t: 't', n: this.n });
    this.n++;
    for (const p of this.players) if (p && p.live) this.tell(p, s);
  }

  /** Taxtdan (~hər TURN_MS) çağırılır. */
  tick() {
    const now = this.now(),
      dt = Math.min(1000, now - (this.lastTick ?? now));
    this.lastTick = now;
    for (const p of [...this.players]) {
      if (!p) continue;
      p.bank = Math.min(CMDS_PER_S, p.bank + (dt / 1000) * CMDS_PER_S);
      if (p.conn && now - p.seen > SILENT_MS) {
        const c = p.conn;
        this.drop(c);
        c.close();
      }
      if (this.state === 'lobby' && !p.conn && now - p.gone > LOBBY_MS) this.leave(p, 'net');
    }
    if (this.state === 'load' && now - this.loadT > LOAD_MS) {
      this.state = 'lobby';
      this.all({ t: 'stop' });
      this.sync();
    }
    if (this.state !== 'play') return;
    if (!this.running) {
      const p = this.players.find(q => q && !(q.conn && q.ready));
      if (!p) return;
      p.wait += dt;
      p.waitNow = (p.waitNow || 0) + dt;
      if (this.waitLeft(p) <= 0) this.leave(p, 'net');
      return;
    }
    for (const p of this.players) p.waitNow = 0;
    // Taxt gecikə bilər: növbələrin sayı saatla hesablanır.
    let due = Math.floor((now - this.t0) / TURN_MS) - this.n;
    if (due > 20) {
      this.t0 = now - (this.n + 1) * TURN_MS;
      due = 1;
    }
    while (due-- > 0 && this.state === 'play') this.turn();
    if (this.n > MATCH_TURNS || this.logSize > MAX_LOG) this.abort('long');
  }

  /** İki telefonun vəziyyəti fərqlənirsə, döyüşün mənası qalmır: dayandırılır, heç kim uduzmur. */
  check(p, n, h) {
    if (this.state !== 'play') return;
    const a = this.hashes.get(n);
    if (!a) {
      this.hashes.set(n, { side: p.side, h });
      if (this.hashes.size > 200) this.hashes.delete(this.hashes.keys().next().value);
    } else if (a.side !== p.side) {
      this.hashes.delete(n);
      if (a.h !== h) this.abort('desync');
    }
  }
  abort(e) {
    this.all({ t: 'stop', e, n: this.n });
    this.finish();
  }
  finish() {
    if (this.state !== 'play') return;
    this.state = 'lobby';
    this.log = [];
    this.changed();
    this.sync();
  }

  /** Saat lazımdırmı: heç kim bağlı deyilsə və gözlənilən yoxdursa, dayandırmaq olar. */
  get idle() {
    return this.state === 'dead' || (this.state === 'lobby' && !this.players.some(p => p && p.conn));
  }
  /** Boş lobbi nə vaxt silinə bilər (ms). */
  get expires() {
    return Math.max(...this.players.filter(Boolean).map(p => p.gone || this.now()), this.touched) + LOBBY_MS;
  }
}
