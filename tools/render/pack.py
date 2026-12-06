"""Render kadrlarını atlasa yığır: hər fraksiya üçün bir PNG, sətirlər = qatlar, sütunlar = istiqamətlər.

python tools/render/pack.py <render qovluğu> <çıxış: public/sprites/units>

Çıxış: <model>_<fraksiya>.png və units.json (kadr ölçüsü, istiqamət sayı, qatlar, lövbər, sütun sayı).
Atlasın eni MAX_W-ni keçmir (mobil GPU-lar üçün): hər qat `rows` sətir tutur, sütun sayı istiqamət sayını bölür.
Kadrlar boş kənarlardan kəsilmir: lövbər hər kadrda eynidir (kadrın mərkəzi = bölmənin yerə toxunduğu nöqtə).
"""
import json
import os
import sys

from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
os.makedirs(dst, exist_ok=True)
manifest_path = os.path.join(dst, 'units.json')
manifest = json.load(open(manifest_path, encoding='utf8')) if os.path.exists(manifest_path) else {}

LAYER_ORDER = ['body', 'turret']
MAX_W = 2048
for model in sorted(os.listdir(src)):
    mdir = os.path.join(src, model)
    if not os.path.isdir(mdir):
        continue
    info = None
    for fac in sorted(os.listdir(mdir)):
        fdir = os.path.join(mdir, fac)
        files = sorted(f for f in os.listdir(fdir) if f.endswith('.png'))
        layers = [l for l in LAYER_ORDER if any(f.startswith(l + '_') for f in files)]
        dirs = len([f for f in files if f.startswith(layers[0] + '_')])
        frame = Image.open(os.path.join(fdir, files[0])).size[0]
        cols = max(c for c in range(1, dirs + 1) if dirs % c == 0 and c * frame <= MAX_W)
        rows = dirs // cols
        atlas = Image.new('RGBA', (frame * cols, frame * rows * len(layers)), (0, 0, 0, 0))
        for li, layer in enumerate(layers):
            for k in range(dirs):
                im = Image.open(os.path.join(fdir, f'{layer}_{k:02d}.png')).convert('RGBA')
                atlas.paste(im, ((k % cols) * frame, (li * rows + k // cols) * frame))
        out = os.path.join(dst, f'{model}_{fac}.png')
        atlas.save(out, optimize=True)
        info = {'frame': frame, 'dirs': dirs, 'layers': layers, 'anchor': [frame / 2, frame / 2], 'scale': 0.5, 'cols': cols}
        print(f'{out}: {atlas.size[0]}x{atlas.size[1]}, {os.path.getsize(out) // 1024} KB')
    manifest[model] = info
json.dump(manifest, open(manifest_path, 'w', encoding='utf8'), indent=2)
print('manifest:', manifest_path)
