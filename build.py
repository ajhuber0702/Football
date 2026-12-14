# Rebuilds the site from src/:  python3 build.py
#   index.html  (game + PWA tags)   sw.js  (service worker, versioned by content)
import os, hashlib
os.chdir(os.path.dirname(os.path.abspath(__file__)))
js = "\n".join(open(os.path.join("src", f)).read() for f in ["core.js", "expansion.js", "trades.js", "game.js", "special.js", "logos.js", "logos2.js", "cloud.js", "ui.js", "tradeui.js"])
js = js.replace("</script", "<\\/script")
SPLASH = [(375,667,2),(390,844,3),(393,852,3),(414,896,2),(414,896,3),(428,926,3),(430,932,3),(375,812,3),(360,780,3)]
pwa = "\n".join([
  '<script>window.LOGO_IMG_BASE = "/logos/";</script>',
  '<link rel="manifest" href="/manifest.webmanifest">',
  '<link rel="icon" type="image/png" sizes="32x32" href="/icons/favicon-32.png">',
  '<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">',
  '<meta name="apple-mobile-web-app-capable" content="yes">',
  '<meta name="mobile-web-app-capable" content="yes">',
  '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">',
  '<meta name="apple-mobile-web-app-title" content="Gridiron">',
  '<meta name="application-name" content="Gridiron">',
  '<meta name="format-detection" content="telephone=no">',
] + [f'<link rel="apple-touch-startup-image" media="(device-width: {w}px) and (device-height: {h}px) and (-webkit-device-pixel-ratio: {r}) and (orientation: portrait)" href="/splash/launch-{w}x{h}@{r}x.png">' for w,h,r in SPLASH])
html = open("src/shell.html").read().replace("/*__SCRIPT__*/", js).replace("<!--PWA-->", pwa).replace("/*__FONTS__*/", open("src/fonts.css").read())
open("index.html", "w").write(html)
ver = hashlib.sha1(html.encode()).hexdigest()[:10]
open("sw.js", "w").write(open("src/sw.template.js").read().replace("__VERSION__", ver))
print("built index.html and sw.js (cache", ver + ")")
