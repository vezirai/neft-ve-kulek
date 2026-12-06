"""Model qurmaq üçün ümumi alətlər: materiallar və primitivlər.

Koordinatlar: 1 vahid = 1 xana. Blender +X = oyunun +x-i (bölmənin "irəli" istiqaməti),
Blender −Y = oyunun +y-i, +Z yuxarı. `parent` verilibsə, `loc`/`rot` valideynin yerli koordinatlarındadır.
"""
import math

import bpy
from mathutils import Vector

TAU = math.pi * 2


def lin(hexc):
    """'#rrggbb' (sRGB) → xətti RGB (Blender materialları xətti rənglə işləyir)."""
    c = [int(hexc[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def mix(a, b, t):
    return tuple(x + (y - x) * t for x, y in zip(a, b))


def material(name, rgb, rough=0.6, metal=0.0, emit=0.0, alpha=1.0):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = (*rgb, 1)
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    if emit:
        p.inputs['Emission Color'].default_value = (*rgb, 1)
        p.inputs['Emission Strength'].default_value = emit
    if alpha < 1:
        p.inputs['Alpha'].default_value = alpha
    return m


# Fraksiyaların əsas rəngləri (src/game/data/rules.js → FAC.*.m)
# Codex-in 3D nümunəsi ilə eyni sakit palitra (3d-preview-v2/models.js): bizim modellər onun binaları/tankları ilə
# bir səhnədə yad görünməsin.
TEAM = {'green': lin('#397d6c'), 'iron': lin('#a8462c'), 'neutral': lin('#6f7670')}


def palette(fac):
    """Fraksiya üçün material dəsti. Gövdə və forma fraksiya rənginə çalır ki, bölmələr uzaqdan seçilsin."""
    team = TEAM[fac]
    hull = mix(lin('#515747'), team, 0.3)
    uni = (0.13, 0.135, 0.09) if fac == 'green' else (0.15, 0.13, 0.1)  # forma neytraldır, jilet fraksiya rəngində
    wall = lin('#c6bfa4') if fac != 'iron' else lin('#bdb099')
    return {
        'hull': material('hull', hull, 0.55, 0.15),
        'hull_dark': material('hull_dark', mix(hull, (0, 0, 0), 0.45), 0.6, 0.1),
        'track': material('track', lin('#252a28'), 0.9),
        'wheel': material('wheel', (0.18, 0.18, 0.17), 0.5, 0.4),
        'tire': material('tire', (0.03, 0.03, 0.03), 0.8),
        'steel': material('steel', lin('#747f7e'), 0.4, 0.7),
        'dark': material('dark', lin('#303c3d'), 0.6, 0.6),
        'team': material('team', team, 0.4, 0.05),
        'team_dark': material('team_dark', mix(team, (0, 0, 0), 0.5), 0.5),
        'glow': material('glow', team, 0.3, 0, emit=2.5),
        'light': material('light', (1.0, 0.85, 0.5), 0.3, 0, emit=2),
        'glass': material('glass', lin('#29494e'), 0.2, 0.65),
        'skin': material('skin', lin('#c08a63'), 0.7),
        'uniform': material('uniform', uni, 0.8),
        'uniform_dark': material('uniform_dark', mix(uni, (0, 0, 0), 0.4), 0.8),
        'boot': material('boot', (0.04, 0.035, 0.03), 0.7),
        'wall': material('wall', wall, 0.8),
        'wall_dark': material('wall_dark', mix(wall, (0, 0, 0), 0.4), 0.85),
        'concrete': material('concrete', lin('#b4ac95'), 0.97),
        'roof': material('roof', mix(lin('#657769'), team, 0.15), 0.7, 0.5),
        'hazard': material('hazard', lin('#dab368'), 0.58),
        'white': material('white', lin('#deded0'), 0.5),
        'oil': material('oil', (0.01, 0.01, 0.012), 0.15, 0.2),
        'flame': material('flame', (1.0, 0.45, 0.08), 0.5, 0, emit=4),
        'sand': material('sand', (0.45, 0.36, 0.22), 0.95),
        'water': material('water', (0.03, 0.12, 0.2), 0.1, 0.1),
        'rotor': material('rotor', (0.08, 0.08, 0.09), 0.5, alpha=0.3),
        'vest': material('vest', mix(uni, team, 0.8), 0.7),
        'muzzle': material('muzzle', (1.0, 0.8, 0.35), 0.5, 0, emit=6),
    }


def _finish(o, name, mat, parent, bevel, smooth=True):
    o.name = name
    if bevel:
        m = o.modifiers.new('bevel', 'BEVEL')
        m.width = bevel
        m.segments = 2
        m.limit_method = 'ANGLE'
    if mat:
        o.data.materials.append(mat)
    if smooth:
        bpy.ops.object.shade_smooth_by_angle()
    if parent:
        o.parent = parent
    return o


def box(name, size, loc, mat, bevel=0.01, rot=(0, 0, 0), parent=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return _finish(o, name, mat, parent, bevel)


def cyl(name, r, depth, loc, mat, rot=(0, 0, 0), verts=24, bevel=0.0, parent=None, r2=None):
    """Silindr (r2 verilibsə — kəsik konus). Ox: Z (rot ilə dəyişdir)."""
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=loc, rotation=rot)
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r, radius2=r2, depth=depth, location=loc, rotation=rot)
    return _finish(bpy.context.object, name, mat, parent, bevel)


def sphere(name, r, loc, mat, scale=(1, 1, 1), parent=None, segs=24):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segs, ring_count=segs // 2, radius=r, location=loc)
    o = bpy.context.object
    o.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return _finish(o, name, mat, parent, 0)


def empty(name, loc=(0, 0, 0), parent=None, rot=(0, 0, 0)):
    o = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = rot
    if parent:
        o.parent = parent
    return o


def descendants(o):
    out = []
    for c in o.children:
        out.append(c)
        out.extend(descendants(c))
    return out


# --- Tez-tez lazım olan hissələr ---


def tracks(prefix, L, W, M, parent, h=0.13, wheels=5, tw=0.14):
    """İki tırtıl, təkərlər və yan ekran. W — tırtılların xarici eni."""
    for side in (-1, 1):
        y = side * (W / 2 - tw / 2)
        box(f'{prefix}track{side}', (L, tw, h), (0, y, h / 2 + 0.01), M['track'], 0.03, parent=parent)
        for i in range(wheels):
            x = -L / 2 + 0.1 + i * (L - 0.2) / (wheels - 1)
            cyl(f'{prefix}wheel{side}{i}', h * 0.42, 0.02, (x, y + side * (tw / 2 + 0.001), h / 2 + 0.01), M['wheel'],
                rot=(math.pi / 2, 0, 0), verts=16, parent=parent)
        box(f'{prefix}skirt{side}', (L * 0.92, 0.03, 0.07), (0.01, side * (W / 2 + 0.005), h + 0.02), M['hull'], 0.01, parent=parent)
        box(f'{prefix}stripe{side}', (L * 0.5, 0.032, 0.02), (-0.06, side * (W / 2 + 0.006), h + 0.025), M['team'], 0, parent=parent)


def wheels(prefix, xs, W, r, M, parent, width=0.07):
    for side in (-1, 1):
        for i, x in enumerate(xs):
            cyl(f'{prefix}tire{side}{i}', r, width, (x, side * (W / 2 - width / 2), r), M['tire'], rot=(math.pi / 2, 0, 0),
                verts=20, bevel=0.01, parent=parent)
            cyl(f'{prefix}hub{side}{i}', r * 0.55, width + 0.004, (x, side * (W / 2 - width / 2), r), M['wheel'],
                rot=(math.pi / 2, 0, 0), verts=12, parent=parent)


def flag(name, loc, M, parent, h=0.35):
    cyl(name + '_pole', 0.008, h, (loc[0], loc[1], loc[2] + h / 2), M['steel'], verts=8, parent=parent)
    box(name + '_cloth', (0.004, 0.14, 0.08), (loc[0], loc[1] - 0.07, loc[2] + h - 0.05), M['team'], 0, parent=parent)


def limb(name, a, b, th, mat, parent=None):
    """Iki nöqtə arasında qalınlığı th olan qutu (qol, ayaq)."""
    a, b = Vector(a), Vector(b)
    d = b - a
    bpy.ops.mesh.primitive_cube_add(size=1, location=(a + b) / 2)
    o = bpy.context.object
    o.scale = (d.length + th * 0.6, th, th)
    o.rotation_euler = d.to_track_quat('X', 'Z').to_euler()
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    m = o.modifiers.new('bevel', 'BEVEL')
    m.width = th * 0.3
    m.segments = 2
    return _finish(o, name, mat, parent, 0)


def wedge(name, length, width, height, loc, mat, parent=None):
    """Gəminin burnu: X istiqamətində sivrilən üçbucaq prizma (arxası loc-da)."""
    import bmesh

    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    w2, h = width / 2, height
    vs = [bm.verts.new(v) for v in [(0, -w2, 0), (0, w2, 0), (length, 0, 0), (0, -w2, h), (0, w2, h), (length * 1.1, 0, h)]]
    for f in [(0, 2, 1), (3, 4, 5), (0, 1, 4, 3), (1, 2, 5, 4), (2, 0, 3, 5)]:
        bm.faces.new([vs[i] for i in f])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    o.location = loc
    o.data.materials.append(mat)
    if parent:
        o.parent = parent
    return o
