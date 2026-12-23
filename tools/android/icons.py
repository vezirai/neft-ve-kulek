"""Oyunun loqosu: Android tətbiqinin ikonları, başlanğıc ekranı və saytın ikonları — tools/android/logo.png-dən
(Codex: models/customization/odlar-yurdu/emblem-v2.png, şəffaf fon).

    python tools/android/icons.py

Adaptiv ikon (Android 8+): ön plan — emblem təhlükəsiz zonada (kətanın ~56%-i), fon — közərən tünd qradiyent.
Köhnə ikonlar: dairəvi və yumru künclü kvadrat. Başlanğıc ekranı: tünd fon, ortada emblem.
Sayt: favicon/PWA ikonları (şəffaf), maskable və apple-touch (fonlu). Play Store: store/icon-512.png.
"""
import os

from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
RES = os.path.join(ROOT, 'android', 'app', 'src', 'main', 'res')
WEB = os.path.join(ROOT, 'public', 'icons')
LOGO = Image.open(os.path.join(ROOT, 'tools', 'android', 'logo.png')).convert('RGBA')
LOGO = LOGO.crop(LOGO.split()[3].getbbox())
BG = (5, 8, 13)  # #05080d — capacitor.config.json backgroundColor
DPI = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}


def backdrop(w, h):
    """Közərən tünd fon: mərkəzdə isti qırmızı-narıncı, kənarda gecə rəngi."""
    g = Image.radial_gradient('L').resize((w, h), Image.LANCZOS)  # mərkəz 0 → kənar 255
    inner, outer = Image.new('RGB', (w, h), (70, 26, 10)), Image.new('RGB', (w, h), BG)
    return Image.composite(outer, inner, g.point(lambda v: min(255, int(v * 1.25)))).convert('RGBA')


def logo(size):
    """Emblem `size` qutusuna sığışdırılır (nisbət saxlanılır)."""
    k = size / max(LOGO.size)
    return LOGO.resize((round(LOGO.size[0] * k), round(LOGO.size[1] * k)), Image.LANCZOS)


def compose(w, h, frac, bg=True, glow=True):
    out = backdrop(w, h) if bg else Image.new('RGBA', (w, h), (0, 0, 0, 0))
    lg = logo(round(min(w, h) * frac))
    x, y = (w - lg.size[0]) // 2, (h - lg.size[1]) // 2
    if glow:  # emblemin arxasında yumşaq kölgə — fondan ayrılsın
        sh = Image.new('RGBA', (w, h), (0, 0, 0, 0))
        sh.paste((0, 0, 0, 150), (x, y + max(1, h // 60)), lg.split()[3])
        out.alpha_composite(sh.filter(ImageFilter.GaussianBlur(max(1, min(w, h) // 40))))
    out.alpha_composite(lg, (x, y))
    return out


def masked(img, radius_k):
    """radius_k: 0.5 — dairə, kiçik dəyər — yumru künclü kvadrat."""
    n = img.size[0]
    m = Image.new('L', (n * 4, n * 4), 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, n * 4 - 1, n * 4 - 1), radius=int(n * 4 * radius_k), fill=255)
    out = Image.new('RGBA', (n, n), (0, 0, 0, 0))
    out.paste(img, (0, 0), m.resize((n, n), Image.LANCZOS))
    return out


# Android: adaptiv ikonun fonu ayrıca şəkil (qradiyent), ön planı şəffaf emblem.
for name, k in DPI.items():
    d = os.path.join(RES, f'mipmap-{name}')
    os.makedirs(d, exist_ok=True)
    fg = round(108 * k)
    compose(fg, fg, 0.56, bg=False).save(os.path.join(d, 'ic_launcher_foreground.png'))
    backdrop(fg, fg).save(os.path.join(d, 'ic_launcher_background.png'))
    legacy = round(48 * k)
    masked(compose(legacy * 4, legacy * 4, 0.80), 0.18).resize((legacy, legacy), Image.LANCZOS).save(
        os.path.join(d, 'ic_launcher.png'))
    masked(compose(legacy * 4, legacy * 4, 0.74), 0.5).resize((legacy, legacy), Image.LANCZOS).save(
        os.path.join(d, 'ic_launcher_round.png'))

for f in ('ic_launcher.xml', 'ic_launcher_round.xml'):
    with open(os.path.join(RES, 'mipmap-anydpi-v26', f), 'w', encoding='utf-8') as fh:
        fh.write('<?xml version="1.0" encoding="utf-8"?>\n'
                 '<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
                 '    <background android:drawable="@mipmap/ic_launcher_background"/>\n'
                 '    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n'
                 '</adaptive-icon>\n')
with open(os.path.join(RES, 'values', 'ic_launcher_background.xml'), 'w', encoding='utf-8') as fh:
    fh.write('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n'
             '    <color name="ic_launcher_background">#05080D</color>\n</resources>\n')

# Başlanğıc ekranı: mövcud splash.png fayllarının ölçüsündə.
for root, _, files in os.walk(RES):
    if 'splash.png' in files:
        p = os.path.join(root, 'splash.png')
        w, h = Image.open(p).size
        compose(w, h, 0.42).convert('RGB').save(p)

# Sayt (favicon, PWA).
compose(192, 192, 1.0, bg=False, glow=False).save(os.path.join(WEB, 'icon-192.png'))
compose(512, 512, 1.0, bg=False, glow=False).save(os.path.join(WEB, 'icon-512.png'))
compose(512, 512, 0.62).save(os.path.join(WEB, 'icon-maskable-512.png'))
compose(180, 180, 0.82).convert('RGB').save(os.path.join(WEB, 'apple-touch-icon.png'))
# Play Store ikonu: 512×512, künclər düz (Google özü yumrulayır), 32-bit PNG, ən çoxu 1 MB.
os.makedirs(os.path.join(ROOT, 'store'), exist_ok=True)
compose(512, 512, 0.80).save(os.path.join(ROOT, 'store', 'icon-512.png'), optimize=True)
print('ok')
