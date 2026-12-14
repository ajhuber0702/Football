# Gridiron Franchise

An arcade American football game with a full franchise mode, built for phones.
Pick one of eight fictional teams in the Continental Gridiron League, call plays,
and run the front office: scouting, the draft, free agency, coaches, the salary cap.

## Play
Open `index.html` in a browser, or visit the Vercel deployment.

## Saves
Saves live in the browser's local storage. Use **☰ → Download save file** to back up,
and **Load save file** on the title screen to restore.

## Develop
The game is one static HTML file built from the sources in `src/`:

```
python3 build.py   # rebuilds index.html from src/
```

No build step is needed on Vercel; it serves `index.html` as a static site.
