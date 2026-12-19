import time
# Rebuilds the site from src/:  python3 build.py
#   index.html  (game + PWA tags)   sw.js  (service worker, versioned by content)
import os, hashlib, re, json
os.chdir(os.path.dirname(os.path.abspath(__file__)))
js = "\n".join(open(os.path.join("src", f)).read() for f in ["core.js", "weather.js", "expansion.js", "trades.js", "game.js", "special.js", "logos.js", "logos2.js", "cloud.js", "ui.js", "tradeui.js", "playbook.js", "h2h.js", "offseason.js", "inbox.js", "defense.js", "upgrades.js", "gm.js", "suggest.js"])
js = js.replace("</script", "<\\/script")
def V(path):  # cache-busting version stamp from the file's bytes
    return "/" + path + "?v=" + hashlib.sha1(open(path, "rb").read()).hexdigest()[:8]
LOGO_FILES = ' '.join(sorted(f[:-5] for f in os.listdir('logos') if f.endswith('.webp')))
js = js.replace('__LOGO_FILES__', LOGO_FILES)
LOGO_VER = hashlib.sha1(b''.join(open('logos/' + f, 'rb').read() for f in sorted(os.listdir('logos')))).hexdigest()[:8]
SFX_VER = hashlib.sha1(b''.join(open('sfx/' + f, 'rb').read() for f in sorted(os.listdir('sfx')))).hexdigest()[:8]
SPLASH = [(375,667,2),(390,844,3),(393,852,3),(414,896,2),(414,896,3),(428,926,3),(430,932,3),(375,812,3),(360,780,3)]
# App version (shown at the bottom of the title screen) lives in VERSION as MAJOR.MINOR, e.g. 1.4.
#   python3 build.py minor   -> bump the minor number (1.4 -> 1.5) for a normal update, then build
#   python3 build.py major   -> bump the major number and reset minor (1.9 -> 2.0) for a big update, then build
#   python3 build.py         -> just build, version unchanged
import sys
_maj, _min = (int(x) for x in open('VERSION').read().strip().split('.'))
if 'major' in sys.argv[1:]: _maj, _min = _maj + 1, 0
elif 'minor' in sys.argv[1:]: _min += 1
open('VERSION', 'w').write(f'{_maj}.{_min}\n')
APP_VER = f'v{_maj}.{_min}'
pwa = "\n".join([
  '<meta name="cgl-build" content="' + time.strftime('%Y-%m-%d %H:%M') + '">',
  '<script>window.APP_VER = "' + APP_VER + '"; window.LOGO_IMG_BASE = "/logos/"; window.SFX_BASE = "/sfx/"; window.SFX_VER = "' + SFX_VER + '"; window.LOGO_VER = "' + LOGO_VER + '";</script>',
  '<link rel="manifest" href="' + V("manifest.webmanifest") + '">',
  '<link rel="icon" type="image/png" sizes="32x32" href="' + V("icons/favicon-32.png") + '">',
  '<link rel="apple-touch-icon" href="' + V("icons/apple-touch-icon.png") + '">',
  '<meta name="apple-mobile-web-app-capable" content="yes">',
  '<meta name="mobile-web-app-capable" content="yes">',
  '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">',
  '<meta name="apple-mobile-web-app-title" content="Gridiron">',
  '<meta name="application-name" content="Gridiron">',
  '<meta name="format-detection" content="telephone=no">',
] + [f'<link rel="apple-touch-startup-image" media="(device-width: {w}px) and (device-height: {h}px) and (-webkit-device-pixel-ratio: {r}) and (orientation: portrait)" href="{V(f'splash/launch-{w}x{h}@{r}x.png')}">' for w,h,r in SPLASH])
html = open("src/shell.html").read().replace("/*__SCRIPT__*/", js).replace("<!--PWA-->", pwa).replace("/*__FONTS__*/", open("src/fonts.css").read())
open("index.html", "w").write(html)
ver = hashlib.sha1(html.encode()).hexdigest()[:10]
man = json.load(open("manifest.webmanifest"))
for ic in man["icons"]: ic["src"] = V(ic["src"].split("?")[0].lstrip("/"))
open("manifest.webmanifest", "w").write(json.dumps(man, indent=2))
sw = open("src/sw.template.js").read().replace("__VERSION__", ver).replace("__LOGO_VER__", LOGO_VER).replace("__LOGO_FILES__", LOGO_FILES)
for p in ["icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png", "icons/favicon-32.png"]:
    sw = sw.replace("'/" + p + "'", "'" + V(p) + "'")
open("sw.js", "w").write(sw)
print("built index.html and sw.js (cache", ver + ")")
