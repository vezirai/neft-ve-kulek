"""Səsləndirmə fayllarını eyni səviyyəyə gətirir: danışığın orta gücü TARGET dB, zirvələr yumşaq limiterlə.
TTS səsləri fərqli səviyyədə gəlir (Amalya/Arif ingilis səslərindən ~13 dB zəif idi).

    python tools/voice/normalize.py [fayl/qovluq ...]      (standart: public/audio/voice/*/)

Artıq hədəfdə olan fayl (±1 dB) yenidən kodlanmır: skripti təkrar işlətmək təhlükəsizdir.
"""
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

sys.path.insert(0, str(Path(__file__).resolve().parent))
from level import ROOT, speech_db  # noqa: E402

TARGET = -16.0  # ingilis səslərinin ortası (-15.5) ətrafında
CEIL = 0.89  # ~-1 dBFS


def limit(d, ceil=CEIL):
    """Yumşaq limiter (tools/audio/build.py ilə eyni): zirvələri tanh ilə əyir."""
    a = np.abs(d)
    k = ceil * 0.8
    over = a > k
    d[over] = np.sign(d[over]) * (k + (ceil - k) * np.tanh((a[over] - k) / (ceil - k)))
    return d


def normalize(p):
    d, sr = sf.read(str(p), dtype='float32', always_2d=True)
    s = speech_db(d, sr)
    if abs(s - TARGET) <= 1.0:
        return None
    d = limit(d * 10 ** ((TARGET - s) / 20))
    sf.write(str(p), d, sr, format='MP3', compression_level=0.3, bitrate_mode='VARIABLE')
    return s, speech_db(d, sr)


if __name__ == '__main__':
    paths = [Path(a) for a in sys.argv[1:]] or sorted(p for p in (ROOT / 'public/audio/voice').iterdir() if p.is_dir())
    for p in paths:
        for f in sorted(p.glob('*.mp3')) if p.is_dir() else [p]:
            r = normalize(f)
            if r:
                print(f'{f.parent.name}/{f.name:32s} {r[0]:6.1f} → {r[1]:6.1f} dB')
