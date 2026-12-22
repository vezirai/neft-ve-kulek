/*
 * "Dostla oyna" testi, iki hissə:
 *
 *   1. Determinizm: iki səhifə eyni əmrləri müxtəlif tərəfdən (S.me 0 və 1), müxtəlif kamera, seçim və sürətlə
 *      oynadır; vəziyyətin izi (simHash) hər 2 saniyədə bir-bir müqayisə olunur. Server lazım deyil.
 *   2. Bütöv döyüş həqiqi serverlə: dəvət keçidi, zəif şəbəkə, bağlantının qırılması, səhifənin yenidən açılması,
 *      təslim, otağa qayıtmaq, təkrar döyüş, rəqibin çıxması.
 *
 *   npm run dev · npm run server · npm run test:net [-- det|room]
 */
import fs from 'node:fs';
import { chromium } from 'playwright-core';

const URL0 = process.env.GAME_URL || 'http://localhost:5173/';
const CHROME =
  process.env.CHROME ||
  [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
  ].find(f => fs.existsSync(f));
const only = process.argv[2];
const browser = await chromium.launch({ executablePath: CHROME });
const T0 = Date.now(),
  errors = [];
let bad = 0;
const say = (ok, name, more = '') => {
  if (!ok) bad++;
  console.log(`${ok ? '✓' : '✗'} ${name}${more ? '  ' + more : ''}`);
};

async function newPage(name, ctx) {
  ctx = ctx || (await browser.newContext({ viewport: { width: 900, height: 500 } }));
  const page = await ctx.newPage();
  page.on('pageerror', e => errors.push(`${name}: ${e.message}`));
  await page.addInitScript(() => {
    localStorage.setItem('neft-tut', '1');
    localStorage.setItem('neft-tour', '1');
  });
  // Şəkil və səs hesaba aid deyil: yüklənməsə, test tez bitir.
  await page.route('**/*', r =>
    ['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue()
  );
  return page;
}

/* ---------- səhifənin içində işləyən bot: tərəfin bir əmri (öz təsadüfi ədədləri ilə) ---------- */
const BOT = `(() => {
  const G = Game._dbg, T = 32;
  let s = 1;
  const R = () => (s = (s * 48271) % 2147483647) / 2147483647, pick = a => a[(R() * a.length) | 0];
  window.botSeed = v => (s = v);
  window.bot = t => {
    const S = G.S, pl = S.P[t], out = [], L = Game.LIST[S.fac[t]];
    const mine = S.ents.filter(e => !e.dead && e.team === t), foe = S.ents.filter(e => !e.dead && e.team !== t),
      us = mine.filter(e => e.cat === 'u'), bs = mine.filter(e => e.cat === 'b'), hq = bs.find(b => b.type === 'hq');
    const mcv = us.find(u => u.type === 'mcv');
    if (mcv) out.push(R() < 0.7 ? { k: 'dep', id: mcv.id } : { k: 'mv', ids: [mcv.id], x: mcv.x + (R() - 0.5) * 200, y: mcv.y + (R() - 0.5) * 200 });
    if (hq && !pl.bq) out.push({ k: 'bld', b: L.b.find(b => !bs.some(q => q.type === b)) || pick(L.b) });
    if (hq && pl.bq && pl.bq.done)
      for (let i = 0; i < 8; i++) out.push({ k: 'plc', b: pl.bq.type, x: hq.tx + Math.round((R() - 0.5) * 22), y: hq.ty + Math.round((R() - 0.5) * 22) });
    for (let i = 0; i < 2; i++) out.push({ k: 'trn', u: pick(L.u) });
    const grp = us.filter(u => u.type !== 'harv' && u.type !== 'mcv' && R() < 0.4).map(u => u.id), q = R();
    if (grp.length && foe.length) {
      const e = pick(foe), c = us.find(u => Game.U[u.type].cargo);
      if (q < 0.45) out.push({ k: 'mv', ids: grp, x: e.x, y: e.y, a: 1 });
      else if (q < 0.6) out.push({ k: 'atk', ids: grp, id: e.id });
      else if (q < 0.7) out.push({ k: 'mv', ids: grp, x: R() * 2048, y: R() * 1536 });
      else if (q < 0.75) out.push({ k: 'bak', ids: grp });
      else if (q < 0.85 && c) out.push({ k: 'brd', ids: grp, id: c.id });
      else if (q < 0.9) out.push({ k: 'unl', ids: us.map(u => u.id) });
      else if (S.PTS.length) { const p = pick(S.PTS); out.push({ k: 'mv', ids: grp, x: (p.x ?? p[0]), y: (p.y ?? p[1]), a: 1 }); }
      if (pl.sup) out.push({ k: 'sup', x: e.x, y: e.y });
    }
    if (bs.length && R() < 0.15) {
      const b = pick(bs);
      out.push(pick([{ k: 'rep', id: b.id, on: true }, { k: 'rly', id: b.id, x: R() * 2048, y: R() * 1536 }, { k: 'rel', id: b.id, x: b.tx + 3, y: b.ty + 1 }, { k: 'tup', on: true }]));
    }
    if (R() < 0.05) out.push(pick([null, 5, { k: 'zz' }, { k: 'mv', ids: 'x', x: 1, y: 1 }, { k: 'atk', ids: [1, 2], id: {} }, { k: 'plc', b: 'hq', x: 1e9, y: 1 }, { k: 'trn', u: '__proto__' }, { k: 'constructor' }]));
    return out;
  };
})()`;

/* ---------- 1. determinizm ---------- */
async function det(map, mode, fac, minutes) {
  const name = `det ${map}/${mode}`,
    m = {
      m: 1,
      seed: 4242 + map.length,
      map,
      mode,
      fac,
      names: ['A', 'B'],
      looks: [{ skin: { tank: 'odlar-yurdu', bunker: 'odlar-yurdu' }, badge: 'odlar-yurdu' }, {}]
    };
  const pages = await Promise.all([newPage(name + ' A'), newPage(name + ' B')]);
  await Promise.all(
    pages.map(async (p, me) => {
      await p.goto(URL0);
      await p.waitForFunction(() => window.Game && Game._dbg && Game.LIST);
      await p.evaluate(BOT);
      await p.evaluate(
        ([m, me]) => {
          document.querySelectorAll('.screen').forEach(s => (s.hidden = true));
          const G = Game._dbg;
          window.H = [];
          window.N = new G.Net({ ...m, me }, x => x.t === 'hash' && H.push(x.h));
          Game.startNet(N);
          // Döyüşün son mərhələsi tez gəlsin: pul və səviyyə.
          for (const p of G.S.P) Object.assign(p, { credits: 60000, tier: 3 });
        },
        [m, me]
      );
    })
  );
  // Bot yalnız simulyasiyaya baxır, ona görə hər səhifə əmrləri özü hesablayır: vəziyyət bir az fərqlənsə, əmrlər də
  // fərqlənəcək və fərq dərhal böyüyəcək.
  await Promise.all(
    pages.map((p, me) =>
      p.evaluate(
        async ([turns, me]) => {
          const G = Game._dbg,
            S = G.S;
          botSeed(99);
          for (let n = 0; n < turns && !S.over; n++) {
            const c = [];
            for (const t of [0, 1]) if (n % 7 === t * 3) for (const o of bot(t)) c.push([t, o]);
            N.turn(n, c.length ? JSON.parse(JSON.stringify(c)) : undefined);
            while (N.left > 0 && !S.over) N.step(G.update);
            // İkinci telefonun öz işləri: kamera, seçim, toxunuş, səssiz rejim. Hesaba təsir etməməlidir.
            if (me && n % 9 === 0) {
              G.cam.z = 0.7 + (n % 6) * 0.2;
              const e = S.ents[(n * 7) % S.ents.length];
              if (e) {
                G.center(e.x, e.y);
                S.sel = n % 2 ? [e] : [];
                if (n % 4 === 0) G.click(e.x + 40, e.y);
              }
              N.fast = n % 5 === 0;
            }
            if (n % (me ? 40 : 60) === 0) await new Promise(r => requestAnimationFrame(r));
          }
        },
        [minutes * 600, me]
      )
    )
  );
  const [a, b] = await Promise.all(
    pages.map(p =>
      p.evaluate(() => {
        const S = Game._dbg.S,
          types = {};
        for (const e of S.ents) types[e.type] = (types[e.type] || 0) + 1;
        return {
          H,
          tick: N.tick,
          over: N.winner,
          n: S.ents.length,
          kinds: Object.keys(types).length,
          k: S.stats.killed + S.stats.lost
        };
      })
    )
  );
  const at = a.H.findIndex((h, i) => h !== b.H[i]);
  say(
    a.H.length > 10 && a.H.length === b.H.length && at < 0 && a.over === b.over,
    name,
    `${a.H.length} iz, ${(a.tick / 3600).toFixed(1)} dəq, ${a.n} obyekt (${a.kinds} növ), itki ${a.k}` +
      (a.over === null ? '' : `, qalib ${a.over}`) +
      (at < 0 ? '' : `; FƏRQ ${at * 2 + 2}-ci saniyədə`) +
      (a.H.length === b.H.length ? '' : `; uzunluq ${b.H.length}`)
  );
  for (const p of pages) await p.context().close();
}

/* ---------- 2. serverlə bütöv döyüş ---------- */
/** Serverlə bağlantını gecikdirən və kəsən aralıq. lose: itən növbələrin payı (oyun onları yenidən istəməlidir). */
async function wire(page, lag, jitter, lose = 0) {
  const w = { cut: false, cur: null };
  await page.routeWebSocket(/\/net\/|:8787\//, ws => {
    if (w.cut) return ws.close();
    const srv = ws.connectToServer();
    // Növbə: gecikmə dəyişir, sıra isə pozulmur (TCP kimi).
    const pipe = out => {
      let last = 0,
        tail = Promise.resolve();
      return m => {
        last = Math.max(last, Date.now() + lag + Math.random() * jitter);
        const at = last;
        tail = tail
          .then(() => new Promise(r => setTimeout(r, Math.max(0, at - Date.now()))))
          .then(() => w.cur === ws && out(m));
      };
    };
    const up = pipe(m => srv.send(m)),
      down = pipe(m => ws.send(m));
    ws.onMessage(up);
    srv.onMessage(m => {
      if (!(Math.random() < lose && String(m).startsWith('{"t":"t"'))) down(m);
    });
    // Səhifə bağlantını özü bağlayanda yoldakı mesajlar da çatır (həqiqi WebSocket kimi).
    ws.onClose(() => setTimeout(() => srv.close(), lag + jitter + 50));
    w.cur = ws;
    w.kill = () => {
      w.cur = null;
      ws.close();
      srv.close();
    };
  });
  return w;
}
const inGame = p =>
  p.waitForFunction(() => Game._dbg.S.running && Game._dbg.S.NET && Game._dbg.S.NET.tick > 0, null, {
    timeout: 20000
  });
const text = (p, id) => p.evaluate(id => document.getElementById(id).textContent.trim(), id);
const until = (p, f, arg, ms = 15000) => p.waitForFunction(f, arg, { timeout: ms, polling: 50 });
/** Botu işə salır və izləri yığır. */
const play = (p, seed) =>
  p.evaluate(
    ([src, seed]) => {
      if (!window.bot) (0, eval)(src);
      botSeed(seed);
      const N = Game._dbg.S.NET;
      if (!N.spied) {
        N.spied = true;
        window.H = {};
        const post = N.post;
        N.post = m => {
          if (m.t === 'hash') H[m.n] = m.h;
          post(m);
        };
      }
      clearInterval(window.botT);
      window.botT = setInterval(() => {
        const S = Game._dbg.S;
        if (S.NET && !S.over && !S.NET.fast) for (const c of bot(S.me).slice(0, 8)) Game._dbg.issue(c);
      }, 400);
    },
    [BOT, seed]
  );
/** Uğursuzluqda: səhifədə nə baş verir. */
const state = p =>
  p.evaluate(() => {
    const S = Game._dbg.S,
      N = S.NET;
    return JSON.stringify({
      net: N && { tick: N.tick, have: N.have, winner: N.winner, joining: N.joining, stall: N.stall },
      H: window.H,
      over: S.over,
      run: S.running,
      bar: document.getElementById('netBar').textContent,
      end: document.getElementById('endScr').textContent.slice(0, 160),
      msg: document.getElementById('frMsg').textContent
    });
  });
async function same(name, A, B, min) {
  const [a, b] = await Promise.all([A, B].map(p => p.evaluate(() => H)));
  const ks = Object.keys(a).filter(k => k in b),
    diff = ks.filter(k => a[k] !== b[k]),
    ok = ks.length >= min && !diff.length;
  say(ok, name, `${ks.length} iz eyni` + (diff.length ? `; FƏRQ: ${diff[0]}` : ''));
  if (!ok) for (const p of [A, B]) console.log('   ', await state(p));
}

const enter = async (p, url) => {
  await p.goto(url);
  await until(p, () => document.getElementById('loadScr')?.hidden !== false);
  await p.click('#tapStart');
};
const canGo = p => until(p, () => !document.getElementById('frGo').disabled);
const start = async (A, B, seeds) => {
  await A.click('#frGo');
  await Promise.all([inGame(A), inGame(B)]);
  await Promise.all([play(A, seeds), play(B, seeds + 4)]);
};
async function hostRoom(p) {
  await enter(p, URL0);
  await p.click('#bFr');
  await p.click('#frNew');
  await until(p, () => /\d{3} \d{3}/.test(document.getElementById('frCodeB').textContent));
  return (await text(p, 'frCodeB')).replace(' ', '');
}

/** Otaq, zəif şəbəkə, bağlantının qırılması, oyunun yenidən açılması. */
async function roomA() {
  const A = await newPage('sahib'),
    ctxB = await browser.newContext({ viewport: { width: 780, height: 360 } });
  let B = await newPage('qonaq', ctxB);
  await wire(A, 15, 20);
  let wb = await wire(B, 70, 90, 0.03);
  const code = await hostRoom(A);
  say(await A.isDisabled('#frGo'), 'otaq açıldı, rəqibsiz başlamaq olmur', code);

  // Yanlış kod
  const C = await newPage('yad');
  await enter(C, URL0 + '?otaq=' + (code === '000001' ? '000002' : '000001'));
  await until(C, () => document.getElementById('frMsg').textContent);
  say(/yoxdur/.test(await text(C, 'frMsg')), 'olmayan otaq: aydın mesaj', await text(C, 'frMsg'));

  // Dəvət keçidi
  await enter(B, URL0 + '?otaq=' + code);
  await until(B, () => !document.getElementById('frRoom').hidden);
  await canGo(A);
  say(await B.isDisabled('#frGo'), 'dəvət keçidi ilə qoşuldu, yalnız sahib başlada bilər');

  // Üçüncü adam
  await C.fill('#frCode', code);
  await C.click('#frJoin');
  await until(C, () => /iki oyunçu/.test(document.getElementById('frMsg').textContent));
  say(true, 'üçüncü adam otağa girə bilmir');
  await C.context().close();

  // Ayarlar
  await A.click('#frModes [data-m="hq"]');
  await A.click('#frFacs [data-f="1"]');
  await A.click('#frMaps [data-m="abseron"]');
  await until(
    B,
    () =>
      document.querySelector('#frModes .on')?.dataset.m === 'hq' &&
      document.querySelector('#frMaps .on')?.dataset.m === 'abseron'
  );
  const facs = [await text(A, 'frMeS'), await text(B, 'frMeS')];
  say(facs[0] === 'Dəmir Birlik' && facs[1] === 'Yaşıl Cəbhə', 'ayarlar qonağa da çatır', facs.join(' / '));

  await start(A, B, 5);
  const st = await Promise.all(
    [A, B].map(p => p.evaluate(() => [Game._dbg.S.me, Game._dbg.S.fac[Game._dbg.S.me], Game._dbg.S.MODE]))
  );
  say(
    st[0][0] !== st[1][0] && st[0][1] === 'iron' && st[1][1] === 'green' && st[0][2] === 'hq',
    'döyüş başladı',
    JSON.stringify(st)
  );
  await A.waitForTimeout(9000);
  await same('zəif şəbəkə (70–160 ms) ilə eyni döyüş', A, B, 3);
  const lag = await Promise.all([A, B].map(p => p.evaluate(() => Game._dbg.S.NET.left)));
  say(Math.max(...lag) < 40, 'heç bir tərəf geridə qalmır', `gözləyən addımlar ${lag}`);

  // Bağlantı qırılır
  wb.cut = true;
  wb.kill();
  await until(A, () => /gözlənilir/.test(document.getElementById('netBar').textContent));
  await until(B, () => /bərpa/.test(document.getElementById('netBar').textContent));
  const bars = [await text(A, 'netBar'), await text(B, 'netBar')];
  await A.waitForTimeout(700);
  const t1 = await A.evaluate(() => Game._dbg.S.NET.tick);
  await A.waitForTimeout(1500);
  const t2 = await A.evaluate(() => Game._dbg.S.NET.tick);
  say(t1 === t2, 'bağlantı qırılanda döyüş gözləyir', bars.join(' | '));
  wb.cut = false;
  await until(A, t => Game._dbg.S.NET.tick > t + 120, t2);
  await A.waitForTimeout(2500);
  await same('bağlantı qayıtdı, döyüş davam edir', A, B, 5);

  // Səhifə bağlanıb yenidən açılır
  await B.close();
  B = await newPage('qonaq 2', ctxB);
  wb = await wire(B, 40, 40);
  await enter(B, URL0);
  await inGame(B);
  await play(B, 77);
  await until(B, () => !Game._dbg.S.NET.joining && !Game._dbg.S.NET.fast);
  await A.waitForTimeout(5000);
  await same('oyunu bağlayıb açan oyunçu döyüşə qayıtdı', A, B, 3);

  await A.context().close();
  await ctxB.close();
}

/** Kodla qoşulmaq, təslim, otağa qayıtmaq, təkrar döyüş, rəqibin çıxması. */
async function roomB() {
  const A = await newPage('sahib B'),
    B = await newPage('qonaq B');
  const [wa] = await Promise.all([wire(A, 15, 20), wire(B, 30, 40)]);
  const [code] = await Promise.all([hostRoom(A), enter(B, URL0)]);
  await B.click('#bFr');
  // fill() yox, həqiqi klaviatura: fill xananın yazıya bağlı olduğunu görmür.
  await B.click('#frCode');
  await B.keyboard.type(code.slice(0, 3) + ' ' + code.slice(3));
  // Sahib kodu göndərmək üçün oyundan çıxıb: bağlantısı yoxdur, dost isə qoşulur.
  wa.cut = true;
  wa.kill();
  await B.press('#frCode', 'Enter');
  await until(B, () => document.getElementById('frFoeS').textContent === 'Bağlantısı yoxdur');
  wa.cut = false;
  await canGo(A);
  say(true, 'sahib kodu göndərib qayıdır, dostu otaqdadır');
  await start(A, B, 31);
  await A.waitForTimeout(2500);

  // Təslim
  await B.click('#bMenu');
  say(
    /arxada/.test(await text(B, 'pauseNote')) && (await B.isHidden('#pauseAgain')),
    'onlaynda menyu döyüşü dayandırmır'
  );
  await B.click('#pauseExit');
  await B.click('#pauseExit');
  await Promise.all([A, B].map(p => until(p, () => !document.getElementById('endScr').hidden)));
  const ends = await Promise.all([A, B].map(p => text(p, 'endScr')));
  say(/təslim/i.test(ends[0]) && /Məğlubiyyət/.test(ends[1]), 'təslim: biri udur, biri uduzur');

  // Otağa qayıtmaq və təkrar döyüş
  await A.click('#endScr [data-a="room"]');
  await until(A, () => !document.getElementById('frRoom').hidden);
  say(await A.isDisabled('#frGo'), 'rəqib qayıdana qədər başlamaq olmur', await text(A, 'frFoeS'));
  await B.click('#endScr [data-a="room"]');
  await canGo(A);
  await A.click('#frModes [data-m="annih"]');
  await start(A, B, 15);
  await A.waitForTimeout(4500);
  await same('təkrar döyüş', A, B, 2);

  // Rəqib çıxır (pəncərə bağlanmır, menyuya qayıdır)
  await A.evaluate(() => Game.onExit());
  await until(B, () => !document.getElementById('endScr').hidden);
  const e2 = await text(B, 'endScr');
  say(!/Məğlubiyyət/.test(e2), 'rəqib çıxdı: qalan tərəf qalibdir', e2.replace(/\s+/g, ' ').slice(0, 120));
  await B.click('#endScr [data-a="room"]');
  await until(B, () => !document.getElementById('frRoom').hidden);
  say(
    !(await B.evaluate(() => document.getElementById('frRoom').classList.contains('guest'))),
    'qalan oyunçu otağın sahibi oldu'
  );
  await A.context().close();
  await B.context().close();
}

try {
  const jobs = [];
  if (only !== 'det') jobs.push(roomA(), roomB());
  if (only !== 'room')
    jobs.push(
      det('abseron', 'pts', [0, 1], 4),
      det('liman', 'hq', [1, 0], 3).then(() => det('korfez', 'oil', [0, 1], 3))
    );
  await Promise.all(jobs);
} catch (e) {
  say(false, 'test yarımçıq qaldı', e.message.split('\n').slice(0, 3).join(' '));
}
await browser.close();
for (const e of new Set(errors)) say(false, 'səhifə xətası', e);
console.log(`${bad ? bad + ' uğursuz' : 'Hamısı keçdi'} (${((Date.now() - T0) / 1000).toFixed(0)} s)`);
process.exit(bad ? 1 : 0);
