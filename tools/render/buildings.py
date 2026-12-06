"""Bina modelləri. Lövbər = binanın yer planının mərkəzi; plan X ∈ [−w/2, w/2], Y ∈ [−h/2, h/2] (xana).

Kamera Blender (+X, −Y) tərəfindədir: görünən üzlər +X və −Y-dir (qapılar, pəncərələr oraya).
Bina istiqamət üzrə fırlanmır (dirs = 1); yalnız qüllələr (müdafiə qülləsi, lazer) 16 istiqamətdə çəkilir.
"""
import math

from kit import box, cyl, empty, flag, limb, palette, sphere

PI = math.pi


def slab(w, h, M, parent, z=0.06):
    """Beton özül, kənarında fraksiya zolağı (görünən iki tərəfdə)."""
    box('slab', (w - 0.04, h - 0.04, z), (0, 0, z / 2), M['concrete'], 0.015, parent=parent)
    box('slab_edge_x', (0.02, h - 0.12, 0.012), (w / 2 - 0.03, 0, z + 0.001), M['team'], 0, parent=parent)
    box('slab_edge_y', (w - 0.12, 0.02, 0.012), (0, -h / 2 + 0.03, z + 0.001), M['team'], 0, parent=parent)
    return z


def windows(prefix, face, x0, x1, y, z, M, parent, n=4, size=(0.08, 0.05)):
    """Pəncərə sırası: face='x' → +X üzündə (y boyu), face='y' → −Y üzündə (x boyu)."""
    for i in range(n):
        t = x0 + (x1 - x0) * (i + 0.5) / n
        if face == 'x':
            box(f'{prefix}{i}', (0.012, size[0], size[1]), (y, t, z), M['glass'], 0, parent=parent)
        else:
            box(f'{prefix}{i}', (size[0], 0.012, size[1]), (t, y, z), M['glass'], 0, parent=parent)


def rotor(name, loc, M, parent, r=0.45, blades=3):
    """Külək turbininin pəri: müstəvisi kameraya baxır, öz X oxu ətrafında fırlanır (rig['rotors'])."""
    hub = empty(name, loc, parent, rot=(0, 0, -PI / 4))
    spin = empty(name + '_spin', parent=hub)
    sphere(name + '_hub', 0.05, (0.03, 0, 0), M['white'], (1.4, 1, 1), parent=spin, segs=12)
    for i in range(blades):
        a = i * 2 * PI / blades
        blade = empty(f'{name}_b{i}', parent=spin, rot=(a, 0, 0))
        box(f'{name}_blade{i}', (0.014, 0.075, r), (0.04, 0, r / 2 + 0.03), M['white'], 0.006, parent=blade)
        box(f'{name}_tip{i}', (0.014, 0.052, 0.06), (0.04, 0, r), M['team'], 0.004, parent=blade)
    return spin


def spin_pose(rig, f, n):
    for s in rig.get('rotors', []):
        s.rotation_euler.x = f / n * (2 * PI / 3)  # 3 pər: 120° sonra kadr təkrarlanır


# ---------------------------------------------------------------------------


def hq(fac):
    M = palette(fac)
    base = empty('base')
    z = slab(3, 3, M, base)
    # Əsas bina arxa-solda, helikopter meydançası ön-sağ küncdə
    bx, by = -0.35, 0.35
    box('block', (2.0, 2.0, 0.5), (bx, by, z + 0.25), M['wall'], 0.03, parent=base)
    box('block_band', (2.02, 2.02, 0.05), (bx, by, z + 0.42), M['team'], 0.01, parent=base)
    windows('win_x', 'x', by - 0.85, by + 0.85, bx + 1.005, z + 0.25, M, base, n=6)
    windows('win_y', 'y', bx - 0.85, bx + 0.85, by - 1.005, z + 0.25, M, base, n=6)
    box('tier', (1.3, 1.2, 0.32), (bx - 0.2, by + 0.25, z + 0.66), M['wall'], 0.03, parent=base)
    windows('twin_x', 'x', by - 0.25, by + 0.75, bx + 0.455, z + 0.68, M, base, n=4)
    windows('twin_y', 'y', bx - 0.75, bx + 0.35, by - 0.355, z + 0.68, M, base, n=4)
    box('roof', (1.34, 1.24, 0.03), (bx - 0.2, by + 0.25, z + 0.835), M['roof'], 0.01, parent=base)
    box('entrance', (0.1, 0.4, 0.22), (bx + 1.04, by - 0.3, z + 0.11), M['wall_dark'], 0.01, parent=base)
    box('door', (0.012, 0.26, 0.16), (bx + 1.095, by - 0.3, z + 0.08), M['dark'], 0, parent=base)
    # Radar və antenalar
    cyl('radar_post', 0.03, 0.2, (bx - 0.5, by + 0.5, z + 0.95), M['steel'], verts=12, parent=base)
    cyl('radar', 0.22, 0.05, (bx - 0.5, by + 0.5, z + 1.07), M['white'], rot=(0.55, 0, 0.6), verts=32, parent=base, r2=0.06)
    cyl('mast', 0.012, 0.6, (bx + 0.2, by + 0.6, z + 1.12), M['dark'], verts=8, parent=base)
    sphere('mast_light', 0.025, (bx + 0.2, by + 0.6, z + 1.43), M['glow'], parent=base, segs=10)
    for i in range(3):
        box(f'ac{i}', (0.16, 0.16, 0.08), (bx + 0.5, by + 0.6 - i * 0.25, z + 0.54), M['steel'], 0.01, parent=base)
    # Helikopter meydançası
    px, py = 0.95, -0.95
    cyl('pad', 0.44, 0.04, (px, py, z + 0.02), M['wall_dark'], verts=40, parent=base)
    cyl('pad_ring', 0.4, 0.045, (px, py, z + 0.022), M['hazard'], verts=40, parent=base)
    cyl('pad_in', 0.36, 0.05, (px, py, z + 0.024), M['wall_dark'], verts=40, parent=base)
    for dx in (-0.1, 0.1):
        box(f'h_leg{dx}', (0.05, 0.3, 0.01), (px + dx, py, z + 0.05), M['white'], 0, parent=base)
    box('h_bar', (0.2, 0.05, 0.01), (px, py, z + 0.05), M['white'], 0, parent=base)
    flag('flag', (1.3, 1.25, z), M, base, h=0.5)
    return {'groups': {'base': base}}


def power(fac):
    M = palette(fac)
    base = empty('base')
    z = slab(2, 2, M, base)
    rig = {'groups': {'base': base}, 'rotors': []}
    if fac == 'green':
        # Külək stansiyası: iki turbin + transformator
        for i, (x, y) in enumerate([(-0.45, -0.45), (0.45, 0.45)]):  # ekranda yan-yana
            cyl(f'footing{i}', 0.16, 0.06, (x, y, z + 0.03), M['wall_dark'], verts=20, parent=base)
            cyl(f'tower{i}', 0.06, 1.1, (x, y, z + 0.6), M['white'], verts=20, parent=base, r2=0.035)
            box(f'nacelle{i}', (0.16, 0.08, 0.08), (x - 0.03, y + 0.03, z + 1.17), M['white'], 0.02, rot=(0, 0, -PI / 4), parent=base)
            box(f'nband{i}', (0.05, 0.085, 0.085), (x - 0.06, y + 0.06, z + 1.17), M['team'], 0.01, rot=(0, 0, -PI / 4), parent=base)
            rig['rotors'].append(rotor(f'rotor{i}', (x + 0.06, y - 0.06, z + 1.17), M, base, r=0.42))
        box('transformer', (0.5, 0.4, 0.28), (-0.45, 0.5, z + 0.14), M['wall'], 0.02, parent=base)
        box('tr_band', (0.51, 0.41, 0.04), (-0.45, 0.5, z + 0.22), M['team'], 0.005, parent=base)
        for i in range(3):
            cyl(f'insulator{i}', 0.025, 0.12, (-0.6 + i * 0.15, 0.5, z + 0.34), M['white'], verts=10, parent=base)
        box('cabinet', (0.3, 0.25, 0.22), (0.5, -0.5, z + 0.11), M['wall'], 0.02, parent=base)
        box('cab_door', (0.012, 0.12, 0.16), (0.656, -0.5, z + 0.09), M['dark'], 0, parent=base)
    else:
        # Neft generatoru: bina, iki baca, yanacaq çəni
        box('hall', (1.2, 1.0, 0.45), (-0.2, 0.3, z + 0.225), M['wall'], 0.03, parent=base)
        box('hall_roof', (1.22, 1.02, 0.04), (-0.2, 0.3, z + 0.46), M['roof'], 0.01, parent=base)
        box('hall_band', (1.22, 1.02, 0.05), (-0.2, 0.3, z + 0.36), M['team'], 0.01, parent=base)
        windows('hwin', 'y', -0.7, 0.3, -0.205, z + 0.2, M, base, n=4)
        box('furnace', (0.012, 0.3, 0.14), (0.405, 0.3, z + 0.1), M['flame'], 0, parent=base)
        for i, y in enumerate((0.1, 0.5)):
            cyl(f'stack{i}', 0.09, 0.9, (-0.55, y, z + 0.8), M['wall_dark'], verts=20, parent=base, r2=0.07)
            cyl(f'stack_band{i}', 0.085, 0.06, (-0.55, y, z + 1.1), M['team'], verts=20, parent=base)
            cyl(f'stack_top{i}', 0.075, 0.04, (-0.55, y, z + 1.25), M['dark'], verts=20, parent=base)
        cyl('fuel', 0.28, 0.5, (0.5, -0.45, z + 0.25), M['steel'], verts=32, bevel=0.02, parent=base)
        cyl('fuel_band', 0.285, 0.06, (0.5, -0.45, z + 0.3), M['team'], verts=32, parent=base)
        sphere('fuel_dome', 0.28, (0.5, -0.45, z + 0.5), M['steel'], (1, 1, 0.3), parent=base)
        limb('pipe', (0.3, -0.3, z + 0.15), (0.4, 0.0, z + 0.15), 0.05, M['hazard'], base)
    return rig


def refinery(fac):
    M = palette(fac)
    base = empty('base')
    z = slab(3, 2, M, base)
    # Emal sütunları (arxada), saxlama çənləri, məşəl, idarə binası, toplayıcı meydançası (önədə)
    for i, (x, h) in enumerate([(-1.1, 1.2), (-0.75, 0.95)]):
        cyl(f'column{i}', 0.13, h, (x, 0.55, z + h / 2), M['steel'], verts=24, parent=base)
        for k in range(int(h / 0.3)):
            cyl(f'col_ring{i}{k}', 0.14, 0.03, (x, 0.55, z + 0.2 + k * 0.3), M['dark'], verts=24, parent=base)
        cyl(f'col_band{i}', 0.135, 0.06, (x, 0.55, z + h - 0.1), M['team'], verts=24, parent=base)
    for i, x in enumerate((-0.2, 0.35)):
        cyl(f'store{i}', 0.24, 0.32, (x, 0.5, z + 0.16), M['white'], verts=32, parent=base)
        sphere(f'store_dome{i}', 0.24, (x, 0.5, z + 0.32), M['white'], (1, 1, 0.35), parent=base)
        cyl(f'store_band{i}', 0.245, 0.05, (x, 0.5, z + 0.22), M['team'], verts=32, parent=base)
    cyl('flare', 0.03, 1.4, (1.25, 0.75, z + 0.7), M['dark'], verts=12, parent=base)
    cyl('flare_fire', 0.06, 0.16, (1.25, 0.75, z + 1.48), M['flame'], verts=12, parent=base, r2=0.0)
    box('control', (0.5, 0.4, 0.35), (0.95, 0.35, z + 0.175), M['wall'], 0.025, parent=base)
    box('control_band', (0.51, 0.41, 0.05), (0.95, 0.35, z + 0.28), M['team'], 0.005, parent=base)
    windows('cwin', 'x', 0.2, 0.5, 1.205, z + 0.2, M, base, n=2)
    for k in range(3):  # boru estakadası
        limb(f'pipe{k}', (-1.0, 0.25 - k * 0.05, z + 0.18 + k * 0.04), (0.7, 0.25 - k * 0.05, z + 0.18 + k * 0.04), 0.035,
             [M['hazard'], M['steel'], M['dark']][k], base)
    # Toplayıcının boşaltma meydançası (−Y tərəfdə)
    box('pad', (1.6, 0.6, 0.02), (0.1, -0.55, z + 0.01), M['wall_dark'], 0.005, parent=base)
    for i in range(6):
        box(f'pad_stripe{i}', (0.1, 0.6, 0.022), (-0.55 + i * 0.27, -0.55, z + 0.012), M['hazard'], 0, parent=base)
    box('pump', (0.16, 0.16, 0.3), (-0.75, -0.55, z + 0.15), M['hull'], 0.02, parent=base)
    limb('pump_arm', (-0.75, -0.55, z + 0.3), (-0.45, -0.55, z + 0.22), 0.04, M['dark'], base)
    return {'groups': {'base': base}}


def barracks(fac):
    M = palette(fac)
    base = empty('base')
    z = slab(2, 2, M, base)
    # Yarımsilindr anqar (Quonset), qum torbaları, bayraq
    cyl('hut', 0.55, 1.3, (-0.15, 0.2, z), M['roof'], rot=(0, PI / 2, 0), verts=32, parent=base)
    for i in range(5):
        cyl(f'rib{i}', 0.56, 0.03, (-0.75 + i * 0.3, 0.2, z), M['wall_dark'], rot=(0, PI / 2, 0), verts=32, parent=base)
    box('front', (0.04, 1.0, 0.5), (0.5, 0.2, z + 0.25), M['wall'], 0.01, parent=base)
    box('door', (0.012, 0.3, 0.3), (0.525, 0.2, z + 0.15), M['dark'], 0, parent=base)
    box('sign', (0.012, 0.5, 0.08), (0.525, 0.2, z + 0.4), M['team'], 0, parent=base)
    box('back_floor', (1.4, 0.04, 0.01), (-0.15, -0.35, z), M['concrete'], 0, parent=base)
    for i in range(7):  # qum torbaları (ön-sağ)
        x = 0.0 - i * 0.13
        box(f'sand{i}', (0.12, 0.08, 0.06), (x + 0.6, -0.75, z + 0.03), M['sand'], 0.025, parent=base)
        box(f'sand_t{i}', (0.12, 0.08, 0.06), (x + 0.66, -0.75, z + 0.09), M['sand'], 0.025, parent=base)
    for i in range(4):
        box(f'sand_s{i}', (0.08, 0.12, 0.06), (0.8, -0.65 + i * 0.13, z + 0.03), M['sand'], 0.025, parent=base)
    flag('flag', (0.75, 0.8, z), M, base, h=0.6)
    box('crate', (0.16, 0.16, 0.14), (-0.75, -0.65, z + 0.07), M['hull'], 0.01, parent=base)
    return {'groups': {'base': base}}


def factory(fac):
    M = palette(fac)
    base = empty('base')
    z = slab(3, 3, M, base)
    # Böyük sex: dişli dam, ön tərəfdə (+X) böyük qapı, damda kran
    hx, hy, W, D, H = -0.15, 0.15, 2.5, 2.5, 0.6
    box('hall', (W, D, H), (hx, hy, z + H / 2), M['wall'], 0.03, parent=base)
    box('hall_band', (W + 0.02, D + 0.02, 0.06), (hx, hy, z + H - 0.08), M['team'], 0.01, parent=base)
    for i in range(4):  # mişar dişli dam
        y = hy - D / 2 + (i + 0.5) * D / 4
        box(f'saw{i}', (W - 0.1, 0.5, 0.06), (hx, y - 0.02, z + H + 0.1), M['roof'], 0.01, rot=(0.45, 0, 0), parent=base)
        box(f'saw_glass{i}', (W - 0.14, 0.012, 0.13), (hx, y + 0.21, z + H + 0.09), M['glass'], 0, parent=base)
    # Qapı
    box('door_frame', (0.06, 1.2, 0.48), (hx + W / 2 + 0.01, hy - 0.4, z + 0.24), M['hazard'], 0.01, parent=base)
    box('door', (0.064, 1.05, 0.42), (hx + W / 2 + 0.015, hy - 0.4, z + 0.21), M['dark'], 0.005, parent=base)
    for i in range(6):
        box(f'door_slat{i}', (0.066, 1.05, 0.012), (hx + W / 2 + 0.016, hy - 0.4, z + 0.05 + i * 0.07), M['wall_dark'], 0, parent=base)
    box('apron', (0.35, 1.2, 0.012), (hx + W / 2 + 0.18, hy - 0.4, z + 0.006), M['wall_dark'], 0, parent=base)
    windows('win_y', 'y', hx - 1.0, hx + 1.0, hy - D / 2 - 0.005, z + 0.3, M, base, n=6)
    # Kran
    for y in (hy - 0.9, hy + 0.9):
        box(f'crane_leg{y}', (0.06, 0.06, 0.45), (hx + 0.9, y, z + H + 0.25), M['hazard'], 0.01, parent=base)
    box('crane_beam', (0.08, 1.9, 0.08), (hx + 0.9, hy, z + H + 0.5), M['hazard'], 0.01, parent=base)
    box('crane_hook', (0.1, 0.1, 0.06), (hx + 0.9, hy - 0.3, z + H + 0.42), M['dark'], 0.01, parent=base)
    for i in range(2):
        cyl(f'vent{i}', 0.07, 0.15, (hx - 0.8, hy + 0.5 - i * 0.5, z + H + 0.2), M['steel'], verts=16, parent=base)
    flag('flag', (1.3, -1.3, z), M, base, h=0.5)
    return {'groups': {'base': base}}


def turret(fac):
    M = palette(fac)
    base, tur = empty('base'), empty('turret')
    cyl('bunker', 0.4, 0.2, (0, 0, 0.1), M['concrete'], verts=32, bevel=0.02, parent=base)
    cyl('bunker_band', 0.405, 0.04, (0, 0, 0.16), M['team'], verts=32, parent=base)
    for i in range(10):
        a = i * 2 * PI / 10
        box(f'sand{i}', (0.12, 0.1, 0.07), (math.cos(a) * 0.44, math.sin(a) * 0.44, 0.035), M['sand'], 0.025, rot=(0, 0, a), parent=base)
    cyl('ring', 0.22, 0.04, (0, 0, 0.22), M['dark'], verts=24, parent=base)
    # Qüllə: zirehli korpus, qoşa lülə
    box('house', (0.34, 0.3, 0.16), (-0.02, 0, 0.32), M['hull'], 0.05, parent=tur)
    box('house_plate', (0.16, 0.18, 0.012), (-0.06, 0, 0.405), M['team'], 0.004, parent=tur)
    for y in (-0.06, 0.06):
        cyl(f'barrel{y}', 0.022, 0.36, (0.3, y, 0.32), M['steel'], rot=(0, PI / 2, 0), verts=12, parent=tur)
        cyl(f'brake{y}', 0.03, 0.05, (0.47, y, 0.32), M['dark'], rot=(0, PI / 2, 0), verts=12, parent=tur)
    return {'groups': {'base': base, 'turret': tur}}


def laser(fac):
    M = palette(fac)
    base, tur = empty('base'), empty('turret')
    cyl('plinth', 0.38, 0.12, (0, 0, 0.06), M['concrete'], verts=6, bevel=0.02, parent=base)
    for i in range(3):  # günəş panelləri ətrafda
        a = PI / 6 + i * 2 * PI / 3
        box(f'panel{i}', (0.2, 0.26, 0.012), (math.cos(a) * 0.3, math.sin(a) * 0.3, 0.16), M['glass'], 0.004,
            rot=(0, 0.5, a + PI), parent=base)
    cyl('pylon', 0.09, 0.4, (0, 0, 0.32), M['wall'], verts=16, parent=base, r2=0.06)
    cyl('pylon_band', 0.08, 0.05, (0, 0, 0.42), M['team'], verts=16, parent=base)
    # Qüllə: güzgü-çanaq və fokus
    sphere('head', 0.1, (0, 0, 0.58), M['hull'], (1.2, 1, 0.8), parent=tur)
    cyl('dish', 0.16, 0.06, (0.08, 0, 0.6), M['steel'], rot=(0, PI / 2, 0), verts=32, parent=tur, r2=0.06)
    cyl('lens_arm', 0.012, 0.22, (0.2, 0, 0.6), M['dark'], rot=(0, PI / 2, 0), verts=8, parent=tur)
    sphere('lens', 0.04, (0.32, 0, 0.6), M['glow'], parent=tur, segs=16)
    return {'groups': {'base': base, 'turret': tur}}


def mine(fac):
    M = palette(fac)
    base = empty('base')
    cyl('mine', 0.13, 0.05, (0, 0, 0.025), M['hull_dark'], verts=20, bevel=0.01, parent=base)
    cyl('plate', 0.07, 0.02, (0, 0, 0.055), M['steel'], verts=16, parent=base)
    sphere('led', 0.018, (0.06, -0.06, 0.055), M['glow'], parent=base, segs=8)
    return {'groups': {'base': base}}


def wturb(fac):
    M = palette(fac)
    base = empty('base')
    cyl('footing', 0.3, 0.1, (0, 0, 0.05), M['concrete'], verts=24, bevel=0.01, parent=base)
    cyl('footing_band', 0.305, 0.03, (0, 0, 0.08), M['team'], verts=24, parent=base)
    cyl('tower', 0.08, 1.6, (0, 0, 0.9), M['white'], verts=24, parent=base, r2=0.045)
    box('nacelle', (0.2, 0.1, 0.1), (-0.04, 0.04, 1.72), M['white'], 0.025, rot=(0, 0, -PI / 4), parent=base)
    box('nband', (0.06, 0.105, 0.105), (-0.08, 0.08, 1.72), M['team'], 0.01, rot=(0, 0, -PI / 4), parent=base)
    box('hut', (0.22, 0.18, 0.18), (0.1, -0.22, 0.19), M['wall'], 0.02, parent=base)
    return {'groups': {'base': base}, 'rotors': [rotor('rotor', (0.08, -0.08, 1.72), M, base, r=0.62)]}


def shipyard(fac):
    M = palette(fac)
    base = empty('base')
    # Sahildə: arxa tərəf quru, ön (+X) tərəfdə dok hovuzu suya açılır
    box('quay', (1.3, 2.9, 0.1), (-0.8, 0, 0.05), M['concrete'], 0.015, parent=base)
    for y in (-1.15, 1.15):
        box(f'pier{y}', (1.6, 0.5, 0.1), (0.65, y, 0.05), M['concrete'], 0.015, parent=base)
        box(f'pier_edge{y}', (1.6, 0.02, 0.012), (0.65, y - 0.25 * (1 if y > 0 else -1), 0.101), M['hazard'], 0, parent=base)
    box('basin', (1.6, 1.8, 0.02), (0.65, 0, 0.01), M['water'], 0, parent=base)
    box('workshop', (0.8, 1.4, 0.45), (-0.95, 0.5, 0.325), M['wall'], 0.03, parent=base)
    box('workshop_band', (0.82, 1.42, 0.05), (-0.95, 0.5, 0.48), M['team'], 0.01, parent=base)
    box('workshop_roof', (0.84, 1.44, 0.03), (-0.95, 0.5, 0.565), M['roof'], 0.01, parent=base)
    windows('wwin', 'x', 0.0, 1.0, -0.545, 0.32, M, base, n=4)
    # Portal kran dokun üstündə
    for x in (0.1, 1.2):
        for y in (-1.1, 1.1):
            box(f'gleg{x}{y}', (0.07, 0.07, 0.75), (x, y, 0.47), M['hazard'], 0.01, parent=base)
        box(f'gbeam{x}', (0.09, 2.3, 0.09), (x, 0, 0.86), M['hazard'], 0.01, parent=base)
    box('trolley', (1.2, 0.18, 0.08), (0.65, 0.2, 0.92), M['hazard'], 0.01, parent=base)
    box('cabin', (0.16, 0.16, 0.12), (0.2, 0.2, 0.8), M['hull'], 0.01, parent=base)
    limb('cable', (0.65, 0.2, 0.88), (0.65, 0.2, 0.4), 0.01, M['dark'], base)
    box('hook', (0.08, 0.08, 0.06), (0.65, 0.2, 0.38), M['dark'], 0.01, parent=base)
    for i in range(3):
        cyl(f'bollard{i}', 0.03, 0.06, (1.35, -0.95 + i * 0.05, 0.13), M['dark'], verts=10, parent=base)
    flag('flag', (-1.3, -1.25, 0.1), M, base, h=0.5)
    return {'groups': {'base': base}}


def super_(fac):
    M = palette(fac)
    base = empty('base')
    z = slab(2, 2, M, base)
    if fac == 'green':
        # Tornado generatoru: dairəvi platforma, üç dirək, mərkəzdə enerji nüvəsi
        cyl('platform', 0.85, 0.08, (0, 0, z + 0.04), M['wall'], verts=48, bevel=0.01, parent=base)
        cyl('ring', 0.7, 0.03, (0, 0, z + 0.09), M['team'], verts=48, parent=base)
        cyl('ring_in', 0.62, 0.035, (0, 0, z + 0.092), M['wall'], verts=48, parent=base)
        for i in range(3):
            a = PI / 2 + i * 2 * PI / 3
            x, y = math.cos(a) * 0.62, math.sin(a) * 0.62
            cyl(f'pylon{i}', 0.07, 0.9, (x, y, z + 0.5), M['hull'], verts=12, parent=base, r2=0.04)
            for k in range(3):
                cyl(f'coil{i}{k}', 0.085, 0.03, (x, y, z + 0.4 + k * 0.15), M['steel'], verts=16, parent=base)
            limb(f'emitter{i}', (x, y, z + 0.95), (x * 0.5, y * 0.5, z + 0.85), 0.035, M['dark'], base)
            sphere(f'emit_tip{i}', 0.035, (x * 0.5, y * 0.5, z + 0.85), M['glow'], parent=base, segs=12)
        cyl('core_base', 0.22, 0.12, (0, 0, z + 0.15), M['dark'], verts=24, parent=base)
        sphere('core', 0.15, (0, 0, z + 0.35), M['glow'], (1, 1, 1.3), parent=base)
    else:
        # Raket şaxtası: iki açıq qapaq, ortada raketin başı
        box('silo', (1.5, 1.5, 0.2), (0, 0, z + 0.1), M['wall'], 0.03, parent=base)
        box('silo_band', (1.52, 1.52, 0.05), (0, 0, z + 0.15), M['team'], 0.01, parent=base)
        box('pit', (0.8, 0.8, 0.012), (0, 0, z + 0.201), M['dark'], 0, parent=base)
        for side in (-1, 1):
            box(f'hatch{side}', (0.8, 0.4, 0.06), (0, side * 0.62, z + 0.38), M['hull'], 0.02,
                rot=(side * 1.1, 0, 0), parent=base)
            for i in range(3):
                box(f'hstripe{side}{i}', (0.1, 0.38, 0.062), (-0.25 + i * 0.25, side * 0.62, z + 0.38), M['hazard'], 0,
                    rot=(side * 1.1, 0, 0), parent=base)
        cyl('missile', 0.16, 0.35, (0, 0, z + 0.3), M['white'], verts=24, parent=base)
        cyl('warhead', 0.16, 0.25, (0, 0, z + 0.6), M['team'], verts=24, parent=base, r2=0.0)
        box('console', (0.25, 0.2, 0.2), (0.6, -0.6, z + 0.3), M['hull'], 0.02, parent=base)
    return {'groups': {'base': base}}


def building(build, w, h, H, turret=False, frames=1, fps=0, pose=None, factions=None):
    """Kadr ölçüsünü yer planından və hündürlükdən hesablayır (render pikseli: xana = 128 × 64)."""
    half = (w + h) * 32
    top = (w + h) * 16 + H * 80 + 32
    bottom = (w + h) * 16 + H * 45 + 32
    F = int(math.ceil(max(half * 2 + 96, top + bottom) / 32) * 32)
    base = {'name': 'base', 'dirs': 1, 'frames': frames, 'fps': fps}
    if pose:
        base['pose'] = pose
    layers = [base]
    if turret:
        layers.append({'name': 'turret', 'dirs': 16, 'shadow': False})
    spec = {'kind': 'building', 'frame': F, 'shift': (top - F / 2) / F, 'build': build, 'layers': layers}
    if factions:
        spec['factions'] = factions
    return spec


BUILDINGS = {
    'hq': building(hq, 3, 3, 1.5),
    'power': building(power, 2, 2, 1.7, frames=6, fps=10, pose=spin_pose),
    'refinery': building(refinery, 3, 2, 1.6),
    'barracks': building(barracks, 2, 2, 0.8),
    'factory': building(factory, 3, 3, 1.2),
    'turret': building(turret, 1, 1, 0.5, turret=True),
    'laser': building(laser, 1, 1, 0.75, turret=True, factions=['green']),
    'mine': building(mine, 1, 1, 0.1, factions=['iron']),
    'wturb': building(wturb, 1, 1, 2.4, frames=6, fps=10, pose=spin_pose),
    'shipyard': building(shipyard, 3, 3, 1.0),
    'super': building(super_, 2, 2, 1.1),
}
