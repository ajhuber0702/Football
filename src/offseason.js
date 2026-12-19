/* =====================================================================
   OFFSEASON HQ — tells you where you are in the offseason, what each stage
   does, what you still need to do, and what happened around the league.
   Awards → Re-sign → Draft → Free agency → Preseason → Week 1
   ===================================================================== */
const OFF = {
  STEPS: [
    ['AWARDS', 'Awards', '🏆'],
    ['RESIGN', 'Re-sign', '✍️'],
    ['DRAFT', 'Draft', '🎓'],
    ['FA', 'Free agency', '🤝'],
    ['PRESEASON', 'Preseason', '📋'],
  ],
  isOffseason() { return OFF.STEPS.some(s => s[0] === S.phase); },
  timeline() {
    const idx = OFF.STEPS.findIndex(s => s[0] === S.phase);
    if (S.phase === 'PRESEASON' && !S.offseasonReport) return '';   // brand-new franchise: there was no offseason
    return `<div class="offline">${OFF.STEPS.map((s, i) => `<div class="offstep ${i < idx ? 'done' : i === idx ? 'now' : ''}"><i>${i < idx ? '✓' : i + 1}</i><span>${s[1]}</span></div>`).join('<b class="offbar"></b>')}<b class="offbar"></b><div class="offstep ${''}"><i>🏈</i><span>Week 1</span></div></div>`;
  },

  /* ---------- your team's needs ---------- */
  needs(t, n = 3) {
    const leagueAvg = {};
    for (const pos of POS) {
      let sum = 0, k = 0;
      for (const o of Object.values(S.teams)) { const ps = teamPlayers(o).filter(p => p.pos === pos).sort((a, b) => b.ovr - a.ovr).slice(0, CONFIG.STARTERS[pos]); for (const p of ps) { sum += p.ovr; k++; } }
      leagueAvg[pos] = k ? sum / k : 60;
    }
    const out = [];
    for (const pos of POS) {
      const all = teamPlayers(t).filter(p => p.pos === pos && !(p.expiring && S.phase === 'RESIGN')).sort((a, b) => b.ovr - a.ovr);
      const st = all.slice(0, CONFIG.STARTERS[pos]);
      const avg = st.length ? st.reduce((s, p) => s + p.ovr, 0) / st.length : 0;
      const missing = Math.max(0, CONFIG.STARTERS[pos] - all.length), thin = Math.max(0, CONFIG.ROSTER_REQ[pos] - all.length);
      const old = st.filter(p => p.age >= 31).length;
      let score = (leagueAvg[pos] - avg) + missing * 25 + thin * 6 + old * 3;
      if (pos === 'QB') score *= 1.3; if (pos === 'K' || pos === 'P') score *= 0.6;
      const why = missing ? `need ${missing} more starter${missing > 1 ? 's' : ''}` : avg < leagueAvg[pos] - 2 ? `starters ${Math.round(avg)} vs league ${Math.round(leagueAvg[pos])}` : thin ? `only ${all.length} on the roster` : old ? `aging starter${old > 1 ? 's' : ''}` : 'solid';
      out.push({ pos, score, why, avg: Math.round(avg) });
    }
    return out.sort((a, b) => b.score - a.score).filter(x => x.score > 2).slice(0, n);
  },
  needsLine(t) {
    const N = OFF.needs(t);
    return N.length ? N.map(x => `<span class="needchip"><b>${x.pos}</b> ${esc(x.why)}</span>`).join('') : '<span class="muted small">No glaring holes. Look for upgrades.</span>';
  },
  myPicks() {
    if (S.phase === 'DRAFT' && S.draft) return S.draft.picks.filter(p => p.team === S.user && !p.player).map(p => `Rd ${p.round} · #${p.no}`);
    // projected: same order the draft will use
    const P = S.playoffs || {};
    let order = Object.values(S.teams).sort((a, b) => (a.lastWins ?? a.rec.w) - (b.lastWins ?? b.rec.w) || (a.lastPD || 0) - (b.lastPD || 0)).map(x => x.abbr).filter(a => a !== P.champion && a !== P.runnerUp);
    if (P.runnerUp) order.push(P.runnerUp); if (P.champion) order.push(P.champion);
    const out = [], N = order.length;
    for (let r = 1; r <= CONFIG.DRAFT_ROUNDS; r++) order.forEach((abbr, i) => { const owner = (S.pickOwn && S.pickOwn[S.season + '-' + r + '-' + abbr]) || abbr; if (owner === S.user) out.push(`Rd ${r} · #${(r - 1) * N + i + 1}${abbr !== S.user ? ' (from ' + abbr + ')' : ''}`); });
    return out;
  },

  /* ---------- checklist rows ---------- */
  row(state, title, detail, btn) {
    const ic = { done: '✓', todo: '•', warn: '!', info: 'i' }[state];
    return `<div class="todo st-${state}"><i>${ic}</i><div class="grow"><b>${title}</b>${detail ? `<div class="small muted">${detail}</div>` : ''}</div>${btn || ''}</div>`;
  },
  coachRows(t) {
    const vac = [['oc', 'Offensive coordinator'], ['dc', 'Defensive coordinator'], ['stc', 'Special teams coach']].filter(([k]) => !t[k]);
    return vac.length ? OFF.row('warn', `Hire ${vac.length === 1 ? 'a coach' : vac.length + ' coaches'}`, vac.map(v => v[1]).join(', ') + ' open. Unfilled jobs weaken your team.', `<button class="btn sm" onclick="UI.go('market','coaches')">Coaches</button>`)
      : OFF.row('done', 'Coaching staff set', ['oc', 'dc', 'stc'].map(k => { const c = S.coaches[t[k]]; return c ? `${c.role} ${c.lastName} (${c.yearsLeft} yr)` : ''; }).filter(Boolean).join(' · '));
  },

  /* ---------- the main card on HOME for each offseason stage ---------- */
  card(t) {
    const ph = S.phase, rep = S.offseasonReport || {};
    const review = rep.rec ? `<button class="btn ghost sm" onclick="OFF.review()">Season ${rep.season} review</button>` : '';
    let title = '', what = '', next = '', rows = [], go = '';
    if (ph === 'AWARDS') {
      title = `Season ${S.season} is over`;
      what = 'The awards are in. Next comes the offseason: re-sign your players, draft rookies, sign free agents, then set your lineup for next season.';
      next = 'Once it starts, players age and develop, some retire, contracts run down a year and the salary cap goes up.';
      go = `<button class="btn primary big" onclick="UI.toOffseason()">Begin the offseason →</button>`;
    } else if (ph === 'RESIGN') {
      const exp = teamPlayers(t).filter(p => p.expiring), top = exp.slice().sort((a, b) => b.ovr - a.ovr).slice(0, 3);
      title = 'Re-sign your players';
      what = `${exp.length ? `${exp.length} of your players are out of contract.` : 'Nobody on your team is out of contract.'} You get the first chance to keep them before anyone else can bid.`;
      next = 'When you go to the draft, other teams re-sign their own players, and everyone still unsigned (including yours) becomes a free agent.';
      rows.push(exp.length ? OFF.row('todo', `Decide on ${exp.length} expiring contract${exp.length > 1 ? 's' : ''}`, top.map(p => `${p.pos} ${playerName(p, true)} ${p.ovr} (asks ${fmtM(p.resignAsk || p.contract.salary)})`).join(' · ') + (exp.length > 3 ? ' …' : ''), `<button class="btn sm" onclick="UI.go('market','resign')">Re-sign</button>`) : OFF.row('done', 'No expiring contracts', ''));
      rows.push(OFF.row('info', `Salary cap: ${fmtM(leagueCap())}${rep.capOld ? ` (up from ${fmtM(rep.capOld + (S.capExtra || 0))})` : ''}`, `${fmtM(capSpace(t))} free right now, before re-signings.`));
      rows.push(OFF.coachRows(t));
      if (typeof GM !== 'undefined' && GM.offersOpen()) rows.unshift(OFF.row('warn', `${S.gm.offers.length} team${S.gm.offers.length > 1 ? 's want' : ' wants'} you as their GM`, S.gm.offers.map(o => esc(teamLabel(S.teams[o.abbr]))).join(' · ') + '. Decide before you go to the draft.', `<button class="btn sm" onclick="GM.open()">Offers</button>`));
      if (S.expansion && S.expansion.joinAfter === S.season) rows.push(OFF.row('warn', 'Expansion draft', `${S.expansion.teams.join(' and ')} join next season and can take one of your unprotected players.`, `<button class="btn sm" onclick="UI.protectSheet()">Protect</button>`));
      rows.push(OFF.row('info', 'Your draft picks', OFF.myPicks().join(' · ') || 'None this year (traded away).'));
      go = `<button class="btn primary big" onclick="UI.finishResign()">Go to the draft →</button>`;
    } else if (ph === 'DRAFT') {
      const picks = OFF.myPicks();
      title = 'The draft';
      what = `${CONFIG.DRAFT_ROUNDS} rounds. Teams pick in reverse order of last season's record (the champion picks last). Rookies are cheap and improve fastest, so draft for potential.`;
      next = 'After the last pick, free agency opens.';
      rows.push(OFF.row('info', 'Your picks', picks.join(' · ') || 'No picks left.'));
      rows.push(OFF.row('todo', 'Your biggest needs', OFF.needsLine(t)));
      rows.push(OFF.row(t.sp > 0 ? 'todo' : 'done', 'Scout the prospects', `${t.sp} scout points left. Scouting reveals a prospect's true ratings and potential.`, `<button class="btn sm" onclick="UI.go('scout','prospects')">Scout</button>`));
      go = `<button class="btn primary big" onclick="UI.draftRoom()">Enter the draft room →</button>`;
    } else if (ph === 'FA') {
      const left = CONFIG.FA_DAYS - S.faDay + 1, minNeed = POS.reduce((s, p) => s + CONFIG.STARTERS[p], 0);
      title = `Free agency · Day ${S.faDay} of ${CONFIG.FA_DAYS}`;
      what = 'Every unsigned player in the league is available. Offers are answered right away: yes, a counter-offer, or no. Each time you advance a day, the other teams make their signings too, so the best players go fast.';
      next = left > 1 ? `${left - 1} more day${left - 1 > 1 ? 's' : ''} after today. Then the preseason starts and unsigned players leave the league.` : 'Last day. When you finish, the preseason starts and unsigned players leave the league.';
      rows.push(OFF.row('info', `Cap space ${fmtM(capSpace(t))} · Roster ${t.roster.length}/${CONFIG.ROSTER_MAX}`, t.roster.length < minNeed ? `You need at least ${minNeed} players to field a team.` : ''));
      const N = OFF.needs(t);
      const fas = Object.values(S.players).filter(p => !p.teamId && !p.prospect);
      rows.push(OFF.row(N.length ? 'todo' : 'done', 'Fill your needs', N.length ? N.map(x => { const best = fas.filter(p => p.pos === x.pos).sort((a, b) => b.ovr - a.ovr)[0]; return `<b>${x.pos}</b> ${esc(x.why)}${best ? ` → best available: ${esc(playerName(best, true))} ${best.ovr} (${fmtM(best.contract.salary)})` : ''}`; }).join('<br>') : 'No glaring holes.', `<button class="btn sm" onclick="UI.go('market','fa')">Free agents</button>`));
      rows.push(OFF.coachRows(t));
      if (OFF.lastDay) rows.push(OFF.row('info', `Day ${S.faDay - 1} around the league`, OFF.lastDay.slice(0, 4).map(x => `${x.team} signed ${x.pos} ${esc(x.name)} ${x.ovr}`).join(' · ') + (OFF.lastDay.length > 4 ? ` · +${OFF.lastDay.length - 4} more` : ''), `<button class="btn sm ghost" onclick="OFF.dayRecap()">All</button>`));
      go = `<button class="btn primary big" onclick="UI.advanceFA()">${S.faDay >= CONFIG.FA_DAYS ? 'Finish free agency →' : 'Next day →'}</button>`;
    } else if (ph === 'PRESEASON') {
      const iss = rosterIssues(t), warns = depthWarnings(t).filter(w => !/cap floor/.test(w));
      const floor = S.cap * CONFIG.CAP_FLOOR_PCT, g = (S.schedule[0] || []).find(x => x.home === S.user || x.away === S.user);
      title = `Preseason · Season ${S.season}`;
      what = 'Last stop before Week 1. Make sure your roster is legal, your depth chart is right and your staff is hired.';
      next = 'Kicking off takes you straight to Week 1 of the regular season.';
      rows.push(iss.length ? OFF.row('warn', 'Roster must be fixed first', iss.map(esc).join('<br>'), `<button class="btn sm" onclick="UI.autoFill()">Auto-fill</button>`) : OFF.row('done', 'Roster is legal', `${t.roster.length} players`));
      rows.push(warns.length ? OFF.row('todo', 'Check the depth chart', warns.slice(0, 3).map(esc).join('<br>'), `<button class="btn sm" onclick="UI.go('roster','depth')">Depth chart</button>`) : OFF.row('done', 'Depth chart looks good', '', `<button class="btn sm ghost" onclick="UI.go('roster','depth')">View</button>`));
      rows.push(OFF.coachRows(t));
      rows.push(capHit(t) < floor ? OFF.row('warn', 'Below the cap floor', `Spend ${fmtM(floor - capHit(t))} more or the league charges you the difference at kickoff.`, `<button class="btn sm" onclick="UI.toFloor()">Fix</button>`) : OFF.row('done', 'Above the cap floor', `${fmtM(capSpace(t))} cap space left.`));
      if (g) { const opp = S.teams[g.home === S.user ? g.away : g.home]; rows.push(OFF.row('info', `Week 1: ${g.home === S.user ? 'vs' : '@'} ${esc(teamLabel(opp))}`, `${WEATHER.ICON[WEATHER.forGame(g).type]} ${WEATHER.text(WEATHER.forGame(g))}`, `<button class="btn sm ghost" onclick="UI.go('league','schedule')">Schedule</button>`)); }
      go = `<button class="btn primary big" ${iss.length ? 'disabled' : ''} onclick="UI.startSeason()">Start the season →</button>`;
    }
    const awards = ph === 'AWARDS' ? OFF.awardsBlock() : '';
    return `<div class="card offhq">${OFF.timeline()}
      <h3>${title}</h3><p class="offwhat">${what}</p>
      ${rows.length ? `<div class="todos">${rows.join('')}</div>` : ''}
      <p class="offnext"><b>Next:</b> ${next}</p>
      ${go}${review ? `<div class="center mt">${review}</div>` : ''}</div>${awards}`;
  },
  awardsBlock() {
    const a = S.lastAwards, P = S.playoffs, ch = P && S.teams[P.champion];
    if (!a) return '';
    return `<div class="card awards"><div class="center">${ch ? logoSVG(ch, 90) : ''}</div><h2 class="center banner-text">${ch ? esc(teamLabel(ch)) : ''}</h2><p class="center muted">Continental Cup Champions · Season ${S.season}</p>
      ${['MVP', 'OPOY', 'DPOY', 'ROY', 'COY'].map(k => `<div class="kv stack"><span>${{ MVP: 'Most Valuable Player', OPOY: 'Offensive Player of the Year', DPOY: 'Defensive Player of the Year', ROY: 'Rookie of the Year', COY: 'Coach of the Year' }[k]}</span><b>${esc(a[k])}</b></div>`).join('')}
      <details><summary>All-CGL Team</summary>${POS.map(p => `<div class="kv stack"><span>${p}</span><b>${a.allPro[p].map(esc).join('<br>')}</b></div>`).join('')}</details></div>`;
  },

  /* ---------- season review (opens when the offseason begins) ---------- */
  review(after) {
    const r = S.offseasonReport; OFF._after = after || null; if (!r || !r.rec) { if (after) after(); return; }
    const t = S.teams[S.user], up = (r.dev || []).filter(d => d.after > d.before).sort((a, b) => (b.after - b.before) - (a.after - a.before));
    const down = (r.dev || []).filter(d => d.after < d.before).sort((a, b) => (a.after - a.before) - (b.after - b.before));
    const devRow = d => `<div class="lrow"><span class="grow">${d.pos} ${esc(d.name)} <span class="muted small">age ${d.age}</span></span><b class="${d.after > d.before ? 'pos-t' : 'neg'}">${d.before} → ${d.after}</b></div>`;
    UI.sheet(`<h3>Season ${r.season} in review</h3>
      <div class="card"><div class="row gap">${logoSVG(t, 44)}<div><b class="big-t">${r.rec.w}-${r.rec.l}${r.rec.t ? '-' + r.rec.t : ''}</b><div class="muted small">${esc(r.finish)} · ${r.rec.pf} scored, ${r.rec.pa} allowed</div></div></div></div>
      <h4>Player development</h4>
      <p class="small muted">Everyone aged a year. Young players with potential improved; veterans past 30 slowed down.</p>
      ${up.length ? `<div class="card">${up.slice(0, 6).map(devRow).join('')}</div>` : ''}
      ${down.length ? `<div class="card">${down.slice(0, 5).map(devRow).join('')}</div>` : ''}
      ${!up.length && !down.length ? '<p class="small muted">No big changes.</p>' : ''}
      ${(r.myRetired || []).length ? `<h4>Retired from your team</h4><p>${r.myRetired.map(esc).join(', ')}</p>` : ''}
      ${(r.coachesLost || []).length ? `<h4>Staff</h4><p>${r.coachesLost.map(esc).join('<br>')} You need to hire replacements.</p>` : ''}
      <h4>Contracts</h4><p>${(r.expiring || []).length} of your players are now out of contract. The salary cap went from ${fmtM(r.capOld + (S.capExtra || 0))} to ${fmtM(r.capNew + (S.capExtra || 0))}.</p>
      ${(r.leagueRetired || []).length ? `<h4>Around the league</h4><p class="small">Retired: ${r.leagueRetired.slice(0, 6).map(esc).join(', ')}</p>` : ''}
      <button class="btn primary big" onclick="UI.closeSheet(); const f = OFF._after; OFF._after = null; if (f) setTimeout(f, 250);">${S.phase === 'RESIGN' ? 'On to re-signing →' : 'Close'}</button>`);
  },

  /* ---------- free agency: who signed where today ---------- */
  lastDay: null,
  snapshotFA() { const m = {}; for (const p of Object.values(S.players)) if (!p.teamId && !p.prospect) m[p.id] = 1; return m; },
  recordDay(before) {
    const out = [];
    for (const id of Object.keys(before)) { const p = S.players[id]; if (p && p.teamId && p.teamId !== S.user) out.push({ team: p.teamId, pos: p.pos, name: playerName(p, true), ovr: p.ovr, sal: p.contract.salary }); }
    OFF.lastDay = out.sort((a, b) => b.ovr - a.ovr);
  },
  dayRecap() {
    const L = OFF.lastDay || [];
    UI.sheet(`<h3>Free agency · day ${S.phase === 'FA' ? S.faDay - 1 : CONFIG.FA_DAYS} moves</h3>
      ${L.length ? `<div class="card">${L.map(x => `<div class="lrow"><span style="width:44px"><b>${x.team}</b></span><span class="grow">${x.pos} ${esc(x.name)}</span><span class="muted small">${fmtM(x.sal)}</span><b class="num" style="margin-left:8px">${x.ovr}</b></div>`).join('')}</div>` : '<p class="muted">No signings by other teams.</p>'}
      <button class="btn big" onclick="UI.closeSheet()">Close</button>`);
  },
};
