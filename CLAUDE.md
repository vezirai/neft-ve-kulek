# Neft və Külək — layihə qeydləri

Bakı və Xəzər sahilində keçən real vaxt strategiya oyunu (HTML5 canvas, Azərbaycan dilində interfeys).
Oyun əvvəl telefonda Claude ilə yazılıb, 2026-12-06-da VS Code-a köçürülüb və yenidən qurulub.

## İstifadəçi ilə ünsiyyət

- İstifadəçi ilə **Azərbaycan dilində** danış. Oyundakı bütün mətnlər də Azərbaycan dilindədir.
- Məqsəd: oyunu təkmilləşdirmək, server yazmaq və **Google Play Store**-da öz hesabında dərc etmək.
  "Ən doğru yol" seçilməlidir — keyfiyyət və uzunmüddətli dəstək qısa yoldan önəmlidir.

## Əmrlər

```sh
npm run dev       # http://localhost:5173 (--host: telefondan da açılır)
npm run build     # dist/
npm run preview   # dist/ yoxlaması
npm run lint      # ESLint (0 xəta olmalıdır)
npm run format    # Prettier
npm run test:sim  # simulyasiya reqressiyası (dev server açıq olmalıdır); qəsdən dəyişiklikdə: -- --update
npm run server    # "Dostla oyna" serveri (yerli, hesabsız; dev server /net-i ona ötürür). İlk dəfə: npm --prefix server ci
npm run test:room # serverin otaq məntiqi (Node, saniyələr)
npm run test:net  # iki brauzerlə onlayn döyüş (dev + server açıq olmalıdır); -- det | room: yalnız bir hissə
npm run apk       # Android debug APK (Capacitor); -- --install: USB ilə qoşulu telefona quraşdırıb açır
npm run key       # Play imza açarını yaradır (yalnız istifadəçi özü, terminalda; C:\Dev\neft-acar)
npm run aab       # Play üçün imzalı AAB (açar və məxfilik səhifəsindəki əlaqə e-poçtu olmalıdır)
```

## Quruluş

- `index.html` — bütün ekranların HTML-i; `src/main.js` — giriş nöqtəsi (şriftlər, CSS, modullar sırası).
- `src/game.js` — mühərrikin giriş nöqtəsi (`window.Game = api`). Mühərrik `src/game/`-dadır (ES modulları):
  - `core.js` (sabitlər T/MW/MH, köməkçilər, relyef massivləri), `state.js` (`S`: bir neçə moduldan dəyişdirilən
    vəziyyət: `S.ents`, `S.P`, `S.time`, `S.sel`, `S.fx` ...; `cam`, `byId` isə `core.js`-dən adi export), `rng.js`, `voice.js`, `data/` (qaydalar, kampaniya, palitralar).
  - `map`, `named-maps`, `points`, `modes` (Sərbəst döyüş rejimləri), `tutorial`, `entities`, `pathfinding`, `combat`, `units`, `production`, `ai`,
    `vision`, `draw`, `ui`, `input`, `audio`, `loop` (dövr, missiyalar, `setup`, `api`).
  - Modullar arasında dövri importlar var: modulun yüklənmə anında (top-level) başqa modulun `const`-unu oxuyan kod yazma.
  - Yalnız öz modulunda dəyişdirilən dəyişən `let` qalır; başqa moduldan dəyişdirilməli olsa, `S`-ə köçür.
- **Təsadüfilik**: simulyasiyada yalnız `rand()` (toxumlu, `rng.js`), görünüş/səsdə `frand()`. `Math.random` simulyasiyada qadağandır
  (determinizm: təkrar və PvP üçün). Hər matçın toxumu `setup`-da seçilir.
- **Oyunçunun əmrləri** (`src/game/cmd.js`): simulyasiyanı dəyişən hər düymə/toxunuş `issue({k, ...})` ilə gedir, `exec(tərəf, əmr)`
  icra edir (onlaynda hər iki telefonda eyni addımda). Yeni əmr = `RUN`-da yeni funksiya, bütün sahələri yoxlanılmış.
  Oyunçunun tərəfi `S.me`-dir (tək oyunda 0, onlaynda 0 və ya 1): UI-da `team === 0` yazma. Simulyasiya (`update`-in içi,
  `exec`) `S.me`, `S.sel`, `S.META`, `vis/expl` oxumamalıdır, yoxsa iki telefon ayrılır.
- **Riyaziyyat**: simulyasiyada `Math.sin/cos/atan2/hypot/pow` və `**` qadağandır (nəticə brauzer versiyasından asılıdır; ESLint
  tutur) → `src/game/dmath.js`. `Math.sqrt/floor/abs` olar.
- `src/intro.js` (`window.Intro`), `src/meta.js` (`window.Meta`: anqar, kartlar, sandıqlar, mağaza, `localStorage` açarı `neft-meta`),
  `src/app.js` (menyular, kampaniya xəritəsi, parametrlər, xəritə redaktoru).
- Modullar hələ `window.*` qlobalları ilə əlaqələnir; `main.js`-dəki import sırası vacibdir.
- `Game._dbg` — test üçün daxili API (update, ents, P, kill və s.).
- `public/sw.js` — köhnə PWA keşini silən və özünü söndürən service worker (qəsdən).
- Şriftlər `@fontsource` ilə oyunun içindədir (latin + latin-ext, ə/ş/ğ/ı üçün).

## Yol xəritəsi (razılaşdırılıb)

1. **Təməl** — bitib: HTML/CSS/JS ayrıldı, Prettier, Git, Vite, ESLint, lokal şriftlər, ASCII yol.
2. **Modullar** — bitib: `src/game/`-da 17 modul, toxumlu RNG, `npm run test:sim`. Qalıb: məkan şəbəkəsi (spatial hash)
   ilə `ents` dövrlərinin azaldılması (izometrik keçiddən sonra, böyük xəritələrlə birlikdə).
3. Oyunu peşəkar səviyyəyə qaldırmaq (C&C / Red Alert 2 tipli RTS), bu ardıcıllıqla:
   1. **İzometrik çəkmə**: simulyasiya kvadrat xanalarda qalır, yalnız render və klik (ekran↔dünya) izometrikdir.
   2. **Asset sistemi**: yükləyici + progress, sprite atlasları, komanda rəngi maskası, səs menecerı (fayllarla).
   3. **Qrafika**: CC0 3D modellər (Kenney, Quaternius) → Blender skripti ilə izometrik sprite-lar (16–32 istiqamət).
   4. **Xəritələr**: böyük xəritələr, relyef keçidləri (autotile), qaya/körpü/yüksəklik, JSON format, yeni redaktor.
   5. **Oynanış**: qruplar (Ctrl+1..9), marşrut (Shift), düzülüş, güclü AI (tikinti planı, kəşfiyyat), yaddaş.
   6. **Səs**: effektlər CC0 kitabxanalardan; Azərbaycan dilində komanda səsləri ElevenLabs (v3, audio taglar) ilə.
4. Capacitor ilə Android: tam ekran, landscape, geri düyməsi, səs — bitib (debug APK və imzalı AAB).
5. Server: hesablar, bulud yaddaşı, reytinq. Real pul alışı olarsa iqtisadiyyat (qızıl, sandıqlar) **serverdə** hesablanmalıdır — indi hamısı `localStorage`-dadır.
6. Play Store: hazırlıq `store/`-dadır (mətn, şəkil, təlimat); qalıb: istifadəçinin Play Console addımları və bağlı test (12 tester, 14 gün).
7. Onlayn PvP: "Dostla oyna" (otaq kodu) hazırdır, server hələ dərc olunmayıb. Təsadüfi rəqib və reytinq — sonra.

## Qərarlar

- React və ya oyun mühərrikinə (Phaser və s.) **keçmirik**: oyun canvas üzərindədir, vanilla JS + Vite qalır. TypeScript sonra tədricən.
- Layihə `C:\dev\neft-ve-kulek`-dədir: yolda `&`, boşluq və ya ə/ş/İ olanda npm .cmd faylları və Android Gradle xəta verir.
- Görünüş **izometrikdir** (Red Alert 2 kimi); qrafika **3D modeldən render olunmuş sprite**-lardır (Blender 5.2 qurulub).
- Bütün assetlər kommersiya üçün icazəli olmalıdır (CC0 və ya alınmış lisenziya); mənbə və lisenziya `CREDITS.md`-də qeyd olunur.
- ElevenLabs açarı yalnız `.env.local`-da (`ELEVENLABS_API_KEY`, `VITE_` prefiksi **olmadan**, yəni brauzerə düşmür).
  Səslər build vaxtı skriptlə yaradılıb fayl kimi saxlanılır; oyun API-yə müraciət etmir. Kommersiya üçün ElevenLabs-in pullu planı lazımdır.
- **Səsləndirmə (yeni)**: əsgər və texnika sətirləri Azərbaycan dilində də var: Arif, `eleven_v4`, `public/audio/voice/az`.
  Baza kompüterinin AZ səsi — Amalya (`eleven_v4`): hələlik yalnız "Tamamlandı. Bina hazırdır." (`construction_complete`)
  və müdafiə binası (`dmg` və ya `mine`) üçün "Qurğu hazırdır." (`defense_ready`) — istifadəçi seçdiyi ifalar
  `tools/voice/.cache/az-test/insaat/`-dən köçürülüb (yenidən yaratma: ifa təsadüfidir). Digər elanlar ingiliscədir. Səs dili ayarlarda seçilir (`vlang`, standart `az`); olmayan
  fayl `voice.json` siyahısına görə ingiliscə çalınır. Aşağıdakı köhnə qeyd tarixçədir:
- **Səsləndirmə**: hələlik yalnız ingilis dilində (`public/audio/voice/en`). Baza kompüteri qadın səsidir (Lily), əsgərlər
  kişi (Hale). Azərbaycan dilində TTS (ElevenLabs, bütün səslər sınandı) keyfiyyətsiz çıxdı → dayandırıldı; sonra
  insan ifası (öz səs + radio effekti, və ya aktyor) ilə ediləcək. "Tikinti" sözü işlənmir (söyüş kimi eşidilir) →
  "İnşaat"; "Hücuma" vurğusu sonda olmalıdır (TTS hu-CU-ma deyirdi). Sınaq nümunələri `tools/voice/.cache/az-test/`. Sətirlər `tools/voice/lines.json`-da (`az` mətni də var),
  oyunda `src/game/voice.js` (növbə, prioritet, cooldown; seçilmiş dildə fayl yoxdursa `en`).
  Yeni sətir: `lines.json`-a əlavə et → `node --env-file=.env.local tools/voice/generate.mjs` (mövcudları ötürür).
  **Səviyyə**: TTS faylları fərqli səviyyədə gəlir (AZ ~13 dB zəif idi) → hər yeni fayldan sonra
  `python tools/voice/normalize.py` (danışıq −16 dB, idempotent; ölçmə `level.py`). AZ variantları:
  `node --env-file=.env.local tools/voice/takes.mjs --lang=az --role=announcer --missing` → `.cache/takes/az/dinle.html`
  → istifadəçi seçir → `node tools/voice/takes.mjs --lang=az --pick=id:n,...`.
- **Sprite borusu** (`tools/render/`, hamısı Blender-də Python ilə qurulur, xarici model yoxdur):
  `kit.py` (materiallar, fraksiya palitrası, primitivlər), `units.py` (piyada — oynaqlı skelet, yeriş/atəş kadrları;
  texnika — gövdə/qüllə qatları, qüllə `offset`-i), `buildings.py`, `props.py` (qaya, ağac, ev, kol, nasos — variantlar
  kadr kimi), `models.py` (siyahı), `iso_camera.py` (oyunun 2:1 proyeksiyası, 30°; xana = 128 px, oyunda 0.5 miqyas).
  `blender -b --factory-startup -P tools/render/render.py -- <tmp> [model ...] [--samples 32] [--dirstep 4]` →
  `python tools/render/pack.py <tmp> public/sprites [model ...]` (kadrları kəsir, WebP atlas + `sprites.json`).
  `--factory-startup` mütləqdir (Tripo addonu port xətası verir). GPU: OptiX (RTX 2050); hamısı ~20 dəq.
  Oyunda `src/game/sprites.js`; atlas yoxdursa köhnə prosedur çəkmə işləyir (`Game._dbg.sprites.on = false` ilə müqayisə).
- **Codex modelləri** (istifadəçinin seçimi): tank (yaşıl — v1, dəmir — v2), ağır tank Qaya-04 (`heavy`), Vaşaq-30
  (`scout`), Boran-155 (`arty`), dron, qərargah/zavod/emal/kazarma/turbin, neft yatağı və səhnə bəzəkləri
  (`container`, `crane`, `pole`, `jersey`, `solar`, `barrier`, `gate`). GLB-lər `tools/render/codex/`-dədir,
  yükləyici `codex.py`, siyahı `models.py`-ın sonunda. Piyada, digər texnika, evlər, nasoslar — bizim modellər.
  Palitra Codex-inkidir (`kit.py`: zireh #515747, komanda #397d6c / #a8462c). Codex-in iş qovluqları
  (`3d-preview*`, `ui-preview`, `models/`) repoya düşmür; oradan yalnız lazım olan fayllar köçürülür:
  səhnə bəzəkləri `codex_extract.py`, döyüş meydanı `tools/maps/import_battlefield.py` → `src/game/data/map-kecid.js`.
- **Codex-in hazır xəritələri** (`models/maps/<ad>`: Gecə Bakı limanı `liman`, Neft sənaye zonası `senaye`): plan
  olduğu kimi işlənir. `blender -b --factory-startup -P tools/maps/codex_map_extract.py -- <ad> <glb>` bəzəkləri
  (anbar, kran, gəmi, emal kompleksi...) `tools/render/codex/<prefiks>-props.glb`-yə, yolları (asfalta şüa), fənərləri,
  ləkələri `tools/maps/<ad>-extract.json`-a çıxarır → `python tools/maps/import_codex_map.py <ad>` →
  `src/game/data/map-<qısa>.js` → render (`models.py` → `MAP_PROPS`, `port_*`, `oilz_*`). Oyunda `named-maps.js` →
  `genCodex` (baza Codex-in tikinti sahəsinin ortasında, `S.CPROPS`, `S.LAMPS` gecə işığı, `S.STAINS`, `S.FLARES` alov).
- **Qələbə səhnəsi** (Codex, `models/victory`): `src/game/victory.js` + `victory.css`, qələbədə `#endScr.vicScr`.
  Taxılmış nişanın kolleksiyası fonu, tankı, emblemi və mətnləri seçir; nişan yoxdursa adi Qaya-04 fraksiya rəngində
  (`tools/ui/victory_tank.py`). Zabit — Leytenant Aysel (`officer/salute.webp`). Statistika həqiqidir.
- **Genişlənmə dəsti** (Codex, `models/build_expansion.py`): Şahin ZSU (`aa`, `flak` silahı — əvvəlcə hava hədəfi),
  Şimşək RSZO (`mlrs`, `salvo`: 6 səpələnən raket), Ceyran-8 (`apc`, 5 piyada daşıyır), Təmir maşını (`repair`, `fix`:
  ətrafdakı texnikanı təmir edir), Qartal helikopteri (`heli`, `fly`, Helikopter meydançasından), Raket kateri (`mboat`),
  Hoverkraft (`hover`, `amph`: suda-quruda, `S.NAV === 'amph'`, 8 yer, texnika da daşıyır); binalar: Radar (`radar`, uzaq
  görmə, ZRK və meydança üçün lazımdır), ZRK (`sam`, yalnız hava), Beton bunker (`bunker`), Helikopter meydançası (`helipad`,
  öz növbəsi `q.helipad`). Yükləyici `codex.glb()` (pərlər `spins`, su xətti `waterline`, boyanın fraksiya rənginə
  çəkilməsi `tint`). Nəqliyyat: piyadanı seçib öz maşınına toxun → `order.t = 'board'`; sərnişin `S.ents`-dən çıxır
  (`tr.pass`), "Düşür" (`disembark`) geri qaytarır; maşın partlasa sərnişinlər yaralı çıxır (dənizdə ölür).
  AI yeni binaları və bölmələri yalnız Sərbəst döyüşdə işlədir (kampaniya balansı dəyişməsin).
- **Görünüşlər (kosmetik, Almaz ilə)**: `src/game/data/skins.js` (kolleksiya → bölmə → model, `fx` atəş rəngi, qiymət).
  Modellər Codex-indir (`models/skins/` → `tools/render/codex/skins/`, `models.py` → `SKINS`); manifestdə `skin` bayrağı
  olan atlaslar başlanğıcda yüklənmir (`wantSprite`). Görünüş yalnız oyunçunun bölmələrinə düşür (`addU` → `e.skin`,
  `e.fxc`), gücə toxunmur. Komanda rəngi: kolleksiyanın `body` materialı 45% fraksiya rənginə çəkilir, `team` parlaqdır
  (əks halda düşmən öz maşını kimi görünürdü). Mağaza baxışı (`skinView`): "Yaxından" həqiqi 3D-dir
  (`src/skin3d.js`, three.js ayrıca chunk, Codex GLB-si birbaşa; standart "Əsl rəng", Yaşıl/Qırmızı döyüş boyası;
  yüklənərkən köhnə sprite göstərilmir, yalnız faiz), "Döyüşdə" oyunun öz sprite-ları (ölçü müqayisəsi). Sprite
  ehtiyatdır: yalnız WebGL/GLB alınmayanda. Taxılmış nişanın bayrağı (`<kolleksiya>-flag.webp`) anqarda tərəf kartının
  fonundadır. Qərar: güc pulla satılmır, yalnız görünüş.
  Hər kolleksiyada bir bina da var (Qızıl Neft → `hq`, Odlar Yurdu → `bunker`, Xəzər Fırtınası → `helipad`; `addB` →
  `b.skin`). **Nişan** (`S.badge`): kolleksiyanın istənilən görünüşünü alana açılır; profil avatarı (emblem + çərçivə,
  `src/assets/ui/skins/`) və döyüşdə Qərargahın yanında 3D bayraq (`<kolleksiya>-flag`, parçası V2 şəkli). Mənbə
  `models/customization/`.
- Relyef Codex üslubundadır: qum/beton teksturası (Poly Haven, `overlay`), dərinliyə görə hamar dəniz, sahildə
  köpük (`S.coast`, `draw.js` → `drawSea`). Bəzəklərin yeri xana hash-i ilə seçilir — `r()` ardıcıllığı dəyişmir.
- **UI üslubu** Codex-in `ui-preview`-indəndir: anqar `hangar.css` (skriptlə köçürülüb), qalan bütün ekranlar,
  pəncərələr və döyüş HUD-u `src/styles/theme.css` ilə eyni dildədir (kəsik künclər, qızılı əsas düymə, Barlow başlıqlar).
  Bölmə/bina ikonları `drawIcon` → render olunmuş sprite (`sprites.js` → `drawIconSprite`), atlas yoxdursa prosedur rəsm.
- **Anqar brifinqi** (`src/tour.js`, `tour.css`): ilk girişdə Leytenant Aysel anqarın hər hissəsini işıqlandırıb izah edir,
  sonda döyüş təlimini təklif edir (`neft-tour`); "?" düyməsi ilə təkrar. Zabitin 3 pozası `src/assets/ui/officer/`
  (Codex şəkilləri, mənbə `models/officer-advisor/`). Mətnlər yalnız oyunun həqiqi qaydaları olmalıdır.
- **Yükləmə ekranı** (`#loadScr`, `src/loader.js`): həqiqi irəliləyiş (`sprites.js` → `loadProgress`), ən azı 2.6 san,
  altda məsləhətlər (`src/tips.js` — yalnız oyunun həqiqi qaydaları).
- **Səs effektləri və musiqi** fayldandır (`public/audio/{sfx,music}`, manifest `audio.json`); oyunda `src/game/sound.js`
  (effektlər buferə, musiqi `<audio>` axını: menyu treki + döyüş siyahısı, fasilədə səs azalır, arxa planda dayanır).
  Fayl yoxdursa `audio.js`-in köhnə sintezi işləyir. Boru: `python tools/audio/fetch_cc0.py` (CC0: Kenney, odlu silah
  kitabxanası) + `node --env-file=.env.local tools/audio/generate-{sfx,music}.mjs` (ElevenLabs) →
  `python tools/audio/build.py` (kəsmə, səviyyə, MP3; açarların səviyyəsi `vol`). Mənbələr `.cache`-dədir (repoda yox).
  Döyüş musiqisi ritmik elektron/industrial olmalıdır (orkestr "kino girişi" kimi səslənir — istifadəçi bəyənmədi).
  ElevenLabs musiqisinin şərti: oyun "Indie Game" həddində qalmalıdır (`CREDITS.md`).
- **Sandıq şəkilləri** Poly Haven CC0 modellərindən: `tools/render/chests.py` (modelləri `.cache`-ə özü yükləyir) →
  `tools/ui/pack_chests.py` → `src/assets/ui/chests/`.
- **Oynanış qaydaları (istifadəçinin qərarı)**: bölmələr yalnız əsas **Qərargahın** yanında sağalır (hər bina öz bölməsini
  sağaltmır); "Geri çək" seçilmişləri Qərargaha aparır. Binanın əmrləri binanın üstündəki menyudadır (`#bCtx`, hər binaya
  öz seçimləri). Bina köçürmə pulsuzdur, bina yeni yerdə tikinti vaxtının yarısı ərzində qalxır və bu vaxt işləmir.
- **Hədəf dəyişmə** (`units.js` → `betterTarget`): özü hədəf seçmiş bölmə (hücumla hərəkət, müdafiə) hədəfi atəş məsafəsində
  deyilsə və ya silahsızdırsa, yarım saniyədən bir baxıb yanındakı silahlı düşmənə keçir (əvvəl sahilə düşən piyada gəmini
  cavabsız batırırdı). Oyunçunun göstərdiyi hədəf dəyişmir, yalnız bölmə ora yaxınlaşa bilməyib dayanıbsa (`order.halt`).
- **Başlanğıc (istifadəçinin qərarı)**: Sərbəst döyüş və təlim Qərargah maşını (`mcv`), 1 tank və əsgərlərlə başlayır; oyunçu
  bazanın yerini özü seçir ("Yerləşdir", `ai.js` → `deploySpot`/`deployMCV`). Hazır stansiya və emal zavodunun əvəzinə pulu
  verilir, ilk hücum/dalğa `SETUP_T` (40 san) gec gəlir. Düşmənin bazası hazırdır; kampaniyada baza missiyada verilir.
  Tikinti sərhədi (`draw.js` → `drawZone`, `BUILD_GAP`) maşın/Qərargah seçiləndə və bina yerləşdiriləndə görünür.
- **Xəritə planı** (`map.js` → `tidyRocks`): yaradılan xəritələrdə yollar, yataqlar, nöqtələr açıqdır, hər keçid ən azı 3
  xanadır, bağlı cib yoxdur (əvvəl ordu qayalara ilişirdi). Codex-in hazır xəritələrində (`plan: true`) yalnız ciblər
  doldurulur. Hədəfə yol yoxdursa, `moveGroup` ordunu ən yaxın çatılan yerdə düzür.
- **Tutulan nöqtə** ordu olmasa da ətrafını göstərir (`vision.js`, gecə də işıqlıdır). Yalnız bölmə hazırlayan bina
  (Helikopter meydançası, Tərsanə) onun bölmələrindən heç biri dəstədə yoxdursa bağlıdır (`ui.js` → `deckLock`).
- **Kampaniyanın çətinliyi**: düşmənin ordu həddi missiyadadır (`ai: { cap, capG, inc, spd }`). Hədsiz düşmən 8 dəqiqəyə 100
  bölmə yığırdı. Ölçü: 3–5 saniyədən bir əmr verən bot missiyaların çoxunu udmalıdır, amma 5–6-cı missiyada uduza da bilər.
- **Ordu qrupları** (`src/game/groups.js`, `#groups`): mini-xəritənin sağında 5 kiçik panel (sıra) (nömrə, əsas
  bölmənin ikonu, say, ümumi can). Toxun — seç, iki dəfə — kamera, basıb saxla — indiki seçimlə yenilə (seçim yoxdursa
  sil), "+ Qrup" — seçilmişlərdən yarat; klaviatura 1..5 / Ctrl+1..5. `S.groups` yalnız UI-dır (hash-ə düşmür).
  **Atəş məsafəsi**: seçilmiş öz bölmə/binanın ətrafında yumşaq yaşıl dairə, müdafiə binası yerləşdiriləndə də
  (`draw.js` → `drawRanges`). Hər ikisi döyüş təlimində və yükləmə məsləhətlərindədir; nişan/bayraq qaydası anqar brifinqində.
- **Telefonun yükü** (görünüş dəyişmədən; ölçü: boş yerə çəkilən kadr = istilik): döyüş yalnız simulyasiya addımı olanda,
  kamera tərpənəndə və ya `S.redraw` olanda çəkilir (`loop.js`); fasilədə və son ekranda donur. Kanvası silən və ya
  simulyasiyadan kənar şəkli dəyişən kod `S.redraw = true` qoymalıdır. Başlanğıc səhnəsi (`Intro`) üstünü örtən ekranda
  dayanır (`Intro.cover`, siyahı `app.js`-də: yeni tam ekran əlavə olunsa, ora yaz). Hər kadrda `createRadialGradient`
  yaratma: `src/game/glow.js` (`radial`, `baked`, `stamp`). Bəzək animasiyaları `src/fps.js` → `fpsGate` (60).
- **Valyutalar** (`meta.js`): qızıl (gündəlik), **Şərəf nişanı** (yalnız oynayaraq: qələbə, rütbə, kampaniya;
  Komandir sandığı alınır), **Almaz** (dəyərli: indi rütbə və kampaniyadan, gələcəkdə həqiqi pulla; Əfsanəvi sandıq
  və Paketlər). İkonlar `index.html`-də rəngli simvollardır (`#cur-gold`, `#cur-honor`, `#cur-gem`). Döyüşün içindəki
  kredit (₼) ayrı şeydir. Sandıqlar: taxta, gümüş, qızıl, `epic` (Komandir), `leg` (Əfsanəvi).
- **"Dostla oyna"** (1-ə 1, otaq kodu və ya `?otaq=123456` keçidi): `src/online.js` (ekran `#frScr`, bağlantı, yenidən qoşulma),
  `src/game/net.js` (`S.NET`: növbələr, ehtiyat, sürətli çatma, `simHash`), `src/netcfg.js` (server ünvanı — boşdursa düymə,
  brifinq addımı və məsləhətlər görünmür), `server/` (Cloudflare Worker + Durable Object; məntiq `room.js`). Server oyunu
  hesablamır: hər 100 ms-dən bir əmrləri paylayır (1 növbə = 6 addım) və matçın bütün əmrlərini saxlayır, ona görə oyunu
  bağlayıb açan da qayıdır. Qaydalar: bütün bölmələr açıq, kart səviyyəsi yoxdur, mükafat və kubok yoxdur (iqtisadiyyat serverdə
  deyil); tərəflər həmişə fərqli fraksiyadır, xəritənin başı püşklə; bağlantısı qırılan 90 san (cəmi 180) gözlənilir, sonra uduzur;
  Müdafiə rejimi yoxdur. Vəziyyətin izi 2 saniyədən bir tutuşdurulur, fərqdə döyüş qalibsiz dayanır. İki telefonda
  `__SIM__` (simulyasiya fayllarının izi, `vite.config.js` → `SIM` siyahısı) eyni olmalıdır: simulyasiyaya yeni fayl
  əlavə edəndə siyahıya da yaz. Server versiyaya baxmır, yəni oyun yenilənəndə serveri yenidən dərc etmək lazım deyil.
  Dərc: `cd server && npx wrangler deploy` (istifadəçinin Cloudflare hesabı ilə) → ünvanı `netcfg.js` → `SERVER`-ə yaz.
- **Sərbəst döyüş rejimləri** (`modes.js`, `S.MODE`): Nöqtələr (köhnə qayda), Tam məhv (nöqtə yoxdur, bina + ordu),
  Müdafiə (düşmən bazası yoxdur, 10 dalğa, üç tərəfdən), Neft yarışı (20 000 neft: toplayıcı + nöqtə gəliri, `pl.oil`),
  Qərargahı qoru (HQ itən uduzur). Seçim `localStorage` `neft-mode`; "Yenidən oyna" eyni rejimlə başlayır.
- Oyun **iki dilli** olacaq (Azərbaycan + ingilis): UI mətnləri tərcümə cədvəlinə çıxarılmalıdır.
- **Android** (Capacitor 9, `android/` repodadır, build çıxışları yox): paket adı `az.vezirai.neftvekulek` (istifadəçinin
  seçimi, Play-də dəyişmir). `MainActivity.java`: tam ekran (zolaqlar gizli), ekran sönmür, səs toxunuşsuz başlaya
  bilir; manifestdə `sensorLandscape`. Geri düyməsi `src/native.js` (pəncərə → brifinq → döyüşdə fasilə → alt ekran →
  anqarda tətbiq arxa plana). Loqo Odlar Yurdu emblemidir (`tools/android/logo.png`, istifadəçinin seçimi):
  `python tools/android/icons.py` ikonları, başlanğıc ekranını və saytın ikonlarını yaradır. Java 21 lazımdır: skript
  Android Studio-nun `jbr`-ini işlədir (sistemin JAVA_HOME-u 17-dir).
- **Play Store** (`store/`): `play-console.md` — istifadəçi üçün addım-addım təlimat (Data safety, yaş anketi, bağlı test),
  `az|en/` — mətnlər və reklam şəkli, `shots/` — ekran şəkilləri, `icon-512.png`. Şəkillər oyundan çəkilir:
  `node tools/store/shots.mjs [ad]`, `node tools/store/feature.mjs` (dev server açıq). Görünüş dəyişəndə yenidən çək.
  Versiya yalnız `package.json`-dadır (`versionCode` ondan hesablanır), hər yükləmədən əvvəl artır. İmza açarı repodan
  kənardadır (`NEFT_KEY_DIR` və ya `C:\Dev\neft-acar`), şifrəni yalnız istifadəçi bilir. Buraxılış yığımını telefonda
  yoxlamaq: `npm run apk -- --release --suffix=.yoxla --install` (yanına qurulur, istifadəçinin oyununu silmir).
  Məxfilik siyasəti `public/mexfilik.html` (AZ + EN, oyunda Parametrlər → Məxfilik siyasəti): məlumatla bağlı hər
  dəyişiklikdə (hesab, statistika, onlayn, ödəniş) həm bu səhifəni, həm Data safety cavabını yenilə.
- **GitHub**: `vezirai/neft-ve-kulek` (remote URL-də `vezirai@` var — Git Credential Manager başqa hesab seçmir).
  `main`-ə hər push `.github/workflows/pages.yml` ilə build edib `vezirai.github.io/neft-ve-kulek`-ə yayır.
  Repo ayarında Pages → Source **"GitHub Actions"** olmalıdır: "Deploy from a branch" olanda GitHub xam faylları da
  yayır və build-in üstündən yazır (oyun açılmır). Köhnə telefon versiyası `telefon-versiyasi` budağındadır.
- Orijinal telefon versiyası toxunulmaz şəkildə `C:\Users\Elşen İ\Desktop\N&K\neft-ve-kulek-backup-orijinal`-dadır.

## Məlum problemlər

- `.mcard` sinfi iki yerdə işlənir: Sərbəst döyüşdəki xəritə kartları (`style.css`) və pəncərə kartı (`meta.css`) → xəritə kartları böyük görünür.
- ESLint-in qalan 5 xəbərdarlığı (istifadə olunmayan dəyişənlər).

## Yoxlama

Dəyişiklikdən sonra: `npm run lint`, `npm run build`, sonra oyunu brauzerdə aç (menyu → Döyüş → xəritə → döyüş; kampaniya missiyası).
Simulyasiyaya, əmrlərə və ya onlayna toxunanda `npm run test:net` (iki telefonun eyniliyi, ~1 dəq). Refaktordan sonra `npm run test:sim` mütləqdir (11 ssenarinin hash-i `tests/sim-golden.json`-la eyni olmalıdır).
`playwright-core` quruludur, sistemdəki Chrome/Edge-dən istifadə edir (brauzer yükləmir). Köhnə `tests/t*.js` ssenariləri
`require('playwright')` gözləyir və yenilənməlidir.
