"""Codex-in hazır döyüş xəritəsinin səhnəsindən (models/maps/<ad>/<ad>.glb) xəritə bəzəklərini ayırır.

  blender -b --factory-startup -P tools/maps/codex_map_extract.py -- <ad> models/maps/<ad>/<ad>.glb

Çıxış:
  tools/render/codex/<prefiks>-props.glb — hər bəzək ayrıca obyekt (<prefiks>_<ad>[_<variant>]), XY mərkəzi
    koordinat başlanğıcında, hündürlük (z) olduğu kimi (kranın ayaqları, gəminin gövdəsi su səviyyəsinin altına enir).
  tools/maps/<ad>-extract.json — bəzəklərin mərkəzləri və ölçüləri (Blender metri), fənərlər, nəzarət nöqtələri,
    neft ləkələri və yol xanaları (asfalt: hər xanaya yuxarıdan 5 şüa atılır).
Koordinatlar Codex-in map.json-u ilə eynidir: sütun = (x + 256) / 8, sətir = (192 − y) / 8.
Sonra: python tools/maps/import_codex_map.py <ad>.
"""
import json
import os
import sys

import bpy
from mathutils import Matrix, Vector

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# Hər xəritə: prefiks, əsas geometriya və bəzəklər. Bəzək: ad → (qovşaqlar, rejim).
# rejim 'one': hamısı eyni modeldir (biri saxlanır), 'var': hər qovşaq ayrı variantdır (kadr), sayı = variant sayı.
MAPS = {
    'baki-limani': {
        'prefix': 'port',
        'ground': 'Baki_Limani_Geometry',
        'props': {
            'warehouse': (['NorthWarehouse'], 'one'),
            'hall': (['NorthFreightHall'], 'one'),
            'workshop': (['SouthWorkshop'], 'one'),
            'dockhall': (['DockWarehouse'], 'one'),
            'fuel': (['FuelTerminal'], 'one'),
            'control': (['HarborControl'], 'one'),
            'gantry': (['HarborCrane_1', 'HarborCrane_2', 'HarborCrane_3'], 'one'),
            'ship': (['MooredCargoShip'], 'one'),
            # Meydanlar yalnız konteyner rənglərinə görə fərqlənir: 2 variant kifayətdir (növbə ilə).
            'yard': ([f'ContainerYard_{i}' for i in range(1, 7)], 2),
            'lamp': (['StreetLamp_0'], 'one'),
        },
    },
    'neft-senaye-zonasi': {
        'prefix': 'oilz',
        'ground': 'Neft_Senaye_Zonasi_Geometry',
        'props': {
            'refw': (['WestRefinery'], 'one'),
            'refe': (['EastRefinery'], 'one'),
            'control': (['ControlBuilding'], 'one'),
            'hall': (['MaintenanceHall'], 'one'),
            'flare': (['FlareStack'], 'one'),
            'tanks': (['TankFarm', 'TankFarm.001'], 2),
            'basin': (['WastewaterBasin', 'WastewaterBasin.001'], 2),
            'pipe': ([f'Overhead_Pipe_Crossing{s}' for s in ('', '.001', '.002', '.003')], 'one'),
            'wagon': ([f'ParkedTankWagon{s}' for s in ('', '.001', '.002', '.003')], 'one'),
            'pumpjack': ([f'Pumpjack_{i}' for i in range(1, 5)], 'one'),
            'lamp': (['StreetLamp_0'], 'one'),
        },
    },
}


def meshes(o):
    out, stack = [], [o]
    while stack:
        x = stack.pop()
        if x.type == 'MESH':
            out.append(x)
        stack.extend(x.children)
    return out


def bbox(ms):
    pts = [o.matrix_world @ Vector(c) for o in ms for c in o.bound_box]
    return (Vector([min(p[i] for p in pts) for i in range(3)]), Vector([max(p[i] for p in pts) for i in range(3)]))


def main():
    slug, src = sys.argv[sys.argv.index('--') + 1:][:2]
    cfg = MAPS[slug]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=src)
    objs = {o.name: o for o in bpy.data.objects}

    # Yol xanaları: əsas geometriyaya yuxarıdan şüa, dəydiyi səthin materialı asfaltdırsa — yol.
    ground = objs[cfg['ground']]
    inv = ground.matrix_world.inverted()
    down = (inv.to_3x3() @ Vector((0, 0, -1))).normalized()
    roads = []
    for r in range(48):
        row = ''
        for c in range(64):
            hits = 0
            for dx, dy in ((-2, -2), (2, -2), (-2, 2), (2, 2), (0, 0)):
                ok, _, _, fi = ground.ray_cast(inv @ Vector((-256 + (c + 0.5) * 8 + dx, 192 - (r + 0.5) * 8 + dy, 100)),
                                               down)
                if ok:
                    mi = ground.data.polygons[fi].material_index
                    hits += ground.data.materials[mi].name.split('.')[0] == 'asphalt'
            row += 'r' if hits >= 3 else '.'
        roads.append(row)

    def centre(o):
        mn, mx = bbox(meshes(o))
        return [round((mn.x + mx.x) / 2, 1), round((mn.y + mx.y) / 2, 1), round(max(mx.x - mn.x, mx.y - mn.y) / 2, 1)]

    lamps = sorted(centre(o)[:2] for n, o in objs.items() if n.startswith('StreetLamp_') and o.type == 'EMPTY')
    stains = sorted(centre(o) for n, o in objs.items() if n.startswith('ContaminatedGround') and o.type == 'EMPTY')
    # Codex-in nəzarət nöqtələri (boş qovşaqlar): oyunda "Nöqtələr" rejiminin tutulan nöqtələri.
    objectives = [[round(o.matrix_world.translation.x, 1), round(o.matrix_world.translation.y, 1)]
                  for n, o in sorted(objs.items()) if n.endswith('Objective')]

    keep, centres, variants = [], {}, {}
    for key, (names, mode) in cfg['props'].items():
        centres[key] = []
        nvar = variants[key] = 1 if mode == 'one' else mode
        for i, n in enumerate(names):
            ms = meshes(objs[n])
            mn, mx = bbox(ms)
            c = Vector(((mn.x + mx.x) / 2, (mn.y + mx.y) / 2, 0))
            centres[key].append([round(c.x, 2), round(c.y, 2), round(mx.x - mn.x, 2), round(mx.y - mn.y, 2)])
            if i >= nvar:
                continue
            for o in ms:
                o.data = o.data.copy()
                o.data.transform(Matrix.Translation(-c) @ o.matrix_world)
                o.parent = None
                o.matrix_world = Matrix.Identity(4)
                o.name = f"{cfg['prefix']}_{key}" + (f'_{i}' if nvar > 1 else '')
                keep.append(o)
    for o in list(bpy.data.objects):
        if o not in keep:
            bpy.data.objects.remove(o, do_unlink=True)
    bpy.ops.object.select_all(action='SELECT')
    out_glb = os.path.join(ROOT, 'tools', 'render', 'codex', f"{cfg['prefix']}-props.glb")
    bpy.ops.export_scene.gltf(filepath=out_glb, export_format='GLB', use_selection=True, export_lights=False)
    with open(os.path.join(ROOT, 'tools', 'maps', f'{slug}-extract.json'), 'w', encoding='utf-8', newline='\n') as f:
        json.dump({'prefix': cfg['prefix'], 'props': centres, 'variants': variants, 'lamps': lamps, 'stains': stains,
                   'objectives': objectives, 'roads': roads}, f, indent=1)
    print('[map]', slug, {k: len(v) for k, v in centres.items()}, 'lamps', len(lamps), 'stains', len(stains),
          '->', out_glb)


main()
