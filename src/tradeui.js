/* =====================================================================
   TRADE CENTER (UI)
   ===================================================================== */
Object.assign(UI, {
  trade: { partner: null, send: [], recv: [], result: null, counter: null },
  tradeReset(partner) { UI.trade = { partner: partner || null, send: [], recv: [], result: null, counter: null }; },
  openTrade(partner, recvId, sendId) {
    UI.tradeReset(partner);
    if (recvId) UI.trade.recv.push({ type: 'player', id: recvId });
    if (sendId) UI.trade.send.push({ type: 'player', id: sendId });
    UI.closeSheet(); UI.sub.market = 'trades'; UI.tradeView = 'build'; UI.go('market', 'trades');
  },
  tradeCenter() {
    const w = tradeWindow();
    if (UI.tradeView === 'build') return UI.tradeBuilder();
    const offers = w.open ? S.tradeOffers || [] : [], user = S.teams[S.user];
    const blk = teamPlayers(user).filter(p => p.onBlock);
    const teams = Object.values(S.teams).filter(t => t.abbr !== S.user);
    return `<div class="card"><div class="row between"><h3>Trade center</h3><span class="tag ${w.open ? 'ok' : 'bad'}">${w.open ? 'OPEN' : 'CLOSED'}</span></div><p class="muted small">${esc(w.why)}</p>
      ${w.open ? `<h4>Start a trade with</h4><div class="tpartners">${teams.map(t => `<button class="tpartner" onclick="UI.openTrade('${t.abbr}')">${logoSVG(t, 40)}<b>${t.abbr}</b><span class="muted small">${t.rec.w}-${t.rec.l} · ${MODE_TEXT[teamMode(t)]}</span></button>`).join('')}</div>` : ''}</div>
      <div class="card"><h3>Offers for you ${offers.length ? `<span class="tag">${offers.length}</span>` : ''}</h3>${offers.length ? offers.map(o => UI.offerCard(o)).join('') : `<p class="muted small">No offers right now. Put players on your trade block to draw interest. Offers arrive as the weeks go by.</p>`}</div>
      <div class="card"><h3>Your trade block</h3>${blk.length ? `<div class="list">${blk.map(p => UI.playerRow(p)).join('')}</div>` : '<p class="muted small">Open one of your players and tap "Put on trade block". Teams that need his position will call.</p>'}</div>
      <div class="card"><h3>Recent trades</h3>${(S.trades || []).slice(0, 8).map(r => `<div class="news"><b>${r.a}</b> gets ${r.aGets.map(esc).join(', ')} · <b>${r.b}</b> gets ${r.bGets.map(esc).join(', ')}<span class="muted small"> S${r.season}${r.phase === 'REGULAR' ? ' W' + r.week : ''}</span></div>`).join('') || '<p class="muted small">No trades yet this league year.</p>'}</div>
      <div class="card"><h3>How trades work</h3><p class="muted small">The window opens when the new league year starts (re-signing), stays open through the draft, free agency and preseason, and closes at the trade deadline after Week ${TRADE.DEADLINE_WEEK}. Players bring their contracts with them, and both teams must stay under the cap. You can deal picks from this year's draft and the next two. Contenders pay for proven starters, rebuilders want picks and youth, and every team pays more for a position it needs. Ten average players don't add up to one star.</p></div>`;
  },
  offerCard(o) {
    const t = S.teams[o.from];
    return `<div class="toffer"><div class="row gap">${logoSVG(t, 36)}<div class="grow"><b>${esc(teamLabel(t))}</b><div class="muted small">${MODE_TEXT[teamMode(t)]} · expires after ${S.phase === 'REGULAR' ? 'this week' : 'today'}</div></div></div>
      <div class="tsides"><div><span class="muted small">You give</span>${o.send.map(a => `<div>${UI.assetLine(a)}</div>`).join('')}</div><div><span class="muted small">You get</span>${o.recv.map(a => `<div>${UI.assetLine(a)}</div>`).join('')}</div></div>
      <div class="row gap"><button class="btn primary grow" onclick="UI.acceptOffer('${o.id}')">Accept</button><button class="btn grow" onclick="UI.reviewOffer('${o.id}')">Review</button><button class="btn ghost grow" onclick="UI.declineOffer('${o.id}')">Decline</button></div></div>`;
  },
  assetLine(a) {
    if (a.type === 'pick') return `<span class="pos pk">R${a.r}</span> Season ${a.y} Rd ${a.r} <span class="muted small">${a.orig} pick · ${pickProjText(a)}</span>`;
    const p = S.players[a.id], v = scoutView(p), o = v.exact ? p.ovr : Math.round((v.ovr[0] + v.ovr[1]) / 2);
    return `<span class="pos">${p.pos}</span> <a onclick="UI.playerCard('${p.id}')">${esc(playerName(p, true))}</a> <span class="muted small">${v.exact ? o : '~' + o} OVR · ${p.age}y · ${fmtM(p.contract.salary)}×${Math.max(1, p.contract.yearsLeft)}</span>`;
  },
  acceptOffer(id) {
    const o = (S.tradeOffers || []).find(x => x.id === id); if (!o) return;
    UI.confirm('Accept this trade?', `You give ${o.send.map(assetLabel).join(', ')} for ${o.recv.map(assetLabel).join(', ')}. Trades are final.`, 'Make the trade', () => {
      const r = acceptIncoming(id); if (!r.ok) { UI.toast(r.reason, 'bad'); UI.render(); return; }
      UI.autosave(); UI.toast('Trade complete!'); AUDIO.init && AUDIO.click && AUDIO.click(); UI.render(); UI.tradeFollowups();
    });
  },
  declineOffer(id) { declineIncoming(id); UI.autosave(); UI.render(); },
  reviewOffer(id) { const o = (S.tradeOffers || []).find(x => x.id === id); if (!o) return; UI.trade = { partner: o.from, send: o.send.slice(), recv: o.recv.slice(), result: null, counter: null }; UI.tradeView = 'build'; UI.render(); },
  tradeFollowups() {
    const t = S.teams[S.user], iss = rosterIssues(t);
    if (iss.length) setTimeout(() => UI.toast(iss[0], 'bad'), 1900);
  },

  /* ---------- builder ---------- */
  tradeBuilder() {
    const T = UI.trade, w = tradeWindow(), partner = T.partner && S.teams[T.partner], user = S.teams[S.user];
    const teams = Object.values(S.teams).filter(t => t.abbr !== S.user);
    let h = `<div class="row between"><button class="btn ghost" onclick="UI.tradeView=null;UI.render()">← Trade center</button><button class="btn ghost" onclick="UI.tradeReset(UI.trade.partner);UI.render()">Clear</button></div>`;
    h += `<div class="tpartners small">${teams.map(t => `<button class="tpartner ${T.partner === t.abbr ? 'on' : ''}" onclick="UI.tradeReset('${t.abbr}');UI.render()">${logoSVG(t, 30)}<b>${t.abbr}</b></button>`).join('')}</div>`;
    if (!w.open) return h + `<div class="warn">${esc(w.why)}</div>`;
    if (!partner) return h + '<p class="muted">Pick a team to trade with.</p>';
    const side = (who, list, team) => `<div class="card tside"><div class="row between"><h4>${who === 'send' ? 'You send' : 'You receive'}</h4><span class="muted small">${team.abbr}</span></div>
      ${list.length ? list.map((a, i) => `<div class="tasset">${UI.assetLine(a)}<button class="x" aria-label="Remove" onclick="UI.trade.${who}.splice(${i},1);UI.trade.result=null;UI.trade.counter=null;UI.render()">×</button></div>`).join('') : '<p class="muted small">Nothing yet.</p>'}
      <button class="btn grow" onclick="UI.tradePicker('${who}')">+ Add from ${who === 'send' ? 'your team' : team.abbr}</button></div>`;
    h += `<div class="card"><div class="row gap">${logoSVG(partner, 44)}<div><b>${esc(teamLabel(partner))}</b><div class="muted small">${partner.rec.w}-${partner.rec.l} · ${MODE_TEXT[teamMode(partner)]} · cap space ${fmtM(capSpace(partner))}</div></div></div></div>`;
    h += side('send', T.send, user) + side('recv', T.recv, partner);
    if (T.send.length || T.recv.length) {
      const imp = tradeImpact(T), ev = (T.send.length && T.recv.length) ? evaluateTrade(T) : null;
      const capRow = (label, before, after) => `<div class="kv"><span>${label}</span><b class="${after < 0 ? 'neg' : ''}">${fmtM(before)} → ${fmtM(after)}</b></div>`;
      h += `<div class="card"><h4>Impact</h4>${capRow('Your cap space', capSpace(user), imp.spaceA)}${capRow(partner.abbr + ' cap space', capSpace(partner), imp.spaceB)}
        <div class="kv"><span>Your roster</span><b class="${imp.rosterA > CONFIG.ROSTER_MAX ? 'neg' : ''}">${imp.rosterA} of ${CONFIG.ROSTER_MAX}</b></div>
        ${imp.rosterA > CONFIG.ROSTER_MAX ? `<p class="small warn">You'd have to release ${imp.rosterA - CONFIG.ROSTER_MAX} player(s) before your next game.</p>` : ''}
        ${ev ? `<div class="tmeter"><span class="muted small">How ${partner.abbr} sees it</span><div class="tbar"><i style="width:${Math.round(clamp(ev.meter, 0, 1.3) / 1.3 * 100)}%;background:${ev.ok ? '#16A34A' : ev.meter > 0.85 ? '#F59E0B' : '#EF4444'}"></i><b style="left:${Math.round(1 / 1.3 * 100)}%"></b></div><span class="small">${ev.hard ? esc(ev.reason) : ev.ok ? 'They would take this.' : ev.meter > 0.85 ? 'Close.' : ev.meter > 0.6 ? 'Not enough.' : 'Not close.'}</span></div>` : ''}</div>`;
    }
    if (T.result) h += `<div class="card ${T.result.ok ? 'okc' : 'badc'}"><b>${esc(T.result.reason)}</b></div>`;
    if (T.counter) h += `<div class="card"><h4>${partner.abbr} counters</h4><p class="muted small">They'd do it if you add:</p>${T.counter.send.filter(a => !T.send.some(b => sameAsset(a, b))).map(a => `<div>${UI.assetLine(a)}</div>`).join('')}
      <div class="row gap mt"><button class="btn primary grow" onclick="UI.takeCounter()">Accept counter</button><button class="btn ghost grow" onclick="UI.trade.counter=null;UI.render()">No thanks</button></div></div>`;
    h += `<div class="row gap"><button class="btn primary big grow" onclick="UI.proposeTrade()" ${T.send.length && T.recv.length ? '' : 'disabled'}>Propose trade</button><button class="btn big grow" onclick="UI.whatWouldItTake()" ${T.recv.length ? '' : 'disabled'}>What would it take?</button></div>`;
    return h;
  },
  tradePicker(who) {
    const T = UI.trade, abbr = who === 'send' ? S.user : T.partner, t = S.teams[abbr], list = T[who];
    const inList = a => list.some(b => sameAsset(a, b));
    const st = new Set(starterList(t).map(p => p.id));
    const players = teamPlayers(t).filter(p => !inList({ type: 'player', id: p.id })).sort((a, b) => POS.indexOf(a.pos) - POS.indexOf(b.pos) || b.ovr - a.ovr);
    const picks = teamPicks(abbr).filter(a => !inList(a)).sort((a, b) => a.y - b.y || a.r - b.r);
    const pos = UI._tpPos || 'ALL';
    const filt = players.filter(p => pos === 'ALL' || p.pos === pos || (pos === 'PICKS' && false));
    UI.sheet(`<h3>${who === 'send' ? 'Add from your team' : 'Add from ' + esc(teamLabel(t))}</h3>
      <div class="filters"><select class="input" onchange="UI._tpPos=this.value;UI.tradePicker('${who}')">${['ALL', 'PICKS', ...POS].map(p => `<option ${pos === p ? 'selected' : ''}>${p}</option>`).join('')}</select></div>
      <div class="list tpick">${pos === 'ALL' || pos === 'PICKS' ? picks.map(a => `<div class="prow" onclick='UI.addAsset("${who}", ${JSON.stringify(a)})'><span class="pos pk">R${a.r}</span><span class="grow"><b>Season ${a.y} · Round ${a.r}</b><div class="muted small">${a.orig === abbr ? 'own pick' : 'from ' + a.orig} · ${pickProjText(a)}</div></span></div>`).join('') : ''}
      ${pos !== 'PICKS' ? filt.map(p => { const v = scoutView(p); return `<div class="prow" onclick='UI.addAsset("${who}", {"type":"player","id":"${p.id}"})'><span class="pos">${p.pos}</span><span class="grow"><b>${esc(playerName(p, true))}</b>${st.has(p.id) ? ' <span class="tag">starter</span>' : ''}${p.injury > 0 ? ' <span class="inj">✚ ' + p.injury + 'w</span>' : ''}<div class="muted small">Age ${p.age} · ${fmtM(p.contract.salary)} × ${Math.max(1, p.contract.yearsLeft)} yr</div></span>${v.exact ? UI.ovrBadge(p.ovr) : UI.ovrBadge((v.ovr[0] + v.ovr[1]) / 2, v.ovr)}</div>`; }).join('') : ''}</div>`);
  },
  addAsset(who, a) { UI.trade[who].push(a); UI.trade.result = null; UI.trade.counter = null; UI.closeSheet(); UI.render(); },
  proposeTrade() {
    const T = UI.trade; AUDIO.init && AUDIO.click && AUDIO.click();
    const ev = evaluateTrade(T);
    if (ev.ok) {
      UI.confirm('They accept!', `${esc(ev.reason)} Make it official? Trades are final.`, 'Make the trade', () => {
        const rec = executeTrade(T); UI.autosave(); UI.tradeReset(T.partner); UI.trade.result = { ok: true, reason: `Done. You get ${rec.aGets.join(', ')}.` }; UI.render(); UI.toast('Trade complete!'); UI.tradeFollowups();
      });
      return;
    }
    T.result = { ok: false, reason: ev.reason };
    T.counter = ev.hard ? null : balanceOffer(T);
    UI.render();
  },
  whatWouldItTake() {
    const T = UI.trade; const base = { partner: T.partner, send: T.send.slice(), recv: T.recv.slice() };
    const c = balanceOffer(base, S.user, 4);
    if (!c) { T.result = { ok: false, reason: base.send.length && evaluateTrade(base).ok ? 'They already accept this.' : `${T.partner} can't find a package from your roster that works. Try different pieces.` }; T.counter = null; }
    else { T.result = null; T.counter = c; }
    UI.render();
  },
  takeCounter() { const T = UI.trade; if (!T.counter) return; T.send = T.counter.send.slice(); T.counter = null; UI.proposeTrade(); },
  // Ask every team what they'd give for one of your players
  shopPlayer(id) {
    const p = S.players[id], w = tradeWindow(); if (!w.open) { UI.toast(w.why, 'bad'); return; }
    const offers = Object.keys(S.teams).filter(a => a !== S.user).map(a => cpuOfferFor(a, p)).filter(Boolean)
      .map(o => ({ o, v: packageValue(o.recv, S.teams[S.user], true, { arriving: o.recv.filter(a => a.type === 'player').map(a => S.players[a.id]), leaving: [p.id] }) })).sort((a, b) => b.v - a.v).slice(0, 4);
    UI._shop = offers.map(x => x.o);
    UI.sheet(`<h3>Shopping ${esc(playerName(p, true))}</h3>${offers.length ? offers.map((x, i) => { const t = S.teams[x.o.partner]; return `<div class="toffer"><div class="row gap">${logoSVG(t, 30)}<b class="grow">${t.abbr} <span class="muted small">${MODE_TEXT[teamMode(t)]}</span></b></div>${x.o.recv.map(a => `<div>${UI.assetLine(a)}</div>`).join('')}<div class="row gap mt"><button class="btn primary grow" onclick="UI.takeShop(${i})">Take this deal</button><button class="btn grow" onclick="UI.closeSheet();UI.trade={partner:'${t.abbr}',send:UI._shop[${i}].send.slice(),recv:UI._shop[${i}].recv.slice(),result:null,counter:null};UI.tradeView='build';UI.go('market','trades')">Tweak it</button></div></div>`; }).join('') : '<p class="muted">Nobody is offering anything worthwhile right now. Try again after a few weeks, or put him on the trade block.</p>'}`);
  },
  takeShop(i) {
    const o = UI._shop && UI._shop[i]; if (!o) return; UI.closeSheet();
    const ev = evaluateTrade(o); if (!ev.ok) { UI.toast('That offer is gone.', 'bad'); return; }
    UI.confirm('Make this trade?', `You give ${o.send.map(assetLabel).join(', ')} for ${o.recv.map(assetLabel).join(', ')}. Trades are final.`, 'Make the trade', () => { executeTrade(o); UI.autosave(); UI.toast('Trade complete!'); UI.render(); UI.tradeFollowups(); });
  },
  tradeCurrentPick() {
    const pk = S.draft && S.draft.picks[S.draft.cur]; if (!pk) return; clearInterval(UI._draftTimer);
    UI.tradeReset(null); UI.trade.send = [{ type: 'pick', y: S.season, r: pk.round, orig: pk.orig || pk.team }]; UI.tradeView = 'build';
    UI.enterHub(); UI.go('market', 'trades'); UI.toast('Pick a partner. Head back to the Draft Room when you are done.');
  },
  protectSheet() {
    const X = S.expansion; if (!X) { UI.toast('No expansion draft is coming up.'); return; }
    const t = S.teams[S.user];
    // keep the user's own picks (even a partial list); only auto-fill the first time
    if (!X.exposed) X.exposed = autoExposed(t);
    X.exposed = X.exposed.filter(id => S.players[id] && S.players[id].teamId === S.user && !ST_POS.includes(S.players[id].pos));
    const names = X.teams.map(a => { const d = expansionIdentity(a); return d ? teamLabel(d) : a; }).join(' and ');
    const list = teamPlayers(t).filter(p => !ST_POS.includes(p.pos)).sort((a, b) => POS.indexOf(a.pos) - POS.indexOf(b.pos) || b.ovr - a.ovr);
    const n = X.exposed.length;
    UI.sheet(`<h3>Expansion draft</h3><p class="muted small">${esc(names)} will each take up to one player from you. Choose exactly ${EXPANSION.EXPOSE} players to leave unprotected. Everyone else is safe. Kickers and punters are always protected.</p>
      <p><b>${n} of ${EXPANSION.EXPOSE}</b> exposed${n < EXPANSION.EXPOSE ? ` <span class="muted small">· tap ${EXPANSION.EXPOSE - n} more to expose</span>` : ''}</p>
      <div class="list">${list.map(p => { const on = X.exposed.includes(p.id); return `<div class="prow ${on ? 'exposed' : ''}" onclick="UI.toggleExpose('${p.id}')"><span class="pos">${p.pos}</span><span class="grow"><b>${esc(playerName(p, true))}</b><div class="muted small">Age ${p.age} · ${fmtM(p.contract.salary)} × ${Math.max(1, p.contract.yearsLeft)}</div></span>${UI.ovrBadge(p.ovr)}<span class="tag ${on ? 'bad' : 'ok'}">${on ? 'EXPOSED' : 'safe'}</span></div>`; }).join('')}</div>
      <button class="btn primary big" onclick="UI.protectDone()">Done</button>`);
  },
  protectDone() {
    const X = S.expansion, n = X && X.exposed ? X.exposed.length : 0;
    if (!X || n >= EXPANSION.EXPOSE) { UI.closeSheet(); return; }
    UI.closeSheet();
    UI.confirm('Expose more players?', `You've only exposed ${n} of ${EXPANSION.EXPOSE}. If you leave it like this, your lowest-value other players fill the remaining ${EXPANSION.EXPOSE - n} spot${EXPANSION.EXPOSE - n > 1 ? 's' : ''}.`, 'Keep picking', () => UI.protectSheet());
  },
  toggleExpose(id) {
    const X = S.expansion; if (!X) return; const i = X.exposed.indexOf(id);
    if (i >= 0) X.exposed.splice(i, 1); else if (X.exposed.length < EXPANSION.EXPOSE) X.exposed.push(id); else { UI.toast(`Only ${EXPANSION.EXPOSE} can be exposed. Protect someone first.`, 'bad'); return; }
    UI.autosave(); UI.protectSheet();
  },
  toggleBlock(id) { const p = S.players[id]; p.onBlock = !p.onBlock;
    if (p.onBlock) MORALE.add(p, p.tradeReq ? 4 : -6, p.tradeReq ? 'Glad you listened to his trade request' : 'Put on the trade block'); else if (!p.tradeReq) MORALE.add(p, 3, 'Taken off the trade block');
    UI.autosave(); UI.toast(p.onBlock ? 'On the trade block. Teams will call.' : 'Off the trade block.'); UI.playerCard(id); },
});
