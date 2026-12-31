"""Dessine l'icône en couches et l'image du haut de l'écran d'accueil de l'Apple TV, à partir du R de La Récré et des vignettes. Dans natif/tvos : python3 icones.py (demande Pillow)."""
import json, os
from PIL import Image, ImageDraw, ImageFilter
ICI = os.path.dirname(os.path.abspath(__file__)); IMG = f"{ICI}/../../portail/img"; A = f"{ICI}/App/Assets.xcassets"; B = f"{A}/App Icon & Top Shelf Image.brandassets"; INFO = {"author": "xcode", "version": 1}
def ecrire(d, c): os.makedirs(d, exist_ok=True); json.dump({**c, "info": INFO}, open(f"{d}/Contents.json", "w"), indent=2)
def jeu(d, faire, tailles):
    """un imageset : la même image à chaque échelle"""
    os.makedirs(d, exist_ok=True); l = []
    for k, (w, h) in tailles: n = f"image@{k}x.png"; faire(w, h).save(f"{d}/{n}"); l.append({"idiom": "tv", "scale": f"{k}x", "filename": n})
    ecrire(d, {"images": l})
def vignette(nom, w, h, flou=0):
    i = Image.open(f"{IMG}/{nom}.jpg").convert("RGB"); r = max(w / i.width, h / i.height); i = i.resize((round(i.width * r), round(i.height * r)), Image.LANCZOS); x, y = (i.width - w) // 2, (i.height - h) // 2; i = i.crop((x, y, x + w, y + h)); return i.filter(ImageFilter.GaussianBlur(flou)) if flou else i
def cadre(w, h, trait=True):
    """le R : son cadre rouge, puis la lettre, sur fond transparent, deux fois trop grands puis réduits"""
    s = 4; c = Image.new("RGBA", (w * s, h * s)); return c, ImageDraw.Draw(c), s, h * 0.72 * s
def fond(w, h):
    i = Image.new("RGB", (w, h)); d = ImageDraw.Draw(i)
    for y in range(h): k = y / h; d.line([(0, y), (w, y)], fill=tuple(round(a + (b - a) * k) for a, b in zip((255, 226, 168), (240, 176, 112))))
    return i
def cube(w, h):
    c, d, s, t = cadre(w, h); x, y = (w * s - t) / 2, (h * s - t) / 2; d.rounded_rectangle([x, y, x + t, y + t], t * 0.22, fill="#dd4b3a"); m = t * 0.125; d.rounded_rectangle([x + m, y + m, x + t - m, y + t - m], t * 0.12, fill="#fff8ea"); return c.resize((w, h), Image.LANCZOS)
def lettre(w, h):
    c, d, s, t = cadre(w, h); k = t / 54; ox, oy = w * s / 2 - 32.6 * k, h * s / 2 - 32.4 * k; P = lambda x, y: (ox + x * k, oy + y * k); e = 7 * k; r = e / 2
    def trait(*p):
        d.line([P(*q) for q in p], fill="#dd4b3a", width=round(e), joint="curve")
        for q in p: a, b = P(*q); d.ellipse([a - r, b - r, a + r, b + r], fill="#dd4b3a")
    trait((25, 46), (25, 19), (34.5, 19)); trait((25, 34.6), (34.5, 34.6), (42, 46)); a, b = P(34.5, 26.8); q = 7.8 * k + r; d.arc([a - q, b - q, a + q, b + q], -90, 90, fill="#dd4b3a", width=round(e)); return c.resize((w, h), Image.LANCZOS)
def pile(nom, tailles):
    d = f"{B}/{nom}.imagestack"; L = [("Lettre", lettre), ("Cube", cube), ("Fond", fond)]; ecrire(d, {"layers": [{"filename": f"{n}.imagestacklayer"} for n, _ in L]})
    for n, f in L: ecrire(f"{d}/{n}.imagestacklayer", {}); jeu(f"{d}/{n}.imagestacklayer/Content.imageset", f, tailles)
def etagere(w, h):
    i = vignette("skate", w, h, h // 60).convert("RGBA"); n = ["houla", "skate", "zou", "plouf", "padel"]; H = round(h * 0.5); L = round(H * 1.02); e = round(h * 0.045); x = (w - len(n) * L - (len(n) - 1) * e) // 2; y = (h - H) // 2
    for k in n:
        m = Image.new("L", (L * 2, H * 2)); ImageDraw.Draw(m).rounded_rectangle([0, 0, L * 2 - 1, H * 2 - 1], H * 0.22, fill=255); m = m.resize((L, H), Image.LANCZOS); o = Image.new("RGBA", i.size); o.paste((40, 14, 8, 150), (x, y + h // 40), m); i = Image.alpha_composite(i, o.filter(ImageFilter.GaussianBlur(h // 50))); i.paste(vignette(k, L, H), (x, y), m); x += L + e
    return i.convert("RGB")
ecrire(A, {}); pile("App Icon", [(1, (400, 240)), (2, (800, 480))]); pile("App Icon - App Store", [(1, (1280, 768))])
jeu(f"{B}/Top Shelf Image.imageset", etagere, [(1, (1920, 720)), (2, (3840, 1440))]); jeu(f"{B}/Top Shelf Image Wide.imageset", etagere, [(1, (2320, 720)), (2, (4640, 1440))])
ecrire(B, {"assets": [{"filename": "App Icon - App Store.imagestack", "idiom": "tv", "role": "primary-app-icon", "size": "1280x768"}, {"filename": "App Icon.imagestack", "idiom": "tv", "role": "primary-app-icon", "size": "400x240"}, {"filename": "Top Shelf Image Wide.imageset", "idiom": "tv", "role": "top-shelf-image-wide", "size": "2320x720"}, {"filename": "Top Shelf Image.imageset", "idiom": "tv", "role": "top-shelf-image", "size": "1920x720"}]})
