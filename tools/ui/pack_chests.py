"""
Sandıq renderlərini (tools/render/chests.py) UI üçün hazırlayır: boş kənarları kəsir, WebP-yə çevirir.

  python tools/ui/pack_chests.py <render qovluğu> src/assets/ui/chests

<ad>.webp — bağlı, sıx kəsilmiş (ikonlar). Qapağı açılan sandıqlarda əlavə olaraq <ad>_shut.webp və
<ad>_open.webp eyni çərçivə ilə kəsilir: açılış pəncərəsində şəkil yerindən oynamır.
"""
import os
import sys

from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
MAX_W = 360
os.makedirs(dst, exist_ok=True)
for name in ('wood', 'silver', 'gold', 'epic', 'leg'):
    if not os.path.exists(os.path.join(src, name + '.png')):
        continue
    frames = [n for n in (name, name + '_open') if os.path.exists(os.path.join(src, n + '.png'))]
    imgs = {n: Image.open(os.path.join(src, n + '.png')).convert('RGBA') for n in frames}
    boxes = [im.getchannel('A').point(lambda a: 255 if a > 6 else 0).getbbox() for im in imgs.values()]
    box = (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))
    jobs = [(name, imgs[name], boxes[0])]
    if len(frames) == 2:
        jobs += [(name + '_shut', imgs[name], box), (name + '_open', imgs[name + '_open'], box)]
    for n, im, bb in jobs:
        im = im.crop(bb)
        if im.width > MAX_W:
            im = im.resize((MAX_W, round(im.height * MAX_W / im.width)), Image.LANCZOS)
        out = os.path.join(dst, n + '.webp')
        im.save(out, 'WEBP', quality=88, method=6)
        print(out, im.size, os.path.getsize(out) // 1024, 'KB')
