"""Kamera yoxlaması: 1×1 xana (boz), oyunun +x oxunda qırmızı, +y oxunda göy kub.
Gözlənilən: boz romb 128 px enində, qırmızı sağ-aşağıda, göy sol-aşağıda.

blender -b -P tools/render/test_camera.py -- <çıxış.png>
"""
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(__file__))
from iso_camera import setup_camera  # noqa: E402

out = sys.argv[sys.argv.index('--') + 1]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 8
scene.render.film_transparent = True


def mat(name, rgb):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*rgb, 1)
    return m


bpy.ops.mesh.primitive_plane_add(size=1, location=(0, 0, 0))
bpy.context.object.data.materials.append(mat('tile', (0.5, 0.5, 0.5)))
bpy.ops.mesh.primitive_cube_add(size=0.3, location=(1, 0, 0.15))
bpy.context.object.data.materials.append(mat('x', (1, 0, 0)))
bpy.ops.mesh.primitive_cube_add(size=0.3, location=(0, -1, 0.15))  # oyunun +y = Blender −Y
bpy.context.object.data.materials.append(mat('y', (0, 0, 1)))
sun = bpy.data.objects.new('Sun', bpy.data.lights.new('Sun', 'SUN'))
scene.collection.objects.link(sun)
sun.rotation_euler = (0.6, 0.2, 0.8)
setup_camera(512)
scene.render.filepath = out
bpy.ops.render.render(write_still=True)
