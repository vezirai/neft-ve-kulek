"""Codex-in hazır döyüş xəritəsini (models/maps/<ad>/map.json + codex_map_extract.py-nin çıxışı) oyunun xəritə
moduluna çevirir:

  python tools/maps/import_codex_map.py baki-limani          → src/game/data/map-liman.js
  python tools/maps/import_codex_map.py neft-senaye-zonasi   → src/game/data/map-senaye.js

Xana: 8 m, sütun = (x + 256) / 8, sətir = (192 − y) / 8 (oyunun xana ölçüsü ilə eyni, 64 × 48).
Simvollar: '~' dəniz, '.' quru, 'b' tikili / maneə (keçilməz, üstündə Codex bəzəyi var).
Codex-in kənar halqası (keçilməz divar) qurudur: oyunun öz sərhədi var.
"""
import json
import os
import sys

OUT = {'baki-limani': 'liman', 'neft-senaye-zonasi': 'senaye'}
slug = sys.argv[1]
root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
src = f'models/maps/{slug}/map.json'
d = json.load(open(os.path.join(root, src), encoding='utf8'))
x = json.load(open(os.path.join(root, 'tools', 'maps', f'{slug}-extract.json'), encoding='utf8'))
dst = os.path.join(root, 'src', 'game', 'data', f'map-{OUT[slug]}.js')
TC = d['terrain_codes']
rows, cols = len(TC), len(TC[0])
cell = lambda px, py: [round((px + 256) / 8, 2), round((192 - py) / 8, 2)]

grid = [['~' if TC[r][c] == 2 else 'b' if TC[r][c] == 3 else '.' for c in range(cols)] for r in range(rows)]
for r in range(rows):
    for c in range(cols):
        if (r in (0, rows - 1) or c in (0, cols - 1)) and grid[r][c] == 'b':
            grid[r][c] = '.'

# Yollar: asfalt xanaları 2–3 xanalıq zolaqlardır → orta xətt (üfüqi və şaquli qaçışlar, ən azı 6 xana).
R = x['roads']
road = lambda r, c: 0 <= r < rows and 0 <= c < cols and R[r][c] == 'r'
roads, widths = [], []


def bands(n_lines, n_along, at):
    """at(line, k) — xətt boyunca k-cı xana yoldurmu. Qalınlığı ≥ 2 olan zolaqlar: (başlanğıc xətt, qalınlıq, k0, k1)."""
    out = []
    for ln in range(n_lines):
        k = 0
        while k < n_along:
            if at(ln, k) and at(ln + 1, k):
                e = k
                while e < n_along and at(ln, e) and at(ln + 1, e):
                    e += 1
                # Zolağın ilk xətti: bir əvvəlki xətt bu qaçış boyunca əsasən yol deyil (kəsişmələr sayılmır).
                if e - k >= 6 and sum(at(ln - 1, q) for q in range(k, e)) < (e - k) // 2:
                    t = 2
                    while sum(at(ln + t, q) for q in range(k, e)) > (e - k) // 2:
                        t += 1
                    out.append((ln, t, k, e))
                k = e
            else:
                k += 1
    return out


for r, t, c0, c1 in bands(rows, cols, lambda r, c: road(r, c)):
    roads.append([[c0, r + t / 2], [c1, r + t / 2]])
    widths.append(t)
for c, t, r0, r1 in bands(cols, rows, lambda c, r: road(r, c)):
    roads.append([[c + t / 2, r0], [c + t / 2, r1]])
    widths.append(t)
# Çəkilən yolun eni (dünya pikseli): zolağın orta qalınlığı, kənarlar bir az içəridə.
road_w = round(sum(widths) / len(widths) * 32 * 0.9) if widths else 22

fields = [[*r['cell'], r['initial_amount']] for r in d['resources']]
spawns = [s['cell'] for s in d['spawns']]
props = []
for key, items in x['props'].items():
    nv = x['variants'][key]
    for i, (px, py, _, _) in enumerate(items):
        props.append([key, i % nv, *cell(px, py)])
lamps = [cell(px, py) for px, py in x['lamps']]
stains = [[*cell(px, py), round(rad / 8, 2)] for px, py, rad in x['stains']]
objectives = [cell(px, py) for px, py in x['objectives']]

out = f'''/* Avtomatik yaradılıb: tools/maps/import_codex_map.py ({src}). Əl ilə dəyişmə. */
// '~' dəniz, '.' quru, 'b' tikili / maneə (keçilməz, üstündə Codex bəzəyi)
export const NAME = {json.dumps(d['name'], ensure_ascii=False)};
export const GRID = {json.dumps([''.join(r) for r in grid], indent=2)};
/** [sütun, sətir, ilkin miqdar] */
export const FIELDS = {json.dumps(fields)};
export const SPAWNS = {json.dumps(spawns)};
export const ROADS = {json.dumps(roads)};
/** Yolun eni (dünya pikseli) */
export const ROADW = {road_w};
/** Bəzək modellərinin prefiksi: sprite '<prefiks>_<ad>' */
export const PREFIX = {json.dumps(x['prefix'])};
/** Codex bəzəkləri: [ad, variant, x, y] — xana ilə, modelin mərkəzi */
export const PROPS = {json.dumps(props)};
/** Küçə fənərləri (xana) */
export const LAMPS = {json.dumps(lamps)};
/** Neft ləkələri: [x, y, radius] (xana) — relyefə çəkilir */
export const STAINS = {json.dumps(stains)};
/** Nəzarət nöqtələri (Codex: *Objective qovşaqları) */
export const OBJECTIVES = {json.dumps(objectives)};
'''
open(dst, 'w', encoding='utf8', newline='\n').write(out)
print(dst, rows, 'x', cols, 'yataq', len(fields), 'yol', len(roads), 'bəzək', len(props), 'fənər', len(lamps),
      'ləkə', len(stains), 'nöqtə', len(objectives))
