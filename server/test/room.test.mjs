/* Otaq məntiqinin testləri: saxta saat və saxta bağlantılar, şəbəkə yoxdur.  npm test */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Room, TURN_MS } from '../src/room.js';

const TOK = i => 'token-'.padEnd(20, String(i));
class Peer {
  constructor(w, i) {
    Object.assign(this, { w, i, got: [], open: false });
  }
  conn() {
    const me = this;
    return (this.c = {
      send(t) {
        me.got.push(JSON.parse(t));
      },
      close() {
        if (me.c === this) me.open = false;
      }
    });
  }
  hi(o = {}) {
    this.open = true;
    const ok = this.w.room.join(this.conn(), {
      t: 'hi',
      v: 'A',
      token: TOK(this.i),
      name: 'P' + this.i,
      ...o
    });
    this.say({ t: 'back' });
    return ok;
  }
  say(m) {
    this.w.room.recv(this.c, JSON.stringify(m));
  }
  cut() {
    const c = this.c;
    this.open = false;
    this.w.room.drop(c);
  }
  of(t) {
    return this.got.filter(m => m.t === t);
  }
  last(t) {
    return this.of(t).at(-1);
  }
}
function world(rnd = 0.7) {
  const w = { t: 1e6 };
  w.room = new Room('123456', { now: () => w.t, rand: () => rnd });
  w.a = new Peer(w, 1);
  w.b = new Peer(w, 2);
  /** Vaxtı irəli çəkir; açıq bağlantılar 2 saniyədən bir "p" göndərir. */
  w.run = ms => {
    for (const e = w.t + ms; w.t < e;) {
      w.t += TURN_MS;
      if (w.t % 2000 === 0) for (const p of [w.a, w.b]) if (p.open) p.say({ t: 'p', at: w.t });
      w.room.tick();
    }
  };
  return w;
}
function playing(rnd) {
  const w = world(rnd);
  w.a.hi();
  w.b.hi();
  w.a.say({ t: 'go', map: 'kur' });
  for (const p of [w.a, w.b]) {
    p.say({ t: 'need', from: 0 });
    p.say({ t: 'loaded' });
  }
  return w;
}

test('lobbi: iki oyunçu, üçüncü sığmır, versiya fərqi rədd olunur', () => {
  const w = world();
  assert.ok(w.a.hi());
  assert.deepEqual(w.a.last('room').players.map(Boolean), [true, false]);
  const old = new Peer(w, 9);
  assert.equal(old.hi({ v: 'B' }), false);
  assert.equal(old.last('err').e, 'version');
  assert.ok(w.b.hi());
  assert.equal(w.a.last('room').players[1].name, 'P2');
  const c = new Peer(w, 3);
  assert.equal(c.hi(), false);
  assert.equal(c.last('err').e, 'full');
});

test('ayarları yalnız otağın sahibi dəyişir, döyüşü yalnız o başladır', () => {
  const w = world();
  w.a.hi();
  w.a.say({ t: 'go' });
  assert.equal(w.room.state, 'lobby', 'tək başlamaq olmaz');
  w.b.hi();
  w.b.say({ t: 'cfg', map: 'x', mode: 'hq', fac: 1 });
  w.b.say({ t: 'go' });
  assert.equal(w.room.cfg.mode, 'pts');
  assert.equal(w.room.state, 'lobby');
  w.a.say({ t: 'cfg', map: 'qafqaz', mode: 'hq', fac: 1 });
  assert.deepEqual(w.b.last('room').cfg, { map: 'qafqaz', mode: 'hq', fac: 1 });
});

test('başlanğıc: eyni toxum, fərqli tərəflər və fraksiyalar', () => {
  for (const rnd of [0.2, 0.8]) {
    const w = playing(rnd),
      A = w.a.last('start'),
      B = w.b.last('start');
    assert.equal(A.seed, B.seed);
    assert.notEqual(A.me, B.me);
    assert.deepEqual(A.fac, B.fac);
    assert.equal(A.fac[A.me], 0, 'sahib öz tərəfini alır');
    assert.equal(A.fac[B.me], 1);
    assert.deepEqual(A.names, B.names);
    assert.equal(A.names[A.me], 'P1');
  }
});

test('növbələr ardıcıldır, əmrlər hər iki tərəfə eyni növbədə çatır', () => {
  const w = playing();
  w.run(1000);
  w.a.say({ t: 'cmd', c: { k: 'mv', ids: [1], x: 5, y: 6 } });
  w.b.say({ t: 'cmd', c: { k: 'dep', id: 2 } });
  w.run(1000);
  const ta = w.a.of('t');
  assert.deepEqual(ta, w.b.of('t'));
  assert.deepEqual(
    ta.map(m => m.n),
    ta.map((_, i) => i)
  );
  assert.ok(Math.abs(ta.length - 20) <= 1, 'saniyədə 10 növbə: ' + ta.length);
  const c = ta.filter(m => m.c);
  assert.equal(c.length, 1);
  assert.deepEqual(
    c[0].c.map(([s, q]) => [s, q.k]),
    [
      [w.a.last('start').me, 'mv'],
      [w.b.last('start').me, 'dep']
    ]
  );
});

test('bağlantı qırılır: döyüş dayanır, qayıdan oyunçu buraxdığı növbələri alır', () => {
  const w = playing();
  w.run(2000);
  w.a.say({ t: 'cmd', c: { k: 'x1' } });
  w.run(300);
  const had = w.b.of('t').length;
  w.b.cut();
  const at = w.room.n;
  w.run(5000);
  assert.equal(w.room.n, at, 'gözləyəndə növbə getmir');
  assert.equal(w.a.last('wait').side, w.b.last('start').me);
  w.b.hi();
  assert.equal(w.b.last('start').m, 1);
  w.b.say({ t: 'need', from: had - 3 });
  assert.equal(w.b.last('log').have, at);
  w.run(1000);
  assert.equal(w.room.n, at, 'çatmayınca davam etmir');
  w.b.say({ t: 'loaded' });
  w.run(1000);
  assert.ok(w.room.n >= at + 9);
  assert.equal(w.b.of('t').at(-1).n, w.a.of('t').at(-1).n);
});

test('səhifəni yenidən açan bütün əmrləri alır', () => {
  const w = playing();
  for (let i = 0; i < 5; i++) {
    w.a.say({ t: 'cmd', c: { k: 'c' + i } });
    w.run(700);
  }
  w.b.cut();
  w.b.got = [];
  w.b.hi();
  w.b.say({ t: 'need', from: 0 });
  assert.deepEqual(
    w.b.last('log').c.map(([, c]) => c[0][1].k),
    ['c0', 'c1', 'c2', 'c3', 'c4']
  );
});

test('qayıtmayan oyunçu uduzur, çıxan dərhal uduzur', () => {
  const w = playing();
  w.run(500);
  w.b.cut();
  w.run(91_000);
  const e = w.a
    .of('t')
    .filter(m => m.c)
    .at(-1).c[0];
  assert.deepEqual(e, [w.b.last('start').me, { k: 'end', why: 'net' }]);
  assert.equal(w.room.players[1], null);

  const q = playing();
  q.run(500);
  q.a.say({ t: 'bye' });
  assert.equal(q.b.of('t').at(-1).c[0][1].why, 'left');
  assert.equal(q.room.players[0].name, 'P2', 'qalan oyunçu sahib olur');
  assert.equal(q.room.cfg.fac, 1, 'öz fraksiyası özündə qalır');
});

test('susan bağlantı (telefon yuxuda) kəsilmiş sayılır', () => {
  const w = playing();
  w.run(500);
  w.b.open = false; // "p" gəlmir, amma soket bağlanmayıb
  w.run(11_000);
  assert.ok(w.a.last('wait'));
});

test('vəziyyət fərqi: döyüş dayanır; eyni olanda davam edir', () => {
  const w = playing();
  w.run(500);
  w.a.say({ t: 'hash', n: 20, h: 5 });
  w.b.say({ t: 'hash', n: 20, h: 5 });
  assert.equal(w.room.state, 'play');
  w.b.say({ t: 'hash', n: 40, h: 7 });
  w.a.say({ t: 'hash', n: 40, h: 8 });
  assert.equal(w.a.last('stop').e, 'desync');
  assert.equal(w.room.state, 'lobby');
});

test('bitən döyüşdən sonra otaq qalır və yenidən başlamaq olur', () => {
  const w = playing();
  w.run(500);
  w.a.say({ t: 'over', w: 0 });
  w.b.say({ t: 'over', w: 0 });
  assert.equal(w.a.last('room').state, 'lobby');
  w.a.say({ t: 'back' });
  w.a.say({ t: 'go', map: 'kur' });
  assert.equal(w.room.state, 'lobby', 'dostu hələ nəticəyə baxır');
  w.b.say({ t: 'back' });
  w.a.say({ t: 'go', map: 'kur' });
  assert.equal(w.b.last('start').m, 2);
});

test('lobbi yaddaşdan bərpa olunur, vaxtı keçəndə silinir', () => {
  const w = world();
  w.a.hi();
  w.a.cut();
  assert.ok(w.room.idle);
  const s = JSON.parse(JSON.stringify(w.room.save()));
  w.room = Room.load(s, { now: () => w.t, rand: () => 0.5 });
  w.run(60_000);
  assert.ok(w.b.hi());
  assert.ok(w.a.hi());
  assert.equal(w.a.last('room').you, 0);
  w.a.cut();
  w.b.cut();
  w.run(16 * 60_000);
  assert.equal(w.room.state, 'dead');
});

test('zibil mesajlar və əmr seli otağı sındırmır', () => {
  const w = playing();
  for (const x of [
    '',
    '{',
    'null',
    '[]',
    '5',
    '{"t":"cmd"}',
    '{"t":"cmd","c":5}',
    '{"t":"need","from":"x"}',
    'x'.repeat(9000)
  ])
    w.room.recv(w.a.c, x);
  w.room.recv(w.a.c, { t: 'cmd' });
  for (let i = 0; i < 500; i++) w.a.say({ t: 'cmd', c: { k: 'mv' } });
  w.run(200);
  const n = w.b.of('t').flatMap(m => m.c || []).length;
  assert.ok(n > 0 && n <= 30, 'bir anda ən çoxu ~25 əmr: ' + n);
});
