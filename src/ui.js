/* =====================================================================
   18. MANAGEMENT UI (DOM)
   ===================================================================== */
const $ = s => document.querySelector(s);
const UI = {
  tab: 'home', sub: {}, slot: 1, sort: { key: 'ovr', dir: -1 }, scoutPos: 'ALL', scoutLvl: 'ALL', scoutCollege: 'ALL', exhibitionBackup: null,
  /* ---------- helpers ---------- */
  // on/off switch row: label (+ optional small line under it) on the left, sliding switch on the right
  sw(label, on, onchange, opts = {}) {
    return `<label class="swrow${opts.chip ? ' chip' : ''}${opts.cls ? ' ' + opts.cls : ''}"><span class="swl">${label}${opts.sub ? `<small>${opts.sub}</small>` : ''}</span><input type="checkbox" class="sw" role="switch"${opts.id ? ` id="${opts.id}"` : ''}${on ? ' checked' : ''}${onchange ? ` onchange="${onchange}"` : ''}></label>`;
  },
  setSound(on) { AUDIO.setMuted(!on); try { localStorage.setItem('cgl_muted', AUDIO.muted ? '1' : '0'); } catch (e) {} },
  html(el, h) {
    const e = typeof el === 'string' ? $(el) : el; e.innerHTML = h; UI.fitTabs(e);
    // a message card in the game (halftime, flag, after the TD...) sits above the play controls, and the tip bubble goes away
    if (e.id === 'gOverlay') { const card = !!e.querySelector('.oppcard'); e.classList.toggle('front', card); if (card) UI.hint(''); }
  },
  // sub-tab rows stay on one line: they scroll sideways with a fade at the edge when they don't fit
  fitTabs(root) {
    if (!root || !root.querySelectorAll) return;
    root.querySelectorAll('.subtabs').forEach(r => {
      const upd = () => { const more = r.scrollWidth > r.clientWidth + 1; r.classList.toggle('more', more); r.classList.toggle('end', more && r.scrollLeft + r.clientWidth >= r.scrollWidth - 2); };
      const on = r.querySelector('button.on'); if (on && r.scrollWidth > r.clientWidth) r.scrollLeft = Math.max(0, on.offsetLeft - r.offsetLeft - 24);
      upd(); if (!r._tabsHooked) { r._tabsHooked = 1; r.addEventListener('scroll', upd, { passive: true }); }
    });
  },
  toast(msg, kind) { const t = $('#toast'); t.textContent = msg; t.className = 'show ' + (kind || '') + (typeof VIEW !== 'undefined' && VIEW.running ? ' top' : ''); clearTimeout(UI._tt); UI._tt = setTimeout(() => t.className = '', 1800); },
  theme() {
    const t = S && S.teams[S.user]; if (!t) return;
    const r = document.documentElement.style;
    r.setProperty('--team-primary', t.primary); r.setProperty('--team-secondary', t.secondary); r.setProperty('--team-accent', t.accent);
    r.setProperty('--on-primary', contrast(t.primary, '#FFFFFF') >= 4.5 ? '#FFFFFF' : '#0F172A');
    const bb = [t.primary, t.accent].find(c => c && c[0] === '#' && contrast(c, '#111827') >= 1.8) || UI.brighten(t.primary, '#111827', 2.2);
    r.setProperty('--btn-bg', bb); r.setProperty('--btn-fg', contrast(bb, '#FFFFFF') >= 4.5 ? '#FFFFFF' : '#0F172A');
    r.setProperty('--accent-safe', contrast(t.accent, '#111827') >= 3 ? t.accent : '#FACC15');
    // one selection color across the app: the team's button color, and a text-safe version of it for outlines and icons
    r.setProperty('--sel', bb); r.setProperty('--on-sel', contrast(bb, '#FFFFFF') >= 4.5 ? '#FFFFFF' : '#0F172A');
    r.setProperty('--sel-text', UI.brighten(bb, '#0F172A', 3));
  },
  // mix a color toward white until it reads on the given background
  brighten(c, bg, min) { const [r, g, b] = hexRgb(c); for (let k = 0; k <= 10; k++) { const m = v => Math.round(v + (255 - v) * k / 10).toString(16).padStart(2, '0'), h = '#' + m(r) + m(g) + m(b); if (contrast(h, bg) >= min) return h; } return '#F8FAFC'; },
  themeReset() { const r = document.documentElement.style; ['--team-primary', '--team-secondary', '--team-accent', '--on-primary', '--btn-bg', '--btn-fg', '--accent-safe', '--sel', '--on-sel', '--sel-text'].forEach(k => r.removeProperty(k)); },
  money(x) { return `<span class="num ${x < 0 ? 'neg' : ''}">${fmtM(x)}</span>`; },
  ovrBadge(v, range) {
    const cls = v >= 85 ? 'gold' : v >= 75 ? 'green' : v >= 65 ? 'gray' : 'red';
    return range ? `<span class="ovr range ${cls}">${range[0]}–${range[1]}</span>` : `<span class="ovr ${cls}">${v}</span>`;
  },
  bar(v, max = 99, color) { return `<span class="bar" role="meter" aria-valuenow="${Math.round(v)}" aria-valuemax="${max}"><i style="width:${clamp(v / max * 100, 0, 100)}%;${color ? 'background:' + color : ''}"></i></span>`; },
  autosave() { if (!S || S.exhibition) return; S.slot = UI.slot; UI._savedAt = Date.now(); const tag = document.getElementById('saveTag'); if (tag) { tag.textContent = '✓ Saved'; tag.classList.remove('flash'); void tag.offsetWidth; tag.classList.add('flash'); } if (!saveGame(UI.slot)) UI.toast('Could not save on this device (storage full?)', 'bad'); cloudQueue(UI.slot); },
  cloudLabel() { const st = CLOUD.status; if (st === 'unavailable') return UI.standalone() ? (PWA.installed() ? 'Saves are kept in this app on your phone. Use Download save file in the ☰ menu for a backup.' : 'Saves are kept in this browser. Use Download save file in the ☰ menu for a backup.') : 'Cloud save is unavailable here, so saves stay on this device only. Use Export save for a backup.'; if (st === 'connecting') return 'Connecting to cloud save…'; if (st === 'saving') return 'Saving to your Claude account…'; if (st === 'error') return CLOUD.lastErr; if (CLOUD.lastOk) return 'Saved to your Claude account at ' + new Date(CLOUD.lastOk).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) + '.'; return 'Cloud save is on. Your saves are stored privately in your Claude account.'; },
  cloudChanged() { const el = document.getElementById('cloudStatus'); if (el) { el.textContent = UI.cloudLabel(); el.className = 'cloudline ' + CLOUD.status; } if (UI._onTitle && !document.querySelector('#modal.open')) UI.title(); },
  sheet(h) { const m = $('#modal'); m.innerHTML = `<div class="sheet-bg" onclick="UI.closeSheet()"></div><div class="sheet">${h}</div>`; m.className = 'open'; UI.sheetDrag(m.querySelector('.sheet')); },
  // iOS sheets: pull down from the top to close
  sheetDrag(sh) {
    if (!sh) return; let y0 = null, dy = 0, pid = null, cap = false;
    const skip = t => t.closest('input,textarea,select,.sw,.pd-field,.posgrid,.pbgrid');
    const move = d => { dy = d; sh.classList.add('drag'); sh.style.transform = `translateY(${Math.max(0, d)}px)`; };
    const finish = () => { y0 = null; cap = false; sh.classList.remove('drag');
      if (dy > Math.min(140, sh.offsetHeight * 0.25)) { sh.style.transform = 'translateY(100%)'; setTimeout(() => { if (sh.isConnected) UI.closeSheet(); }, 200); }
      else sh.style.transform = ''; dy = 0; };
    // touch (phones): only when the sheet is scrolled to the top and the finger moves down; otherwise it scrolls as usual
    sh.addEventListener('touchstart', e => { if (e.touches.length !== 1 || skip(e.target)) { y0 = null; return; } y0 = e.touches[0].clientY; dy = 0; }, { passive: true });
    sh.addEventListener('touchmove', e => { if (y0 == null) return; const d = e.touches[0].clientY - y0;
      if (sh.scrollTop <= 0 && (d > 0 || sh.classList.contains('drag'))) { if (e.cancelable) e.preventDefault(); move(d); } else if (!sh.classList.contains('drag')) y0 = null; }, { passive: false });
    sh.addEventListener('touchend', () => { if (y0 != null || sh.classList.contains('drag')) finish(); });
    sh.addEventListener('touchcancel', () => { if (sh.classList.contains('drag')) { dy = 0; finish(); } });
    // mouse (desktop testing)
    sh.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || sh.scrollTop > 0 || skip(e.target)) return; y0 = e.clientY; dy = 0; pid = e.pointerId; });
    sh.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || y0 == null || e.pointerId !== pid) return; const d = e.clientY - y0;
      if (d > 6) { if (!cap) { cap = true; try { sh.setPointerCapture(pid); } catch (_) {} } move(d); } else if (d < -4) { y0 = null; sh.style.transform = ''; } });
    const end = e => { if (e.pointerType !== 'mouse' || y0 == null || e.pointerId !== pid) return; finish(); };
    sh.addEventListener('pointerup', end); sh.addEventListener('pointercancel', end);
  },
  closeSheet() {
    $('#modal').className = ''; $('#modal').innerHTML = '';
    if (UI._sugResume) { UI._sugResume = false; if (typeof G !== 'undefined' && G && G.paused) { G.paused = false; UI.togglePause(); } }   // back to the pause menu
  },
  // iOS alert: title, message, Cancel | action (red for destructive actions)
  confirm(title, body, okLabel, fn) {
    UI._confirmFn = fn; const destr = /release|delete|cut|quit|fire|reset|remove|discard|overwrite/i.test(okLabel);
    const m = $('#modal'); m.innerHTML = `<div class="sheet-bg" onclick="UI.closeSheet()"></div><div class="ios-alert" role="alertdialog"><div class="ia-body"><h3>${title}</h3><p>${body}</p></div><div class="ia-btns"><button onclick="UI.closeSheet()">Cancel</button><button class="${destr ? 'destr' : ''}" onclick="UI.closeSheet();UI._confirmFn()">${okLabel}</button></div></div>`; m.className = 'open';
  },

  /* ---------- title & setup ---------- */
  title() {
    UI.stopGame(); UI.themeReset(); document.body.classList.add('dark-title'); UI._onTitle = true;
    const hasAny = [1, 2, 3].some(s => slotBest(s));
    UI.html('#app', `<div class="title-screen"><div class="stripes"></div>
      <div class="title-inner">
        ${brandLockup(132)}
        <p class="brand-tag">Call the plays. Run the front office.</p>
        <p class="muted small">Continental Gridiron League</p>
        <div class="col gap title-btns">
          ${hasAny ? `<button class="btn primary big" onclick="UI.continueGame()">Continue</button>` : ''}
          <button class="btn ${hasAny ? '' : 'primary'} big" onclick="UI.newFranchise()">New Franchise</button>
          <div class="title-grid">
          ${typeof H2H !== 'undefined' && H2H.available() ? '<button class="btn" onclick="H2H.lobby()">Play a friend</button>' : ''}
          <button class="btn ghost" onclick="UI.exhibitionSetup()">Exhibition</button>
          ${hasAny ? `<button class="btn ghost" onclick="UI.loadScreen()">Load</button>` : ''}
          <button class="btn ghost" onclick="UI.howTo()">How to Play</button>
        </div>
        </div>
        <div class="lenrow"><span class="small muted">Game length (each half)</span><div class="seg">${['short', 'normal', 'long'].map(k => `<button class="chip ${gameLengthKey() === k ? 'on' : ''}" onclick="UI.setLength('${k}');UI.title()">${k[0].toUpperCase() + k.slice(1)} ${GAME_LENGTHS[k] / 60}:00</button>`).join('')}</div></div>
        <div class="lenrow"><span class="small muted">Difficulty</span><div class="seg">${Object.keys(DIFFS).map(k => `<button class="chip ${diffKey() === k ? 'on' : ''}" onclick="UI.setDiff('${k}');UI.title()">${DIFFS[k].label}</button>`).join('')}</div>${diffKey() === 'dynamic' ? `<span class="small muted">${UI.dynLine()}</span>` : ''}</div>
        <div id="cloudStatus" class="cloudline ${CLOUD.status}">${esc(UI.cloudLabel())}</div>
        <div class="row gap center mt">${UI.sw('Sound', !AUDIO.muted, 'UI.setSound(this.checked)', { chip: true })}${PWA.canOffer() ? `<button class="chip on" onclick="PWA.install()">📲 Install app</button>` : ''}${UI.standalone() ? `<button class="chip" onclick="UI.pickSaveFile()">Load save file</button>` : ''}<button class="chip" onclick="UI.importPrompt()">Import save</button></div>
        <div class="app-ver">${esc(UI.appVersion())}</div>
      </div></div>`);
    UI.fitTitle();
    try { if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (UI._onTitle) UI.fitTitle(); }); } catch (e) {}
  },
  // shrink the title screen step by step until it fits without scrolling (short phones, Safari toolbars)
  fitTitle() {
    const el = document.querySelector('.title-screen'); if (!el) return;
    el.classList.remove('fit1', 'fit2', 'fit3');
    for (let i = 1; i <= 3 && el.scrollHeight > el.clientHeight; i++) el.classList.add('fit' + i);
  },
  appVersion() { return window.APP_VER || 'dev'; },
  toggleMute(btn) { AUDIO.setMuted(!AUDIO.muted); try { localStorage.setItem('cgl_muted', AUDIO.muted ? '1' : '0'); } catch (e) {} if (btn) btn.textContent = AUDIO.muted ? '🔇 Sound off' : '🔊 Sound on'; },
  continueGame() {
    let best = +(localStorage.getItem('cgl_last_slot') || 0), bt = -1;
    for (const s of [1, 2, 3]) { const b = slotBest(s); if (b && (b.last || 0) > bt) { bt = b.last || 0; best = s; } }
    if (best) UI.loadSlot(best); else UI.loadScreen();
  },
  loadScreen() {
    const rows = [1, 2, 3].map(s => {
      const i = slotBest(s);
      if (!i) return `<div class="card slot empty"><b>Slot ${s}</b><span class="muted">Empty</span></div>`;
      const t = teamData(i.abbr) || TEAMS_DATA[0];
      return `<div class="card slot" onclick="UI.loadSlot(${s})">${logoSVG(t, 44)}<div class="grow"><b>${esc(i.team)}</b><div class="muted">Season ${i.season} · ${i.rec} · ${i.phase}</div><div class="muted small">${new Date(i.last).toLocaleString()}${i.cloud ? ' · ☁ in your account' : ' · this device only'}</div></div><button class="chip" onclick="event.stopPropagation();UI.deleteSlot(${s})">Delete</button></div>`;
    }).join('');
    UI._onTitle = false;
    UI.html('#app', `<div class="page"><div class="pagehead"><button class="chip" onclick="UI.title()">← Back</button><h2>Load Franchise</h2></div>${rows}<p id="cloudStatus" class="cloudline ${CLOUD.status}">${esc(UI.cloudLabel())}</p></div>`);
  },
  async loadSlot(s) {
    const b = slotBest(s);
    if (b && b.src === 'cloud') {
      UI.toast('Loading from your Claude account…');
      try { await cloudLoad(s); saveGame(s); UI.slot = s; UI.enterHub(); UI.checkAlerts(); return; }
      catch (e) { if (!loadGame(s)) { UI.toast(e.message || 'Cloud save could not be loaded.', 'bad'); return; } UI.toast('Loaded the copy on this device instead.', 'bad'); UI.slot = s; UI.enterHub(); return; }
    }
    if (loadGame(s)) { UI.slot = s; UI.enterHub(); UI.checkAlerts(); cloudQueue(s); } else UI.toast('Save could not be loaded.', 'bad');
  },
  deleteSlot(s) { UI.confirm('Delete save?', `Slot ${s} will be erased from this device and from your Claude account. This can't be undone.`, 'Delete', async () => { localStorage.removeItem(CONFIG.SAVE_PREFIX + s); await cloudDelete(s); UI.loadScreen(); }); },
  importPrompt() {
    UI.sheet(`<h3>Import Save</h3><p class="muted">Paste an exported save below.</p><textarea id="imp" rows="6" class="input"></textarea>
      <label class="muted">Into slot <select id="impSlot" class="input">${[1, 2, 3].map(s => `<option>${s}</option>`).join('')}</select></label>
      <button class="btn primary" onclick="UI.doImport()">Import</button>`);
  },
  doImport() {
    try { importSave($('#imp').value.trim()); UI.slot = +$('#impSlot').value; UI.autosave(); UI.closeSheet(); UI.enterHub(); UI.toast('Save imported!'); }
    catch (e) { UI.toast('Import failed: ' + e.message, 'bad'); }
  },
  howTo() {
    UI._onTitle = false;
    UI.html('#app', `<div class="page"><div class="pagehead"><button class="chip" onclick="UI.title()">← Back</button><h2>How to Play</h2></div>
      <div class="card"><h3>On the field</h3><ul>
      <li><b>Pick a play</b> from the playbook tabs: Run, Short, Deep, or Option (trick plays). Your OC suggests a play every down based on the situation and the defense. Tap <b>Run it</b> to take his advice.</li>
      <li><b>Snap</b> the ball when you're ready.</li>
      <li><b>Passing:</b> tap a receiver button at the bottom of the screen. <b>Green = open</b>, yellow = tight, red = covered. You can also tap the receiver on the field.</li>
      <li><b>Running:</b> your ball carrier runs upfield and finds the hole on his own. Touch the move pad in the bottom-left corner (or just around it) toward any direction to steer him yourself: hold to keep going, tap for a quick step, slide to change direction; let go to hand control back. Turning the pad off in the pause menu switches to dragging anywhere on the lower part of the screen instead.</li>
      <li><b>Catch timing</b>: after you throw, the game slows down and a ring shrinks onto the landing spot. Tap <b>CATCH</b> (or anywhere) as it closes: green = perfect (big catch boost), yellow = good, too early or no tap = likely drop.</li>
      <li><b>Swat timing</b> (defense): when their QB throws, the game slows down and a ring closes on the landing spot. Tap anywhere on the field as it closes (the TACKLE pad stays a tackle pad) to break the pass up, if one of your defenders is close. The man you're playing reaches it best. If he's right at the catch point and in front of the receiver (between him and the QB), a good swat can become an interception, and a perfect one often does. Too early and the receiver beats you.</li>
      <li><b>Coaching credits (CC)</b>: earned every game, more for wins, TDs and playoff wins. Open one of your players and tap + next to any rating to upgrade it. Higher ratings cost more, and past a player's potential it costs double. Up to 12 upgrades per player per season. You can also spend them in <b>Market → Managing</b>: extra salary cap room for the season, team funds, scout points and facility upgrades.</li>
      <li><b>Defense</b>: when they have the ball, tap <b>PLAY DEFENSE</b> (or sim the drive). Before each snap pick Blitz/Zone/Man and the defender you want, by chip or by tapping him. Drag to move; let go and he plays his assignment. <b>TACKLE pad</b>: tap = dive · swipe up = big hit (more fumbles, bigger whiff) · swipe left/right = dive that way. The small <b>SWITCH</b> button above it takes the man nearest the ball.</li>
      <li><b>MOVES pad</b> (like Madden's right stick): <b>tap</b> = stiff arm · <b>swipe left/right</b> = juke · <b>swipe up</b> = truck · <b>swipe down</b> = dead leg · <b>swipe a half circle</b> = spin. Jukes and dead legs make defenders miss; spin, truck and stiff arm can beat the next tackle. 3 moves per play, no cooldown, so you can chain them.</li>
      <li>Option plays show a <b>HAND OFF</b> or <b>PITCH</b> button.</li>
      <li>4 downs to gain 10 yards. Touchdowns are worth 7. When your drive ends, the opponent's drive is simulated against <b>your defense and your DC</b>.</li></ul></div>
      <div class="card"><h3>Running the franchise</h3><ul>
      <li><b>Salary cap</b> limits player salaries. <b>Team funds</b> (cash) pay coaches, signing bonuses, scouting trips and facilities.</li>
      <li><b>Scout</b> players with Scout Points to reveal their real ratings. Unscouted players only show ranges.</li>
      <li><b>Weather</b> changes games a little. <b>Rain</b>: a slick ball, so more drops, fumbles and wild throws. <b>Snow</b>: slower players, worse footing, shorter kicks. <b>Wind</b>: pushes passes and kicks; the arrow under the scoreboard shows which way, and teams switch ends at halftime. Domes are always calm. Check forecasts on the League › Schedule board.</li>
      <li>Hire an <b>OC and DC</b>. Their scheme changes your playbook and how the league plays.</li>
      <li><b>32-team league</b>: two conferences of four divisions, a 17-game season, 7 teams per conference make the playoffs. <b>Classic league</b>: 8 teams, 14 games, top 4 make the playoffs, and the league grows through expansion. The winner lifts the <b>Continental Cup</b>.</li>
      <li>If team funds fall below −$10M at season end, the owner fires you.</li></ul></div>
      <div class="card"><h3>Keyboard (desktop)</h3><p class="muted">WASD/arrows move · Space snap/juke · Q/E juke · R truck · F spin · C dead leg · X stiff arm · 1–4 throw · P pause</p></div></div>`);
  },
  newFranchise() {
    UI._onTitle = false;
    const slot = [1, 2, 3].find(s => !slotBest(s)) || 1;
    UI.newSlot = slot;
    const kind = UI._leagueKind || 'pro';
    const tmpRatings = UI.previewLeague(kind);
    const toggle = `<div class="seg league-seg"><button class="chip ${kind === 'pro' ? 'on' : ''}" onclick="UI._leagueKind='pro';UI.newFranchise()">32 teams</button><button class="chip ${kind === 'classic' ? 'on' : ''}" onclick="UI._leagueKind='classic';UI.newFranchise()">Classic 8</button></div>`;
    if (kind === 'pro') {
      const divs = []; for (const t of PRO_TEAMS) if (!divs.includes(t.div)) divs.push(t.div);
      const list = divs.map(d => `<div class="card"><h3>${d}</h3>${PRO_TEAMS.filter(t => t.div === d).map(t => `<button class="lrow pro-pick" style="--tp:${t.primary}" onclick="UI.pickTeam('${t.abbr}')">${logoSVG(t, 40)}<span class="grow"><b>${esc(teamLabel(t))}</b><span class="muted small">${esc(t.stadium)} · ${t.fans} fans</span></span><span class="pro-ovr"><b>${tmpRatings[t.abbr].ovr}</b><span class="muted small">OVR</span></span></button>`).join('')}</div>`).join('');
      UI.html('#app', `<div class="page"><div class="pagehead"><button class="chip" onclick="UI.title()">← Back</button><h2>Choose your team</h2></div>
        ${toggle}<p class="muted">32 teams, two conferences, eight divisions. Tap a team. Saving to slot ${slot}${slotBest(slot) ? ' (will overwrite)' : ''}.</p>${list}</div>`);
      return;
    }
    const cards = TEAMS_DATA.map(t => {
      const r = tmpRatings[t.abbr];
      return `<div class="team-card" style="--tp:${t.primary};--ts:${t.secondary};--ta:${t.accent}">
        <div class="tc-top">${logoSVG(t, 96)}<div class="tc-city">${esc(t.city)}</div>${wordmark(t, 30)}</div>
        <div class="tc-body"><div class="slogan">“${esc(t.slogan)}”</div>
        <div class="kv"><span>Stadium</span><b>${esc(t.stadium)}</b></div>
        <div class="kv"><span>Division</span><b>${t.div}</b></div>${t.joined ? `<div class="kv"><span>Founded</span><b>Expansion team · Season ${t.joined}</b></div>` : ''}
        <div class="kv"><span>Fans</span><b>${t.fans}</b></div>
        <div class="kv"><span>Team overall</span><b>${r.ovr}</b></div>
        <div class="kv"><span>Cap space</span><b>${fmtM(r.space)}</b></div>
        <button class="btn primary" style="background:${t.primary};color:${contrast(t.primary, '#fff') >= 4.5 ? '#fff' : '#0F172A'}" onclick="UI.pickTeam('${t.abbr}')">Choose ${esc(teamNick(t))}</button></div></div>`;
    }).join('');
    UI.html('#app', `<div class="page"><div class="pagehead"><button class="chip" onclick="UI.title()">← Back</button><h2>Choose your team</h2></div>
      ${toggle}<p class="muted">8 teams that grow through expansion. Swipe to browse. Saving to slot ${slot}${slotBest(slot) ? ' (will overwrite)' : ''}.</p>
      <div class="carousel">${cards}</div></div>`);
  },
  previewLeague(kind) {
    kind = kind || 'classic';
    UI._previews = UI._previews || {};
    if (UI._previews[kind]) { UI._previewSeed = UI._previews[kind].seed; return UI._previews[kind].out; }
    const seed = (Date.now() ^ 0x9e3779b9) >>> 0; UI._previewSeed = seed;
    newLeague(kind === 'pro' ? PRO_TEAMS[0].abbr : 'IVF', seed);
    const out = {}; for (const t of Object.values(S.teams)) out[t.abbr] = { ovr: teamRatings(t).overall, space: capSpace(t) };
    S = null; UI._previews[kind] = { seed, out }; return out;
  },
  pickTeam(abbr) {
    const t = teamData(abbr), r = UI._previews && UI._previews.pro && UI._previews.pro.out[abbr];
    const info = isProAbbr(abbr) && r ? `<div class="kv"><span>Division</span><b>${t.div}</b></div><div class="kv"><span>Stadium</span><b>${esc(t.stadium)}</b></div><div class="kv"><span>Team overall</span><b>${r.ovr}</b></div><div class="kv"><span>Cap space</span><b>${fmtM(r.space)}</b></div>` : '';
    UI.sheet(`<div class="center">${logoSVG(t, 80)}</div>${info}<h3 class="center">Name your franchise</h3>
      <label class="muted">City <input id="rnCity" class="input" maxlength="16" value="${esc(t.city)}"></label>
      ${plainTeam(t) ? '' : `<label class="muted">Team name <input id="rnName" class="input" maxlength="16" value="${esc(t.name)}"></label>`}
      <p class="muted small">Colors and logo stay the same.</p>
      <button class="btn primary big" style="--btn-bg:${t.primary};--btn-fg:${contrast(t.primary, '#FFFFFF') >= 4.5 ? '#FFFFFF' : '#0F172A'}" onclick="UI.createFranchise('${abbr}')">Start franchise</button>`);
  },
  createFranchise(abbr) {
    const city = ($('#rnCity').value || '').trim().slice(0, 16), name = ($('#rnName') ? $('#rnName').value || '' : '').trim().slice(0, 16);
    const kind = isProAbbr(abbr) ? 'pro' : 'classic', pv = UI._previews && UI._previews[kind];
    newLeague(abbr, pv ? pv.seed : (Date.now() >>> 0), { city, name });
    UI._previews = null; UI.slot = UI.newSlot || 1; UI.closeSheet(); UI.autosave(); UI.tab = 'home'; UI.enterHub();
    UI.toast(`Welcome to ${S.teams[abbr].city}!`);
  },
  enterHub() {
    if (S && S.pendingResult && !S.exhibition) { const g = userGame(); if (g && liveKey(g) === S.pendingResult.key && !g.played) { UI._snap = S.pendingResult.snap; UI.boxScore(g, S.pendingResult.res); return; } S.pendingResult = null; }
    UI._onTitle = false; document.body.classList.remove('dark-title'); UI.stopGame(); UI.theme(); UI.render(); },

  /* ---------- hub frame ---------- */
  TABS: ['home', 'roster', 'scout', 'market', 'league'],
  // Liquid Glass tab bar: the lens slides from the last tab to this one; the bar shrinks while you scroll down
  glassBar() {
    const nav = document.querySelector('.tabbar'), lens = nav && nav.querySelector('.tb-lens'), c = $('#content'); if (!nav) return;
    const tb = document.querySelector('.hub .topbar'), hub = document.querySelector('.hub'); if (tb && hub) hub.style.setProperty('--tb-h', tb.offsetHeight + 'px');
    const i = UI.TABS.indexOf(UI.tab);
    if (lens) requestAnimationFrame(() => requestAnimationFrame(() => lens.style.setProperty('--i', i)));
    UI._tabPrev = i;
    if (UI._tbMini) nav.classList.add('mini');
    if (c && !c._glass) { c._glass = 1; let last = c.scrollTop, acc = 0;
      c.addEventListener('scroll', () => { const y = c.scrollTop, d = y - last; last = y; acc = Math.sign(d) === Math.sign(acc) ? acc + d : d;
        const mini = y > 40 && acc > 24 ? true : acc < -18 || y <= 40 ? false : null;
        if (mini != null && mini !== !!UI._tbMini) { UI._tbMini = mini; const n = document.querySelector('.tabbar'); if (n) n.classList.toggle('mini', mini); } }, { passive: true }); }
  },
  render() {
    const t = S.teams[S.user];
    const rec = `${t.rec.w}-${t.rec.l}${t.rec.t ? '-' + t.rec.t : ''}`;
    const phaseLabel = { PRESEASON: 'Preseason', REGULAR: 'Week ' + S.week, PLAYOFFS: S.playoffs ? ((S.playoffs.rounds[S.playoffs.round] || [])[0] || {}).label || 'Playoffs' : 'Playoffs', AWARDS: 'Awards', RESIGN: 'Re-signing', DRAFT: 'Draft', FA: `Free Agency · Day ${S.faDay}/5` }[S.phase] || S.phase;
    const body = UI['tab_' + UI.tab]();
    UI.html('#app', `<div class="hub${S.phase === 'PLAYOFFS' ? ' post' : ''}">
      <header class="topbar"><div class="tb-row">
        <div class="tb-team" onclick="UI.teamPage('${t.abbr}')">${logoSVG(t, 34)}<div><b>${esc(teamLabel(t))}</b><div class="small">${rec} · S${S.season} ${phaseLabel}</div></div></div>
        ${INBOX.bell()}<button class="iconbtn" aria-label="Menu" onclick="UI.menu()">☰</button></div>
        <div class="tb-money"><div><span>Funds</span>${UI.money(t.cash)}</div><div><span>Cap</span>${UI.money(capSpace(t))}</div><div class="ccpill" onclick="UI.go('market','facilities')"><span>CC</span><b id="ccPill">${CC.bal()}</b></div><span id="saveTag" class="savetag">${UI._savedAt ? '✓ Saved' : ''}</span></div></header>
      <main class="content" id="content">${body}</main>
      <nav class="tabbar" aria-label="Sections"><i class="tb-lens" style="--i:${UI._tabPrev == null ? UI.TABS.indexOf(UI.tab) : UI._tabPrev}"></i>${[['home', 'Home', '<path d="M3 11 12 3l9 8v10h-6v-6H9v6H3z"/>'], ['roster', 'Roster', '<circle cx="9" cy="7" r="4"/><path d="M1 21c0-4 4-7 8-7s8 3 8 7z"/><circle cx="18" cy="8" r="3"/><path d="M17 13c3 0 6 2 6 6h-4"/>'], ['scout', 'Scout', '<circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" stroke-width="2.5"/><path d="m15 15 7 7" stroke="currentColor" stroke-width="3"/>'], ['market', 'Market', '<path d="M3 7h18l-2 13H5zM8 7a4 4 0 0 1 8 0" fill="none" stroke="currentColor" stroke-width="2.5"/>'], ['league', 'League', '<path d="M7 3h10v5a5 5 0 0 1-10 0zM4 4h3v3a3 3 0 0 1-3-3zM17 4h3a3 3 0 0 1-3 3zM10 14h4v4h3v3H7v-3h3z"/>']]
        .map(([k, l, ic]) => `<button class="${UI.tab === k ? 'on' : ''}" aria-current="${UI.tab === k ? 'page' : 'false'}" onclick="UI.go('${k}')"><svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">${ic}</svg><span>${l}</span></button>`).join('')}</nav>
    </div>`);
    UI.glassBar();
  },
  go(tab, sub) { if (tab !== UI.tab) UI._tbMini = false; UI.tab = tab; if (sub) UI.sub[tab] = sub; UI.render(); const c = $('#content'); if (c) c.scrollTop = 0; },
  subtabs(tab, list) { const cur = UI.sub[tab] || list[0][0]; return `<div class="subtabs">${list.map(([k, l]) => `<button class="${cur === k ? 'on' : ''}" onclick="UI.go('${tab}','${k}')">${l}</button>`).join('')}</div>`; },
  menu() {
    UI.sheet(`<h3>Menu</h3><div class="col gap">
      <p id="cloudStatus" class="cloudline ${CLOUD.status}">${esc(UI.cloudLabel())}</p>
      <button class="btn" onclick="UI.closeSheet();UI.autosave();clearTimeout(CLOUD.timer);cloudFlush();UI.toast('Saved to slot '+UI.slot)">Save now (slot ${UI.slot})</button>
      ${typeof GM !== 'undefined' && GM.live() ? `<button class="btn" onclick="UI.closeSheet();setTimeout(()=>GM.open(),30)">👔 GM profile${GM.offersOpen() ? ' (' + S.gm.offers.length + ' job offer' + (S.gm.offers.length > 1 ? 's' : '') + ')' : ''}</button>` : ''}
      <button class="btn" onclick="UI.closeSheet();setTimeout(()=>INBOX.open(),30)">Inbox${INBOX.unread() ? ' (' + INBOX.unread() + ' new)' : ''}</button>
      <button class="btn" onclick="UI.closeSheet();setTimeout(()=>SUGGEST.open(),30)">💡 Suggestions</button>
      <button class="btn" onclick="UI.closeSheet();PD.manager()">My playbook (draw plays)</button>
      ${UI.standalone() ? `<button class="btn" onclick="UI.closeSheet();UI.downloadSave()">Download save file</button>` : ''}
      <button class="btn" onclick="UI.exportSaveUI()">Export save</button>
      <div class="menuopt"><span class="small muted">Game length</span><div class="seg">${['short', 'normal', 'long'].map(k => `<button class="chip ${gameLengthKey() === k ? 'on' : ''}" onclick="UI.setLength('${k}');UI.menu()">${k[0].toUpperCase() + k.slice(1)}</button>`).join('')}</div></div>
      <div class="menuopt"><span class="small muted">Difficulty</span><div class="seg">${Object.keys(DIFFS).map(k => `<button class="chip ${diffKey() === k ? 'on' : ''}" onclick="UI.setDiff('${k}');UI.menu()">${DIFFS[k].label}</button>`).join('')}</div>${diffKey() === 'dynamic' ? `<span class="small muted" style="flex-basis:100%;text-align:center">${UI.dynLine()}</span>` : ''}</div>
      ${UI.sw('Sound', !AUDIO.muted, 'UI.setSound(this.checked)')}
      <button class="btn ghost" onclick="UI.closeSheet();UI.howTo2()">How to play</button>
      <button class="btn ghost" onclick="UI.closeSheet();UI.autosave();UI.title()">Save & quit to title</button></div>`);
  },
  howTo2() { UI.howTo(); setTimeout(() => { const b = document.querySelector('.pagehead .chip'); if (b) b.setAttribute('onclick', 'UI.enterHub()'); }, 0); },
  standalone() { return !(window.claude && typeof window.claude.use === 'function'); },
  downloadSave() {
    try {
      const t = S.teams[S.user], name = `gridiron-${S.user.toLowerCase()}-season${S.season}-${new Date().toISOString().slice(0, 10)}.json`;
      const url = URL.createObjectURL(new Blob([exportSave()], { type: 'application/json' }));
      const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000); UI.toast('Save file downloaded.');
    } catch (e) { UI.toast('Download failed. Use Export save instead.', 'bad'); }
  },
  pickSaveFile() {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json,text/plain';
    inp.onchange = async () => {
      const f = inp.files && inp.files[0]; if (!f) return;
      try { importSave(await f.text()); UI.slot = [1, 2, 3].find(s => !slotBest(s)) || 1; UI.autosave(); UI.enterHub(); UI.toast('Save file loaded into slot ' + UI.slot + '.'); }
      catch (e) { UI.toast('That file is not a valid save: ' + e.message, 'bad'); }
    };
    inp.click();
  },
  exportSaveUI() {
    const txt = exportSave();
    const done = () => UI.toast('Save copied to clipboard.');
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, () => UI.sheet(`<h3>Export</h3><textarea class="input" rows="8">${esc(txt)}</textarea>`));
    else UI.sheet(`<h3>Export</h3><p class="muted">Copy this text:</p><textarea class="input" rows="8">${esc(txt)}</textarea>`);
  },

  /* ---------- HOME ---------- */
  tab_home() {
    const t = S.teams[S.user];
    let main = '';
    if (typeof OFF !== 'undefined' && OFF.isOffseason()) {
      main = OFF.card(t);
    } else if (S.phase === 'REGULAR' || S.phase === 'PLAYOFFS') {
      const g = userGame();
      if (g && !g.played) {
        const opp = S.teams[g.home === S.user ? g.away : g.home], ur = teamRatings(t), or = teamRatings(opp);
        main = `<div class="card nextgame${g.label ? ' playoff' : ''}"><div class="ng-label">${g.label ? '🏆 PLAYOFFS · ' + esc(g.label) : 'Week ' + S.week} · ${g.home === S.user ? 'HOME' : 'AWAY'} · ${esc(S.teams[g.home].stadium)}</div>
          <div class="ng-teams"><div>${logoSVG(t, 64)}<b>${t.abbr}</b><span class="muted">${t.rec.w}-${t.rec.l}</span></div><div class="vscol"><div class="vs">VS</div>${(w => `<div class="ngwx" title="${esc(WEATHER.text(w))}"><span class="ngwx-i">${WEATHER.ICON[w.type]}</span><b>${w.type === 'dome' ? 'Dome' : w.temp + '°'}</b><span>${w.type === 'dome' ? 'Indoors' : WEATHER.LABEL[w.type]}${w.type !== 'dome' && w.mph >= 6 ? ` · ${w.mph} mph` : ''}</span></div>`)(WEATHER.forGame(g))}</div><div>${logoSVG(opp, 64)}<b>${opp.abbr}</b><span class="muted">${opp.rec.w}-${opp.rec.l}</span></div></div>
          ${(w => { const m = WEATHER.modsText(w); return m ? `<div class="ngwxm">${WEATHER.ICON[w.type] || ''} ${esc(WEATHER.LABEL[w.type])} changes ratings this game: <b>${esc(m)}</b>. ${esc(S.teams[g.home].abbr)} is used to it and loses half.</div>` : ''; })(WEATHER.forGame(g))}
          ${[['Offense', ur.offense, or.offense], ['Defense', ur.defense, or.defense], ['Overall', ur.overall, or.overall]].map(([l, a, b]) => `<div class="cmp"><span class="num">${Math.round(a)}</span><div class="cmpbars"><span class="half l"><i style="width:${clamp(a, 0, 99) / 99 * 100}%;background:${t.primary}"></i></span><span class="half r"><i style="width:${clamp(b, 0, 99) / 99 * 100}%;background:${opp.primary}"></i></span></div><span class="num">${Math.round(b)}</span><div class="cmpl">${l}</div></div>`).join('')}
          ${(() => { const L = UI.liveFor(g); if (!L) return ''; const us = L.score.user, them = L.score.opp; return `<div class="resume">Game in progress · ${L.ot ? 'OT' : L.half === 1 ? '1st half' : '2nd half'} ${Math.floor(L.clock / 60)}:${String(Math.floor(L.clock % 60)).padStart(2, '0')} · ${t.abbr} ${us}, ${opp.abbr} ${them}</div>`; })()}
          <div class="row gap"><button class="btn primary big grow" onclick="UI.playGame()">${UI.liveFor(g) ? '▶ RESUME' : '▶ PLAY'}</button><button class="btn big" onclick="UI.simGame()">SIM</button></div>${typeof H2H !== 'undefined' && H2H.available() ? `<button class="btn ghost block mt" style="flex-direction:column;width:100%;padding:8px 12px;gap:2px" onclick="H2H.franchiseHost()">👥 Play this game vs a friend<span class="small muted" style="display:block;font-weight:400">They play ${opp.abbr}. The result counts in your season.</span></button>` : ''}</div>`;
      } else if (S.phase === 'PLAYOFFS' && !g) {
        main = `<div class="card"><h3>${((S.playoffs.rounds[S.playoffs.round] || [])[0] || {}).label || 'Playoffs'}</h3><p class="muted">Your season is over. Watch the rest of the playoffs.</p><button class="btn primary big" onclick="UI.simWeekOnly()">Sim the ${(((S.playoffs.rounds[S.playoffs.round] || [])[0] || {}).label || 'next round').toLowerCase().replace('continental cup', 'Cup final')}</button></div>`;
      }
      if (S.phase === 'PLAYOFFS') main += UI.bracket();
    } else if (S.phase === 'PRESEASON') {
      const iss = rosterIssues(t);
      main = `<div class="card"><h3>Preseason · Season ${S.season}</h3><p class="muted">Set your depth chart, sign free agents and hire your coordinators. When you're ready, kick off Week 1.</p>
        ${iss.length ? `<div class="warn">${iss.map(esc).join('<br>')}</div>` : ''}
        ${capHit(t) < S.cap * CONFIG.CAP_FLOOR_PCT ? `<div class="warn">You're below the cap floor (${fmtM(S.cap * CONFIG.CAP_FLOOR_PCT)}). The league will charge you ${fmtM(S.cap * CONFIG.CAP_FLOOR_PCT - capHit(t))} at kickoff.</div>` : ''}
        <button class="btn primary big" onclick="UI.startSeason()">Start the season</button></div>`;
    } else if (S.phase === 'AWARDS') {
      const a = S.lastAwards, P = S.playoffs;
      const ch = P && S.teams[P.champion];
      main = `<div class="card awards"><div class="center">${ch ? logoSVG(ch, 90) : ''}</div><h2 class="center banner-text">${ch ? esc(teamLabel(ch)) : ''}</h2><p class="center muted">Continental Cup Champions · Season ${S.season}</p>
        ${['MVP', 'OPOY', 'DPOY', 'ROY', 'COY'].map(k => `<div class="kv stack"><span>${{ MVP: 'Most Valuable Player', OPOY: 'Offensive Player of the Year', DPOY: 'Defensive Player of the Year', ROY: 'Rookie of the Year', COY: 'Coach of the Year' }[k]}</span><b>${esc(a[k])}</b></div>`).join('')}
        <details><summary>All-CGL Team</summary>${POS.map(p => `<div class="kv stack"><span>${p}</span><b>${a.allPro[p].map(esc).join('<br>')}</b></div>`).join('')}</details>
        <button class="btn primary big" onclick="UI.toOffseason()">Begin the offseason</button></div>`;
    } else if (S.phase === 'RESIGN') {
      const exp = teamPlayers(t).filter(p => p.expiring);
      const rep = S.offseasonReport || {};
      main = `<div class="card"><h3>Offseason: Re-sign your players</h3>
        ${rep.retired && rep.retired.length ? `<p><b>Retired:</b> ${rep.retired.map(esc).join(', ')}</p>` : ''}
        ${rep.progressed && rep.progressed.length ? `<p><b>Big changes:</b> ${rep.progressed.map(esc).join(', ')}</p>` : ''}
        <p class="muted">${exp.length} of your players have expiring contracts. Anyone you don't re-sign becomes a free agent. The salary cap is now ${fmtM(leagueCap())}.</p>
        ${S.expansion && S.expansion.joinAfter === S.season ? `<div class="warn">Expansion draft: ${S.expansion.teams.join(' and ')} join the league next. Choose who to leave unprotected before you go to the draft.</div><button class="btn grow mt" onclick="UI.protectSheet()">Protect your players</button>` : ''}
        <div class="row gap"><button class="btn grow" onclick="UI.go('market','resign')">Re-sign (${exp.length})</button><button class="btn primary grow" onclick="UI.finishResign()">To the draft →</button></div></div>`;
    } else if (S.phase === 'DRAFT') {
      main = `<div class="card"><h3>The Draft</h3><p class="muted">48 prospects, 3 rounds. Scout them in the SCOUT tab, then head to the Draft Room.</p><div class="row gap"><button class="btn grow" onclick="UI.go('scout','prospects')">Scout prospects</button><button class="btn primary grow" onclick="UI.draftRoom()">Enter Draft Room</button></div></div>`;
    } else if (S.phase === 'FA') {
      main = `<div class="card"><h3>Free Agency · Day ${S.faDay} of ${CONFIG.FA_DAYS}</h3><p class="muted">Make offers in MARKET. Other teams bid each time you advance a day.</p>
        <div class="row gap"><button class="btn grow" onclick="UI.go('market','fa')">Free agents</button><button class="btn primary grow" onclick="UI.advanceFA()">${S.faDay >= CONFIG.FA_DAYS ? 'Finish →' : 'Next day →'}</button></div></div>`;
    }
    const ur = teamRatings(t), warns = depthWarnings(t);
    const tools = warns.length && !(typeof OFF !== 'undefined' && OFF.isOffseason()) ? `<div class="card"><h3>Roster check</h3>${warns.map(w => `<div class="warn">${esc(w)}</div>`).join('')}
      <div class="row gap" style="flex-wrap:wrap">${warns.some(w => /Thin|No healthy/.test(w)) && ['PRESEASON', 'REGULAR', 'FA', 'RESIGN'].includes(S.phase) ? `<button class="btn grow" onclick="UI.autoFill()">Auto-fill roster</button>` : ''}${warns.some(w => /cap floor/.test(w)) ? `<button class="btn grow" onclick="UI.toFloor()">Restructure to reach floor</button>` : ''}</div></div>` : '';
    return `${main}${typeof GM !== 'undefined' ? GM.homeCard() : ''}${tools}${INBOX.card()}${UI.lockerCard(t)}
      <div class="grid2">
        <div class="card stat"><span class="muted small">Fan hype</span>${UI.bar((t.fanHype - 0.5) * 100, 100, t.accent)}<b>${Math.round((t.fanHype - 0.5) * 100)}/100</b><span class="muted small">${t.fans} fans · gate ×${t.fanHype.toFixed(2)}</span></div>
        <div class="card stat"><span class="muted small">Owner confidence</span>${UI.bar(t.owner, 100, t.owner < 35 ? '#EF4444' : '#16A34A')}<b>${t.owner}/100</b><span class="muted small">${t.owner < 35 ? 'On the hot seat' : t.owner > 70 ? 'Very happy' : 'Watching closely'}</span></div>
        <div class="card stat"><span class="muted small">Team overall</span><b class="huge">${ur.overall}</b><span class="muted small">OFF ${Math.round(ur.offense)} · DEF ${Math.round(ur.defense)}</span></div>
        <div class="card stat" onclick="UI.go('scout')"><span class="muted small">Scout Points</span><b class="huge">${t.sp}</b><span class="muted small">+${CONFIG.SP_WEEKLY + [0, 4, 8, 12][t.facilities.scout]}/week</span></div>
      </div>
      ${UI.financeCard(t)}
      <div class="card"><h3>League news</h3>${S.news.slice(0, 6).map(n => `<div class="news">${esc(n.text)}<span class="muted small"> S${n.season}</span></div>`).join('')}</div>`;
  },
  // Locker room: team mood on Home, and the full list in a sheet
  moodColor(m) { return m >= 70 ? '#16A34A' : m >= 50 ? '#EAB308' : m >= 30 ? '#F97316' : '#EF4444'; },
  lockerCard(t) {
    const R = MORALE.report(t), top = R.issues.slice(0, 2);
    const fx = Math.round((R.m - MORALE.MID) / 10 * 10) / 10;
    return `<div class="card lockercard" onclick="UI.lockerRoom()"><div class="lk-head"><div class="lk-gauge" style="--m:${R.m};--c:${UI.moodColor(R.m)}"><b>${R.m}</b></div>
      <div class="grow"><div class="small muted">Locker room</div><b>${R.label}</b><div class="small muted">${R.happy} fired up · ${R.issues.length} unhappy · team ${fx >= 0 ? '+' : ''}${fx} OVR from mood</div></div><span class="muted">›</span></div>
      ${top.map(p => `<div class="lk-issue"><span class="pos">${p.pos}</span><span class="grow"><b>${esc(playerName(p, true))}</b> <span class="small muted">${p.tradeReq ? 'wants a trade' : MORALE.label(p.morale).toLowerCase()}${MORALE.lastWhy(p) ? ' · ' + esc(MORALE.lastWhy(p).toLowerCase()) : ''}</span></span><span class="lk-m" style="color:${UI.moodColor(p.morale)}">${p.morale}</span></div>`).join('')}</div>`;
  },
  lockerRoom() {
    const t = S.teams[S.user], R = MORALE.report(t), st = new Set(starterList(t).map(p => p.id));
    const list = teamPlayers(t).slice().sort((a, b) => (b.tradeReq ? 1 : 0) - (a.tradeReq ? 1 : 0) || a.morale - b.morale);
    UI.sheet(`<h3>Locker room · ${R.label} (${R.m})</h3>
      <p class="muted small">Mood moves after every game: results and streaks, playing time, injuries, pay, and leaders or a Motivator coach. Happy players play up to +2.5 in live games and develop faster in the offseason; miserable ones play up to −3, ask for more money, draw more flags and may ask to be traded.</p>
      <div class="list">${list.map(p => `<div class="prow" onclick="UI.closeSheet();UI.playerCard('${p.id}')"><span class="pos">${p.pos}</span><span class="grow"><b>${esc(playerName(p, true))}</b>${st.has(p.id) ? ' <span class="small muted">starter</span>' : ''}<span class="small muted" style="display:block">${p.tradeReq ? '<b class="neg">Wants a trade</b> · ' : ''}${MORALE.label(p.morale)}${MORALE.moodWhy(p) ? ' · ' + esc(MORALE.moodWhy(p)) : ''}</span></span><span class="moodpill" style="--c:${UI.moodColor(p.morale)}">${p.morale}</span></div>`).join('')}</div>
      <button class="btn primary big mt" onclick="UI.closeSheet()">Done</button>`);
  },
  arrivalLine(p) {
    const A = p.arrival, exp = MORALE.expects(p), bits = [];
    if (A && A.how) {
      const how = A.how === 'trade' ? `Traded from ${A.from}` : A.how === 'draft' ? 'Drafted' : A.how === 'expansion draft' ? `Expansion draft from ${A.from}` : A.from === 'free agency' ? 'Signed in free agency' : `Signed (last with ${A.from})`;
      const past = A.role && A.hteam ? ` · was a ${A.role} on a ${A.rec} ${A.hteam} team` : '';
      const mv = A.after !== A.before && A.how !== 'draft' ? ` · arrived ${A.before} → ${A.after}` : '';
      bits.push(`${how} (S${A.s}${A.w ? ' wk ' + A.w : ''})${past}${mv}`);
    }
    const role = exp === 'starter' ? 'Expects to start' : exp === 'backup' ? 'Fine with a backup role' : null;
    const st = (p.yearsPro || 0) >= 8 ? 'veteran: steady mood' : (p.yearsPro || 0) <= 1 ? 'young: mood swings more' : null;
    const tags = [role, st].filter(Boolean);
    return bits.length || tags.length ? `<div class="arrline">${bits.map(b => `<div>${esc(b)}</div>`).join('')}${tags.length ? `<div class="arrtags">${tags.map(x => `<span class="chip sm">${x}</span>`).join('')}</div>` : ''}</div>` : '';
  },
  moodBlock(p) {
    const L = (p.moodLog || []).slice().reverse();
    return `<div class="moodblk"><div class="kv"><span>Morale</span><b style="color:${UI.moodColor(p.morale)}">${p.morale} · ${MORALE.label(p.morale)}</b></div>${UI.bar(p.morale, 100, UI.moodColor(p.morale))}
      ${UI.arrivalLine(p)}
      ${p.tradeReq ? `<div class="warn small">He has asked to be traded. Put him on the trade block or deal him; his mood keeps sliding until you do.</div>` : ''}
      ${L.length ? `<div class="moodlog">${L.map(x => `<div><span class="${x.d > 0.01 ? 'pos-t' : x.d < -0.01 ? 'neg' : 'muted'}">${x.d > 0.01 ? '▲' : x.d < -0.01 ? '▼' : '•'}</span> ${esc(x.why)}${x.n > 1 ? ` <span class="muted">×${x.n}</span>` : ''} <span class="muted small">${x.w ? 'wk ' + x.w : ''}</span></div>`).join('')}</div>` : ''}
      <div class="small muted">In live games: ${(r => (r >= 0 ? '+' : '') + r.toFixed(1))(MORALE.ratingAdj(p.morale))} to his ratings</div></div>`;
  },
  autoFill() { const r = autoFillRoster(S.teams[S.user]); UI.toast(r.length ? 'Signed ' + r.length + ' player(s).' : 'No affordable free agents fit.', r.length ? '' : 'bad'); UI.autosave(); UI.render(); },
  toFloor() { const n = restructureToFloor(S.teams[S.user]); UI.toast(n ? `Added ${fmtM(n)} to starters' salaries. No floor penalty.` : 'Already above the floor.'); UI.autosave(); UI.render(); },
  financeCard(t) {
    const hit = capHit(t), byPos = {}; for (const p of teamPlayers(t)) byPos[p.pos] = (byPos[p.pos] || 0) + p.contract.salary;
    const cols = { QB: '#F97316', RB: '#EAB308', WR: '#22C55E', OL: '#14B8A6', DL: '#3B82F6', LB: '#8B5CF6', CB: '#EC4899', S: '#F43F5E', K: '#A3E635', P: '#94A3B8' };
    const segs = POS.map(p => `<i title="${p}" style="width:${(byPos[p] || 0) / teamCap(t) * 100}%;background:${cols[p]}"></i>`).join('') + (t.deadCap[0] ? `<i style="width:${t.deadCap[0] / teamCap(t) * 100}%;background:#64748B"></i>` : '');
    const coachCost = ['oc', 'dc', 'stc'].reduce((s, k) => s + (S.coaches[t[k]] ? S.coaches[t[k]].salary : 0), 0);
    const left = S.phase === 'REGULAR' ? seasonWeeks() - S.week + 1 : 0;
    const proj = t.cash + left * (CONFIG.TV - CONFIG.OPERATING + (CONFIG.GATE * t.fanHype + CONFIG.AWAY_SHARE) / 2 - coachCost / seasonWeeks());
    return `<div class="card"><div class="row between"><h3>Finances</h3><button class="chip" onclick="UI.ledgerSheet()">Ledger</button></div>
      <div class="capbar">${segs}</div>
      <div class="legend">${POS.map(p => `<span><i style="background:${cols[p]}"></i>${p} ${fmtM(byPos[p] || 0)}</span>`).join('')}${t.deadCap[0] ? `<span><i style="background:#64748B"></i>Dead ${fmtM(t.deadCap[0])}</span>` : ''}</div>
      <div class="kv"><span>Salary cap</span><b>${fmtM(teamCap(t))}${t.capBonus ? ` <span class="muted small">(+${fmtM(t.capBonus)} bought)</span>` : ''}</b></div><div class="kv"><span>Cap used</span><b>${fmtM(hit)}</b></div><div class="kv"><span>Cap space</span><b>${UI.money(teamCap(t) - hit)}</b></div>
      <div class="kv"><span>Team funds</span><b>${UI.money(t.cash)}</b></div><div class="kv"><span>Coach salaries</span><b>${fmtM(coachCost)}/season</b></div>
      ${left ? `<div class="kv"><span>Projected funds</span><b>${UI.money(proj)}</b></div>` : ''}</div>`;
  },
  ledgerSheet() {
    const t = S.teams[S.user];
    UI.sheet(`<h3>Ledger</h3><div class="list">${t.ledger.slice(0, 120).map(l => `<div class="lrow"><span class="grow">${esc(l.label)}<div class="muted small">S${l.season} W${l.week}</div></span>${UI.money(l.amount)}<span class="muted small num" style="width:72px;text-align:right">${fmtM(l.bal)}</span></div>`).join('') || '<p class="muted">No entries yet.</p>'}</div>`);
  },

  /* ---------- game flow ---------- */
  playGame() {
    const t = S.teams[S.user], iss = rosterIssues(t).filter(s => !s.startsWith('Over the salary'));
    if (iss.length) { UI.toast(iss[0], 'bad'); return; }
    const g = userGame();
    const L = UI.liveFor(g);
    if (L) { UI._snap = L.snap || snapshotStats(g); startLiveGame({ game: g, resume: L, onEnd: res => UI.boxScore(g, res) }); return; }
    UI._snap = snapshotStats(g);
    startLiveGame({ game: g, onEnd: res => UI.boxScore(g, res) });
  },
  // A saved game in progress for this matchup, if any
  liveFor(g) { return g && S.liveGame && S.liveGame.key === liveKey(g) && !g.played ? S.liveGame : null; },
  simGame() {
    const g = userGame();
    const L = UI.liveFor(g);
    if (L) {   // finish a saved game by simulating from where it stopped
      UI._snap = L.snap || snapshotStats(g);
      startLiveGame({ game: g, resume: L, onEnd: res => UI.boxScore(g, res) });
      setTimeout(() => { if (G) { G.paused = false; UI.simRest(); } }, 120); return;
    }
    UI._snap = snapshotStats(g);
    const r = simGame(g, S.phase === 'PLAYOFFS');
    UI.boxScore(g, { hs: r.hs, as: r.as, userTDs: null, simmed: true });
  },
  simWeekOnly() { advanceWeek(null); UI.afterWeek(); },
  boxScore(g, res) {
    UI.stopGame(); document.body.classList.remove('dark-title'); UI._onTitle = false;
    if (!S.exhibition) { S.liveGame = null; S.pendingResult = { key: liveKey(g), res, snap: UI._snap }; UI.autosave(); }   // survives closing the app on this screen
    const home = S.teams[g.home], away = S.teams[g.away];
    const perf = statDiff(UI._snap);
    const lines = perf.filter(x => x.line).sort((a, b) => b.score - a.score).slice(0, 8);
    const userWon = (g.home === S.user ? res.hs > res.as : res.as > res.hs);
    UI.html('#app', `<div class="page"><div class="card box">
      <div class="ng-label center">${g.label || 'Week ' + S.week} · FINAL${res.simmed ? ' (simulated)' : ''}</div>
      <div class="ng-teams"><div>${logoSVG(away, 64)}<b>${away.abbr}</b><span class="score">${res.as}</span></div><div class="vs">@</div><div>${logoSVG(home, 64)}<b>${home.abbr}</b><span class="score">${res.hs}</span></div></div>
      <div class="center"><span class="badge ${res.hs === res.as ? 'tie' : userWon ? 'win' : 'loss'}">${res.hs === res.as ? 'TIE' : userWon ? 'WIN' : 'LOSS'}</span></div>
      ${res.dyn ? `<div class="dynchg ${res.dyn[1] > res.dyn[0] ? 'up' : 'down'}">${res.dyn[1] > res.dyn[0] ? '▲' : '▼'} Dynamic difficulty ${res.dyn[1] > res.dyn[0] ? 'rises' : 'eases'} to level ${res.dyn[1].toFixed(1)} <span>(was ${res.dyn[0].toFixed(1)})</span></div>` : ''}
      ${res.stats ? `<div class="grid2 mt"><div class="kv"><span>Pass yds</span><b>${Math.round(res.stats.passYds)}</b></div><div class="kv"><span>Rush yds</span><b>${Math.round(res.stats.rushYds)}</b></div><div class="kv"><span>Longest play</span><b>${Math.round(res.stats.longest)}</b></div><div class="kv"><span>Interceptions</span><b>${res.stats.ints}</b></div><div class="kv"><span>First downs</span><b>${res.stats.firstDowns}</b></div><div class="kv"><span>Plays</span><b>${res.stats.plays}</b></div></div>` : ''}
      <h3>Top performers</h3>${lines.map(x => `<div class="lrow"><span class="pos">${x.p.pos}</span><span class="grow">${esc(playerName(x.p, true))} <span class="muted small">${x.p.teamId}</span></span><span class="small">${x.line}</span></div>`).join('') || '<p class="muted">—</p>'}
      <button class="btn primary big" onclick="UI.finishGameFlow()">Continue</button></div></div>`);
    UI._pendingResult = res;
  },
  finishGameFlow() {
    const res = UI._pendingResult; UI._pendingResult = null;
    if (S.exhibition) { UI.endExhibition(); return; }
    S.pendingResult = null;
    advanceWeek({ hs: res.hs, as: res.as, userTDs: res.userTDs != null ? res.userTDs : undefined });
    UI.afterWeek();
  },
  afterWeek() {
    UI.tab = 'home'; UI.enterHub();
    if (S.phase === 'AWARDS') UI.toast('The season is over! See the awards.');
    UI.checkAlerts(); UI.autosave();
  },
  // Front-office popup between games and at phase changes
  checkAlerts() {
    if (!S || S.exhibition) return;
    if (UI.liveFor(userGame()) && !UI._resumeNoted) { UI._resumeNoted = true; UI.toast('Your game in progress was saved. Tap RESUME to pick up where you left off.'); }
    INBOX.gameResults();
    const list = collectAlerts(); if (!list.length) { UI.render(); return; }
    markAlertsSeen(list);
    const pop = INBOX.popups();
    for (const a of list) INBOX.add({ key: a.key, level: a.level, title: a.title, text: a.text, act: a.action ? a.action.go : null, actLabel: a.action ? a.action.label : null, read: pop });
    UI.autosave();
    if (!pop) { UI.toast(`${list.length} new message${list.length > 1 ? 's' : ''} in your inbox.`); UI.render(); return; }
    const when = S.phase === 'REGULAR' ? 'Before week ' + S.week : S.phase === 'PLAYOFFS' ? 'Playoffs' : { PRESEASON: 'Preseason', RESIGN: 'Offseason', DRAFT: 'Draft', FA: 'Free agency · Day ' + S.faDay, AWARDS: 'Season review' }[S.phase] || '';
    UI._alertActs = list.map(a => a.action ? a.action.go : null);
    UI.sheet(`<div class="alerthead"><b>Front office update</b><span class="small muted">${when}</span></div>
      <div class="alerts">${list.map((a, i) => `<div class="alert ${a.level}"><div class="aicon">${a.level === 'critical' ? '!' : a.level === 'warn' ? '⚠' : 'i'}</div><div class="grow"><b>${esc(a.title)}</b><p>${esc(a.text)}</p>${a.action ? `<button class="chip" onclick="UI.closeSheet();setTimeout(()=>{${a.action.go}},30)">${esc(a.action.label)} →</button>` : ''}</div></div>`).join('')}</div>
      <p class="small muted center">These are saved in your inbox (🔔).</p>
      <button class="btn primary big" onclick="UI.closeSheet();UI.render()">Got it</button>`);
  },
  alertHistory() {
    const log = (S.alertLog || []);
    UI.sheet(`<h3>Recent alerts</h3>${log.length ? `<div class="alerts">${log.map(a => `<div class="alert ${a.level}"><div class="aicon">${a.level === 'critical' ? '!' : a.level === 'warn' ? '⚠' : 'i'}</div><div class="grow"><b>${esc(a.title)}</b><p>${esc(a.text)}</p><span class="small muted">Season ${a.season}${a.phase === 'REGULAR' ? ' · week ' + a.week : ''}</span></div></div>`).join('')}</div>` : '<p class="muted">No alerts yet.</p>'}`);
  },
  startSeason() {
    const r = startRegularSeason();
    if (!r.ok) { UI.toast(r.issues[0], 'bad'); return; }
    UI.autosave(); UI.render(); UI.toast('Season ' + S.season + ' kicks off!'); UI.checkAlerts();
  },
  toOffseason() {
    runOffseasonProcessing();
    if (S.fired) { UI.fired(); return; }
    if (typeof GM !== 'undefined') GM.inbox();
    { const r = S.offseasonReport; if (r && r.rec) INBOX.add({ key: 'review-' + r.season, cat: 'league', title: `Season ${r.season} in review: ${r.rec.w}-${r.rec.l}${r.rec.t ? '-' + r.rec.t : ''}`, text: `${r.finish}. Player development, retirements and contracts.`, act: 'OFF.review()', actLabel: 'Open review', read: true }); }
    UI.autosave(); UI.render(); OFF.review(() => UI.checkAlerts());
  },
  fired() {
    const g = typeof GM !== 'undefined' ? GM.get() : null;
    if (g && !(g.offerSeason === S.season && g.offers.length)) GM.makeOffers();
    const why = g && g.firedWhy === 'contract' ? `your contract ran out and the owner chose not to renew it (owner confidence ${S.teams[S.user].owner}/100)` : `team funds ended the season below ${fmtM(CONFIG.FIRED_CASH)}`;
    const worst = standings().reverse().find(t => t.abbr !== S.user) || Object.values(S.teams)[0];
    UI.html('#app', `<div class="page center"><div class="card"><h2 class="banner-text">FIRED</h2><p>The owner of ${esc(teamLabel(S.teams[S.user]))} has let you go: ${why}.</p>
      ${g ? `<p class="muted">${g.offers.length > 1 ? 'These teams want to talk to you:' : 'This team wants to talk to you:'}</p><div class="gmoffers" style="text-align:left">${GM.offerCards()}</div>`
        : `<p class="muted">${esc(teamLabel(worst))} ${plainTeam(worst) ? 'is' : 'are'} offering you a job.</p><div class="center">${logoSVG(worst, 80)}</div><button class="btn primary big" onclick="UI.takeJob('${worst.abbr}')">Take the ${esc(teamNick(worst))} job</button>`}
      <button class="btn ghost big" onclick="UI.title()">Quit to title</button></div></div>`);
  },
  takeJob(abbr) { S.user = abbr; S.fired = false; for (const p of Object.values(S.players)) { p.scout = 0; } const t = S.teams[abbr]; t.userDepth = false; t.cash = Math.max(t.cash, 5); for (const p of teamPlayers(t)) p.expiring = p.contract.yearsLeft <= 0; UI.autosave(); UI.enterHub(); },
  finishResign() {
    const exp = teamPlayers(S.teams[S.user]).filter(p => p.expiring).length;
    const go = () => { finishResign(); UI.autosave(); UI.render(); UI.draftRoom(); };
    if (exp) UI.confirm('Let players walk?', `${exp} player(s) with expiring contracts will become free agents.`, 'Go to draft', go); else go();
  },
  advanceFA() {
    const before = OFF.snapshotFA(), day = S.faDay; advanceFADay(); OFF.recordDay(before);
    { const L = OFF.lastDay || []; if (L.length) INBOX.add({ key: `fa-${S.season}-${day}`, cat: 'league', title: `Free agency day ${day}: ${L.length} player${L.length > 1 ? 's' : ''} signed elsewhere`, text: L.slice(0, 6).map(x => `${x.team} ${x.pos} ${x.name} ${x.ovr} (${fmtM(x.sal)})`).join(' · ') + (L.length > 6 ? ` · +${L.length - 6} more` : ''), act: "UI.go('market','fa')", actLabel: 'Free agents' }); }
    UI.autosave();
    if (S.phase === 'PRESEASON') UI.toast('Free agency is over. Welcome to the preseason!'); else UI.toast(`Day ${S.faDay} of free agency. ${(OFF.lastDay || []).length} players signed elsewhere yesterday.`);
    UI.render(); UI.checkAlerts();
  },

  /* ---------- ROSTER ---------- */
  tab_roster() {
    const sub = UI.sub.roster || 'list';
    return UI.subtabs('roster', [['list', 'Roster'], ['expiring', 'Expiring'], ['depth', 'Depth Chart'], ['staff', 'Staff']]) + (sub === 'depth' ? UI.depthChart() : sub === 'staff' ? UI.staffView() : sub === 'expiring' ? UI.expiringList() : UI.rosterList());
  },
  // Players whose deals run out at the end of this season (or, during re-signing, the ones already out of contract)
  expiringList() {
    const t = S.teams[S.user], resign = S.phase === 'RESIGN';
    const list = teamPlayers(t).filter(p => resign ? p.expiring : (p.expiring || p.contract.yearsLeft <= 1)).sort((a, b) => b.ovr - a.ovr);
    const open = list.filter(p => !p.contract.next), total = open.reduce((s, p) => s + p.contract.salary, 0);
    refreshDepth(t); const isStarter = p => (t.depth[p.pos] || []).indexOf(p.id) > -1 && t.depth[p.pos].indexOf(p.id) < CONFIG.STARTERS[p.pos];
    const head = resign
      ? `<p class="muted small">${list.length} player${list.length === 1 ? '' : 's'} out of contract. Anyone you don't re-sign becomes a free agent when you go to the draft.</p>${list.length ? `<button class="btn" onclick="UI.go('market','resign')">Re-sign players →</button>` : ''}`
      : `<p class="muted small">${open.length} contract${open.length === 1 ? '' : 's'} run out after this season · ${fmtM(total)} in salary comes off the books. Tap <b>Extend</b> to negotiate a new deal now (it starts next season), or wait and re-sign them in the offseason. Happier players ask for less.</p>`;
    return head + `<div class="list">${list.map(p => UI.playerRow(p, (isStarter(p) ? 'Starter · ' : '') + 'Mood ' + p.morale)).join('') || '<p class="muted">No contracts expiring this season.</p>'}</div>`;
  },
  rosterList() {
    const t = S.teams[S.user], k = UI.sort.key, dir = UI.sort.dir;
    const val = p => k === 'pos' ? POS.indexOf(p.pos) : k === 'salary' ? p.contract.salary : k === 'name' ? p.lastName : p[k];
    const list = teamPlayers(t).sort((a, b) => (val(a) > val(b) ? 1 : val(a) < val(b) ? -1 : 0) * dir || b.ovr - a.ovr);
    const hdr = [['pos', 'Pos'], ['name', 'Name'], ['ovr', 'OVR'], ['age', 'Age'], ['salary', 'Salary'], ['morale', 'Mood']].map(([kk, l]) => `<button class="${k === kk ? 'on' : ''}" onclick="UI.setSort('${kk}')">${l}${k === kk ? (dir > 0 ? '▲' : '▼') : ''}</button>`).join('');
    return `<div class="sortbar">${hdr}</div><p class="muted small">${t.roster.length}/${CONFIG.ROSTER_MAX} players · tap a player for details</p><div class="list">${list.map(p => UI.playerRow(p)).join('')}</div>`;
  },
  setSort(k) { if (UI.sort.key === k) UI.sort.dir *= -1; else UI.sort = { key: k, dir: k === 'name' || k === 'pos' ? 1 : -1 }; UI.render(); },
  playerRow(p, extra) {
    const v = scoutView(p);
    return `<div class="prow" onclick="UI.playerCard('${p.id}')"><span class="pos">${p.pos}</span><span class="jn">${p.jersey != null ? '#' + p.jersey : ''}</span>
      <span class="grow"><b>${esc(playerName(p, true))}</b>${p.injury > 0 ? ' <span class="inj">✚ ' + p.injury + 'w</span>' : ''}${p.expiring ? ' <span class="tag">expiring</span>' : ''}${p.teamId && p.contract.next ? ' <span class="tag ok">extended</span>' : ''}<div class="muted small">Age ${p.age} · ${p.teamId ? fmtM(p.contract.salary) + ' × ' + Math.max(p.contract.yearsLeft, 0) + 'y' : 'Asks ~' + fmtM(marketValueEst(p))}${extra ? ' · ' + extra : ''}</div></span>
      ${p.teamId === S.user && canExtend(p) ? `<button class="chip extbtn" onclick="event.stopPropagation();UI.offerSheet('${p.id}',false,true)">Extend</button>` : ''}${v.exact ? UI.ovrBadge(p.ovr) : UI.ovrBadge((v.ovr[0] + v.ovr[1]) / 2, v.ovr)}</div>`;
  },
  depthChart() {
    const t = S.teams[S.user]; refreshDepth(t);
    return `<p class="muted small">Use the arrows to set your starters. Starters are above the line. Injured players are skipped on game day.</p>` + POS.map(pos => {
      const ids = t.depth[pos];
      return `<div class="card depth"><h4>${pos} <span class="muted small">${CONFIG.STARTERS[pos]} starter${CONFIG.STARTERS[pos] > 1 ? 's' : ''}</span></h4>${ids.map((id, i) => { const p = S.players[id]; return `${i === CONFIG.STARTERS[pos] ? '<div class="divider"></div>' : ''}<div class="drow"><span class="grow" onclick="UI.playerCard('${id}')"><b>${esc(playerName(p, true))}</b>${p.injury > 0 ? ' <span class="inj">✚</span>' : ''}</span>${UI.ovrBadge(p.ovr)}<button class="iconbtn sm" ${i === 0 ? 'disabled' : ''} onclick="UI.moveDepth('${pos}',${i},-1)">▲</button><button class="iconbtn sm" ${i === ids.length - 1 ? 'disabled' : ''} onclick="UI.moveDepth('${pos}',${i},1)">▼</button></div>`; }).join('')}</div>`;
    }).join('') + UI.returnerCard(t) + UI.emergencyCard(t) + `<button class="btn ghost" onclick="UI.resetDepth()">Auto-sort by overall</button>`;
  },
  returnerCard(t) {
    const elig = teamPlayers(t).filter(p => RET_POS.includes(p.pos)).sort((a, b) => returnScore(b) - returnScore(a));
    const row = (kind, label) => { const cur = t.returners && t.returners[kind], now = returner(t, kind);
      return `<label class="kv"><span>${label}</span><select class="input" onchange="UI.setReturner('${kind}',this.value)"><option value="">Auto (fastest)${!cur && now ? ' · ' + esc(playerName(now, true)) : ''}</option>${elig.map(p => `<option value="${p.id}" ${cur === p.id ? 'selected' : ''}>${p.pos} ${esc(playerName(p, true))} · SPD ${p.ratings.SPD} AGI ${p.ratings.AGI}${p.traits.includes('Return Man') ? ' · Return Man' : ''}${p.injury > 0 ? ' · injured' : ''}</option>`).join('')}</select></label>`; };
    return `<div class="card depth"><h4>Returners <span class="muted small">any RB, WR, CB or S</span></h4>${row('KR', 'Kick returner')}${row('PR', 'Punt returner')}<p class="muted small">Speed and agility matter most. If your pick is hurt, the fastest healthy player returns.</p></div>`;
  },
  emergencyCard(t) {
    const others = teamPlayers(t).filter(p => p.pos !== 'K' && p.pos !== 'P');
    const row = pos => { const cur = t.emergency && t.emergency[pos], list = others.slice().sort((a, b) => kickScore(b, pos) - kickScore(a, pos)), best = list[0];
      return `<label class="kv"><span>Emergency ${pos === 'K' ? 'kicker' : 'punter'}</span><select class="input" onchange="UI.setEmergency('${pos}',this.value)"><option value="">Auto (best leg)${best ? ' · ' + esc(playerName(best, true)) : ''}</option>${list.map(p => `<option value="${p.id}" ${cur === p.id ? 'selected' : ''}>${p.pos} ${esc(playerName(p, true))} · PWR ${p.ratings.KPW} ACC ${p.ratings.KAC}</option>`).join('')}</select></label>`; };
    return `<div class="card depth"><h4>Emergency kicker & punter <span class="muted small">any position</span></h4>${row('K')}${row('P')}<p class="muted small">Only used when you have no healthy ${'K'} or ${'P'}. Position players kick much worse than a real kicker, so keep one on the roster.</p></div>`;
  },
  setEmergency(pos, id) { const t = S.teams[S.user]; t.emergency = t.emergency || {}; t.emergency[pos] = id || null; UI.autosave(); UI.toast(`Emergency ${pos === 'K' ? 'kicker' : 'punter'} set.`); },
  setReturner(kind, id) { const t = S.teams[S.user]; t.returners = t.returners || {}; t.returners[kind] = id || null; UI.autosave(); UI.toast(kind === 'KR' ? 'Kick returner set.' : 'Punt returner set.'); },
  moveDepth(pos, i, d) { const t = S.teams[S.user], a = t.depth[pos]; [a[i], a[i + d]] = [a[i + d], a[i]]; t.userDepth = true; UI.render(); UI.autosave(); },
  resetDepth() { const t = S.teams[S.user]; t.userDepth = false; autoDepth(t); UI.render(); UI.autosave(); },
  staffView() {
    const t = S.teams[S.user];
    return ['oc', 'dc', 'stc'].map(k => { const c = S.coaches[t[k]]; const role = k.toUpperCase();
      if (!c) return `<div class="card"><h3>${role}: vacant</h3><p class="muted">You need a ${role} before kickoff (the cheapest candidate is hired automatically).</p><button class="btn primary" onclick="UI.go('market','coaches')">Hire a ${role}</button></div>`;
      return UI.coachCard(c, `<button class="btn ghost" onclick="UI.fireCoachUI('${c.id}')">Fire (${fmtM(c.salary * c.yearsLeft * 0.5)} buyout)</button>`);
    }).join('');
  },
  coachCard(c, actions) {
    const schemes = COACH_SCHEMES[c.role];
    return `<div class="card coach"><div class="row between"><div><span class="pos">${c.role}</span> <b>${esc(c.firstName + ' ' + c.lastName)}</b> <button class="iconbtn sm rnbtn" aria-label="Edit name" onclick="event.stopPropagation();UI.renameSheet('c','${c.id}')">✏️</button><div class="muted small">Age ${c.age} · Career ${c.record.w}-${c.record.l}</div></div>${UI.ovrBadge(c.rating)}</div>
      <div class="kv"><span>Scheme</span><b>${c.scheme}</b></div><p class="muted small">${schemes[c.scheme].d}</p>
      ${c.trait ? `<div class="kv"><span>Trait</span><b>${c.trait}</b></div><p class="muted small">${COACH_TRAITS[c.trait]}</p>` : ''}
      <div class="kv"><span>${c.teamId ? 'Salary' : 'Asking'}</span><b>${fmtM(c.teamId ? c.salary : c.asking)}/yr${c.teamId ? ' · ' + c.yearsLeft + ' yr left' : ''}</b></div>${actions || ''}</div>`;
  },
  fireCoachUI(id) { const c = S.coaches[id], t = S.teams[S.user]; UI.confirm(`Fire ${c.lastName}?`, `You'll pay a ${fmtM(c.salary * c.yearsLeft * 0.5)} buyout from team funds.`, 'Fire', () => { fireCoach(t, c); UI.autosave(); UI.render(); }); },

  /* ---------- Player card ---------- */
  playerCard(id) {
    const p = S.players[id]; if (!p) return;
    const v = scoutView(p), mine = p.teamId === S.user, t = p.teamId ? S.teams[p.teamId] : null;
    const st = p.stats.season, cr = p.stats.career;
    const statLine = s => ST_POS.includes(p.pos) ? `Kick power ${p.ratings.KPW}, accuracy ${p.ratings.KAC}` : p.pos === 'QB' ? `${s.comp}/${s.att}, ${s.passYds} yds, ${s.passTD} TD, ${s.int} INT · ${s.rushYds} rush` : OFF_POS.includes(p.pos) ? `${s.rec} rec, ${s.recYds} yds, ${s.recTD} TD · ${s.rushYds} rush, ${s.rushTD} TD` : `${s.tkl} tkl, ${s.sacks} sacks, ${s.defInt} INT`;
    const ratingRows = RAT.filter(k => (v.ratings[k] || v.exact) && (!(k === 'KPW' || k === 'KAC') || p.pos === 'K' || p.pos === 'P')).sort((a, b) => (WEIGHTS[p.pos][b] || 0) - (WEIGHTS[p.pos][a] || 0)).map(k => {
      const [lo, hi] = v.ratings[k]; const key = WEIGHTS[p.pos][k];
      return `<div class="rrow ${key ? 'key' : ''}"><span>${RAT_NAMES[k]}</span><span class="rbar">${lo === hi ? `<i style="left:0;width:${lo / 99 * 100}%"></i>` : `<i style="left:${lo / 99 * 100}%;width:${Math.max(1.5, (hi - lo) / 99 * 100)}%;opacity:.7"></i>`}</span><b class="num">${lo === hi ? lo : lo + '–' + hi}</b>${mine ? CC.rowBtn(p, k) : ''}</div>`;
    }).join('');
    const cb = combine(p);
    let actions = '';
    if (mine) actions = `<div class="row gap">${p.expiring ? `<button class="btn primary grow" onclick="UI.offerSheet('${p.id}',true)">Re-sign</button>` : ''}${canExtend(p) ? `<button class="btn primary grow" onclick="UI.offerSheet('${p.id}',false,true)">Extend contract</button>` : ''}<button class="btn ghost grow" onclick="UI.releaseUI('${p.id}')">Release</button></div><button class="btn" onclick="UI.posSheet('${p.id}')">Change position…</button>` + (tradeWindow().open && !p.expiring ? `<div class="row gap"><button class="btn grow" onclick="UI.shopPlayer('${p.id}')">Shop him</button><button class="btn grow" onclick="UI.openTrade(null,null,'${p.id}')">Trade…</button></div>${UI.sw('On the trade block', !!p.onBlock, `UI.toggleBlock('${p.id}')`, { sub: 'Other teams will call with offers' })}` : '');
    else if (p.teamId && tradeWindow().open) actions = `<button class="btn primary" onclick="UI.openTrade('${p.teamId}','${p.id}')">Trade for him</button>`;
    else if (!p.teamId && !p.prospect && ['FA', 'PRESEASON', 'REGULAR', 'RESIGN'].includes(S.phase)) actions = `<button class="btn primary" onclick="UI.offerSheet('${p.id}')">Make an offer</button>`;
    if (!mine && !v.exact) actions += `<button class="btn" onclick="UI.scoutUI('${p.id}',true)">Scout to level ${p.scout + 1} (${scoutCost(p)} SP)</button>`;
    UI.sheet(`<div class="pc-head" style="--tp:${t ? t.primary : '#334155'}">${t ? logoSVG(t, 46) : ''}<div class="grow"><div class="small">${p.pos} · #${p.jersey ?? '–'} · ${t ? esc(teamLabel(t)) : p.prospect ? 'Draft prospect' : 'Free agent'}</div><h3>${esc(playerName(p))} <button class="iconbtn sm rnbtn" aria-label="Edit name" onclick="UI.renameSheet('p','${p.id}')">✏️</button></h3><div class="small">Age ${p.age} · ${Math.floor(p.heightIn / 12)}'${p.heightIn % 12}" · ${p.weightLb} lb · ${p.yearsPro} yr pro</div><div class="small">${esc(p.college)}</div></div>
      <div class="center">${v.exact ? UI.ovrBadge(p.ovr) : UI.ovrBadge((v.ovr[0] + v.ovr[1]) / 2, v.ovr)}<div class="small">POT ${v.exact ? p.potential : v.potGrade}</div></div></div>
      ${!v.exact ? `<div class="scoutlvl">Scouting level ${p.scout}/3 ${'●'.repeat(p.scout)}${'○'.repeat(3 - p.scout)}</div>` : ''}
      <div class="chips">${v.traits.map(tr => `<span class="chip trait" title="${esc(TRAITS[tr].d)}">${tr}</span>`).join('')}${!v.exact && v.traits.length < p.traits.length ? '<span class="chip muted">? hidden traits</span>' : ''}</div>
      ${v.traits.length ? `<p class="muted small">${v.traits.map(tr => `<b>${tr}:</b> ${TRAITS[tr].d}`).join(' · ')}</p>` : ''}
      ${mine ? CC.header(p) : ''}<div class="ratings ${mine ? 'mine' : ''}">${ratingRows || '<p class="muted">Scout him to reveal ratings.</p>'}</div>
      <div class="grid4 combine"><div><b>${cb.forty}</b><span>40-yd</span></div><div><b>${cb.bench}</b><span>Bench</span></div><div><b>${cb.vert}"</b><span>Vertical</span></div><div><b>${cb.shuttle}</b><span>Shuttle</span></div></div>
      ${p.teamId ? `<div class="kv"><span>Contract</span><b>${fmtM(p.contract.salary)}/yr · ${Math.max(0, p.contract.yearsLeft)} yr left</b></div>${p.contract.next ? `<div class="kv"><span>Extension</span><b>${fmtM(p.contract.next.salary)}/yr · ${p.contract.next.years} yr from next season</b></div>` : ''}` : ''}
      ${mine ? UI.moodBlock(p) : ''}
      ${!p.prospect ? `<div class="kv stack"><span>This season</span><b class="small">${statLine(st)}</b></div><div class="kv stack"><span>Career</span><b class="small">${statLine(cr)}</b></div>` : ''}
      <div class="col gap mt">${actions}</div>`);
  },
  /* ---------- edit a player's or coach's name (suggestion #62) ---------- */
  renameSheet(kind, id) {
    const x = kind === 'p' ? S.players[id] : S.coaches[id]; if (!x) return;
    UI.sheet(`<h3>Edit name</h3><p class="muted small">${kind === 'p' ? x.pos + ' · ' + (x.teamId || (x.prospect ? 'Draft prospect' : 'Free agent')) : COACH_TITLE[x.role] || x.role}</p>
      <label class="muted">First name <input id="rnFirst" class="input" maxlength="16" value="${esc(x.firstName)}" autocomplete="off"></label>
      <label class="muted">Last name <input id="rnLast" class="input" maxlength="20" value="${esc(x.lastName)}" autocomplete="off"></label>
      ${kind === 'p' ? `<label class="muted">Nickname (optional) <input id="rnNick" class="input" maxlength="16" value="${esc(x.nickname || '')}" autocomplete="off"></label>` : ''}
      <div id="rnMsg" class="muted small center"></div>
      <div class="row gap mt"><button class="btn ghost grow" onclick="UI.closeSheet();${kind === 'p' ? `UI.playerCard('${id}')` : 'UI.render()'}">Cancel</button><button class="btn primary grow" onclick="UI.saveRename('${kind}','${id}')">Save</button></div>`);
  },
  saveRename(kind, id) {
    const x = kind === 'p' ? S.players[id] : S.coaches[id]; if (!x) return;
    const clean = (v, n) => (v || '').replace(/[\u0000-\u001f<>"`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
    const f = clean($('#rnFirst').value, 16), l = clean($('#rnLast').value, 20), nick = $('#rnNick') ? clean($('#rnNick').value, 16) : null;
    if (!f || !l) { $('#rnMsg').textContent = 'First and last name are both needed.'; return; }
    const oldFull = x.firstName + ' ' + x.lastName, full = f + ' ' + l;
    if (full !== oldFull && NAMESET.has(full)) { $('#rnMsg').textContent = 'Someone in the league already has that name.'; return; }
    NAMESET.delete(oldFull); NAMESET.add(full);
    x.firstName = f; x.lastName = l; if (kind === 'p') x.nickname = nick || null;
    UI.autosave(); UI.closeSheet(); UI.render(); UI.toast('Name saved: ' + (kind === 'p' ? playerName(x) : full));
    if (kind === 'p') UI.playerCard(id);
  },
  /* ---------- change a player's position (suggestion #67) ---------- */
  posSheet(id, pick) {
    const p = S.players[id], t = S.teams[S.user]; if (!p || p.teamId !== S.user) return;
    if (S.liveGame || (typeof G !== 'undefined' && G && G.state !== 'FINAL')) { UI.toast('Finish the game first, then change positions.'); return; }
    const opts = POS.filter(x => x !== p.pos).map(x => posChangePreview(p, x)).sort((a, b) => b.ovr - a.ovr);
    const sel = opts.find(o => o.pos === pick);
    const count = pos => teamPlayers(t).filter(q => q.pos === pos).length;
    const delta = o => { const d = o.ovr - p.ovr; return `<span class="small ${d >= 0 ? 'pos-up' : 'pos-dn'}">${d >= 0 ? '+' : ''}${d}</span>`; };
    let foot = '<p class="muted small center">Tap a position to see what he would be there.</p>';
    if (sel) {
      const left = count(p.pos) - 1, need = CONFIG.ROSTER_REQ[p.pos];
      foot = `<div class="card"><div class="row between"><div><b>${p.pos} → ${sel.pos}</b><div class="muted small">OVR ${p.ovr} → <b>${sel.ovr}</b> · POT ${p.potential} → <b>${sel.pot}</b></div></div>${UI.ovrBadge(sel.ovr)}</div>
        ${sel.lost.length ? `<p class="muted small">Loses ${sel.lost.length > 1 ? 'traits' : 'trait'} that only work elsewhere: <b>${sel.lost.join(', ')}</b></p>` : ''}
        ${left < need ? `<p class="small" style="color:#F59E0B">Leaves you with ${left} ${p.pos}${left === 1 ? '' : 's'} (you should carry ${need}).</p>` : ''}
        <p class="muted small">His ratings don't change, only how they count. You can move him back later.</p></div>
        <div class="row gap"><button class="btn ghost grow" onclick="UI.closeSheet();UI.playerCard('${id}')">Cancel</button><button class="btn primary grow" onclick="UI.doPosChange('${id}','${sel.pos}')">Move to ${sel.pos}</button></div>`;
    }
    UI.sheet(`<h3>Change position</h3><p class="muted small">${esc(playerName(p, true))} · now ${p.pos}, OVR ${p.ovr}${p.origPos && p.origPos !== p.pos ? ` · drafted as ${p.origPos}` : ''}</p>
      <div class="posgrid">${opts.map(o => `<button class="poscell ${sel && sel.pos === o.pos ? 'on' : ''}" onclick="UI.posSheet('${id}','${o.pos}')"><span class="pos">${o.pos}</span><b class="num">${o.ovr}</b>${delta(o)}<span class="muted small">${count(o.pos)} on roster</span></button>`).join('')}</div>${foot}`);
  },
  doPosChange(id, pos) {
    const p = S.players[id], from = p && p.pos; if (!p || !changePosition(p, pos)) return;
    UI.autosave(); UI.closeSheet(); UI.render(); UI.toast(`${playerName(p, true)} moved ${from} → ${pos} (OVR ${p.ovr}).`); UI.playerCard(id);
  },
  releaseUI(id) {
    const p = S.players[id], t = S.teams[S.user], dc = deadCapFor(p);
    UI.confirm(`Release ${playerName(p, true)}?`, `Dead cap: ${fmtM(dc[0])} this season${dc[1] ? `, ${fmtM(dc[1])} per year after` : ''}. He becomes a free agent.`, 'Release', () => { releasePlayer(t, p); UI.autosave(); UI.render(); UI.toast(playerName(p, true) + ' released.'); });
  },

  /* ---------- Offers ---------- */
  offerSheet(id, resign, extend) {
    const p = S.players[id], t = S.teams[S.user];
    const ask = resign ? p.resignAsk : extend ? extendAsk(p) : marketValueEst(p), maxS = m05(S.cap * CONFIG.MAX_SALARY_PCT);
    UI._offer = { id, resign, extend, sal: ask, yrs: p.age >= 30 ? 3 : 2, bonus: 0 };
    const intro = extend
      ? `<h3>Extend: ${esc(playerName(p))}</h3><p class="muted small">${p.pos} · Age ${p.age} · OVR ${p.ovr} · Mood ${p.morale}</p>
        <div class="kv"><span>Current deal</span><b>${fmtM(p.contract.salary)}/yr · ends after this season</b></div>
        <p class="muted small">He's asking about <b>${fmtM(ask)}/yr</b>. The new deal starts next season, so this year's cap doesn't change. Offers left: ${CONFIG.MAX_OFFERS - (p.offers || 0)}. Lowball him and he may refuse to talk for a while.</p>`
      : `<h3>${resign ? 'Re-sign' : 'Offer'}: ${esc(playerName(p))}</h3><p class="muted small">${p.pos} · Age ${p.age} · ${resign ? 'Asking' : 'Probably asking (scout him for a better read)'} about ${fmtM(ask)}/yr · Offers left: ${CONFIG.MAX_OFFERS - (p.offers || 0)}</p>`;
    UI.sheet(`${intro}
      <label class="slider"><span>Salary <b id="oSal"></b></span><input type="range" min="${CONFIG.MIN_SALARY}" max="${maxS}" step="0.05" value="${ask}" oninput="UI._offer.sal=+this.value;UI.offerUpd()"></label>
      <label class="slider"><span>Years <b id="oYrs"></b></span><input type="range" min="1" max="5" step="1" value="${UI._offer.yrs}" oninput="UI._offer.yrs=+this.value;UI.offerUpd()"></label>
      <label class="slider"><span>Signing bonus (cash) <b id="oBon"></b></span><input type="range" min="0" max="${Math.max(0, Math.min(15, Math.floor(t.cash)))}" step="0.25" value="0" oninput="UI._offer.bonus=+this.value;UI.offerUpd()"></label>
      <div class="kv"><span>${extend ? 'Cap room vs. new salary' : 'Cap space after'}</span><b id="oCap"></b></div><div class="kv"><span>Team funds after</span><b id="oCash"></b></div>
      <div class="interest"><span>Interest</span><div id="oInt" class="meter"></div><b id="oIntL"></b></div>
      <button class="btn primary big" onclick="UI.submitOffer()">${extend ? 'Offer extension' : 'Submit offer'}</button><div id="oMsg" class="muted center"></div>`);
    UI.offerUpd();
  },
  offerUpd() {
    const o = UI._offer, p = S.players[o.id], t = S.teams[S.user];
    $('#oSal').textContent = fmtM(o.sal); $('#oYrs').textContent = o.yrs; $('#oBon').textContent = fmtM(o.bonus);
    const space = o.resign || o.extend ? capSpace(t) + p.contract.salary - o.sal : capSpace(t) - o.sal;
    $('#oCap').innerHTML = UI.money(space); $('#oCash').innerHTML = UI.money(t.cash - o.bonus);
    // noisy interest estimate (±5) so it's not an exact readout
    const sc = offerScore(t, p, o.sal, o.yrs, o.bonus).score + (p.noise.ovr || 0) * 1.6;
    const lvl = sc >= 74 ? 5 : sc >= 68 ? 4 : sc >= 62 ? 3 : sc >= 55 ? 2 : 1;
    $('#oInt').innerHTML = [1, 2, 3, 4, 5].map(i => `<i class="${i <= lvl ? 'on l' + lvl : ''}"></i>`).join('');
    $('#oIntL').textContent = ['', 'Cold', 'Cool', 'Lukewarm', 'Warm', 'Hot'][lvl];
  },
  submitOffer() {
    const o = UI._offer, p = S.players[o.id], t = S.teams[S.user];
    const r = makeOffer(t, p, o.sal, o.yrs, o.bonus, o.resign, o.extend);
    if (r.result === 'accept') { AUDIO.init(); AUDIO.catch(); UI.closeSheet(); UI.autosave(); UI.render(); UI.toast(r.msg); return; }
    if (o.extend && r.result === 'reject') { UI.closeSheet(); UI.autosave(); UI.render(); UI.toast(r.msg, 'bad'); return; }
    $('#oMsg').innerHTML = `<span class="${r.result === 'counter' ? 'warnText' : 'neg'}">${esc(r.msg)}</span>${r.counter ? ` <button class="chip" onclick="UI.acceptCounter(${r.counter})">Offer ${fmtM(r.counter)}</button>` : ''}`;
    UI.autosave();
  },
  acceptCounter(v) { UI._offer.sal = v; document.querySelector('.slider input').value = v; UI.offerUpd(); UI.submitOffer(); },

  /* ---------- SCOUT ---------- */
  tab_scout() {
    const t = S.teams[S.user], sub = UI.sub.scout || (S.phase === 'DRAFT' || S.phase === 'RESIGN' ? 'prospects' : 'fa');
    UI.sub.scout = sub;
    let pool = Object.values(S.players).filter(p => p.teamId !== S.user && (sub === 'prospects' ? p.prospect : sub === 'fa' ? !p.teamId && !p.prospect : p.teamId));
    if (UI.scoutPos !== 'ALL') pool = pool.filter(p => p.pos === UI.scoutPos);
    if (UI.scoutLvl !== 'ALL') pool = pool.filter(p => p.scout === +UI.scoutLvl);
    if (sub === 'prospects' && UI.scoutCollege !== 'ALL') pool = pool.filter(p => p.college === UI.scoutCollege);
    pool.sort((a, b) => { const va = scoutView(a), vb = scoutView(b); return (vb.ovr[0] + vb.ovr[1]) - (va.ovr[0] + va.ovr[1]); });
    const colleges = [...new Set(Object.values(S.players).filter(p => p.prospect).map(p => p.college))].sort();
    return UI.subtabs('scout', [['prospects', 'Draft Prospects'], ['fa', 'Free Agents'], ['league', 'League Players']]) +
      `<div class="card sp"><b>${t.sp} SP</b><span class="muted small">Level 1: ${CONFIG.SCOUT_COST[0]} · Level 2: ${CONFIG.SCOUT_COST[1]} · Level 3: ${CONFIG.SCOUT_COST[2]} SP (+1 for non-prospects)</span></div>
      <div class="filters"><select class="input" onchange="UI.scoutPos=this.value;UI.render()">${['ALL', ...POS].map(p => `<option ${UI.scoutPos === p ? 'selected' : ''}>${p}</option>`).join('')}</select>
      <select class="input" onchange="UI.scoutLvl=this.value;UI.render()">${['ALL', '0', '1', '2', '3'].map(l => `<option value="${l}" ${UI.scoutLvl === l ? 'selected' : ''}>${l === 'ALL' ? 'Any level' : 'Level ' + l}</option>`).join('')}</select>
      ${sub === 'prospects' ? `<select class="input" onchange="UI.scoutCollege=this.value;UI.render()"><option value="ALL">All colleges</option>${colleges.map(c => `<option ${UI.scoutCollege === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>` : ''}</div>
      ${sub === 'prospects' && UI.scoutCollege !== 'ALL' ? `<button class="btn" onclick="UI.tripUI()">Scouting trip to ${esc(UI.scoutCollege)} (${fmtM(CONFIG.SCOUT_TRIP)})</button>` : ''}
      ${!pool.length ? `<p class="muted">${sub === 'prospects' ? 'The draft class is announced after the season.' : 'Nobody here.'}</p>` : ''}
      <div class="list">${pool.slice(0, 80).map(p => UI.scoutRow(p)).join('')}</div>`;
  },
  scoutRow(p) {
    const v = scoutView(p), cb = combine(p);
    return `<div class="prow"><span class="pos">${p.pos}</span><span class="grow" onclick="UI.playerCard('${p.id}')"><b>${esc(playerName(p, true))}</b> <span class="muted small">${p.teamId || esc(p.college)}</span>
      <div class="muted small">Age ${p.age} · 40: ${cb.forty} · Bench ${cb.bench} · POT ${v.exact ? p.potential : v.potGrade}</div>
      <div class="rangebar" title="Overall ${v.ovr[0]}–${v.ovr[1]}"><i style="left:${v.ovr[0] / 99 * 100}%;width:${Math.max(1.5, (v.ovr[1] - v.ovr[0]) / 99 * 100)}%"></i></div></span>
      ${v.exact ? UI.ovrBadge(p.ovr) : `<button class="chip" onclick="UI.scoutUI('${p.id}')">Scout L${p.scout + 1}<br><span class="small">${scoutCost(p)} SP</span></button>`}</div>`;
  },
  scoutUI(id, card) { const r = scoutPlayer(S.players[id]); UI.toast(r.msg, r.result === 'accept' ? '' : 'bad'); if (r.result === 'accept') { UI.autosave(); UI.render(); if (card) UI.playerCard(id); } },
  tripUI() { const r = scoutingTrip(UI.scoutCollege); UI.toast(r.msg, r.result === 'accept' ? '' : 'bad'); UI.autosave(); UI.render(); },

  /* ---------- MARKET ---------- */
  tab_market() {
    const sub = UI.sub.market || (S.phase === 'RESIGN' ? 'resign' : 'fa'), t = S.teams[S.user];
    UI.sub.market = sub;
    let body = '';
    if (sub === 'fa') {
      const open = ['FA', 'PRESEASON', 'REGULAR', 'RESIGN'].includes(S.phase);
      let pool = Object.values(S.players).filter(p => !p.teamId && !p.prospect);
      if (UI.scoutPos !== 'ALL') pool = pool.filter(p => p.pos === UI.scoutPos);
      pool.sort((a, b) => { const va = scoutView(a), vb = scoutView(b); return (vb.ovr[0] + vb.ovr[1]) - (va.ovr[0] + va.ovr[1]); });
      body = `${open ? '' : '<div class="warn">Free agent signings are closed during the playoffs and draft.</div>'}
        <div class="filters"><select class="input" onchange="UI.scoutPos=this.value;UI.render()">${['ALL', ...POS].map(p => `<option ${UI.scoutPos === p ? 'selected' : ''}>${p}</option>`).join('')}</select><span class="muted small">Cap space ${fmtM(capSpace(t))} · Roster ${t.roster.length}/${CONFIG.ROSTER_MAX}</span></div>
        <div class="list">${pool.slice(0, 80).map(p => UI.playerRow(p, `Interest ${p.spurned && p.spurnedBy === S.user ? 'soured' : 'open'}`)).join('')}</div>`;
    } else if (sub === 'trades') {
      body = UI.tradeCenter();
    } else if (sub === 'resign') {
      const exp = teamPlayers(t).filter(p => p.expiring);
      body = S.phase !== 'RESIGN' ? '<p class="muted">Re-signing happens at the start of the offseason. Contracts with 0 years left show up here.</p>' :
        `<p class="muted small">Re-signing asks: market value ×1.05 if morale ≥ 70, ×1.20 if morale < 50. Loyalty gives +10 interest.</p><div class="list">${exp.map(p => `<div class="prow" onclick="UI.offerSheet('${p.id}',true)"><span class="pos">${p.pos}</span><span class="grow"><b>${esc(playerName(p, true))}</b><div class="muted small">Age ${p.age} · Morale ${p.morale} · Asks ${fmtM(p.resignAsk)}/yr</div></span>${UI.ovrBadge(p.ovr)}</div>`).join('') || '<p class="muted">Nobody left to re-sign.</p>'}</div>`;
    } else if (sub === 'coaches') {
      body = `<p class="muted small">Coaches are paid from team funds, not the cap. Offers ≥95% of asking are accepted; 80–95% is a gamble; below 80% they walk for 2 weeks.</p>` +
        ['OC', 'DC', 'STC'].map(role => `<h3>${COACH_TITLE[role]} candidates</h3>` + S.coachMarket.map(id => S.coaches[id]).filter(c => c.role === role).sort((a, b) => b.rating - a.rating).map(c => UI.coachCard(c, c.blockedUntil && c.blockedUntil > timeKey() ? `<button class="btn" disabled>Not interested right now</button>` : `<button class="btn primary" onclick="UI.coachOfferSheet('${c.id}')">Make an offer</button>`)).join('')).join('');
    } else if (sub === 'facilities') {
      // "Managing" (Suggestion #74): spend coaching credits on the front office, or team funds on facilities
      body = MGR.panel(t) + '<h3>Facilities</h3>' + Object.entries(CONFIG.FACILITIES).map(([k, f]) => { const lvl = t.facilities[k];
        const cc = lvl < 3 ? MGR.facCost(k, lvl) : 0;
        return `<div class="card"><div class="row between"><h3>${f.name}</h3><span class="lvl">${'■'.repeat(lvl)}${'□'.repeat(3 - lvl)}</span></div>
        <p class="muted small">${lvl ? 'Now: ' + f.desc[lvl - 1] : 'Not built'}</p>${lvl < 3 ? `<p class="small">Next: ${f.desc[lvl]}</p><div class="mgr-btns"><button class="btn ${t.cash >= f.cost[lvl] ? 'primary' : ''}" onclick="UI.buyFac('${k}')">${fmtM(f.cost[lvl])} funds</button><button class="btn ${CC.bal() >= cc ? 'primary' : ''}" onclick="MGR.fac('${k}')">${cc} CC</button></div>` : '<p class="small">Max level</p>'}</div>`; }).join('');
    }
    return UI.subtabs('market', [['fa', 'Free Agents'], ['resign', 'Re-sign'], ['trades', 'Trades' + ((S.tradeOffers || []).length ? ' •' : '')], ['coaches', 'Coaches'], ['facilities', 'Managing']]) + body;
  },
  coachOfferSheet(id) {
    const c = S.coaches[id];
    UI._coffer = { id, sal: c.asking, yrs: 2 };
    UI.sheet(`${UI.coachCard(c)}<label class="slider"><span>Salary <b id="cSal">${fmtM(c.asking)}</b></span><input type="range" min="0.4" max="3.5" step="0.05" value="${c.asking}" oninput="UI._coffer.sal=+this.value;$('#cSal').textContent=fmtM(+this.value)"></label>
      <label class="slider"><span>Years <b id="cYrs">2</b></span><input type="range" min="1" max="4" step="1" value="2" oninput="UI._coffer.yrs=+this.value;$('#cYrs').textContent=this.value"></label>
      ${S.teams[S.user][c.role.toLowerCase()] ? `<p class="warnText small">Hiring him replaces your current ${c.role}, with a buyout.</p>` : ''}
      <button class="btn primary big" onclick="UI.submitCoach()">Offer the job</button>`);
  },
  submitCoach() { const o = UI._coffer, r = coachOffer(S.teams[S.user], S.coaches[o.id], o.sal, o.yrs); UI.closeSheet(); UI.toast(r.msg, r.result === 'accept' ? '' : 'bad'); UI.autosave(); UI.render(); },
  buyFac(k) { const r = buyFacility(S.teams[S.user], k); UI.toast(r.msg, r.result === 'accept' ? '' : 'bad'); UI.autosave(); UI.render(); },

  /* ---------- LEAGUE ---------- */
  // Suggestion #57: the postseason bracket, seeds and all, in playoff gold
  bracket() {
    const P = S.playoffs; if (!P) return '';
    const pro = proPlayoffs(), seedOf = a => pro ? P.seeds.filter(x => S.teams[x].conf === S.teams[a].conf).indexOf(a) + 1 : P.seeds.indexOf(a) + 1;
    const side = (a, pts, won, played) => { const t = S.teams[a]; return `<div class="bk-t ${won ? 'won' : played ? 'lost' : ''} ${a === S.user ? 'me' : ''}"><span class="bk-s">${seedOf(a)}</span>${logoSVG(t, 18)}<b>${t.abbr}</b><span class="grow"></span><b class="num">${played ? pts : ''}</b></div>`; };
    const champ = S.history.champions.find(c => c.season === S.season);
    const rounds = P.rounds.map((r, i) => `<div class="bk-round"><div class="bk-lbl">${esc((r[0] || {}).label || 'Round ' + (i + 1))}</div>${r.map(g => `<div class="bk-g">${side(g.away, g.as, g.played && g.as > g.hs, g.played)}${side(g.home, g.hs, g.played && g.hs > g.as, g.played)}</div>`).join('')}${i === 0 && P.byes && P.byes.length ? `<div class="bk-bye">Bye: ${P.byes.map(a => `(${seedOf(a)}) ${a}`).join(', ')}</div>` : ''}</div>`).join('');
    return `<div class="card bracket"><h3>🏆 Postseason${champ ? ` · <span>${esc(S.teams[champ.champ].city)} won the Cup</span>` : ''}</h3>${rounds}</div>`;
  },
  tab_league() {
    const sub = UI.sub.league || 'standings';
    let body = '';
    if (sub === 'standings') {
      // Suggestion #59: division / conference / league tables with clinch marks and a key
      const marks = clinchMarks(), confs = confsOf(), divs = leagueDivs(), hasConf = confs.length > 1 && confs.length < divs.length;
      let mode = UI.standMode || 'div'; if (mode === 'conf' && !hasConf) mode = 'div';
      const strk = t => t.rec.streak > 0 ? 'W' + t.rec.streak : t.rec.streak < 0 ? 'L' + -t.rec.streak : '–';
      const mk = t => marks[t.abbr] ? `<i class="cmark m-${marks[t.abbr]}">${marks[t.abbr]}</i>` : '';
      const table = (title, list, ranked, cut) => `<div class="card"><h3>${title}</h3><div class="stand hdr">${ranked ? '<span class="rk">#</span>' : ''}<span class="grow">Team</span><span>W</span><span>L</span><span>T</span><span>PF</span><span>PA</span><span>Strk</span></div>${list.map((t, i) => `${cut && i === cut ? '<div class="standcut">playoff line</div>' : ''}<div class="stand ${t.abbr === S.user ? 'me' : ''}" onclick="UI.teamPage('${t.abbr}')">${ranked ? `<span class="rk">${i + 1}</span>` : ''}<span class="grow">${logoSVG(t, 22)} <span class="stname"><b>${esc(t.city)}${mk(t)}</b><small>${esc(t.name)}</small></span></span><span>${t.rec.w}</span><span>${t.rec.l}</span><span>${t.rec.t}</span><span>${t.rec.pf}</span><span>${t.rec.pa}</span><span>${strk(t)}</span></div>`).join('')}</div>`;
      // playoff order for a pool: division winners first, then the rest by record (the same rule as the real seeding)
      const pro = proPlayoffs(), P = pro ? 7 : playoffSize(nTeams());
      const order = list => { const w = divs.map(d => list.filter(t => t.div === d).sort(cmpTeams)[0]).filter(Boolean).sort(cmpTeams).slice(0, P); return w.concat(list.filter(t => !w.includes(t)).sort(cmpTeams)); };
      const seg = `<div class="seg schedseg"><button class="chip ${mode === 'div' ? 'on' : ''}" onclick="UI.standMode='div';UI.render()">Division</button>${hasConf ? `<button class="chip ${mode === 'conf' ? 'on' : ''}" onclick="UI.standMode='conf';UI.render()">Conference</button>` : ''}<button class="chip ${mode === 'league' ? 'on' : ''}" onclick="UI.standMode='league';UI.render()">League</button></div>`;
      let tables;
      if (mode === 'conf') tables = confs.map(c => table(c + ' conference', order(Object.values(S.teams).filter(t => t.conf === c)), true, P)).join('');
      else if (mode === 'league') tables = pro ? table('League', standings(), true, 0) : table('League', order(Object.values(S.teams)), true, P);
      else tables = divs.map(div => table(div, standings(div), false, 0)).join('');
      const key = `<div class="card standkey"><b>Key</b><span><i class="cmark m-z">z</i> clinched the No. 1 seed${pro ? ' in its conference' : ''}${S.playoffs && S.playoffs.byes && S.playoffs.byes.length || pro ? ' (first-round bye)' : ''}</span><span><i class="cmark m-y">y</i> clinched the division</span><span><i class="cmark m-x">x</i> clinched a playoff spot</span><span><i class="cmark m-e">e</i> eliminated from the playoffs</span>${mode !== 'div' ? `<span class="muted small">${mode === 'league' && pro ? 'Seeding is by conference: see the Conference tab.' : `Ranked in playoff order: division winners first, then the best records. The top ${P} ${pro ? 'in each conference ' : ''}make it.`}</span>` : ''}</div>`;
      body = (S.playoffs ? UI.bracket() : '') + seg + tables + key;
    } else if (sub === 'schedule') {
      const mode = UI.schedMode || 'week', weeks = S.schedule.length;
      const wkNow = S.phase === 'REGULAR' ? Math.min(S.week, weeks) : S.phase === 'PRESEASON' ? 1 : weeks;
      const wk = clamp(UI.schedWeek || wkNow, 1, weeks);
      const wxTag = g => { const w = WEATHER.forGame(g); return `<span class="wxtag" title="${esc(WEATHER.text(w))}">${WEATHER.short(w)}</span>`; };
      const seg = `<div class="seg schedseg"><button class="chip ${mode === 'week' ? 'on' : ''}" onclick="UI.schedMode='week';UI.render()">League board</button><button class="chip ${mode === 'mine' ? 'on' : ''}" onclick="UI.schedMode='mine';UI.render()">My games</button></div>`;
      if (mode === 'mine') {
        body = seg + `<div class="card">${S.schedule.map((wkG, i) => { const g = wkG.find(x => x.home === S.user || x.away === S.user); if (!g) return `<div class="lrow"><span class="muted" style="width:44px">Wk ${i + 1}</span><span class="grow muted">Bye</span></div>`; const opp = S.teams[g.home === S.user ? g.away : g.home];
          const res = g.played ? (() => { const us = g.home === S.user ? g.hs : g.as, them = g.home === S.user ? g.as : g.hs; return `<b class="${us > them ? 'pos-t' : us < them ? 'neg' : ''}">${us > them ? 'W' : us < them ? 'L' : 'T'} ${us}–${them}</b>`; })() : wxTag(g);
          return `<div class="lrow ${i + 1 === S.week && S.phase === 'REGULAR' ? 'me' : ''}"><span class="muted" style="width:44px">Wk ${i + 1}</span><span class="grow">${g.home === S.user ? 'vs' : '@'} ${logoSVG(opp, 20)} ${esc(opp.city)}</span>${res}</div>`; }).join('')}</div>`;
      } else {
        const games = S.schedule[wk - 1] || [];
        const row = g => { const h = S.teams[g.home], a = S.teams[g.away], mine = g.home === S.user || g.away === S.user;
          const right = g.played ? `<b class="num">${g.as}–${g.hs}</b>` : wxTag(g);
          return `<div class="lrow board ${mine ? 'me' : ''}"><span class="bteam">${logoSVG(a, 22)}<b>${a.abbr}</b><span class="muted small">${a.rec.w}-${a.rec.l}</span></span><span class="muted small">@</span><span class="bteam">${logoSVG(h, 22)}<b>${h.abbr}</b><span class="muted small">${h.rec.w}-${h.rec.l}</span></span><span class="grow"></span>${right}</div>`; };
        body = seg + `<div class="card"><div class="row gap weeknav"><button class="chip" ${wk <= 1 ? 'disabled' : ''} onclick="UI.schedWeek=${wk - 1};UI.render()">‹</button><h3 class="grow center">Week ${wk}${wk === wkNow && S.phase === 'REGULAR' ? ' · this week' : ''}</h3><button class="chip" ${wk >= weeks ? 'disabled' : ''} onclick="UI.schedWeek=${wk + 1};UI.render()">›</button></div>
          ${games.slice().sort((x, y) => (y.home === S.user || y.away === S.user) - (x.home === S.user || x.away === S.user)).map(row).join('')}
          <p class="small muted mt">Weather is a forecast until kickoff. Rain, snow and wind change the game a little: see How to Play.</p></div>` +
          (S.playoffs ? UI.bracket() : '');
      }
    } else if (sub === 'leaders') {
      const all = Object.values(S.players).filter(p => p.teamId);
      const cats = [['passYds', 'Passing yards'], ['passTD', 'Passing TDs'], ['rushYds', 'Rushing yards'], ['recYds', 'Receiving yards'], ['recTD', 'Receiving TDs'], ['tkl', 'Tackles'], ['sacks', 'Sacks'], ['defInt', 'Interceptions']];
      body = cats.map(([k, l]) => `<div class="card"><h4>${l}</h4>${all.slice().sort((a, b) => b.stats.season[k] - a.stats.season[k]).slice(0, 5).map((p, i) => `<div class="lrow" onclick="UI.playerCard('${p.id}')"><span class="muted" style="width:18px">${i + 1}</span><span class="grow">${esc(playerName(p, true))} <span class="muted small">${p.pos} · ${p.teamId}</span></span><b class="num">${p.stats.season[k]}</b></div>`).join('')}</div>`).join('');
    } else if (sub === 'teams') {
      body = `<div class="teamgrid">${Object.values(S.teams).map(t => `<div class="card tg" onclick="UI.teamPage('${t.abbr}')" style="border-top:4px solid ${t.primary}">${logoSVG(t, 54)}${plainTeam(t) ? '' : `<b>${esc(t.city)}</b>`}${wordmark(t, 16)}<span class="muted small">${t.rec.w}-${t.rec.l} · OVR ${teamRatings(t).overall}</span></div>`).join('')}</div>`;
    } else if (sub === 'history') {
      body = `<div class="card"><h3>Champions</h3>${S.history.champions.slice().reverse().map(c => `<div class="lrow"><span class="muted" style="width:60px">S${c.season}</span><span class="grow">${logoSVG(S.teams[c.champ], 22)} ${esc(S.teams[c.champ].city)} def. ${c.runner}</span><b>${c.score}</b></div>`).join('') || '<p class="muted">No champions yet.</p>'}</div>` +
        S.history.awards.slice().reverse().map(a => `<div class="card"><h4>Season ${a.season} awards</h4>${['MVP', 'OPOY', 'DPOY', 'ROY', 'COY'].map(k => `<div class="kv stack"><span>${k}</span><b>${esc(a[k])}</b></div>`).join('')}</div>`).join('') +
        `<div class="card"><h4>Developer tools</h4><p class="muted small">Runs a 10-season auto-sim on a copy of this league and checks the rules. Your save is not changed.</p><button class="btn ghost" onclick="UI.runTest()">Run 10-season test</button><div id="testOut" class="small mono"></div></div>`;
    }
    return UI.subtabs('league', [['standings', 'Standings'], ['schedule', 'Schedule'], ['leaders', 'Leaders'], ['teams', 'Teams'], ['history', 'History']]) + body;
  },
  teamPage(abbr) {
    const t = S.teams[abbr], r = teamRatings(t), oc = S.coaches[t.oc], dc = S.coaches[t.dc];
    UI.sheet(`<div class="team-hero" style="--tp:${t.primary};--ts:${t.secondary};--ta:${t.accent}">${logoSVG(t, 80)}<div><div class="small">${esc(plainTeam(t) ? (t.div || '') : t.city)}</div>${wordmark(t, 26)}<div class="small">“${esc(t.slogan)}” · ${esc(t.stadium)}</div></div></div>
      <div class="grid2"><div class="kv"><span>Record</span><b>${t.rec.w}-${t.rec.l}-${t.rec.t}</b></div><div class="kv"><span>Overall</span><b>${r.overall}</b></div><div class="kv"><span>Offense</span><b>${Math.round(r.offense)}</b></div><div class="kv"><span>Defense</span><b>${Math.round(r.defense)}</b></div><div class="kv"><span>Fans</span><b>${t.fans}</b></div><div class="kv"><span>Prestige</span><b>${t.prestige}</b></div><div class="kv"><span>Cups</span><b>${t.cups.length ? t.cups.map(s => 'S' + s).join(', ') : '—'}</b></div><div class="kv"><span>Cap space</span><b>${fmtM(capSpace(t))}</b></div></div>
      <div class="kv stack"><span>Offensive coordinator</span><b>${oc ? esc(oc.firstName + ' ' + oc.lastName) + ' · ' + oc.scheme + ' · ' + oc.rating : 'Vacant'}</b></div>
      <div class="kv stack"><span>Defensive coordinator</span><b>${dc ? esc(dc.firstName + ' ' + dc.lastName) + ' · ' + dc.scheme + ' · ' + dc.rating : 'Vacant'}</b></div>
      <h4>Roster</h4><div class="list">${teamPlayers(t).sort((a, b) => POS.indexOf(a.pos) - POS.indexOf(b.pos) || b.ovr - a.ovr).map(p => UI.playerRow(p)).join('')}</div>`);
  },
  runTest() {
    const out = $('#testOut'); out.textContent = 'Running…';
    setTimeout(() => {
      const backup = exportSave(); const t0 = performance.now(); const res = { cap: true, legal: true, dup: 0, err: null, champs: [] };
      try {
        for (let i = 0; i < 10; i++) {
          autoSimSeason();
          const names = new Set(); for (const p of Object.values(S.players)) { const n = p.firstName + ' ' + p.lastName; if (names.has(n)) res.dup++; names.add(n); }
          for (const t of Object.values(S.teams)) { if (capSpace(t) < -0.01) res.cap = false; if (rosterIssues(t).length) res.legal = false; }
          res.champs.push(S.history.champions.at(-1).champ);
        }
      } catch (e) { res.err = e.message; }
      const ms = Math.round(performance.now() - t0);
      importSave(backup);
      out.innerHTML = `Done in ${ms} ms<br>Errors: ${res.err || 'none'}<br>Cap never exceeded: ${res.cap ? '✔' : '✘'}<br>Rosters legal: ${res.legal ? '✔' : '✘'}<br>Duplicate names: ${res.dup}<br>Champions: ${res.champs.join(', ')}`;
    }, 30);
  },

  /* ---------- DRAFT ROOM ---------- */
  draftRoom() {
    if (S.phase !== 'DRAFT') { UI.render(); return; }
    const over = draftRunCPU(); UI.autosave();
    if (over) { UI.enterHub(); UI.toast('The draft is complete. Free agency is open!'); UI.checkAlerts(); return; }
    const D = S.draft, pk = D.picks[D.cur];
    const pool = Object.values(S.players).filter(p => p.prospect).sort((a, b) => { const va = scoutView(a), vb = scoutView(b); return (vb.ovr[0] + vb.ovr[1] + (vb.potGrade === 'A' ? 8 : 0)) - (va.ovr[0] + va.ovr[1] + (va.potGrade === 'A' ? 8 : 0)); });
    const recent = D.picks.slice(Math.max(0, D.cur - 6), D.cur).reverse();
    clearInterval(UI._draftTimer); UI._draftLeft = 60;
    UI.html('#app', `<div class="page draft"><div class="pagehead"><button class="chip" onclick="clearInterval(UI._draftTimer);UI.enterHub()">← Hub</button><h2>Draft Room</h2></div>
      <div class="card onclock"><div>${logoSVG(S.teams[S.user], 48)}</div><div class="grow"><b>You're on the clock</b><div class="muted small">Round ${pk.round} · Pick ${pk.no}${pk.orig && pk.orig !== pk.team ? ' (from ' + pk.orig + ')' : ''} · Rookie deal ${fmtM(rookieSalary(pk.no))} × 3 yrs</div><button class="chip mt" onclick="UI.tradeCurrentPick()">Trade this pick</button></div><div class="clock" id="dClock">60</div></div>
      <div class="ticker">${recent.map(p => { const pl = S.players[p.player]; return `<span>#${p.no} ${p.team}${p.orig && p.orig !== p.team ? ' (via ' + p.orig + ')' : ''}: ${pl ? pl.pos + ' ' + esc(playerName(pl, true)) : ''}</span>`; }).join('')}</div>
      ${D.cur > 0 ? `<details class="card picklog"${UI._pickLogOpen ? ' open' : ''} ontoggle="UI._pickLogOpen=this.open"><summary><b>Picks so far</b> <span class="muted small">(${D.cur})</span></summary><div class="picklist">${D.picks.slice(0, D.cur).reverse().map(p => { const pl = S.players[p.player], mine = p.team === S.user; return `<div class="pkrow${mine ? ' mine' : ''}"><span class="muted">R${p.round} #${p.no}</span><b>${p.team}</b>${p.orig && p.orig !== p.team ? `<span class="muted small">via ${p.orig}</span>` : ''}<span class="grow"${pl ? ` onclick="UI.playerCard('${pl.id}')"` : ''}>${pl ? pl.pos + ' ' + esc(playerName(pl, true)) : ''}</span></div>`; }).join('')}</div></details>` : ''}
      <p class="muted small">★ = on your board (auto-picked if the clock runs out). SP: ${S.teams[S.user].sp}</p>
      <div class="list">${pool.map(p => { const v = scoutView(p), cb = combine(p), onB = D.board.includes(p.id);
        return `<div class="prow"><span class="pos">${p.pos}</span><span class="grow" onclick="UI.playerCard('${p.id}')"><b>${esc(playerName(p, true))}</b> <span class="muted small">${esc(p.college)}</span><div class="muted small">40: ${cb.forty} · POT ${v.potGrade} · Scout L${p.scout}</div></span>
          ${UI.ovrBadge((v.ovr[0] + v.ovr[1]) / 2, v.exact ? null : v.ovr)}<button class="chip ${onB ? 'on' : ''}" onclick="UI.toggleBoard('${p.id}')">★</button><button class="btn primary sm" onclick="UI.userPick('${p.id}')">Draft</button></div>`; }).join('')}</div></div>`);
    UI._draftTimer = setInterval(() => { if ($('#modal').className === 'open') return; UI._draftLeft--; const c = $('#dClock'); if (c) c.textContent = UI._draftLeft; else clearInterval(UI._draftTimer); if (UI._draftLeft <= 0) { clearInterval(UI._draftTimer); const p = userDraftAuto(); if (p) UI.userPick(p.id, true); } }, 1000);
  },
  toggleBoard(id) { const b = S.draft.board; const i = b.indexOf(id); if (i >= 0) b.splice(i, 1); else b.push(id); UI.draftRoom(); },
  userPick(id, auto) { clearInterval(UI._draftTimer); const p = draftPick(id); UI.toast(`${auto ? 'Auto-pick: ' : 'You drafted '}${p.pos} ${playerName(p)}!`); UI.draftRoom(); },

  /* ---------- EXHIBITION ---------- */
  exhibitionSetup() {
    UI._onTitle = false;
    UI._exh = { home: 'IVF', away: 'GCB' };
    const sel = side => `<div class="teamrow">${TEAMS_DATA.map(t => `<button class="tpick ${UI._exh[side] === t.abbr ? 'on' : ''}" onclick="UI._exh.${side}='${t.abbr}';UI.exhibitionSetupRender()">${logoSVG(t, 40)}<span>${t.abbr}</span></button>`).join('')}</div>`;
    UI.exhibitionSetupRender = () => UI.html('#app', `<div class="page"><div class="pagehead"><button class="chip" onclick="UI.title()">← Back</button><h2>Exhibition</h2></div>
      <p class="muted">You play offense as the home team. One game, nothing is saved.</p><h3>Your team</h3>${sel('home')}<h3>Opponent</h3>${sel('away')}
      <button class="btn primary big" onclick="UI.startExhibition()">Kick off</button></div>`);
    UI.exhibitionSetupRender();
  },
  startExhibition() {
    const { home, away } = UI._exh; if (home === away) { UI.toast('Pick two different teams.', 'bad'); return; }
    UI.exhibitionBackup = S ? exportSave() : null;
    newLeague(home, (Date.now() >>> 0)); S.exhibition = true; UI.theme();
    const g = { home, away, week: 0, played: false, hs: 0, as: 0 };
    UI._snap = snapshotStats(g);
    startLiveGame({ game: g, exhibition: true, onEnd: res => UI.boxScore(g, res) });
  },
  endExhibition() { if (UI.exhibitionBackup) importSave(UI.exhibitionBackup); else S = null; UI.exhibitionBackup = null; UI.title(); },

  /* ---------- GAME SCREEN ---------- */
  showGame() {
    $('#app').hidden = true; $('#gameUI').hidden = false; $('#cv').hidden = false;
    gameResize(); VIEW.running = true; VIEW.last = 0; requestAnimationFrame(loop);
    UI.html('#gOverlay', ''); UI.html('#actBar', ''); $('#snapBtn').hidden = true; $('#jukeBtn').hidden = true;
  },
  stopGame() { VIEW.running = false; G = null; AUDIO.crowdStop(); if ($('#gameUI')) { $('#gameUI').hidden = true; $('#cv').hidden = true; $('#app').hidden = false; } clearInterval(UI._oppTimer); if (typeof H2H !== 'undefined') H2H.hideEmo(); },
  gamePlaySelect() {
    $('#snapBtn').hidden = true; $('#jukeBtn').hidden = true; UI.html('#actBar', ''); UI.hint('');
    const sug = G.suggestion, avail = availablePlays(), d = G.drive;
    const cat = UI.pbCat || 'COACH';
    const oc = G.oc;
    const card = n => {
      const p = PLAYS[n], locked = !avail.includes(n);
      const fav = UI.favs().includes(n);
      return `<button class="playcard ${n === sug.name ? 'sug' : ''} ${locked ? 'locked' : ''}" ${locked ? 'disabled' : `onclick="choosePlay('${n}')"`}>${locked ? '' : `<span class="fav ${fav ? 'on' : ''}" role="button" aria-label="${fav ? 'Remove from' : 'Add to'} favorites" onpointerdown="event.stopPropagation()" onclick="event.stopPropagation();event.preventDefault();UI.toggleFav('${n}')">${fav ? '♥' : '♡'}</span>`}<span class="pdwrap">${UI.playDiagram(n)}</span><b>${n}</b><span class="small">${locked ? 'Needs ' + (/^[AEIOU]/.test(p.scheme) ? 'an ' : 'a ') + p.scheme + ' OC' : p.desc}</span>${p.scheme && !locked ? '<i class="star">★</i>' : ''}</button>`;
    };
    let list;
    if (cat === 'COACH') list = sug.special ? [] : [sug.name, ...sug.alts];
    else if (cat === 'MINE') list = Object.keys(PLAYS).filter(n => PLAYS[n].custom);
    else if (cat === 'FAV') list = UI.favs().filter(n => PLAYS[n]);
    else list = Object.keys(PLAYS).filter(n => PLAYS[n].cat === cat && !PLAYS[n].custom).sort((a, b) => avail.includes(b) - avail.includes(a));
    UI.html('#gOverlay', `<div class="playbook">
      ${G.penNote ? `<div class="pennote">🚩 ${esc(G.penNote)}</div>` : ''}
      <div class="coachbox"><div class="grow"><div class="cb-l">${oc ? 'OC ' + esc(oc.lastName) : 'Your staff'}: <b>${sug.name}</b></div><div class="small">${esc(sug.reason)}</div></div><button class="btn primary sm" onclick="UI.runSuggestion()">${sug.special ? 'Do it' : 'Run it'}</button></div>
      ${d.down === 4 && !d.conv ? (() => { const fg = fgInfo(); return `<div class="stbar"><span class="small">4th down:</span><button class="chip" onclick="specialTeams('PUNT')">Punt</button>${fg.p > 0 ? `<button class="chip" onclick="specialTeams('FIELD GOAL')">Field goal · ${fg.dist} yds · ${Math.round(fg.p * 100)}%</button>` : '<span class="small muted">Out of field goal range</span>'}<span class="small muted">or pick a play to go for it</span></div>`; })() : ''}
      <div class="pbtabs">${[['COACH', '★ Coach'], ['FAV', '♥ Favorites'], ...PLAY_CATS, ['MINE', '✎ Mine']].map(([k, l]) => `<button class="${cat === k ? 'on' : ''}" onclick="UI.pbCat='${k}';UI.gamePlaySelect()">${l}</button>`).join('')}</div>
      <div class="pbgrid">${list.map(card).join('')}${cat === 'MINE' ? `<button class="playcard pd-new" onclick="PD.open(null,'game')" ${MYPLAYS.list.length >= MYPLAYS.MAX ? 'disabled' : ''}><b>+ Draw a play</b><span class="small">Design your own routes</span></button>${list.length ? `<button class="playcard pd-new" onclick="UI.pickEditPlay()"><b>✎ Edit a play</b><span class="small">Change or delete one of yours</span></button>` : ''}` : (list.length ? '' : cat === 'FAV' ? '<p class="small muted fav-empty">No favorites yet. Tap the ♡ on the top left of any play to add it here.</p>' : '<p class="small muted">Or pick a play from the tabs to go for it.</p>')}</div></div>`);
  },
  // Suggestion #40: favorite plays (kept on this device)
  favs() { if (UI._favs) return UI._favs; let a = []; try { a = JSON.parse(localStorage.getItem('cgl_favs') || '[]'); } catch (e) {} return (UI._favs = Array.isArray(a) ? a.filter(x => typeof x === 'string') : []); },
  toggleFav(n) {
    const a = UI.favs().slice(), i = a.indexOf(n);
    if (i >= 0) a.splice(i, 1); else a.push(n);
    UI._favs = a; try { localStorage.setItem('cgl_favs', JSON.stringify(a)); } catch (e) {}
    AUDIO.click(); vibrate(8);
    const g = document.querySelector('.pbgrid'), top = g ? g.scrollTop : 0;
    UI.gamePlaySelect();
    const g2 = document.querySelector('.pbgrid'); if (g2) g2.scrollTop = top;
  },
  pickEditPlay() { UI.sheet(`<h3>Edit which play?</h3><div class="col gap">${MYPLAYS.list.map(p => `<button class="btn" onclick="UI.closeSheet();PD.open('${p.name}','game')">${esc(p.name)}</button>`).join('')}<button class="btn ghost" onclick="UI.closeSheet()">Cancel</button></div>`); },
  runSuggestion() { const s = G.suggestion; if (s.special) specialTeams(s.name); else choosePlay(s.name); },
  // Defensive call before each simulated opponent drive
  gameDefCall(adv) {
    $('#snapBtn').hidden = true; $('#jukeBtn').hidden = true; UI.html('#actBar', ''); UI.hint('');
    const opp = G.opp, oc = S.coaches[opp.oc], dc = S.coaches[G.user.dc];
    UI.html('#gOverlay', `<div class="oppcard defcall"><div class="row gap">${logoSVG(opp, 44)}<div><div class="small muted">${esc(opp.city)} ball · ${oc ? esc(oc.scheme) + ' offense' : ''}</div><b class="big-t">CALL THE DEFENSE</b></div></div>
      <div class="coachbox"><div class="grow"><div class="small muted">${dc ? 'DC ' + esc(dc.lastName) + ' (' + dc.rating + ')' : 'Your staff'} suggests <b>${adv.call}</b></div><div class="small">${esc(adv.text)}</div></div></div>
      ${G.h2h ? '' : `<button class="btn primary block playdef" onclick="DEF.start()">▶ PLAY DEFENSE<span>Control any defender, snap by snap</span></button><div class="small muted mt">…or sim the whole drive with one call:</div>`}
      <div class="defbtns">${Object.entries(DEF_CALLS).map(([k, v]) => `<button class="defbtn ${k === adv.call ? 'sug' : ''}" onclick="UI.defPick('${k}')"><b>${k}${k === adv.call ? ' ★' : ''}</b><span>${v.d}</span></button>`).join('')}</div>
      ${UI.sw("Always sim their drives", UI.autoDef, 'UI.setAutoDef(this.checked)', { sub: "Your DC makes the call" })}</div>`);
  },
  defPick(k) { AUDIO.init(); AUDIO.click(); UI.html('#gOverlay', ''); resolveOppDrive(k); },
  setDpad(v) { UI.dpadOn = v; try { localStorage.setItem('cgl_dpad', v ? '1' : '0'); } catch (e) {} if (UI.syncDpad) UI.syncDpad(); },
  setAutoDef(v) { UI.autoDef = v; try { localStorage.setItem('cgl_autodef', v ? '1' : '0'); } catch (e) {} if (v && G && G.state === 'DEF_CALL') UI.defPick(G.defAdvice.call); else if (v && G && G.def && G.state === 'PRE_SNAP') DEF.simRest(); },
  setLength(k) { try { localStorage.setItem('cgl_len', k); } catch (e) {} },
  dynLine() { const d = dynLevel(); return `Level ${d.toFixed(1)} of 10 · ${d < 2.5 ? 'gentler than Normal' : d < 4 ? 'about Normal' : d < 5.5 ? 'about Hard' : d < 7.5 ? 'tougher than Hard' : 'brutal'} · moves with your results`; },
  setDiff(k) { try { localStorage.setItem('cgl_diff', k); } catch (e) {} if (typeof G !== 'undefined' && G && !G.h2h && G.diff) G.diff = k; },
  playDiagram(name) {
    if (!PLAYS[name]) return '';
    const P = PLAYS[name], F = Object.assign({}, LIVE.FORMATION, P.spots || {}), X = x => 50 + x * 2.2, Y = y => clamp(46 - y * 0.95, 4, 58);
    const side = { WR1: -1, WR2: 1, WR3: 1, WR4: -1, RB: 1 };
    let s = `<svg viewBox="0 0 100 60" class="pdiag"><rect width="100" height="60" rx="6" fill="#2E7D32"/><line x1="0" x2="100" y1="46" y2="46" stroke="#3B82F6" stroke-width="1"/>`;
    const R = P.run || {};
    for (const [role, [x, y]] of Object.entries(F)) {
      const r = P.routes[role];
      const te = role === 'WR4', col = te ? '#FB923C' : '#fff';   // Suggestion #70: the tight end stands out in orange (same as the play designer)
      if (r === 'block') s += `<path d="M${X(x)} ${Y(y)} L${X(x)} ${Y(y + 2.5)} M${X(x) - 3} ${Y(y + 2.5)} L${X(x) + 3} ${Y(y + 2.5)}" stroke="${te ? col : '#CBD5E1'}" stroke-width="1.5"/>`;
      else if (r) s += `<polyline points="${[[x, y], ...r.map(([dx, dy]) => [P.abs ? x + dx : x - side[role] * dx, y + dy])].map(([a, b]) => X(a) + ',' + Y(b)).join(' ')}" fill="none" stroke="${col}" stroke-width="1.5" stroke-dasharray="3 2"/>`;
      s += `<circle cx="${X(x)}" cy="${Y(y)}" r="3" fill="${role === 'QB' ? '#FACC15' : te ? col : '#F8FAFC'}"/>`;
      if (te) s += `<text x="${X(x) - 4}" y="${Y(y) + 8}" font-size="6" font-weight="900" text-anchor="middle" fill="${col}">TE</text>`;
    }
    const arrow = (pts, col) => `<polyline points="${pts.map(([a, b]) => X(a) + ',' + Y(b)).join(' ')}" fill="none" stroke="${col}" stroke-width="2.2"/>`;
    if (P.type === 'run' && R.absHole != null) s += arrow([[0, -7], [R.absHole * (R.pitch ? 1 : 0.6), -2], [R.absHole, 6]], '#FACC15');
    else if (P.type === 'run') s += arrow(R.counter ? [[0, -7], [-3, -6], [R.hole, -1], [R.hole, 6]] : [[0, -7], [R.hole * (R.pitch ? 1 : 0.6), -2], [R.hole, 6]], '#FACC15');
    if (P.type === 'qbrun') s += arrow(R.qbdraw ? [[0, -4.5], [0, -7], [0, 6]] : [[0, -4.5], [0, 5]], '#FACC15');
    if (P.type === 'jet') s += arrow([[10, -1.5], [0, -2], [-14, -1], [-15, 7]], '#FACC15');
    if (P.type === 'option') s += arrow([[0, -4.5], [4, 4]], '#FACC15') + arrow([[0, -7], [2, -2], [2, 6]], '#FDE68A');
    if (P.type === 'pitchOption') s += arrow([[0, -4.5], [8, -1], [10, 6]], '#FACC15') + arrow([[0, -7], [12, -4]], '#FDE68A');
    if (P.boot) s += arrow([[0, -4.5], [9, -5]], '#FACC15');
    if (P.pa) s += `<text x="4" y="10" font-size="8" font-weight="900" fill="#FACC15">PA</text>`;
    return s + '</svg>';
  },
  gamePreSnap() { UI.html('#gOverlay', ''); UI.html('#actBar', ''); $('#snapBtn').textContent = 'SNAP'; $('#snapBtn').hidden = false; $('#jukeBtn').hidden = true; UI.hint(UI.tipFor('presnap')); },
  gameLive() { $('#snapBtn').hidden = true; $('#jukeBtn').hidden = false; UI.gameActions(); },
  // Bottom action bar: receivers to throw to, or option buttons
  gameActions() {
    if (G && G.state === 'LIVE' && G.ball && G.ball.state === 'air' && G.ball.timing) { UI.html('#actBar', G.ball.timing.press == null ? '<button class="btn primary block catchbtn" onpointerdown="event.preventDefault();catchPress()">CATCH</button>' : ''); return; }
    // on defense there's no SWAT button while the ball is in the air: tap the field to swat (suggestions #33, #46)
    if (G && G.state === 'LIVE' && G.ball && G.ball.state === 'air' && G.ball.dtiming) { UI.html('#actBar', ''); return; }
    if (!G || G.state !== 'LIVE' || G.def) { UI.html('#actBar', ''); return; }
    const p = G.play, qb = ent('QB');
    let h = '';
    if (p.type === 'pass' && G.canPass && !G.thrown) {
      h = G.ents.filter(e => e.side === 'O' && (e.role.startsWith('WR') || e.role === 'RB') && !e.blocker).map(e => {
        const n = e.role === 'RB' ? 4 : e.role === 'WR4' ? 5 : +e.role[2];
        return `<button class="rcv" data-role="${e.role}" onpointerdown="event.preventDefault();throwTo(ent('${e.role}'))"><b>${n}</b><span>${e.role === 'WR4' ? 'TE' : e.pos} ${esc(e.p.lastName)}</span><i>—</i></button>`;
      }).join('');
      UI.hint(UI.tipFor('pass'));
    } else if (p.type === 'option' && !G.optionDone && !G.handed) {
      h = `<button class="rcv act" onpointerdown="event.preventDefault();throwTo(ent('RB'))"><b>⇄</b><span>HAND OFF</span><i>or wait to keep</i></button>`;
      UI.hint('Tap HAND OFF to give it to the RB. Do nothing and the QB keeps it.');
    } else if (p.type === 'pitchOption' && !G.handed && G.optionPitchOpen) {
      h = `<button class="rcv act" onpointerdown="event.preventDefault();throwTo(ent('RB'))"><b>↗</b><span>PITCH</span><i>to the RB</i></button>`;
      UI.hint('Pitch it before the defender gets to you. The QB runs on his own.');
    } else {
      UI.hint(G.carrier && G.carrier === G.ctrl && isRunner(G.carrier) ? UI.tipFor('run') : '');
    }
    UI.html('#actBar', h);
  },
  gameHudTick() {
    const ring = $('#jukeRing'); if (!ring || !G) return;
    const frac = G.jukeCd > 0 && G.jukeCdMax ? G.jukeCd / G.jukeCdMax : 0;
    ring.style.strokeDashoffset = ((1 - frac) * 226).toFixed(1);
    $('#jukeBtn').classList.toggle('spent', G.def ? !!(G.ctrl && (G.ctrl.diveT > 0 || G.ctrl.stumble > 0)) : (G.jukesUsed >= G.jukesMax || G.carrier !== G.ctrl || !G.carrier));
    $('#jukeCount').textContent = Math.max(0, G.jukesMax - G.jukesUsed); $('#jukeCount').style.display = G.def ? 'none' : '';
    if (G.state === 'LIVE' && G.canPass && (UI._tk = (UI._tk || 0) + 1) % 5 === 0) {
      for (const b of document.querySelectorAll('#actBar .rcv[data-role]')) {
        const e = ent(b.dataset.role); if (!e) continue; const sep = separation(e);
        const st = sep > 3 ? 'open' : sep > 1.6 ? 'tight' : 'covered';
        const qb = ent('QB'), spd = LIVE.PASS_SPEED[G.play.mode || 'short'] * 0.95, pp = predictPos(e, Math.hypot(e.x - qb.x, e.y - qb.y) / spd);
        const depth = Math.round(pp[1] - G.drive.los), dtxt = (depth >= 0 ? '+' : '') + depth;
        const label = (st === 'open' ? 'OPEN' : st === 'tight' ? 'TIGHT' : 'COVERED') + ' · ' + dtxt;
        if (b.dataset.st !== st) { b.dataset.st = st; b.className = 'rcv ' + st; }
        const i = b.querySelector('i'); if (i.textContent !== label) i.textContent = label;
      }
    }
    if (G.state === 'LIVE' && !G.canPass && G.carrier && G.carrier === G.ctrl && isRunner(G.carrier) && !UI._runHinted) { UI._runHinted = true; UI.gameActions(); }
    if (G.state !== 'LIVE') UI._runHinted = false;
  },
  // Contextual tips for the first few plays
  tipFor(kind) {
    let n = {}; try { n = JSON.parse(localStorage.getItem('cgl_tips') || '{}'); } catch (e) {} if (!n || typeof n !== 'object') n = {};
    if ((n[kind] || 0) >= 4 || UI.tipsOff) return '';
    n[kind] = (n[kind] || 0) + 1; try { localStorage.setItem('cgl_tips', JSON.stringify(n)); } catch (e) {}
    return { presnap: G && G.stacked ? 'They loaded the box. Play-action or a pass should be open.' : 'Tap SNAP to start the play.', pass: 'Tap a receiver below to throw, then tap CATCH as the ring closes on the ball. Green = open. Drag on the field to scramble.', run: 'Your runner goes upfield on his own. Steer with the move pad (bottom left). Swipe the MOVES pad: sideways juke, up truck, down dead leg, circle spin, tap stiff arm.' }[kind];
  },
  // every tip shows at most 3 times (ever), briefly; tips can be turned off in the pause menu
  hint(t) {
    const h = $('#hint'); if (!h) return;
    if (!t) { if (t === '') h.hidden = true; return; }
    if (UI.tipsOff) { h.hidden = true; return; }
    let seen = {}; try { seen = JSON.parse(localStorage.getItem('cgl_hints') || '{}') || {}; } catch (e) {}
    const k = t.slice(0, 48);
    if ((seen[k] || 0) >= 3) { h.hidden = true; return; }
    if (UI._lastHint !== k) { seen[k] = (seen[k] || 0) + 1; try { localStorage.setItem('cgl_hints', JSON.stringify(seen)); } catch (e) {} }
    UI._lastHint = k;
    h.textContent = t; h.hidden = false; clearTimeout(UI._hintT); UI._hintT = setTimeout(() => h.hidden = true, 3200);
  },
  setTips(on) { UI.tipsOff = !on; try { localStorage.setItem('cgl_tipsoff', on ? '0' : '1'); } catch (e) {} if (!on) { const h = $('#hint'); if (h) h.hidden = true; } },
  gameOppDrive(info) {
    $('#snapBtn').hidden = true; $('#jukeBtn').hidden = true; UI.html('#actBar', ''); UI.hint('');
    const t = info.team;
    UI.html('#gOverlay', `<div class="oppcard" onclick="UI.oppContinue()"><div class="row gap">${logoSVG(t, 48)}<div><div class="small muted">${esc(cityLabel(t))} drive · ${info.live ? 'you played defense' : 'simulated against your defense'}</div><b class="big-t ${info.pts ? 'neg' : 'pos-t'}">${info.label}${info.pts ? ' +' + info.pts : ''}</b></div></div>
      <div class="small">${info.call ? 'Your call: <b>' + info.call + '</b> · ' : ''}${info.plays} plays, ${info.yds} yds${info.clockCost ? ' · ' + info.clockCost + ' s off the clock' : ''}</div><div class="small">${esc(info.line)}</div><div class="muted small mt">Tap to continue</div></div>`);
    clearInterval(UI._oppTimer); UI._oppTimer = setTimeout(UI.oppContinue, 2600);
  },
  oppContinue() { clearTimeout(UI._oppTimer); if (!G || G.state !== 'OPP_DRIVE') return; G.state = 'BETWEEN'; UI.html('#gOverlay', ''); afterOppDrive(); },
  gameMessage(title, sub, cb) {
    UI._msgCb = cb; G.state = 'MESSAGE';
    $('#snapBtn').hidden = true; $('#jukeBtn').hidden = true; UI.html('#actBar', ''); INPUT.jx = 0; INPUT.jy = 0;
    UI.html('#gOverlay', `<div class="oppcard center" onclick="UI.msgContinue()"><b class="banner-text big-t">${title}</b><div>${esc(sub)}</div><div class="muted small mt">Tap to continue</div></div>`);
  },
  msgContinue() { const cb = UI._msgCb; UI._msgCb = null; UI.html('#gOverlay', ''); if (cb) cb(); },
  togglePause() {
    if (!G) return;
    G.paused = !G.paused;
    const p = $('#pauseOverlay');
    if (G.paused) { p.hidden = false; p.innerHTML = `<div class="oppcard center"><b class="banner-text big-t">PAUSED</b>${G.diff === 'dynamic' && !G.h2h ? (() => { const b = dynInGame(); return `<div class="small muted">Dynamic difficulty · level ${dynLevel().toFixed(1)}${b ? ` (${b > 0 ? '+' : ''}${b} for the score right now)` : ''}</div>`; })() : ''}<button class="btn primary big" onclick="UI.togglePause()">Resume</button><div class="swlist">${UI.sw('Sound', !AUDIO.muted, 'UI.setSound(this.checked)')}${G.h2h ? '' : UI.sw('Sim their drives', UI.autoDef, 'UI.setAutoDef(this.checked)', { sub: 'Your DC calls the defense' })}${UI.sw('Move pad', UI.dpadOn, 'UI.setDpad(this.checked)')}${UI.sw('Tips', !UI.tipsOff, 'UI.setTips(this.checked)')}</div><button class="btn big" onclick="UI.cycleCam()">Camera: ${{ auto: 'Auto zoom', wide: 'Always wide', close: 'Close' }[camMode()]}</button><button class="btn big" onclick="UI.togglePause();setTimeout(()=>{G.paused=true;$('#pauseOverlay').hidden=true;SUGGEST.open(G.state==='LIVE'?'bug':'idea');UI._sugResume=true;},30)">💡 Suggestion / bug</button><button class="btn big" onclick="localStorage.removeItem('cgl_tips');localStorage.removeItem('cgl_hints');UI.setTips(true);UI.togglePause();UI.toast('Tips will show again.')">Show tips from the start</button>${G.h2h ? '<button class="btn ghost big" onclick="G.paused=false;H2H.quit()">Leave game</button>' : `<button class="btn ghost big" onclick="UI.simRest()">Sim rest of game</button><button class="btn ghost big" onclick="UI.quitToHome()">${S && S.exhibition ? '🏠 Quit exhibition' : '🏠 Save &amp; return home'}</button>`}</div>`; }
    else { p.hidden = true; }
  },
  // Leave a live game for the hub. The game keeps its last checkpoint (start of the current play call or opponent drive),
  // so the hub shows RESUME and you pick up from there. Exhibitions aren't saved: back to the title screen.
  quitToHome() {
    if (!G) return;
    if (G.def) { G.def = null; DEF.restore(); }   // put your own stats back before leaving a live defensive drive
    $('#pauseOverlay').hidden = true; UI.html('#gOverlay', ''); G.paused = false;
    if (S && S.exhibition) { UI.stopGame(); UI.endExhibition(); return; }
    UI.stopGame(); UI.autosave(); UI.tab = 'home'; UI.enterHub();
    if (S && UI.liveFor(userGame())) { UI._resumeNoted = true; UI.toast('Game saved. Tap RESUME to pick up where you left off.'); }
  },
  cycleCam() { const order = ['auto', 'wide', 'close'], next = order[(order.indexOf(camMode()) + 1) % 3]; try { localStorage.setItem('cgl_cam', next); } catch (e) {} VIEW.camMode = next; UI.togglePause(); UI.togglePause(); },
  simRest() {
    $('#pauseOverlay').hidden = true; G.paused = false;
    if (G.def) { G.def = null; DEF.restore(); }   // leaving a live defensive drive: put your own stats back first
    // finish quickly: alternate simulated drives until regulation ends
    let clock = G.clock + (G.half === 1 ? G.halfLen : 0), off = 0;
    while (clock > 0) { const a = simDrive(off ? G.opp : G.user, off ? G.user : G.opp, false, true); if (off) G.score.opp += a.pts; else { G.score.user += a.pts; if (a.result === 'TD') G.userTDs++; } clock -= ri(30, 55); off = 1 - off; }
    while (G.score.user === G.score.opp && (G.isPlayoff)) { const a = simDrive(G.user, G.opp, false, true), b = simDrive(G.opp, G.user, false, true); G.score.user += a.pts; G.score.opp += b.pts; }
    finishLiveGame();
  },
};
function snapshotStats(g) {
  const snap = {};
  for (const ab of [g.home, g.away]) for (const p of teamPlayers(S.teams[ab])) snap[p.id] = Object.assign({}, p.stats.season);
  return snap;
}
function statDiff(snap) {
  const out = [];
  for (const id in snap) {
    const p = S.players[id]; if (!p) continue; const a = snap[id], b = p.stats.season, d = {};
    for (const k in b) d[k] = b[k] - (a[k] || 0);
    let line = '', score = 0;
    if (d.att) { line = `${d.comp}/${d.att}, ${d.passYds} yds, ${d.passTD} TD${d.int ? ', ' + d.int + ' INT' : ''}`; score = d.passYds / 10 + d.passTD * 6; }
    else if (d.rec || d.rushYds) { line = [d.rec ? `${d.rec} rec ${d.recYds} yds` : '', d.rushYds ? `${d.rushYds} rush yds` : '', d.recTD + d.rushTD ? `${d.recTD + d.rushTD} TD` : ''].filter(Boolean).join(', '); score = (d.recYds + d.rushYds) / 10 + (d.recTD + d.rushTD) * 6; }
    else if (d.tkl || d.sacks || d.defInt) { line = [d.tkl ? d.tkl + ' tkl' : '', d.sacks ? d.sacks + ' sack' : '', d.defInt ? d.defInt + ' INT' : ''].filter(Boolean).join(', '); score = d.tkl + d.sacks * 4 + d.defInt * 6; }
    if (line) out.push({ p, line, score });
  }
  return out;
}

/* =====================================================================
   PWA — install button, offline service worker, persistent storage
   ===================================================================== */
const PWA = {
  deferred: null,
  installed: () => matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true,
  ios: () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1),
  init() {
    if (!UI.standalone() || location.protocol !== 'https:') return;
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
    window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); PWA.deferred = e; if (UI._onTitle) UI.title(); });
    window.addEventListener('appinstalled', () => { PWA.deferred = null; UI.toast('Installed! Open Gridiron Franchise from your home screen.'); if (UI._onTitle) UI.title(); });
    // ask the browser not to clear this site's storage (where saves live)
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persisted().then(p => { if (!p) navigator.storage.persist(); }); } catch (e) {}
  },
  canOffer() { return UI.standalone() && location.protocol === 'https:' && !PWA.installed() && (PWA.deferred || PWA.ios()); },
  install() {
    if (PWA.deferred) { const d = PWA.deferred; PWA.deferred = null; d.prompt(); d.userChoice.finally(() => UI._onTitle && UI.title()); return; }
    UI.sheet(`<h3>Add to your Home Screen</h3>
      <ol class="steps"><li>Tap the <b>Share</b> button <span class="ico">⬆︎</span> in Safari's toolbar.</li><li>Scroll down and tap <b>Add to Home Screen</b>.</li><li>Tap <b>Add</b>. Gridiron Franchise opens full screen from your home screen, like an app, and works offline.</li></ol>
      <p class="muted small">Using Chrome on iPhone? Tap the share icon in the address bar, then Add to Home Screen.</p>
      <button class="btn primary big" onclick="UI.closeSheet()">Got it</button>`);
  },
};

/* =====================================================================
   10. BOOTSTRAP
   ===================================================================== */
function boot() {
  try { AUDIO.muted = localStorage.getItem('cgl_muted') === '1'; UI.autoDef = localStorage.getItem('cgl_autodef') === '1'; } catch (e) {}
  VIEW.cv = $('#cv'); VIEW.ctx = VIEW.cv.getContext('2d');
  setupGameInput(VIEW.cv);
  // fire on finger-down (not on lift) so snaps and kick taps land the instant you touch
  const sbtn = $('#snapBtn'); let sbAt = 0;
  sbtn.addEventListener('pointerdown', ev => { ev.preventDefault(); sbAt = performance.now(); AUDIO.init(); snap(); });
  sbtn.addEventListener('click', () => { if (performance.now() - sbAt < 700) return; AUDIO.init(); snap(); });
  const unlock = () => AUDIO.init(); document.addEventListener('pointerdown', unlock, { passive: true }); document.addEventListener('touchend', unlock, { passive: true });
  document.addEventListener('visibilitychange', () => { if (!AUDIO.ctx) return; if (document.hidden) AUDIO.ctx.suspend(); else if (typeof VIEW !== 'undefined' && VIEW.running) AUDIO.ctx.resume(); });
  // MOVES pad: tap = stiff arm, swipe left/right = juke, up = truck, down = dead leg, half circle = spin
  (() => {
    const pad = $('#jukeBtn'); let g = null;
    const show = t => { const l = $('#moveLbl'); if (l) { l.textContent = t; l.classList.remove('pop'); void l.offsetWidth; l.classList.add('pop'); clearTimeout(show.t); show.t = setTimeout(() => { l.textContent = G && (G.def || G.state === 'LIVEDC') ? 'TACKLE' : 'MOVES'; }, 900); } };
    const fire = (type, dir) => { if (G && G.state === 'LIVEDC') { if (H2H.rPad(type, dir)) show(DEF.padLabel(type)); } else if (G && G.def) { if (DEF.pad(type, dir)) show(DEF.padLabel(type)); } else if (doMove(type, dir)) show(MOVE_INFO[type][0]); g.done = true; };
    const classify = (final) => {
      const P = g.pts, a = P[0], b = P[P.length - 1], dx = b.x - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy);
      let turn = 0, len = 0;
      for (let i = 2; i < P.length; i++) {
        const ux = P[i - 1].x - P[i - 2].x, uy = P[i - 1].y - P[i - 2].y, vx = P[i].x - P[i - 1].x, vy = P[i].y - P[i - 1].y;
        if (Math.hypot(ux, uy) < 2 || Math.hypot(vx, vy) < 2) continue;
        turn += Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy); len += Math.hypot(vx, vy);
      }
      if (Math.abs(turn) > 2.4 && len > 45) return fire('spin');                       // a half circle or more
      if (!final) { if (dist < 34 || Math.abs(turn) > 0.9 || performance.now() - g.t0 < 60) return; }   // still drawing
      else if (dist < 16) return fire('stiff');                                            // a tap
      if (Math.abs(dx) > Math.abs(dy)) fire('juke', dx < 0 ? -1 : 1); else fire(dy < 0 ? 'truck' : 'deadleg');
    };
    pad.addEventListener('pointerdown', ev => {
      ev.preventDefault(); AUDIO.init(); try { pad.setPointerCapture(ev.pointerId); } catch (e) {}
      g = { id: ev.pointerId, pts: [{ x: ev.clientX, y: ev.clientY }], t0: performance.now(), done: false };
    });
    pad.addEventListener('pointermove', ev => {
      if (!g || g.done || ev.pointerId !== g.id) return;
      g.pts.push({ x: ev.clientX, y: ev.clientY }); classify(false);
    });
    const end = ev => { if (!g || ev.pointerId !== g.id) return; if (!g.done) { g.pts.push({ x: ev.clientX, y: ev.clientY }); classify(true); } g = null; };
    pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end);
  })();
  // MOVE PAD (bottom left): hold it and slide your thumb toward any direction (all 360°) to run that way.
  // Shown whenever the MOVES button is. Turning it off (pause menu) brings back the old drag-anywhere stick.
  (() => {
    // Tap works too: touching anywhere on the pad (or just around it) runs that way at once, and a quick tap
    // keeps him going that way for a short burst after you lift your thumb (suggestion #7).
    const pad = $('#dpad'), knob = $('#dpadKnob'), jb = $('#jukeBtn'); let pid = null, t0 = 0, burst = null;
    const stopBurst = () => { if (burst) { clearTimeout(burst); burst = null; } };
    try { UI.dpadOn = localStorage.getItem('cgl_dpad') !== '0'; } catch (e) { UI.dpadOn = true; }
    const set = (x, y) => {
      const r = pad.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, R = r.width / 2;
      let dx = x - cx, dy = y - cy; const d = Math.hypot(dx, dy);
      if (d < R * 0.1) { INPUT.jx = 0; INPUT.jy = 0; knob.style.transform = ''; return; }
      const m = Math.min(1, d / (R * 0.25));                          // full speed anywhere but right in the middle
      INPUT.jx = dx / d * m; INPUT.jy = -dy / d * m;
      const k = Math.min(d, R * 0.5); knob.style.transform = `translate(${(dx / d * k).toFixed(1)}px,${(dy / d * k).toFixed(1)}px)`;
    };
    const release = (tap) => {
      if (pid == null) return; pid = null; knob.style.transform = ''; pad.classList.remove('on'); stopBurst();
      if (tap === true && (INPUT.jx || INPUT.jy) && G && !G.paused) {          // quick tap: short burst that way
        burst = setTimeout(() => { burst = null; if (pid == null) { INPUT.jx = 0; INPUT.jy = 0; } }, 320);
      } else { INPUT.jx = 0; INPUT.jy = 0; }
    };
    pad.addEventListener('pointerdown', ev => {
      ev.preventDefault(); AUDIO.init(); if (!G || G.paused) return;
      stopBurst(); pid = ev.pointerId; t0 = performance.now(); try { pad.setPointerCapture(pid); } catch (e) {}
      pad.classList.add('on'); set(ev.clientX, ev.clientY);
    });
    pad.addEventListener('pointermove', ev => { if (ev.pointerId !== pid) return; ev.preventDefault(); if (!G || G.paused) return release(); set(ev.clientX, ev.clientY); });
    const end = ev => { if (ev.pointerId === pid) release(ev.type === 'pointerup' && performance.now() - t0 < 250); };
    pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end); pad.addEventListener('lostpointercapture', end);
    UI.syncDpad = () => {
      const show = !jb.hidden && UI.dpadOn;
      if (!show) { release(); if (burst) { stopBurst(); INPUT.jx = 0; INPUT.jy = 0; } }
      pad.hidden = !show; pad.classList.toggle('raised', jb.classList.contains('raised'));
      $('#gameUI').classList.toggle('dpad-on', show); $('#gameUI').classList.toggle('dpad-up', show && jb.classList.contains('raised'));
    };
    new MutationObserver(UI.syncDpad).observe(jb, { attributes: true, attributeFilter: ['hidden', 'class'] });
    // Whenever the bottom action bar has buttons (pass targets, FAIR CATCH / SIM RETURN, CATCH...), lift the
    // MOVES button and the move pad above it by the bar's real height so they never cover it (suggestion #8).
    const bar = $('#actBar'), gui = $('#gameUI');
    let lastH = '';
    const syncBar = () => {
      const on = bar.children.length > 0, hh = (on ? bar.offsetHeight || 62 : 62) + 'px';
      if (hh !== lastH) { lastH = hh; gui.style.setProperty('--act-h', hh); }
      if (jb.classList.contains('raised') !== on) jb.classList.toggle('raised', on);
    };
    new MutationObserver(syncBar).observe(bar, { childList: true });
    window.addEventListener('resize', syncBar);
  })();
  try { UI.tipsOff = localStorage.getItem('cgl_tipsoff') === '1'; } catch (e) {}
  $('#pauseBtn').addEventListener('click', () => UI.togglePause());
  for (const b of ['#snapBtn', '#jukeBtn', '#pauseBtn']) $(b).addEventListener('pointerdown', ev => { ev.currentTarget.classList.add('pressed'); vibrate(12); setTimeout(() => ev.currentTarget && ev.currentTarget.classList.remove('pressed'), 80); });
  window.addEventListener('resize', () => { gameResize(); checkOrientation(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && G && VIEW.running && !G.paused) UI.togglePause(); });
  window.addEventListener('blur', () => { if (G && VIEW.running && !G.paused) UI.togglePause(); });
  // during a game, block page bounce on the field, but let lists and tab rows scroll
  const scrollable = el => {
    for (; el && el !== document.body; el = el.parentElement) {
      if (el.id === 'cv' || el.id === 'pdField') return false;
      const cs = getComputedStyle(el);
      if ((/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 1) || (/(auto|scroll)/.test(cs.overflowX) && el.scrollWidth > el.clientWidth + 1)) return true;
    }
    return false;
  };
  document.addEventListener('touchmove', e => { if (VIEW.running && !scrollable(e.target)) e.preventDefault(); }, { passive: false });
  document.addEventListener('dblclick', e => e.preventDefault());
  document.addEventListener('gesturestart', e => e.preventDefault());
  checkOrientation();
  setTimeout(fitApp, 300); setTimeout(fitApp, 1200);
  window.addEventListener('orientationchange', () => setTimeout(checkOrientation, 300));
  PWA.init();
  UI.title();
  cloudInit();
  const saveOnLeave = () => { if (S && !S.exhibition && !VIEW.running) UI.autosave(); if (CLOUD.pendingSlot != null) { clearTimeout(CLOUD.timer); cloudFlush(); } };
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveOnLeave(); });
  window.addEventListener('pagehide', saveOnLeave);
}
/* Size the app to the real screen. iOS 26 home-screen apps report a viewport shorter than the screen,
   which left a blank strip under the tab bar; it also blurs whatever sits right under the status bar. */
function fitApp() {
  const de = document.documentElement, iosApp = navigator.standalone === true;
  const layoutH = de.clientHeight || window.innerHeight;
  let h = Math.max(window.innerHeight, layoutH);
  if (iosApp) {
    const land = window.innerWidth > window.innerHeight;
    const sh = land ? Math.min(screen.width, screen.height) : Math.max(screen.width, screen.height);
    if (sh > h && sh - h < 140) h = sh;
  }
  de.style.setProperty('--app-h', h + 'px');
  de.style.setProperty('--gap', Math.max(0, h - layoutH) + 'px');
  // keep the header clear of iOS's blurred status-bar edge
  de.style.setProperty('--sat-extra', iosApp ? '12px' : '0px');
  de.style.setProperty('--sab-min', iosApp ? '24px' : '0px');
  if (typeof gameResize === 'function' && typeof VIEW !== 'undefined' && VIEW.running) gameResize();
  if (typeof UI !== 'undefined' && UI._onTitle && UI.fitTitle) UI.fitTitle();
}
function checkOrientation() {
  fitApp();
  const coarse = matchMedia('(pointer: coarse)').matches;
  const land = coarse && window.innerWidth > window.innerHeight;
  $('#rotate').hidden = !land;
  if (land && G && VIEW.running && !G.paused) UI.togglePause();
}
window.addEventListener('DOMContentLoaded', boot);
