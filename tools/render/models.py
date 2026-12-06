"""Bütün render olunan modellərin siyahısı (tools/render/render.py oxuyur).

Model: {kind: 'unit'|'building'|'prop', frame: kadr ölçüsü (px), shift: lövbərin aşağı sürüşməsi (kadrın payı),
        shadow: kölgə tutan yer, factions, build(fac) → {'groups': {qrup: pivot}}, layers: [...]}
Qat: {name, group (default = name), dirs, frames, fps, pose(rig, kadr, kadr sayı), shadow, offset: [x, y] xana}
"""
from buildings import BUILDINGS
from props import PROPS
from units import UNITS

MODELS = {**UNITS, **BUILDINGS, **PROPS}
