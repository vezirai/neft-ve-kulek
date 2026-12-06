"""Bölmələri izometrik kadrlar kimi render edir (hər istiqamət, hər qat, hər fraksiya).

blender -b --factory-startup -P tools/render/render_units.py -- <çıxış qovluğu> [model ...] [--dirs 16] [--samples 48]

Çıxış: <qovluq>/<model>/<fraksiya>/<qat>_<istiqamət>.png
İstiqamət i = oyunda bucaq i · 2π / N (0 = oyunun +x-i, saat əqrəbi istiqamətində, çünki oyunda y aşağıdır).
Sonra tools/render/pack.py kadrları atlasa yığır.
"""
import math
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(__file__))
from iso_camera import setup_camera  # noqa: E402
from models import MODELS  # noqa: E402

argv = sys.argv[sys.argv.index('--') + 1 :]
out_dir = argv[0]
opts = {'--dirs': 16, '--samples': 48}
names = []
i = 1
while i < len(argv):
    if argv[i] in opts:
        opts[argv[i]] = int(argv[i + 1])
        i += 2
    else:
        names.append(argv[i])
        i += 1
names = names or list(MODELS)
DIRS = opts['--dirs']

# Fraksiya rəngləri (src/game/data/rules.js → FAC.*.m, sRGB → xətti)
def lin(hexc):
    c = [int(hexc[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


FACTIONS = {'green': lin('#2fd29a'), 'iron': lin('#e4532f')}


def reset_scene(frame):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.samples = opts['--samples']
    s.cycles.use_denoising = True
    s.render.film_transparent = True
    s.view_settings.view_transform = 'Standard'
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGBA'
    try:  # GPU varsa istifadə et
        prefs = bpy.context.preferences.addons['cycles'].preferences
        for t in ('OPTIX', 'CUDA', 'HIP', 'ONEAPI'):
            try:
                prefs.compute_device_type = t
                prefs.get_devices()
                if any(d.type == t for d in prefs.devices):
                    for d in prefs.devices:
                        d.use = True
                    s.cycles.device = 'GPU'
                    break
            except Exception:
                pass
    except Exception:
        pass
    # İşıq: günəş sol-yuxarıdan (klassik RTS), üstəlik zəif səma işığı
    sun = bpy.data.objects.new('Sun', bpy.data.lights.new('Sun', 'SUN'))
    sun.data.energy = 3.2
    sun.data.angle = math.radians(8)
    sun.rotation_euler = (math.radians(50), 0, math.radians(-105))  # kölgə ekranda sağa-aşağı (oyunun +x-i)
    s.collection.objects.link(sun)
    world = bpy.data.worlds.new('W')
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.55, 0.6, 0.7, 1)
    world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.6
    s.world = world
    # Kölgə tutan yer
    bpy.ops.mesh.primitive_plane_add(size=8, location=(0, 0, 0))
    ground = bpy.context.object
    ground.name = 'ground'
    ground.is_shadow_catcher = True
    setup_camera(frame)
    return s, ground


for name in names:
    spec = MODELS[name]
    for fac, rgb in FACTIONS.items():
        scene, ground = reset_scene(spec['frame'])
        parts = spec['build'](rgb)
        # Hər qatı öz boş obyektinə bağla ki, birlikdə fırlansın
        pivots = {}
        for layer, objs in parts.items():
            if not objs:
                continue
            piv = bpy.data.objects.new(f'pivot_{layer}', None)
            scene.collection.objects.link(piv)
            for o in objs:
                o.parent = piv
            pivots[layer] = piv
        d = os.path.join(out_dir, name, fac)
        os.makedirs(d, exist_ok=True)
        for layer, piv in pivots.items():
            # Yalnız bu qat görünür; kölgə yalnız gövdədən düşür
            for other, p2 in pivots.items():
                for o in p2.children:
                    o.hide_render = other != layer
            ground.hide_render = layer != 'body'
            for k in range(DIRS):
                a = k * 2 * math.pi / DIRS
                piv.rotation_euler = (0, 0, -a)  # oyunda y aşağıdır → Blender-də əks istiqamət
                scene.render.filepath = os.path.join(d, f'{layer}_{k:02d}.png')
                bpy.ops.render.render(write_still=True)
            piv.rotation_euler = (0, 0, 0)
        print(f'[render] {name}/{fac}: {len(pivots)} qat × {DIRS} istiqamət')
