"""Səsləndirmə fayllarının səviyyəsi: danışığın orta gücü (sükut çıxılır) və zirvə, dB.

    python tools/voice/level.py [fayl/qovluq ...]      (standart: public/audio/voice/*)
"""
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parents[2]


def speech_db(d, sr, win=0.03):
    """Yalnız danışıq olan pəncərələrin RMS-i (zirvədən 35 dB aşağı olanlar sükut sayılır)."""
    m = d.mean(1) if d.ndim > 1 else d
    n = int(win * sr)
    k = len(m) // n
    if not k:
        return 20 * np.log10(np.sqrt((m ** 2).mean()) + 1e-9)
    r = np.sqrt((m[: k * n].reshape(k, n) ** 2).mean(1))
    act = r[r > r.max() * 10 ** (-35 / 20)]
    return 20 * np.log10(np.sqrt((act ** 2).mean()) + 1e-9)


def measure(p):
    d, sr = sf.read(str(p), dtype='float32')
    return speech_db(d, sr), 20 * np.log10(np.abs(d).max() + 1e-9)


if __name__ == '__main__':
    paths = [Path(a) for a in sys.argv[1:]] or [ROOT / 'public/audio/voice/en', ROOT / 'public/audio/voice/az']
    for p in paths:
        files = sorted(p.glob('*.mp3')) if p.is_dir() else [p]
        vals = [(f, *measure(f)) for f in files]
        for f, s, pk in vals:
            print(f'{f.parent.name}/{f.name:32s} danışıq {s:6.1f} dB   zirvə {pk:6.1f} dB')
        if vals:
            print(f'  orta: {np.mean([v[1] for v in vals]):.1f} dB\n')
