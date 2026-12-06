"""Bütün render olunan modellərin siyahısı (tools/render/render.py oxuyur).

Model: {kind: 'unit'|'building'|'prop', frame: kadr ölçüsü (px), shift: lövbərin aşağı sürüşməsi (kadrın payı),
        shadow: kölgə tutan yer, factions, build(fac) → {'groups': {qrup: pivot}}, layers: [...]}
Qat: {name, group (default = name), dirs, frames, fps, pose(rig, kadr, kadr sayı), shadow, offset: [x, y] xana}
"""
from buildings import BUILDINGS
from props import PROPS
from units import UNITS

import json  # noqa: E402
import math  # noqa: E402
import os  # noqa: E402

import codex  # noqa: E402
from buildings import building  # noqa: E402
from props import prop, show_variant  # noqa: E402
from units import vehicle  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# Codex-in 3D modelləri (tools/render/codex/*.glb): tank, dron və baza binaları bizim prosedur modellərin yerinə.
# rot: binanın girişi kameraya baxsın deyə dönmə (radian); height: yer planı əvəzinə hündürlüyə görə miqyas.
CODEX_BUILDINGS = {
    'hq': ('Sahil qərargahı', 3, 3, 1.6, 0, None),
    'factory': ('Zirehli texnika zavodu', 3, 3, 1.3, math.pi / 2, None),
    'refinery': ('Neft emalı kompleksi', 3, 2, 1.8, math.pi / 2, None),
    'barracks': ('Sahil kazarması', 2, 2, 1.0, 0, None),
    'wturb': ('Külək turbini', 1, 1, 2.4, 0, 2.2),
}
for key, (node_name, w, h, H, rot, height) in CODEX_BUILDINGS.items():
    build = (lambda n, w, h, rot, height: lambda fac: codex.building(n, fac, w, h, rot, height=height))(
        node_name, w, h, rot, height)
    rotors = key == 'wturb'
    BUILDINGS[key] = building(build, w, h, H, frames=6 if rotors else 1, fps=10 if rotors else 0,
                              pose=codex.spin_rotors if rotors else None)
# Codex səhnəsinin bəzəkləri (scene-props.glb): 4 istiqamət — xəritədə müxtəlif dönmə üçün.
for key, frame, H in (('container', 192, 0.5), ('crane', 256, 1.2), ('solar', 256, 0.4), ('pole', 160, 1.0),
                      ('jersey', 96, 0.25), ('barrier', 128, 0.3), ('gate', 192, 0.5)):
    PROPS[key] = prop((lambda k: lambda fac: codex.scene_prop(k, fac))(key), 1, frame, dirs=4, H=H)
# Codex-in ikinci dəsti (models/): ağır tank Qaya-04, PDM Vaşaq-30 (kəşfiyyat — gövdə ilə nişan alır, qüllə ayrı deyil),
# özüyeriyən haubitsa Boran-155 (komanda rəngi olmadığından nişanları fraksiya rəngində), neft yatağı.
UNITS['heavy'] = vehicle(lambda fac: codex.vehicle_glb('qaya-04-tank.glb', fac), 224, turret=True)
UNITS['scout'] = vehicle(lambda fac: codex.vehicle_glb('vasaq-30-ifv.glb', fac, turret=None), 192)
UNITS['arty'] = vehicle(lambda fac: codex.vehicle_glb('boran-155-artillery.glb', fac, recolor=('team', 'mark')), 256,
                        turret=True)
PROPS['deposit'] = prop(lambda fac: codex.deposit(fac, scale=codex.METRE * 2.8), 1, 640, H=0.4)
PROPS['deposit_dry'] = prop(lambda fac: codex.deposit(fac, True, scale=codex.METRE * 2.8), 1, 640, H=0.4)
UNITS['tank'] = {**UNITS['tank'], 'build': codex.tank_for}
UNITS['drone'] = {**UNITS['drone'], 'build': codex.drone}

# Codex-in üçüncü dəsti (genişlənmə): yeni texnika və binalar (gövdə boyası fraksiya rəngində: codex.team_paint).
G = codex.glb
UNITS['aa'] = vehicle(lambda fac: G('sahin-aa.glb', fac), 192, turret=True)
UNITS['mlrs'] = vehicle(lambda fac: G('simsek-mlrs.glb', fac), 224, turret=True)
UNITS['apc'] = vehicle(lambda fac: G('ceyran-8-apc.glb', fac, recolor=('team',)), 192, turret=True)
UNITS['repair'] = vehicle(lambda fac: G('repair-truck.glb', fac, turret=None, recolor=('team',)), 224)
UNITS['mboat'] = vehicle(lambda fac: G('rocket-boat.glb', fac, scale=codex.METRE * 0.8, waterline=True), 256,
                         turret=True, shadow=False)
UNITS['hover'] = vehicle(lambda fac: G('landing-hovercraft.glb', fac, scale=codex.METRE * 0.8, turret=None), 256)
# Helikopter: hündürlük modelə bişirilir (dron kimi), pərlər 4 kadrda fırlanır (4 pər → 22.5° addım).
HELI = vehicle(lambda fac: G('qartal-helicopter.glb', fac, scale=codex.METRE * 0.85, turret=None, lift=0.55,
                             spins=[('Rotor', (0, 0, 1), 4), ('Rotor_Tail', (0, 1, 0), 4)]), 288)
HELI['layers'][0].update(frames=4, fps=24, pose=codex.spin_parts)
UNITS['heli'] = {**HELI, 'shift': 0.1}
BUILDINGS['radar'] = building(lambda fac: G('radar-station.glb', fac, turret=None, building=True,
                                            spins=[('Dish', (0, 0, 1), 1)]), 2, 2, 1.3, frames=12, fps=4,
                              pose=codex.spin_parts)
BUILDINGS['sam'] = building(lambda fac: G('sam-emplacement.glb', fac, building=True), 2, 2, 0.7,
                            turret=True)
BUILDINGS['helipad'] = building(lambda fac: G('helipad.glb', fac, turret=None, building=True), 3, 3, 0.6)
BUILDINGS['bunker'] = building(lambda fac: G('concrete-bunker.glb', fac, turret=None, building=True), 1, 1, 0.5)

# Görünüş kolleksiyaları (kosmetik, models/skins → tools/render/codex/skins): eyni bölmə, başqa model.
# 'skin' = bölmənin açarı; oyun bu atlasları yalnız oyunçu görünüşü seçəndə yükləyir.
SKINS = {}
for col in ('qizil-neft', 'odlar-yurdu', 'xezer-firtinasi'):
    for unit, part, frame in (('tank', 'tank', 192), ('heavy', 'qaya-04', 224)):
        f = f'skins/{col}-{part}.glb'
        SKINS[f'{col}-{part}'] = {**vehicle((lambda f: lambda fac: G(f, fac))(f), frame, turret=True), 'skin': unit}
    f = f'skins/{col}-qartal.glb'
    h = vehicle((lambda f: lambda fac: G(f, fac, scale=codex.METRE * 0.85, turret=None, lift=0.55,
                                        spins=[('Rotor', (0, 0, 1), 4), ('Rotor_Tail', (0, 1, 0), 4)]))(f), 288)
    h['layers'][0].update(frames=4, fps=24, pose=codex.spin_parts)
    SKINS[f'{col}-qartal'] = {**h, 'shift': 0.1, 'skin': 'heli'}
UNITS.update(SKINS)
# Kolleksiyanın binası (hər kolleksiyada biri) və Qərargahın yanındakı bayraq.
BSKINS = {
    'qizil-neft-hq': ('hq', building(lambda fac: G('skins/qizil-neft-hq.glb', fac, turret=None, building=True,
                                                   spins=[('Dish', (0, 0, 1), 1)]), 3, 3, 1.6, frames=12,
                                     fps=4, pose=codex.spin_parts)),
    'odlar-yurdu-bunker': ('bunker', building(lambda fac: G('skins/odlar-yurdu-bunker.glb', fac, turret=None,
                                                            building=True), 1, 1, 0.6)),
    'xezer-firtinasi-helipad': ('helipad', building(lambda fac: G('skins/xezer-firtinasi-helipad.glb', fac,
                                                                  turret=None, building=True), 3, 3, 0.6)),
}
for key, (b, spec) in BSKINS.items():
    BUILDINGS[key] = {**spec, 'skin': b}
for col in ('qizil-neft', 'odlar-yurdu', 'xezer-firtinasi'):
    PROPS[f'{col}-flag'] = {**prop((lambda c: lambda fac: codex.flag(c, fac))(col), 1, 224, H=1.5),
                            'factions': ['green', 'iron'], 'skin': 'flag'}
# Codex-in hazır xəritələri (models/maps/*, tools/maps/codex_map_extract.py): bəzəklər xəritədəki yerlərinə qoyulur
# (named-maps.js → genCodex). Ölçü ixrac faylındandır; hündürlük (xana) və su xətti burada.
MAP_PROPS = {
    'port': {'warehouse': 1.1, 'hall': 1.1, 'workshop': 1.1, 'dockhall': 1.1, 'fuel': 1.4, 'control': 1.9,
             'gantry': 5.2, 'ship': 2.4, 'yard': 0.8, 'lamp': 1.3},
    'oilz': {'refw': 4.6, 'refe': 4.6, 'control': 1.2, 'hall': 1.2, 'flare': 5.6, 'tanks': 1.7, 'basin': 0.5,
             'pipe': 1.3, 'wagon': 0.7, 'pumpjack': 1.1, 'lamp': 1.3},
}
SEA_PROPS = {'port_gantry', 'port_ship'}  # su səthi Codex-də z = −1.65: qaldırılır, suyun altı kəsilir
for fname in sorted(os.listdir(os.path.join(ROOT, 'tools', 'maps'))):
    if not fname.endswith('-extract.json'):
        continue
    ex = json.load(open(os.path.join(ROOT, 'tools', 'maps', fname), encoding='utf-8'))
    pre = ex['prefix']
    for key, H in MAP_PROPS[pre].items():
        sx = max(i[2] for i in ex['props'][key]) / 8
        sy = max(i[3] for i in ex['props'][key]) / 8
        nv, name = ex['variants'][key], f'{pre}_{key}'
        sea = name in SEA_PROPS
        spec = building((lambda k, pre, nv, sea: lambda fac: codex.map_prop(pre, k, fac, nv, sea))(key, pre, nv, sea),
                        sx, sy, H, frames=nv, pose=show_variant if nv > 1 else None, factions=['neutral'])
        PROPS[name] = {**spec, 'kind': 'prop', 'shadow': not sea or key == 'gantry'}

MODELS = {**UNITS, **BUILDINGS, **PROPS}
