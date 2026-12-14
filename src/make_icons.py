import cairocffi as cairo, math, os
OUT='/home/claude/football'
def draw_mark(ctx, cx, cy, s):
    """Football + CGL wordmark centered at cx,cy; s = overall size (fits in s x s)."""
    # football
    ctx.save(); ctx.translate(cx, cy - s*0.12); ctx.rotate(-math.radians(28))
    rx, ry = s*0.36, s*0.20
    ctx.save(); ctx.scale(rx, ry); ctx.arc(0,0,1,0,2*math.pi); ctx.restore()
    g = cairo.LinearGradient(0,-ry,0,ry); g.add_color_stop_rgb(0,0.66,0.36,0.15); g.add_color_stop_rgb(1,0.45,0.22,0.08)
    ctx.set_source(g); ctx.fill_preserve(); ctx.set_source_rgb(0.18,0.09,0.03); ctx.set_line_width(s*0.018); ctx.stroke()
    # end stripes
    ctx.set_source_rgb(1,1,1); ctx.set_line_width(s*0.022)
    for x in (-rx*0.62, rx*0.62):
        h = ry*math.sqrt(1-(x/rx)**2)*0.92
        ctx.move_to(x, -h); ctx.line_to(x, h); ctx.stroke()
    # laces
    ctx.set_line_width(s*0.02); ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ctx.move_to(-rx*0.32, 0); ctx.line_to(rx*0.32, 0); ctx.stroke()
    for i in range(-2,3):
        x = i*rx*0.13; ctx.move_to(x, -ry*0.2); ctx.line_to(x, ry*0.2); ctx.stroke()
    ctx.restore()
    # CGL wordmark
    ctx.select_font_face('Inter', cairo.FONT_SLANT_ITALIC, cairo.FONT_WEIGHT_BOLD)
    try:
        face = cairo.ToyFontFace('Inter Black', cairo.FONT_SLANT_ITALIC, cairo.FONT_WEIGHT_BOLD); ctx.set_font_face(face)
    except Exception: pass
    fs = s*0.30; ctx.set_font_size(fs)
    xb,yb,ew,eh,_,_ = ctx.text_extents('CGL'); tx = cx - ew/2 - xb; ty = cy + s*0.36
    ctx.set_source_rgb(0.86,0.15,0.15); ctx.move_to(tx + s*0.022, ty + s*0.022); ctx.show_text('CGL')
    ctx.move_to(tx, ty); ctx.text_path('CGL'); ctx.set_source_rgb(1,1,1); ctx.fill_preserve()
    ctx.set_source_rgb(0.06,0.09,0.16); ctx.set_line_width(s*0.008); ctx.stroke()
def bg(ctx, w, h):
    ctx.set_source_rgb(0.06,0.09,0.16); ctx.rectangle(0,0,w,h); ctx.fill()
    ctx.save(); ctx.set_source_rgba(0.09,0.40,0.20,0.35); step = max(w,h)/9
    for i in range(-12, 24, 2):
        ctx.move_to(i*step, 0); ctx.line_to(i*step+step, 0); ctx.line_to(i*step+step+h, h); ctx.line_to(i*step+h, h); ctx.close_path()
    ctx.fill(); ctx.restore()
def icon(size, name, safe=0.80, round_=False):
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, size, size); ctx = cairo.Context(surf)
    ctx.set_antialias(cairo.ANTIALIAS_BEST)
    bg(ctx, size, size)
    draw_mark(ctx, size/2, size/2, size*safe)
    surf.write_to_png(os.path.join(OUT, name))
icon(512, 'icons/icon-512.png', 0.86)
icon(192, 'icons/icon-192.png', 0.86)
icon(512, 'icons/maskable-512.png', 0.66)       # content inside the 80% safe circle
icon(192, 'icons/maskable-192.png', 0.66)
icon(180, 'icons/apple-touch-icon.png', 0.84)
icon(32, 'icons/favicon-32.png', 0.95)
# iOS launch screens: (css width, css height, dpr)
SPL = [(375,667,2),(390,844,3),(393,852,3),(414,896,2),(414,896,3),(428,926,3),(430,932,3),(375,812,3),(360,780,3)]
for w,h,r in SPL:
    W,H = w*r, h*r
    surf = cairo.ImageSurface(cairo.FORMAT_RGB24, W, H); ctx = cairo.Context(surf)
    bg(ctx, W, H); draw_mark(ctx, W/2, H*0.44, W*0.55)
    ctx.select_font_face('Inter', cairo.FONT_SLANT_ITALIC, cairo.FONT_WEIGHT_BOLD); ctx.set_font_size(W*0.075)
    t='GRIDIRON FRANCHISE'; xb,yb,ew,eh,_,_=ctx.text_extents(t); ctx.set_source_rgb(0.98,0.80,0.08); ctx.move_to(W/2-ew/2-xb, H*0.66); ctx.show_text(t)
    surf.write_to_png(os.path.join(OUT, f'splash/launch-{w}x{h}@{r}x.png'))
print('ok')
