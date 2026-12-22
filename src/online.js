/*
 * "Dostla oyna": otaq ekranı və serverlə bağlantı. Oyunun özü — src/game/net.js, server — server/.
 *
 * Bağlantı qırılsa, özü yenidən qoşulur; otağın kodu və oyunçunun açarı yadda qalır, ona görə oyunu bağlayıb açan
 * oyunçu da döyüşə qayıdır. Server ünvanı — netcfg.js.
 */
import { Net } from './game/net.js';
import { mapCards } from './mapcards.js';
import { SRV, online } from './netcfg.js';

const $ = id => document.getElementById(id);
const KEY = 'neft-net',
  BACK_MS = 3 * 60_000, // yarımçıq döyüşə qayıtmaq mümkün olan vaxt (server: WAIT_ALL)
  DEAD_MS = 7_000; // serverdən bu qədər səs çıxmırsa, bağlantı ölüdür
const ERR = {
  none: 'Belə otaq yoxdur və ya artıq bağlanıb.',
  full: 'Bu otaqda artıq iki oyunçu var.',
  version: 'Oyun versiyaları fərqlidir. Hər ikiniz oyunu yeniləyin.',
  conn: 'Serverə qoşulmaq olmadı. İnterneti yoxla və yenidən cəhd et.'
};

let ui = null, // { show(id), menu(), profile() } — app.js verir
  ws = null,
  live = false, // server cavab verib
  room = null, // serverin "room" mesajı
  net = null, // gedən döyüş
  code = '',
  token = '',
  want = false, // otaqda qalmaq istəyirik (qırılsa, yenidən qoşul)
  tries = 0,
  retryT = 0,
  lastIn = 0,
  wait = null, // { side, until }
  overT = 0;

/* ---------- yaddaş ---------- */
const load = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch (e) {
    return {};
  }
};
const save = () => {
  try {
    if (want && code) localStorage.setItem(KEY, JSON.stringify({ code, token, play: !!net, at: Date.now() }));
    else localStorage.removeItem(KEY);
  } catch (e) {}
};
const newToken = () =>
  [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');

/* ---------- bağlantı ---------- */
function post(m) {
  if (ws && ws.readyState === 1) ws.send(JSON.stringify(m));
}
function open() {
  clearTimeout(retryT);
  live = false;
  lastIn = performance.now();
  let s;
  try {
    s = new WebSocket(SRV + (code ? '/r/' + code : '/new'));
  } catch (e) {
    return lost();
  }
  ws = s;
  s.onopen = () => {
    const p = ui.profile();
    s.send(JSON.stringify({ t: 'hi', v: __SIM__, token, name: p.name, look: p.look }));
  };
  s.onmessage = e => {
    if (s !== ws) return;
    lastIn = performance.now();
    let m;
    try {
      m = JSON.parse(e.data);
    } catch (er) {
      return;
    }
    recv(m);
  };
  s.onclose = () => {
    if (s !== ws) return;
    ws = null;
    if (want) lost();
  };
}
function drop() {
  const s = ws;
  ws = null;
  live = false;
  if (s) s.close();
}
function lost() {
  live = false;
  tries++;
  // Otağa heç girə bilməmişiksə, çox gözlətmirik.
  if (!room && tries > 2) return fail('conn');
  clearTimeout(retryT);
  retryT = setTimeout(open, [200, 700, 1500][tries - 1] || 2500);
  render();
}
function fail(e) {
  const had = net;
  quit();
  if (had && !had.closed && had.winner === null) Game.abortNet(ERR[e] || ERR.conn);
  else if (!$('frScr').hidden) msg(ERR[e] || ERR.conn);
}
/** Otaqdan çıxmaq (serverə deməklə). */
function quit() {
  post({ t: 'bye' });
  want = false;
  drop();
  clearTimeout(retryT);
  room = null;
  code = '';
  tries = 0;
  net = null;
  wait = null;
  save();
  render();
}
function enter(c, tok) {
  if (want) quit();
  code = c;
  token = tok || newToken();
  want = true;
  tries = 0;
  msg('');
  open();
  render();
}

function recv(m) {
  switch (m.t) {
    case 'room':
      live = true;
      tries = 0;
      room = m;
      code = m.code;
      // Döyüş serverdə bitib, bizdə isə yox: qalan növbələri hesablayıb özü bitməlidir (overT nəzarət edir).
      overT = net && net.winner === null && m.state === 'lobby' ? performance.now() : 0;
      if (!net && m.state === 'lobby' && !m.players[m.you].here) post({ t: 'back' });
      save();
      render();
      break;
    case 'start':
      begin(m);
      break;
    case 'log':
      net?.log(m.have, m.c);
      break;
    case 't':
      net?.turn(m.n, m.c);
      break;
    case 'run':
      wait = null;
      break;
    case 'wait':
      wait = { side: m.side, until: performance.now() + m.left * 1000 };
      break;
    case 'stop':
      if (net && net.winner === null)
        Game.abortNet(
          m.e === 'desync'
            ? 'İki telefonun hesabı fərqləndi, döyüş dayandırıldı. Hər ikiniz oyunu yeniləyib yenidən yoxlayın.'
            : 'Döyüş dayandırıldı: rəqib qoşula bilmədi.'
        );
      break;
    case 'err':
      fail(m.e);
      break;
  }
}

function begin(m) {
  if (net && net.id === m.m && !net.closed) return net.rejoin();
  if (net || !$('game').hidden) Game.stop();
  if (!Game.MAPS.some(q => q.id === m.map) || !Game.MODES.some(q => q.id === m.mode)) return fail('version');
  wait = null;
  overT = 0;
  net = new Net(m, post);
  ui.show('');
  Intro.stop();
  save();
  // Səhnənin qurulması telefonu 1-2 saniyə tutur: əvvəl ekran dəyişsin.
  const n = net;
  setTimeout(() => {
    if (n !== net) return;
    Game.startNet(n);
    n.rejoin();
  }, 60);
}

/* ---------- döyüşdə vəziyyət zolağı ---------- */
function bar() {
  const b = $('netBar');
  let t = '';
  if (net && !net.closed && net.winner === null && !$('game').hidden) {
    const now = performance.now();
    if (overT && now - overT > 3000 && net.left <= 0)
      return Game.abortNet('Bağlantı kəsildi, döyüş sənsiz bitdi.');
    if (!live) t = 'Bağlantı bərpa olunur…';
    else if (net.fast) t = 'Döyüşə qayıdılır… ' + Math.floor((100 * net.tick) / (net.have * 6)) + '%';
    else if (wait && wait.side !== net.me)
      t = 'Rəqib gözlənilir: ' + Math.max(0, Math.ceil((wait.until - now) / 1000)) + ' san';
    else if (net.stall > 1.5) t = net.tick ? 'Bağlantı zəifdir…' : 'Rəqib gözlənilir…';
  }
  if (b.textContent !== t) b.textContent = t;
  b.hidden = !t;
}

/* ---------- ekran ---------- */
const MODES = () => Game.MODES.filter(m => m.id !== 'waves'); // Müdafiə yalnız süni intellektə qarşıdır
let markMap = null;
const msg = t => ($('frMsg').textContent = t);
/** Sahibin seçimi: dərhal görünür, serverə yalnız dəyişən ayar gedir (ard-arda seçimlər bir-birini silməsin). */
const cfg = o => {
  room.cfg = { ...room.cfg, ...o };
  post({ t: 'cfg', ...o });
  render();
};
const isHost = () => !!room && room.you === 0;

function render() {
  if (!ui || $('frScr').hidden) return;
  const inRoom = !!room;
  $('frHome').hidden = inRoom;
  $('frRoom').hidden = !inRoom;
  $('frNet').textContent = !want ? '' : live ? 'Qoşulub' : 'Qoşulur…';
  $('frNet').classList.toggle('ok', live);
  $('frNew').disabled = $('frJoin').disabled = want;
  if (!inRoom) return;
  const host = isHost(),
    me = room.players[room.you],
    foe = room.players[1 - room.you],
    c = room.cfg;
  $('frCodeB').textContent = room.code.slice(0, 3) + ' ' + room.code.slice(3);
  $('frMe').textContent = me ? me.name : '';
  $('frMeS').textContent = facName(room.you);
  $('frFoe').textContent = foe ? foe.name : 'Dostun gözlənilir';
  $('frFoeS').textContent = !foe
    ? 'Kodu ona göndər'
    : !foe.on
      ? 'Bağlantısı yoxdur'
      : foe.here
        ? facName(1 - room.you)
        : 'Əvvəlki döyüşün nəticəsinə baxır';
  $('frFoeC').classList.toggle('off', !foe || !foe.on);
  $('frMeC').dataset.fac = c.fac ^ room.you;
  $('frFoeC').dataset.fac = c.fac ^ (1 - room.you);
  const ms = MODES();
  const box = $('frModes');
  if (!box.children.length)
    box.innerHTML = ms
      .map(m => `<button type="button" role="radio" data-m="${m.id}">${m.n}</button>`)
      .join('');
  box.querySelectorAll('button').forEach(b => {
    b.classList.toggle('on', b.dataset.m === c.mode);
    b.setAttribute('aria-checked', b.dataset.m === c.mode);
  });
  $('frModeD').textContent = (ms.find(m => m.id === c.mode) || ms[0]).d.replace(/Düşmən/g, 'Rəqib');
  $('frFacs')
    .querySelectorAll('button')
    .forEach(b => b.classList.toggle('on', +b.dataset.f === (c.fac ^ room.you)));
  markMap = markMap || mapCards($('frMaps'), id => isHost() && cfg({ map: id }));
  markMap(c.map);
  $('frRoom').classList.toggle('guest', !host);
  const ready = !!foe && foe.on && foe.here && live;
  $('frGo').disabled = !host || !ready;
  $('frGo').textContent = host
    ? ready
      ? 'Döyüşə başla'
      : 'Dostun gözlənilir'
    : 'Döyüşü otağın sahibi başladır';
}
const facName = i => (room.cfg.fac ^ i ? 'Dəmir Birlik' : 'Yaşıl Cəbhə');

/** Dostun birbaşa otağa düşdüyü keçid (veb versiya). Tətbiqdə ünvan yoxdur: yalnız kod göndərilir. */
const invite = () => {
  const web = /^https?:$/.test(location.protocol) && !document.documentElement.classList.contains('native');
  return {
    title: 'Neft və Külək',
    text: 'Neft və Külək: döyüşə gəl! Otağın kodu: ' + room.code,
    ...(web ? { url: location.origin + location.pathname + '?otaq=' + room.code } : {})
  };
};
async function share() {
  const i = invite();
  try {
    if (navigator.share) return await navigator.share(i);
    await navigator.clipboard.writeText(i.text + (i.url ? '\n' + i.url : ''));
    msg('Dəvət kopyalandı. Dostuna göndər.');
  } catch (e) {
    if (e.name !== 'AbortError') msg('Kodu dostuna yaz: ' + room.code);
  }
}

/** app.js çağırır. o: { show(id), menu(), profile(): { name, look } } */
export function initOnline(o) {
  $('bFr').hidden = !online;
  if (!online) return;
  $('menuScr').classList.add('has-fr');
  ui = o;
  const screen = () => {
    ui.show('frScr');
    render();
  };
  $('bFr').onclick = () => {
    msg('');
    screen();
  };
  $('frBack').onclick = () => {
    if (want) quit();
    ui.menu();
  };
  $('frNew').onclick = () => enter('');
  const join = () => {
    const c = $('frCode').value.replace(/\D/g, '');
    if (c.length !== 6) return msg('Kod 6 rəqəmdir.');
    enter(c);
  };
  $('frJoin').onclick = join;
  // Mötərizəsiz yazma: on... funksiyası false qaytaranda brauzer düyməni ləğv edir və xanaya heç nə yazılmır.
  $('frCode').onkeydown = e => {
    if (e.key === 'Enter') join();
  };
  $('frCode').oninput = () => msg('');
  $('frShare').onclick = share;
  $('frModes').onclick = e => {
    const b = e.target.closest('[data-m]');
    if (b && isHost()) cfg({ mode: b.dataset.m });
  };
  $('frFacs').onclick = e => {
    const b = e.target.closest('[data-f]');
    if (b && isHost()) cfg({ fac: +b.dataset.f });
  };
  $('frGo').onclick = () => {
    const L = Game.MAPS;
    post({ t: 'go', map: L[(Math.random() * L.length) | 0].id }); // "Təsadüfi" seçilibsə
  };
  Game.onRoom = () => {
    net = null;
    wait = null;
    Intro.idle();
    save();
    screen();
    if (want) post({ t: 'back' });
    else msg('Otaq bağlanıb. Yenisini yarat.');
  };
  setInterval(() => {
    if (!want) return;
    if (ws && ws.readyState === 1) {
      if (performance.now() - lastIn > DEAD_MS) {
        drop();
        lost();
      } else post({ t: 'p' });
    }
    if (net) save(); // qayıtmaq üçün vaxt
  }, 2000);
  setInterval(bar, 250);
  // Telefon oyundan qayıdanda və ya şəbəkə gələndə gözləmədən yoxla.
  const poke = () => {
    if (!want || document.hidden) return;
    if (!ws) open();
    else post({ t: 'p' });
  };
  addEventListener('online', poke);
  document.addEventListener('visibilitychange', poke);

  // Dəvət keçidi (?otaq=123456) və ya yarımçıq qalmış döyüş.
  const q = /[?&]otaq=(\d{6})\b/.exec(location.search),
    old = load();
  if (q) history.replaceState(null, '', location.pathname);
  const back = old.play && old.code && Date.now() - old.at < BACK_MS;
  if (back || q)
    return () => {
      screen();
      enter(back ? old.code : q[1], back ? old.token : undefined);
    };
}
/** Menyuya çıxanda: otaq bağlanır. */
export function leaveOnline() {
  if (want) quit();
  net = null;
}
