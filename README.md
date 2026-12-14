# Gridiron Franchise

An arcade American football game with a full franchise mode, built for phones.
Pick one of eight fictional teams in the Continental Gridiron League, call plays,
and run the front office: scouting, the draft, free agency, coaches, the salary cap.

## Play
Open `index.html` in a browser, or visit the Vercel deployment.

## Install as an app
Open the site on your phone and tap **📲 Install app** on the title screen (Android/Chrome),
or in Safari tap **Share → Add to Home Screen**. It launches full screen and works offline.

## Saves
Saves live in the browser's local storage. Use **☰ → Download save file** to back up,
and **Load save file** on the title screen to restore.

## Develop
The game is one static HTML file built from the sources in `src/`:

```
python3 build.py          # rebuilds index.html and sw.js from src/
python3 src/make_icons.py # redraws icons/ and splash/ (needs cairocffi)
```

No build step is needed on Vercel; it serves `index.html` as a static site.
