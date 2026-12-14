# Rebuilds index.html from the sources in src/ (python3 build.py)
import os
os.chdir(os.path.dirname(os.path.abspath(__file__)))
js = "\n".join(open(os.path.join("src", f)).read() for f in ["core.js", "game.js", "cloud.js", "ui.js"])
js = js.replace("</script", "<\\/script")
open("index.html", "w").write(open("src/shell.html").read().replace("/*__SCRIPT__*/", js))
print("built index.html")
