/*
 * Play Store-un reklam şəkli (feature graphic): 1024×500, şəffaflıqsız PNG → store/<dil>/feature.png.
 *
 *   npm run dev  ·  node tools/store/feature.mjs
 *
 * Google-un tövsiyəsi: ikon təkrarlanmasın, "yüklə", qiymət, mükafat sözləri olmasın, əsas şeylər kənara yapışmasın.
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
const TEXT = {
  az: ['XƏZƏR SAHİLİ · 2049', 'NEFT<br>VƏ KÜLƏK', 'Baza qur. Ordu topla. Sahili qoru.'],
  en: ['CASPIAN COAST · 2049', 'NEFT<br>VƏ KÜLƏK', 'Build your base. Raise an army. Hold the coast.']
};
const face = (family, weight, file) =>
  ['latin-ext', 'latin']
    .map(
      set =>
        `@font-face{font-family:${family};font-weight:${weight};src:url(/node_modules/@fontsource/${file}/files/${file}-${set}-${weight}-normal.woff2);${set === 'latin' ? 'unicode-range:U+0000-00FF,U+2000-206F' : ''}}`
    )
    .join('');
const page = ([kicker, title, line]) => `<!doctype html><meta charset="utf-8"><style>
${face('Barlow', 700, 'barlow-condensed')}${face('Barlow', 800, 'barlow-condensed')}${face('Nunito', 600, 'nunito-sans')}
*{margin:0;box-sizing:border-box}
body{width:1024px;height:500px;overflow:hidden;color:#f4ead6;position:relative;background:#0b1216}
.art{position:absolute;inset:0;background:url(/src/assets/ui/hangar.webp) 100% 56%/1090px auto no-repeat;filter:saturate(1.12) contrast(1.05) brightness(1.08)}
.fade{position:absolute;inset:0;background:linear-gradient(90deg,#070d10f2 0,#070d10d9 24%,#070d1066 42%,#070d1000 58%),linear-gradient(0deg,#070d10b0 0,#070d1000 30%)}
.t{position:absolute;left:62px;top:50%;transform:translateY(-52%)}
.k{font:700 19px Barlow;letter-spacing:5px;color:#f1c879;display:flex;align-items:center;gap:14px}
.k:before{content:'';width:44px;height:3px;background:#f1c879}
h1{font:800 112px/0.94 Barlow;letter-spacing:1px;margin:20px 0 20px -4px;text-shadow:0 4px 26px #000c}
p{font:600 21px Nunito;color:#dfe5e1;text-shadow:0 2px 10px #000}
</style><div class="art"></div><div class="fade"></div><div class="t"><div class="k">${kicker}</div><h1>${title}</h1><p>${line}</p></div>`;

const browser = await chromium.launch({ executablePath: CHROME });
const p = await browser.newPage({ viewport: { width: 1024, height: 500 } });
await p.goto(URL0 + 'mexfilik.html'); // şrift və şəkil eyni ünvandan gəlsin
for (const [lang, t] of Object.entries(TEXT)) {
  await p.setContent(page(t), { waitUntil: 'load' });
  await p.evaluate(() => document.fonts.ready);
  const ok = await p.evaluate(
    () =>
      [...document.fonts].some(f => f.status === 'loaded') && document.fonts.check('800 112px Barlow', 'Ə')
  );
  if (!ok) throw new Error('şrift yüklənmədi');
  await p.screenshot({ path: `store/${lang}/feature.png` });
  console.log('✓ store/' + lang + '/feature.png');
}
await browser.close();
