/* Neft və Külək: anqar, qoşunlar, sandıqlar, mağaza, mükafatlar */
window.Meta = (() => {
  const $ = id => document.getElementById(id);
  const KEY = 'neft-meta',
    FREE = 4 * 3600e3,
    DECK = 8,
    MAXLV = 7;
  const RANKS = [
    [0, 'Əsgər'],
    [100, 'Çavuş'],
    [250, 'Leytenant'],
    [500, 'Kapitan'],
    [800, 'Mayor'],
    [1200, 'Polkovnik'],
    [2000, 'General']
  ];
  const ORDER = [
    'rifle',
    'rocket',
    'scout',
    'gunboat',
    'tank',
    'sniper',
    'frigate',
    'drone',
    'flame',
    'arty',
    'heavy'
  ];
  const UNL = {
    rifle: 0,
    rocket: 0,
    scout: 0,
    gunboat: 0,
    tank: 0,
    sniper: 1,
    frigate: 2,
    drone: 3,
    flame: 3,
    arty: 4,
    heavy: 4
  };
  const RAR = {
    rifle: 0,
    rocket: 0,
    scout: 0,
    gunboat: 0,
    tank: 1,
    sniper: 1,
    frigate: 1,
    drone: 2,
    flame: 2,
    arty: 2,
    heavy: 2
  };
  const RN = ['Adi', 'Nadir', 'Epik'],
    RW = [3, 2, 1];
  const NEED = [0, 4, 10, 20, 40, 70, 110],
    GC = [0, 100, 300, 700, 1500, 3000, 5000];
  const CH = {
    wood: { n: 'Taxta sandıq', t: 180, g: [40, 80], c: 6, k: 2, a: '#b07a43', b: '#6e4423' },
    silver: { n: 'Gümüş sandıq', t: 900, g: [120, 200], c: 16, k: 3, a: '#c8d3da', b: '#6f7f8a' },
    gold: { n: 'Qızıl sandıq', t: 3600, g: [350, 550], c: 40, k: 4, a: '#ffd36b', b: '#b7791f' }
  };
  const FACN = ['Yaşıl Cəbhə', 'Dəmir Birlik'];
  /* ---------- save ---------- */
  let S;
  function fresh() {
    const c = {};
    for (const k of ORDER) if (!UNL[k]) c[k] = { lv: 1, n: 0 };
    return {
      v: 1,
      name: 'Komandir',
      gold: 150,
      kub: 0,
      cards: c,
      deck: ['rifle', 'rocket', 'scout', 'tank', 'gunboat'],
      chests: [{ t: 'wood', st: null }, null, null, null],
      free: 0,
      day: '',
      bought: [],
      feat: 'tank',
      fac: 0,
      wins: 0,
      games: 0
    };
  }
  function load() {
    try {
      S = JSON.parse(localStorage.getItem(KEY) || 'null');
    } catch (e) {
      S = null;
    }
    if (!S || S.v !== 1) S = fresh();
    const f = fresh();
    for (const k in f) if (S[k] === undefined) S[k] = f[k];
    sync();
  }
  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(S));
    } catch (e) {}
    sync();
  }
  function sync() {
    const lv = {};
    for (const k in S.cards) lv[k] = S.cards[k].lv;
    Game.setMeta({ lv, deck: S.deck.slice() });
  }
  const rankIx = k => {
    let i = 0;
    for (let j = 0; j < RANKS.length; j++) if (k >= RANKS[j][0]) i = j;
    return i;
  };
  const owned = k => !!S.cards[k];
  const lvOf = k => (S.cards[k] ? S.cards[k].lv : 1);
  const canUp = k => owned(k) && lvOf(k) < MAXLV && S.cards[k].n >= NEED[lvOf(k)];
  function unlockTo(ri) {
    const got = [];
    for (const k of ORDER)
      if (UNL[k] <= ri && !owned(k)) {
        S.cards[k] = { lv: 1, n: 0 };
        got.push(k);
        if (S.deck.length < DECK) S.deck.push(k);
      }
    return got;
  }
  /* ---------- icons ---------- */
  const I = {
    coin: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#f2b84b"/><circle cx="12" cy="12" r="7.2" fill="none" stroke="#b9791a" stroke-width="1.5"/><path d="M8 16v-3.5a4 4 0 0 1 8 0V16M12 7v9" fill="none" stroke="#6b4210" stroke-width="2" stroke-linecap="round"/></svg>',
    cup: '<svg viewBox="0 0 24 24"><path d="M7 3h10v6a5 5 0 0 1-10 0z" fill="#f2b84b"/><path d="M7 5H4v2a3 3 0 0 0 3 3M17 5h3v2a3 3 0 0 1-3 3" fill="none" stroke="#f2b84b" stroke-width="2"/><path d="M10 14h4v3h-4zM7 19h10v2H7z" fill="#c98f22"/></svg>',
    gear: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M19.4 13a7.7 7.7 0 0 0 0-2l2.1-1.6-2-3.4-2.5 1a7.4 7.4 0 0 0-1.7-1L15 3.3h-4L10.6 6a7.4 7.4 0 0 0-1.7 1l-2.5-1-2 3.4L6.6 11a7.7 7.7 0 0 0 0 2l-2.1 1.6 2 3.4 2.5-1a7.4 7.4 0 0 0 1.7 1l.4 2.7h4l.4-2.7a7.4 7.4 0 0 0 1.7-1l2.5 1 2-3.4zM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z" transform="translate(-1 0)"/></svg>',
    camp: '<svg viewBox="0 0 24 24"><path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9 3v15M15 6v15" stroke="currentColor" stroke-width="1.8"/></svg>',
    tut: '<svg viewBox="0 0 24 24"><path d="M12 4 2 9l10 5 10-5z" fill="currentColor"/><path d="M6 11.5V16c0 1.7 2.7 3 6 3s6-1.3 6-3v-4.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M21 9v6" stroke="currentColor" stroke-width="1.8"/></svg>',
    ed: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M13 7l4 4" stroke="currentColor" stroke-width="1.8"/></svg>',
    film: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10 9v6l5-3z" fill="currentColor"/></svg>',
    shop: '<svg viewBox="0 0 24 24"><path d="M4 9h16l-1.4 10.2a2 2 0 0 1-2 1.8H7.4a2 2 0 0 1-2-1.8z" fill="currentColor"/><path d="M8 9V7a4 4 0 0 1 8 0v2" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
    troops:
      '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="8" height="11" rx="1.5" fill="currentColor" opacity=".55" transform="rotate(-8 7 10)"/><rect x="9" y="6" width="9" height="13" rx="1.5" fill="currentColor"/><path d="M13.5 10l1 2.2 2.3.2-1.8 1.5.6 2.3-2.1-1.3-2 1.3.6-2.3-1.8-1.5 2.3-.2z" fill="#0b0f14"/></svg>',
    back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    lock: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M7 10V7a5 5 0 0 1 10 0v3h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2 0h6V7a3 3 0 0 0-6 0z"/></svg>',
    star: '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.8 6 6.5.7-4.9 4.4 1.4 6.4L12 16.7 6.2 20l1.4-6.4L2.7 9.2l6.5-.7z" fill="currentColor"/></svg>'
  };
  function chestSVG(t, cls = '') {
    const c = CH[t];
    return `<svg class="chs ${cls}" viewBox="0 0 64 56"><ellipse cx="32" cy="52" rx="24" ry="3.5" fill="rgba(0,0,0,.35)"/><g class="lid"><path d="M8 22c0-9 10-15 24-15s24 6 24 15v3H8z" fill="${c.a}"/><path d="M8 22c0-9 10-15 24-15s24 6 24 15" fill="none" stroke="${c.b}" stroke-width="2.5"/><rect x="14" y="8" width="5" height="17" fill="${c.b}" opacity=".7"/><rect x="45" y="8" width="5" height="17" fill="${c.b}" opacity=".7"/></g><rect x="8" y="25" width="48" height="24" rx="3" fill="${c.a}"/><rect x="8" y="25" width="48" height="24" rx="3" fill="url(#chG)" opacity=".35"/><rect x="14" y="25" width="5" height="24" fill="${c.b}" opacity=".7"/><rect x="45" y="25" width="5" height="24" fill="${c.b}" opacity=".7"/><rect x="8" y="25" width="48" height="3" fill="${c.b}"/><rect x="27" y="22" width="10" height="13" rx="2" fill="#2a2016"/><circle cx="32" cy="28" r="2" fill="${c.a}"/><defs><linearGradient id="chG" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient></defs></svg>`;
  }
  const fmtT = s => {
    s = Math.max(0, Math.ceil(s));
    const h = (s / 3600) | 0,
      m = ((s % 3600) / 60) | 0,
      x = s % 60;
    return h ? h + ' saat ' + m + ' dəq' : m ? m + ':' + String(x).padStart(2, '0') : x + ' san';
  };
  const esc = t =>
    String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  /* ---------- hangar ---------- */
  const cv = $('hgCv'),
    cx = cv.getContext('2d');
  let raf = 0,
    t0 = performance.now(),
    slots3 = [];
  function deckView() {
    const d = S.deck.filter(owned);
    const f = d.includes(S.feat) ? S.feat : d[0] || 'rifle';
    const rest = d.filter(k => k !== f);
    return [f, rest[0], rest[1]];
  }
  const SC = {
    rifle: 2.3,
    rocket: 2.3,
    sniper: 2.2,
    scout: 1.45,
    tank: 1.2,
    arty: 1.05,
    drone: 1.55,
    flame: 1.2,
    heavy: 1.1,
    gunboat: 1.25,
    frigate: 0.9,
    harv: 1.1,
    mcv: 0.9
  };
  function drawPad(c, x, y, rx, naval, glow, t) {
    const ry = rx * 0.36;
    c.save();
    c.fillStyle = 'rgba(0,0,0,.45)';
    c.beginPath();
    c.ellipse(x, y + ry * 0.35, rx * 1.08, ry * 1.15, 0, 0, 7);
    c.fill();
    const g = c.createLinearGradient(0, y - ry, 0, y + ry);
    if (naval) {
      g.addColorStop(0, '#1f5f7d');
      g.addColorStop(1, '#0c2d40');
    } else {
      g.addColorStop(0, '#3c464e');
      g.addColorStop(1, '#1a2127');
    }
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, 7);
    c.fill();
    c.fillStyle = naval ? '#0e3a52' : '#141a1f';
    c.beginPath();
    c.ellipse(x, y + ry * 0.16, rx, ry, 0, 0, Math.PI);
    c.lineTo(x - rx, y);
    c.fill();
    c.strokeStyle = naval ? 'rgba(150,220,255,.25)' : 'rgba(255,255,255,.07)';
    c.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      c.beginPath();
      c.ellipse(x, y, (rx * i) / 4, (ry * i) / 4, 0, 0, 7);
      c.stroke();
    }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + (naval ? t * 0.2 : 0);
      c.beginPath();
      c.moveTo(x + Math.cos(a) * rx * 0.25, y + Math.sin(a) * ry * 0.25);
      c.lineTo(x + Math.cos(a) * rx, y + Math.sin(a) * ry);
      c.stroke();
    }
    c.strokeStyle = glow;
    c.lineWidth = 2.5;
    c.shadowColor = glow;
    c.shadowBlur = 14;
    c.beginPath();
    c.ellipse(x, y, rx - 2, ry - 1, 0, 0, 7);
    c.stroke();
    c.shadowBlur = 0;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + t * 0.4;
      const on = (Math.sin(t * 3 + i) + 1) / 2;
      c.fillStyle = `rgba(255,207,122,${0.25 + on * 0.6})`;
      c.beginPath();
      c.arc(x + Math.cos(a) * rx * 0.92, y + Math.sin(a) * ry * 0.92, 2, 0, 7);
      c.fill();
    }
    c.restore();
  }
  function hgDraw(now) {
    // Codex-in anqar dizaynında fon şəkildir; köhnə pyedestal karuseli yalnız canvas görünəndə çəkilir.
    if ($('menuScr').hidden || cv.hidden) {
      raf = 0;
      return;
    }
    raf = requestAnimationFrame(hgDraw);
    const dpr = Math.min(2, devicePixelRatio || 1),
      W = cv.clientWidth,
      H = cv.clientHeight;
    if (!W) return;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) {
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
    }
    const t = (now - t0) / 1000,
      c = cx;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, W, H);
    const fl = c.createLinearGradient(0, H * 0.38, 0, H);
    fl.addColorStop(0, 'rgba(5,7,10,0)');
    fl.addColorStop(0.45, 'rgba(5,7,10,.82)');
    fl.addColorStop(1, 'rgba(5,7,10,.97)');
    c.fillStyle = fl;
    c.fillRect(0, 0, W, H);
    const port = H > W,
      sh = !port && H < 520,
      cxm = W / 2,
      cy = port ? H * 0.5 : sh ? H * 0.53 : H * 0.6,
      rx = Math.min(W * (port ? 0.36 : 0.2), H * (sh ? 0.3 : 0.36)),
      glow = Game.U && S.fac === 1 ? '#e4532f' : '#2fd29a';
    const sp = c.createRadialGradient(cxm, cy - rx * 0.9, 10, cxm, cy, rx * 1.6);
    sp.addColorStop(0, 'rgba(255,230,170,.16)');
    sp.addColorStop(1, 'rgba(255,230,170,0)');
    c.fillStyle = sp;
    c.beginPath();
    c.moveTo(cxm - rx * 0.25, 0);
    c.lineTo(cxm + rx * 0.25, 0);
    c.lineTo(cxm + rx * 1.1, cy + rx * 0.3);
    c.lineTo(cxm - rx * 1.1, cy + rx * 0.3);
    c.fill();
    const v = deckView();
    slots3 = [];
    const pos = [
      [cxm, cy, rx, 1],
      [cxm - rx * 1.62, cy + rx * 0.1, rx * 0.56, 0],
      [cxm + rx * 1.62, cy + rx * 0.1, rx * 0.56, 0]
    ];
    for (const i of [1, 2, 0]) {
      const k = v[i];
      if (!k) continue;
      const [x, y, r, main] = pos[i];
      if (!main && (x - r < 90 || x + r > W - 10)) continue;
      const nav = Game.U[k].nav;
      drawPad(c, x, y, r, nav, main ? glow : 'rgba(160,180,190,.5)', t);
      const s = (r / 30) * (SC[k] || 1.2),
        a = main ? -Math.PI / 2 + Math.sin(t * 0.35) * 1.3 : -Math.PI / 2 + (i === 1 ? 0.5 : -0.5),
        ta = a + (main ? Math.sin(t * 0.9) * 0.5 : 0);
      c.save();
      c.translate(x, y - r * 0.05);
      c.scale(1, 0.78);
      Game.drawUnitAt(c, k, 0, 0, 0, s, a, ta, nav ? t : 0, false);
      c.restore();
      slots3.push({ k, x, y, r, main });
    }
  }
  function hgRefresh() {
    const ri = rankIx(S.kub),
      nx = RANKS[ri + 1];
    $('hgName').textContent = S.name;
    $('hgRank').textContent = RANKS[ri][1];
    $('hgKub').textContent = S.kub;
    $('hgGold').textContent = S.gold;
    $('hgKubF').style.width = (nx ? ((S.kub - RANKS[ri][0]) / (nx[0] - RANKS[ri][0])) * 100 : 100) + '%';
    $('hgKubN').textContent = nx ? 'Növbəti: ' + nx[1] + ' · ' + nx[0] : 'Ən yüksək rütbə';
    const f = deckView()[0],
      iron = S.fac === 1;
    $('menuScr').dataset.faction = iron ? 'iron' : 'green';
    $('hgFac').querySelector('.faction-name').textContent = iron ? 'DƏMİR BİRLİK' : 'YAŞIL CƏBHƏ';
    $('hgUN').textContent = Game.U[f].n;
    $('hgUL').textContent = 'Səviyyə ' + lvOf(f) + ' · ' + RN[RAR[f]];
    const nUp = ORDER.filter(canUp).length,
      tb = $('bTroops').querySelector('.dotN');
    tb.hidden = !nUp;
    tb.textContent = nUp;
    const sb = $('bShop').querySelector('.dotN');
    sb.hidden = Date.now() < S.free;
    sb.textContent = '!';
    slotsRefresh();
  }
  function slotsRefresh() {
    const box = $('hgChests');
    let h = '';
    const now = Date.now();
    for (let i = 0; i < 4; i++) {
      const s = S.chests[i];
      if (!s) {
        h += `<button class="chest empty" data-i="${i}" type="button"><span>Boş yer</span><small>Döyüşdə qazan</small></button>`;
        continue;
      }
      const c = CH[s.t];
      let st, cl;
      if (s.st == null) {
        st = fmtT(c.t);
        cl = '';
      } else {
        const r = (s.st + c.t * 1000 - now) / 1000;
        if (r <= 0) {
          st = 'AÇ!';
          cl = 'ready';
        } else {
          st = fmtT(r);
          cl = 'run';
        }
      }
      h += `<button class="chest ${cl}" data-i="${i}" type="button" aria-label="${c.n}">${chestSVG(s.t)}<span>${c.n}</span><small>${cl === 'ready' ? 'AÇMAĞA HAZIR' : st}</small></button>`;
    }
    if (box.dataset.h !== h) {
      box.dataset.h = h;
      box.innerHTML = h;
    }
  }
  setInterval(() => {
    if (S && !$('menuScr').hidden) slotsRefresh();
  }, 1000);
  function onSlot(i) {
    const s = S.chests[i];
    if (!s) {
      mToast('Döyüşdə qalib gəl: boş yerə sandıq düşəcək.');
      return;
    }
    const c = CH[s.t],
      now = Date.now();
    if (s.st == null) {
      if (S.chests.some(o => o && o.st != null && o.st + CH[o.t].t * 1000 > now)) {
        dlgOpenNow(i, 'Artıq bir sandıq açılır. Bunu indi qızılla aç?');
        return;
      }
      s.st = now;
      save();
      slotsRefresh();
      mToast(c.n + ' açılmağa başladı: ' + fmtT(c.t));
      return;
    }
    const r = (s.st + c.t * 1000 - now) / 1000;
    if (r <= 0) {
      S.chests[i] = null;
      save();
      hgRefresh();
      openChest(s.t);
      return;
    }
    dlgOpenNow(i);
  }
  const nowCost = r => Math.max(5, Math.ceil(r / 60) * 3);
  function dlgOpenNow(i, msg) {
    const s = S.chests[i],
      c = CH[s.t],
      r = s.st == null ? c.t : (s.st + c.t * 1000 - Date.now()) / 1000,
      cost = nowCost(r);
    dlg(
      `<div style="display:grid;justify-items:center;gap:8px;text-align:center">${chestSVG(s.t)}<h3 style="margin:0;font:800 28px 'Barlow Condensed'">${c.n}</h3><p class="note2">${msg || 'Qalan vaxt: ' + fmtT(r)}</p><p class="note2">İçində: ${c.g[0]}–${c.g[1]} qızıl və ${c.c} kart</p></div><div class="mrow" style="justify-content:center"><button class="sec" data-x="close">Gözlə</button><button class="gbtn" data-x="now" ${S.gold < cost ? 'disabled' : ''}>İndi aç ${I.coin} ${cost}</button></div>`,
      (a, close) => {
        if (a === 'now') {
          const r2 = s.st == null ? c.t : (s.st + c.t * 1000 - Date.now()) / 1000,
            c2 = nowCost(r2);
          if (S.gold < c2) return;
          S.gold -= c2;
          S.chests[i] = null;
          save();
          close();
          hgRefresh();
          openChest(s.t);
        }
      }
    );
    const sv = document.querySelector('.mdlg .chs');
    if (sv) {
      sv.style.width = '120px';
      sv.style.height = '105px';
    }
  }
  /* ---------- dialogs ---------- */
  function dlg(html, on) {
    const d = document.createElement('div');
    d.className = 'mdlg';
    d.innerHTML = '<div class="mcard">' + html + '</div>';
    document.body.appendChild(d);
    const close = () => d.remove();
    d.addEventListener('click', e => {
      if (e.target === d) {
        close();
        return;
      }
      const b = e.target.closest('[data-x]');
      if (!b || b.disabled) return;
      if (b.dataset.x === 'close') close();
      else on && on(b.dataset.x, close, b);
    });
    return d;
  }
  let mtT = 0;
  function mToast(m) {
    let el = $('mToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'mToast';
      document.body.appendChild(el);
    }
    el.textContent = m;
    el.style.opacity = 1;
    clearTimeout(mtT);
    mtT = setTimeout(() => {
      el.style.opacity = 0;
    }, 2600);
  }
  /* ---------- rewards ---------- */
  function pickCards(n, k) {
    const pool = ORDER.filter(owned);
    const ch = [];
    const w = pool.map(u => RW[RAR[u]]);
    for (let i = 0; i < Math.min(k, pool.length); i++) {
      let tot = 0;
      pool.forEach((u, j) => {
        if (!ch.includes(u)) tot += w[j];
      });
      let r = Math.random() * tot;
      for (let j = 0; j < pool.length; j++) {
        if (ch.includes(pool[j])) continue;
        r -= w[j];
        if (r <= 0) {
          ch.push(pool[j]);
          break;
        }
      }
    }
    const ws = ch.map(u => (1.3 - RAR[u] * 0.4) * (0.75 + Math.random() * 0.5)),
      sw = ws.reduce((a, b) => a + b, 0),
      out = ch.map((u, i) => [u, Math.max(1, Math.floor((n * ws[i]) / sw))]);
    let left = n - out.reduce((a, x) => a + x[1], 0);
    for (let i = 0; left > 0; i = (i + 1) % out.length, left--) out[i][1]++;
    return out;
  }
  function grant(t) {
    const c = CH[t],
      g = c.g[0] + Math.round(Math.random() * (c.g[1] - c.g[0])),
      cards = pickCards(c.c, c.k);
    S.gold += g;
    for (const [u, n] of cards) S.cards[u].n += n;
    save();
    return { g, cards };
  }
  function openChest(t) {
    const r = grant(t);
    const d = document.createElement('div');
    d.id = 'chOpen';
    d.innerHTML = `<div class="rays"></div>${chestSVG(t, 'big')}<h2>${CH[t].n}</h2><p class="hint">Açmaq üçün toxun</p><div class="rwl"></div>`;
    document.body.appendChild(d);
    let st = 0;
    const list = d.querySelector('.rwl'),
      items = [['gold', r.g], ...r.cards];
    const next = () => {
      if (st === 0) {
        d.classList.add('on');
        try {
          Game.sfx && Game.sfx('ready');
        } catch (e) {}
        d.querySelector('.hint').textContent = 'Toxun: növbəti mükafat';
        st = 1;
      }
      if (st > items.length) {
        d.remove();
        hgRefresh();
        return;
      }
      const it = items[st - 1];
      const el = document.createElement('div');
      el.className = 'rwc';
      if (it[0] === 'gold') {
        el.innerHTML = I.coin + `<b>+${it[1]}</b><small>Qızıl</small>`;
      } else {
        const u = it[0],
          cd = S.cards[u];
        el.style.setProperty('--rc', ['#9fb0b8', '#4aa8ff', '#b77bff'][RAR[u]]);
        el.innerHTML = `<canvas width="96" height="96"></canvas><b>×${it[1]}</b><small>${Game.U[u].n}</small><span class="cbar"><i style="width:${Math.min(100, (cd.n / NEED[cd.lv]) * 100)}%"></i><small>${cd.lv >= MAXLV ? 'MAX' : cd.n + '/' + NEED[cd.lv]}</small></span>`;
        Game.drawIcon(el.querySelector('canvas'), u);
      }
      list.appendChild(el);
      st++;
      if (st > items.length) {
        d.querySelector('.hint').textContent = 'Davam etmək üçün toxun';
        st = items.length + 1;
      }
    };
    d.addEventListener('click', next);
  }
  function dropChest(diff) {
    const i = S.chests.findIndex(c => !c);
    if (i < 0) return null;
    const r = Math.random(),
      P = diff === 2 ? [0.5, 0.88] : diff === 1 ? [0.66, 0.94] : [0.75, 0.97];
    const t = r < P[0] ? 'wood' : r < P[1] ? 'silver' : 'gold';
    S.chests[i] = { t, st: null };
    return t;
  }
  function onResult(r) {
    const ri0 = rankIx(S.kub),
      k0 = S.kub;
    S.games++;
    let gold,
      dk,
      ch = null;
    if (r.win) {
      S.wins++;
      gold = [40, 70, 110][r.diff] + Math.min(40, r.killed);
      dk = [18, 26, 34][r.diff];
      ch = dropChest(r.diff);
    } else {
      gold = 15 + Math.min(20, r.killed >> 1);
      dk = -[14, 10, 8][r.diff];
    }
    S.gold += gold;
    S.kub = Math.max(0, S.kub + dk);
    const ri = rankIx(S.kub);
    let got = [];
    if (ri > ri0) got = unlockTo(ri);
    save();
    const lo = RANKS[ri][0],
      hi = RANKS[ri + 1] ? RANKS[ri + 1][0] : lo + 1,
      pa = ri > ri0 ? 0 : Math.max(0, Math.min(100, ((k0 - lo) / (hi - lo)) * 100)),
      pb = Math.max(0, Math.min(100, ((S.kub - lo) / (hi - lo)) * 100));
    let h = `<div class="rw"><div class="rwr"><span class="ri">${I.coin}+${gold}</span><span class="ri ${dk < 0 ? 'neg' : ''}">${I.cup}${dk > 0 ? '+' : ''}${dk}</span>${ch ? `<span class="ri">${chestSVG(ch)}${CH[ch].n}</span>` : r.win ? '<span class="ri neg" style="font-size:14px">Sandıq yerləri doludur</span>' : ''}</div>
 <div class="rk"><span>${RANKS[ri][1]}</span><i><b style="--a:${pa}%;--b:${pb}%"></b></i><span>${RANKS[ri + 1] ? RANKS[ri + 1][1] : 'MAX'}</span></div>`;
    if (ri > ri0)
      h += `<p class="rkup">Yeni rütbə: ${RANKS[ri][1]}!${got.length ? ' Açıldı: ' + got.map(k => Game.U[k].n).join(', ') : ''}</p>`;
    return h + '</div>';
  }
  /* ---------- troops ---------- */
  function stRows(k) {
    const u = Game.U[k],
      lv = lvOf(k),
      m = 1 + 0.08 * (lv - 1),
      m2 = 1 + 0.08 * lv,
      mx = lv < MAXLV && owned(k);
    const rows = [
      ['Can', Math.round(u.hp * m), Math.round(u.hp * m2), 1100],
      u.dmg ? ['Zərbə/san', Math.round((u.dmg / u.rof) * m), Math.round((u.dmg / u.rof) * m2), 45] : null,
      u.range ? ['Məsafə', u.range, null, 10] : null,
      ['Sürət', u.spd, null, 110],
      ['Ordu yeri', Game.popOf(k), null, 3],
      ['Qərargah', ['I', 'I', 'II', 'III'][Game.UT[k] || 1], null, 0]
    ].filter(Boolean);
    return (
      '<div class="sts">' +
      rows
        .map(
          ([l, v, v2, M]) =>
            `<div><span>${l}</span>${M ? `<i><b style="width:${Math.min(100, (parseFloat(v) / M) * 100)}%"></b></i>` : '<span></span>'}<em>${v}${mx && v2 != null && v2 !== v ? `<u>+${v2 - v}</u>` : ''}</em></div>`
        )
        .join('') +
      '</div>'
    );
  }
  function showUnit(k) {
    const own = owned(k),
      cd = S.cards[k],
      lv = lvOf(k),
      rc = ['#9fb0b8', '#4aa8ff', '#b77bff'][RAR[k]],
      inD = S.deck.includes(k);
    const fn = k === 'drone' ? ' Yalnız Yaşıl Cəbhədə.' : k === 'flame' ? ' Yalnız Dəmir Birlikdə.' : '';
    let btn = '';
    if (own) {
      const need = NEED[lv],
        gc = GC[lv],
        ok = lv < MAXLV && cd.n >= need && S.gold >= gc;
      btn =
        `<button class="sec" data-x="deck">${inD ? 'Destədən çıxar' : 'Destəyə əlavə et'}</button>` +
        (lv < MAXLV
          ? `<button class="gbtn" data-x="up" ${ok ? '' : 'disabled'}>Yüksəlt ${I.coin} ${gc}</button>`
          : '');
    }
    const d = dlg(
      `<div class="udt" style="--rc:${rc}"><div class="pic"><canvas width="96" height="96"></canvas></div><div><span class="rr">${RN[RAR[k]]}</span><h3>${Game.U[k].n}</h3><p>${Game.DESC[k] || ''}${fn}</p>
  ${own ? `<p style="color:#ffcf7a;font-weight:700">Səviyyə ${lv}${lv < MAXLV ? ` · kartlar ${cd.n}/${NEED[lv]}` : ' · maksimum'}</p>` : `<p style="color:#ff9f86;font-weight:700">Açılır: ${RANKS[UNL[k]][1]} rütbəsində (${RANKS[UNL[k]][0]} kubok)</p>`}${stRows(k)}</div></div>
  <p class="note2">Hər səviyyə canı və zərbəni 8% artırır (Sərbəst döyüşdə).</p><div class="mrow"><button class="sec" data-x="close">Bağla</button>${btn}</div>`,
      (a, close) => {
        if (a === 'deck') {
          if (inD) {
            if (S.deck.length <= 1) {
              mToast('Destədə ən azı bir bölmə olmalıdır.');
              return;
            }
            S.deck = S.deck.filter(x => x !== k);
          } else {
            if (S.deck.length >= DECK) {
              mToast('Destə doludur (8). Əvvəlcə birini çıxar.');
              return;
            }
            S.deck.push(k);
          }
          save();
          close();
          renderTroops();
          hgRefresh();
        }
        if (a === 'up') {
          const need = NEED[lv],
            gc = GC[lv];
          if (cd.n < need || S.gold < gc) return;
          cd.n -= need;
          S.gold -= gc;
          cd.lv++;
          save();
          close();
          renderTroops();
          hgRefresh();
          mToast(Game.U[k].n + ' indi ' + cd.lv + '-ci səviyyədədir!');
          showUnit(k);
        }
      }
    );
    Game.drawIcon(d.querySelector('canvas'), k);
  }
  function renderTroops() {
    const ri = rankIx(S.kub);
    $('trGold').textContent = S.gold;
    const dk = $('trDeck');
    dk.innerHTML = '';
    for (let i = 0; i < DECK; i++) {
      const k = S.deck[i],
        b = document.createElement('button');
      b.type = 'button';
      b.className = 'dslot' + (k ? ' f' : '');
      if (k) {
        b.innerHTML = `<canvas width="96" height="96"></canvas><em>${lvOf(k)}</em>`;
        Game.drawIcon(b.querySelector('canvas'), k);
        b.onclick = () => showUnit(k);
        b.setAttribute('aria-label', Game.U[k].n);
      } else b.textContent = 'Boş';
      dk.appendChild(b);
    }
    $('trDN').textContent = S.deck.length + '/' + DECK;
    const g = $('trGrid');
    g.innerHTML = '';
    for (const k of ORDER) {
      const own = owned(k),
        cd = S.cards[k],
        lv = lvOf(k),
        b = document.createElement('button');
      b.type = 'button';
      b.className = 'ucard' + (own ? '' : ' lk') + (canUp(k) ? ' up' : '');
      b.style.setProperty('--rc', ['#6f7f89', '#4aa8ff', '#b77bff'][RAR[k]]);
      b.innerHTML = `${own ? `<em class="lv">Səv. ${lv}</em>` : ''}${S.deck.includes(k) ? '<span class="dk">✓</span>' : ''}<canvas width="96" height="96"></canvas><b>${Game.U[k].n}</b><span class="rr">${RN[RAR[k]]}</span>${own ? `<span class="cbar"><i style="width:${lv >= MAXLV ? 100 : Math.min(100, (cd.n / NEED[lv]) * 100)}%"></i><small>${lv >= MAXLV ? 'MAX' : cd.n + '/' + NEED[lv]}</small></span>` : `<span class="lkr">${I.lock}${RANKS[UNL[k]][1]}</span>`}`;
      Game.drawIcon(b.querySelector('canvas'), k);
      b.onclick = () => showUnit(k);
      g.appendChild(b);
    }
  }
  function openTroops() {
    $('trScr').hidden = false;
    renderTroops();
  }
  /* ---------- shop ---------- */
  const OPRICE = [120, 200, 320],
    OCNT = [10, 5, 3];
  function offers() {
    const d = new Date().toISOString().slice(0, 10);
    if (S.day !== d) {
      S.day = d;
      S.bought = [];
      save();
    }
    let h = 0;
    for (const ch of d) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const pool = ORDER.filter(owned),
      o = [];
    for (let i = 0; i < 3 && pool.length; i++) {
      h = (h * 1103515245 + 12345) >>> 0;
      const k = pool.splice(h % pool.length, 1)[0];
      o.push({ id: d + k, k, n: OCNT[RAR[k]], p: OPRICE[RAR[k]] });
    }
    return o;
  }
  function renderShop() {
    $('shGold').textContent = S.gold;
    const now = Date.now(),
      fr = now >= S.free;
    let h = `<div class="offer"><span class="tag" style="--rc:#58e6a8">PULSUZ</span>${chestSVG('wood')}<b>Taxta sandıq</b><small>${fr ? 'Hər 4 saatdan bir pulsuz.' : 'Növbəti: ' + fmtT((S.free - now) / 1000)}</small><button class="buy free" data-b="free" ${fr ? '' : 'disabled'}>${fr ? 'Götür' : 'Gözlə'}</button></div>`;
    h += `<div class="offer">${chestSVG('silver')}<b>Gümüş sandıq</b><small>${CH.silver.g[0]}–${CH.silver.g[1]} qızıl, ${CH.silver.c} kart</small><button class="buy" data-b="silver" ${S.gold < 250 ? 'disabled' : ''}>${I.coin} 250</button></div>`;
    h += `<div class="offer">${chestSVG('gold')}<b>Qızıl sandıq</b><small>${CH.gold.g[0]}–${CH.gold.g[1]} qızıl, ${CH.gold.c} kart</small><button class="buy" data-b="gold" ${S.gold < 800 ? 'disabled' : ''}>${I.coin} 800</button></div>`;
    $('shChests').innerHTML = h;
    $('shCards').innerHTML = offers()
      .map(o => {
        const got = S.bought.includes(o.id);
        return `<div class="offer" style="--rc:${['#9fb0b8', '#4aa8ff', '#b77bff'][RAR[o.k]]}"><span class="tag">${RN[RAR[o.k]]}</span><canvas width="96" height="96" data-k="${o.k}"></canvas><b>${Game.U[o.k].n} ×${o.n}</b><small>Səviyyə ${lvOf(o.k)} · kartlar ${S.cards[o.k].n}/${NEED[lvOf(o.k)] || '-'}</small><button class="buy" data-b="o:${o.id}" ${got || S.gold < o.p ? 'disabled' : ''}>${got ? 'Alınıb' : I.coin + ' ' + o.p}</button></div>`;
      })
      .join('');
    document.querySelectorAll('#shCards canvas').forEach(c => Game.drawIcon(c, c.dataset.k));
  }
  function onShop(e) {
    const b = e.target.closest('[data-b]');
    if (!b || b.disabled) return;
    const a = b.dataset.b;
    if (a === 'free') {
      if (Date.now() < S.free) return;
      S.free = Date.now() + FREE;
      save();
      openChest('wood');
      renderShop();
    } else if (a === 'silver' || a === 'gold') {
      const p = a === 'silver' ? 250 : 800;
      if (S.gold < p) return;
      S.gold -= p;
      save();
      openChest(a);
      renderShop();
    } else if (a.startsWith('o:')) {
      const id = a.slice(2),
        o = offers().find(x => x.id === id);
      if (!o || S.bought.includes(id) || S.gold < o.p) return;
      S.gold -= o.p;
      S.cards[o.k].n += o.n;
      S.bought.push(id);
      save();
      renderShop();
      mToast(Game.U[o.k].n + ': +' + o.n + ' kart');
    }
    hgRefresh();
  }
  /* ---------- wiring ---------- */
  function show() {
    hgRefresh();
    if (!raf) raf = requestAnimationFrame(hgDraw);
  }
  function init() {
    load();
    $('bTroops').onclick = openTroops;
    $('bShop').onclick = () => {
      $('shScr').hidden = false;
      renderShop();
    };
    $('trBack').onclick = () => {
      $('trScr').hidden = true;
      hgRefresh();
    };
    $('shBack').onclick = () => {
      $('shScr').hidden = true;
      hgRefresh();
    };
    $('shScr').addEventListener('click', onShop);
    $('hgChests').addEventListener('click', e => {
      const b = e.target.closest('[data-i]');
      if (b) onSlot(+b.dataset.i);
    });
    $('hgUnit').onclick = openTroops;
    $('hgTut2').onclick = () => $('bTut').click();
    $('hgFac').onclick = () => {
      S.fac = S.fac === 1 ? 0 : 1;
      save();
      if (Game.setFac) Game.setFac(S.fac);
      hgRefresh();
    };
    $('hgFull').onclick = () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen?.().catch(() => {});
    };
    $('hgProf').onclick = () => {
      const ri = rankIx(S.kub);
      const d = dlg(
        `<h3 style="margin:0;font:800 28px 'Barlow Condensed'">Komandir</h3><label class="note2" for="nmIn">Adın</label><input id="nmIn" maxlength="16" value="${esc(S.name)}" style="height:46px;border-radius:10px;border:1px solid #3a4853;background:#0b1117;color:#fff;font:600 17px 'Nunito Sans';padding:0 12px">
  <div class="sts"><div><span>Rütbə</span><span></span><em>${RANKS[ri][1]}</em></div><div><span>Kubok</span><span></span><em>${S.kub}</em></div><div><span>Qələbə</span><span></span><em>${S.wins} / ${S.games}</em></div></div>
  <p class="note2">Rütbələr: ${RANKS.map(r => r[1] + ' ' + r[0]).join(' · ')}</p><div class="mrow"><button class="sec" data-x="close">Bağla</button><button class="pri" data-x="ok">Yadda saxla</button></div>`,
        (a, close) => {
          if (a === 'ok') {
            const v = d.querySelector('#nmIn').value.trim().slice(0, 16);
            if (v) S.name = v;
            save();
            hgRefresh();
            close();
          }
        }
      );
      d.querySelector('#nmIn').addEventListener('keydown', e => e.stopPropagation());
    };
    cv.addEventListener('click', e => {
      const r = cv.getBoundingClientRect(),
        x = e.clientX - r.left,
        y = e.clientY - r.top;
      for (const s of slots3) {
        if (Math.hypot(x - s.x, (y - s.y) * 2.2) < s.r * 1.1) {
          if (s.main) showUnit(s.k);
          else {
            S.feat = s.k;
            save();
            hgRefresh();
          }
          return;
        }
      }
    });
    Game.onResult = onResult;
  }
  return {
    init,
    show,
    setFac: f => {
      S.fac = f;
      save();
    },
    get save() {
      return S;
    },
    openChest,
    _s: () => S,
    _reset: () => {
      S = fresh();
      save();
    }
  };
})();
