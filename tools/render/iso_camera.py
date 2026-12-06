"""İzometrik kamera: oyunun proyeksiyası ilə eyni (px = x − y, py = (x + y) / 2).

Oyunun dünyası Blender-də belə yerləşir: 1 Blender vahidi = 1 xana (T = 32 dünya pikseli),
oyunun +x oxu = Blender +X, oyunun +y oxu (yuxarıdan baxışda aşağı) = Blender −Y, yuxarı = +Z.
Ekranda: oyunun +x-i sağa-aşağı, +y-i sola-aşağı gedir; bir xananın rombu 2:1-dir.
"""
import math

import bpy
from mathutils import Vector

# Render miqyası: bir xananın rombunun eni (piksel). Oyunda romb eni 64 proyeksiya pikselidir,
# 2x render edirik ki, zoom və yüksək dpr ekranlarda kəskin qalsın.
TILE_PX = 128
ELEVATION = math.radians(30)  # 2:1 romb üçün dəqiq bucaq: asin(tan(26.565°)) = 30°


def setup_camera(frame_px, shift=0.0):
    """frame_px — kvadrat kadrın ölçüsü. Dünyanın (0, 0, 0) nöqtəsi kadrın mərkəzindən shift · frame_px aşağıdadır
    (hündür binalar üçün: yuxarıda yer qalsın)."""
    scene = bpy.context.scene
    cam_data = bpy.data.cameras.new('IsoCam')
    cam_data.type = 'ORTHO'
    # Romb eni = √2 vahid; TILE_PX piksel olmalıdır → kadr eni (vahidlə) = frame_px / TILE_PX · √2
    cam_data.ortho_scale = frame_px / TILE_PX * math.sqrt(2)
    cam_data.clip_start = 0.1
    cam_data.clip_end = 200
    cam_data.shift_y = shift
    cam = bpy.data.objects.new('IsoCam', cam_data)
    scene.collection.objects.link(cam)
    # Ekranda "aşağı" (kameraya doğru) = oyunun (+1, +1) = Blender (1, −1). Kamera əks tərəfə,
    # yəni oyunun (−1, −1) = Blender (−1, 1) istiqamətinə baxır; onda oyunun +x-i ekranda sağa düşür.
    look = Vector((-1, 1, 0)).normalized()
    direction = Vector((look.x * math.cos(ELEVATION), look.y * math.cos(ELEVATION), -math.sin(ELEVATION)))
    cam.location = -direction * 50
    cam.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    scene.camera = cam
    scene.render.resolution_x = frame_px
    scene.render.resolution_y = frame_px
    scene.render.resolution_percentage = 100
    return cam


def anchor_px(frame_px, shift=0.0):
    """Dünyanın (0, 0, 0) nöqtəsinin kadrdakı pikseli (sol-yuxarıdan)."""
    return frame_px / 2, frame_px / 2 + shift * frame_px
