# Assetlər və lisenziyalar

Oyundakı hər kənar asset burada qeyd olunur: mənbə, müəllif, lisenziya. Yalnız kommersiya istifadəsinə icazə verən
mənbələr (CC0 və ya alınmış lisenziya) qəbul olunur.

## Səsləndirmə

| Fayllar                   | Mənbə                                                    | Lisenziya                                       |
| ------------------------- | -------------------------------------------------------- | ----------------------------------------------- |
| `public/audio/voice/en/*` | ElevenLabs TTS (`eleven_v3`), `tools/voice/generate.mjs` | ElevenLabs Creator planı: kommersiya hüququ var |

Səslər: baza kompüteri — Lily (ElevenLabs premade); piyada — Hale (expressive); texnika — Hale (commercials).
Yaradılma tarixi: 2026-12-06. Səsləri yenidən yaratmaq kommersiya hüququ olan (pullu) planda edilməlidir.

## Səs effektləri və musiqi

Hamısı `tools/audio/build.py` ilə emal olunur (kəsmə, səviyyə, MP3); mənbələr `tools/audio/sources.json`-dadır.

| Fayllar                                                                              | Mənbə                                                                                                                                     | Lisenziya                          |
| ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| `public/audio/sfx/shot_*`                                                            | [The Free Firearm Sound Library](https://opengameart.org/content/the-free-firearm-sound-library) — AK-47 yazılarından tək atəşlər kəsilib | CC0                                |
| `public/audio/sfx/{laser,boom}_*`                                                    | Kenney — [Sci-Fi Sounds](https://kenney.nl/assets/sci-fi-sounds) (`boom` = `explosionCrunch` + `lowFrequency_explosion`)                  | CC0                                |
| `public/audio/sfx/{ready,click,ack,err}_*`                                           | Kenney — [Interface Sounds](https://kenney.nl/assets/interface-sounds)                                                                    | CC0                                |
| `public/audio/sfx/{cannon,rocket,flame,bigboom,alarm,place,cash,tornado,incoming}_*` | ElevenLabs Sound Effects, sorğular `tools/audio/sfx-prompts.json` (`generate-sfx.mjs`)                                                    | ElevenLabs Creator planı (aşağıda) |
| `public/audio/music/*.mp3` (menyu və 3 döyüş treki)                                  | ElevenLabs Music, sorğular `tools/audio/music-prompts.json` (`generate-music.mjs`)                                                        | ElevenLabs Creator planı (aşağıda) |

ElevenLabs şərtləri (2026-12-06 yoxlanılıb, [Music Terms](https://elevenlabs.io/eleven-music-model-specific-terms),
[Creative Terms](https://elevenlabs.io/creative-terms)):

- **Musiqi**: Creator planı fərdi istifadə üçündür; kommersiya istifadəsi icazəlidir, amma "Studio Game" istisnadır.
  Oyun "Indie Game" sayılır, nə qədər ki bütün versiyaların gəliri < $500 000 və naşirin illik oyun gəliri < $1 000 000-dir.
  Bu hədd keçiləndə **60 gün ərzində** Studio Game icazəli plana keçmək lazımdır, yoxsa musiqini dəyişmək lazımdır.
- **Effektlər**: oyunlara daxil etmək icazəlidir; ayrıca səs faylı/kitabxana kimi paylamaq və satmaq qadağandır.
- Yaradılma tarixi: 2026-12-06 (Creator planı, aktiv abunə).

## Şriftlər

| Şrift            | Mənbə       | Lisenziya |
| ---------------- | ----------- | --------- |
| Barlow Condensed | @fontsource | SIL OFL   |
| Nunito Sans      | @fontsource | SIL OFL   |

## Qrafika

| Fayllar                                                                                | Mənbə                                                                                                                                                                                                                                                                                                                                                      | Lisenziya                                          |
| -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| `public/sprites/*` (öz modellər)                                                       | `tools/render/` — Blender-də Python ilə qurulub (piyada, texnika, binalar, bəzəklər)                                                                                                                                                                                                                                                                       | Layihənin öz işi                                   |
| `tools/render/codex/*.glb` → `public/sprites/*`                                        | Codex (OpenAI) ilə hazırlanmış prosedur Three.js modelləri (`3d-preview`, `3d-preview-v2`)                                                                                                                                                                                                                                                                 | Layihənin öz işi                                   |
| `tools/render/codex/{qaya-04-tank,vasaq-30-ifv,boran-155-artillery,neft-deposit*}.glb` | Codex ilə Blender-də prosedur modelləşdirmə (`models/`), xarici model yoxdur                                                                                                                                                                                                                                                                               | Layihənin öz işi                                   |
| `tools/render/codex/scene-props.glb`                                                   | Codex-in səhnəsindən (`scene-preview.glb`) `tools/render/codex_extract.py` ilə çıxarılıb                                                                                                                                                                                                                                                                   | Layihənin öz işi                                   |
| `src/game/data/map-kecid.js`                                                           | Codex-in "Abşeron keçidləri" döyüş meydanı (`models/abseron-battlefield`), `tools/maps/import_battlefield.py`                                                                                                                                                                                                                                              | Layihənin öz işi                                   |
| `src/assets/ui/hangar.webp`                                                            | Codex-in UI nümunəsi (`ui-preview/assets/hangar.png`): OpenAI image_gen ilə yaradılıb, sorğu `ui-preview/ART-PROMPTS.txt`                                                                                                                                                                                                                                  | OpenAI şərtləri: çıxışın hüquqları istifadəçiyədir |
| `src/assets/ui/officer/*.webp`                                                         | Leytenant Aysel (uydurma obraz): Codex, OpenAI image_gen ilə yaradılıb, sorğular `models/officer-advisor/prompts.txt`                                                                                                                                                                                                                                      | OpenAI şərtləri: çıxışın hüquqları istifadəçiyədir |
| `src/styles/hangar.css`, ikonlar (`index.html`)                                        | Codex-in UI nümunəsi (`ui-preview/styles.css`), `tools/ui/port_hangar_css.py` ilə köçürülüb                                                                                                                                                                                                                                                                | Layihənin öz işi                                   |
| `public/textures/sand.jpg`                                                             | Poly Haven — [sand_01](https://polyhaven.com/a/sand_01) (512 px-ə kiçildilib)                                                                                                                                                                                                                                                                              | CC0                                                |
| `public/textures/concrete.jpg`                                                         | Poly Haven — [worn_concrete_floor](https://polyhaven.com/a/worn_concrete_floor) (512 px)                                                                                                                                                                                                                                                                   | CC0                                                |
| `src/assets/ui/chests/*.webp`                                                          | Poly Haven — [Wooden Military Crate](https://polyhaven.com/a/wooden_military_crate) (Prabhjinder Singh), [Ammo Box](https://polyhaven.com/a/ammo_box) (DanKit), [Treasure Chest](https://polyhaven.com/a/treasure_chest) (Rico Cilliers; Qızıl, Komandir və Əfsanəvi sandıqlar bu modeldəndir); `tools/render/chests.py` ilə render, rəngləri dəyişdirilib | CC0                                                |
