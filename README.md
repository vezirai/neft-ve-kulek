# Neft və Külək

Bakı və Xəzər sahilində keçən real vaxt strategiya oyunu (HTML5 canvas).

## Əmrlər

```sh
npm install        # ilk dəfə: asılılıqları qur
npm run dev        # inkişaf serveri: http://localhost:5173 (telefondan da açmaq olar, eyni Wi-Fi)
npm run build      # dist/ qovluğuna hazır versiya
npm run preview    # dist/ versiyasını yoxla
npm run lint       # ESLint
npm run format     # Prettier
```

## Quruluş

```
index.html          HTML (ekranlar, HUD)
src/main.js         giriş nöqtəsi: şriftlər, stillər, modullar
src/intro.js        açılış kinosu (window.Intro)
src/game.js         oyun mühərriki: xəritə, bölmələr, AI, çəkmə (window.Game)
src/meta.js         anqar, qoşunlar, sandıqlar, mağaza (window.Meta)
src/app.js          menyular, kampaniya xəritəsi, parametrlər, redaktor
src/styles/         CSS
public/             olduğu kimi kopyalanan fayllar (ikonlar, manifest, sw.js)
tests/              Playwright ssenariləri (GAME_URL, standart: http://localhost:5173/)
```

## Qeydlər

- Layihəni yolunda boşluq, `&` və ya ə/ş/İ kimi hərflər olmayan qovluqda saxla (məs. `C:\dev`):
  npm skriptləri və Android build alətləri belə yollarda xəta verir.
- `public/sw.js` köhnə PWA keşini təmizləyir və özünü söndürür.
