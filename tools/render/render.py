"""Modelləri izometrik kadrlar kimi render edir: hər fraksiya × qat × kadr × istiqamət.

blender -b --factory-startup -P tools/render/render.py -- <çıxış qovluğu> [model ...] [--fac green] [--samples 32]

Çıxış: <qovluq>/<model>/<fraksiya>/<qat>_f<kadr>_d<istiqamət>.png və <qovluq>/<model>/meta.json.
İstiqamət d = oyunda bucaq d · 2π / dirs (0 = oyunun +x-i; oyunda y aşağı olduğu üçün saat əqrəbi istiqamətində).
Sonra tools/render/pack.py kadrları kəsib atlasa yığır.
"""
import json
import math
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(__file__))
from iso_camera import anchor_px, setup_camera  # noqa: E402
from models import MODELS  # noqa: E402

argv = sys.argv[sys.argv.index('--') + 1 :]
out_dir = argv[0]
opts = {'--samples': None, '--fac': None, '--dirstep': '1'}  # --dirstep 4: sürətli baxış üçün hər 4-cü istiqamət
names = []
i = 1
while i < len(argv):
    if argv[i] in opts:
        opts[argv[i]] = argv[i + 1]
        i += 2
    else:
        names.append(argv[i])
        i += 1
names = names or list(MODELS)


def pick_gpu(scene):
    try:
        prefs = bpy.context.preferences.addons['cycles'].preferences
        for t in ('OPTIX', 'CUDA', 'HIP', 'ONEAPI', 'METAL'):
            try:
                prefs.compute_device_type = t
                prefs.get_devices()
                devs = [d for d in prefs.devices if d.type == t]
                if devs:
                    for d in prefs.devices:
                        d.use = d.type == t
                    scene.cycles.device = 'GPU'
                    return f'{t}: {devs[0].name}'
            except Exception:
                pass
    except Exception:
        pass
    return 'CPU'


def reset_scene(spec):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.samples = int(opts['--samples'] or spec.get('samples', 32))
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 6
    s.render.use_persistent_data = True
    s.render.film_transparent = True
    s.view_settings.view_transform = 'Standard'
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGBA'
    device = pick_gpu(s)
    # İşıq: günəş ekranın sol-yuxarısından, kölgə sağa-aşağı (oyunun +x-i) düşür; üstəlik zəif səma işığı.
    sun = bpy.data.objects.new('Sun', bpy.data.lights.new('Sun', 'SUN'))
    sun.data.energy = 3.2
    sun.data.angle = math.radians(8)
    sun.rotation_euler = (math.radians(50), 0, math.radians(-105))
    s.collection.objects.link(sun)
    world = bpy.data.worlds.new('W')
    world.use_nodes = True
    bg = world.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (0.55, 0.6, 0.7, 1)
    bg.inputs['Strength'].default_value = 0.6
    s.world = world
    ground = None
    if spec.get('shadow', True):
        bpy.ops.mesh.primitive_plane_add(size=12, location=(0, 0, 0))
        ground = bpy.context.object
        ground.name = 'ground'
        ground.is_shadow_catcher = True
    setup_camera(spec['frame'], shift=spec.get('shift', 0))
    return s, ground, device


def subtree(root):
    out, stack = set(), [root]
    while stack:
        o = stack.pop()
        out.add(o.name)
        stack.extend(o.children)
    return out


for name in names:
    spec = MODELS[name]
    factions = [opts['--fac']] if opts['--fac'] else spec.get('factions', ['green', 'iron'])
    meta = {
        'kind': spec['kind'],
        'frame': spec['frame'],
        'anchor': list(anchor_px(spec['frame'], spec.get('shift', 0))),
        'factions': factions,
        'skin': spec.get('skin'),
        'layers': [
            {
                'name': L['name'],
                'dirs': L.get('dirs', 1),
                'frames': L.get('frames', 1),
                'fps': L.get('fps', 0),
                'offset': L.get('offset', [0, 0]),
            }
            for L in spec['layers']
        ],
    }
    for fac in factions:
        scene, ground, device = reset_scene(spec)
        rig = spec['build'](fac)
        # Qüllənin yeri modeldən hesablanırsa (Codex tankları), meta-ya yazılır.
        for ML in meta['layers']:
            if ML['name'] in rig.get('offsets', {}):
                ML['offset'] = rig['offsets'][ML['name']]
        d = os.path.join(out_dir, name, fac)
        os.makedirs(d, exist_ok=True)
        count = 0
        for L in spec['layers']:
            piv = rig['groups'][L.get('group', L['name'])]
            visible = subtree(piv)
            # Başqa qrupların hissələri kameraya görünmür, amma kölgə salır (gövdə kölgəsində qüllə də olsun).
            for o in scene.objects:
                if o.type == 'MESH' and o is not ground:
                    mine = o.name in visible
                    o.hide_render = False
                    o.visible_camera = o.visible_diffuse = o.visible_glossy = o.visible_transmission = mine
                    o.visible_shadow = mine or L.get('shadow', True)
            if ground:
                ground.hide_render = not L.get('shadow', True)
            dirs, frames = L.get('dirs', 1), L.get('frames', 1)
            for f in range(frames):
                if L.get('pose'):
                    L['pose'](rig, f, frames)
                for k in range(0, dirs, int(opts['--dirstep'])):
                    piv.rotation_euler.z = -k * 2 * math.pi / dirs  # oyunda y aşağıdır → Blender-də əks istiqamət
                    scene.render.filepath = os.path.join(d, f"{L['name']}_f{f:02d}_d{k:02d}.png")
                    bpy.ops.render.render(write_still=True)
                    count += 1
            piv.rotation_euler.z = 0
        print(f'[render] {name}/{fac}: {count} kadr ({device})', flush=True)
    with open(os.path.join(out_dir, name, 'meta.json'), 'w', encoding='utf8') as fp:
        json.dump(meta, fp, indent=1)
