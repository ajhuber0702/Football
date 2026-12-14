import sys
NAVY='#0B1E4F'; DEEP='#081638'; ORANGE='#F26A1B'; CHALK='#F8FAFC'; GOLD='#FACC15'; STEEL='#C7D2E0'
def star(cx,cy,R,r):
    import math
    pts=[]
    for i in range(10):
        a=-math.pi/2+i*math.pi/5; rr=R if i%2==0 else r
        pts.append(f'{cx+rr*math.cos(a):.2f},{cy+rr*math.sin(a):.2f}')
    return 'M'+' L'.join(pts)+'Z'
def mark(uid='m'):
    shield='M50 6 L85 17 V46 C85 70 70 84.5 50 94 C30 84.5 15 70 15 46 V17 Z'
    inner ='M50 13 L78.6 22 V46.3 C78.6 66 66.5 78 50 86.3 C33.5 78 21.4 66 21.4 46.3 V22 Z'
    shell ='M38 52 C37 38 47.5 28 60.5 28 C73.5 28 82 38 82 51.5 C82 60 78.5 66 72.5 70 L59 70 C56 70 54.5 68.6 54 66 L53 61 L43 61 C40 61 38.3 57.5 38 52 Z'
    stripe='M44.5 42.5 C49.5 36.5 55 34.6 60.5 34.6 C69.5 34.6 75.6 40 77.8 48'
    cage=(f'<g fill="none" stroke="{ORANGE}" stroke-linecap="round" stroke-linejoin="round">'
          f'<path d="M45 47.5 C37 47.5 31.5 50.5 31.5 56.5 C31.5 64.5 37.5 71 48 71" stroke-width="3.4"/>'
          f'<path d="M32.2 55.5 H52.5M34.6 64.3 H54" stroke-width="2.8"/><path d="M40.5 48.2 V70.3" stroke-width="2.6"/></g>')
    return (f'<defs><clipPath id="{uid}c"><path d="{shell}"/></clipPath></defs>'
            f'<path d="{shield}" fill="{DEEP}" stroke="{CHALK}" stroke-width="3.2" stroke-linejoin="round"/>'
            f'<path d="{inner}" fill="none" stroke="{ORANGE}" stroke-width="3.2" stroke-linejoin="round"/>'
            f'<g transform="translate(50 51) scale(.86) translate(-56.5 -49.5)"><path d="{shell}" fill="{CHALK}"/>'
            f'<path d="{stripe}" fill="none" stroke="{ORANGE}" stroke-width="4.4" stroke-linecap="round" clip-path="url(#{uid}c)"/>'
            f'<path d="{shell}" fill="none" stroke="{DEEP}" stroke-width="1.2"/>'
            f'<circle cx="65" cy="56" r="2.5" fill="{DEEP}"/>'
            f'<path d="{star(66.5,44.5,7.6,3.1)}" fill="{GOLD}" stroke="{DEEP}" stroke-width="0.9" stroke-linejoin="round"/>' + cage + '</g>')
def svg(tile=False, pad=0):
    bg=f'<rect width="100" height="100" fill="{NAVY}"/>' if tile else ''
    vb=f'{-pad} {-pad} {100+2*pad} {100+2*pad}'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}">{bg.replace("width=\"100\" height=\"100\"", f"x=\"{-pad}\" y=\"{-pad}\" width=\"{100+2*pad}\" height=\"{100+2*pad}\"")}{mark()}</svg>'
if __name__=='__main__':
    open('markB.svg','w').write(svg())
    open('markB-tile.svg','w').write(svg(True,6))
