/*
 * Simulyasiya reqressiya testi: bir neçə matçı toxumla 3 dəqiqə oynadır, vəziyyətin hash-ini
 * tests/sim-golden.json ilə müqayisə edir. Refaktor oyunun davranışını dəyişməməlidir.
 *
 *   npm run dev                     # başqa terminalda
 *   npm run test:sim                # müqayisə et
 *   npm run test:sim -- --update    # oyunun davranışı QƏSDƏN dəyişəndə etalonu yenilə
 *
 * GAME_URL (standart http://localhost:5173/), CHROME (Chrome/Edge yolu) ilə dəyişdirilə bilər.
 */
import fs from 'node:fs';
import crypto from 'node:crypto';
import { chromium } from 'playwright-core';

const GAME_URL = process.env.GAME_URL || 'http://localhost:5173/';
const CHROME =
  process.env.CHROME ||
  [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
  ].find(f => fs.existsSync(f));
const GOLDEN = new URL('./sim-golden.json', import.meta.url);
const update = process.argv.includes('--update');

const SCEN = {
  sk_abseron: "Game.start(2, 0, 'abseron')",
  sk_kur: "Game.start(1, 1, 'kur')",
  sk_adalar: "Game.start(0, 0, 'adalar')",
  sk_qafqaz: "Game.start(2, 1, 'qafqaz')",
  sk_seher: "Game.start(1, 0, 'seher')",
  sk_random: 'Game.start(1, 0)',
  m_green1: "Game.startMission(0, 'green')",
  m_green4: "Game.startMission(3, 'green')",
  m_green6: "Game.startMission(5, 'green')",
  m_iron2: "Game.startMission(1, 'iron')",
  m_iron3: "Game.startMission(2, 'iron')"
};

const browser = await chromium.launch({ executablePath: CHROME });
const errors = [],
  got = {};
// Ssenarilər ayrı səhifələrdə müstəqil gedir: 2-si paralel (nəticə sıradan asılı deyil; çoxu yaddaşı doldurur).
const queue = Object.entries(SCEN);
async function run([name, code]) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('pageerror', e => errors.push(`${name}: ${e.message}`));
  await page.addInitScript(() => localStorage.setItem('neft-tut', '1'));
  // Şəkil və səs simulyasiyaya aid deyil: yüklənməsə test xeyli tez bitir (.webp?import moduldur, o qalır).
  await page.route('**/*', r =>
    ['image', 'media', 'font'].includes(r.request().resourceType()) ? r.abort() : r.continue()
  );
  await page.goto(GAME_URL);
  await page.waitForTimeout(600);
  const snaps = await page.evaluate(code => {
    document.querySelectorAll('.screen').forEach(s => (s.hidden = true));
    // Matç toxumu və təsadüfi xəritə seçimi Math.random-dan gəlir: sabitləyirik.
    let s = 777;
    Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647;
    new Function(code)();
    const G = Game._dbg,
      out = [];
    // Sərbəst döyüş Qərargah maşını ilə başlayır: oyunçunun da bazası olsun.
    if (G.ents.some(e => e.team === 0 && e.type === 'mcv')) G.deploy();
    for (let k = 0; k < 6; k++) {
      for (let i = 0; i < 60 * 30; i++) G.update(1 / 60);
      out.push(
        JSON.stringify([
          Math.round(G.time * 100),
          G.P.map(p => [Math.round(p.credits), p.pow, p.use, p.tier]),
          G.ents
            .filter(e => !e.dead)
            .map(e => [e.id, e.type, e.team, Math.round(e.x), Math.round(e.y), Math.round(e.hp)])
        ])
      );
    }
    return out;
  }, code);
  got[name] = crypto.createHash('sha1').update(snaps.join('|')).digest('hex').slice(0, 16);
  await page.close();
}
await Promise.all(
  Array.from({ length: 2 }, async () => {
    while (queue.length) await run(queue.shift());
  })
);
await browser.close();

if (errors.length) {
  console.error('Səhifə xətaları:\n' + errors.join('\n'));
  process.exit(1);
}
if (update || !fs.existsSync(GOLDEN)) {
  fs.writeFileSync(GOLDEN, JSON.stringify(got, null, 2) + '\n');
  console.log('Etalon yazıldı: tests/sim-golden.json');
} else {
  const want = JSON.parse(fs.readFileSync(GOLDEN, 'utf8'));
  const bad = Object.keys(SCEN).filter(k => want[k] !== got[k]);
  for (const k of Object.keys(SCEN)) console.log(bad.includes(k) ? '✗' : '✓', k);
  if (bad.length) {
    console.error(
      `\n${bad.length} ssenari etalondan fərqlidir. Davranış qəsdən dəyişibsə: npm run test:sim -- --update`
    );
    process.exit(1);
  }
  console.log('\nHamısı etalonla eynidir.');
}
