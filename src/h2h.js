/* =====================================================================
   HEAD-TO-HEAD — two phones, one game, through a 4-letter room code.
   The team with the ball runs the live game on its own phone and is the
   authority for that drive. Before each snap the other phone picks the
   defense (Blitz / Zone / Man). While the ball is live the offense streams
   the play in small pieces (player positions at 10 frames a second, banners)
   and the defending phone shows it as it happens, about a second behind
   (suggestion #71); a full copy follows when the play ends (older phones use
   only that). Both sides can send quick reactions (emoji) at any time.
   LIVE LINK (v2.0): when the game starts the phones also try to connect
   straight to each other (WebRTC data channel; the relay carries the
   handshake). Once linked, the offense phone sends where everyone is 20
   times a second, and the defending phone steers one defender with the move
   pad, dives with TACKLE and can SWITCH, all in real time; the offense phone
   runs the play with those inputs. If the link can't be made (some mobile
   networks block it) or drops, everything falls back to the relay above. When the drive ends, the offense
   says who gets the ball next and where, and the phones swap roles.
   Both phones build the same league from a shared seed, so rosters match.
   ===================================================================== */
const H2H = {
  PROTO: 1, URL: '/api/relay', POLL_MS: 750, POLL_LIVE_MS: 400, CHUNK_S: 0.6, DEF_SECONDS: 20,
  EMOTES: ['👏', '🔥', '😂', '😱', '😤', '💪'],
  REC_STATES: new Set(['PRE_SNAP', 'LIVE', 'DEAD', 'SCORE', 'KICK_FLIGHT', 'PUNT_RET', 'RETURN', 'RET_DEAD', 'CONV_DONE', 'TURNOVER']),
  DEF_SCHEME: { Blitz: 'Blitz Heavy', Zone: 'Cover 2', Man: 'Man Press' },
  s: null,               // session: { code, me:'H'|'G', them, after, active, ... }
  available() { return !!window.LOGO_IMG_BASE && typeof fetch === 'function'; },

  /* ---------- network ---------- */
  async api(body, tries = 3) {
    for (let i = 0; i < tries; i++) {
      try {
        const r = await fetch(H2H.URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), cache: 'no-store' });
        const j = await r.json().catch(() => ({}));
        if (r.ok) { H2H.netOk(); return j; }
        if (r.status === 503 && j.error === 'not_configured') throw new Error('Multiplayer is not set up on the server yet.');
        if (r.status >= 400 && r.status < 500) throw new Error(j.error || 'Request refused');
      } catch (e) { if (i === tries - 1 || /set up|refused|bad/.test(e.message)) { H2H.netBad(); throw e; } }
      await new Promise(r => setTimeout(r, 400 * (i + 1)));
    }
  },
  sendQ: Promise.resolve(),
  send(msg) {
    const s = H2H.s; if (!s) return;
    H2H.sendQ = H2H.sendQ.then(() => H2H.api({ op: 'send', code: s.code, from: s.me, body: JSON.stringify(msg) }, 6)).catch(() => UI.toast('Connection problem. Retrying…'));
    return H2H.sendQ;
  },
  async pollLoop() {
    const s = H2H.s;
    while (H2H.s === s && s.active) {
      try {
        const j = await H2H.api({ op: 'poll', code: s.code, from: s.me, after: s.after }, 1);
        for (const m of (j.msgs || [])) { s.after = Math.max(s.after, m.id); let body; try { body = JSON.parse(m.body); } catch (e) { continue; } s.lastHeard = Date.now(); H2H.onMsg(body); }
      } catch (e) {}
      // watching the other side's drive: listen faster so their plays show up live
      await new Promise(r => setTimeout(r, s.phase === 'game' && !s.driving ? H2H.POLL_LIVE_MS : H2H.POLL_MS));
    }
  },
  netOk() { if (H2H.s && H2H.s.offline) { H2H.s.offline = false; if (G && G.h2h) pushBanner('RECONNECTED', '#0F172A', 0.8, true); } },
  netBad() { if (H2H.s && !H2H.s.offline) { H2H.s.offline = true; UI.toast('Connection lost. Trying again…'); } },
  stop() { if (H2H.s) { H2H.s.active = false; try { if (H2H.s.pc) H2H.s.pc.close(); } catch (e) {} } H2H.s = null; clearInterval(H2H._defTimer); H2H.hideEmo(); },

  /* ---------- lobby ---------- */
  lobby() {
    UI._onTitle = false;
    if (!H2H.available()) { UI.toast('Play a friend works in the installed app.'); return; }
    UI.html('#app', `<div class="page"><div class="pagehead"><button class="chip" onclick="H2H.stop();UI.title()">← Back</button><h2>Play a friend</h2></div>
      <p class="muted">One game on two phones. When you have the ball you play it while your friend watches it live, then you swap. Tap 😀 during the game to send a reaction. Nothing is saved to your franchise.</p>
      <p class="small muted">Want it to count? Open your franchise and tap <b>👥 Play this game vs a friend</b> under your next game. Your friend plays your opponent and the result goes into your season.</p>
      <div class="col gap"><button class="btn primary big" onclick="H2H.hostSetup()">Host a game</button><button class="btn big" onclick="H2H.joinSetup()">Join with a code</button></div></div>`);
  },
  teamPicker(sel, taken, fn) {
    return `<div class="teamrow">${TEAMS_DATA.map(t => `<button class="tpick ${sel === t.abbr ? 'on' : ''}" ${t.abbr === taken ? 'disabled style="opacity:.3"' : ''} onclick="${fn}('${t.abbr}')">${logoSVG(t, 40)}<span>${t.abbr}</span></button>`).join('')}</div>`;
  },
  hostSetup(abbr) {
    H2H._pick = abbr || H2H._pick || 'IVF';
    UI.html('#app', `<div class="page"><div class="pagehead"><button class="chip" onclick="H2H.lobby()">← Back</button><h2>Host a game</h2></div>
      <h3>Your team</h3>${H2H.teamPicker(H2H._pick, null, 'H2H.hostSetup')}
      <p class="small muted">Game length: ${gameLengthKey()} (${gameHalfLen() / 60}:00 halves). Change it on the title screen.</p>
      <button class="btn primary big" onclick="H2H.host()">Create room</button></div>`);
  },
  async host() {
    const team = H2H._pick;
    UI.html('#app', `<div class="page center"><h2>Creating room…</h2></div>`);
    let code;
    try { code = (await H2H.api({ op: 'create' })).code; } catch (e) { UI.toast(e.message || 'Could not reach the server.'); H2H.hostSetup(); return; }
    const seed = (Math.random() * 2 ** 32) >>> 0;
    H2H.stop();
    H2H.s = { code, me: 'H', them: 'G', after: 0, active: true, seed, teams: { H: team }, halfLen: gameHalfLen(), phase: 'lobby' };
    await H2H.send({ t: 'hello', proto: H2H.PROTO, seed, team, halfLen: H2H.s.halfLen, fp: H2H.fingerprint(seed, team) });
    H2H.pollLoop();
    H2H.waitScreen();
  },
  /* ---------- franchise game: the host's real scheduled game, the friend plays the opponent (suggestion #24) ---------- */
  // the part of the host's league the other phone needs: both rosters, coaches, schedule; nothing else
  frLeague(g) {
    const keep = new Set([g.home, g.away]);
    const st = Object.assign({}, S, { news: [], results: [], history: { champions: [] }, draft: null, offseasonReport: null, liveGame: null, pendingResult: null, myPlays: undefined, inbox: undefined });
    st.players = {}; st.teams = {};
    for (const ab in S.teams) {
      const t = S.teams[ab];
      st.teams[ab] = Object.assign({}, t, { ledger: [] }, keep.has(ab) ? {} : { roster: [] });
      if (keep.has(ab)) for (const id of t.roster) if (S.players[id]) st.players[id] = S.players[id];
    }
    return JSON.parse(JSON.stringify(st));
  },
  async franchiseHost() {
    if (!H2H.available()) { UI.toast('Play a friend works in the installed app.'); return; }
    const t = S.teams[S.user], iss = rosterIssues(t).filter(x => !x.startsWith('Over the salary'));
    if (iss.length) { UI.toast(iss[0], 'bad'); return; }
    const g = userGame(); if (!g || g.played) return;
    const opp = g.home === S.user ? g.away : g.home;
    const league = H2H.frLeague(g), size = JSON.stringify(league).length;
    if (size > 380000) { UI.toast('This league is too big to send. Play it yourself or sim it.', 'bad'); return; }
    UI._onTitle = false;
    UI.html('#app', `<div class="page center"><h2>Creating room…</h2></div>`);
    let code;
    try { code = (await H2H.api({ op: 'create' })).code; } catch (e) { UI.toast(e.message || 'Could not reach the server.'); UI.enterHub(); return; }
    H2H.stop();
    H2H.s = { code, me: 'H', them: 'G', after: 0, active: true, fr: true, game: g, teams: { H: S.user, G: opp }, halfLen: gameHalfLen(), phase: 'lobby' };
    await H2H.send({ t: 'hello', proto: 2, fr: 1, team: S.user, opp, halfLen: H2H.s.halfLen, label: g.label || 'Week ' + S.week, gk: [g.home, g.away], league });
    H2H.pollLoop();
    H2H.waitScreen();
  },
  frGuestScreen() {
    const s = H2H.s, me = teamData(s.teams.G), host = teamData(s.teams.H);
    UI.html('#app', `<div class="page"><div class="pagehead"><button class="chip" onclick="H2H.send({t:'bye'});H2H.stop();H2H.lobby()">← Leave</button><h2>Join ${s.code}</h2></div>
      <div class="card center"><div class="ng-label">Franchise game · ${esc(s.label)}</div>
      <div class="ng-teams"><div>${logoSVG(host, 56)}<b>${host.abbr}</b><span class="muted">Your friend</span></div><div class="vs">VS</div><div>${logoSVG(me, 56)}<b>${me.abbr}</b><span class="muted">You</span></div></div>
      <p class="small muted">This is a game from your friend's season. You play ${esc(teamLabel(me))} with their real roster. The result counts in your friend's franchise only. Nothing changes in yours.</p></div>
      <button class="btn primary big" onclick="H2H.guestReady()">Ready</button></div>`);
  },
  waitScreen() {
    const s = H2H.s, t = teamData(s.teams.H);
    UI.html('#app', `<div class="page center"><div class="pagehead"><button class="chip" onclick="H2H.cancelHost()">Cancel</button></div>
      ${logoSVG(t, 72)}<h3>${esc(teamLabel(t))}</h3>
      ${s.fr ? `<p class="small muted">Franchise game · ${esc(s.game.label || 'Week ' + S.week)} · your friend plays ${esc(s.teams.G)}. The result counts in your season.</p>` : ''}
      <p class="muted">Tell your friend to open Gridiron Franchise, tap <b>Play a friend</b>, then <b>Join with a code</b>, and enter:</p>
      <div class="roomcode">${s.code}</div>
      <button class="btn" onclick="H2H.share()">Share code</button>
      <p class="small muted mt">Waiting for your friend to join…</p></div>`);
  },
  cancelHost() { const fr = H2H.s && H2H.s.fr; H2H.stop(); if (fr) UI.enterHub(); else H2H.lobby(); },
  share() {
    const s = H2H.s, txt = `Play me in Gridiron Franchise! Open ${location.origin}, tap Play a friend, then Join with a code: ${s.code}`;
    if (navigator.share) navigator.share({ text: txt }).catch(() => {}); else { try { navigator.clipboard.writeText(txt); UI.toast('Copied.'); } catch (e) {} }
  },
  joinSetup() {
    UI.html('#app', `<div class="page"><div class="pagehead"><button class="chip" onclick="H2H.lobby()">← Back</button><h2>Join a game</h2></div>
      <p class="muted">Enter the 4-letter code from your friend's screen.</p>
      <input id="h2hCode" class="input roomcode-in" maxlength="4" autocapitalize="characters" autocomplete="off" placeholder="ABCD" oninput="this.value=this.value.toUpperCase().replace(/[^A-Z]/g,'')">
      <button class="btn primary big" onclick="H2H.join()">Find game</button></div>`);
    setTimeout(() => { const i = document.getElementById('h2hCode'); if (i) i.focus(); }, 50);
  },
  async join() {
    const code = (document.getElementById('h2hCode') || {}).value || '';
    if (!/^[A-Z]{4}$/.test(code)) { UI.toast('Codes are 4 letters.'); return; }
    UI.html('#app', `<div class="page center"><h2>Looking for ${code}…</h2></div>`);
    let hello = null;
    try {
      const j = await H2H.api({ op: 'poll', code, from: 'G', after: 0 });
      for (const m of j.msgs || []) { try { const b = JSON.parse(m.body); if (b.t === 'hello') hello = { b, id: m.id }; } catch (e) {} }
    } catch (e) { UI.toast(e.message || 'Could not reach the server.'); H2H.joinSetup(); return; }
    if (!hello) { UI.toast('No game with that code. Check it and try again.'); H2H.joinSetup(); return; }
    const b = hello.b;
    if (b.proto === 2 && b.fr && b.league && b.league.teams && b.league.teams[b.opp]) {
      H2H.stop();
      H2H.s = { code, me: 'G', them: 'H', after: hello.id, active: true, fr: true, league: b.league, gk: b.gk, label: b.label || 'Franchise game', teams: { H: b.team, G: b.opp }, halfLen: b.halfLen, phase: 'lobby' };
      H2H._pick = b.opp;
      H2H.pollLoop();
      H2H.frGuestScreen();
      return;
    }
    if (b.proto !== H2H.PROTO || H2H.fingerprint(b.seed, b.team) !== b.fp) { UI.toast('Your friend has a different version. Close and reopen the app on both phones.'); H2H.lobby(); return; }
    H2H.stop();
    H2H.s = { code, me: 'G', them: 'H', after: hello.id, active: true, seed: b.seed, teams: { H: b.team }, halfLen: b.halfLen, phase: 'lobby' };
    H2H.pollLoop();
    H2H.guestPick();
  },
  guestPick(abbr) {
    const s = H2H.s; if (!s) return;
    const host = TEAMS_DATA.find(x => x.abbr === s.teams.H);
    H2H._pick = abbr || (H2H._pick && H2H._pick !== s.teams.H ? H2H._pick : TEAMS_DATA.find(t => t.abbr !== s.teams.H).abbr);
    UI.html('#app', `<div class="page"><div class="pagehead"><button class="chip" onclick="H2H.send({t:'bye'});H2H.stop();H2H.lobby()">← Leave</button><h2>Join ${s.code}</h2></div>
      <div class="row gap">${logoSVG(host, 44)}<div><div class="small muted">Your opponent</div><b>${esc(teamLabel(host))}</b></div></div>
      <h3>Your team</h3>${H2H.teamPicker(H2H._pick, s.teams.H, 'H2H.guestPick')}
      <button class="btn primary big" onclick="H2H.guestReady()">Ready</button></div>`);
  },
  guestReady() {
    const s = H2H.s; if (!s) return;
    s.teams.G = H2H._pick;
    H2H.send({ t: 'join', team: s.teams.G });
    UI.html('#app', `<div class="page center"><h2>Ready!</h2><p class="muted">Waiting for the host to start…</p></div>`);
  },
  fingerprint(seed, hostTeam) {
    const keep = S, keepNames = typeof NAMESET !== 'undefined' ? NAMESET : null;
    newLeague(hostTeam, seed);
    let h = 0; const str = JSON.stringify(Object.values(S.players).slice(0, 120).map(p => [p.lastName, p.pos, p.ovr]));
    for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
    S = keep; if (keepNames) NAMESET = keepNames;
    return h;
  },

  /* ---------- starting the game ---------- */
  startGame(firstRecv) {
    const s = H2H.s; s.phase = 'game';
    s.firstRecv = firstRecv; s.playN = 0; s.queue = []; s.busy = false; s.otDrives = 0;
    s.liveShown = {}; s.liveDone = {};
    if (s.me === 'H') H2H.rtcHost();
    const onEnd = g => res => { H2H.send({ t: 'fin' }); setTimeout(() => H2H.stop(), 1500); UI.boxScore(g, res); };
    if (s.fr && s.me === 'H') {   // my real franchise game: played in my league, saved like any other game
      const g = s.game; S.liveGame = null; UI._snap = snapshotStats(g);
      startLiveGame({ game: g, h2h: true, onEnd: onEnd(g) });
      return;
    }
    UI.exhibitionBackup = S && !S.exhibition ? exportSave() : UI.exhibitionBackup;
    let g;
    if (s.fr) {   // the friend's league, borrowed for this one game; my own save comes back afterwards
      S = s.league; s.league = null; S.user = s.teams.G; S.exhibition = true; UI.theme();
      g = currentGames().find(x => x.home === s.gk[0] && x.away === s.gk[1]) || { home: s.gk[0], away: s.gk[1], week: 0, played: false, hs: 0, as: 0 };
    } else {
      newLeague(s.teams.H, s.seed); S.user = s.teams[s.me]; S.exhibition = true; UI.theme();
      g = { home: s.teams.H, away: s.teams.G, week: 0, played: false, hs: 0, as: 0 };
    }
    UI._snap = snapshotStats(g);
    startLiveGame({ game: g, exhibition: true, h2h: true, onEnd: onEnd(g) });
  },
  begin() {
    const s = H2H.s;
    G.h2h = true; G.halfLen = s.halfLen; G.clock = s.halfLen;
    G.baseOppDc = G.oppDc;
    H2H.showEmo();
    if (s.firstRecv === s.me) H2H.drive({ how: 'KO', note: 'You receive the opening kickoff.' });
    else H2H.watch();
  },
  scoreMsg() { const s = H2H.s; return { [s.me]: G.score.user, [s.them]: G.score.opp }; },
  applyScore(sc) { const s = H2H.s; if (!sc) return; G.score.user = sc[s.me] || 0; G.score.opp = sc[s.them] || 0; },

  /* ---------- my drive ---------- */
  drive(next) {
    const s = H2H.s; s.driving = true; s.rec = null;
    G.watching = false; UI.html('#gOverlay', '');
    G.oppDc = G.baseOppDc;
    if (next.how === 'OT35') { G.clock = 90; newUserDrive(35, next.note || 'Overtime: your drive'); }
    else if (next.how === 'SPOT') newUserDrive(clamp(next.spot, 11, 109), next.note || 'Your ball');
    else startReturn('KO', null, next.note || 'Kickoff coming your way');
  },
  // called by toPlaySelect when it's my ball: send the last play's replay, then ask for a defense
  onPlaySelect() {
    const s = H2H.s; if (!s || !s.driving) return;
    H2H.flush();
    if (G.lastDefCall) { pushBanner('THEY CALLED ' + G.lastDefCall.toUpperCase(), '#0F172A', 0.9, true); G.lastDefCall = null; }
    G.oppDc = G.baseOppDc; s.def = null; s.pendingPlay = null;
    const d = G.drive;
    H2H.send({ t: 'awaitDef', n: ++s.playN, d: H2H.dr(d), score: H2H.scoreMsg(), clock: G.clock, half: G.half });
  },
  // choosePlay asks this first; returns true when the defense is in
  defReady(name) {
    const s = H2H.s; if (!s || !s.driving) return true;
    if (s.def) return true;
    s.pendingPlay = name;
    const opp = G.opp;
    UI.html('#gOverlay', `<div class="oppcard center h2hwait">${logoSVG(opp, 40)}<b>Waiting for ${esc(opp.abbr)} to call the defense…</b><div class="small muted">Your play: ${esc(name)}</div><button class="btn ghost sm" onclick="H2H.cancelPending()">Change play</button></div>`);
    return false;
  },
  cancelPending() { const s = H2H.s; if (s) s.pendingPlay = null; UI.gamePlaySelect(); },
  gotDef(m) {
    const s = H2H.s; if (!s.driving || m.n !== s.playN) return;
    s.def = m.call; if (m.role) s.rRole = m.role; G.rctlE = null;
    const real = G.baseOppDc;
    G.oppDc = { scheme: H2H.DEF_SCHEME[m.call] || 'Man Press', rating: real ? real.rating : 60, trait: real ? real.trait : '', lastName: real ? real.lastName : '' };
    G.lastDefCall = m.call;
    if (s.pendingPlay && G.state === 'PLAY_SELECT') { const n = s.pendingPlay; s.pendingPlay = null; choosePlay(n); }
  },
  // record frames while the ball is live on my phone
  tick(dt) {
    const s = H2H.s; if (!s || !s.driving) return;
    if (!H2H.REC_STATES.has(G.state)) return;
    if (G.state === 'PRE_SNAP' && G.stateT > 0.8) return;
    if (!s.rec) s.rec = { id: s.recN = (s.recN || 0) + 1, t: 0, acc: 0.1, frames: [], banners: [], d0: H2H.dr(G.drive), sent: 0, bsent: 0, sentT: 0 };
    const r = s.rec; r.t += dt; r.acc += dt;
    if (r.acc >= 0.1) { r.acc -= 0.1; if (r.frames.length < 400) r.frames.push(H2H.frame()); }
    if (H2H.linked()) {   // live link: positions 20 times a second, straight to the other phone
      s.stAcc = (s.stAcc || 0) + dt;
      if (s.stAcc >= 0.05) { s.stAcc = 0; const rc = G.rctlE && G.ents.indexOf(G.rctlE); H2H.dcSend('rt', { k: 'st', r: r.id, t: Math.round(performance.now()), f: H2H.frame(), c: rc >= 0 ? rc : -1, s: G.state, ck: Math.round(G.clock * 10) / 10 }); }
    } else if (r.t - r.sentT >= H2H.CHUNK_S && r.frames.length > r.sent) H2H.sendChunk(r);
  },
  // live play: send the frames recorded since the last piece
  sendChunk(r) {
    const m = { t: 'pchunk', n: r.id, i: r.sent, frames: r.frames.slice(r.sent), banners: r.banners.slice(r.bsent) };
    if (!r.sent) m.d0 = r.d0;
    r.sent = r.frames.length; r.bsent = r.banners.length; r.sentT = r.t;
    H2H.send(m);
  },
  dr(d) { return d ? { los: d.los, firstLine: d.firstLine, down: d.down, ballX: d.ballX, conv: d.conv || null } : null; },
  frame() {
    const R = v => Math.round(v * 10);
    const e = G.ents.map(x => [x.side === 'O' ? 1 : 0, x.p && x.p.jersey != null ? x.p.jersey : '', R(x.x), R(x.y), Math.round(Math.atan2(x.fy || 0, x.fx || 0) * 100), Math.round((x.hop || 0) * 100)]);
    const B = G.ball; let b = 0;
    if (B) {
      const st = { held: 0, air: 1, loose: 2, tee: 3, dead: 4 }[B.state] ?? 0;
      const rot = B.state === 'air' ? Math.atan2((B.ty || 0) - (B.fy || 0), (B.tx || 0) - (B.fx || 0)) * -1 + Math.PI / 2 + (B.kick ? B.spin || 0 : 0) : B.state === 'loose' ? B.spin || 0 : 0;
      b = [st, R(B.x), R(B.y), R(B.h || 0), R(B.arc || 1), Math.round(rot * 100), B.state === 'held' && B.holder && (G.state === 'LIVE' || G.state === 'RETURN') ? G.ents.indexOf(B.holder) : -1];
    }
    return { e, b };
  },
  flush() {
    const s = H2H.s; if (!s || !s.driving || !s.rec) return;
    const r = s.rec; s.rec = null;
    if (!r.frames.length) return;
    H2H.dcSend('ev', { k: 'end', r: r.id, d1: H2H.dr(G.drive), score: H2H.scoreMsg(), clock: G.clock, half: G.half });
    H2H.send({ t: 'play', id: r.id, live: r.sent ? r.id : undefined, frames: r.frames, banners: r.banners, d0: r.d0, d1: H2H.dr(G.drive), score: H2H.scoreMsg(), clock: G.clock, half: G.half });
  },
  banner(text, color, hold, small) {
    const s = H2H.s; if (!(s && s.driving && s.rec)) return;
    const b = [Math.round(s.rec.t * 100) / 100, text, color, hold, small ? 1 : 0];
    s.rec.banners.push(b); H2H.dcSend('ev', { k: 'ban', r: s.rec.id, b });
  },
  // endUserDrive comes here: decide who gets the ball next
  driveEnded(kind, spot) {
    const s = H2H.s; H2H.flush();
    s.driving = false;
    const other = s.them, tied = G.score.user === G.score.opp;
    let next;
    if (G.ot > 0) {
      s.otDrives++;
      if (s.otDrives % 2 === 1) next = { who: other, how: 'OT35', note: 'Overtime: your drive' };
      else if (tied && (G.ot < 3 || (s.fr && G.isPlayoff))) next = { who: other, how: 'OT35', ot: G.ot + 1, msg: 'OVERTIME ' + (G.ot + 1), note: 'Overtime: your drive' };
      else next = { final: true };
    } else if (G.clock <= 0) {
      if (G.half === 1) next = { who: s.firstRecv === 'H' ? 'G' : 'H', how: 'KO', half: 2, msg: 'HALFTIME', note: 'You receive the second-half kickoff.' };
      else if (tied) next = { who: 'H', how: 'OT35', ot: 1, msg: 'OVERTIME', note: 'Overtime: your drive' };
      else next = { final: true };
    } else if (kind === 'TD' || kind === 'FG' || kind === 'SAFETY') next = { who: other, how: 'KO' };
    else next = { who: other, how: 'SPOT', spot: clamp(Math.round((120 - spot) * 2) / 2, 11, 109), note: { PUNT: 'Your ball after the punt', TO: 'Turnover! Your ball', DOWNS: 'Stopped on downs. Your ball', MISS: 'Missed field goal. Your ball' }[kind] };
    const m = { t: 'drive', kind, next, score: H2H.scoreMsg(), clock: G.clock, half: G.half, ot: G.ot, otDrives: s.otDrives };
    H2H.send(m);
    H2H.applyNext(m);
  },
  applyNext(m) {
    const s = H2H.s, n = m.next;
    H2H.applyScore(m.score); G.clock = m.clock; G.half = m.half; G.ot = m.ot || 0; s.otDrives = m.otDrives || 0;
    if (n.final) { H2H.end(); return; }
    if (n.half === 2) { G.half = 2; G.clock = G.halfLen; }
    if (n.ot) { G.ot = n.ot; if (n.ot > 1) s.otDrives = 0; }
    if (n.ot === 1) s.otDrives = 0;
    const go = () => { if (n.who === s.me) H2H.drive(n); else H2H.watch(); };
    if (n.msg) { G.state = 'MESSAGE'; UI.gameMessage(n.msg, `${G.user.abbr} ${G.score.user} — ${G.opp.abbr} ${G.score.opp}`, go); }
    else go();
  },
  end() { H2H.s.ended = true; G.state = 'BETWEEN'; UI.html('#gOverlay', ''); finishLiveGame(); },

  /* ---------- their drive: call the defense and watch the replays ---------- */
  watch() {
    const s = H2H.s; s.driving = false; G.watching = true;
    G.state = 'WATCH'; G.stateT = 0; G.ctrl = null;
    $('#snapBtn').hidden = true; $('#jukeBtn').hidden = true; UI.html('#actBar', ''); UI.hint('');
    H2H.watchCard();
    H2H.pump();
  },
  watchCard(txt) {
    const opp = G.opp, d = G.drive;
    UI.html('#gOverlay', `<div class="oppcard center h2hwait">${logoSVG(opp, 40)}<b>${esc(opp.abbr)} has the ball</b><div class="small muted">${txt || 'They are calling a play…'}</div></div>`);
  },
  onMsg(m) {
    const s = H2H.s; if (!s) return;
    if (m.t === 'bye') { H2H.left(); return; }
    if (m.t === 'rtc') { H2H.rtcMsg(m); return; }
    if (s.phase === 'lobby') {
      if (s.me === 'H' && m.t === 'join') {
        if (m.team === s.teams.H) return;
        if (!s.fr) s.teams.G = m.team;
        const first = Math.random() < 0.5 ? 'H' : 'G';
        H2H.send({ t: 'start', first, teams: s.teams });
        H2H.startGame(first);
      } else if (s.me === 'G' && m.t === 'start') H2H.startGame(m.first);
      return;
    }
    if (!G || !G.h2h) return;
    if (m.t === 'def') { H2H.gotDef(m); return; }
    if (m.t === 'fin') return;
    if (m.t === 'emote') { H2H.showEmote(m.e, false); return; }
    // the rest of a play that is already showing live
    const lid = m.t === 'pchunk' ? m.n : m.t === 'play' ? m.live : null;
    if (lid != null && G.rp && G.rp.live === lid) { H2H.feed(m); return; }
    s.queue.push(m); H2H.pump();
  },
  pump() {
    const s = H2H.s; if (!s || s.busy || !G || !G.h2h || s.driving) return;
    const m = s.queue.shift(); if (!m) return;
    if (m.t === 'awaitDef') H2H.defPanel(m);
    else if (m.t === 'play' && m.id != null && s.liveDone[m.id]) H2H.pump();   // already watched it live over the link
    else if (m.t === 'play') H2H.replay(m);
    else if (m.t === 'pchunk') H2H.replay(m, true);
    else if (m.t === 'drive') { H2H.applyNext(m); H2H.pump(); }
    else H2H.pump();
  },
  defPanel(m) {
    const s = H2H.s; s.busy = true;
    G.drive = Object.assign({}, G.drive || {}, m.d); H2H.applyScore(m.score); G.clock = m.clock;
    G.state = 'WATCH';
    const adv = dcAdvice(), d = m.d, togo = d.firstLine >= 110 ? 'Goal' : Math.max(1, Math.round(d.firstLine - d.los));
    const where = d.conv ? 'Two-point try' : `${ordinal(Math.min(d.down, 4))} & ${togo} · ${d.los <= 60 ? 'their ' + Math.round(d.los - 10) : 'your ' + Math.round(110 - d.los)}`;
    // multiplayer keeps moving (suggestion #21): your DC's call goes in by itself after a few seconds unless you pick
    s.defN = m.n; s.defWhere = where; s.defCall = s.defCall || adv.call; s.defAdv = adv.call;
    s.myRole = s.myRole || (() => { try { return localStorage.getItem('cgl_h2hrole'); } catch (e) { return null; } })() || 'LB1';
    let left = H2H.LINK_DEF_S;
    const draw = () => {
      const linked = H2H.linked();
      UI.html('#gOverlay', `<div class="oppcard center h2hdef"><div class="small muted">${esc(where)}</div>
        <div class="row gap" style="justify-content:center">${['Blitz', 'Zone', 'Man'].map(c => `<button class="btn ${c === s.defCall ? 'primary' : ''}" onclick="H2H.setDef('${c}')">${c}${c === s.defAdv ? ' ★' : ''}</button>`).join('')}</div>
        ${linked ? `<div class="small muted mt">You play</div><div class="dfrow plr h2hroles">${DEF.ROLES.map(r => `<button class="chip ${r === s.myRole ? 'on' : ''}" onclick="H2H.setRole('${r}')">${H2H.roleName(r)}</button>`).join('')}</div>` : `<div class="small muted mt">★ = your DC's call</div>`}
        <button class="btn primary big mt" onclick="H2H.pickDef(H2H.s.defCall, H2H.s.defN, false, H2H.s.defWhere)">Call it · ${left}s</button></div>`);
    };
    H2H._defDraw = draw; draw();
    clearInterval(H2H._defTimer);
    H2H._defTimer = setInterval(() => { if (!H2H.s || !H2H.s.busy) { clearInterval(H2H._defTimer); return; } left--; if (left <= 0) H2H.pickDef(s.defCall, m.n, true, where); else draw(); }, 1000);
  },
  setDef(c) { const s = H2H.s; if (!s) return; s.defCall = c; AUDIO.init(); AUDIO.click(); if (H2H._defDraw) H2H._defDraw(); },
  setRole(r) { const s = H2H.s; if (!s) return; s.myRole = r; try { localStorage.setItem('cgl_h2hrole', r); } catch (e) {} AUDIO.click(); if (H2H._defDraw) H2H._defDraw(); },
  roleName(r) { const n = DEF.ROLE_NAME[r] || r; return r === 'CB1' ? 'CB left' : r === 'CB2' ? 'CB right' : n; },
  pickDef(call, n, auto, where) {
    const s = H2H.s; if (!s || !s.busy) return;
    clearInterval(H2H._defTimer); if (!auto) { AUDIO.init(); AUDIO.click(); }
    H2H.send({ t: 'def', call, n, role: s.myRole || 'LB1' });
    const tip = H2H.linked() ? ` You play ${H2H.roleName(s.myRole || 'LB1')}: move pad to steer, TACKLE to dive.` : '';
    H2H.watchCard((auto ? `${where ? where + " · " : ""}${call} is in. Waiting for the snap…` : `You called ${call}. Waiting for the snap…`) + tip);
    s.busy = false; H2H.pump();
  },
  replay(m, live) {
    const s = H2H.s; s.busy = true; clearInterval(H2H._defTimer);
    if (m.d0) G.drive = Object.assign({}, G.drive || {}, m.d0);
    if (live) {   // first piece of a play still going on the other phone
      G.rp = { m: { frames: [], banners: [] }, live: m.n, done: false, t: 0, bi: 0, dur: 0 };
      H2H.feed(m);
      while (s.queue.length) { const q = s.queue[0]; if ((q.t === 'pchunk' && q.n === m.n) || (q.t === 'play' && q.live === m.n)) { s.queue.shift(); H2H.feed(q); } else break; }
      UI.html('#gOverlay', '<div class="h2hlive">● LIVE</div>');
    } else {
      G.rp = { m, t: 0, bi: 0, dur: m.frames.length * 0.1, done: true };
      UI.html('#gOverlay', '');
    }
    G.state = 'REPLAY'; G.stateT = 0;
    H2H.setFrame(0);
  },
  // add a live piece (or the finished play) to the play on screen
  feed(m) {
    const rp = G.rp; if (!rp) return;
    if (m.t === 'play') { rp.m = m; rp.m.banners = m.banners || []; rp.done = true; rp.dur = m.frames.length * 0.1; return; }
    if (rp.done) return;
    const have = rp.m.frames.length;
    if (m.i > have) return;
    for (const f of m.frames.slice(have - m.i)) rp.m.frames.push(f);
    if (m.i >= have) for (const b of m.banners || []) rp.m.banners.push(b);
    rp.dur = rp.m.frames.length * 0.1;
  },
  setFrame(t) {
    const fr = G.rp.m.frames, i = Math.min(fr.length - 1, Math.floor(t / 0.1)), j = Math.min(fr.length - 1, i + 1), k = Math.min(1, t / 0.1 - i);
    H2H.applyFrame(fr[i], fr[j], k);
  },
  applyFrame(A, B, k) {
    const same = A.e.length === B.e.length;
    if (!G.ents || G.ents.length !== A.e.length || !G.ents[0] || !G.ents[0].replay) G.ents = A.e.map(() => ({ replay: true, p: { jersey: '' }, x: 0, y: 0, fx: 0, fy: 1, role: '', side: 'O' }));
    A.e.forEach((a, n) => {
      const b = same ? B.e[n] : a, e = G.ents[n];
      e.side = a[0] ? 'O' : 'D'; e.p.jersey = a[1];
      e.x = (a[2] + (b[2] - a[2]) * k) / 10; e.y = (a[3] + (b[3] - a[3]) * k) / 10;
      const ang = a[4] / 100; e.fx = Math.cos(ang); e.fy = Math.sin(ang); e.hop = (a[5] || 0) / 100;
    });
    const ba = A.b, bb = B.b && ba && B.b[0] === ba[0] ? B.b : ba;
    if (ba) {
      const st = ['held', 'air', 'loose', 'tee', 'dead'][ba[0]];
      G.ball = { state: st, x: (ba[1] + (bb[1] - ba[1]) * k) / 10, y: (ba[2] + (bb[2] - ba[2]) * k) / 10, h: (ba[3] + (bb[3] - ba[3]) * k) / 10, arc: ba[4] / 10, rot: ba[5] / 100, spin: 0 };
      // who has the ball (so the football marker shows over the carrier); older phones don't send it: use the nearest player
      if (st === 'held') {
        let hi = ba[6] != null ? ba[6] : -1;
        if (hi < 0 && ba[6] == null) { let bd = 2.25; G.ents.forEach((e, n) => { const d = (e.x - G.ball.x) ** 2 + (e.y - G.ball.y) ** 2; if (d < bd) { bd = d; hi = n; } }); }
        if (hi >= 0 && G.ents[hi]) G.ball.holder = G.ents[hi];
      }
    } else G.ball = null;
  },
  replayStep(dt) {
    const rp = G.rp; if (!rp) return;
    // live: never run past what has arrived; catch up a little faster when we fall behind
    const avail = Math.max(0, rp.dur - 0.1), lead = avail - rp.t;
    rp.t += dt * (lead > 1.5 ? 1.3 : 1);
    if (!rp.done && rp.t > avail) rp.t = avail;
    const bs = rp.m.banners || [];
    while (rp.bi < bs.length && bs[rp.bi][0] <= rp.t) {
      const [, text, color, hold, small] = bs[rp.bi++];
      H2H._replaying = true; pushBanner(text, color, hold, !!small); H2H._replaying = false;
      if (/TOUCHDOWN/.test(text)) { AUDIO.td(); confetti(); }
      else if (/INTERCEPT|FUMBLE|SACK/.test(text)) AUDIO.crowdSwell(0.25, 0.8);
    }
    if (rp.t < rp.dur) H2H.setFrame(rp.t);
    if (rp.done && rp.t >= rp.dur + 0.5) {
      const m = rp.m; G.rp = null;
      if (m.d1) G.drive = Object.assign({}, G.drive || {}, m.d1);
      H2H.applyScore(m.score); G.clock = m.clock; G.half = m.half;
      G.state = 'WATCH'; H2H.watchCard();
      H2H.s.busy = false; H2H.pump();
    }
  },
  /* ---------- live link: phone to phone (v2.0) ---------- */
  LINK_DEF_S: 8,
  ICE: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }],
  linked() { const s = H2H.s, d = s && s.dc; return !!(d && d.rt && d.ev && d.rt.readyState === 'open' && d.ev.readyState === 'open'); },
  dcSend(ch, obj) { const s = H2H.s; if (!H2H.linked()) return; try { s.dc[ch].send(JSON.stringify(obj)); } catch (e) {} },
  iceDone(pc) {
    return new Promise(res => {
      if (pc.iceGatheringState === 'complete') return res();
      const t = setTimeout(res, 2500);
      pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); res(); } });
    });
  },
  wire(s, ch) {
    s.dc = s.dc || {}; s.dc[ch.label] = ch;
    ch.onmessage = ev => { let m; try { m = JSON.parse(ev.data); } catch (e) { return; } if (H2H.s === s) H2H.onDC(m); };
    ch.onopen = () => { if (H2H.s === s && H2H.linked()) { s.linkedOnce = true; if (G && G.h2h) pushBanner('LIVE LINK ON', '#16A34A', 0.9, true); } };
    ch.onclose = () => { if (H2H.s === s && s.linkedOnce && !s.ended) { s.linkedOnce = false; UI.toast('Live link lost. Plays will show a moment late.'); } };
  },
  async rtcHost() {
    const s = H2H.s; if (typeof RTCPeerConnection === 'undefined') return;
    try {
      const pc = s.pc = new RTCPeerConnection({ iceServers: H2H.ICE });
      H2H.wire(s, pc.createDataChannel('rt', { ordered: false, maxRetransmits: 0 }));
      H2H.wire(s, pc.createDataChannel('ev', { ordered: true }));
      await pc.setLocalDescription(await pc.createOffer());
      await H2H.iceDone(pc);
      if (H2H.s !== s) return;
      H2H.send({ t: 'rtc', sdp: { type: pc.localDescription.type, sdp: pc.localDescription.sdp } });
    } catch (e) {}
  },
  async rtcMsg(m) {
    const s = H2H.s; if (!s || !m.sdp || typeof RTCPeerConnection === 'undefined') return;
    try {
      if (m.sdp.type === 'offer' && s.me === 'G') {
        if (s.pc) return;
        const pc = s.pc = new RTCPeerConnection({ iceServers: H2H.ICE });
        pc.ondatachannel = ev => H2H.wire(s, ev.channel);
        await pc.setRemoteDescription(m.sdp);
        await pc.setLocalDescription(await pc.createAnswer());
        await H2H.iceDone(pc);
        if (H2H.s !== s) return;
        H2H.send({ t: 'rtc', sdp: { type: pc.localDescription.type, sdp: pc.localDescription.sdp } });
      } else if (m.sdp.type === 'answer' && s.me === 'H' && s.pc && !s.pc.currentRemoteDescription) await s.pc.setRemoteDescription(m.sdp);
    } catch (e) {}
  },
  onDC(m) {
    const s = H2H.s; if (!s || !G || !G.h2h) return;
    if (m.k === 'emote') { H2H.showEmote(m.e, false); return; }
    if (s.driving) {   // offense phone: the friend's stick and buttons
      if (m.k === 'in') { s.rin = { jx: clamp(+m.jx || 0, -1, 1), jy: clamp(+m.jy || 0, -1, 1) }; s.rinAt = performance.now(); }
      else if (m.k === 'pad' && G.state === 'LIVE') { const e = H2H.rctl(); if (e && !(e.diveT > 0) && !(e.stumble > 0)) DEF.padEnt(e, m.type === 'truck' ? 'truck' : m.type === 'juke' ? 'juke' : 'stiff', m.dir < 0 ? -1 : 1, true); }
      else if (m.k === 'sw' && G.state === 'LIVE') {
        const cur = H2H.rctl(), ref = G.carrier || G.ball;
        const list = G.ents.filter(x => x.side === 'D' && x !== cur).sort((a, b) => v2.dist(a, ref) - v2.dist(b, ref));
        if (list.length) { if (cur) { cur.diveT = 0; cur.hitStick = false; } G.rctlE = list[0]; s.rin = null; }
      }
      return;
    }
    // defending phone
    if (m.k === 'st') {
      s.lastSt = performance.now();
      if (G.state === 'LIVEDC' && s.liveR === m.r) { H2H.liveAdd(m); return; }
      if (G.state === 'WATCH' && !s.busy && !s.queue.length && !s.liveShown[m.r]) H2H.liveBegin(m);
    } else if (m.k === 'ban' && G.state === 'LIVEDC' && s.liveR === m.r) {
      const [, text, color, hold, small] = m.b;
      H2H._replaying = true; pushBanner(text, color, hold, !!small); H2H._replaying = false;
      if (/TOUCHDOWN/.test(text)) { AUDIO.td(); confetti(); } else if (/INTERCEPT|FUMBLE|SACK/.test(text)) AUDIO.crowdSwell(0.25, 0.8);
    } else if (m.k === 'end' && G.state === 'LIVEDC' && s.liveR === m.r) {
      s.liveDone[m.r] = true;
      if (m.d1) G.drive = Object.assign({}, G.drive || {}, m.d1);
      H2H.applyScore(m.score); G.clock = m.clock; G.half = m.half;
      setTimeout(() => { if (H2H.s === s && G && G.state === 'LIVEDC' && s.liveR === m.r) H2H.liveExit(); }, 450);   // let the last frames play out
    }
  },
  // offense phone: which defender the friend steers (only while linked)
  rctl() {
    const s = H2H.s; if (!s || !s.driving || !H2H.linked() || !G.ents) return null;
    if (!G.rctlE || G.ents.indexOf(G.rctlE) < 0) G.rctlE = ent(s.rRole || 'LB1') || G.ents.find(x => x.side === 'D') || null;
    return G.rctlE;
  },
  rinput() { const s = H2H.s; return s && s.rin && performance.now() - (s.rinAt || 0) < 350 ? s.rin : { jx: 0, jy: 0 }; },
  // defending phone: watch the play as it happens and steer your man
  liveBegin(m) {
    const s = H2H.s; s.busy = true; s.liveR = m.r; s.liveShown[m.r] = true;
    s.buf = []; s.off = null; s.pred = null; s.inAcc = 0;
    G.state = 'LIVEDC'; G.stateT = 0; G.rp = null;
    UI.html('#gOverlay', '<div class="h2hlive">● LIVE</div>'); UI.html('#actBar', ''); UI.hint('');
    H2H.liveAdd(m); H2H.liveRender(0);
  },
  liveAdd(m) {
    const s = H2H.s, now = performance.now(), cand = m.t - now;
    if (s.off == null || cand > s.off) s.off = cand; else s.off += (cand - s.off) * 0.02;
    const b = s.buf; if (b.length && m.t <= b[b.length - 1].t) return;   // late or repeated: skip
    b.push(m); if (b.length > 60) b.shift();
  },
  liveExit() {
    const s = H2H.s; G.ctrl = null; s.pred = null;
    $('#jukeBtn').hidden = true; INPUT.jx = 0; INPUT.jy = 0;
    G.state = 'WATCH'; H2H.watchCard(); s.busy = false; H2H.pump();
  },
  liveStep(dt) {
    const s = H2H.s; if (!s) return;
    if (performance.now() - (s.lastSt || 0) > 2000) {   // the link went quiet: show this play the old way when it arrives
      s.liveShown[s.liveR] = false; H2H.liveExit(); return;
    }
    H2H.liveRender(dt);
  },
  liveRender(dt) {
    const s = H2H.s, b = s.buf; if (!b.length) return;
    const tt = performance.now() + s.off - 100;   // 0.1 s behind the newest, so there is always a frame on each side
    let i = b.length - 1; while (i > 0 && b[i - 1].t > tt) i--;
    const A = i > 0 ? b[i - 1] : b[0], B = b[i], k = B.t > A.t ? clamp((tt - A.t) / (B.t - A.t), 0, 1) : 1;
    H2H.applyFrame(A.f, B.f, k);
    const last = b[b.length - 1]; G.clock = last.ck;
    const live = last.s === 'LIVE', c = last.c;
    const jb = $('#jukeBtn');
    if (live && c >= 0 && jb.hidden) { jb.hidden = false; const l = $('#moveLbl'); if (l) l.textContent = 'TACKLE'; $('#jukeCount').style.display = 'none'; }
    else if (!live && !jb.hidden) { jb.hidden = true; INPUT.jx = 0; INPUT.jy = 0; }
    if (!live || c < 0 || !G.ents[c]) { G.ctrl = null; s.pred = null; return; }
    // your own man answers the pad right away; the offense phone's copy pulls him back if they drift apart
    const e = G.ents[c]; G.ctrl = e;
    let jx = INPUT.jx + INPUT.kx, jy = INPUT.jy + INPUT.ky; const l = Math.hypot(jx, jy); if (l > 1) { jx /= l; jy /= l; }
    const auth = { x: last.f.e[c][2] / 10, y: last.f.e[c][3] / 10 };
    if (!s.pred || s.predC !== c) { s.pred = { x: e.x, y: e.y }; s.predC = c; }
    const p = s.pred, manual = l > 0.15;
    if (manual) { p.x += jx * 7.2 * dt; p.y += jy * 7.2 * dt; }
    const pull = Math.min(1, dt * (manual ? 6 : 10)), tx = manual ? auth.x : e.x, ty = manual ? auth.y : e.y;
    p.x += (tx - p.x) * pull; p.y += (ty - p.y) * pull;
    e.x = p.x; e.y = p.y; if (manual) { e.fx = jx / (l || 1); e.fy = jy / (l || 1); }
    s.inAcc += dt;
    if (s.inAcc >= 0.033) { s.inAcc = 0; H2H.dcSend('rt', { k: 'in', jx: Math.round(jx * 100) / 100, jy: Math.round(jy * 100) / 100 }); }
  },
  rPad(type, dir) { if (!G || G.state !== 'LIVEDC' || !G.ctrl) return false; H2H.dcSend('ev', { k: 'pad', type, dir }); vibrate(type === 'truck' ? 25 : 12); return true; },
  rSwitch() { if (!G || G.state !== 'LIVEDC' || !G.ctrl) return; H2H.dcSend('ev', { k: 'sw' }); AUDIO.click(); vibrate(8); H2H.s.pred = null; },

  /* ---------- quick reactions: both phones, any time ---------- */
  showEmo() {
    const ui = document.getElementById('gameUI'); if (!ui) return;
    let b = document.getElementById('emoBtn');
    if (!b) { b = document.createElement('button'); b.id = 'emoBtn'; b.setAttribute('aria-label', 'Send a reaction'); b.textContent = '😀'; b.onclick = () => H2H.emoMenu(); ui.appendChild(b); }
    b.hidden = false;
  },
  hideEmo() { for (const id of ['emoBtn', 'emoBar']) { const e = document.getElementById(id); if (e) e.remove(); } },
  emoMenu() {
    let bar = document.getElementById('emoBar');
    if (bar) { bar.remove(); return; }
    bar = document.createElement('div'); bar.id = 'emoBar';
    bar.innerHTML = H2H.EMOTES.map((e, i) => `<button onclick="H2H.sendEmote(${i})">${e}</button>`).join('');
    document.getElementById('gameUI').appendChild(bar);
  },
  sendEmote(i) {
    const bar = document.getElementById('emoBar'); if (bar) bar.remove();
    const now = Date.now(); if (!H2H.s || now - (H2H._emoT || 0) < 1200) return;
    H2H._emoT = now;
    if (H2H.linked()) H2H.dcSend('ev', { k: 'emote', e: i }); else H2H.send({ t: 'emote', e: i });
    H2H.showEmote(i, true);
  },
  showEmote(i, mine) {
    const e = H2H.EMOTES[i | 0], ui = document.getElementById('gameUI'); if (!e || !ui || !G) return;
    const team = mine ? G.user : G.opp;
    const d = document.createElement('div'); d.className = 'emofly ' + (mine ? 'mine' : 'theirs');
    d.innerHTML = `<span>${e}</span><b>${esc(team ? team.abbr : '')}</b>`;
    ui.appendChild(d); setTimeout(() => d.remove(), 2300);
    if (!mine) vibrate(25);
  },
  // the watching phone is idle (waiting on the other side): say so if it takes a while
  idleCheck() {
    const s = H2H.s; if (!s || !G || !G.h2h || s.ended) return;
    const quiet = Date.now() - (s.lastHeard || Date.now());
    if (!s.driving && G.state === 'WATCH' && quiet > 60000 && !s.warned) { s.warned = true; H2H.watchCard('Still waiting on your friend. Their app may be closed.'); }
    if (quiet < 60000) s.warned = false;
  },
  left() {
    const s = H2H.s; if (!s || s.ended) return;
    s.ended = true;
    if (G && G.h2h && H2H.frMine()) { H2H.frKeep(); G.state = 'MESSAGE'; UI.gameMessage('OPPONENT LEFT', 'Your friend left. Your game is saved: tap RESUME to finish it against the computer, or SIM.', () => { H2H.stop(); UI.stopGame(); UI.enterHub(); }); }
    else if (G && G.h2h) { G.state = 'MESSAGE'; UI.gameMessage('OPPONENT LEFT', 'Your friend left the game.', () => { H2H.stop(); UI.stopGame(); UI.endExhibition(); }); }
    else if (s.fr && s.me === 'H') { UI.toast('Your friend left.'); H2H.stop(); UI.enterHub(); }
    else { UI.toast('Your friend left.'); H2H.stop(); H2H.lobby(); }
  },
  quit() {
    H2H.send({ t: 'bye' }); const s = H2H.s, mine = H2H.frMine(); if (s) s.ended = true; setTimeout(() => H2H.stop(), 1500);
    if (mine) { H2H.frKeep(); UI.stopGame(); UI.enterHub(); UI.toast('Game saved. Tap RESUME to finish it against the computer.'); return; }
    UI.stopGame(); UI.endExhibition();
  },
  // host of a franchise game: this game lives in my real league
  frMine() { const s = H2H.s; return !!(s && s.fr && s.me === 'H'); },
  // leaving early: save the game where it stands so it can be finished solo (resume) or simmed
  frKeep() {
    const s = H2H.s; if (!G || !s) return;
    if (G.rp) { const m = G.rp.m; G.rp = null; H2H.applyScore(m.score); G.clock = m.clock; G.half = m.half; }
    if (s.driving && G.drive) saveLive('play'); else { G.drive = null; G.oppStart = null; saveLive('def'); }
  },
};
// banners that fire during my live play go into the replay
(function () {
  const pb = pushBanner;
  pushBanner = function (text, color, hold, small) { pb(text, color, hold, small); if (G && G.h2h && !H2H._replaying) H2H.banner(text, color, hold === undefined ? 0.9 : hold, small); };
})();
setInterval(() => H2H.idleCheck(), 5000);
