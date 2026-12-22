/*
 * "Dostla oyna" serveri — Cloudflare Workers. Hər otaq ayrı Durable Object-dir (GameRoom); məntiq room.js-dədir.
 *
 *   wss://<server>/new       yeni otaq: server 6 rəqəmli boş kod seçir
 *   wss://<server>/r/123456  koda görə qoşulmaq (və ya döyüşə qayıtmaq)
 */
import { DurableObject } from 'cloudflare:workers';
import { Room, TURN_MS } from './room.js';

const bad = (status, text) => new Response(text, { status });

export default {
  async fetch(req, env) {
    const { pathname } = new URL(req.url);
    if (pathname === '/') return new Response('Neft və Külək: oyun serveri işləyir.\n');
    if (req.headers.get('Upgrade') !== 'websocket') return bad(426, 'websocket');
    // Yalnız oyunun öz ünvanlarından (wrangler.jsonc → ORIGINS; boşdursa hamısı).
    const allow = (env.ORIGINS || '').split(',').filter(Boolean);
    if (allow.length && !allow.includes(req.headers.get('Origin') || '')) return bad(403, 'origin');

    const room = code => env.ROOMS.get(env.ROOMS.idFromName(code), { locationHint: 'eeur' });
    if (pathname === '/new') {
      for (let i = 0; i < 6; i++) {
        const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1_000_000).padStart(6, '0');
        const r = await room(code).fetch(`https://room/${code}?new`, req);
        if (r.status !== 409) return r; // 409 — bu kod məşğuldur
      }
      return bad(503, 'busy');
    }
    const m = /^\/r\/(\d{6})$/.exec(pathname);
    return m ? room(m[1]).fetch(`https://room/${m[1]}`, req) : bad(404, 'path');
  }
};

export class GameRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.room = null;
    this.timer = null;
    this.hooks = { now: () => Date.now(), rand: () => Math.random(), changed: () => this.save() };
    ctx.blockConcurrencyWhile(async () => {
      const s = await ctx.storage.get('lobby');
      if (s) this.room = Room.load(s, this.hooks);
    });
  }

  async fetch(req) {
    const u = new URL(req.url),
      code = u.pathname.slice(1),
      used = this.room && this.room.state !== 'dead';
    if (u.search === '?new') {
      if (used) return bad(409, 'used');
      this.room = new Room(code, this.hooks);
    }
    const [client, ws] = Object.values(new WebSocketPair());
    ws.accept();
    const conn = {
      send: t => ws.send(t),
      close: () => {
        try {
          ws.close(1000);
        } catch {}
      }
    };
    if (!this.room || this.room.state === 'dead') {
      conn.send(JSON.stringify({ t: 'err', e: 'none' }));
      conn.close();
      return new Response(null, { status: 101, webSocket: client });
    }
    const room = this.room;
    let inRoom = false;
    ws.addEventListener('message', ev => {
      if (inRoom) return room.recv(conn, ev.data);
      try {
        const m = JSON.parse(ev.data);
        if (m && m.t === 'hi') inRoom = room.join(conn, m);
      } catch {}
    });
    const gone = () => {
      if (inRoom) room.drop(conn);
      inRoom = false;
      this.run();
    };
    ws.addEventListener('close', gone);
    ws.addEventListener('error', gone);
    this.run();
    return new Response(null, { status: 101, webSocket: client });
  }

  /** Taxt yalnız otaqda kimsə olanda işləyir (işləyən vaxt pulludur). */
  run() {
    if (this.timer) return;
    this.timer = setInterval(() => {
      this.room.tick();
      if (!this.room.idle) return;
      clearInterval(this.timer);
      this.timer = null;
      this.save();
    }, TURN_MS);
  }

  /** Lobbi yaddaşda qalır ki, kodu göndərmək üçün oyundan çıxan oyunçu otağını itirməsin. */
  async save() {
    const r = this.room;
    if (r.state === 'dead' || !r.players[0]) {
      await this.ctx.storage.deleteAlarm();
      await this.ctx.storage.deleteAll();
    } else {
      await this.ctx.storage.put('lobby', r.save());
      await this.ctx.storage.setAlarm(r.expires + 1000);
    }
  }
  async alarm() {
    if (!this.room) return;
    this.room.tick();
    if (this.room.state !== 'dead') await this.save();
  }
}
