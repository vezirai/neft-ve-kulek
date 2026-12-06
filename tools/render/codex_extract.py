"""Codex-in səhnəsindən (3d-preview-v2/assets/models/scene-preview.glb, 20 MB) yalnız xəritə bəzəkləri üçün lazım olan
obyektləri ayırıb kiçik tools/render/codex/scene-props.glb faylına yazır. Bir dəfə işlədilir:

  blender -b --factory-startup -P tools/render/codex_extract.py -- <scene-preview.glb>

Səhnədə obyektlər material üzrə birləşdirilib (batched): mesh-lər ayrı hissələrə bölünür, mərkəzi verilən bölgəyə
düşən hissələr bir obyektdə birləşdirilir, yerə (z = 0) və mərkəzə (x = y = 0) gətirilir. Koordinatlar Blender-dədir:
Three.js (x, z) → Blender (x, −z); bölgələr Codex-in environment.js / architecture.js mənbəsindən götürülüb.
"""
import os
import sys

import bmesh
import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from codex import DIR  # noqa: E402

# ad: (x_min, x_max, y_min, y_max, hissə mərkəzinin minimal z-i)
REGIONS = {
    'solar': (-21.6, -13.8, -0.7, 2.9, 0.0),  # 3 günəş paneli masası
    'barrier': (-29.5, -28.5, 19.1, 22.1, 0.0),  # perimetr beton hasarının bir seqmenti
    'gate': (-3.2, 3.2, 26.5, 27.5, 0.0),  # nəzarət-buraxılış məntəqəsi: iki dirək və şlaqbaum
    'jersey': (-25.2, -22.8, -23.2, -22.2, 0.0),  # beton sədd + qum kisələri
    'crane': (20.3, 26.4, -14.5, -12.3, 0.3),  # liman kranı (estakadanın plitəsi z-ə görə çıxır)
    'pole': (-26.9, -25.1, 2.4, 3.6, 0.0),  # elektrik dirəyi (naqillərin mərkəzi kənarda qalır)
    'container': (-24.4, -21.6, 11.9, 18.1, 0.0),  # təchizat konteyneri
}


def world_bbox(o):
    pts = [o.matrix_world @ Vector(c) for c in o.bound_box]
    return (min(p.x for p in pts), max(p.x for p in pts), min(p.y for p in pts), max(p.y for p in pts))


def components(bm):
    """Bağlı hissələr (təpə indeksləri dəstləri)."""
    seen, out = set(), []
    for v in bm.verts:
        if v.index in seen:
            continue
        comp, stack = [], [v]
        seen.add(v.index)
        while stack:
            a = stack.pop()
            comp.append(a)
            for e in a.link_edges:
                b = e.other_vert(a)
                if b.index not in seen:
                    seen.add(b.index)
                    stack.append(b)
        out.append(comp)
    return out


def main():
    src = sys.argv[sys.argv.index('--') + 1]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=src)
    found = {k: [] for k in REGIONS}  # ad → [(material, [üçbucaq təpələri...])]
    for o in [o for o in bpy.data.objects if o.type == 'MESH']:
        x0, x1, y0, y1 = world_bbox(o)
        if not any(x0 < R[1] and x1 > R[0] and y0 < R[3] and y1 > R[2] for R in REGIONS.values()):
            continue
        bm = bmesh.new()
        bm.from_mesh(o.data)
        bm.transform(o.matrix_world)
        bm.verts.ensure_lookup_table()
        for comp in components(bm):
            c = sum((v.co for v in comp), Vector()) / len(comp)
            for name, R in REGIONS.items():
                if R[0] < c.x < R[1] and R[2] < c.y < R[3] and c.z >= R[4]:
                    faces = {f for v in comp for f in v.link_faces}
                    for f in faces:
                        mat = o.data.materials[f.material_index] if o.data.materials else None
                        found[name].append((mat, [bm.verts[v.index].co.copy() for v in f.verts]))
                    break
        bm.free()
    out = []
    for name, polys in found.items():
        if not polys:
            print(f'[extract] {name}: boşdur!')
            continue
        mats = []
        for m, _ in polys:
            if m not in mats:
                mats.append(m)
        bm = bmesh.new()
        lo = Vector((min(p.x for _, f in polys for p in f), min(p.y for _, f in polys for p in f),
                     min(p.z for _, f in polys for p in f)))
        hi = Vector((max(p.x for _, f in polys for p in f), max(p.y for _, f in polys for p in f), 0))
        off = Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z))
        for m, f in polys:
            vs = [bm.verts.new(p - off) for p in f]
            try:
                face = bm.faces.new(vs)
                face.material_index = mats.index(m)
            except ValueError:
                pass
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
        me = bpy.data.meshes.new(name)
        bm.to_mesh(me)
        bm.free()
        for m in mats:
            me.materials.append(m)
        obj = bpy.data.objects.new(name, me)
        bpy.context.collection.objects.link(obj)
        out.append(obj)
        print(f'[extract] {name}: {len(polys)} üz, {len(mats)} material, ölçü {hi.x - lo.x:.1f}×{hi.y - lo.y:.1f}')
    keep = set(out)
    for o in list(bpy.data.objects):
        if o not in keep:
            bpy.data.objects.remove(o, do_unlink=True)
    for o in out:
        o.select_set(True)
    dst = os.path.join(DIR, 'scene-props.glb')
    bpy.ops.export_scene.gltf(filepath=dst, use_selection=True, export_format='GLB')
    print(f'[extract] {dst}: {os.path.getsize(dst) // 1024} KB')


main()
