/* =====================================================================
   PLAYABLE DEFENSE — the opponent's drives, played live.
   Each snap: the AI offense picks a play, you pick a call (Blitz / Zone / Man)
   and the defender you'll control, then play it out. The live engine is the
   same one your offense uses: for the drive we swap which roster lines up
   as the offense ('O') and the defense ('D').
   ===================================================================== */
const DEF = {
  CALL_SCHEME: { Blitz: 'Blitz Heavy', Zone: 'Cover 2', Man: 'Man Press' },
  // defensive playbook: each play belongs to a family (Blitz / Zone / Man) that the sim, your DC's advice and the
  // drive summary still use. The first play of each family is the original call, so default behaviour is unchanged.
  PLAYS: {
    'LB Blitz':   { fam: 'Blitz', scheme: 'Blitz Heavy', rush: ['LB1', 'LB2'], react: -0.03, d: 'Both linebackers come. Quick pressure, soft middle.' },
    'Zero Blitz': { fam: 'Blitz', scheme: 'Blitz Heavy', rush: ['LB1', 'LB2', 'S1'], react: -0.04, d: 'Everyone comes, no deep help. Sack or big play.' },
    'Fire Zone':  { fam: 'Blitz', scheme: 'Cover 2', rush: ['LB1'], react: -0.01, d: 'One linebacker rushes, two deep safeties behind it.' },
    'Cover 2':    { fam: 'Zone', scheme: 'Cover 2', rush: [], d: 'Two deep halves. Takes away the deep ball.' },
    'Prevent':    { fam: 'Zone', scheme: "Bend Don't Break", rush: [], d: 'Everyone sits deep. Give up short stuff, never the big one.' },
    'Man Press':  { fam: 'Man', scheme: 'Man Press', rush: 'maybe', d: 'Jam at the line, man to man. Linebacker sometimes blitzes.' },
    'Man Blitz':  { fam: 'Man', scheme: 'Man Press', rush: ['LB1'], react: -0.02, d: 'Man coverage with the middle linebacker on a blitz.' },
  },
  FIRST: { Blitz: 'LB Blitz', Zone: 'Cover 2', Man: 'Man Press' },
  // Suggestion #54: every call lines the defense up its own way before the snap (x from the ball, y yards off the line;
  // ax = absolute field x for the deep halves; cb = how far off the receiver the corners stand).
  ALIGN: {
    'LB Blitz':   { LB1: [-2.5, 2.6], LB2: [2.5, 2.6], S1: [0, 13], S2: [-6, 9], cb: 5 },
    'Zero Blitz': { LB1: [-2.5, 2.4], LB2: [2.5, 2.4], S1: [0.5, 4.5], S2: [-4.5, 5], cb: 1.5 },
    'Fire Zone':  { LB1: [-1.8, 2.6], LB2: [null, 11, 39], S1: [null, 13, 14], S2: [-6, 9], cb: 6 },
    'Cover 2':    { LB1: [0, 5], LB2: [null, 11, 39], S1: [null, 13, 14], S2: [-6, 8.5], cb: 5.5 },
    'Prevent':    { LB1: [-3, 7.5], LB2: [3, 7.5], S1: [0, 20], S2: [-6, 12], cb: 8 },
    'Man Press':  { LB1: [-4, 5], LB2: [4, 5], S1: [0, 14], S2: [-4.5, 5], cb: 1.2 },
    'Man Blitz':  { LB1: [-1.5, 2.6], LB2: [4, 5], S1: [0, 14], S2: [-4.5, 5.5], cb: 1.2 },
  },
  spotFor(play, role, bx, los, ent) {
    const A = DEF.ALIGN[play]; if (!A) return null;
    if (role === 'CB1' || role === 'CB2') { if (!ent) return null; return [ent.x, los + A.cb]; }
    const v = A[role]; if (!v) return null;
    return [clamp(v[2] != null ? v[2] : bx + v[0], 2, LIVE.FIELD_W - 2), los + v[1]];
  },
  // move the defenders to the current call's spots (animated when they're already on the field)
  align(slide) {
    const D = G.def; if (!D || !G.drive) return;
    const play = DEF.playOf(D), bx = G.drive.ballX, los = G.drive.los;
    const wr = r => { const w = ent(r); return w ? { x: w.tx != null ? w.tx : w.x } : null; };
    for (const e of G.ents) {
      if (e.side !== 'D') continue;
      const sp = DEF.spotFor(play, e.role, bx, los, e.role === 'CB1' ? wr((G.cov && G.cov.CB1) || 'WR1') : e.role === 'CB2' ? wr((G.cov && G.cov.CB2) || 'WR2') : null);
      if (!sp) continue;
      if (slide) { e.ax = e.x; e.ay = e.y; }
      e.tx = sp[0]; e.ty = sp[1];
    }
    if (slide) { for (const e of G.ents) if (e.side === 'O' && e.tx != null) { e.x = e.tx; e.y = e.ty; e.ax = e.tx; e.ay = e.ty; } G.stateT = 0; }
  },
  // small diagram for the play cards: line, offense ghosts, your defenders, rush arrows and deep zones
  diagram(play) {
    const A = DEF.ALIGN[play], P = DEF.PLAYS[play]; if (!A || !P) return '';
    const X = x => 50 + x * 2.2, Y = y => 40 - y * 1.6;
    let s = `<svg viewBox="0 0 100 60" class="pdiag"><rect width="100" height="60" rx="6" fill="#2E7D32"/><line x1="0" x2="100" y1="40" y2="40" stroke="#3B82F6" stroke-width="1"/>`;
    for (const [x, y] of [[-18, -1], [18, -1], [10, -2], [0, -4.5], [0, -7], [-1.5, -0.6], [1.5, -0.6]]) s += `<circle cx="${X(x)}" cy="${Y(y)}" r="2" fill="rgba(255,255,255,.35)"/>`;
    s += `<circle cx="${X(-4.5)}" cy="${Y(-0.6)}" r="2" fill="rgba(251,146,60,.6)"/>`;   // Suggestion #70: their tight end, in orange
    const spot = r => { if (r === 'CB1') return [-18, A.cb]; if (r === 'CB2') return [18, A.cb]; if (r === 'DL1') return [-1.5, 1]; if (r === 'DL2') return [1.5, 1]; const v = A[r]; return [v[2] != null ? (v[2] - 26.67) : v[0], v[1]]; };
    const rush = P.rush === 'maybe' ? [] : P.rush;
    if (P.fam === 'Zone' || play === 'Fire Zone') {
      const deep = play === 'Prevent' ? [[-12, 22], [0, 24], [12, 22]] : [[-12, 15], [12, 15]];
      for (const [x, y] of deep) s += `<ellipse cx="${X(x)}" cy="${clamp(Y(y), 6, 54)}" rx="10" ry="4.5" fill="rgba(56,189,248,.25)" stroke="#38BDF8" stroke-width=".8"/>`;
    }
    for (const r of DEF.ROLES) {
      const [x, y] = spot(r), cx = X(x), cy = clamp(Y(y), 4, 56);
      if (rush.includes(r)) s += `<line x1="${cx}" y1="${cy}" x2="${X(0)}" y2="${Y(-3)}" stroke="#F87171" stroke-width="1.6" marker-end="url(#dfa)"/>`;
      const ss = r === 'S2';   // the strong safety stands out in orange and points at the tight end he covers
      if (P.fam === 'Man' && (r === 'CB1' || r === 'CB2')) s += `<line x1="${cx}" y1="${cy}" x2="${cx}" y2="${Y(-1)}" stroke="#FACC15" stroke-width="1" stroke-dasharray="2 1.5"/>`;
      if (ss && !rush.includes(r)) s += `<line x1="${cx}" y1="${cy + 1.5}" x2="${X(-4.5)}" y2="${Y(-0.6) - 2.5}" stroke="#FB923C" stroke-width="1" stroke-dasharray="2 1.5"/>`;
      s += `<text x="${cx}" y="${cy + 2.4}" font-size="7" text-anchor="middle" font-weight="900" fill="${rush.includes(r) ? '#FCA5A5' : ss ? '#FB923C' : '#F8FAFC'}">×</text>`;
      if (ss) s += `<text x="${cx - 6.5}" y="${cy + 2.2}" font-size="5.5" text-anchor="middle" font-weight="900" fill="#FB923C">SS</text>`;
    }
    return s + '<defs><marker id="dfa" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#F87171"/></marker></defs></svg>';
  },
  playOf(D) { return DEF.PLAYS[D && D.play] ? D.play : DEF.FIRST[(D && D.call) || 'Man'] || 'Man Press'; },
  ROLES: ['DL1', 'DL2', 'LB1', 'LB2', 'CB1', 'CB2', 'S1', 'S2'],
  ROLE_NAME: { DL1: 'DE', DL2: 'DT', LB1: 'MLB', LB2: 'OLB', CB1: 'CB', CB2: 'CB', S1: 'FS', S2: 'SS' },
  pref() { try { return localStorage.getItem('cgl_defrole') || 'LB1'; } catch (e) { return 'LB1'; } },
  setPref(r) { try { localStorage.setItem('cgl_defrole', r); } catch (e) {} },

  // pause on the game clock (it stops when the game is paused), then continue
  wait(t, fn) { G.state = 'DEF_END'; G.stateT = 0; G.defWait = { t, fn }; },
  waitStep() { const w = G.defWait; if (w && G.stateT >= w.t) { G.defWait = null; w.fn(); } },
  // ---- drive start / end ----
  start() {
    if (G.state !== 'DEF_CALL') return;
    AUDIO.init(); AUDIO.click(); UI.html('#gOverlay', '');
    const los = clamp(G.oppStart || 35, 5, 95);
    G.oppStart = null;
    // swap sides: the opponent's starters line up on offense, yours on defense
    G.defSave = { uSt: G.uSt, oSt: G.oSt, oppR: G.oppR, oppDc: G.oppDc, oc: G.oc, stats: G.stats, stacked: G.stacked, keyed: G.keyed };
    const ur = teamRatings(G.user); if (G.homeEdge) ur.defense += G.homeEdge > 0 ? 1.0 : -1.5;   // home crowd
    G.uSt = G.defSave.oSt; G.oSt = G.defSave.uSt; G.oppR = ur; G.oc = S.coaches[G.opp.oc];
    G.stats = { passYds: 0, rushYds: 0, longest: 0, ints: 0, plays: 0, firstDowns: 0 };
    G.def = { call: G.defAdvice ? G.defAdvice.call : 'Man', plays: 0, yds: 0, startLos: los, startClock: G.clock, role: DEF.pref(), sacks: 0, tos: 0 };
    G.drive = { los, firstLine: Math.min(los + 10, 110), down: 1, startY: los, ballX: 26.67, plays: 0 };
    G.stacked = false; G.keyed = false;
    pushBanner(`${G.opp.abbr} BALL · YOU'RE ON DEFENSE`, '#0F172A', 1.4, true);
    AUDIO.crowdStart();
    DEF.nextPlay();
  },
  restore() {
    const s = G.defSave; if (!s) return;
    G.uSt = s.uSt; G.oSt = s.oSt; G.oppR = s.oppR; G.oppDc = s.oppDc; G.oc = s.oc; G.stats = s.stats; G.stacked = s.stacked; G.keyed = s.keyed;
    G.defSave = null;
  },
  // kind: TD | FG | PUNT | TO | DOWNS | MISS | SAFETY | CLOCK ; spot is in the offense's frame
  end(kind, spot, extra) {
    const D = G.def; if (!D) return;
    G.state = 'DEF_END'; G.stateT = 0; G.ctrl = null;
    const label = { TD: 'TOUCHDOWN', FG: 'FIELD GOAL', PUNT: 'PUNT', TO: 'TURNOVER', DOWNS: 'STOPPED ON DOWNS', MISS: 'MISSED FG', SAFETY: 'SAFETY', CLOCK: 'END OF HALF' }[kind];
    const pts = kind === 'TD' ? 6 + (extra || 0) : kind === 'FG' ? 3 : 0;
    let res = 'TO', next = 35;
    if (kind === 'TD' || kind === 'FG' || kind === 'SAFETY') { res = kind === 'SAFETY' ? 'FG' : kind; next = 35; }
    else if (kind === 'PUNT') { res = 'PUNT'; next = spot; }
    else if (kind === 'CLOCK') { res = 'PUNT'; next = 35; }
    else next = clamp(120 - spot, 1, 99);                                     // you take over where they stopped
    if (kind === 'MISS') next = Math.max(30, clamp(120 - (spot - 7), 1, 99));
    G.lastOppResult = res; G.pendingStart = next;
    const info = { team: G.opp, plays: D.plays, yds: Math.round(D.yds), label, pts, result: res, live: true, clockCost: 0,
      line: [D.sacks ? `${D.sacks} sack${D.sacks > 1 ? 's' : ''}` : '', D.tos ? `${D.tos} takeaway${D.tos > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · ') || (pts ? 'They got points on this drive.' : 'Your defense got off the field.') };
    G.def = null; DEF.restore();
    INPUT.active = false; INPUT.jx = 0; INPUT.jy = 0;
    DEF.wait(0.9, () => { G.state = 'OPP_DRIVE'; G.stateT = 0; UI.gameOppDrive(info); });
  },
  simRest() {   // hand the rest of the drive to the sim
    if (!G.def || G.state !== 'PRE_SNAP' || G.def.count != null) return;
    const short = G.drive.los >= 60, call = G.def.call;
    G.def = null; DEF.restore(); G.ctrl = null; G.settle = null; G.defWait = null;
    INPUT.active = false; INPUT.jx = 0; INPUT.jy = 0;
    UI.html('#actBar', ''); UI.hint('');
    G.pendingShort = short; G.state = 'DEF_CALL'; resolveOppDrive(call);
  },

  // ---- between snaps ----
  nextPlay() {
    const d = G.drive, D = G.def;
    if (G.clock <= 0) return DEF.end('CLOCK', d.los);
    // 4th down: kick, punt or go for it
    if (d.down === 4) {
      const togo = d.firstLine - d.los, fgDist = Math.round(110 - d.los + 17), behind = G.score.opp < G.score.user;
      const late = G.half === 2 && G.clock < G.halfLen * 0.25;
      const goForIt = (togo <= 1 && d.los >= 40) || (togo <= 3 && d.los >= 60 && fgDist > 50) || (late && behind && G.score.user - G.score.opp > 3 && d.los >= 35);
      if (!goForIt && fgDist <= 54) return DEF.fieldGoal(fgDist);
      if (!goForIt) return DEF.punt();
      pushBanner(`${G.opp.abbr} GOING FOR IT`, '#B45309', 1.0, true);
    }
    G.settle = null;
    const name = DEF.aiPick();
    G.oppDc = DEF.dcFor(D.call, DEF.playOf(D));
    setupFormation(name);
    DEF.align(false);
    G.lastAiPlay = name;
    D.dcTip = DEF.dcRead();
    G.ctrl = ent(D.role) || ent('LB1');
    G.state = 'PRE_SNAP'; G.stateT = 0;
    setTimeout(() => { if (G && G.state === 'PRE_SNAP') AUDIO.setCall(); }, 450);
    DEF.preSnapUI();
  },
  // Suggestion #63: before every snap your DC reads the offense — down & distance, field position, score and clock,
  // their OC's tendencies and the look they show — and suggests one of the defensive plays. Better DCs read the
  // actual play more often; weaker ones guess from tendencies and are sometimes wrong.
  dcRead() {
    const d = G.drive, D = G.def; if (!d || !D) return null;
    const dc = S.coaches[G.user.dc], oc = G.oc, togo = d.firstLine - d.los, los = d.los;
    const P = G.play || {}, tags = P.tags || [];
    const actual = P.type === 'pass' ? (P.screen || tags.includes('blitz') ? 'screen' : P.mode === 'deep' ? 'deep' : 'short')
      : (P.type === 'run' && P.run && P.run.draw) ? 'screen' : P.type ? 'run' : null;
    // what the tendencies say (same odds the AI offense uses to call its plays)
    let pPass = d.down === 1 ? 0.5 : d.down === 2 ? (togo > 7 ? 0.62 : 0.45) : (togo > 4 ? 0.85 : togo > 2 ? 0.6 : 0.3);
    if (oc && oc.scheme === 'Air Raid') pPass += 0.15;
    if (oc && oc.scheme === 'West Coast') pPass += 0.07;
    if (oc && oc.scheme === 'Ground & Pound') pPass -= 0.15;
    const trailing = G.score.opp < G.score.user - 8 && G.half === 2; if (trailing) pPass += 0.2;
    const tend = pPass >= 0.55 ? (togo >= 8 ? 'deep' : 'short') : 'run';
    const acc = dc ? clamp(0.35 + (dc.rating - 50) / 80, 0.3, 0.85) : 0.25;
    const read = actual && rnd() < acc;
    const guess = read ? actual : tend;
    const late = G.half === 2 && G.clock < G.halfLen * 0.2, lead = G.score.user - G.score.opp;
    const dn = ['', '1st', '2nd', '3rd', '4th'][d.down] + ' & ' + (d.firstLine >= 110 ? 'goal' : Math.max(1, Math.round(togo)));
    let play, why;
    if (late && lead > 0 && lead <= 16 && (guess === 'deep' || togo >= 12)) { play = 'Prevent'; why = `we're ahead late — keep everything in front`; }
    else if (guess === 'run') {
      if (togo <= 1 || los >= 105) { play = 'Zero Blitz'; why = 'they need inches — sell out and plug every gap'; }
      else if (togo <= 3) { play = 'LB Blitz'; why = 'short yardage run — both backers fill the hole'; }
      else { play = d.down === 1 ? 'Man Blitz' : 'LB Blitz'; why = 'run coming — get a linebacker in the backfield'; }
    } else if (guess === 'screen') { play = 'Cover 2'; why = `screen or draw look — don't blitz into it, rally and tackle`; }
    else if (guess === 'deep') {
      if (los >= 90) { play = 'Man Press'; why = 'short field — jam them and lock up man to man'; }
      else if (togo >= 15) { play = 'Prevent'; why = 'long way to go — give them the short stuff'; }
      else { play = (dc && dc.scheme === 'Blitz Heavy' && togo >= 7 && d.down === 3) ? 'Fire Zone' : 'Cover 2'; why = 'they want to go deep — two safeties over the top'; }
    } else {   // short pass
      const beatsMan = read && tags.includes('man'), beatsZone = read && tags.includes('zone');
      if (los >= 90) { play = 'Man Press'; why = 'red zone — tight man coverage'; }
      else if (beatsMan) { play = d.down === 3 ? 'Fire Zone' : 'Cover 2'; why = 'crossers and rubs coming — sit in zones, no man'; }
      else if (beatsZone) { play = 'Man Press'; why = 'they want to find holes in a zone — press them man to man'; }
      else if (d.down === 3 && togo >= 4) { play = 'Fire Zone'; why = 'they have to throw — bring one, keep two deep'; }
      else { play = 'Man Press'; why = 'quick throws — jam them at the line'; }
    }
    const how = read ? 'I read' : oc ? `${oc.scheme} on ${dn}` : dn;
    const lbl = { run: 'run', screen: 'screen/draw', deep: 'deep pass', short: 'quick pass' }[guess];
    return { play, fam: DEF.PLAYS[play].fam, text: `${read ? 'I read ' + lbl + '. ' : how + ': looks like ' + lbl + '. '}${why[0].toUpperCase() + why.slice(1)}.`, read, guess };
  },
  dcFor(call, play) { const dc = S.coaches[G.user.dc], p = DEF.PLAYS[play]; return { scheme: p ? p.scheme : DEF.CALL_SCHEME[call], rating: dc ? dc.rating : 60, trait: dc ? dc.trait : null }; },
  // the AI offense's play call
  aiPick() {
    const d = G.drive, togo = d.firstLine - d.los, oc = G.oc;
    let pPass = d.down === 1 ? 0.5 : d.down === 2 ? (togo > 7 ? 0.62 : 0.45) : (togo > 4 ? 0.85 : togo > 2 ? 0.6 : 0.3);
    if (oc && oc.scheme === 'Air Raid') pPass += 0.15;
    if (oc && oc.scheme === 'West Coast') pPass += 0.07;
    if (oc && oc.scheme === 'Ground & Pound') pPass -= 0.15;
    if (G.score.opp < G.score.user - 8 && G.half === 2) pPass += 0.2;
    const ok = k => { const p = PLAYS[k]; return p && !p.custom && !(p.tags || []).includes('hail'); };
    const passes = Object.keys(PLAYS).filter(k => ok(k) && PLAYS[k].type === 'pass' && (PLAYS[k].mode !== 'deep' || togo > 3 || d.down === 1));
    const runs = Object.keys(PLAYS).filter(k => ok(k) && (PLAYS[k].type === 'run' || (PLAYS[k].type === 'qbrun' && togo <= 1)));
    const list = rnd() < pPass ? passes : runs;
    return pick(list.length ? list : passes);
  },
  fieldGoal(dist) {
    let p = dist > 60 ? 0.05 : clamp(0.99 - Math.max(0, dist - 25) * 0.014, 0.05, 0.99);
    const k = G.uSt.K && G.uSt.K[0]; if (k) p = clamp(p + (k.ratings.KAC - 70) / 400, 0.03, 0.99);
    if (G.wx) { const w = WEATHER.wind(); p = clamp(p - Math.abs(w.x) * 0.004 * dist / 30 + w.y * 0.002 - (G.wx.type === 'snow' ? 0.05 : G.wx.type === 'rain' ? 0.02 : 0), 0.03, 0.99); }   // same wind rule as your kicks, in their direction
    const good = rnd() < p;
    pushBanner(`${G.opp.abbr} ${dist}-YD FIELD GOAL TRY`, '#0F172A', 1.0, true);
    DEF.wait(1.3, () => {
      if (good) { G.score.opp += 3; pushBanner('FIELD GOAL IS GOOD', '#DC2626'); AUDIO.crowdGroan(0.2); DEF.end('FG', G.drive.los); }
      else { pushBanner('NO GOOD!', '#16A34A'); AUDIO.crowdSwell(0.35, 1.2); DEF.end('MISS', G.drive.los); }
    });
  },
  punt() {
    const P = G.uSt.P && G.uSt.P[0], net = ri(34, 44) + (P ? Math.round((P.ratings.KPW - 70) / 6) : 0), land = G.drive.los + net;
    pushBanner(`${G.opp.abbr} PUNTS`, '#0F172A', 1.0, true);
    DEF.wait(1.1, () => DEF.end('PUNT', land >= 110 ? 30 : clamp(120 - land, 12, 70)));
  },

  // ---- pre-snap: pick the call and your man ----
  preSnapUI() {
    const D = G.def; if (!D) return;
    $('#snapBtn').hidden = true; $('#jukeBtn').hidden = true; UI.html('#gOverlay', '');
    const tip = D.dcTip, adv = tip ? tip.play : null, cur = DEF.playOf(D), fams = ['Blitz', 'Zone', 'Man'];
    const dc = S.coaches[G.user.dc];
    const me = r => { const e = ent(r); return e ? `${DEF.ROLE_NAME[r]}<i>${esc(e.p.lastName || '')}</i>` : r; };
    UI.html('#actBar', `<div class="defbar">
      ${tip ? `<button class="dfdc ${adv === cur ? 'ok' : ''}" onclick="DEF.setPlay('${adv}')"><span>${dc ? 'DC ' + esc(dc.lastName) : 'Staff'} ★ <b>${esc(adv)}</b>${adv === cur ? ' ✓' : ' · <u>tap to call it</u>'}</span><i>${esc(tip.text)}</i></button>` : ''}
      <div class="dftip"><b>${esc(cur)}</b> · ${esc(DEF.PLAYS[cur].d)}</div>
      <div class="dfrow dfcards">${fams.map(f => Object.keys(DEF.PLAYS).filter(k => DEF.PLAYS[k].fam === f).map(k => `<button class="dfcard ${k === cur ? 'on' : ''} ${k === adv ? 'dcpick' : ''}" onclick="DEF.setPlay('${k}')"><span class="dfcf">${f}${k === adv ? ' ★ DC' : ''}</span>${DEF.diagram(k)}<b>${k}</b></button>`).join('')).join('')}</div>
      <div class="dfrow plr">${DEF.ROLES.filter(r => ent(r)).map(r => `<button class="chip ${G.ctrl && G.ctrl.role === r ? 'on' : ''}" onclick="DEF.pick('${r}')">${me(r)}</button>`).join('')}</div>
      <div class="dfgo"><button class="btn simdef" onclick="DEF.simRest()">⏩ Sim drive<span>${D.call} call</span></button><button class="btn primary defsnap" onclick="snap()">SNAP</button></div></div>`);
    UI.hint('');
  },
  setCall(k) { if (!G.def) return; DEF.setPlay(DEF.FIRST[k] || 'Man Press'); },
  setPlay(k) { const p = DEF.PLAYS[k]; if (!G.def || !p || G.def.count != null) return; AUDIO.click(); G.def.play = k; G.def.call = p.fam; G.oppDc = DEF.dcFor(p.fam, k); DEF.align(G.state === 'PRE_SNAP'); DEF.preSnapUI(); },
  pick(role) {
    if (!G.def || (G.state !== 'PRE_SNAP' && G.state !== 'LIVE')) return;
    const e = ent(role); if (!e || e.side !== 'D') return;
    G.ctrl = e; G.def.role = role; DEF.setPref(role); AUDIO.click(); vibrate(8);
    if (G.state === 'PRE_SNAP' && G.def.count == null) DEF.preSnapUI();
  },
  pickAt(w) {   // tap on the field before the snap
    const e = G.ents.filter(x => x.side === 'D').map(x => [x, Math.hypot(x.x - w.x, x.y - w.y)]).sort((a, b) => a[1] - b[1])[0];
    if (e && e[1] < 3.5) { DEF.pick(e[0].role); return true; }
    return false;
  },
  // tapping SNAP on defense starts a short count; the offense snaps when it runs out
  SNAP_DELAY: 1.1,
  snapReady() {
    const D = G.def;
    if (D.count == null) {
      D.count = DEF.SNAP_DELAY; AUDIO.click(); vibrate(8);
      UI.html('#actBar', ''); UI.hint('Get set… the ball is about to be snapped.');
      $('#jukeBtn').hidden = false; const l = $('#moveLbl'); if (l) l.textContent = 'TACKLE';
      pushBanner('SET…', '#0F172A', DEF.SNAP_DELAY * 0.8, true);
      return false;
    }
    if (D.count > 0) return false;
    D.count = null; return true;
  },
  // called by snap(): apply the call
  onSnap() {
    const p = DEF.PLAYS[DEF.playOf(G.def)];
    G.stacked = false; G.keyed = false;
    G.react = Math.max(0.08, G.react - 0.09); G.diffSpeed = (G.diffSpeed || 1) + 0.05;   // tuned so live drives score about like simmed ones
    if (p.rush === 'maybe') { G.blitzers = new Set(); if (chance(0.25)) G.blitzers.add('LB1'); }
    else G.blitzers = new Set(p.rush);
    G.react += p.react || 0;
    G.def.plays++;
    UI.html('#actBar', ''); UI.hint(G.def.plays <= 2 ? 'Move pad (bottom left) to move. TACKLE pad: tap = dive at the runner, swipe up = big hit, swipe left/right = dive that way. SWITCH (above it) = take the man nearest the ball.' : '');
    $('#jukeBtn').hidden = false; const l = $('#moveLbl'); if (l) l.textContent = 'TACKLE';
  },

  // ---- live: your defender ----
  // inp: the stick to use; a friend's phone in multiplayer sends its own (suggestion #71), otherwise this phone's
  ctrlStep(e, dt, mul, qb, los, inp) {
    let jx = inp ? inp.jx : INPUT.jx + INPUT.kx, jy = inp ? inp.jy : INPUT.jy + INPUT.ky; let l = Math.hypot(jx, jy); if (l > 1) { jx /= l; jy /= l; l = 1; }
    if (e.diveT > 0) {   // committed: a dive can't be steered
      e.diveT -= dt; const s = entSpeed(e) * 1.45; e.vx = e.diveDx * s; e.vy = e.diveDy * s;
      if (e.diveT <= 0) { e.stumble = e.hitStick ? 0.9 : 0.55; e.hitStick = false; }
      return;
    }
    if (l <= 0.15) { defenseAI(e, dt, mul, qb, los); return; }   // let go of the stick: he plays his assignment
    // blocks still slow you down
    if (e.pos === 'DL' && e.blockLeft > 0 && G.phase === 'pre') { const b = G.ents.find(o => o.side === 'O' && o.pos === 'OL' && v2.dist(o, e) < 1.8); if (b) { e.blockLeft -= dt; mul *= 0.35; } }
    else if (e.pos !== 'DL' && (isRunBlock() || G.phase === 'run')) {
      const b = G.ents.find(o => o.side === 'O' && o !== G.carrier && o.role !== 'QB' && v2.dist(o, e) < 1.9);
      if (e.rblock == null && b) e.rblock = clamp(0.7 + (liveRating(b, 'BLK') - liveRating(e, 'TAK')) / 60, 0.35, 1.4);
      if (b && e.rblock > 0) { e.rblock -= dt; mul *= 0.45; }
    }
    ctrlAccelTo(e, jx * entSpeed(e) * mul, jy * entSpeed(e) * mul, dt);
  },
  // TACKLE pad: tap = dive, up = hit stick, sideways = switch to the man nearest the ball
  pad(type, dir) {
    if (!G.def || G.state !== 'LIVE') return false;
    return DEF.padEnt(G.ctrl, type, dir);
  },
  padEnt(e, type, dir, quiet) {
    if (!e) return false;
    // pass in the air: swat by tapping the field, the pad stays TACKLE (suggestion #46)
    if (e.diveT > 0 || e.stumble > 0) return false;
    const tgt = G.carrier || (G.ball.state === 'air' ? { x: G.ball.tx, y: G.ball.ty } : null);
    let dx = e.fx, dy = e.fy;
    if (type === 'juke') {   // Suggestion #36: swipe left/right = dive that way (angled toward the runner's yard line)
      const by = tgt ? clamp((tgt.y - e.y) / 4, -0.7, 0.7) : 0, L = Math.hypot(1, by);
      dx = (dir < 0 ? -1 : 1) / L; dy = by / L;
    } else if (tgt) { const tx = tgt.x + (tgt.rvx || 0) * 0.25 - e.x, ty = tgt.y + (tgt.rvy || 0) * 0.25 - e.y, L = Math.hypot(tx, ty) || 1; dx = tx / L; dy = ty / L; }
    e.diveDx = dx; e.diveDy = dy; e.diveT = type === 'truck' ? 0.28 : 0.38; e.hitStick = type === 'truck';
    if (!quiet) { vibrate(e.hitStick ? 25 : 12); AUDIO.noise(0.15, 'bandpass', 600, 0.2, 1); }
    return true;
  },
  padLabel(type) { return type === 'juke' ? 'DIVE' : type === 'truck' ? 'HIT STICK' : 'DIVE'; },
  // the small SWITCH button above the TACKLE pad
  switchBtn() { AUDIO.init(); if (G && G.state === 'LIVEDC') { H2H.rSwitch(); return; } if (G && G.def && G.state === 'LIVE' && DEF.switchMan()) { AUDIO.click(); floatText('SWITCH', G.ctrl.x, G.ctrl.y + 2, '#FACC15'); } },
  syncSwitch() {
    const b = document.getElementById('swBtn'); if (!b) return;
    const jb = document.getElementById('jukeBtn'), on = !!(G && ((G.def && G.state === 'LIVE') || G.state === 'LIVEDC') && jb && !jb.hidden);
    if (b.hidden === on) b.hidden = !on;
    if (on && (DEF._swN = (DEF._swN || 0) + 1) % 15 === 1) { const r = jb.getBoundingClientRect(), pr = b.offsetParent ? b.offsetParent.getBoundingClientRect() : { bottom: innerHeight, right: innerWidth };
      b.style.bottom = Math.round(pr.bottom - r.top + 8) + 'px'; b.style.right = Math.round(pr.right - r.right + (r.width - b.offsetWidth) / 2) + 'px'; }
  },
  switchMan(dir) {
    const ref = G.carrier || G.ball, cur = G.ctrl;
    const list = G.ents.filter(x => x.side === 'D' && x !== cur).sort((a, b) => v2.dist(a, ref) - v2.dist(b, ref));
    if (!list.length) return false;
    if (cur) { cur.diveT = 0; cur.hitStick = false; }
    G.ctrl = list[0]; INPUT.jx = 0; INPUT.jy = 0; vibrate(8);
    return true;
  },

  // ---- live: the AI quarterback ----
  aiQB(qb, dt, mul, los) {
    const play = G.play;
    if (G.qbRunner || qb.y > los + 0.5 || G.phase === 'run') { const [jx, jy] = autoRunDir(qb); accelTo(qb, jx * entSpeed(qb) * mul, jy * entSpeed(qb) * mul, dt); return; }
    const tg = qbScript(qb);
    if (tg) steer(qb, tg[0], tg[1], mul, dt); else { const [jx, jy] = autoRunDir(qb); accelTo(qb, jx * entSpeed(qb) * mul, jy * entSpeed(qb) * mul, dt); }
    if (play.type !== 'pass' || !G.canPass || G.thrown) return;
    G.aiQbT = (G.aiQbT || 0) + dt; if (G.aiQbT < 0.12) return; G.aiQbT = 0;
    const awr = liveRating(qb, 'THA') / 99;
    const rush = G.ents.filter(d => d.side === 'D').reduce((m, d) => Math.min(m, v2.dist(d, qb)), 99);
    const recv = G.ents.filter(e => e.side === 'O' && (e.role.startsWith('WR') || e.role === 'RB') && !e.blocker && e.route)
      .map(e => { const sep = separation(e) + rf(-0.5, 0.5) * (1 - awr); return { e, sep, sc: sep + clamp(e.y - los, -2, 22) * 0.05 }; })
      .sort((a, b) => b.sc - a.sc);
    if (!recv.length) return;
    const best = recv[0], ready = G.t > (play.screen ? 0.55 : play.mode === 'deep' ? 1.45 : 0.9);
    if (ready && best.sep > 2.6 - 0.6 * awr) return throwTo(best.e);
    if (rush < 1.7 && G.t > 0.6) {
      if (best.sep > 1.4) return throwTo(best.e);
      if (rnd() < 0.3 + 0.3 * liveRating(qb, 'SPD') / 99) { G.qbRunner = true; G.phase = 'run'; G.canPass = false; return; }
    }
    if (G.t > 3.1) return throwTo(best.e);
  },

  // ---- the whistle ----
  evalDead() {
    const d = G.drive, r = G.deadReason, spot = G.deadSpot, D = G.def, gained = G.lastGain || 0;
    D.yds += r === 'td' ? 110 - d.los : (r === 'inc' || r === 'int' || r === 'fumble') ? 0 : gained;
    clockRunoff(r);   // Suggestion #56: the clock only runs between snaps after a tackle in bounds or a sack
    if (r === 'td') {
      G.score.opp += 6; AUDIO.crowdGroan(0.35);
      const xp = rnd() < 0.94; G.score.opp += xp ? 1 : 0;
      DEF.wait(0.9, () => { pushBanner(xp ? 'EXTRA POINT GOOD' : 'EXTRA POINT MISSED', xp ? '#475569' : '#16A34A', 0.9, true); DEF.wait(1.0, () => DEF.end('TD', 110, xp ? 1 : 0)); }); return;
    }
    if (r === 'int' || r === 'fumble') {
      D.tos++; if (!G.party) { AUDIO.crowdSwell(0.45, 1.6, 2.5); AUDIO.play('cheer', 0.6); confetti(); }
      DEF.wait(1.5, () => DEF.end('TO', spot)); return;
    }
    if (r === 'safety') { G.score.user += 2; AUDIO.crowdSwell(0.4, 1.4); DEF.wait(1.5, () => DEF.end('SAFETY', spot)); return; }
    if (r === 'inc') AUDIO.crowdSwell(0.18, 0.4);
    else if (r === 'sack') { D.sacks++; AUDIO.crowdSwell(0.35, 0.8); }
    const newLos = r === 'inc' ? d.los : spot;
    let x = d.nextX != null ? d.nextX : d.ballX; d.ballX = clamp(x, LIVE.HASH_L, LIVE.HASH_R); d.nextX = null;
    if (newLos >= d.firstLine) {
      d.los = newLos; d.down = 1; d.firstLine = Math.min(newLos + 10, 110);
      pushBanner(`${G.opp.abbr} FIRST DOWN`, '#DC2626', 0.9);
    } else {
      d.los = Math.max(1, newLos); d.down++;
      if (d.down > 4) { pushBanner('STOPPED ON DOWNS!', '#16A34A'); AUDIO.crowdSwell(0.4, 1.4); DEF.wait(1.5, () => DEF.end('DOWNS', d.los)); return; }
    }
    DEF.nextPlay();
  },
};
