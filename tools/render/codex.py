"""Codex-in 3D modelləri (ui-preview yanındakı 3d-preview, 3d-preview-v2 nümunələri) sprite borusu üçün.

Mənbə GLB-lər tools/render/codex/-dədir: tank-v1.glb (3d-preview), tank-v2.glb, drone.glb, base.glb (3d-preview-v2).
Modellər Codex-in prosedur işidir (Three.js ilə qurulub, GLB kimi ixrac olunub).

İdxaldan sonra hər hissənin dünya matrisi mesh-ə "bişirilir" (valideyndən asılılıq qalmır), sonra model
oyunun ölçüsünə sığdırılır: bölmələr — uzunluğa görə, binalar — yer planına görə. Codex-də irəli = Blender −Y,
bizdə +X: 90° fırladılır. Fraksiya rəngi 'team' materialındadır.
"""
import math
import os

import bpy
from mathutils import Matrix, Vector

from kit import TEAM, empty

DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'codex')
# Codex-in palitrasına uyğun (tutqun) fraksiya rəngləri
TEAM_COL = TEAM  # kit.py-dakı ortaq palitra
FORWARD = Matrix.Rotation(math.pi / 2, 4, 'Z')  # Codex −Y → bizim +X


# Gövdə boyası fraksiya rənginə çəkilir: komanda rəngi yalnız kiçik nişanlarda olanda iki tərəfin texnikası
# uzaqdan eyni görünür (oyunçu düşməni öz maşını sanırdı). Kamuflyaj teksturası qalır, rəngi fraksiyanınkı olur.
PAINT = {'tank-v1.glb': ('material_3',), 'tank-v2.glb': ('armor',), 'drone.glb': ('darkarmor',)}
PAINT_DEFAULT = ('paint', 'darkpaint')
# Görünüş kolleksiyaları: əsas gövdə 'body'-dir (qızılı, alov, enerji hissələri ayrı materiallardadır və qalır).
SKIN_PAINT_K = float(os.environ.get('SKIN_PAINT_K', 0.45))
# Görünüşlərdə komanda nişanları parlaq fraksiya rəngindədir (FAC.m, sRGB → xətti).
TEAM_BRIGHT = {'green': (0.028, 0.644, 0.323), 'iron': (0.776, 0.087, 0.028)}
PAINT_K = float(os.environ.get('PAINT_K', 0.5))  # sınaq üçün mühitdən dəyişmək olar
PAINT_BLEND = os.environ.get('PAINT_BLEND', 'MIX')


def team_paint(fac, names, k=None, blend=None):
    """names materiallarının rəngini fraksiya rənginə çəkir. Tekstura varsa, arasına Mix qovşağı qoyulur:
    MIX 0.5: kamuflyaj naxışı görünür, rəng uzaqdan aydın oxunur (COLOR rejimi tünd boyada zəif qalırdı)."""
    k = PAINT_K if k is None else k
    blend = blend or PAINT_BLEND
    t = (*TEAM_COL[fac], 1)
    for m in bpy.data.materials:
        p = m.node_tree.nodes.get('Principled BSDF') if m.node_tree else None
        if not p or m.name.split('.')[0].lower() not in names or m.get('team_paint'):
            continue
        m['team_paint'] = 1
        inp = p.inputs['Base Color']
        nt = m.node_tree
        mix = nt.nodes.new('ShaderNodeMix')
        mix.data_type = 'RGBA'
        mix.blend_type = blend
        mix.inputs['Factor'].default_value = k
        mix.inputs['B'].default_value = t
        if inp.links:
            nt.links.new(inp.links[0].from_socket, mix.inputs['A'])
        else:
            mix.inputs['A'].default_value = inp.default_value[:]
        nt.links.new(mix.outputs['Result'], inp)


def load(fname, fac, recolor=('team',), paint=None):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(DIR, fname))
    skin = fname.startswith('skins/')
    if fac in TEAM_COL and fac != 'neutral' and paint is not False:
        if skin:
            team_paint(fac, ('body',), SKIN_PAINT_K)
        else:
            team_paint(fac, paint or PAINT.get(fname, PAINT_DEFAULT))
    for m in bpy.data.materials:
        base = m.name.split('.')[0].lower()
        p = m.node_tree.nodes.get('Principled BSDF') if m.node_tree else None
        if not p:
            continue
        if base in recolor:
            p.inputs['Base Color'].default_value = (*(TEAM_BRIGHT if skin else TEAM_COL)[fac], 1)
        elif '77cea9' in base:  # dronun yaşıl işığı
            p.inputs['Base Color'].default_value = (*TEAM_COL[fac], 1)
            p.inputs['Emission Color'].default_value = (*TEAM_COL[fac], 1)
    return [o for o in bpy.data.objects if o not in before]


def tree(o):
    out = [o]
    for c in o.children:
        out += tree(c)
    return out


def meshes_of(o):
    return [x for x in tree(o) if x.type == 'MESH']


def node(objs, name):
    return next(o for o in objs if o.name == name)


def bake(meshes):
    """Dünya matrisini mesh-ə köçürür və valideyni açır."""
    mats = {o: o.matrix_world.copy() for o in meshes}
    for o in meshes:
        o.data = o.data.copy()
        o.data.transform(mats[o])
        o.parent = None
        o.matrix_world = Matrix.Identity(4)
    return meshes


def remove_except(objs, keep):
    """İdxal olunanlardan (objs) keep-də olmayanları silir (kamera, işıq, yer toxunulmur)."""
    keep = set(keep)
    for o in list(objs):
        if o not in keep:
            bpy.data.objects.remove(o, do_unlink=True)


def bbox(meshes):
    # bound_box mesh dəyişəndən (data.transform) sonra depsgraph yenilənənə qədər köhnə qalır: təpələrdən hesablanır.
    pts = [o.matrix_world @ v.co for o in meshes for v in o.data.vertices]
    mn = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    mx = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    return mn, mx


def transform(meshes, M):
    for o in meshes:
        o.data.transform(M)


def split_loose(o):
    """Birləşdirilmiş (batched) mesh-i ayrı hissələrə bölür."""
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.separate(type='LOOSE')
    bpy.ops.object.mode_set(mode='OBJECT')
    return list(bpy.context.selected_objects)


# --------------------------------------------------------------------------- bölmələr


def tank(fname, fac, length=0.92):
    objs = load(fname, fac)
    hm, tm = meshes_of(node(objs, 'Hull')), meshes_of(node(objs, 'Turret'))
    pivot = node(objs, 'Turret').matrix_world.translation.copy()
    bake(hm + tm)
    remove_except(objs, hm + tm)
    mn, mx = bbox(hm)
    s = length / (mx.y - mn.y)
    M = FORWARD @ Matrix.Scale(s, 4) @ Matrix.Translation((-(mn.x + mx.x) / 2, -(mn.y + mx.y) / 2, -mn.z))
    transform(hm + tm, M)
    pv = M @ pivot
    body, tur = empty('body'), empty('turret')
    for o in hm:
        o.parent = body
    for o in tm:
        o.data.transform(Matrix.Translation((-pv.x, -pv.y, 0)))
        o.parent = tur
    # Qüllənin oxu gövdənin mərkəzində deyil: oyunda gövdəyə görə offset ilə çəkilir (oyunun y-i = −Blender Y).
    return {'groups': {'body': body, 'turret': tur}, 'offsets': {'turret': [round(pv.x, 4), round(-pv.y, 4)]}}


def drone(fac, span=0.62, altitude=0.5):
    objs = load('drone.glb', fac)
    ms = [o for o in objs if o.type == 'MESH']
    bake(ms)
    remove_except(objs, ms)
    mn, mx = bbox(ms)
    s = span / (mx.x - mn.x)
    M = Matrix.Translation((0, 0, altitude)) @ FORWARD @ Matrix.Scale(s, 4) @ Matrix.Translation(
        (-(mn.x + mx.x) / 2, -(mn.y + mx.y) / 2, -(mn.z + mx.z) / 2))
    transform(ms, M)
    body = empty('body')
    for o in ms:
        o.parent = body
    return {'groups': {'body': body}}


# --------------------------------------------------------------------------- binalar


def building(node_name, fac, w, h, rot=0.0, margin=0.8, fill=0.96, height=None):
    """Codex bazasından bir binanı (və yaxınlığındakı V2 əlavələrini: panellər, kabellər, işıqlar) ayırır,
    w × h xanalıq yer planına sığdırır. Turbin pərləri ayrıca pivotlardadır (rig['rotors'])."""
    objs = load('base.glb', fac, paint=False)
    root = node(objs, node_name)
    parts = meshes_of(root)
    mn, mx = bbox(parts)
    rotors = [r for r in tree(root) if r.name.startswith('Animated rotor')]
    rotor_info = [(r.matrix_world.translation.copy(), set(meshes_of(r))) for r in rotors]
    v2 = meshes_of(node(objs, 'V2 architecture and logistics'))
    bake(v2)
    near, pieces = [], []
    for o in v2:
        for piece in split_loose(o):
            pieces.append(piece)
            a, b = bbox([piece])
            c = (a + b) / 2
            if mn.x - margin < c.x < mx.x + margin and mn.y - margin < c.y < mx.y + margin:
                near.append(piece)
    bake(parts)
    keep = parts + near
    remove_except(set(objs) | set(pieces), keep)
    mn, mx = bbox(keep)
    c = (mn + mx) / 2
    R = Matrix.Rotation(rot, 4, 'Z')
    sx, sy = mx.x - mn.x, mx.y - mn.y
    if round(rot / (math.pi / 2)) % 2:
        sx, sy = sy, sx
    # height verilsə (turbin: pərlər yer planından çıxır) miqyas hündürlüyə görədir.
    s = height / (mx.z - mn.z) if height else min(w * fill / sx, h * fill / sy)
    M = R @ Matrix.Scale(s, 4) @ Matrix.Translation((-c.x, -c.y, -mn.z))
    transform(keep, M)
    base = empty('base')
    rig = {'groups': {'base': base}, 'rotors': []}
    rotor_meshes = set().union(*[m for _, m in rotor_info]) if rotor_info else set()
    for o in keep:
        if o not in rotor_meshes:
            o.parent = base
    for p, ms in rotor_info:
        pw = M @ p
        spin = empty('spin', pw, base)
        spin.rotation_mode = 'AXIS_ANGLE'
        axis = R @ Vector((0, -1, 0))
        spin['axis'] = tuple(axis)
        for o in ms:
            o.data.transform(Matrix.Translation(-pw))
            o.parent = spin
        rig['rotors'].append(spin)
    return rig


def spin_rotors(rig, f, n, blades=3):
    for s in rig.get('rotors', []):
        ax = s['axis']
        s.rotation_axis_angle = (f / n * 2 * math.pi / blades, ax[0], ax[1], ax[2])


def tank_for(fac):
    """Yaşıl Cəbhə — Codex-in birinci tankı (3d-preview), Dəmir Birlik — ikinci (3d-preview-v2)."""
    return tank('tank-v1.glb' if fac == 'green' else 'tank-v2.glb', fac)


# --------------------------------------------------------------------------- səhnə bəzəkləri

PROP_SCALE = 0.125  # Codex metri → xana: 8 m = 1 xana (onun döyüş meydanındakı kimi)


def scene_prop(name, fac='neutral', scale=PROP_SCALE):
    """scene-props.glb-dən (codex_extract.py çıxarır) bir bəzək obyekti."""
    if name == 'container':  # səhnədə material üzrə birləşməyib, bazada ayrıca qovşaqdır
        objs = load('base.glb', fac, paint=False)
        ms = meshes_of(node(objs, 'Təchizat konteyneri'))
    else:
        objs = load('scene-props.glb', fac, paint=False)
        ms = [o for o in objs if o.type == 'MESH' and o.name.split('.')[0] == name]
    bake(ms)
    remove_except(objs, ms)
    mn, mx = bbox(ms)
    transform(ms, FORWARD @ Matrix.Scale(scale, 4) @ Matrix.Translation((-(mn.x + mx.x) / 2, -(mn.y + mx.y) / 2, -mn.z)))
    base = empty('base')
    for o in ms:
        o.parent = base
    return {'groups': {'base': base}}


# --------------------------------------------------------------------------- Codex-in ikinci dəsti (models/)
# Qaya-04, Vaşaq-30, Boran-155, neft yatağı: metrlə, irəli +X (bizim oxla eyni), qüllə "Turret_Yaw" qovşağındadır.

METRE = 0.125  # Codex-in döyüş meydanında xana 8 m-dir (battlefield.json: cell_size_m)


def vehicle_glb(fname, fac, turret='Turret_Yaw', scale=METRE, recolor=('team',)):
    objs = load(fname, fac, recolor)
    root = next(o for o in objs if o.parent is None and o.type == 'EMPTY')
    all_m = meshes_of(root)
    tn = next((o for o in objs if o.name == turret), None) if turret else None
    tm = meshes_of(tn) if tn else []
    hm = [o for o in all_m if o not in tm]
    pivot = tn.matrix_world.translation.copy() if tn else Vector()
    bake(all_m)
    remove_except(objs, all_m)
    mn, mx = bbox(hm)
    # Gövdənin mərkəzi (top lüləsi önə çıxır — mərkəz gövdəyə görə hesablanır).
    M = Matrix.Scale(scale, 4) @ Matrix.Translation((-(mn.x + mx.x) / 2, -(mn.y + mx.y) / 2, -mn.z))
    transform(all_m, M)
    pv = M @ pivot
    body = empty('body')
    for o in hm:
        o.parent = body
    rig = {'groups': {'body': body}}
    if tm:
        tur = empty('turret')
        for o in tm:
            o.data.transform(Matrix.Translation((-pv.x, -pv.y, 0)))
            o.parent = tur
        rig['groups']['turret'] = tur
        rig['offsets'] = {'turret': [round(pv.x, 4), round(-pv.y, 4)]}
    return rig


def deposit(fac='neutral', depleted=False, scale=METRE):
    objs = load('neft-deposit-depleted.glb' if depleted else 'neft-deposit.glb', fac, paint=False)
    ms = [o for o in objs if o.type == 'MESH']
    bake(ms)
    remove_except(objs, ms)
    transform(ms, Matrix.Scale(scale, 4))
    base = empty('base')
    for o in ms:
        o.parent = base
    return {'groups': {'base': base}}


# --------------------------------------------------------------------------- Codex-in üçüncü dəsti (genişlənmə)
# Şahin, Şimşək, Ceyran-8, Qartal, təmir maşını, raket kateri, hoverkraft, radar, ZRK, meydança, bunker.
# Metrlə, irəli +X; binalarda xana 8 m. Fırlanan hissələr (pərlər, radar lövhəsi) öz pivotlarında qalır.


def _cut_below(meshes, z=0.0):
    """Su xəttindən aşağı qalan hissəni kəsir (katerin gövdəsi suda görünməsin)."""
    import bmesh
    for o in meshes:
        bm = bmesh.new()
        bm.from_mesh(o.data)
        geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
        bmesh.ops.bisect_plane(bm, geom=geom, plane_co=(0, 0, z), plane_no=(0, 0, 1), clear_inner=True)
        bm.to_mesh(o.data)
        bm.free()


def glb(fname, fac, scale=METRE, turret='Turret_Yaw', spins=(), recolor=('team', 'mark'),
        lift=0.0, waterline=False, building=False):
    """Ümumi yükləyici. spins: [(qovşaq, yerli ox, pər sayı)] — spin_rotors ilə kadr-kadr fırlanır.
    building: qrup 'base', mərkəz yer planının ortası; yoxsa 'body', mərkəz gövdənin ortası.
    waterline: z=0 su xəttidir (aşağısı kəsilir, model qaldırılmır). lift: hündürlük (xana; helikopter)."""
    objs = load(fname, fac, recolor)
    root = next(o for o in objs if o.parent is None and o.type == 'EMPTY')
    all_m = meshes_of(root)
    tn = next((o for o in objs if o.name == turret), None) if turret else None
    tm = meshes_of(tn) if tn else []
    pivot = tn.matrix_world.translation.copy() if tn else Vector()
    spin_info = []
    for name, axis, blades in spins:
        sn = node(objs, name)
        ax = (sn.matrix_world.to_3x3() @ Vector(axis)).normalized()
        spin_info.append([sn.matrix_world.translation.copy(), ax, set(meshes_of(sn)), blades])
    # Bir pər digərinin içindədirsə (iç-içə qovşaqlar), hər mesh ən yaxın (ən kiçik) qrupa düşür.
    for i, a in enumerate(spin_info):
        for j, b in enumerate(spin_info):
            if i != j and b[2] < a[2]:
                a[2] -= b[2]
    spun = set().union(*[s[2] for s in spin_info]) if spin_info else set()
    hm = [o for o in all_m if o not in tm and o not in spun]
    bake(all_m)
    remove_except(objs, all_m)
    if waterline:
        _cut_below(all_m)
    mn, mx = bbox(hm)
    z0 = 0 if (waterline or building) else mn.z
    M = Matrix.Translation((0, 0, lift)) @ Matrix.Scale(scale, 4) @ Matrix.Translation(
        (-(mn.x + mx.x) / 2, -(mn.y + mx.y) / 2, -z0))
    transform(all_m, M)
    gname = 'base' if building else 'body'
    body = empty(gname)
    for o in hm:
        o.parent = body
    rig = {'groups': {gname: body}, 'rotors': []}
    for p, ax, ms, blades in spin_info:
        pw = M @ p
        spin = empty('spin', pw, body)
        spin.rotation_mode = 'AXIS_ANGLE'
        spin['axis'] = tuple(ax)
        spin['blades'] = blades
        for o in ms:
            o.data.transform(Matrix.Translation(-pw))
            o.parent = spin
        rig['rotors'].append(spin)
    if tm:
        pv = M @ pivot
        tur = empty('turret')
        for o in tm:
            o.data.transform(Matrix.Translation((-pv.x, -pv.y, 0)))
            o.parent = tur
        rig['groups']['turret'] = tur
        rig['offsets'] = {'turret': [round(pv.x, 4), round(-pv.y, 4)]}
    return rig


def map_prop(prefix, key, fac='neutral', variants=1, sea=False):
    """Hazır xəritənin bəzəyi (<prefiks>-props.glb, tools/maps/codex_map_extract.py): metr ilə, XY mərkəzdə, z olduğu kimi.
    variants > 1: port_<key>_<i> obyektləri ayrı variantlardır (show_variant). sea: su səthi Codex-də z = −1.65-dir,
    oyunda isə yer səviyyəsində — model qaldırılır və suyun altı kəsilir (kranın ayaqları, gəminin gövdəsi)."""
    objs = load(f'{prefix}-props.glb', fac, paint=False)
    names = [f'{prefix}_{key}'] if variants == 1 else [f'{prefix}_{key}_{i}' for i in range(variants)]
    groups = [[o for o in objs if o.type == 'MESH' and o.name.split('.')[0] == n] for n in names]
    keep = [o for g in groups for o in g]
    bake(keep)
    remove_except(objs, keep)
    transform(keep, Matrix.Scale(METRE, 4) @ Matrix.Translation((0, 0, 1.65 if sea else 0)))
    if sea:
        _cut_below(keep)
    base = empty('base')
    vs = []
    for i, g in enumerate(groups):
        v = empty(f'v{i}', parent=base)
        for o in g:
            o.parent = v
        vs.append(v)
    rig = {'groups': {'base': base}}
    if variants > 1:
        rig['variants'] = vs
    return rig


def flag(col, fac):
    """Kolleksiya bayrağı (Qərargahın yanında): parçaya V2 şəkli (skins/<col>-flag.jpg) çəkilir."""
    rig = glb(f'skins/{col}-flag.glb', fac, scale=METRE * 1.7, turret=None, building=True)
    img = bpy.data.images.load(os.path.join(DIR, 'skins', f'{col}-flag.jpg'))
    for m in bpy.data.materials:
        if m.name.split('.')[0] == 'flag_cloth' and m.node_tree:
            for n in m.node_tree.nodes:
                if n.type == 'TEX_IMAGE':
                    n.image = img
    return rig


def spin_parts(rig, f, n):
    """spin_rotors kimi, amma hər pivotun öz pər sayı var (radar lövhəsi: 1 — tam dövrə)."""
    for s in rig.get('rotors', []):
        ax = s['axis']
        s.rotation_axis_angle = (f / n * 2 * math.pi / s['blades'], ax[0], ax[1], ax[2])
