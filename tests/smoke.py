"""Browser smoke test for Gridiron Franchise.
Usage (from the repo root, after `python3 build.py`):
    pip install playwright --break-system-packages && python3 -m playwright install chromium
    python3 tests/smoke.py
Serves the built site on a local port, plays through the main flows on a phone-sized screen
and exits non-zero if anything throws. Prints a short report.
"""
import asyncio, json, os, subprocess, sys, time
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 8791

async def main():
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT)], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1)
    report, errs = {}, []
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch()
            pg = await b.new_page(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
            pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto(f'http://localhost:{PORT}/'); await pg.wait_for_timeout(800)
            # never hit the real server from tests
            await pg.evaluate("window.fetch = async () => ({ ok: true, json: async () => ({ ok: true, id: 1, items: [] }) }); 0")
            await pg.click('text=New Franchise'); await pg.click('text=Classic 8'); await pg.click('text=Choose Forgers'); await pg.click('text=Start franchise'); await pg.wait_for_timeout(300)
            async def got_it():
                while await pg.locator('#modal.open button:has-text("Got it")').count():
                    await pg.locator('#modal.open button:has-text("Got it")').first.click(); await pg.wait_for_timeout(150)
            await got_it()
            await pg.click('button:has-text("Start the season")'); await pg.wait_for_timeout(300); await got_it()
            await pg.evaluate("INBOX.setPopups('off')")
            # sim two weeks
            for w in range(2):
                await got_it(); await pg.click('button:text-is("SIM")'); await pg.wait_for_timeout(500)
                if await pg.locator('button:has-text("Continue")').count(): await pg.click('button:has-text("Continue")'); await pg.wait_for_timeout(300)
            report['record'] = await pg.evaluate("JSON.stringify(S.teams[S.user].rec)")
            # play: offense snaps (run + pass with catch timing), a live defensive drive, then a sim
            await got_it(); await pg.click('text=▶ PLAY'); await pg.wait_for_timeout(1000)
            report['offense'] = await pg.evaluate("""() => { VIEW.running = false; const out = [];
              for (const name of ['HB DIVE', 'QUICK SLANTS', 'FOUR VERTS']) { if (!availablePlays().includes(name)) continue;
                G.state = 'BETWEEN'; G.drive = { los: 35, firstLine: 45, down: 1, startY: 35, ballX: 26.67, plays: 0 }; G.clock = 120;
                toPlaySelect(); choosePlay(name); for (let k = 0; k < 50; k++) tick(1/60); snap();
                for (let k = 0; k < 600 && G.state === 'LIVE'; k++) {
                  if (PLAYS[name].type === 'pass' && G.t > 1.2 && G.ball.holder === ent('QB')) throwTo(ent('WR1'));
                  if (G.ball.state === 'air' && G.ball.timing && G.ball.t > G.ball.dur - 0.1) catchPress();
                  tick(1/60); }
                out.push(name + ':' + G.deadReason); }
              return out.join(' '); }""")
            report['defense'] = await pg.evaluate("""() => { G.state = 'BETWEEN'; G.clock = 9999; runOppDrive(false); DEF.start(); let plays = 0;
              for (let k = 0; k < 60 * 120 && G.def; k++) { if (G.state === 'PRE_SNAP') { snap(); plays++; } tick(1/60); }
              return 'plays ' + plays + ' ended ' + !G.def + ' state ' + G.state; }""")
            report['simDrive'] = await pg.evaluate("""() => { G.state = 'BETWEEN'; G.clock = 9999; runOppDrive(false); DEF.start(); DEF.simRest(); return G.state; }""")
            VIEW_ok = await pg.evaluate("[isFinite(G.camY), isFinite(G.camX), isFinite(VIEW.ppy)].every(Boolean)")
            report['camera_ok'] = VIEW_ok
            # suggestions panel opens
            await pg.evaluate("VIEW.running = true; G.paused = true; SUGGEST.open('idea'); 0"); await pg.wait_for_timeout(300)
            report['suggest_panel'] = await pg.locator('#sugText').count() == 1
            await b.close()
    finally:
        srv.terminate()
    report['errors'] = errs
    print(json.dumps(report, indent=1))
    ok = not errs and report.get('camera_ok') and report.get('suggest_panel')
    print('SMOKE', 'PASS' if ok else 'FAIL')
    sys.exit(0 if ok else 1)

asyncio.run(main())
