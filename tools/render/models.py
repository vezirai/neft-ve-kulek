"""Bölmə modelləri: Blender-də Python ilə qurulur.

Hər model funksiyası {'body': [obyektlər], 'turret': [obyektlər]} qaytarır.
Mərkəz (0, 0, 0) — bölmənin yerə toxunduğu nöqtə; irəli istiqamət — Blender +X (oyunun +x-i).
Ölçü: 1 vahid = 1 xana (32 dünya pikseli). Fraksiya rəngi `team` materialındadır.
"""
import math

import bpy


def material(name, rgb, rough=0.6, metal=0.0):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*rgb, 1)
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    return m


def mix(a, b, t):
    return tuple(x + (y - x) * t for x, y in zip(a, b))


def palette(team_rgb):
    # Gövdə fraksiya rənginə çalır ki, bölmələr uzaqdan da seçilsin (RA2-dəki kimi).
    hull = mix((0.2, 0.21, 0.18), team_rgb, 0.45)
    return {
        'hull': material('hull', hull, 0.55, 0.15),
        'hull_dark': material('hull_dark', mix(hull, (0, 0, 0), 0.45), 0.6, 0.1),
        'track': material('track', (0.05, 0.05, 0.05), 0.85),
        'wheel': material('wheel', (0.18, 0.18, 0.17), 0.5, 0.4),
        'steel': material('steel', (0.35, 0.36, 0.36), 0.35, 0.8),
        'team': material('team', team_rgb, 0.4, 0.05),
        'light': material('light', (1.0, 0.85, 0.5), 0.3),
    }


def box(name, size, loc, mat, bevel=0.02, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if bevel:
        m = o.modifiers.new('bevel', 'BEVEL')
        m.width = bevel
        m.segments = 2
        m.limit_method = 'ANGLE'
    o.data.materials.append(mat)
    bpy.ops.object.shade_smooth_by_angle()
    return o


def cyl(name, r, depth, loc, mat, rot=(0, 0, 0), verts=24, bevel=0.0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    if bevel:
        m = o.modifiers.new('bevel', 'BEVEL')
        m.width = bevel
        m.segments = 2
        m.limit_method = 'ANGLE'
    o.data.materials.append(mat)
    bpy.ops.object.shade_smooth_by_angle()
    return o


def tank(team_rgb):
    """Əsas döyüş tankı: ~0.9 xana uzunluğunda."""
    M = palette(team_rgb)
    body, turret = [], []
    L, W = 0.86, 0.56  # uzunluq (X), en (Y)
    # Tırtıllar və təkərlər
    for side in (-1, 1):
        y = side * (W / 2 - 0.07)
        body.append(box(f'track{side}', (L, 0.14, 0.13), (0, y, 0.075), M['track'], 0.03))
        for i in range(5):
            x = -L / 2 + 0.11 + i * (L - 0.22) / 4
            body.append(cyl(f'wheel{side}{i}', 0.055, 0.02, (x, y + side * 0.071, 0.075), M['wheel'], rot=(math.pi / 2, 0, 0), verts=16))
        # Yan ekran (fraksiya zolağı ilə)
        body.append(box(f'skirt{side}', (L * 0.92, 0.03, 0.07), (0.01, side * (W / 2 + 0.005), 0.15), M['hull'], 0.01))
        body.append(box(f'stripe{side}', (L * 0.5, 0.032, 0.02), (-0.06, side * (W / 2 + 0.006), 0.155), M['team'], 0.0))
    # Gövdə: aşağı hissə + maili ön zireh
    body.append(box('hull_low', (L * 0.94, W - 0.12, 0.1), (0, 0, 0.17), M['hull'], 0.025))
    body.append(box('hull_top', (L * 0.72, W - 0.08, 0.07), (-0.04, 0, 0.245), M['hull'], 0.025))
    body.append(box('glacis', (0.16, W - 0.1, 0.06), (L * 0.36, 0, 0.215), M['hull'], 0.02, rot=(0, math.radians(-25), 0)))
    body.append(box('engine', (0.2, W - 0.2, 0.03), (-L * 0.36, 0, 0.29), M['hull_dark'], 0.01))
    for side in (-1, 1):
        body.append(box(f'lamp{side}', (0.02, 0.04, 0.025), (L * 0.46, side * 0.18, 0.2), M['light'], 0.0))
    # Qüllə (gövdədən ayrı fırlanır; pivot = (0, 0))
    turret.append(box('turret', (0.36, 0.34, 0.12), (-0.02, 0, 0.34), M['hull'], 0.035))
    turret.append(box('turret_front', (0.1, 0.3, 0.1), (0.18, 0, 0.33), M['hull'], 0.03, rot=(0, math.radians(-15), 0)))
    turret.append(box('turret_plate', (0.22, 0.2, 0.012), (-0.04, 0, 0.405), M['team'], 0.004))
    turret.append(cyl('hatch', 0.045, 0.03, (-0.08, 0.08, 0.415), M['hull_dark'], verts=16, bevel=0.005))
    turret.append(cyl('barrel', 0.022, 0.46, (0.44, 0, 0.34), M['steel'], rot=(0, math.pi / 2, 0), verts=16))
    turret.append(cyl('mantlet', 0.045, 0.08, (0.24, 0, 0.34), M['hull_dark'], rot=(0, math.pi / 2, 0), verts=16))
    turret.append(cyl('muzzle', 0.032, 0.06, (0.66, 0, 0.34), M['steel'], rot=(0, math.pi / 2, 0), verts=16))
    turret.append(cyl('antenna', 0.004, 0.22, (-0.16, -0.1, 0.5), M['hull_dark'], verts=6))
    return {'body': body, 'turret': turret}


MODELS = {'tank': {'build': tank, 'frame': 192}}
