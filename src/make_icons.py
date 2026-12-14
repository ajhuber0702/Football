# Gridiron Franchise icons + launch screens (shield-helmet mark).  python3 src/make_icons.py
import os, subprocess, tempfile, cairocffi as cairo
from PIL import Image
SRC = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.dirname(SRC)
import sys; sys.path.insert(0, SRC); import brand_mark as BM
H = lambda h: tuple(int(h[i:i+2], 16)/255 for i in (1, 3, 5))
def render(svg, px):
    with tempfile.NamedTemporaryFile('w', suffix='.svg', delete=False) as f: f.write(svg)
    out = f.name + '.png'; subprocess.run(['rsvg-convert', '-w', str(px), '-h', str(px), f.name, '-o', out], check=True)
    im = Image.open(out).convert('RGBA'); os.remove(f.name); os.remove(out); return im
B = os.path.join(SRC, 'brand')
ICON = Image.open(os.path.join(B, 'icon.png')).convert('RGB'); MARK = Image.open(os.path.join(B, 'mark.png')).convert('RGBA')
FAV = Image.open(os.path.join(B, 'favicon.png')).convert('RGB')
NAVY_BG = ICON.getpixel((8, 8))
def icon(px, name): ICON.resize((px, px), Image.LANCZOS).save(os.path.join(OUT, name))
def maskable(px, name):
    c = Image.new('RGB', (px, px), NAVY_BG); m = int(px*.80); c.paste(ICON.resize((m, m), Image.LANCZOS), ((px-m)//2, (px-m)//2)); c.save(os.path.join(OUT, name))
icon(512, 'icons/icon-512.png'); icon(192, 'icons/icon-192.png'); icon(180, 'icons/apple-touch-icon.png')
maskable(512, 'icons/maskable-512.png'); maskable(192, 'icons/maskable-192.png')
FAV.resize((32, 32), Image.LANCZOS).save(os.path.join(OUT, 'icons/favicon-32.png'))
MARK.resize((512, 512), Image.LANCZOS).save(os.path.join(OUT, 'brand/mark.webp'), quality=92, method=6)
def text_c(ctx, t, x, y, face, size, rgb, track=0, bold=False):
    ctx.select_font_face(face, cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD if bold else cairo.FONT_WEIGHT_NORMAL); ctx.set_font_size(size)
    ws = [ctx.text_extents(c)[4] for c in t]; cx = x - (sum(ws) + track*(len(t)-1))/2; ctx.set_source_rgb(*rgb)
    for c, w in zip(t, ws): ctx.move_to(cx, y); ctx.show_text(c); cx += w + track
SPL = [(375,667,2),(390,844,3),(393,852,3),(414,896,2),(414,896,3),(428,926,3),(430,932,3),(375,812,3),(360,780,3)]
markcache = {}
for w, h, r in SPL:
    W, Hh = w*r, h*r; ms = int(W*.56)
    surf = cairo.ImageSurface(cairo.FORMAT_RGB24, W, Hh); ctx = cairo.Context(surf)
    g = cairo.RadialGradient(W*.5, Hh*.38, 0, W*.5, Hh*.45, Hh*.7); g.add_color_stop_rgb(0, *H('#14306E')); g.add_color_stop_rgb(1, *H(BM.DEEP))
    ctx.set_source(g); ctx.paint()
    top = Hh*.38 - ms/2
    text_c(ctx, 'GRIDIRON', W/2, top + ms + W*.17, 'Anton', W*.15, H(BM.CHALK), W*.004)
    text_c(ctx, 'FRANCHISE', W/2, top + ms + W*.255, 'DM Sans', W*.042, H(BM.ORANGE), W*.022, True)
    surf.write_to_png('/tmp/spl.png')
    base = Image.open('/tmp/spl.png').convert('RGBA')
    if ms not in markcache: markcache[ms] = MARK.resize((ms, ms), Image.LANCZOS)
    base.alpha_composite(markcache[ms], (int(W/2 - ms/2), int(top)))
    base.convert('RGB').save(os.path.join(OUT, f'splash/launch-{w}x{h}@{r}x.png'))
print('ok')
