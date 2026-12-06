"""Bütün render olunan modellərin siyahısı (tools/render/render.py oxuyur).

Model: {kind: 'unit'|'building'|'prop', frame: kadr ölçüsü (px), shift: lövbərin aşağı sürüşməsi (kadrın payı),
        shadow: kölgə tutan yer, factions, build(fac) → {'groups': {qrup: pivot}}, layers: [...]}
Qat: {name, group (default = name), dirs, frames, fps, pose(rig, kadr, kadr sayı), shadow, offset: [x, y] xana}
"""
from buildings import BUILDINGS
from props import PROPS
from units import UNITS

import math  # noqa: E402

import codex  # noqa: E402
from buildings import building  # noqa: E402
from props import prop  # noqa: E402
from units import vehicle  # noqa: E402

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

MODELS = {**UNITS, **BUILDINGS, **PROPS}
