"""
Sandıq şəkilləri: Poly Haven-in CC0 modellərindən (https://polyhaven.com) UI üçün render.

  blender -b --factory-startup -P tools/render/chests.py -- <çıxış qovluğu> [wood silver gold] [--samples 96]
  python tools/ui/pack_chests.py <çıxış qovluğu> src/assets/ui/chests

Modellər ilk dəfə tools/render/.cache/polyhaven/-a yüklənir (repoya düşmür). Hər sandıq üçün iki şəkil:
<ad>.webp (bağlı) və <ad>_open.webp (qapaq açıq, içindən işıq gəlir).
  wood   — Wooden Military Crate (Prabhjinder Singh)
  silver — Ammo Box (DanKit), teksturası gümüşü poladdan görünsün deyə rəngsizləşdirilir
  gold   — Treasure Chest (Rico Cilliers), metal hissələri qızılı rəngə boyanır
  epic   — eyni xəzinə sandığı: tünd qırmızı lak, qızılı metal, içindən bənövşəyi işıq (Komandir sandığı)
  leg    — eyni xəzinə sandığı: qara lak, parlaq qızıl, içindən mavi işıq (Əfsanəvi sandıq)
"""
import json
import math
import os
import sys
import urllib.request

import bpy
from mathutils import Matrix, Vector

ROOT = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(ROOT, '.cache', 'polyhaven')
UA = {'User-Agent': 'neft-ve-kulek-asset-fetch'}

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(args[0] if args else 'public/ui/chests')
SAMPLES = int(args[args.index('--samples') + 1]) if '--samples' in args else 96

# ad: (Poly Haven id, qapaq obyekti, ön tərəf (model oxu), açıq qapağın bucağı)
CHESTS = {
    'wood': ('wooden_military_crate', 'wooden_military_crate_lid', -95),
    'silver': ('ammo_box', None, 0),
    'gold': ('treasure_chest', 'treasure_chest_lid', -100),
    'epic': ('treasure_chest', 'treasure_chest_lid', -100),
    'leg': ('treasure_chest', 'treasure_chest_lid', -100),
}
ATTACH = {'wood': ['wooden_military_crate_latch'], 'gold': ['treasure_chest_lock'],
          'epic': ['treasure_chest_lock'], 'leg': ['treasure_chest_lock']}  # qapaqla birlikdə açılır
# Lak rəngli sandıqlar: (taxtanın rəngi, taxta teksturasının doyması, metalın rəngi, metalın parlaqlığı)
LACQUER = {
    'epic': ((0.5, 0.045, 0.035, 1), 0.2, (1.0, 0.74, 0.24, 1), 3.0),
    'leg': ((0.06, 0.065, 0.08, 1), 0.0, (1.0, 0.8, 0.32, 1), 3.4),
}
GLOW = {'epic': (0.62, 0.3, 1.0), 'leg': (0.35, 0.85, 1.0)}  # açıq qapaqdan gələn işıq (default: qızılı)


def fetch(asset):
    """2k glTF-i və teksturalarını keşə yükləyir; .gltf yolunu qaytarır."""
    d = os.path.join(CACHE, asset)
    path = os.path.join(d, asset + '.gltf')
    if os.path.exists(path):
        return path
    get = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers=UA)).read()
    g = json.loads(get(f'https://api.polyhaven.com/files/{asset}'))['gltf']['2k']['gltf']
    os.makedirs(d, exist_ok=True)
    for rel, inc in g.get('include', {}).items():
        p = os.path.join(d, rel)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, 'wb') as f:
            f.write(get(inc['url']))
    with open(path, 'wb') as f:
        f.write(get(g['url']))
    return path


def setup_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = True
    prefs = bpy.context.preferences.addons['cycles'].preferences
    for kind in ('OPTIX', 'CUDA'):
        try:
            prefs.compute_device_type = kind
            prefs.get_devices()
            if any(dv.type == kind for dv in prefs.devices):
                for dv in prefs.devices:
                    dv.use = dv.type == kind
                sc.cycles.device = 'GPU'
                break
        except TypeError:
            continue
    sc.render.film_transparent = True
    sc.render.resolution_x = 512
    sc.render.resolution_y = 448
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Medium High Contrast'
    w = bpy.data.worlds.new('w')
    sc.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs[0].default_value = (0.09, 0.11, 0.12, 1)
    bg.inputs[1].default_value = 0.6
    return sc


def light(name, kind, loc, energy, color, size=1.0):
    ld = bpy.data.lights.new(name, kind)
    ld.energy = energy
    ld.color = color
    if kind == 'AREA':
        ld.size = size
    o = bpy.data.objects.new(name, ld)
    o.location = loc
    bpy.context.collection.objects.link(o)
    d = Vector((0, 0, 0.25)) - Vector(loc)
    o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    return o


def recolor(mat, kind):
    """silver: rəngsizləşdirilmiş polad; gold: metal (metallic xəritəsi) hissələr qızılı."""
    nt = mat.node_tree
    bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    link = bsdf.inputs['Base Color'].links[0]
    src = link.from_socket
    if kind == 'silver':
        # Boya tünddür: polad rəngi əsas götürülür, tekstura (cızıqlar, yazı) yalnız naxış kimi qalır.
        hsv = nt.nodes.new('ShaderNodeHueSaturation')
        hsv.inputs['Saturation'].default_value = 0.0
        nt.links.new(src, hsv.inputs['Color'])
        mix = nt.nodes.new('ShaderNodeMix')
        mix.data_type = 'RGBA'
        mix.blend_type = 'MIX'
        mix.inputs['Factor'].default_value = 0.55
        mix.inputs['A'].default_value = (0.42, 0.44, 0.46, 1)
        nt.links.new(hsv.outputs['Color'], mix.inputs['B'])
        nt.links.new(mix.outputs['Result'], bsdf.inputs['Base Color'])
        bsdf.inputs['Metallic'].default_value = 0.75
        if bsdf.inputs['Roughness'].links:
            nt.links.remove(bsdf.inputs['Roughness'].links[0])
        bsdf.inputs['Roughness'].default_value = 0.42
        if bsdf.inputs['Metallic'].links:
            nt.links.remove(bsdf.inputs['Metallic'].links[0])
    elif kind in LACQUER:
        tint, sat, metal, gain = LACQUER[kind]
        met = bsdf.inputs['Metallic'].links[0].from_socket if bsdf.inputs['Metallic'].links else None
        ramp = nt.nodes.new('ShaderNodeMapRange')
        ramp.inputs['From Min'].default_value = 0.2
        ramp.inputs['From Max'].default_value = 0.6
        if met:
            nt.links.new(met, ramp.inputs['Value'])
        gm = nt.nodes.new('ShaderNodeMix')
        gm.data_type = 'RGBA'
        gm.blend_type = 'MULTIPLY'
        gm.inputs['Factor'].default_value = 1.0
        nt.links.new(src, gm.inputs['A'])
        gm.inputs['B'].default_value = metal
        bright = nt.nodes.new('ShaderNodeHueSaturation')
        bright.inputs['Value'].default_value = gain
        nt.links.new(gm.outputs['Result'], bright.inputs['Color'])
        hs = nt.nodes.new('ShaderNodeHueSaturation')
        hs.inputs['Saturation'].default_value = sat
        hs.inputs['Value'].default_value = 1.0
        nt.links.new(src, hs.inputs['Color'])
        wm = nt.nodes.new('ShaderNodeMix')
        wm.data_type = 'RGBA'
        wm.blend_type = 'MULTIPLY'
        wm.inputs['Factor'].default_value = 1.0
        nt.links.new(hs.outputs['Color'], wm.inputs['A'])
        wm.inputs['B'].default_value = tint
        out = nt.nodes.new('ShaderNodeMix')
        out.data_type = 'RGBA'
        out.blend_type = 'MIX'
        nt.links.new(ramp.outputs['Result'], out.inputs['Factor'])
        nt.links.new(wm.outputs['Result'], out.inputs['A'])
        nt.links.new(bright.outputs['Color'], out.inputs['B'])
        nt.links.new(out.outputs['Result'], bsdf.inputs['Base Color'])
        # Lak: taxta bir az parlaq görünsün.
        if bsdf.inputs['Roughness'].links:
            rr = nt.nodes.new('ShaderNodeMath')
            rr.operation = 'MULTIPLY'
            rr.inputs[1].default_value = 0.7
            nt.links.new(bsdf.inputs['Roughness'].links[0].from_socket, rr.inputs[0])
            nt.links.new(rr.outputs['Value'], bsdf.inputs['Roughness'])
    elif kind == 'gold':
        met = bsdf.inputs['Metallic'].links[0].from_socket if bsdf.inputs['Metallic'].links else None
        mix = nt.nodes.new('ShaderNodeMix')
        mix.data_type = 'RGBA'
        mix.blend_type = 'MULTIPLY'
        mix.inputs['Factor'].default_value = 1.0
        if met:
            ramp = nt.nodes.new('ShaderNodeMapRange')
            ramp.inputs['From Min'].default_value = 0.2
            ramp.inputs['From Max'].default_value = 0.6
            nt.links.new(met, ramp.inputs['Value'])
            nt.links.new(ramp.outputs['Result'], mix.inputs['Factor'])
        nt.links.new(src, mix.inputs['A'])
        mix.inputs['B'].default_value = (1.0, 0.72, 0.22, 1)
        # Qızıl hissələr üçün parlaqlıq: tünd dəmir rəngi qızılda çox tutqun görünür.
        bright = nt.nodes.new('ShaderNodeHueSaturation')
        bright.inputs['Value'].default_value = 1.8
        nt.links.new(mix.outputs['Result'], bright.inputs['Color'])
        if met:
            nt.links.new(ramp.outputs['Result'], bright.inputs['Fac'])
        # Taxta (metal olmayan) hissələr: tündləşdirilmiş, isti qəhvəyi.
        wood = nt.nodes.new('ShaderNodeMix')
        wood.data_type = 'RGBA'
        wood.blend_type = 'MULTIPLY'
        wood.inputs['Factor'].default_value = 1.0
        if met:
            inv = nt.nodes.new('ShaderNodeMath')
            inv.operation = 'SUBTRACT'
            inv.inputs[0].default_value = 1.0
            nt.links.new(ramp.outputs['Result'], inv.inputs[1])
            nt.links.new(inv.outputs['Value'], wood.inputs['Factor'])
        nt.links.new(bright.outputs['Color'], wood.inputs['A'])
        wood.inputs['B'].default_value = (0.62, 0.42, 0.3, 1)
        nt.links.new(wood.outputs['Result'], bsdf.inputs['Base Color'])


def build(name):
    asset, lid_name, open_deg = CHESTS[name]
    bpy.ops.import_scene.gltf(filepath=fetch(asset))
    meshes = [o for o in bpy.data.objects if o.type == 'MESH']
    if name != 'wood':
        for m in {m for o in meshes for m in o.data.materials}:
            recolor(m, name)
    bpy.context.view_layer.update()
    lid = None
    if lid_name:
        # Menteşə: qapağın arxa (+y) aşağı kənarı (modelin öz koordinatlarında).
        lp = [bpy.data.objects[lid_name].matrix_world @ v.co for v in bpy.data.objects[lid_name].data.vertices]
        lid = bpy.data.objects.new('hinge', None)
        bpy.context.collection.objects.link(lid)
        lid.location = (0, max(p.y for p in lp), min(p.z for p in lp))
        bpy.context.view_layer.update()
        for n in [lid_name] + ATTACH.get(name, []):
            o = bpy.data.objects[n]
            o.parent = lid
            o.matrix_parent_inverse = lid.matrix_world.inverted()
    root = bpy.data.objects.new('root', None)
    bpy.context.collection.objects.link(root)
    for o in bpy.data.objects:
        if o.parent is None and o is not root:
            o.parent = root
    if name == 'silver':
        root.rotation_euler = (0, 0, math.pi / 2)  # sursat qutusunun uzun yanı önə
    # Ölçünü normallaşdır: ən uzun tərəf 1 vahid, model mərkəzdə, yerdə.
    def box():
        bpy.context.view_layer.update()
        pts = [o.matrix_world @ v.co for o in meshes for v in o.data.vertices]
        return (Vector([min(p[i] for p in pts) for i in range(3)]), Vector([max(p[i] for p in pts) for i in range(3)]))
    lo, hi = box()
    root.scale = (1 / max(hi - lo),) * 3
    lo, hi = box()
    root.location = (-(lo.x + hi.x) / 2, -(lo.y + hi.y) / 2, -lo.z)
    return root, lid, math.radians(open_deg)


def camera():
    cam = bpy.data.cameras.new('cam')
    cam.lens = 70
    o = bpy.data.objects.new('cam', cam)
    bpy.context.collection.objects.link(o)
    # Önə-sola baxan 3/4 görünüş, bir az yuxarıdan.
    yaw, pitch, dist = math.radians(-28), math.radians(24), 3.7
    o.location = (math.sin(yaw) * math.cos(pitch) * dist, -math.cos(yaw) * math.cos(pitch) * dist,
                  0.32 + math.sin(pitch) * dist)
    d = Vector((0, 0, 0.3)) - o.location
    o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.camera = o
    return o


def render(sc, path):
    sc.render.filepath = path
    sc.render.image_settings.file_format = 'PNG'
    sc.render.image_settings.color_mode = 'RGBA'
    bpy.ops.render.render(write_still=True)


def main():
    os.makedirs(OUT, exist_ok=True)
    for name in [a for a in args[1:] if a in CHESTS] or CHESTS:
        sc = setup_scene()
        root, lid, ang = build(name)
        camera()
        light('key', 'AREA', (-2.2, -2.6, 3.0), 260, (1.0, 0.93, 0.82), 2.0)
        light('fill', 'AREA', (2.6, -1.4, 1.2), 70, (0.72, 0.85, 1.0), 2.5)
        light('rim', 'AREA', (0.8, 2.8, 2.2), 220, (1.0, 0.85, 0.6), 1.5)
        render(sc, os.path.join(OUT, f'{name}.png'))
        if lid:
            lid.rotation_euler = (ang, 0, 0)
            glow = light('glow', 'POINT', (0, 0, 0.32), 40, GLOW.get(name, (1.0, 0.78, 0.4)))
            glow.data.shadow_soft_size = 0.15
            render(sc, os.path.join(OUT, f'{name}_open.png'))


main()
