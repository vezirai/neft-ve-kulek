"""Oyunun səs fayllarını hazırlayır: mənbələrdən kəsir, səviyyəni bərabərləşdirir, MP3 yazır.

    python tools/audio/fetch_cc0.py                                   # CC0 mənbələri (bir dəfə)
    node --env-file=.env.local tools/audio/generate-sfx.mjs           # ElevenLabs effektləri (bir dəfə)
    node --env-file=.env.local tools/audio/generate-music.mjs         # ElevenLabs musiqisi (bir dəfə)
    python tools/audio/build.py                                       # → public/audio/{sfx,music}, audio.json

Mənbələr tools/audio/.cache/-dədir (repoya düşmür). Hər açar üçün bir neçə variant ola bilər: oyun təsadüfi seçir.
`vol` — oyunda açarın səviyyəsi (fayl -14 dB qısa RMS-ə normallaşdırılır, qarışıq isə burada tənzimlənir).
"""
import json, sys
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import resample_poly

sys.stdout.reconfigure(encoding='utf-8')
HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
CC0 = HERE / '.cache' / 'cc0'
EL = HERE / '.cache' / 'el'
OUT = ROOT / 'public' / 'audio'
SR = 44100

AK = 'firearms/Prepared SFX Library/AK-47/'
UI = 'kenney_ui/Audio/'
SCIFI = 'kenney_scifi/Audio/'

# Variant: (mənbə, başlanğıc san, uzunluq san | None, əlavə parametrlər)
# Mənbə "el:" ilə başlayırsa ElevenLabs keşindən, yoxsa CC0 keşindən götürülür.
SFX = {
    # Piyada tüfəngi: AK-47 yazısından tək atəşlər (başlanğıclar onset analizi ilə tapılıb).
    'shot': dict(vol=0.34, v=[
        (AK + 'C_28P.wav', 0.60, 0.55, {}),
        (AK + 'C_28P.wav', 3.24, 0.55, {}),
        (AK + 'C_28P.wav', 6.01, 0.55, {}),
        (AK + 'C_31P.wav', 0.33, 0.55, {}),
    ]),
    'cannon': dict(vol=0.62, v=[
        ('el:cannon_a', 0, 1.6, {}),
        ('el:cannon_b', 0, 1.6, {}),
    ]),
    'rocket': dict(vol=0.5, v=[
        ('el:rocket_a', 0, 1.4, {}),
        ('el:rocket_b', 0, 1.4, {}),
    ]),
    'laser': dict(vol=0.36, v=[
        (SCIFI + 'laserLarge_000.ogg', 0, None, {}),
        (SCIFI + 'laserLarge_001.ogg', 0, None, {}),
    ]),
    'flame': dict(vol=0.42, v=[
        ('el:flame_a', 0, 1.2, {}),
        ('el:flame_b', 0, 1.2, {}),
    ]),
    # Texnika partlayışı: Kenney "crunch" + altında alçaq tezlikli zərbə.
    'boom': dict(vol=0.6, v=[
        (SCIFI + 'explosionCrunch_000.ogg', 0, None, {'under': SCIFI + 'lowFrequency_explosion_001.ogg'}),
        (SCIFI + 'explosionCrunch_001.ogg', 0, None, {'under': SCIFI + 'lowFrequency_explosion_001.ogg'}),
        (SCIFI + 'explosionCrunch_003.ogg', 0, None, {'under': SCIFI + 'lowFrequency_explosion_000.ogg'}),
    ]),
    'bigboom': dict(vol=0.8, v=[
        ('el:bigboom_a', 0, None, {}),
        ('el:bigboom_b', 0, None, {}),
    ]),
    'ready': dict(vol=0.4, v=[(UI + 'confirmation_002.ogg', 0, None, {})]),
    'click': dict(vol=0.3, v=[(UI + 'click_002.ogg', 0, None, {})]),
    'ack': dict(vol=0.32, v=[(UI + 'select_003.ogg', 0, 0.3, {})]),
    'err': dict(vol=0.34, v=[(UI + 'error_006.ogg', 0, 0.3, {})]),
    'alarm': dict(vol=0.3, v=[('el:alarm', 0, 1.3, {})]),
    'place': dict(vol=0.55, v=[('el:place', 0, None, {})]),
    'cash': dict(vol=0.4, v=[('el:cash', 0, 0.45, {})]),
    'tornado': dict(vol=0.55, v=[('el:tornado', 0, 6.2, {'fade_in': 0.6})]),
    'incoming': dict(vol=0.42, v=[('el:incoming', 0, None, {})]),
}

# Musiqi: menyu və döyüş siyahısı (döyüşdə növbə ilə çalınır).
MUSIC = {
    'menu': [('el:music_menu', 'menu')],
    # Döyüş: ritmik elektron/industrial (orkestr treklər kino girişi kimi səslənirdi).
    'battle': [
        ('el:music_battle_a', 'battle_1'),
        ('el:music_battle_b', 'battle_2'),
        ('el:music_battle_c', 'battle_3'),
    ],
}


def src_path(s):
    if s.startswith('el:'):
        return EL / (s[3:] + '.mp3')
    return CC0 / s


def load(s, mono=True):
    d, sr = sf.read(str(src_path(s)), always_2d=True, dtype='float32')
    d = d.mean(1, keepdims=True) if mono else (d if d.shape[1] == 2 else np.repeat(d, 2, 1))
    if sr != SR:
        g = np.gcd(sr, SR)
        d = resample_poly(d, SR // g, sr // g, axis=0).astype('float32')
    return d


def fade(d, t_in, t_out):
    n_in, n_out = int(t_in * SR), int(t_out * SR)
    if n_in:
        d[:n_in] *= np.linspace(0, 1, n_in, dtype='float32')[:, None]
    if n_out:
        d[-n_out:] *= (0.5 + 0.5 * np.cos(np.linspace(0, np.pi, n_out, dtype='float32')))[:, None]
    return d


def short_rms_db(d, win=0.05):
    m = d.mean(1)
    n = int(win * SR)
    k = max(1, len(m) // n)
    r = np.sqrt((m[: k * n].reshape(k, n) ** 2).mean(1)).max() if len(m) >= n else np.sqrt((m ** 2).mean())
    return 20 * np.log10(r + 1e-9)


def limit(d, ceil=0.89):
    """Yumşaq limiter: zirvələri ceil-dən yuxarı tanh ilə əyir (kəskin kəsilmə olmasın)."""
    a = np.abs(d)
    over = a > ceil * 0.8
    k = ceil * 0.8
    d[over] = np.sign(d[over]) * (k + (ceil - k) * np.tanh((a[over] - k) / (ceil - k)))
    return d


def trim_tail(d, floor_db=-60):
    a = np.abs(d).max(1)
    idx = np.where(a > 10 ** (floor_db / 20) * a.max())[0]
    return d[: idx[-1] + 1] if len(idx) else d


def make_sfx(s, t0, dur, o):
    d = load(s)
    d = d[int(t0 * SR):]
    if dur:
        d = d[: int(dur * SR)]
    if o.get('under'):
        u = load(o['under']) * 0.8
        n = max(len(d), len(u))
        d = np.pad(d, ((0, n - len(d)), (0, 0))) + np.pad(u, ((0, n - len(u)), (0, 0)))
    d = trim_tail(d.copy())
    d = fade(d, o.get('fade_in', 0.002), min(0.25, len(d) / SR * 0.35))
    d *= 10 ** ((-14 - short_rms_db(d)) / 20)
    return limit(d)


def write_mp3(path, d, q):
    path.parent.mkdir(parents=True, exist_ok=True)
    sf.write(str(path), d, SR, format='MP3', compression_level=q, bitrate_mode='VARIABLE')


def main():
    man = {'sfx': {}, 'music': {}}
    for f in [*(OUT / 'sfx').glob('*.mp3'), *(OUT / 'music').glob('*.mp3')]:
        f.unlink()
    for k, cfg in SFX.items():
        files = []
        for i, (s, t0, dur, o) in enumerate(cfg['v']):
            d = make_sfx(s, t0, dur, o)
            name = f'sfx/{k}_{i + 1}.mp3'
            write_mp3(OUT / name, d, 0.5)
            files.append(name)
            print(f'  {name:22s} {len(d) / SR:5.2f}s')
        man['sfx'][k] = {'files': files, 'vol': cfg['vol']}
    for k, tracks in MUSIC.items():
        files = []
        for s, name in tracks:
            d = trim_tail(load(s, mono=False), -70)
            d = fade(d, 0.05, 2.5)
            rms = 20 * np.log10(np.sqrt((d ** 2).mean()) + 1e-9)
            d *= 10 ** ((-18 - rms) / 20)
            d = limit(d, 0.94)
            out = f'music/{name}.mp3'
            write_mp3(OUT / out, d, 0.6)
            files.append(out)
            print(f'  {out:22s} {len(d) / SR:6.1f}s')
        man['music'][k] = files
    (OUT / 'audio.json').write_text(json.dumps(man, indent=1, ensure_ascii=False) + '\n', 'utf8')
    total = sum(f.stat().st_size for f in OUT.rglob('*.mp3') if 'voice' not in f.parts)
    print(f'Hazır → public/audio (sfx + musiqi {total / 1e6:.1f} MB)')


if __name__ == '__main__':
    main()
