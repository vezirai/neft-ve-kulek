/*
 * Xəritə seçimi üçün şəkillər: hər adlı xəritəni oyunun öz renderi ilə (dumansız, uzaq zoom) çəkir.
 *
 *   npm run dev   (başqa terminalda)
 *   node tools/maps/previews.cjs [id ...]
 *   python tools/maps/pack_previews.py
 *
 * Xam PNG-lər tools/maps/.cache/-ə yazılır, pack_previews.py kəsib src/assets/maps/<id>.webp edir.
 * Sistemdəki Chrome işlədilir (playwright-core).
 */
const path = require('node:path');
const fs = require('node:fs');
const { chromium } = require('playwright-core');

const OUT = path.join(__dirname, '.cache');
const URL = process.env.DEV_URL || 'http://localhost:5173/';
const CHROME = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
].find(f => fs.existsSync(f));

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: CHROME });
  const p = await b.newPage({ viewport: { width: 1600, height: 860 } });
  await p.goto(URL);
  await p.evaluate(() => localStorage.setItem('neft-tut', '1'));
  await p.reload();
  await p.waitForTimeout(3500);
  await p.addStyleTag({
    content: '#game > :not(#view), #view > :not(#gameCv), #cine, #coach { display: none !important; }'
  });
  const ids = process.argv.slice(2).length
    ? process.argv.slice(2)
    : await p.evaluate(() => Game.MAPS.map(m => m.id));
  for (const id of ids) {
    await p.evaluate(id => {
      document.querySelectorAll('.screen,.mscr').forEach(s => (s.hidden = true));
      Intro.stop();
      Game.start(1, 0, id);
    }, id);
    await p.waitForTimeout(1500);
    await p.evaluate(() => {
      Game._dbg.reveal(true);
      // Gecə xəritəsi (liman): uzaq zoomda fənər dairələri kiçikdir, önizləmədə qaranlığı yumşalt.
      const wx = Game._dbg.S.WX;
      if (wx.night) wx.dark = 0.3;
    });
    await p.waitForTimeout(800);
    // Kino/ölçü dəyişməsi kameranı geri qaytara bilər: çəkməzdən əvvəl yenə qur.
    // Panellər gizlədiləndən sonra kanvas ölçüsü dəyişib: oyun yenidən ölçsün, sonra zoom.
    await p.evaluate(() => dispatchEvent(new Event('resize')));
    await p.waitForTimeout(300);
    await p.evaluate(() => {
      // Xəritənin izometrik proyeksiyasının mərkəzi: px = (WW − WH) / 2, py = (WW + WH) / 4.
      const c = Game._dbg.cam,
        cv = document.getElementById('gameCv'),
        WW = 64 * 32,
        WH = 48 * 32;
      c.z = 0.42;
      c.x = (WW - WH) / 2 - cv.clientWidth / c.z / 2;
      c.y = (WW + WH) / 4 - cv.clientHeight / c.z / 2;
    });
    await p.waitForTimeout(300);
    await p.locator('#gameCv').screenshot({ path: path.join(OUT, id + '.png') });
    console.log('✓', id);
  }
  await b.close();
})();
