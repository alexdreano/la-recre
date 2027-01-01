"""Les portraits des fiches : python3 detourer.py dossier ../../../games/pfiou/img, après `cargo run --profile rapide -- portraits dossier`."""
import sys, glob, os
from PIL import Image, ImageChops, ImageDraw, ImageFilter
N = 768
for f in sorted(glob.glob(sys.argv[1] + '/*.rgba')):
    o = open(f, 'rb').read(); a, b = (Image.frombytes('RGBA', (N, N), o[k * N * N * 4:(k + 1) * N * N * 4]).convert('RGB') for k in (0, 1))
    d = ImageChops.difference(a, b).split(); d = ImageChops.lighter(ImageChops.lighter(d[0], d[1]), d[2]).point(lambda v: 255 if v > 7 else 0)
    m = Image.new('L', (N + 2, N + 2)); m.paste(d, (1, 1)); ImageDraw.floodfill(m, (0, 0), 128)  # le dehors ; ce qui reste noir est un trou dans l'animal
    m = m.point(lambda v: 0 if v == 128 else 255).crop((1, 1, N + 1, N + 1)).filter(ImageFilter.MedianFilter(3)).filter(ImageFilter.MinFilter(3))
    a.putalpha(m); a.resize((192, 192), Image.LANCZOS).save(os.path.join(sys.argv[2], os.path.basename(f)[:-5] + '.webp'), quality=88, method=6)
