/* Neft və Külək: anqar, qoşunlar, sandıqlar, mağaza, mükafatlar */
import { fpsGate } from './fps.js';
import chestWood from './assets/ui/chests/wood.webp';
// Kolleksiya nişanları və profil çərçivələri (Codex, models/customization → src/assets/ui/skins).
const SKIMG = import.meta.glob('./assets/ui/skins/*.webp', { eager: true, query: '?url', import: 'default' });
const skImg = (col, k) => SKIMG[`./assets/ui/skins/${col}-${k}.webp`];
import chestWoodOpen from './assets/ui/chests/wood_open.webp';
import chestSilver from './assets/ui/chests/silver.webp';
import chestGold from './assets/ui/chests/gold.webp';
import chestGoldOpen from './assets/ui/chests/gold_open.webp';
import chestWoodShut from './assets/ui/chests/wood_shut.webp';
import chestGoldShut from './assets/ui/chests/gold_shut.webp';
import chestEpic from './assets/ui/chests/epic.webp';
import chestEpicShut from './assets/ui/chests/epic_shut.webp';
import chestEpicOpen from './assets/ui/chests/epic_open.webp';
import chestLeg from './assets/ui/chests/leg.webp';
import chestLegShut from './assets/ui/chests/leg_shut.webp';
import chestLegOpen from './assets/ui/chests/leg_open.webp';

const CHEST_IMG = { wood: chestWood, silver: chestSilver, gold: chestGold, epic: chestEpic, leg: chestLeg };
// Açılış pəncərəsi: bağlı və açıq kadr eyni çərçivədədir (qapaq yuxarı qalxanda şəkil yerindən oynamır).
const CHEST_SHUT = {
  wood: chestWoodShut,
  silver: chestSilver,
  gold: chestGoldShut,
  epic: chestEpicShut,
  leg: chestLegShut
};
const CHEST_OPEN = {
  wood: chestWoodOpen,
  silver: chestSilver,
  gold: chestGoldOpen,
  epic: chestEpicOpen,
  leg: chestLegOpen
};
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
    'heavy',
    'apc',
    'aa',
    'repair',
    'mboat',
    'hover',
    'heli',
    'mlrs'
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
    heavy: 4,
    apc: 1,
    aa: 2,
    repair: 2,
    mboat: 2,
    hover: 3,
    heli: 4,
    mlrs: 5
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
    heavy: 2,
    apc: 0,
    aa: 1,
    repair: 1,
    mboat: 1,
    hover: 1,
    heli: 2,
    mlrs: 2
  };
  const RN = ['Adi', 'Nadir', 'Epik'],
    RW = [3, 2, 1];
  const NEED = [0, 4, 10, 20, 40, 70, 110],
    GC = [0, 100, 300, 700, 1500, 3000, 5000];
  /* Sandıqlar: t — açılma vaxtı (san), g — qızıl, c — kart sayı, k — neçə növ bölmə,
     h — Şərəf nişanı, m — Almaz, ep — ən azı neçə növ Epik kart (varsa). */
  const CH = {
    wood: { n: 'Taxta sandıq', t: 180, g: [40, 80], c: 6, k: 2 },
    silver: { n: 'Gümüş sandıq', t: 900, g: [120, 200], c: 16, k: 3 },
    gold: { n: 'Qızıl sandıq', t: 3600, g: [350, 550], c: 40, k: 4, h: [2, 4] },
    epic: { n: 'Komandir sandığı', t: 8 * 3600, g: [900, 1300], c: 90, k: 5, h: [6, 10], ep: 1 },
    leg: {
      n: 'Əfsanəvi sandıq',
      t: 12 * 3600,
      g: [2200, 3200],
      c: 200,
      k: 6,
      h: [15, 25],
      m: [10, 20],
      ep: 2
    }
  };
  // Valyutalar: qızıl — gündəlik; Şərəf nişanı — yalnız oynayaraq (qələbə, rütbə, kampaniya);
  // Almaz — dəyərli (indi rütbə və kampaniyadan, gələcəkdə həqiqi pulla, onda hesab serverdə aparılmalıdır).
  const RANK_GEM = [0, 20, 30, 40, 60, 80, 120],
    RANK_HONOR = [0, 5, 10, 15, 20, 30, 50],
    MISSION_RW = { g: 150, h: 5, m: 10 };
  // Mağaza qiymətləri. p: [valyuta, miqdar]
  const SHOP_CH = { silver: ['gold', 250], gold: ['gold', 800], epic: ['honor', 60], leg: ['gem', 150] };
  const PACKS = [
    { id: 'start', n: 'Başlanğıc paketi', p: 60, once: 1, ch: 'silver', g: 1500, h: 10, tag: 'BİR DƏFƏLİK' },
    { id: 'purse', n: 'Qızıl kisəsi', p: 40, g: 1000 },
    { id: 'armor', n: 'Zireh paketi', p: 120, ch: 'epic', g: 1500 },
    { id: 'cmdr', n: 'Komandir paketi', p: 300, once: 1, ch: 'leg', g: 5000, h: 50, tag: 'ƏN SƏRFƏLİ' }
  ];
  const CUR = { gold: 'Qızıl', honor: 'Şərəf nişanı', gem: 'Almaz' };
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
      honor: 0,
      gem: 0,
      best: 0, // indiyə qədər çatılan ən yüksək rütbə (rütbə mükafatı bir dəfə verilir)
      packs: [], // alınmış bir dəfəlik paketlər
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
      games: 0,
      skins: [], // alınmış görünüş modelləri ('qizil-neft-tank' ...)
      skin: {}, // bölmə → seçilmiş kolleksiya ('tank' → 'qizil-neft')
      badge: '' // taxılmış kolleksiya nişanı: profil çərçivəsi + Qərargahın bayrağı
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
    // Köhnə yaddaş: artıq çatılmış rütbələrə görə mükafat yenidən verilməsin.
    S.best = Math.max(S.best, rankIx(S.kub));
    // Sonradan əlavə olunan bölmələr: artıq çatılmış rütbəyə aiddirsə, kartı verilir.
    unlockTo(rankIx(S.kub));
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
    Game.setMeta({ lv, deck: S.deck.slice(), skin: { ...S.skin }, badge: S.badge });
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
    // Valyuta ikonları index.html-dəki rəngli simvollardandır (#cur-gold, #cur-honor, #cur-gem).
    coin: '<svg class="cur"><use href="#cur-gold"/></svg>',
    honor: '<svg class="cur"><use href="#cur-honor"/></svg>',
    gem: '<svg class="cur"><use href="#cur-gem"/></svg>',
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
  /** Sandıq şəkli (Poly Haven CC0 modellərindən render: tools/render/chests.py). */
  function chestSVG(t, cls = '') {
    const src = cls === 'big' ? CHEST_SHUT[t] : CHEST_IMG[t];
    return `<img class="chs ${cls}" src="${src}" alt="" draggable="false">`;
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
    $('hgAv').innerHTML = avatar(S.badge);
    // Taxılmış nişanın bayrağı tərəf kartının fonunda (Codex: models/customization/<kolleksiya>/base-flag-v2).
    const fl = S.badge && skImg(S.badge, 'flag'),
      fc = $('hgFac');
    fc.classList.toggle('flagged', !!fl);
    fc.style.setProperty('--flag', fl ? `url("${fl}")` : 'none');
    $('hgRank').textContent = RANKS[ri][1];
    $('hgKub').textContent = S.kub;
    $('hgGold').textContent = S.gold;
    $('hgHonor').textContent = S.honor;
    $('hgGem').textContent = S.gem;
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
      `<div style="display:grid;justify-items:center;gap:8px;text-align:center">${chestSVG(s.t)}<h3 style="margin:0;font:800 28px 'Barlow Condensed'">${c.n}</h3><p class="note2">${msg || 'Qalan vaxt: ' + fmtT(r)}</p><p class="note2">İçində: ${chestHas(s.t)}</p></div><div class="mrow" style="justify-content:center"><button class="sec" data-x="close">Gözlə</button><button class="gbtn" data-x="now" ${S.gold < cost ? 'disabled' : ''}>İndi aç ${I.coin} ${cost}</button></div>`,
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
  function pickCards(n, k, ep = 0) {
    const pool = ORDER.filter(owned);
    const ch = [];
    // Dəyərli sandıqlar: ən azı `ep` növ epik bölmə (açılıbsa).
    const epics = pool.filter(u => RAR[u] === 2);
    while (ch.length < Math.min(ep, epics.length, k)) {
      const u = epics[Math.floor(Math.random() * epics.length)];
      if (!ch.includes(u)) ch.push(u);
    }
    const w = pool.map(u => RW[RAR[u]]);
    for (let i = ch.length; i < Math.min(k, pool.length); i++) {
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
  const roll = r => (r ? r[0] + Math.round(Math.random() * (r[1] - r[0])) : 0);
  /** Sandığın tərkibi mətn kimi (mağaza və pəncərələr üçün). */
  function chestHas(t) {
    const c = CH[t],
      p = [`${c.g[0]}–${c.g[1]} qızıl`, `${c.c} kart`];
    if (c.h) p.push(`${c.h[0]}–${c.h[1]} şərəf`);
    if (c.m) p.push(`${c.m[0]}–${c.m[1]} almaz`);
    if (c.ep) p.push(`${c.ep}+ epik`);
    return p.join(' · ');
  }
  function grant(t) {
    const c = CH[t],
      g = roll(c.g),
      h = roll(c.h),
      m = roll(c.m),
      cards = pickCards(c.c, c.k, c.ep || 0);
    S.gold += g;
    S.honor += h;
    S.gem += m;
    for (const [u, n] of cards) S.cards[u].n += n;
    save();
    return { g, h, m, cards };
  }
  function openChest(t) {
    const r = grant(t);
    const d = document.createElement('div');
    d.id = 'chOpen';
    d.innerHTML = `<div class="rays"></div>${chestSVG(t, 'big')}<h2>${CH[t].n}</h2><p class="hint">Açmaq üçün toxun</p><div class="rwl"></div>`;
    document.body.appendChild(d);
    let st = 0;
    const list = d.querySelector('.rwl'),
      items = [['gold', r.g], ...(r.h ? [['honor', r.h]] : []), ...(r.m ? [['gem', r.m]] : []), ...r.cards];
    const next = () => {
      if (st === 0) {
        d.classList.add('on');
        d.querySelector('.big').src = CHEST_OPEN[t];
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
      if (CUR[it[0]]) {
        el.className = 'rwc cur-' + it[0];
        el.innerHTML =
          (it[0] === 'gold' ? I.coin : I[it[0]]) + `<b>+${it[1]}</b><small>${CUR[it[0]]}</small>`;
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
    // Çətin rejimdə nadir hallarda Komandir sandığı da düşür.
    const t = r < P[0] ? 'wood' : r < P[1] ? 'silver' : r < 0.99 || diff < 2 ? 'gold' : 'epic';
    S.chests[i] = { t, st: null };
    return t;
  }
  function onResult(r) {
    const ri0 = rankIx(S.kub),
      k0 = S.kub;
    S.games++;
    let gold,
      dk,
      hon = 0,
      gem = 0,
      ch = null;
    if (r.win) {
      S.wins++;
      hon = [1, 2, 3][r.diff];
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
    // Rütbə mükafatı: hər rütbəyə ilk dəfə çatanda bir dəfə.
    for (; S.best < ri; S.best++) {
      gem += RANK_GEM[S.best + 1];
      hon += RANK_HONOR[S.best + 1];
    }
    S.honor += hon;
    S.gem += gem;
    save();
    const lo = RANKS[ri][0],
      hi = RANKS[ri + 1] ? RANKS[ri + 1][0] : lo + 1,
      pa = ri > ri0 ? 0 : Math.max(0, Math.min(100, ((k0 - lo) / (hi - lo)) * 100)),
      pb = Math.max(0, Math.min(100, ((S.kub - lo) / (hi - lo)) * 100));
    let h = `<div class="rw"><div class="rwr"><span class="ri">${I.coin}+${gold}</span>${hon ? `<span class="ri">${I.honor}+${hon}</span>` : ''}${gem ? `<span class="ri">${I.gem}+${gem}</span>` : ''}<span class="ri ${dk < 0 ? 'neg' : ''}">${I.cup}${dk > 0 ? '+' : ''}${dk}</span>${ch ? `<span class="ri">${chestSVG(ch)}${CH[ch].n}</span>` : r.win ? '<span class="ri neg" style="font-size:14px">Sandıq yerləri doludur</span>' : ''}</div>
 <div class="rk"><span>${RANKS[ri][1]}</span><i><b style="--a:${pa}%;--b:${pb}%"></b></i><span>${RANKS[ri + 1] ? RANKS[ri + 1][1] : 'MAX'}</span></div>`;
    if (ri > ri0)
      h += `<p class="rkup">Yeni rütbə: ${RANKS[ri][1]}!${got.length ? ' Açıldı: ' + got.map(k => Game.U[k].n).join(', ') : ''}</p>`;
    return h + '</div>';
  }
  /** Kampaniya missiyası: ilk dəfə keçəndə mükafat. */
  function onMission(m) {
    if (!m.win || !m.first) return '';
    S.gold += MISSION_RW.g;
    S.honor += MISSION_RW.h;
    S.gem += MISSION_RW.m;
    save();
    return `<div class="rw"><div class="rwr"><span class="ri">${I.coin}+${MISSION_RW.g}</span><span class="ri">${I.honor}+${MISSION_RW.h}</span><span class="ri">${I.gem}+${MISSION_RW.m}</span></div><p class="note2" style="margin:6px 0 0">İlk dəfə keçdiyin missiyanın mükafatı</p></div>`;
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
    Game.drawIcon(d.querySelector('canvas'), look(k));
    skinRow(d, k);
  }
  /* ---------- görünüşlər (kosmetik) ---------- */
  const SKN = () => Game.SKINS;
  /** Bölmənin göründüyü model: seçilmiş görünüş və ya adi model (anqar kartları üçün). */
  const look = k => (S.skin[k] && SKN()[S.skin[k]] ? SKN()[S.skin[k]].units[k] : k);
  const RCOL = { epic: '#b77bff', leg: '#ffcf4a' },
    RNAME = { epic: 'EPİK', leg: 'ƏFSANƏVİ' };
  const skinsOf = u => Object.entries(SKN()).filter(([, s]) => s.units[u]);
  const ownSkin = m => S.skins.includes(m);
  const skinPrice = col => Game.SKIN_PRICE[SKN()[col].r];
  const tName = k => (Game.U[k] || Game.B[k]).n;
  // Kolleksiyanın nişanı onun istənilən görünüşünü alana açılır.
  const ownBadge = col => Object.values(SKN()[col].units).some(ownSkin);
  /** Profil avatarı: taxılmış nişan çərçivənin içində, yoxdursa medal. */
  const avatar = col =>
    col && SKN()[col]
      ? `<span class="pav"><img src="${skImg(col, 'emblem')}" alt=""><img src="${skImg(col, 'frame')}" alt=""></span>`
      : '<svg class="gold"><use href="#i-medal" /></svg>';
  function setBadge(col) {
    S.badge = col;
    save();
    hgRefresh();
    mToast(
      col ? SKN()[col].n + ' nişanı taxıldı: profil çərçivəsi və Qərargahın bayrağı' : 'Nişan çıxarıldı'
    );
  }
  /** Bölmə pəncərəsində "Görünüş" sırası: Standart + kolleksiyalar (alınmış — seç, alınmamış — bax və al). */
  function skinRow(d, k) {
    const list = skinsOf(k);
    if (!list.length) return;
    const cur = S.skin[k] || '';
    const row = document.createElement('div');
    row.className = 'skrow';
    row.innerHTML =
      '<h4>Görünüş</h4><div class="sks">' +
      [['', null], ...list]
        .map(([col, s]) => {
          const m = s ? s.units[k] : k,
            own = !s || ownSkin(m);
          return `<button class="sk${col === cur ? ' on' : ''}${own ? '' : ' lk'}" data-sk="${col}" style="--rc:${s ? RCOL[s.r] : '#6f7f89'}"><canvas width="96" height="96" data-k="${m}"></canvas><b>${s ? s.n : 'Standart'}</b><small>${col === cur ? 'Seçilib' : own ? 'Seç' : I.gem + ' ' + skinPrice(col)}</small></button>`;
        })
        .join('') +
      '</div>';
    d.querySelector('.mcard').insertBefore(row, d.querySelector('.mcard .mrow'));
    row.querySelectorAll('canvas').forEach(c => Game.drawIcon(c, c.dataset.k));
    row.addEventListener('click', e => {
      const b = e.target.closest('[data-sk]');
      if (!b) return;
      const col = b.dataset.sk;
      if (!col || ownSkin(SKN()[col].units[k])) {
        equipSkin(k, col);
        d.remove();
        showUnit(k);
      } else skinView(col, k);
    });
  }
  function equipSkin(u, col) {
    if (col) S.skin[u] = col;
    else delete S.skin[u];
    save();
    mToast(tName(u) + ': ' + (col ? SKN()[col].n : 'standart görünüş'));
  }
  function buySkin(col, u, after) {
    const s = SKN()[col],
      m = s.units[u],
      p = skinPrice(col);
    if (ownSkin(m)) return;
    if (S.gem < p) {
      mToast('Almaz çatışmır: ' + p + ' lazımdır.');
      return;
    }
    confirmBuy(
      `<canvas class="bpic" width="96" height="96" data-k="${m}"></canvas>`,
      s.n + ' · ' + tName(u),
      'Yalnız görünüş: gücü dəyişmir. Alanda dərhal seçilir.',
      price('gem', p),
      () => {
        if (S.gem < p || ownSkin(m)) return;
        S.gem -= p;
        S.skins.push(m);
        S.skin[u] = col;
        save();
        hgRefresh();
        mToast(s.n + ' · ' + tName(u) + ' sənindir!');
        // İlk nişan avtomatik taxılır (sonra profildə və ya mağazada dəyişmək olar).
        if (!S.badge)
          setTimeout(() => {
            setBadge(col);
            if ($('shSkins')) renderSkins();
          }, 1600);
        // Mağazadakı kartlar və nişan düyməsi yenilənsin (əvvəl "açılır" yazısı qalırdı).
        if ($('shSkins')) renderSkins();
        after && after();
      }
    );
    const c = document.querySelector('.mdlg:last-child canvas.bpic');
    if (c) Game.drawIcon(c, m);
  }
  /**
   * Görünüşə baxış: barmaqla döndər, yaxınlaşdır, fraksiya rəngini dəyiş, döyüşdəki ölçüdə gör.
   * Şəkil oyunun öz kadrlarıdır (16 istiqamət), yəni burada görünən döyüşdəkinin eynisidir.
   */
  function skinView(col, u) {
    const s = SKN()[col],
      m = s.units[u];
    // 'orig': görünüşün əsl rəngləri (3D); "Yaşıl/Qırmızı" döyüşdəki boyanı göstərir.
    let fac = 'orig',
      a = Math.PI * 0.62,
      el = 0.42, // 3D: kameranın yüksəklik bucağı (şaquli sürüşdürmə)
      zoom = 1,
      battle = false,
      drag = null,
      idle = 0;
    const buyBtn = () =>
      ownSkin(m)
        ? S.skin[u] === col
          ? '<button class="sec" disabled>Seçilib</button>'
          : '<button class="gbtn" data-x="equip">Seç</button>'
        : `<button class="gbtn" data-x="buy">Al ${price('gem', skinPrice(col))}</button>`;
    const d = dlg(
      `<div class="skv" style="--rc:${RCOL[s.r]}"><div class="skh"><span class="rr">${RNAME[s.r]}</span><h3>${s.n} · ${tName(u)}</h3><p>${s.d}</p></div>
  <canvas class="skc" width="1120" height="640"></canvas><canvas class="skc sk3" hidden></canvas>
  <div class="skt"><div class="seg"><button data-x="fac" data-v="orig" class="on">Əsl rəng</button><button data-x="fac" data-v="green">Yaşıl</button><button data-x="fac" data-v="iron">Qırmızı</button></div>
  <div class="seg"><button data-x="mode" data-v="0" class="on">Yaxından</button><button data-x="mode" data-v="1">Döyüşdə</button></div>
  <div class="seg zm"><button data-x="zoom" data-v="-1" aria-label="Uzaqlaşdır">−</button><button data-x="zoom" data-v="1" aria-label="Yaxınlaşdır">+</button></div></div>
  <p class="note2">${Game.B[u] ? 'Yalnız görünüşdür, binanın gücü dəyişmir.' : 'Barmaqla sürüşdür: döndər. Yalnız görünüşdür, bölmənin gücü dəyişmir.'}</p>
  <div class="mrow"><button class="sec" data-x="close">Bağla</button><span class="skb">${buyBtn()}</span></div></div>`,
      (x, close, b) => {
        if (x === 'fac') fac = b.dataset.v;
        if (x === 'mode') battle = b.dataset.v === '1';
        if (x === 'zoom') zoom = Math.max(0.7, Math.min(2.2, zoom + +b.dataset.v * 0.3));
        if (x === 'fac' || x === 'mode')
          b.parentNode.querySelectorAll('button').forEach(o => o.classList.toggle('on', o === b));
        if (x === 'buy') buySkin(col, u, () => (d.querySelector('.skb').innerHTML = buyBtn()));
        if (x === 'equip') {
          equipSkin(u, col);
          d.querySelector('.skb').innerHTML = buyBtn();
        }
      }
    );
    const cv = d.querySelector('.skc'),
      cv3 = d.querySelector('.sk3'),
      g = cv.getContext('2d');
    Game.wantSprite(m);
    // Yaxından baxış həqiqi 3D-dir (Codex GLB, three.js ayrıca yüklənir); hazır olana qədər və "Döyüşdə"
    // rejimində oyunun öz sprite-ları çəkilir.
    // Yüklənənə qədər köhnə (sprite) model göstərilmir: yalnız irəliləyiş. Sprite yalnız 3D alınmayanda
    // (WebGL yoxdur, model yoxdur) ehtiyat kimi çəkilir.
    let v3 = null,
      s3 = 'load', // 'load' | 'ok' | 'off'
      p3 = 0;
    import('./skin3d.js')
      .then(M => {
        p3 = 0.15;
        return M.has(m) ? M.mount(cv3, m, f => (p3 = 0.15 + 0.85 * f)) : null;
      })
      .then(v => {
        if (!v) s3 = 'off';
        else if (!d.isConnected) v.dispose();
        else {
          v3 = v;
          s3 = 'ok';
        }
      })
      .catch(e => {
        s3 = 'off';
        console.warn('3D baxış açılmadı:', e);
      });
    for (const c of [cv, cv3]) {
      c.addEventListener('pointerdown', e => {
        drag = { x: e.clientX, y: e.clientY, a, el };
        c.setPointerCapture(e.pointerId);
      });
      c.addEventListener('pointermove', e => {
        if (!drag) return;
        a = drag.a - (e.clientX - drag.x) * 0.012;
        el = Math.max(0.08, Math.min(1.1, drag.el + (e.clientY - drag.y) * 0.006));
      });
      const up = () => {
        drag = null;
        idle = 0;
      };
      c.addEventListener('pointerup', up);
      c.addEventListener('pointercancel', up);
      c.addEventListener(
        'wheel',
        e => {
          e.preventDefault();
          zoom = Math.max(0.7, Math.min(2.2, zoom - Math.sign(e.deltaY) * 0.15));
        },
        { passive: false }
      );
    }
    let last = performance.now();
    const W = cv.width;
    let H = cv.height;
    const due = fpsGate();
    const frame = now => {
      if (!d.isConnected) {
        if (v3) v3.dispose();
        return;
      }
      if (!due(now)) {
        requestAnimationFrame(frame);
        return;
      }
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!drag && (idle += dt) > 1.5) a += dt * 0.5; // toxunulmayanda yavaş fırlanır
      const in3 = v3 && !battle;
      if (cv.hidden !== !!in3) {
        cv.hidden = !!in3;
        cv3.hidden = !in3;
      }
      if (in3) {
        v3.draw(a, el, zoom, fac, now / 1000);
        requestAnimationFrame(frame);
        return;
      }
      // Telefonda kanvas hündürlüyü düzülüşdən gəlir: şəkil dartılmasın deyə nisbəti ona uyğunlaşdır.
      const ch = cv.clientWidth ? Math.round((W * cv.clientHeight) / cv.clientWidth) : H;
      if (ch && ch !== cv.height) cv.height = H = ch;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, W, H);
      g.imageSmoothingQuality = 'high';
      const t = now / 1000,
        sf = fac === 'orig' ? (S.fac ? 'iron' : 'green') : fac;
      if (battle) {
        // Döyüşdəki ölçü: qum sahəsi (xana 64×32 ekran pikseli, kanvas 2x), yanında adi bölmə müqayisə üçün.
        const k = 2 * zoom,
          cx = W / 2,
          cy = H * 0.55;
        g.save();
        g.translate(cx, cy);
        for (let i = -5; i <= 5; i++)
          for (let j = -5; j <= 5; j++) {
            const x = (i - j) * 32 * k,
              y = (i + j) * 16 * k,
              f = Math.max(0, 1 - Math.hypot(i, j) / 6.5);
            if (!f) continue;
            g.fillStyle = `rgba(${(i + j) & 1 ? '176,158,118' : '168,150,111'},${f})`;
            g.beginPath();
            g.moveTo(x, y - 16 * k);
            g.lineTo(x + 32 * k, y);
            g.lineTo(x, y + 16 * k);
            g.lineTo(x - 32 * k, y);
            g.fill();
          }
        g.restore();
        // Bina fırlanmır və böyükdür: aralarındakı məsafə yer planına görə.
        const sc = Game.spriteScale(m) * k,
          bw = Game.B[u] ? 60 + Game.B[u].w * 30 : 0,
          ab = Game.B[u] ? 0 : a,
          x0 = cx - (bw || 130) * k,
          x1 = cx + (bw || 30) * k,
          ly = bw ? 70 : 34;
        Game.drawModelView(g, u, sf, ab, x0, cy + 10 * k, sc, t);
        Game.drawModelView(g, m, sf, ab, x1, cy - 10 * k, sc, t);
        g.fillStyle = 'rgba(255,255,255,.55)';
        g.font = `600 ${11 * k}px Barlow, sans-serif`;
        g.textAlign = 'center';
        g.fillText('Standart', x0, cy + (10 + ly) * k);
        g.fillText(s.n, x1, cy + (ly - 10) * k);
      } else if (s3 === 'load') {
        // 3D model yüklənir: dairəvi irəliləyiş.
        const r = 78,
          cx = W / 2,
          cy = H / 2 - 24;
        g.lineWidth = 11;
        g.strokeStyle = 'rgba(255,255,255,.12)';
        g.beginPath();
        g.arc(cx, cy, r, 0, Math.PI * 2);
        g.stroke();
        g.strokeStyle = getComputedStyle(d.querySelector('.skv')).getPropertyValue('--rc') || '#e2b25a';
        g.lineCap = 'round';
        g.beginPath();
        g.arc(cx, cy, r, -Math.PI / 2 + t * 2, -Math.PI / 2 + t * 2 + Math.max(0.25, p3) * Math.PI * 2);
        g.stroke();
        g.fillStyle = '#e6ecef';
        g.font = '700 44px Barlow, sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(Math.round(p3 * 100) + '%', cx, cy);
        g.fillStyle = '#9fb0b8';
        g.font = '600 34px Barlow, sans-serif';
        g.fillText('3D model yüklənir…', cx, cy + r + 52);
      } else {
        // 3D alınmadı: oyunun sprite-ı. Model kadrın ~55%-ni tutsun (4.5 qatdan çox böyüdülmür: daha çoxu bulanıqlaşır).
        const sz = Game.spriteSize(m, sf),
          k = sz ? Math.min((W * 0.55) / sz[0], (H * 0.6) / sz[1], 4.5) * zoom : 1;
        if (!Game.drawModelView(g, m, sf, a, W / 2, H * 0.62 + (sz ? sz[1] * k * 0.2 : 0), k, t)) {
          g.fillStyle = '#9fb0b8';
          g.font = '600 28px Barlow, sans-serif';
          g.textAlign = 'center';
          g.fillText('Yüklənir…', W / 2, H / 2);
        }
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
  const badgeBtn = col =>
    S.badge === col
      ? `<button class="skbd on" data-b="bd:">Nişan taxılıb</button>`
      : ownBadge(col)
        ? `<button class="skbd" data-b="bd:${col}">Nişanı tax</button>`
        : `<span class="skbd lk">Nişan: istənilən görünüşü alana açılır</span>`;
  function renderSkins() {
    // Mağaza açılanda 3D baxışın kodu (three.js) qabaqcadan yüklənsin: baxış daha tez açılır.
    // (renderSkins modul yüklənəndə də çağırılır: buradakı let TDZ xətası verərdi.)
    if (!renderSkins.pre) renderSkins.pre = import('./skin3d.js').catch(() => {});
    $('shSkins').innerHTML = Object.entries(SKN())
      .map(
        ([col, s]) =>
          `<div class="skcol" style="--rc:${RCOL[s.r]}"><div class="skch"><img class="ske" src="${skImg(col, 'emblem')}" alt=""><div><span class="tag">${RNAME[s.r]}</span><b>${s.n}</b><small>${s.d}</small></div>${badgeBtn(col)}</div><div class="shop">${Object.entries(
            s.units
          )
            .map(([u, m]) => {
              const own = ownSkin(m);
              return `<div class="offer" style="--rc:${RCOL[s.r]}"><canvas width="96" height="96" data-k="${m}" data-v="${col}:${u}"></canvas><b>${tName(u)}</b><button class="buy" data-b="v:${col}:${u}">${own ? (S.skin[u] === col ? 'Seçilib' : 'Alınıb · bax') : 'Bax · ' + price('gem', skinPrice(col))}</button></div>`;
            })
            .join('')}</div></div>`
      )
      .join('');
    document.querySelectorAll('#shSkins canvas').forEach(c => Game.drawIcon(c, c.dataset.k));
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
        Game.drawIcon(b.querySelector('canvas'), look(k));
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
      Game.drawIcon(b.querySelector('canvas'), look(k));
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
  const curIc = c => (c === 'gold' ? I.coin : I[c]);
  const price = (c, n) => `${curIc(c)} ${n}`;
  function renderShop() {
    $('shGold').textContent = S.gold;
    $('shHonor').textContent = S.honor;
    $('shGem').textContent = S.gem;
    const now = Date.now(),
      fr = now >= S.free;
    let h = `<div class="offer"><span class="tag" style="--rc:#58e6a8">PULSUZ</span>${chestSVG('wood')}<b>Taxta sandıq</b><small>${fr ? 'Hər 4 saatdan bir pulsuz.' : 'Növbəti: ' + fmtT((S.free - now) / 1000)}</small><button class="buy free" data-b="free" ${fr ? '' : 'disabled'}>${fr ? 'Götür' : 'Gözlə'}</button></div>`;
    for (const t in SHOP_CH) {
      const [c, n] = SHOP_CH[t],
        rc = { epic: '#b77bff', leg: '#ffcf4a' }[t];
      h += `<div class="offer ch-${t}"${rc ? ` style="--rc:${rc}"` : ''}>${rc ? `<span class="tag">${t === 'leg' ? 'ƏFSANƏVİ' : 'EPİK'}</span>` : ''}${chestSVG(t)}<b>${CH[t].n}</b><small>${chestHas(t)}</small><button class="buy" data-b="${t}" ${S[c] < n ? 'disabled' : ''}>${price(c, n)}</button></div>`;
    }
    $('shChests').innerHTML = h;
    renderSkins();
    $('shPacks').innerHTML = PACKS.map(pk => {
      const got = pk.once && S.packs.includes(pk.id),
        rows = [
          pk.ch ? `<li>${chestSVG(pk.ch)}${CH[pk.ch].n}</li>` : '',
          pk.g ? `<li>${I.coin}${pk.g} qızıl</li>` : '',
          pk.h ? `<li>${I.honor}${pk.h} şərəf</li>` : ''
        ].join('');
      return `<div class="offer pack" style="--rc:#4ad8ff">${pk.tag ? `<span class="tag">${pk.tag}</span>` : ''}<b>${pk.n}</b><ul>${rows}</ul><button class="buy" data-b="p:${pk.id}" ${got || S.gem < pk.p ? 'disabled' : ''}>${got ? 'Alınıb' : price('gem', pk.p)}</button></div>`;
    }).join('');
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
    } else if (SHOP_CH[a]) {
      const [c, n] = SHOP_CH[a];
      if (S[c] < n) return;
      const buy = () => {
        if (S[c] < n) return;
        S[c] -= n;
        save();
        openChest(a);
        renderShop();
        hgRefresh();
      };
      // Dəyərli valyuta ilə alış təsdiq istəyir (təsadüfi toxunuşdan qoruma).
      if (c === 'gold') buy();
      else confirmBuy(chestSVG(a), CH[a].n, chestHas(a), price(c, n), buy);
      return;
    } else if (a.startsWith('p:')) {
      const pk = PACKS.find(x => x.id === a.slice(2));
      if (!pk || S.gem < pk.p || (pk.once && S.packs.includes(pk.id))) return;
      const has = [pk.ch && CH[pk.ch].n, pk.g && pk.g + ' qızıl', pk.h && pk.h + ' şərəf']
        .filter(Boolean)
        .join(', ');
      confirmBuy(pk.ch ? chestSVG(pk.ch) : I.coin, pk.n, has, price('gem', pk.p), () => {
        if (S.gem < pk.p || (pk.once && S.packs.includes(pk.id))) return;
        S.gem -= pk.p;
        S.gold += pk.g || 0;
        S.honor += pk.h || 0;
        if (pk.once) S.packs.push(pk.id);
        save();
        renderShop();
        hgRefresh();
        if (pk.ch) openChest(pk.ch);
        else mToast(pk.n + ': +' + pk.g + ' qızıl');
      });
      return;
    } else if (a.startsWith('v:')) {
      const [, col, u] = a.split(':');
      skinView(col, u);
      return;
    } else if (a.startsWith('bd:')) {
      setBadge(a.slice(3));
      renderSkins();
      return;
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
  function confirmBuy(pic, name, has, cost, ok) {
    dlg(
      `<div class="buyc">${pic}<h3>${name}</h3><p class="note2">${has}</p></div><div class="mrow" style="justify-content:center"><button class="sec" data-x="close">Ləğv et</button><button class="gbtn" data-x="ok">Al ${cost}</button></div>`,
      (x, close) => {
        if (x === 'ok') {
          close();
          ok();
        }
      }
    );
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
        `<div class="pbig">${avatar(S.badge)}</div><h3 style="margin:0;font:800 28px 'Barlow Condensed'">Komandir</h3><label class="note2" for="nmIn">Adın</label><input id="nmIn" maxlength="16" value="${esc(S.name)}" style="height:46px;border-radius:10px;border:1px solid #3a4853;background:#0b1117;color:#fff;font:600 17px 'Nunito Sans';padding:0 12px">
  <div class="sts"><div><span>Rütbə</span><span></span><em>${RANKS[ri][1]}</em></div><div><span>Kubok</span><span></span><em>${S.kub}</em></div><div><span>Qələbə</span><span></span><em>${S.wins} / ${S.games}</em></div></div>
  <p class="note2">Rütbələr: ${RANKS.map(r => r[1] + ' ' + r[0]).join(' · ')}</p>
  <label class="note2">Nişan (profil çərçivəsi və Qərargahın bayrağı)</label><div class="pbd">${[
    '',
    ...Object.keys(SKN())
  ]
    .map(col =>
      !col || ownBadge(col)
        ? `<button data-x="bd" data-v="${col}" class="${S.badge === col ? 'on' : ''}">${col ? avatar(col) : avatar('')}<small>${col ? SKN()[col].n : 'Yoxdur'}</small></button>`
        : `<button class="lk" disabled title="Kolleksiyanın istənilən görünüşünü al">${avatar(col)}<small>${SKN()[col].n}</small></button>`
    )
    .join(
      ''
    )}</div><div class="mrow"><button class="sec" data-x="close">Bağla</button><button class="pri" data-x="ok">Yadda saxla</button></div>`,
        (a, close, b) => {
          if (a === 'bd') {
            setBadge(b.dataset.v);
            d.querySelectorAll('.pbd button').forEach(o => o.classList.toggle('on', o === b));
            d.querySelector('.pbig').innerHTML = avatar(S.badge);
            return;
          }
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
    Game.onMission = onMission;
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
