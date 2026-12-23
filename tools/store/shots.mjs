/*
 * Play Store üçün ekran şəkilləri (1920×1080 JPEG): oyunun özündən, səhnələr hər dəfə eyni toxumla qurulur.
 *
 *   npm run dev                                   # ayrı terminalda
 *   node tools/store/shots.mjs [ad ...]           # store/shots/<ad>.jpg; adsız — hamısı
 *
 * Döyüş səhnəsi: bot bir neçə dəqiqə baza qurur, sonra iki dəstə açıq yerdə üz-üzə qoyulur və qısa döyüş gedir.
 * Şəkillərdə yalnız oyunda həqiqətən olan şeylər görünməlidir (Google "yanıldıcı şəkil" qaydası).
 */
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { BOT } from '../../tests/bot.mjs';

const URL0 = process.env.GAME_URL || 'http://localhost:5173/';
const CHROME =
  process.env.CHROME ||
  [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
  ].find(f => fs.existsSync(f));
const OUT = new URL('../../store/shots/', import.meta.url);
fs.mkdirSync(OUT, { recursive: true });

/* ---------- səhifənin içində: döyüş səhnəsi ---------- */
async function stage(o) {
  const { ter, I, MW, MH, T, pass, popUsed } = await import('/src/game/core.js');
  const { canPlace } = await import('/src/game/production.js');
  document.querySelectorAll('.screen').forEach(s => (s.hidden = true));
  Intro.stop();
  // Xəritənin toxumu Math.random-dan seçilir: hər dəfə eyni xəritə alınsın.
  const R = Math.random;
  let s = 4321;
  Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  Game.start(1, o.fac || 0, o.map, o.mode);
  Math.random = R;
  const G = Game._dbg,
    S = G.S,
    me = S.P[0];
  S.AI.noAttack = true;
  me.credits = 30000;
  me.tier = 3;
  botSeed(o.seed || 21);
  for (let n = 0; n < 60 * (o.sec || 200); n++) {
    if (n % 40 === 0)
      for (const c of bot(0))
        if (c && (['dep', 'bld', 'plc'].includes(c.k) || (c.k === 'trn' && popUsed(0) < (o.army ?? 18))))
          G.issue(c);
    G.update(1 / 60);
    if (n % 1500 === 0) await new Promise(r => setTimeout(r, 0));
  }
  const hq = S.ents.find(e => e.team === 0 && e.type === 'hq');
  // Enerji çatmırsa, əlavə stansiya.
  for (let g = 0; g < 4 && me.use > me.pow - 6; g++) {
    let done = false;
    for (let r = 3; r < 12 && !done; r++)
      for (let j = -r; j <= r && !done; j++)
        for (let i = -r; i <= r && !done; i++) {
          const x = Math.round(hq.x / T) + i,
            y = Math.round(hq.y / T) + j;
          if (canPlace(0, 'power', x, y, 1)) done = !!G.addB(0, 'power', x, y) || true;
        }
    G.update(1 / 60);
  }
  let at = [hq.x / T, hq.y / T],
    mine = [];
  if (o.mine) {
    // Qərargahdan `dist` xana aralıda ən yaxın açıq yer.
    const ok = (x, y) =>
      x > 2 &&
      y > 2 &&
      x < MW - 3 &&
      y < MH - 3 &&
      (o.sea ? ter[I(x, y)] === 2 : pass(x, y) && ter[I(x, y)] !== 2);
    let bd = 1e9;
    for (let y = 6; y < MH - 6; y++)
      for (let x = 6; x < MW - 6; x++) {
        let n = 0;
        for (let j = -4; j < 5; j++) for (let i = -6; i < 7; i++) if (ok(x + i, y + j)) n++;
        const d = Math.abs(Math.hypot(x - hq.x / T, y - hq.y / T) - (o.dist || 11));
        if (n >= (o.sea ? 95 : 100) && d < bd) {
          bd = d;
          at = [x, y];
        }
      }
    const put = (list, team, dx) =>
      list.map((k, i) => {
        const x = at[0] + dx + (i % 2 ? 0.9 : -0.4) * Math.sign(dx),
          y = at[1] - 3.4 + i * (7 / Math.max(1, list.length - 1)),
          u = G.addU(team, k, x * T, y * T);
        u.order = { t: 'idle' };
        return u;
      });
    mine = put(o.mine, 0, -(o.gap || 3.2));
    put(o.foe, 1, o.gap || 3.2);
    for (let n = 0; n < 60 * (o.fight || 2.6); n++) G.update(1 / 60);
  }
  S.sel = o.sel ? mine.filter(e => !e.dead) : [];
  me.credits = 6450;
  G.cam.z = o.z || 1.15;
  G.center((at[0] + (o.ox || 0)) * T, (at[1] + (o.oy || 0)) * T);
  S.redraw = true;
}

const click =
  (sel, wait = 900) =>
  async p => {
    await p.evaluate(s => document.querySelector(s).click(), sel);
    await p.waitForTimeout(wait);
  };
const SHOTS = {
  '1-doyus': {
    map: 'abseron',
    mode: 'pts',
    mine: ['tank', 'heavy', 'tank', 'rocket', 'rifle', 'rifle', 'scout', 'arty', 'mlrs'],
    foe: ['tank', 'flame', 'rifle', 'rifle', 'rocket', 'heavy', 'tank'],
    sel: true,
    z: 1.3
  },
  '2-baza': { map: 'senaye', mode: 'pts', fac: 1, sec: 300, z: 1.25, ox: 4, oy: 1, army: 30 },
  '3-gece': {
    map: 'liman',
    mode: 'annih',
    mine: ['heavy', 'tank', 'mlrs', 'apc', 'rifle', 'rifle', 'heli'],
    foe: ['heavy', 'flame', 'tank', 'rifle', 'rocket', 'aa'],
    z: 1.3
  },
  '4-deniz': {
    map: 'korfez',
    mode: 'pts',
    mine: ['frigate', 'gunboat', 'mboat', 'frigate'],
    foe: ['gunboat', 'frigate', 'mboat', 'gunboat'],
    sea: true,
    dist: 14,
    gap: 2.6,
    fight: 3.4,
    z: 1.6,
    ox: 0.5,
    oy: 0.5
  },
  '5-anqar': async () => {},
  '6-kampaniya': click('#bCamp'),
  '7-magaza': click('#bShop'),
  '8-qelebe': async p => {
    await p.evaluate(BOT);
    await p.evaluate(stage, { map: 'abseron', mode: 'annih' });
    await p.evaluate(() => {
      const G = Game._dbg;
      Game.onResult = null;
      for (const e of [...G.S.ents]) if (e.team === 1) G.kill(e);
      for (let i = 0; i < 90; i++) G.update(1 / 60);
    });
    await p.waitForTimeout(3600);
  }
};

const want = process.argv.slice(2);
const jobs = Object.entries(SHOTS).filter(([n]) => !want.length || want.some(w => n.includes(w)));
const browser = await chromium.launch({ executablePath: CHROME });
let bad = 0;
async function shoot([name, job]) {
  const ctx = await browser.newContext({
    viewport: { width: 1200, height: 675 },
    deviceScaleFactor: 1.6,
    hasTouch: true,
    isMobile: true
  });
  const p = await ctx.newPage();
  p.on('pageerror', e => {
    bad++;
    console.log(`✗ ${name}: ${e.message}`);
  });
  await p.addInitScript(() => {
    localStorage.setItem('neft-tut', '1');
    localStorage.setItem('neft-tour', '1');
  });
  await p.goto(URL0);
  await p.waitForFunction(() => document.getElementById('loadScr')?.hidden !== false, null, {
    timeout: 60000
  });
  await p.click('#tapStart');
  // Başlanğıc səhnəsindən anqara keçid bitsin.
  await p.waitForFunction(() => +getComputedStyle(document.getElementById('menuScr')).opacity > 0.99);
  await p.waitForTimeout(2500);
  // "Dostla oyna" serveri dərc olunana qədər mağazadakı versiyada yoxdur.
  await p.evaluate(() => {
    document.getElementById('bFr').hidden = true;
    document.getElementById('menuScr').classList.remove('has-fr');
  });
  if (typeof job === 'function') await job(p);
  else {
    await p.evaluate(BOT);
    await p.evaluate(stage, job);
    await p.waitForTimeout(1300);
  }
  await p.evaluate(() => (document.getElementById('toasts').innerHTML = ''));
  await p.screenshot({
    path: fileURLToPath(new URL(name + '.jpg', OUT)),
    type: 'jpeg',
    quality: 93
  });
  await ctx.close();
  console.log('✓ ' + name);
}
// Üç səhifə birlikdə: tez bitir, kompüteri yükləmir.
await Promise.all(
  [0, 1, 2].map(async () => {
    for (let j; (j = jobs.shift());) await shoot(j);
  })
);
await browser.close();
process.exit(bad ? 1 : 0);
