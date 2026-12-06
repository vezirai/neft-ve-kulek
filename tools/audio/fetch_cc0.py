"""CC0 səs mənbələrini yükləyir: tools/audio/sources.json → tools/audio/.cache/cc0/<id>/.

    python tools/audio/fetch_cc0.py [id ...]

Arxivlər (zip, 7z) açılır; "keep" verilibsə, yalnız yolunda o söz olan fayllar saxlanılır. Mövcud qovluqlar ötürülür.
7z arxivi üçün sistemdə `7z` olmalıdır.
"""
import json, shutil, subprocess, sys, urllib.request, zipfile
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
HERE = Path(__file__).resolve().parent
CACHE = HERE / '.cache' / 'cc0'
src = {k: v for k, v in json.loads((HERE / 'sources.json').read_text('utf8')).items() if k != '_'}
want = sys.argv[1:] or list(src)

for sid in want:
    s = src[sid]
    out = CACHE / sid
    if out.exists() and any(out.rglob('*.*')):
        print('·', sid, '(var)')
        continue
    out.mkdir(parents=True, exist_ok=True)
    name = s['url'].rsplit('/', 1)[1].replace('%20', '_')
    tmp = CACHE / ('_' + name)
    print('↓', sid, s['url'])
    req = urllib.request.Request(s['url'], headers={'User-Agent': 'Mozilla/5.0'})
    with urllib.request.urlopen(req) as r, open(tmp, 'wb') as f:
        shutil.copyfileobj(r, f)
    if name.endswith('.zip'):
        with zipfile.ZipFile(tmp) as z:
            z.extractall(out)
    elif name.endswith('.7z'):
        subprocess.run(['7z', 'x', '-y', f'-o{out}', str(tmp)], check=True, stdout=subprocess.DEVNULL)
    else:
        shutil.move(str(tmp), out / name)
    tmp.unlink(missing_ok=True)
    if s.get('keep'):
        for p in sorted(out.rglob('*'), reverse=True):
            if p.is_file() and s['keep'] not in p.as_posix():
                p.unlink()
            elif p.is_dir() and not any(p.iterdir()):
                p.rmdir()
    print('✓', sid)
