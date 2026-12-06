"""Render kadrlarını kəsib atlaslara yığır.

python tools/render/pack.py <render qovluğu> <çıxış: public/sprites> [model ...]

Hər kadr şəffaf kənarlardan kəsilir (fraksiyaların birləşmiş sərhədi ilə, ki hər iki atlasın düzülüşü eyni olsun),
sonra rəflərə yığılır. Atlas səhifəsi ən çox MAX × MAX pikseldir (mobil GPU-lar üçün); sığmayan növbəti səhifəyə keçir.

Çıxış: <model>_<fraksiya>_<səhifə>.webp və sprites.json:
  { model: { kind, scale, pages, factions, layers: { ad: {dirs, frames, fps, start, offset} },
             cells: [[səhifə, x, y, en, hündürlük, ox, oy], ...] } }
Kadrın indeksi = start + kadr · dirs + istiqamət; (ox, oy) — kəsilmiş şəklin lövbərə görə yeri (render pikseli).
"""
import json
import os
import sys

from PIL import Image

sys.stdout.reconfigure(encoding="utf-8")  # Windows konsolu (cp1254) "ə" hərfini çap edə bilmir

MAX = 2048
PAD = 2
SCALE = 0.5  # render pikseli → oyunun proyeksiya pikseli (iso_camera.TILE_PX = 128, oyunda romb eni 64)

src, dst = sys.argv[1], sys.argv[2]
only = set(sys.argv[3:])
os.makedirs(dst, exist_ok=True)
manifest_path = os.path.join(dst, 'sprites.json')
manifest = json.load(open(manifest_path, encoding='utf8')) if os.path.exists(manifest_path) else {}


def shelf_pack(sizes):
    """sizes: [(en, hündürlük)] → [(səhifə, x, y)]. Hündürlüyə görə azalan sırada rəflərə düzür."""
    order = sorted(range(len(sizes)), key=lambda i: (-sizes[i][1], -sizes[i][0]))
    pos = [None] * len(sizes)
    page, x, y, shelf_h = 0, 0, 0, 0
    for i in order:
        w, h = sizes[i]
        w += PAD
        h += PAD
        if x + w > MAX:
            x, y, shelf_h = 0, y + shelf_h, 0
        if y + h > MAX:
            page, x, y, shelf_h = page + 1, 0, 0, 0
        pos[i] = (page, x, y)
        x += w
        shelf_h = max(shelf_h, h)
    return pos


for model in sorted(os.listdir(src)):
    mdir = os.path.join(src, model)
    meta_path = os.path.join(mdir, 'meta.json')
    if (only and model not in only) or not os.path.exists(meta_path):
        continue
    meta = json.load(open(meta_path, encoding='utf8'))
    factions = meta['factions']
    ax, ay = meta['anchor']
    layers, files, start = {}, [], 0
    for L in meta['layers']:
        layers[L['name']] = {'dirs': L['dirs'], 'frames': L['frames'], 'fps': L['fps'], 'start': start, 'offset': L.get('offset', [0, 0])}
        for f in range(L['frames']):
            for k in range(L['dirs']):
                files.append(f"{L['name']}_f{f:02d}_d{k:02d}.png")
        start += L['frames'] * L['dirs']
    images = {fac: [Image.open(os.path.join(mdir, fac, fn)).convert('RGBA') for fn in files] for fac in factions}
    boxes = []
    for i in range(len(files)):
        bb = None
        for fac in factions:
            b = images[fac][i].getchannel('A').point(lambda a: 255 if a > 3 else 0).getbbox()
            if b:
                bb = b if not bb else (min(bb[0], b[0]), min(bb[1], b[1]), max(bb[2], b[2]), max(bb[3], b[3]))
        boxes.append(bb or (0, 0, 1, 1))
    sizes = [(b[2] - b[0], b[3] - b[1]) for b in boxes]
    pos = shelf_pack(sizes)
    pages = max(p[0] for p in pos) + 1
    cells = [[p, x, y, w, h, b[0] - ax, b[1] - ay] for (p, x, y), (w, h), b in zip(pos, sizes, boxes)]
    for old in os.listdir(dst):
        if old.startswith(model + '_') and old.endswith('.webp'):
            os.remove(os.path.join(dst, old))
    total = 0
    for fac in factions:
        for pg in range(pages):
            pw = max(c[1] + c[3] for c in cells if c[0] == pg)
            ph = max(c[2] + c[4] for c in cells if c[0] == pg)
            atlas = Image.new('RGBA', (pw, ph), (0, 0, 0, 0))
            for c, img, b in zip(cells, images[fac], boxes):
                if c[0] == pg:
                    atlas.paste(img.crop(b), (c[1], c[2]))
            out = os.path.join(dst, f'{model}_{fac}_{pg}.webp')
            atlas.save(out, 'WEBP', quality=90, alpha_quality=100, method=6)
            total += os.path.getsize(out)
    manifest[model] = {
        'kind': meta['kind'],
        'scale': SCALE,
        'pages': pages,
        'factions': factions,
        'layers': layers,
        'cells': cells,
    }
    if meta.get('skin'):  # görünüş (kosmetik): oyun onu yalnız lazım olanda yükləyir
        manifest[model]['skin'] = meta['skin']
    print(f'{model}: {len(files)} kadr, {pages} səhifə, {len(factions)} fraksiya, {total // 1024} KB')

with open(manifest_path, 'w', encoding='utf8') as fp:
    json.dump(manifest, fp, separators=(',', ':'))
print('manifest:', manifest_path, os.path.getsize(manifest_path) // 1024, 'KB')
