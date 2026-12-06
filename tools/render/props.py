"""Xəritə bəzəkləri: qayalar, ağaclar, şam ağacları, evlər, kollar, köhnə neft nasosları.

Hər model bir neçə variantdır: 'base' qatının kadrları = variantlar (oyun xananın heş-indən seçir).
Fraksiyaya aid deyil (factions = ['neutral']). Lövbər = xananın mərkəzi.
"""
import math
import random

import bmesh
import bpy

from kit import box, cyl, empty, limb, lin, material, palette

PI = math.pi


def lumpy(name, r, loc, mat, scale, seed, parent, amp=0.25, subdiv=2):
    """Nahamar kürə (qaya, ağac tacı): ikosfera, təpələri toxumlu təsadüfi sürüşdürülür, kəskin üzlər."""
    rnd = random.Random(seed)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=subdiv, radius=r, location=(0, 0, 0))
    o = bpy.context.object
    bm = bmesh.new()
    bm.from_mesh(o.data)
    for v in bm.verts:
        k = 1 + (rnd.random() - 0.5) * 2 * amp
        v.co = v.co * k
    bm.to_mesh(o.data)
    bm.free()
    o.scale = scale
    o.location = loc
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    o.name = name
    o.data.materials.append(mat)
    o.parent = parent
    return o


def variants(n, make):
    """n variant qurur; hər biri öz pivotundadır. pose yalnız kadr nömrəsindəki variantı göstərir."""
    base = empty('base')
    vs = []
    for i in range(n):
        v = empty(f'v{i}', parent=base)
        make(i, v)
        vs.append(v)
    return {'groups': {'base': base}, 'variants': vs}


def show_variant(rig, f, n):
    for i, v in enumerate(rig['variants']):
        stack = [v]
        while stack:
            o = stack.pop()
            if o.type == 'MESH':
                o.hide_render = i != f
            stack.extend(o.children)


# ---------------------------------------------------------------------------


def rocks(fac):
    rock = material('rock', lin('#7d7263'), 0.9)
    rock2 = material('rock2', lin('#958a78'), 0.9)

    def make(i, p):
        rnd = random.Random(100 + i)
        n = 1 + i % 3
        for k in range(n):
            s = (0.42 if k == 0 else 0.24) * (0.85 + rnd.random() * 0.3)
            x, y = (0, 0) if k == 0 else (rnd.uniform(-0.25, 0.25), rnd.uniform(-0.25, 0.25))
            lumpy(f'rock{i}{k}', s, (x, y, s * 0.35), rock if k % 2 == 0 else rock2,
                  (1.1, 0.9 + rnd.random() * 0.3, 0.55 + rnd.random() * 0.35), 1000 + i * 10 + k, p, amp=0.3, subdiv=1)

    return variants(6, make)


def trees(fac):
    trunk = material('trunk', lin('#5a4430'), 0.9)
    leaves = [material(f'leaf{k}', c, 0.85) for k, c in enumerate([lin('#3f5a26'), lin('#4c6a2c'), lin('#365020')])]

    def make(i, p):
        rnd = random.Random(200 + i)
        h = 0.22 + rnd.random() * 0.1
        cyl(f'trunk{i}', 0.045, h + 0.1, (0, 0, (h + 0.1) / 2), trunk, verts=8, parent=p, r2=0.03)
        for k in range(5 + i % 3):
            a = rnd.random() * 2 * PI
            d = 0 if k == 0 else rnd.uniform(0.12, 0.22)
            s = (0.3 if k == 0 else 0.2) * (0.85 + rnd.random() * 0.3)
            lumpy(f'crown{i}{k}', s, (math.cos(a) * d, math.sin(a) * d, h + 0.2 + rnd.uniform(-0.08, 0.12)), leaves[k % 3],
                  (1, 1, 0.85), 2000 + i * 10 + k, p, amp=0.22, subdiv=2)

    return variants(5, make)


def pines(fac):
    trunk = material('trunk', lin('#4a3828'), 0.9)
    needle = material('needle', lin('#24402c'), 0.85)
    needle2 = material('needle2', lin('#2d4d34'), 0.85)
    snow = material('snow', (0.85, 0.88, 0.92), 0.6)

    def make(i, p):
        rnd = random.Random(300 + i)
        H = 0.9 + rnd.random() * 0.35
        cyl(f'trunk{i}', 0.035, 0.2, (0, 0, 0.1), trunk, verts=8, parent=p)
        for k in range(3):
            z = 0.15 + k * H * 0.25
            r = 0.3 * (1 - k * 0.27)
            cyl(f'tier{i}{k}', r, H * 0.38, (0, 0, z + H * 0.19), needle if k % 2 == 0 else needle2, verts=9, parent=p, r2=0.0)
            cyl(f'snow{i}{k}', r * 0.55, H * 0.14, (0, 0, z + H * 0.31), snow, verts=9, parent=p, r2=0.0)

    return variants(4, make)


def houses(fac):
    """Abşeron kəndi: düz damlı daş evlər (parapet), dəmir damlı, kirəmitli, dağılmış."""
    stone = material('stone', lin('#b3a68c'), 0.9)
    stone2 = material('stone2', lin('#a39176'), 0.9)
    tin = material('tin', lin('#6c7780'), 0.5, 0.4)
    tile = material('tile', lin('#8e4a34'), 0.8)
    dark = material('hdark', lin('#2e2924'), 0.8)
    flat = material('hflat', lin('#8c857a'), 0.9)  # düz dam (bitum/beton)
    glass = material('hglass', (0.12, 0.2, 0.26), 0.2, 0.2)
    wood = material('wood', lin('#5d4632'), 0.8)

    def make(i, p):
        wall = stone if i % 2 == 0 else stone2
        H = 0.42 + (i % 3) * 0.06
        if i == 4:  # dağılmış ev
            box(f'ruin_floor{i}', (0.86, 0.86, 0.04), (0, 0, 0.02), dark, 0, parent=p)
            box(f'ruin_a{i}', (0.86, 0.08, 0.3), (0, 0.39, 0.15), wall, 0.02, parent=p)
            box(f'ruin_b{i}', (0.08, 0.6, 0.22), (-0.39, 0.1, 0.11), wall, 0.02, parent=p)
            box(f'ruin_c{i}', (0.3, 0.08, 0.14), (0.25, -0.39, 0.07), wall, 0.02, parent=p)
            for k in range(5):
                box(f'rubble{i}{k}', (0.1, 0.08, 0.06), (-0.2 + k * 0.1, -0.1 + (k % 2) * 0.15, 0.06), wall, 0.02,
                    rot=(0.3 * k, 0.2, k), parent=p)
            return
        box(f'walls{i}', (0.86, 0.86, H), (0, 0, H / 2), wall, 0.015, parent=p)
        # Pəncərələr və qapı görünən tərəflərdə (+X, −Y)
        for k in range(2):
            box(f'winx{i}{k}', (0.012, 0.12, 0.12), (0.431, -0.2 + k * 0.4, H * 0.6), glass, 0, parent=p)
        box(f'winy{i}', (0.12, 0.012, 0.12), (0.2, -0.431, H * 0.6), glass, 0, parent=p)
        box(f'door{i}', (0.16, 0.012, 0.24), (-0.18, -0.431, 0.12), wood, 0, parent=p)
        if i in (0, 1):  # düz dam + parapet
            box(f'roof{i}', (0.86, 0.86, 0.02), (0, 0, H + 0.01), flat, 0, parent=p)
            for side in (-1, 1):
                box(f'parx{i}{side}', (0.86, 0.05, 0.06), (0, side * 0.405, H + 0.03), wall, 0.01, parent=p)
                box(f'pary{i}{side}', (0.05, 0.86, 0.06), (side * 0.405, 0, H + 0.03), wall, 0.01, parent=p)
            cyl(f'tank{i}', 0.07, 0.14, (-0.2, 0.2, H + 0.08), tin, verts=14, parent=p)
        elif i == 2:  # dəmir dam
            box(f'roof{i}', (0.94, 0.5, 0.03), (0, 0.21, H + 0.09), tin, 0.005, rot=(-0.4, 0, 0), parent=p)
            box(f'roof2{i}', (0.94, 0.5, 0.03), (0, -0.21, H + 0.09), tin, 0.005, rot=(0.4, 0, 0), parent=p)
            for side in (-1, 1):  # üçbucaq alınlıqlar
                cyl(f'gable{i}{side}', 0.3, 0.02, (side * 0.43, 0, H), wall, verts=3, rot=(PI / 2, PI / 2, 0), parent=p)
        else:  # kirəmit dam (dörd yamaclı)
            cyl(f'roof{i}', 0.66, 0.3, (0, 0, H + 0.15), tile, verts=4, rot=(0, 0, PI / 4), parent=p, r2=0.05)

    return variants(5, make)


def bushes(fac):
    leaves = [material(f'bush{k}', c, 0.85) for k, c in enumerate([lin('#5a6a2c'), lin('#6b7a34'), lin('#4c5c26')])]

    def make(i, p):
        rnd = random.Random(400 + i)
        for k in range(3):
            s = 0.07 + rnd.random() * 0.04
            lumpy(f'b{i}{k}', s, (rnd.uniform(-0.07, 0.07), rnd.uniform(-0.07, 0.07), s * 0.6), leaves[k], (1, 1, 0.75),
                  4000 + i * 10 + k, p, amp=0.25, subdiv=1)

    return variants(3, make)


def pumpjack(fac):
    """Tərk edilmiş neft nasosu ("mancanaq"): 4 istiqamət."""
    M = palette('neutral')
    rust = material('rust', lin('#6b4a34'), 0.8, 0.3)
    base = empty('base')
    box('skid', (0.7, 0.24, 0.04), (0, 0, 0.02), M['concrete'], 0.01, parent=base)
    for side in (-1, 1):
        limb(f'leg{side}', (-0.12, side * 0.08, 0.04), (0.0, 0, 0.42), 0.03, M['dark'], base)
        limb(f'legb{side}', (0.12, side * 0.08, 0.04), (0.0, 0, 0.42), 0.03, M['dark'], base)
    box('beam', (0.62, 0.05, 0.05), (0.02, 0, 0.45), rust, 0.01, rot=(0, -0.12, 0), parent=base)
    box('head', (0.07, 0.07, 0.18), (0.33, 0, 0.41), rust, 0.02, rot=(0, -0.12, 0), parent=base)
    box('weight', (0.1, 0.14, 0.1), (-0.28, 0, 0.22), M['dark'], 0.02, parent=base)
    limb('pitman', (-0.26, 0, 0.27), (-0.24, 0, 0.42), 0.025, M['dark'], base)
    box('motor', (0.12, 0.12, 0.1), (-0.25, 0, 0.09), M['steel'], 0.02, parent=base)
    cyl('well', 0.04, 0.1, (0.33, 0, 0.09), M['steel'], verts=12, parent=base)
    limb('rod', (0.33, 0, 0.32), (0.33, 0, 0.12), 0.01, M['steel'], base)
    return {'groups': {'base': base}}


def oilpump(fac):
    """Neft nöqtəsi (quru): işləyən nasos, ətrafında çəlləklər, sahibinin bayrağı. 8 kadr — "baş" enib-qalxır."""
    M = palette(fac)
    base = empty('base')
    cyl('pad', 0.5, 0.04, (0, 0, 0.02), M['concrete'], verts=32, parent=base)
    cyl('pad_ring', 0.46, 0.045, (0, 0, 0.022), M['team'], verts=32, parent=base)
    cyl('pad_in', 0.43, 0.05, (0, 0, 0.024), M['concrete'], verts=32, parent=base)
    box('skid', (0.62, 0.2, 0.04), (0, 0, 0.07), M['hull_dark'], 0.01, parent=base)
    for side in (-1, 1):
        limb(f'leg{side}', (-0.1, side * 0.08, 0.08), (0.0, 0, 0.44), 0.03, M['dark'], base)
        limb(f'legb{side}', (0.1, side * 0.08, 0.08), (0.0, 0, 0.44), 0.03, M['dark'], base)
    beam = empty('beam', (0.0, 0, 0.46), base)
    box('beam_b', (0.6, 0.05, 0.05), (0.02, 0, 0), M['hazard'], 0.01, parent=beam)
    box('horse', (0.07, 0.07, 0.18), (0.32, 0, -0.04), M['hazard'], 0.02, parent=beam)
    box('weight', (0.1, 0.14, 0.12), (-0.26, 0, -0.2), M['dark'], 0.02, parent=base)
    box('motor', (0.14, 0.14, 0.1), (-0.24, 0, 0.12), M['hull'], 0.02, parent=base)
    cyl('well', 0.04, 0.1, (0.32, 0, 0.12), M['steel'], verts=12, parent=base)
    rod = empty('rod_p', parent=base)
    rig = {'groups': {'base': base}, 'beam': beam, 'rod': rod}
    limb('rod', (0.32, 0, 0.36), (0.32, 0, 0.14), 0.012, M['steel'], rod)
    for k in range(7):  # çəlləklər
        a = 0.6 + k * 0.42
        cyl(f'barrel{k}', 0.045, 0.11, (math.cos(a) * 0.36, math.sin(a) * 0.36, 0.1), M['oil'] if k % 3 else M['team'],
            verts=12, parent=base)
    cyl('flag_pole', 0.008, 0.6, (-0.35, 0.3, 0.3), M['steel'], verts=8, parent=base)
    box('flag_cloth', (0.004, 0.18, 0.1), (-0.35, 0.21, 0.54), M['team'], 0, parent=base)
    return rig


def pump_pose(rig, f, n):
    a = 0.22 * math.sin(f / n * 2 * PI)
    rig['beam'].rotation_euler.y = a
    rig['rod'].location.z = -0.32 * math.sin(a)


def platform(fac):
    """Dəniz neft platforması (Neft Daşları): dayaqlar, göyərtə, buruq qülləsi, kran, məşəl, sahibinin bayrağı."""
    M = palette(fac)
    base = empty('base')
    for x in (-0.35, 0.35):
        for y in (-0.3, 0.3):
            cyl(f'leg{x}{y}', 0.045, 0.3, (x, y, 0.1), M['hazard'], verts=12, parent=base)
    box('deck', (0.95, 0.8, 0.06), (0, 0, 0.27), M['hull_dark'], 0.01, parent=base)
    box('deck_top', (0.9, 0.75, 0.012), (0, 0, 0.306), M['concrete'], 0, parent=base)
    box('deck_band', (0.96, 0.81, 0.025), (0, 0, 0.255), M['team'], 0.004, parent=base)
    # Buruq qülləsi (kəsik piramida çərçivə)
    for sx in (-1, 1):
        for sy in (-1, 1):
            limb(f'tower{sx}{sy}', (-0.15 + sx * 0.12, 0.1 + sy * 0.12, 0.31), (-0.15 + sx * 0.03, 0.1 + sy * 0.03, 1.05),
                 0.022, M['white'], base)
    for k in range(4):
        z = 0.45 + k * 0.17
        w = 0.24 - k * 0.04
        box(f'brace{k}', (w, w, 0.015), (-0.15, 0.1, z), M['white'], 0, parent=base)
    box('crown', (0.1, 0.1, 0.05), (-0.15, 0.1, 1.07), M['team'], 0.01, parent=base)
    box('house', (0.3, 0.25, 0.18), (0.25, -0.2, 0.4), M['wall'], 0.02, parent=base)
    box('house_roof', (0.32, 0.27, 0.02), (0.25, -0.2, 0.5), M['team'], 0.005, parent=base)
    box('helipad', (0.3, 0.3, 0.02), (0.27, 0.22, 0.32), M['hazard'], 0, parent=base)
    cyl('tank', 0.08, 0.22, (-0.32, -0.25, 0.42), M['steel'], verts=16, parent=base)
    limb('crane', (0.05, -0.3, 0.32), (0.45, -0.45, 0.75), 0.03, M['hazard'], base)
    limb('flare_arm', (0.4, 0.3, 0.3), (0.62, 0.45, 0.62), 0.025, M['dark'], base)
    cyl('flare', 0.05, 0.14, (0.63, 0.46, 0.7), M['flame'], verts=10, parent=base, r2=0.0)
    cyl('flag_pole', 0.008, 0.4, (-0.42, -0.35, 0.5), M['steel'], verts=8, parent=base)
    box('flag_cloth', (0.004, 0.18, 0.1), (-0.42, -0.44, 0.65), M['team'], 0, parent=base)
    return {'groups': {'base': base}}


def prop(build, frames, frame=192, dirs=1, H=1.0):
    pose = show_variant if frames > 1 else None
    L = {'name': 'base', 'dirs': dirs, 'frames': frames}
    if pose:
        L['pose'] = pose
    top = 32 + H * 80 + 24
    return {'kind': 'prop', 'frame': frame, 'shift': (top - frame / 2) / frame, 'build': build, 'layers': [L],
            'factions': ['neutral']}


PROPS = {
    'rock': prop(rocks, 6, 160, H=0.5),
    'tree': prop(trees, 5, 192, H=0.95),
    'pine': prop(pines, 4, 192, H=1.4),
    'house': prop(houses, 5, 192, H=0.75),
    'bush': prop(bushes, 3, 96, H=0.25),
    'pumpjack': prop(pumpjack, 1, 160, dirs=4, H=0.6),
    'oilpump': {**prop(oilpump, 8, 192, H=0.7), 'factions': ['neutral', 'green', 'iron']},
    'platform': {**prop(platform, 1, 224, H=1.2), 'factions': ['neutral', 'green', 'iron'], 'shadow': False},
}
PROPS['oilpump']['layers'][0].update(pose=pump_pose, fps=8)
