"""Codex-in Blender döyüş meydanını (models/<ad>/battlefield.json) oyunun xəritə moduluna çevirir.

  python tools/maps/import_battlefield.py models/abseron-battlefield/battlefield.json src/game/data/map-kecid.js

Xana: 8 m, sütun = (x + 256) / 8, sətir = (192 − y) / 8 (Blender-də y şimala, oyunda sətir aşağı artır).
Simvollar: '~' dəniz, '.' quru, '#' qaya/maneə, '^' təpə (keçilməz), 'r' xarabalıq divarı, 'o' neft çəni.
Kənar halqası (Codex-də keçilməz divar) qurudur: oyunun öz sərhədi var.
"""
import json
import sys

src, dst = sys.argv[1], sys.argv[2]
d = json.load(open(src, encoding='utf8'))
W, H = d['walkable'], d['height_m']
rows, cols = len(W), len(W[0])
cell = lambda x, y: ((x + 256) / 8, (192 - y) / 8)

grid = [['.' if W[r][c] else ('~' if H[r][c] < -0.5 else '^' if H[r][c] > 2 else '#') for c in range(cols)] for r in range(rows)]
for r in range(rows):
    for c in range(cols):
        if (r == rows - 1 or c in (0, cols - 1)) and grid[r][c] == '#':
            grid[r][c] = '.'
for o in d['obstacles']:
    kind = {'ruin wall': 'r', 'storage tank': 'o', 'pipeline': 'o'}.get(o['name'])
    if not kind:
        continue
    (x, y), (w, h) = o['center'], o['size']
    for r in range(rows):
        for c in range(cols):
            cx, cy = -256 + (c + 0.5) * 8, 192 - (r + 0.5) * 8
            if abs(cx - x) < w / 2 + 2 and abs(cy - y) < h / 2 + 2 and grid[r][c] != '~':
                grid[r][c] = kind

fields = [[round(cell(*f['position_blender'][:2])[0], 1), round(cell(*f['position_blender'][:2])[1], 1)]
          for f in d['resource_fields']]
spawns = [s['cell'] for s in d['spawn_points']]
# Yollar Codex-in build_battlefield.py-dəki zolaqlarıdır (JSON-da yoxdur): 3 üfüqi zolaq, 2 baza yolu, 2 diaqonal.
R = lambda pts: [[round(cell(x, y)[0], 2), round(cell(x, y)[1], 2)] for x, y in pts]
roads = [R([(-225, k), (225, k)]) for k in (-104, 0, 104)] + [R([(x, -122), (x, 122)]) for x in (-184, 184)] + [
    R([(-130, -104), (-86, -51), (-40, 0)]), R([(40, 0), (86, 51), (130, 104)])]

out = f'''/* Avtomatik yaradılıb: tools/maps/import_battlefield.py ({src.replace(chr(92), '/')}). Əl ilə dəyişmə. */
// '~' dəniz, '.' quru, '#' qaya, '^' təpə, 'r' xarabalıq, 'o' neft çəni / boru
export const NAME = {json.dumps(d['name'], ensure_ascii=False)};
export const GRID = {json.dumps([''.join(r) for r in grid], indent=2)};
export const FIELDS = {json.dumps(fields)};
export const SPAWNS = {json.dumps(spawns)};
export const ROADS = {json.dumps(roads)};
'''
open(dst, 'w', encoding='utf8', newline='\n').write(out)
print(dst, rows, 'x', cols, 'yataq', len(fields), 'yol', len(roads))
