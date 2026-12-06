"""Qələbə səhnəsinin standart tankı: Codex-in işıq səhnəsində (models/victory/<kolleksiya>/tank-lighting.blend)
kolleksiya tankı adi Qaya-04 ilə əvəz olunur və hər fraksiyanın komanda rəngində render edilir.

  blender -b --factory-startup <tank-lighting.blend> -P tools/ui/victory_tank.py -- <çıxış qovluğu>

Çıxış: <qovluq>/tank-green.png, tank-iron.png (1600 × 1000, şəffaf fon). Kolleksiya nişanı taxılmayanda işlənir.
"""
import os
import sys

import bpy

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, 'tools', 'render'))
from codex import TEAM_COL  # noqa: E402

out = sys.argv[sys.argv.index('--') + 1]
old = next(o for o in bpy.data.objects if o.parent is None and o.type == 'EMPTY')
pos, rot, scale = old.location.copy(), old.rotation_euler.copy(), old.scale.copy()
stack = [old]
while stack:
    o = stack.pop()
    stack.extend(o.children)
    bpy.data.objects.remove(o, do_unlink=True)
before = set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, 'tools', 'render', 'codex', 'qaya-04-tank.glb'))
root = next(o for o in bpy.data.objects if o not in before and o.parent is None)
root.location, root.rotation_euler = pos, rot
# Kolleksiya tankı (8.2 m) ilə eyni ölçü: kök miqyası Codex-in öz idxal transformudur, yalnız kolleksiyanınkı qədər.
root.scale = (scale.y, scale.y, scale.y)
s = bpy.context.scene
s.cycles.samples = 64
for fac in ('green', 'iron'):
    for m in bpy.data.materials:
        p = m.node_tree.nodes.get('Principled BSDF') if m.node_tree else None
        if p and m.name.split('.')[0].lower() in ('team', 'mark'):
            p.inputs['Base Color'].default_value = (*TEAM_COL[fac], 1)
    s.render.filepath = os.path.join(out, f'tank-{fac}.png')
    bpy.ops.render.render(write_still=True)
    print('[victory]', s.render.filepath)
