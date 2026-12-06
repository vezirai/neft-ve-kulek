"""tools/maps/.cache/<id>.png → src/assets/maps/<id>.webp (xəritənin kənarındakı boş fon kəsilir)."""
import sys
from pathlib import Path

from PIL import Image

HERE = Path(__file__).resolve().parent
OUT = HERE.parent.parent / 'src' / 'assets' / 'maps'
OUT.mkdir(parents=True, exist_ok=True)
for f in sorted((HERE / '.cache').glob('*.png')):
    im = Image.open(f).convert('RGB')
    # Xəritədən kənar fon tünddür: parlaqlığı həddən yuxarı olan piksellərin sərhədi.
    box = im.convert('L').point(lambda v: 255 if v > 28 else 0).getbbox() or (0, 0, *im.size)
    im = im.crop(box)
    im.thumbnail((640, 360), Image.LANCZOS)
    im.save(OUT / (f.stem + '.webp'), 'WEBP', quality=80, method=6)
    sys.stdout.write(f'{f.stem}: {im.size[0]}x{im.size[1]}\n')
