/* =====================================================================
   GM — you are the general manager. Your career follows you from team to
   team: a profile with career stats, GM ratings, tendencies drawn from how
   you run a franchise, a contract with the owner, and job offers from
   other teams after each season (accept one to change teams).
   Saved in S.gm; every field has a default so older saves just start a
   career from where they are.
   ===================================================================== */
const GM = {
  get() {
    if (!S) return null;
    if (!S.gm) S.gm = { name: '', since: S.season, team: S.user, startOvr: null, contract: 4, history: [], moves: [], offers: [], offerSeason: 0, fired: 0, c: {} };
    const g = S.gm;
    if (!g.history) g.history = [];
    if (!g.moves) g.moves = [];
    if (!g.offers) g.offers = [];
    if (!g.c) g.c = {};
    if (g.contract == null) g.contract = 4;
    if (g.fired == null) g.fired = 0;
    if (g.team !== S.user) { g.team = S.user; g.startOvr = null; }
    if (g.startOvr == null && S.teams[S.user]) g.startOvr = Math.round(teamRatings(S.teams[S.user]).overall);
    return g;
  },
  live() { return !!S && !S.exhibition && !!S.teams && !!S.teams[S.user]; },
  // count what you do: sign, resign, extend, release, trade, draft, hire
  note(kind, info) {
    if (!GM.live()) return;
    const g = GM.get(); g.c[kind] = (g.c[kind] || 0) + 1;
    if (info && info.asking > 0 && info.salary > 0) { g.c.negN = (g.c.negN || 0) + 1; g.c.negSum = Math.round(((g.c.negSum || 0) + (info.asking - info.salary) / info.asking) * 1000) / 1000; }
  },
  displayName() { const g = GM.get(); return g && g.name ? g.name : 'You'; },

  /* ---------- career numbers ---------- */
  career() {
    const g = GM.get(), H = g.history.slice();
    const t = S.teams[S.user];
    const cur = S.phase === 'REGULAR' || S.phase === 'PLAYOFFS' ? t.rec : null;   // the season being played counts too
    const w = H.reduce((s, h) => s + h.w, 0) + (cur ? cur.w : 0), l = H.reduce((s, h) => s + h.l, 0) + (cur ? cur.l : 0), ti = H.reduce((s, h) => s + (h.t || 0), 0) + (cur ? cur.t || 0 : 0);
    const teams = [...new Set(H.map(h => h.team).concat([S.user]))];
    return { seasons: H.length, w, l, t: ti, pct: w + l + ti ? (w + ti / 2) / (w + l + ti) : 0, playoffs: H.filter(h => h.po).length, titles: H.filter(h => h.champ).length, finals: H.filter(h => h.champ || h.final).length, teams, H };
  },
  ratings() {
    const g = GM.get(), C = GM.career(), t = S.teams[S.user];
    const games = C.w + C.l + C.t;
    // Winning: career win% (pulled toward .500 while the sample is small) plus playoff success
    const pct = games ? (C.pct * games + 0.5 * 8) / (games + 8) : 0.5;
    const winning = clamp(Math.round(20 + pct * 70 + C.titles * 6 + C.playoffs * 2), 15, 99);
    // Drafting: how good your draft picks turned out
    const picks = Object.values(S.players).filter(p => p.gmPick);
    const avg = picks.length ? picks.reduce((s, p) => s + p.ovr, 0) / picks.length : null;
    const drafting = avg == null ? 50 : clamp(Math.round(35 + (avg - 50) * 2), 15, 99);
    // Negotiating: how far under the asking price your signings came in
    const negN = g.c.negN || 0;
    const negotiating = negN ? clamp(Math.round(50 + (g.c.negSum / negN) * 300), 15, 99) : 50;
    // Finances: team funds now and at past season ends
    const cashes = C.H.map(h => h.cash).filter(x => x != null).concat([t.cash]);
    const cashAvg = cashes.reduce((s, x) => s + x, 0) / cashes.length;
    const finances = clamp(Math.round(55 + cashAvg * 1.5), 15, 99);
    // Team building: how much better the team is than when you took over
    const ovr = Math.round(teamRatings(t).overall);
    const building = clamp(Math.round(50 + (ovr - (g.startOvr == null ? ovr : g.startOvr)) * 4), 15, 99);
    const list = [['Winning', winning, 'Career record and playoff runs'], ['Drafting', drafting, picks.length ? `${picks.length} of your picks in the league, avg OVR ${Math.round(avg)}` : 'No draft picks of yours yet'],
      ['Negotiating', negotiating, negN ? `Deals average ${Math.round(g.c.negSum / negN * 100)}% under the asking price` : 'No contracts signed yet'],
      ['Finances', finances, `Team funds ${fmtM(t.cash)}`], ['Team building', building, `Team OVR ${ovr} (was ${g.startOvr == null ? ovr : g.startOvr} when you took over)`]];
    const overall = Math.round((winning * 2 + drafting + negotiating + finances + building) / 6);
    const rep = clamp(Math.round(overall * 0.7 + C.titles * 7 + C.finals * 2 + C.playoffs * 3 + Math.min(C.seasons, 10) - g.fired * 6 + 5), 1, 99);
    return { list, overall, rep };
  },
  tendencies() {
    const g = GM.get(), c = g.c, t = S.teams[S.user], seasons = Math.max(1, GM.career().seasons + (S.phase === 'REGULAR' || S.phase === 'PLAYOFFS' ? 1 : 0));
    const st = starterList(t), age = st.length ? st.reduce((s, p) => s + p.age, 0) / st.length : 26;
    const keep = (c.resign || 0) + (c.extend || 0), cut = c.release || 0, dr = c.draft || 0, fa = c.sign || 0;
    const T = [
      ['Builds through', 'the draft', 'free agency', dr + fa ? fa / (dr + fa) * 100 : 50, 'Builds through the draft', 'Builds through free agency'],
      ['Trading', 'stands pat', 'wheeler-dealer', Math.min(100, (c.trade || 0) / seasons * 34), 'Stands pat', 'Wheeler-dealer'],
      ['Roster', 'youth movement', 'veterans', clamp((age - 24) / 6 * 100, 0, 100), 'Youth movement', 'Veteran roster'],
      ['Own players', 'moves on', 'loyal', keep + cut ? keep / (keep + cut) * 100 : 50, 'Quick to cut ties', 'Loyal to his players'],
      ['Spending', 'frugal', 'spends to the cap', clamp((capHit(t) / leagueCap() - 0.75) / 0.25 * 100, 0, 100), 'Frugal', 'Spends to the cap']];
    const tags = T.filter(x => x[3] <= 30 || x[3] >= 70).map(x => x[3] >= 70 ? x[5] : x[4]);
    return { T, tags };
  },

  /* ---------- season end: record, contract, job offers (called from runOffseasonProcessing) ---------- */
  seasonEnd(report) {
    if (!GM.live()) return;
    const g = GM.get(), t = S.teams[S.user], P = S.playoffs;
    if (g.history.some(h => h.season === S.season)) return;
    g.history.push({ season: S.season, team: S.user, w: t.rec.w, l: t.rec.l, t: t.rec.t || 0, finish: report && report.finish || '', po: !!(P && P.seeds && P.seeds.includes(S.user)), champ: !!(P && P.champion === S.user), final: !!(P && P.runnerUp === S.user), cash: t.cash, owner: t.owner });
    if (g.history.length > 60) g.history.shift();
    g.contract = Math.max(0, (g.contract == null ? 4 : g.contract) - 1);
    g.offers = []; g.offerSeason = S.season; g.lastNews = '';
    if (S.fired) { g.fired++; g.firedWhy = 'cash'; }
    else if (g.contract <= 0) {   // contract is up: the owner decides
      if (t.owner < 25) { S.fired = true; g.fired++; g.firedWhy = 'contract'; }
      else { g.contract = t.owner >= 70 ? 5 : t.owner >= 45 ? 4 : 2; g.lastNews = `The owner of ${teamLabel(t)} gave you a new ${g.contract}-year contract.`; }
    }
    GM.makeOffers();
  },
  makeOffers() {
    const g = GM.get(), { rep } = GM.ratings(), order = standings(), n = order.length;
    const offers = [];
    order.forEach((t, i) => {
      if (t.abbr === S.user) return;
      const q = 1 - i / Math.max(1, n - 1);                 // 1 = best record, 0 = worst
      const vacancy = S.fired ? q < 0.5 && chance(0.6) : chance(q < 0.34 ? 0.3 : q < 0.67 ? 0.08 : 0.04);
      if (!vacancy) return;
      const need = 35 + q * 35 - (S.fired ? 12 : 0);
      if (rep + ri(-6, 6) < need) return;
      offers.push({ abbr: t.abbr, years: ri(3, 5), why: GM.why(t, q), w: t.rec.w, l: t.rec.l, t: t.rec.t || 0, ovr: Math.round(teamRatings(t).overall), cash: t.cash });
    });
    if (S.fired && !offers.length) { const w = order.slice().reverse().find(t => t.abbr !== S.user); if (w) offers.push({ abbr: w.abbr, years: 3, why: GM.why(w, 0), w: w.rec.w, l: w.rec.l, t: w.rec.t || 0, ovr: Math.round(teamRatings(w).overall), cash: w.cash }); }
    offers.sort((a, b) => b.ovr - a.ovr);
    g.offers = offers.slice(0, 3);
    for (const o of g.offers) addNews(`${cityLabel(S.teams[o.abbr])} ${o.why.news}`);
    g.offers.forEach(o => { o.why = o.why.text; });
  },
  why(t, q) {
    if (q < 0.34) return pick([{ news: 'fired their general manager after a rough season.', text: 'Fired their GM after a rough season. The owner wants a rebuild.' }, { news: 'are looking for a new general manager.', text: 'Cleaning house. The owner wants a new direction.' }]);
    if (q < 0.67) return { news: 'and their general manager parted ways.', text: 'Parted ways with their GM. The owner thinks they are a piece or two away.' };
    return pick([{ news: "general manager retired.", text: 'Their GM retired. A contender looking to stay on top.' }, { news: "general manager left for a front-office job elsewhere.", text: 'Their GM left. A winning team that needs a steady hand.' }]);
  },
  offersOpen() { const g = S && S.gm; return !!g && !S.exhibition && (S.phase === 'RESIGN' || S.fired) && g.offerSeason === S.season && g.offers && g.offers.length > 0; },
  // Inbox message after the offseason starts (called from UI.toOffseason)
  inbox() {
    const g = S.gm; if (!g || typeof INBOX === 'undefined') return;
    if (g.lastNews) INBOX.add({ key: `gmdeal-${S.season}`, cat: 'staff', title: 'Contract extended', text: g.lastNews, act: 'GM.open()', actLabel: 'GM profile' });
    if (GM.offersOpen() && !S.fired) INBOX.add({ key: `gmoffer-${S.season}`, cat: 'staff', level: 'warn', title: `${g.offers.length} team${g.offers.length > 1 ? 's want' : ' wants'} you as their GM`, text: g.offers.map(o => teamLabel(S.teams[o.abbr])).join(', ') + '. Offers are open until you go to the draft.', act: 'GM.open()', actLabel: 'See offers' });
  },

  /* ---------- changing teams ---------- */
  accept(abbr) {
    const g = GM.get(), o = g.offers.find(x => x.abbr === abbr); if (!o) { UI.toast('That offer is gone.', 'bad'); return; }
    const from = S.user, nt = S.teams[abbr], wasFired = !!S.fired;
    g.moves.push({ season: S.season, from, to: abbr, fired: wasFired });
    g.offers = []; g.contract = o.years;
    S.user = abbr; S.fired = false; S.tradeOffers = []; S.pendingResult = null;
    for (const p of Object.values(S.players)) p.scout = 0;           // your scouting reports stay with your old team
    nt.userDepth = false;
    if (wasFired) nt.cash = Math.max(nt.cash, 5);
    for (const p of teamPlayers(nt)) p.expiring = p.contract.yearsLeft <= 0;
    GM.get();                                                        // resets the team-building baseline
    addNews(`${cityLabel(nt)} named ${GM.displayName() === 'You' ? 'a new general manager' : GM.displayName() + ' general manager'}${wasFired ? '' : `, hiring away ${S.teams[from].abbr}'s GM`}.`);
    if (typeof INBOX !== 'undefined') INBOX.add({ key: `gmmove-${S.season}-${abbr}`, cat: 'staff', title: `Welcome to the ${teamNick(nt)}`, text: `You signed a ${o.years}-year deal as general manager of ${teamLabel(nt)}. Check the roster, re-sign who you want to keep and fill the coaching staff.`, act: "UI.go('roster')", actLabel: 'Roster', read: true });
    UI.closeSheet(); UI.tab = 'home'; UI.autosave(); UI.enterHub();
    UI.toast(`You're the new GM of the ${teamNick(nt)}!`);
  },
  confirmAccept(abbr) {
    const nt = S.teams[abbr];
    UI.confirm(`Take the ${esc(teamNick(nt))} job?`, `You leave ${esc(teamLabel(S.teams[S.user]))} for good. You take over ${esc(teamLabel(nt))}: their roster, cap, funds, draft picks and staff. Your scouting reports stay behind. Your GM record comes with you.`, 'Take the job', () => GM.accept(abbr));
  },
  rename() {
    const g = GM.get();
    UI.sheet(`<h3>Your name</h3><p class="muted small">Shown on your GM profile and in league news.</p><input id="gmName" class="input" maxlength="24" value="${esc(g.name || '')}" placeholder="General manager name"><button class="btn primary big" onclick="GM.saveName()">Save</button>`);
    setTimeout(() => { const i = $('#gmName'); if (i) i.focus(); }, 50);
  },
  saveName() { const v = ($('#gmName').value || '').replace(/[<>]/g, '').trim().slice(0, 24); GM.get().name = v; UI.autosave(); GM.open(); },

  /* ---------- UI ---------- */
  offerCards() {
    const g = GM.get();
    return g.offers.map(o => { const t = S.teams[o.abbr]; return `<div class="gmoffer"><div class="gmoffer-top">${logoSVG(t, 46)}<div class="gmoffer-info"><b>${esc(teamLabel(t))}</b>
      <div class="small muted">${o.w}-${o.l}${o.t ? '-' + o.t : ''} last season · OVR ${o.ovr} · funds ${fmtM(t.cash)} · ${o.years}-year deal</div><div class="small">${esc(o.why)}</div></div></div>
      <button class="btn primary gmtake" onclick="GM.confirmAccept('${o.abbr}')">Take the ${esc(teamNick(t))} job</button></div>`; }).join('');
  },
  open() {
    const g = GM.get(), t = S.teams[S.user], C = GM.career(), R = GM.ratings(), TD = GM.tendencies();
    const col = v => v >= 75 ? '#16A34A' : v >= 55 ? '#EAB308' : v >= 40 ? '#F97316' : '#EF4444';
    const rec = `${C.w}-${C.l}${C.t ? '-' + C.t : ''}`;
    const offers = GM.offersOpen() ? `<div class="card gmoffers"><h3>Job offers</h3><p class="small muted">Open until you go to the draft. Taking one moves you to that team now.</p>${GM.offerCards()}</div>` : '';
    UI.sheet(`<div class="gmhead">${logoSVG(t, 54)}<div class="grow"><div class="small muted">General manager · ${esc(teamLabel(t))}</div>
        <h3 class="gmname" onclick="GM.rename()">${esc(GM.displayName())} <span class="small muted">✎</span></h3>
        <div class="small muted">${g.contract > 0 ? `${g.contract} yr${g.contract > 1 ? 's' : ''} left on your contract` : 'Contract up after this season'} · owner ${t.owner}/100</div></div>
        <div class="gmovr"><b style="color:${col(R.overall)}">${R.overall}</b><span>GM OVR</span></div></div>
      ${offers}
      <div class="card"><div class="row between"><h3>Reputation</h3><b>${R.rep}/99</b></div>${UI.bar(R.rep, 99, col(R.rep))}
        <p class="small muted">Other teams look at this when their GM job opens after a season. Win, draft well, stay in the black and build up the roster to get noticed by better teams.</p></div>
      <div class="card"><h3>Ratings</h3>${R.list.map(([k, v, d]) => `<div class="gmrat"><div class="row between"><span>${k}</span><b>${v}</b></div>${UI.bar(v, 99, col(v))}<div class="small muted">${esc(d)}</div></div>`).join('')}</div>
      <div class="card"><h3>Tendencies</h3>${TD.tags.length ? `<div class="chips">${TD.tags.map(x => `<span class="chip trait">${esc(x)}</span>`).join('')}</div>` : ''}
        ${TD.T.map(([k, a, b, v]) => `<div class="gmtend"><div class="small muted">${k}</div><div class="gmslide"><span>${a}</span><i><em style="left:${clamp(v, 3, 97)}%"></em></i><span>${b}</span></div></div>`).join('')}
        <div class="small muted mt">Moves: ${g.c.sign || 0} free agents · ${g.c.draft || 0} draft picks · ${g.c.trade || 0} trades · ${(g.c.resign || 0) + (g.c.extend || 0)} re-signed · ${g.c.release || 0} released · ${g.c.hire || 0} coaches hired</div></div>
      <div class="card"><h3>Career</h3>
        <div class="grid4 gmstats"><div><b>${rec}</b><span>Record</span></div><div><b>${C.pct.toFixed(3).replace(/^0/, '')}</b><span>Win %</span></div><div><b>${C.playoffs}</b><span>Playoffs</span></div><div><b>${C.titles}</b><span>Cups</span></div></div>
        ${C.H.length ? `<div class="list">${C.H.slice().reverse().map(h => `<div class="lrow gmseason"><span class="muted">S${h.season}</span><b>${h.team}</b><span class="num">${h.w}-${h.l}${h.t ? '-' + h.t : ''}</span><span class="grow small">${h.champ ? '🏆 ' : ''}${esc(h.finish)}</span></div>`).join('')}</div>` : `<p class="small muted">Your first full season as GM${g.since > 1 ? ' (tracked since season ' + g.since + ')' : ''} goes here when it ends.</p>`}
        ${g.moves.length ? `<div class="small muted mt">${g.moves.map(m => `S${m.season}: ${m.from} → ${m.to}${m.fired ? ' (after being fired)' : ''}`).join(' · ')}</div>` : ''}
        <div class="small muted mt">Teams: ${C.teams.join(', ')}</div></div>`);
  },
  homeCard() {
    if (!GM.live()) return '';
    const R = GM.ratings(), open = GM.offersOpen();
    return `<div class="card gmcard${open ? ' hot' : ''}" onclick="GM.open()"><div class="gmovr sm"><b>${R.overall}</b><span>GM</span></div>
      <div class="grow"><b>${esc(GM.displayName() === 'You' ? 'Your GM profile' : GM.displayName())}</b><div class="small muted">Reputation ${R.rep} · ${GM.tendencies().tags.slice(0, 2).join(' · ') || 'ratings, tendencies, career'}</div></div>
      ${open ? `<span class="chip on">${S.gm.offers.length} job offer${S.gm.offers.length > 1 ? 's' : ''}</span>` : '<span class="muted">›</span>'}</div>`;
  },
};
