# Assetlər və lisenziyalar

Oyundakı hər kənar asset burada qeyd olunur: mənbə, müəllif, lisenziya. Yalnız kommersiya istifadəsinə icazə verən
mənbələr (CC0 və ya alınmış lisenziya) qəbul olunur.

## Səsləndirmə

| Fayllar                   | Mənbə                                                    | Lisenziya                                       |
| ------------------------- | -------------------------------------------------------- | ----------------------------------------------- |
| `public/audio/voice/en/*` | ElevenLabs TTS (`eleven_v3`), `tools/voice/generate.mjs` | ElevenLabs Creator planı: kommersiya hüququ var |

Səslər: baza kompüteri — Lily (ElevenLabs premade); piyada — Hale (expressive); texnika — Hale (commercials).
Yaradılma tarixi: 2026-12-06. Səsləri yenidən yaratmaq kommersiya hüququ olan (pullu) planda edilməlidir.

## Şriftlər

| Şrift            | Mənbə       | Lisenziya |
| ---------------- | ----------- | --------- |
| Barlow Condensed | @fontsource | SIL OFL   |
| Nunito Sans      | @fontsource | SIL OFL   |

## Qrafika

| Fayllar                                                                                | Mənbə                                                                                                                                                                                                                                                                                                | Lisenziya                                          |
| -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| `public/sprites/*` (öz modellər)                                                       | `tools/render/` — Blender-də Python ilə qurulub (piyada, texnika, binalar, bəzəklər)                                                                                                                                                                                                                 | Layihənin öz işi                                   |
| `tools/render/codex/*.glb` → `public/sprites/*`                                        | Codex (OpenAI) ilə hazırlanmış prosedur Three.js modelləri (`3d-preview`, `3d-preview-v2`)                                                                                                                                                                                                           | Layihənin öz işi                                   |
| `tools/render/codex/{qaya-04-tank,vasaq-30-ifv,boran-155-artillery,neft-deposit*}.glb` | Codex ilə Blender-də prosedur modelləşdirmə (`models/`), xarici model yoxdur                                                                                                                                                                                                                         | Layihənin öz işi                                   |
| `tools/render/codex/scene-props.glb`                                                   | Codex-in səhnəsindən (`scene-preview.glb`) `tools/render/codex_extract.py` ilə çıxarılıb                                                                                                                                                                                                             | Layihənin öz işi                                   |
| `src/game/data/map-kecid.js`                                                           | Codex-in "Abşeron keçidləri" döyüş meydanı (`models/abseron-battlefield`), `tools/maps/import_battlefield.py`                                                                                                                                                                                        | Layihənin öz işi                                   |
| `src/assets/ui/hangar.webp`                                                            | Codex-in UI nümunəsi (`ui-preview/assets/hangar.png`): OpenAI image_gen ilə yaradılıb, sorğu `ui-preview/ART-PROMPTS.txt`                                                                                                                                                                            | OpenAI şərtləri: çıxışın hüquqları istifadəçiyədir |
| `src/styles/hangar.css`, ikonlar (`index.html`)                                        | Codex-in UI nümunəsi (`ui-preview/styles.css`), `tools/ui/port_hangar_css.py` ilə köçürülüb                                                                                                                                                                                                          | Layihənin öz işi                                   |
| `public/textures/sand.jpg`                                                             | Poly Haven — [sand_01](https://polyhaven.com/a/sand_01) (512 px-ə kiçildilib)                                                                                                                                                                                                                        | CC0                                                |
| `public/textures/concrete.jpg`                                                         | Poly Haven — [worn_concrete_floor](https://polyhaven.com/a/worn_concrete_floor) (512 px)                                                                                                                                                                                                             | CC0                                                |
| `src/assets/ui/chests/*.webp`                                                          | Poly Haven — [Wooden Military Crate](https://polyhaven.com/a/wooden_military_crate) (Prabhjinder Singh), [Ammo Box](https://polyhaven.com/a/ammo_box) (DanKit), [Treasure Chest](https://polyhaven.com/a/treasure_chest) (Rico Cilliers); `tools/render/chests.py` ilə render, rəngləri dəyişdirilib | CC0                                                |
