"""Bölmə modelləri (piyada, texnika, gəmilər, dron).

Hər qurucu funksiya {'groups': {qrup: pivot}, ...} qaytarır. Qrup pivotu dünyanın (0, 0, 0) nöqtəsindədir və
render zamanı istiqamət üçün fırlanır. İrəli = +X. Qüllə qrupları ayrıca qatdır: oyunda u.ta ilə çəkilir;
qüllə gövdənin mərkəzində deyilsə, onun yeri modelin `offset`-indədir (xana ilə, gövdəyə görə).
"""
import math

from kit import box, cyl, empty, limb, palette, sphere, tracks, wedge, wheels

PI = math.pi

# --------------------------------------------------------------------------- piyada


def soldier(fac, kind):
    M = palette(fac)
    root = empty('body')
    scale = empty('scale', parent=root)
    scale.scale = (1.15, 1.25, 1.15)  # oyunda kiçik görünür: bir az iri və enli
    hips = empty('hips', (0, 0, 0.215), scale)
    box('pelvis', (0.07, 0.11, 0.05), (0, 0, 0), M['uniform_dark'], 0.01, parent=hips)
    rig = {'groups': {'body': root}, 'hips': hips, 'hip': {}, 'knee': {}, 'flash': []}
    for side in (-1, 1):
        hip = empty(f'hip{side}', (0, side * 0.033, -0.015), hips)
        box(f'thigh{side}', (0.05, 0.046, 0.105), (0, 0, -0.05), M['uniform'], 0.012, parent=hip)
        knee = empty(f'knee{side}', (0, 0, -0.1), hip)
        box(f'shin{side}', (0.044, 0.04, 0.09), (0, 0, -0.045), M['uniform'], 0.01, parent=knee)
        box(f'boot{side}', (0.075, 0.046, 0.032), (0.012, 0, -0.086), M['boot'], 0.008, parent=knee)
        rig['hip'][side], rig['knee'][side] = hip, knee
    torso = empty('torso', (0, 0, 0.02), hips)
    rig['torso'] = torso
    box('chest', (0.075, 0.115, 0.12), (0, 0, 0.06), M['uniform'], 0.015, parent=torso)
    box('vest', (0.088, 0.122, 0.085), (0.004, 0, 0.055), M['vest'], 0.015, parent=torso)
    box('belt', (0.09, 0.124, 0.015), (0.004, 0, 0.012), M['uniform_dark'], 0.004, parent=torso)
    box('pack', (0.045, 0.09, 0.085), (-0.062, 0, 0.065), M['uniform_dark'], 0.012, parent=torso)
    sphere('head', 0.036, (0.004, 0, 0.158), M['skin'], parent=torso)
    if kind == 'sniper':
        # Kamuflyaj başlıq (ghillie)
        sphere('hood', 0.046, (-0.004, 0, 0.165), M['uniform_dark'], (1.05, 1, 0.82), parent=torso)
        for i, (x, y) in enumerate([(-0.04, 0.04), (-0.05, -0.03), (-0.03, 0.0)]):
            sphere(f'tuft{i}', 0.025, (x, y, 0.12), M['uniform'], (1, 1, 0.7), parent=torso)
    else:
        sphere('helmet', 0.046, (-0.004, 0, 0.172), M['uniform_dark'], (1.05, 1, 0.72), parent=torso)
        box('helmet_band', (0.074, 0.088, 0.012), (-0.004, 0, 0.158), M['team'], 0.004, parent=torso)
    # Silah (+X istiqamətində) və onu tutan qollar
    wpn = empty('weapon', (0.03, -0.03, 0.085), torso)
    rig['weapon'] = wpn
    if kind == 'rocket':
        wpn.location = (0.0, -0.05, 0.13)
        cyl('tube', 0.026, 0.26, (0.02, 0, 0), M['hull'], rot=(0, PI / 2, 0), verts=16, parent=wpn)
        cyl('tube_band', 0.028, 0.03, (0.06, 0, 0), M['team'], rot=(0, PI / 2, 0), verts=16, parent=wpn)
        cyl('warhead', 0.03, 0.06, (0.17, 0, 0), M['dark'], rot=(0, PI / 2, 0), verts=16, parent=wpn, r2=0.006)
        box('grip', (0.03, 0.015, 0.04), (0.03, 0, -0.035), M['dark'], 0.004, parent=wpn)
        hands = [(0.03, -0.05, 0.095), (0.09, -0.04, 0.1)]
        rig['flash'] += [
            cyl('flash', 0.05, 0.12, (0.26, 0, 0), M['muzzle'], rot=(0, PI / 2, 0), verts=12, parent=wpn, r2=0.0),
            cyl('backblast', 0.035, 0.1, (-0.16, 0, 0), M['muzzle'], rot=(0, -PI / 2, 0), verts=12, parent=wpn, r2=0.0),
        ]
    else:
        L = 0.26 if kind == 'sniper' else 0.17
        box('stock', (0.06, 0.016, 0.03), (-0.01, 0, -0.004), M['dark'], 0.004, parent=wpn)
        box('receiver', (0.08, 0.018, 0.026), (0.05, 0, 0), M['dark'], 0.004, parent=wpn)
        box('mag', (0.018, 0.014, 0.035), (0.055, 0, -0.025), M['dark'], 0.003, parent=wpn)
        cyl('barrel', 0.006, L - 0.08, (0.08 + (L - 0.08) / 2, 0, 0.004), M['steel'], rot=(0, PI / 2, 0), verts=8, parent=wpn)
        if kind == 'sniper':
            cyl('scope', 0.011, 0.07, (0.05, 0, 0.024), M['dark'], rot=(0, PI / 2, 0), verts=12, parent=wpn)
        hands = [(0.05, -0.035, 0.075), (0.115, -0.025, 0.085)]
        rig['flash'].append(cyl('flash', 0.025, 0.07, (L + 0.04, 0, 0.004), M['muzzle'], rot=(0, PI / 2, 0), verts=10, parent=wpn, r2=0.0))
    # Qollar: çiyindən dirsəyə, dirsəkdən silahdakı ələ
    sh_r, sh_l = (0.0, -0.068, 0.11), (0.0, 0.068, 0.11)
    el_r, el_l = (0.0, -0.08, 0.055), (0.05, 0.065, 0.06)
    limb('uarm_r', sh_r, el_r, 0.036, M['uniform'], torso)
    limb('farm_r', el_r, hands[0], 0.032, M['uniform'], torso)
    limb('uarm_l', sh_l, el_l, 0.036, M['uniform'], torso)
    limb('farm_l', el_l, hands[1], 0.032, M['uniform'], torso)
    for i, h in enumerate(hands):
        sphere(f'hand{i}', 0.017, h, M['skin'], parent=torso, segs=12)
    return rig


def pose_soldier(rig, walk=None, fire=None):
    hips, torso = rig['hips'], rig['torso']
    hips.location.z = 0.215
    torso.rotation_euler = (0, 0, 0)
    for side in (-1, 1):
        rig['hip'][side].rotation_euler = (0, 0, 0)
        rig['knee'][side].rotation_euler = (0, 0, 0)
    for f in rig['flash']:
        f.hide_render = True
    rig['weapon'].location.x = rig.setdefault('wx', rig['weapon'].location.x)
    if walk is not None:
        p = walk * 2 * PI
        for side in (-1, 1):
            ph = p if side < 0 else p + PI
            rig['hip'][side].rotation_euler.y = 0.55 * math.sin(ph)  # müsbət = ayaq arxaya
            rig['knee'][side].rotation_euler.y = 0.15 + 0.75 * max(0.0, math.cos(ph))
        hips.location.z = 0.21 - 0.01 * abs(math.sin(p))
        torso.rotation_euler.y = 0.12  # irəli əyilir
    elif fire is not None:
        rig['hip'][-1].rotation_euler.y = 0.3
        rig['hip'][1].rotation_euler.y = -0.25
        rig['knee'][-1].rotation_euler.y = 0.2
        if fire == 0:
            for f in rig['flash']:
                f.hide_render = False
            rig['weapon'].location.x = rig['wx'] - 0.012
    else:
        rig['hip'][-1].rotation_euler.y = 0.08
        rig['hip'][1].rotation_euler.y = -0.08


def infantry(kind):
    return {
        'kind': 'unit',
        'frame': 112,
        'build': lambda fac: soldier(fac, kind),
        'layers': [
            {'name': 'idle', 'group': 'body', 'dirs': 16, 'pose': lambda r, f, n: pose_soldier(r)},
            {'name': 'walk', 'group': 'body', 'dirs': 16, 'frames': 8, 'fps': 12, 'pose': lambda r, f, n: pose_soldier(r, walk=f / n)},
            {'name': 'fire', 'group': 'body', 'dirs': 16, 'frames': 2, 'fps': 14, 'pose': lambda r, f, n: pose_soldier(r, fire=f)},
        ],
    }


# --------------------------------------------------------------------------- texnika


def tank(fac):
    M = palette(fac)
    body, tur = empty('body'), empty('turret')
    L, W = 0.86, 0.56
    tracks('', L, W, M, body)
    box('hull_low', (L * 0.94, W - 0.12, 0.1), (0, 0, 0.17), M['hull'], 0.025, parent=body)
    box('hull_top', (L * 0.72, W - 0.08, 0.07), (-0.04, 0, 0.245), M['hull'], 0.025, parent=body)
    box('glacis', (0.16, W - 0.1, 0.06), (L * 0.36, 0, 0.215), M['hull'], 0.02, rot=(0, math.radians(-25), 0), parent=body)
    box('engine', (0.2, W - 0.2, 0.03), (-L * 0.36, 0, 0.29), M['hull_dark'], 0.01, parent=body)
    for side in (-1, 1):
        box(f'lamp{side}', (0.02, 0.04, 0.025), (L * 0.46, side * 0.18, 0.2), M['light'], 0, parent=body)
    box('turret_b', (0.36, 0.34, 0.12), (-0.02, 0, 0.34), M['hull'], 0.035, parent=tur)
    box('turret_front', (0.1, 0.3, 0.1), (0.18, 0, 0.33), M['hull'], 0.03, rot=(0, math.radians(-15), 0), parent=tur)
    box('turret_plate', (0.22, 0.2, 0.012), (-0.04, 0, 0.405), M['team'], 0.004, parent=tur)
    cyl('hatch', 0.045, 0.03, (-0.08, 0.08, 0.415), M['hull_dark'], verts=16, bevel=0.005, parent=tur)
    cyl('barrel', 0.022, 0.46, (0.44, 0, 0.34), M['steel'], rot=(0, PI / 2, 0), verts=16, parent=tur)
    cyl('mantlet', 0.045, 0.08, (0.24, 0, 0.34), M['hull_dark'], rot=(0, PI / 2, 0), verts=16, parent=tur)
    cyl('muzzle_b', 0.032, 0.06, (0.66, 0, 0.34), M['steel'], rot=(0, PI / 2, 0), verts=16, parent=tur)
    cyl('antenna', 0.004, 0.22, (-0.16, -0.1, 0.5), M['hull_dark'], verts=6, parent=tur)
    return {'groups': {'body': body, 'turret': tur}}


def flame(fac):
    M = palette(fac)
    body, tur = empty('body'), empty('turret')
    L, W = 0.82, 0.54
    tracks('', L, W, M, body)
    box('hull_low', (L * 0.94, W - 0.12, 0.1), (0, 0, 0.17), M['hull'], 0.025, parent=body)
    box('glacis', (0.18, W - 0.1, 0.06), (L * 0.34, 0, 0.215), M['hull'], 0.02, rot=(0, math.radians(-25), 0), parent=body)
    box('deck', (0.42, W - 0.1, 0.05), (-0.08, 0, 0.24), M['hull'], 0.02, parent=body)
    for side in (-1, 1):  # yanacaq çənləri arxada
        cyl(f'fuel{side}', 0.06, 0.26, (-0.28, side * 0.12, 0.31), M['hazard'], rot=(PI / 2, 0, PI / 2), verts=20, bevel=0.01, parent=body)
        box(f'fuel_band{side}', (0.03, 0.27, 0.125), (-0.28 + side * 0.06, 0, 0.31), M['dark'], 0.01, parent=body)
    box('turret_b', (0.26, 0.28, 0.1), (0.0, 0, 0.32), M['hull'], 0.04, parent=tur)
    box('turret_plate', (0.14, 0.16, 0.012), (-0.02, 0, 0.375), M['team'], 0.004, parent=tur)
    cyl('nozzle', 0.03, 0.22, (0.24, 0, 0.32), M['steel'], rot=(0, PI / 2, 0), verts=16, parent=tur)
    cyl('nozzle_tip', 0.042, 0.05, (0.36, 0, 0.32), M['dark'], rot=(0, PI / 2, 0), verts=16, parent=tur)
    sphere('pilot', 0.014, (0.39, 0, 0.32), M['flame'], parent=tur, segs=10)
    cyl('hose', 0.012, 0.2, (0.06, -0.12, 0.29), M['dark'], rot=(0, PI / 2, 0), verts=8, parent=tur)
    return {'groups': {'body': body, 'turret': tur}}


ARTY_OFF = -0.12


def arty(fac):
    M = palette(fac)
    body, tur = empty('body'), empty('turret')
    L, W = 0.98, 0.6
    tracks('', L, W, M, body, wheels=6)
    box('hull_low', (L * 0.95, W - 0.12, 0.1), (0, 0, 0.17), M['hull'], 0.025, parent=body)
    box('cab', (0.22, W - 0.14, 0.1), (0.3, 0, 0.26), M['hull'], 0.025, parent=body)
    box('cab_glass', (0.01, W - 0.22, 0.04), (0.41, 0, 0.27), M['glass'], 0, parent=body)
    box('spade', (0.05, W - 0.1, 0.06), (-L / 2 - 0.01, 0, 0.12), M['hull_dark'], 0.01, rot=(0, 0.4, 0), parent=body)
    # Qüllə: arxada (ARTY_OFF), açıq üstlü, uzun lülə yuxarı qalxıb
    box('gun_house', (0.34, 0.36, 0.13), (0, 0, 0.32), M['hull'], 0.03, parent=tur)
    box('gun_plate', (0.2, 0.22, 0.012), (-0.05, 0, 0.39), M['team'], 0.004, parent=tur)
    el = math.radians(14)
    cyl('barrel', 0.026, 0.7, (0.12 + 0.35 * math.cos(el), 0, 0.36 + 0.35 * math.sin(el)), M['steel'], rot=(0, PI / 2 - el, 0), verts=16, parent=tur)
    cyl('brake', 0.038, 0.07, (0.12 + 0.7 * math.cos(el), 0, 0.36 + 0.7 * math.sin(el)), M['dark'], rot=(0, PI / 2 - el, 0), verts=12, parent=tur)
    cyl('recoil', 0.04, 0.16, (0.15, 0, 0.37), M['hull_dark'], rot=(0, PI / 2 - el, 0), verts=12, parent=tur)
    return {'groups': {'body': body, 'turret': tur}}


def scout(fac):
    M = palette(fac)
    body = empty('body')
    W = 0.38
    wheels('', (0.19, -0.19), W, 0.075, M, body, width=0.065)
    box('chassis', (0.6, W - 0.1, 0.08), (0, 0, 0.13), M['hull'], 0.02, parent=body)
    box('hood', (0.2, W - 0.08, 0.05), (0.19, 0, 0.19), M['hull'], 0.02, parent=body)
    box('hood_stripe', (0.2, 0.06, 0.006), (0.19, 0, 0.217), M['team'], 0, parent=body)
    box('tub', (0.3, W - 0.06, 0.07), (-0.1, 0, 0.2), M['hull'], 0.02, parent=body)
    for side in (-1, 1):
        box(f'fender{side}', (0.18, 0.06, 0.02), (0.19, side * (W / 2 - 0.01), 0.17), M['hull_dark'], 0.008, parent=body)
        box(f'fenderb{side}', (0.18, 0.06, 0.02), (-0.19, side * (W / 2 - 0.01), 0.17), M['hull_dark'], 0.008, parent=body)
        box(f'head{side}', (0.01, 0.035, 0.02), (0.3, side * 0.11, 0.17), M['light'], 0, parent=body)
    box('windshield', (0.015, W - 0.1, 0.07), (0.08, 0, 0.27), M['glass'], 0.004, rot=(0, -0.3, 0), parent=body)
    for side in (-1, 1):
        limb(f'rollbar{side}', (-0.12, side * 0.13, 0.23), (-0.08, side * 0.13, 0.34), 0.016, M['dark'], body)
    limb('rollbar_top', (-0.08, -0.13, 0.34), (-0.08, 0.13, 0.34), 0.016, M['dark'], body)
    box('mg', (0.1, 0.025, 0.03), (-0.02, 0, 0.37), M['dark'], 0.004, parent=body)
    cyl('mg_barrel', 0.007, 0.12, (0.09, 0, 0.372), M['steel'], rot=(0, PI / 2, 0), verts=8, parent=body)
    cyl('spare', 0.06, 0.04, (-0.32, 0, 0.2), M['tire'], rot=(0, PI / 2, 0), verts=16, parent=body)
    return {'groups': {'body': body}}


def harv(fac):
    M = palette(fac)
    body = empty('body')
    W = 0.52
    wheels('', (0.33, 0.0, -0.2, -0.33), W, 0.085, M, body, width=0.08)
    box('frame', (0.95, W - 0.14, 0.06), (0, 0, 0.13), M['hull_dark'], 0.015, parent=body)
    box('cab', (0.24, W - 0.08, 0.2), (0.34, 0, 0.27), M['hull'], 0.03, parent=body)
    box('cab_glass', (0.012, W - 0.16, 0.07), (0.461, 0, 0.32), M['glass'], 0, parent=body)
    for side in (-1, 1):
        box(f'side_glass{side}', (0.1, 0.01, 0.06), (0.36, side * (W / 2 - 0.035), 0.32), M['glass'], 0, parent=body)
    box('cab_roof', (0.2, W - 0.1, 0.012), (0.33, 0, 0.375), M['team'], 0.004, parent=body)
    box('bumper', (0.04, W - 0.06, 0.05), (0.47, 0, 0.17), M['hazard'], 0.01, parent=body)
    # Neft çəni
    cyl('tank', 0.17, 0.6, (-0.12, 0, 0.32), M['hull'], rot=(0, PI / 2, 0), verts=32, bevel=0.02, parent=body)
    for i, x in enumerate((-0.32, 0.08)):
        cyl(f'band{i}', 0.175, 0.04, (x, 0, 0.32), M['team'], rot=(0, PI / 2, 0), verts=32, parent=body)
    cyl('cap', 0.05, 0.04, (-0.12, 0, 0.5), M['steel'], verts=16, parent=body)
    box('ladder', (0.012, 0.06, 0.2), (-0.43, 0, 0.3), M['dark'], 0.003, parent=body)
    limb('pump_arm', (-0.4, 0.15, 0.25), (-0.52, 0.15, 0.1), 0.03, M['hazard'], body)
    return {'groups': {'body': body}}


def mcv(fac):
    M = palette(fac)
    body = empty('body')
    W = 0.62
    wheels('', (0.42, 0.24, -0.16, -0.34), W, 0.095, M, body, width=0.09)
    box('frame', (1.15, W - 0.16, 0.07), (0, 0, 0.15), M['hull_dark'], 0.015, parent=body)
    box('cab', (0.26, W - 0.08, 0.22), (0.44, 0, 0.3), M['hull'], 0.035, parent=body)
    box('cab_glass', (0.012, W - 0.18, 0.08), (0.571, 0, 0.35), M['glass'], 0, parent=body)
    box('bumper', (0.04, W - 0.06, 0.05), (0.58, 0, 0.19), M['hazard'], 0.01, parent=body)
    # Qatlanmış qərargah modulu
    box('module', (0.72, W - 0.04, 0.24), (-0.18, 0, 0.32), M['hull'], 0.03, parent=body)
    box('module_top', (0.6, W - 0.14, 0.05), (-0.2, 0, 0.465), M['wall'], 0.02, parent=body)
    for side in (-1, 1):
        box(f'panel{side}', (0.5, 0.012, 0.08), (-0.18, side * (W / 2 - 0.015), 0.33), M['team'], 0.004, parent=body)
        for i in range(4):
            box(f'vent{side}{i}', (0.06, 0.014, 0.025), (-0.42 + i * 0.12, side * (W / 2 - 0.013), 0.41), M['dark'], 0, parent=body)
    cyl('radar_post', 0.012, 0.12, (-0.35, 0.1, 0.55), M['steel'], verts=8, parent=body)
    cyl('radar', 0.08, 0.02, (-0.35, 0.1, 0.62), M['white'], rot=(0.5, 0, 0.8), verts=24, parent=body, r2=0.03)
    cyl('antenna', 0.004, 0.3, (-0.1, -0.2, 0.62), M['dark'], verts=6, parent=body)
    sphere('beacon', 0.02, (0.4, 0.15, 0.43), M['glow'], parent=body, segs=10)
    return {'groups': {'body': body}}


DRONE_Z = 0.55


def drone(fac):
    M = palette(fac)
    body = empty('body')
    z = DRONE_Z
    sphere('pod', 0.11, (0, 0, z), M['hull'], (1.5, 1, 0.55), parent=body)
    sphere('canopy', 0.06, (0.08, 0, z + 0.03), M['glass'], (1.3, 1, 0.6), parent=body)
    box('stripe', (0.1, 0.16, 0.01), (-0.06, 0, z + 0.055), M['team'], 0.003, parent=body)
    for i in range(4):
        a = PI / 4 + i * PI / 2
        x, y = math.cos(a) * 0.24, math.sin(a) * 0.24
        limb(f'arm{i}', (0, 0, z), (x, y, z + 0.02), 0.03, M['hull_dark'], body)
        cyl(f'motor{i}', 0.03, 0.05, (x, y, z + 0.03), M['dark'], verts=12, parent=body)
        cyl(f'rotor{i}', 0.12, 0.004, (x, y, z + 0.06), M['rotor'], verts=32, parent=body)
        sphere(f'led{i}', 0.012, (x, y, z - 0.005), M['glow'], parent=body, segs=8)
    box('gun', (0.12, 0.03, 0.03), (0.08, 0, z - 0.07), M['dark'], 0.006, parent=body)
    cyl('gun_barrel', 0.008, 0.1, (0.18, 0, z - 0.07), M['steel'], rot=(0, PI / 2, 0), verts=8, parent=body)
    return {'groups': {'body': body}}


def gunboat(fac):
    M = palette(fac)
    body = empty('body')
    W = 0.3
    box('hull_b', (0.55, W, 0.1), (-0.1, 0, 0.05), M['hull'], 0.02, parent=body)
    wedge('bow', 0.26, W, 0.1, (0.175, 0, 0.0), M['hull'], body)
    box('waterline', (0.56, W + 0.01, 0.025), (-0.1, 0, 0.012), M['team_dark'], 0.006, parent=body)
    box('deck', (0.6, W - 0.04, 0.012), (-0.05, 0, 0.105), M['wall'], 0.004, parent=body)
    box('cabin', (0.18, W - 0.1, 0.09), (-0.12, 0, 0.155), M['hull'], 0.02, parent=body)
    box('cabin_glass', (0.012, W - 0.14, 0.04), (-0.03, 0, 0.17), M['glass'], 0, parent=body)
    box('cabin_roof', (0.14, W - 0.12, 0.01), (-0.13, 0, 0.205), M['team'], 0.003, parent=body)
    cyl('mast', 0.007, 0.16, (-0.16, 0, 0.28), M['dark'], verts=6, parent=body)
    box('mg_base', (0.05, 0.05, 0.05), (0.17, 0, 0.13), M['hull_dark'], 0.01, parent=body)
    box('mg', (0.09, 0.025, 0.028), (0.2, 0, 0.165), M['dark'], 0.004, parent=body)
    cyl('mg_barrel', 0.007, 0.12, (0.3, 0, 0.167), M['steel'], rot=(0, PI / 2, 0), verts=8, parent=body)
    box('engine', (0.08, 0.12, 0.06), (-0.4, 0, 0.12), M['dark'], 0.01, parent=body)
    return {'groups': {'body': body}}


FRIGATE_OFF = 0.3


def frigate(fac):
    M = palette(fac)
    body, tur = empty('body'), empty('turret')
    W = 0.42
    box('hull_b', (0.9, W, 0.13), (-0.2, 0, 0.065), M['hull'], 0.025, parent=body)
    wedge('bow', 0.4, W, 0.13, (0.25, 0, 0.0), M['hull'], body)
    box('waterline', (0.92, W + 0.01, 0.03), (-0.2, 0, 0.015), M['team_dark'], 0.006, parent=body)
    box('deck', (1.05, W - 0.05, 0.012), (-0.08, 0, 0.135), M['wall'], 0.004, parent=body)
    box('super1', (0.36, W - 0.12, 0.12), (-0.25, 0, 0.2), M['hull'], 0.02, parent=body)
    box('bridge', (0.16, W - 0.16, 0.08), (-0.16, 0, 0.3), M['hull'], 0.02, parent=body)
    box('bridge_glass', (0.012, W - 0.2, 0.035), (-0.075, 0, 0.31), M['glass'], 0, parent=body)
    box('bridge_roof', (0.12, W - 0.18, 0.01), (-0.17, 0, 0.345), M['team'], 0.003, parent=body)
    cyl('funnel', 0.05, 0.12, (-0.36, 0, 0.32), M['hull_dark'], verts=16, parent=body, r2=0.04)
    cyl('mast', 0.01, 0.3, (-0.22, 0, 0.48), M['dark'], verts=8, parent=body)
    box('yard', (0.012, 0.16, 0.01), (-0.22, 0, 0.56), M['dark'], 0, parent=body)
    cyl('radar', 0.05, 0.015, (-0.22, 0, 0.64), M['white'], rot=(0.3, 0, 0), verts=16, parent=body)
    box('turret_ring', (0.12, 0.12, 0.03), (FRIGATE_OFF, 0, 0.15), M['hull_dark'], 0.01, parent=body)
    for side in (-1, 1):
        box(f'boat{side}', (0.14, 0.05, 0.04), (-0.32, side * (W / 2 - 0.02), 0.2), M['white'], 0.012, parent=body)
    # Qüllə (oyunda gövdənin FRIGATE_OFF qədər qabağında)
    box('gun_house', (0.16, 0.15, 0.08), (0, 0, 0.2), M['hull'], 0.035, parent=tur)
    box('gun_plate', (0.08, 0.1, 0.01), (-0.02, 0, 0.245), M['team'], 0.003, parent=tur)
    cyl('barrel', 0.014, 0.24, (0.18, 0, 0.21), M['steel'], rot=(0, PI / 2, 0), verts=12, parent=tur)
    return {'groups': {'body': body, 'turret': tur}}


def vehicle(build, frame, turret=False, offset=None, shadow=True):
    layers = [{'name': 'body', 'dirs': 16}]
    if turret:
        t = {'name': 'turret', 'dirs': 16, 'shadow': False}
        if offset:
            t['offset'] = offset
        layers.append(t)
    return {'kind': 'unit', 'frame': frame, 'build': build, 'layers': layers, 'shadow': shadow}


UNITS = {
    'rifle': infantry('rifle'),
    'rocket': infantry('rocket'),
    'sniper': infantry('sniper'),
    'tank': vehicle(tank, 192, turret=True),
    'flame': vehicle(flame, 192, turret=True),
    'arty': vehicle(arty, 224, turret=True, offset=[ARTY_OFF, 0]),
    'scout': vehicle(scout, 160),
    'harv': vehicle(harv, 224),
    'mcv': vehicle(mcv, 256),
    'drone': {**vehicle(drone, 192), 'shift': 0.12},
    'gunboat': vehicle(gunboat, 176, shadow=False),
    'frigate': vehicle(frigate, 256, turret=True, offset=[FRIGATE_OFF, 0], shadow=False),
}
