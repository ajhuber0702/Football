/* =====================================================================
   TRADES — an NFL-style trade engine
   - Trade window: opens with the new league year (re-signing period),
     runs through the draft, free agency, preseason and the first weeks of
     the season, and closes at the trade deadline. Closed from the deadline
     until the season ends.
   - Players move with their contracts. Bonuses already paid stay paid,
     so the new team takes on the salary only. Both teams must stay under the cap.
   - Draft picks: this year's and the next two drafts, rounds 1–3, valued
     with the Jimmy Johnson trade chart, adapted to an 8-team league.
     Future picks are discounted the way NFL front offices do.
   - CPU teams value assets on their situation: contenders pay for proven
     veterans, rebuilders want picks and young players, every team pays for
     need and discounts spares that wouldn't make its lineup. Packages of many
     small pieces are worth less than one star (roster-spot consolidation).
   ===================================================================== */
const TRADE = { get DEADLINE_WEEK() { return Math.round(seasonWeeks() / 2); }, YEARS_AHEAD: 2, MARGIN: 0.05, MAX_OFFERS: 3 };
const POS_VALUE = { QB: 2.0, DL: 1.15, CB: 1.0, WR: 1.0, OL: 0.95, LB: 0.8, S: 0.75, RB: 0.6, K: 0.16, P: 0.12 };
const PEAK_END = { QB: 32, RB: 27, WR: 29, OL: 30, DL: 29, LB: 29, CB: 28, S: 29, K: 35, P: 35 };
// Jimmy Johnson chart (NFL pick → points); our 8-team rounds are spread across a 32-team round
const JJ = [[1, 3000], [2, 2600], [3, 2200], [4, 1800], [5, 1700], [6, 1600], [8, 1400], [10, 1300], [12, 1200], [16, 1000], [20, 850], [24, 740], [28, 660], [32, 590],
  [36, 540], [40, 500], [44, 460], [48, 420], [52, 380], [56, 340], [60, 300], [64, 270], [72, 230], [80, 190], [88, 140], [96, 116], [104, 92]];
function jjValue(n) {
  if (n <= 1) return JJ[0][1];
  for (let i = 1; i < JJ.length; i++) if (n <= JJ[i][0]) { const [a, va] = JJ[i - 1], [b, vb] = JJ[i]; return Math.exp(Math.log(va) + (Math.log(vb) - Math.log(va)) * (n - a) / (b - a)); }
  return JJ[JJ.length - 1][1];
}
const pickNoToNfl = no => { const k = 32 / nTeams(); return (no - 1) * k + (k + 1) / 2; };

/* ---------- window, picks ---------- */
function tradeWindow() {
  if (!S) return { open: false, why: '' };
  if (S.phase === 'REGULAR' && S.week > TRADE.DEADLINE_WEEK) return { open: false, why: `The trade deadline passed after Week ${TRADE.DEADLINE_WEEK}. Trading reopens when the new league year starts (re-signing period).` };
  if (S.phase === 'PLAYOFFS' || S.phase === 'AWARDS') return { open: false, why: 'No trades until the new league year starts after the season.' };
  const note = S.phase === 'REGULAR' ? (S.week === TRADE.DEADLINE_WEEK ? 'Deadline week: last chance to deal before kickoff.' : `Trade deadline: before Week ${TRADE.DEADLINE_WEEK + 1}.`) : 'Trade window is open.';
  return { open: true, why: note };
}
function draftYear0() { return S.phase === 'FA' ? S.season + 1 : S.season; }
function pickKey(y, r, orig) { return y + '-' + r + '-' + orig; }
function pickOwner(y, r, orig) {
  if (S.phase === 'DRAFT' && S.draft && y === S.season) { const pk = S.draft.picks.find(x => x.round === r && (x.orig || x.team) === orig); if (pk) return pk.player ? null : pk.team; }
  return (S.pickOwn && S.pickOwn[pickKey(y, r, orig)]) || orig;
}
function setPickOwner(y, r, orig, owner) {
  S.pickOwn = S.pickOwn || {};
  S.pickOwn[pickKey(y, r, orig)] = owner;
  if (S.phase === 'DRAFT' && S.draft && y === S.season) { const pk = S.draft.picks.find(x => x.round === r && (x.orig || x.team) === orig); if (pk && !pk.player) { pk.orig = pk.orig || orig; pk.team = owner; } }
}
function teamPicks(abbr) {
  const out = [], y0 = draftYear0();
  for (let y = y0; y <= y0 + TRADE.YEARS_AHEAD; y++) for (let r = 1; r <= CONFIG.DRAFT_ROUNDS; r++) for (const orig of Object.keys(S.teams)) if (pickOwner(y, r, orig) === abbr) out.push({ type: 'pick', y, r, orig });
  return out;
}
// Where a team's pick is likely to land inside its round (1 = first)
function projectedSlot(orig, y) {
  if (S.phase === 'DRAFT' && S.draft && y === S.season) { const pk = S.draft.picks.find(x => (x.orig || x.team) === orig); if (pk) return ((pk.no - 1) % nTeams()) + 1; }
  const mid = (nTeams() + 1) / 2;
  if (y !== draftYear0() || S.phase === 'FA' || S.phase === 'PRESEASON') return mid;
  const teams = Object.values(S.teams), games = Math.max(0, ...teams.map(t => t.rec.w + t.rec.l + t.rec.t));
  const score = t => { const r = teamRatings(t).overall; const wp = games ? winPct(t) : 0.5; const w = Math.min(1, games / 8); return (1 - w) * (r - 70) / 20 + w * (wp - 0.5) * 2; };
  const order = teams.slice().sort((a, b) => score(a) - score(b)).map(t => t.abbr);
  const slot = order.indexOf(orig) + 1;
  const sure = Math.min(1, games / seasonWeeks());
  return mid + (slot - mid) * (0.35 + 0.65 * sure);
}
function pickLabel(pk) { return `S${pk.y} Rd ${pk.r} (${pk.orig})`; }
function pickProjText(pk) { const s = projectedSlot(pk.orig, pk.y), no = Math.round((pk.r - 1) * nTeams() + s); return pk.y > draftYear0() ? `future · ~mid-round` : (S.phase === 'DRAFT' ? `pick #${no}` : `projected #${no}`); }

/* ---------- team situation ---------- */
let MODE_CACHE = { key: '', map: {} };
function teamMode(t) {
  const key = [S.season, S.phase, S.week, S.faDay, (S.trades || []).length, nTeams()].join('|');
  if (MODE_CACHE.key !== key) MODE_CACHE = { key, map: {} };
  if (MODE_CACHE.map[t.abbr]) return MODE_CACHE.map[t.abbr];
  return (MODE_CACHE.map[t.abbr] = teamModeRaw(t));
}
function teamModeRaw(t) {
  const all = Object.values(S.teams).map(x => [x.abbr, teamRatings(x).overall + (x.rec.w - x.rec.l) * 1.2]).sort((a, b) => b[1] - a[1]);
  const rank = all.findIndex(a => a[0] === t.abbr);
  const k = Math.max(1, Math.round(all.length * 0.375)); return rank < k ? 'contend' : rank >= all.length - k ? 'rebuild' : 'middle';
}
const MODE_TEXT = { contend: 'contending', rebuild: 'rebuilding', middle: 'in the middle' };
function posDepth(t, pos, without = [], adding = []) {
  return teamPlayers(t).filter(p => p.pos === pos && !without.includes(p.id)).concat(adding.filter(p => p.pos === pos)).sort((a, b) => b.ovr - a.ovr);
}
function isFranchiseQB(p, t) { return p.pos === 'QB' && p.age <= 31 && p.ovr >= 80 && posDepth(t, 'QB')[0] === p; }

/* ---------- valuation ---------- */
function growthFactor(age) { return age <= 22 ? 0.65 : age <= 23 ? 0.55 : age <= 25 ? 0.35 : age <= 27 ? 0.12 : 0; }
function basePlayerValue(p) {
  const eff = p.ovr + Math.max(0, p.potential - p.ovr) * growthFactor(p.age);
  const q = clamp((eff - 50) / 45, 0, 1.15);
  let v = 1500 * Math.pow(q, 2.4) * (POS_VALUE[p.pos] || 0.8);
  const peak = PEAK_END[p.pos] || 29;
  v *= p.age <= 24 ? 1.1 : p.age <= peak - 2 ? 1.0 : p.age <= peak ? 0.85 : 0.85 * Math.pow(0.72, p.age - peak);
  // contract: cheap control is worth more; overpaid deals drag value down
  const mv = marketValue(p), sal = p.contract.salary, yrs = Math.max(1, p.contract.yearsLeft || 1);
  const surplus = (mv - sal) / Math.max(1, mv);
  v *= clamp(1 + 0.32 * surplus * Math.min(yrs, 3) / 2, 0.5, 1.45);
  if (p.injury > 0) v *= p.injury > 3 ? 0.6 : 0.88;
  return Math.max(5, v);
}
// How much team t values player p. receiving: it would join t; otherwise t would lose him.
function playerValueFor(p, t, receiving, ctx = {}) {
  let v = basePlayerValue(p);
  if (p.tradeReq && !receiving) v *= 0.85;   // a player who asked out is worth less to the team stuck with him
  const mode = teamMode(t), rental = (p.contract.yearsLeft || 0) <= 1 && !p.contract.next;
  if (mode === 'contend') { if (p.age >= 28) v *= 1.12; if (rental) v *= 1.0; }
  if (mode === 'rebuild') { if (p.age >= 29) v *= 0.55; else if (p.age <= 25) v *= 1.15; if (rental) v *= 0.7; }
  if (mode === 'middle' && rental) v *= 0.88;
  const need = CONFIG.STARTERS[p.pos];
  if (receiving) {
    const depth = posDepth(t, p.pos, ctx.leaving || [], ctx.arriving || []);
    const rank = depth.indexOf(p);
    if (rank >= 0 && rank < need) {
      const replaced = posDepth(t, p.pos, ctx.leaving || [])[need - 1];
      const upgrade = replaced ? p.ovr - replaced.ovr : 15;
      v *= upgrade >= 8 ? 1.3 : upgrade >= 3 ? 1.15 : 1.0;
    } else if (rank >= CONFIG.ROSTER_REQ[p.pos]) v *= ST_POS.includes(p.pos) ? 0.1 : 0.45;   // a spare they don't need
  } else {
    const depth = posDepth(t, p.pos), rank = depth.indexOf(p);
    if (rank >= 0 && rank < need) { const next = depth[need]; const drop = next ? p.ovr - next.ovr : 20; if (drop >= 8) v *= 1.15 + Math.min(0.25, (drop - 8) / 40); }
  }
  return v;
}
function pickValueFor(pk, t) {
  const slot = projectedSlot(pk.orig, pk.y), no = (pk.r - 1) * nTeams() + slot;
  let v = jjValue(pickNoToNfl(no));
  const ahead = pk.y - draftYear0(); v *= ahead <= 0 ? 1 : ahead === 1 ? 0.8 : 0.68;
  const mode = teamMode(t); if (mode === 'rebuild') v *= 1.2; else if (mode === 'contend') v *= 0.85;
  return v;
}
function assetPlayer(a) { return a.type === 'player' ? S.players[a.id] : null; }
function packageValue(assets, t, receiving, ctx) {
  const vals = assets.map(a => a.type === 'pick' ? { v: pickValueFor(a, t), pick: true } : { v: playerValueFor(S.players[a.id], t, receiving, ctx), pick: false });
  if (!receiving) return vals.reduce((s, x) => s + x.v, 0);
  // roster-spot consolidation: extra bodies coming in are worth less than the headline player
  const players = vals.filter(x => !x.pick).sort((a, b) => b.v - a.v), picks = vals.filter(x => x.pick);
  return players.reduce((s, x, i) => s + x.v * Math.pow(0.78, i), 0) + picks.reduce((s, x) => s + x.v, 0);
}
function assetLabel(a) { if (a.type === 'pick') return pickLabel(a); const p = S.players[a.id]; return `${p.pos} ${playerName(p, true)}`; }

/* ---------- checks ---------- */
// offer: { partner, send: [assets the user gives], recv: [assets the user gets] }
function tradeImpact(offer, A = S.user, B = offer.partner) {
  const ta = S.teams[A], tb = S.teams[B];
  const salOut = list => list.filter(a => a.type === 'player').reduce((s, a) => s + S.players[a.id].contract.salary, 0);
  const nOut = list => list.filter(a => a.type === 'player').length;
  const capA = m2(capHit(ta) - salOut(offer.send) + salOut(offer.recv)), capB = m2(capHit(tb) - salOut(offer.recv) + salOut(offer.send));
  return { capA, capB, spaceA: m2(teamCap(ta) - capA), spaceB: m2(teamCap(tb) - capB), rosterA: ta.roster.length - nOut(offer.send) + nOut(offer.recv), rosterB: tb.roster.length - nOut(offer.recv) + nOut(offer.send) };
}
function validateOffer(offer, A = S.user) {
  const w = tradeWindow(); if (!w.open) return w.why;
  const B = offer.partner; if (!B || B === A) return 'Pick a trade partner.';
  if (!offer.send.length && !offer.recv.length) return 'Add players or picks to the trade.';
  if (!offer.send.length || !offer.recv.length) return 'Both teams have to send something.';
  for (const a of offer.send) if (a.type === 'player' ? S.players[a.id].teamId !== A : pickOwner(a.y, a.r, a.orig) !== A) return assetLabel(a) + ' is no longer yours to trade.';
  for (const a of offer.recv) if (a.type === 'player' ? S.players[a.id].teamId !== B : pickOwner(a.y, a.r, a.orig) !== B) return assetLabel(a) + ` no longer belongs to ${B}.`;
  const imp = tradeImpact(offer, A, B);
  if (imp.spaceA < 0) return `This puts ${A === S.user ? 'you' : A} ${fmtM(-imp.spaceA)} over the salary cap.`;
  if (imp.spaceB < 0) return `This puts ${B} ${fmtM(-imp.spaceB)} over the salary cap.`;
  if (imp.rosterB > CONFIG.ROSTER_MAX + 2) return `${B} can't fit that many players (${imp.rosterB} of ${CONFIG.ROSTER_MAX}).`;
  return null;
}

/* ---------- the CPU's decision ---------- */
function evaluateTrade(offer, A = S.user) {
  const B = offer.partner, tb = S.teams[B];
  const bad = validateOffer(offer, A); if (bad) return { ok: false, hard: true, reason: bad, meter: 0 };
  const arriving = offer.send.filter(a => a.type === 'player').map(a => S.players[a.id]), leaving = offer.recv.filter(a => a.type === 'player').map(a => a.id);
  const ctx = { arriving, leaving };
  const gain = packageValue(offer.send, tb, true, ctx), loss = packageValue(offer.recv, tb, false, ctx);
  const mode = teamMode(tb);
  // franchise quarterbacks are off the table unless it's overwhelming
  const fqb = offer.recv.map(assetPlayer).find(p => p && isFranchiseQB(p, tb));
  const qbBack = arriving.some(p => p.pos === 'QB' && p.ovr >= (fqb ? fqb.ovr - 4 : 99));
  let margin = TRADE.MARGIN + (fqb && !qbBack ? 0.6 : 0);
  // a team won't leave itself without anyone at a position it needs to field
  for (const pos of POS) {
    const have = teamPlayers(tb).filter(p => p.pos === pos && !leaving.includes(p.id)).length + arriving.filter(p => p.pos === pos).length;
    if (have < CONFIG.STARTERS[pos] && ST_POS.includes(pos)) margin += 0.15;
  }
  const need = loss * (1 + margin), ratio = need > 0 ? gain / need : 9;
  const res = { ok: ratio >= 1, ratio, gain, loss, need, mode, meter: clamp(ratio, 0, 1.3) };
  if (res.ok) { res.reason = ratio > 1.35 ? `${B} jumps at it.` : `${B} accepts.`; return res; }
  if (fqb && !qbBack && ratio < 1) res.reason = `${playerName(fqb, true)} is their franchise quarterback. They'd need a haul to move him.`;
  else if (mode === 'rebuild' && arriving.some(p => p.age >= 29) && !offer.send.some(a => a.type === 'pick')) res.reason = `${B} is rebuilding. They want draft picks and young players, not veterans.`;
  else if (mode === 'contend' && offer.recv.some(a => a.type === 'player' && starterList(tb).some(s => s.id === a.id)) && !arriving.some(p => p.ovr >= 70)) res.reason = `${B} is contending. They won't give up a starter for backups and future help.`;
  else if (arriving.length >= 3 && offer.recv.length === 1) res.reason = `Quantity over quality: ${B} doesn't have roster spots for that many players. They want fewer, better pieces.`;
  else res.reason = ratio >= 0.85 ? `Close. ${B} wants a little more.` : ratio >= 0.6 ? `Not enough. ${B} is looking for quite a bit more.` : `${B} hangs up. That's not close.`;
  return res;
}
// Pieces team `owner` can put in a deal, valued by `judge`
function tradeableAssets(owner, exclude) {
  const ex = new Set((exclude || []).map(a => a.type === 'pick' ? pickKey(a.y, a.r, a.orig) : a.id));
  const ps = teamPlayers(S.teams[owner]).filter(p => !ex.has(p.id)).map(p => ({ type: 'player', id: p.id }));
  const pk = teamPicks(owner).filter(a => !ex.has(pickKey(a.y, a.r, a.orig)));
  return ps.concat(pk);
}
// Add from the user's side until the CPU would say yes (fewest, closest-fitting pieces). Returns a new offer or null.
function balanceOffer(offer, A = S.user, maxAdds = 3) {
  const tb = S.teams[offer.partner]; let cur = { partner: offer.partner, send: offer.send.slice(), recv: offer.recv.slice() };
  for (let n = 0; n <= maxAdds; n++) {
    const empty = !cur.send.length;
    const ev = empty ? { ok: false, gain: 0, need: packageValue(cur.recv, S.teams[cur.partner], false) * (1 + TRADE.MARGIN) } : evaluateTrade(cur, A);
    if (ev.ok) return n ? cur : null;
    if (ev.hard && !/over the salary cap|can't fit/.test(ev.reason)) return null;
    const gap = ev.need - ev.gain;
    const protect = new Set(starterList(S.teams[A]).filter(p => isFranchiseQB(p, S.teams[A])).map(p => p.id));
    const cands = tradeableAssets(A, cur.send.concat(cur.recv)).filter(a => !(a.type === 'player' && protect.has(a.id)))
      .map(a => { const tryOffer = { partner: cur.partner, send: cur.send.concat([a]), recv: cur.recv }; const e = evaluateTrade(tryOffer, A); return { a, add: e.gain - ev.gain, e }; })
      .filter(x => x.add > 0 && !x.e.hard);
    if (!cands.length) return null;
    // prefer the smallest single piece that closes the gap; otherwise the biggest piece and keep going
    const closers = cands.filter(x => x.e.ok).sort((a, b) => a.add - b.add);
    const pickIt = closers[0] || cands.sort((a, b) => b.add - a.add)[0];
    if (!closers.length && pickIt.add < gap * 0.12) return null;
    cur.send.push(pickIt.a);
  }
  return evaluateTrade(cur, A).ok ? cur : null;
}
// The CPU builds an offer for one of the user's players (used for "shop him" and incoming offers)
function cpuOfferFor(team, p) {
  const t = S.teams[team], user = S.teams[p.teamId]; if (!t || !user) return null;
  const want = playerValueFor(p, t, true, { arriving: [p], leaving: [] });
  if (want < 40) return null;
  // what the user's side will think is fair: roughly the player's value to the user
  const target = playerValueFor(p, user, false) * rf(0.92, 1.08);
  const pool = tradeableAssets(team).map(a => ({ a, v: a.type === 'pick' ? pickValueFor(a, t) : playerValueFor(S.players[a.id], t, false), mine: a.type === 'pick' ? pickValueFor(a, user) : playerValueFor(S.players[a.id], user, true, { arriving: [S.players[a.id]], leaving: [p.id] }) }))
    .filter(x => x.a.type === 'pick' || !starterList(t).some(s => s.id === x.a.id) || S.players[x.a.id].pos !== p.pos)
    .filter(x => x.v < want * 0.95);
  const send = []; let given = 0, theirCost = 0;
  for (const x of pool.sort((a, b) => b.mine - a.mine)) {
    if (given >= target) break;
    if (theirCost + x.v > want / (1 + TRADE.MARGIN)) continue;
    if (given + x.mine > target * 1.35 && given > 0) continue;
    send.push(x.a); given += x.mine; theirCost += x.v;
    if (send.length >= 3) break;
  }
  if (!send.length || given < target * 0.75) return null;
  const offer = { partner: team, send: [{ type: 'player', id: p.id }], recv: send };
  return evaluateTrade(offer).ok && !validateOffer(offer) ? offer : null;
}

/* ---------- making it happen ---------- */
function executeTrade(offer, A = S.user) {
  const B = offer.partner, ta = S.teams[A], tb = S.teams[B];
  const move = (a, to) => {
    if (a.type === 'pick') { setPickOwner(a.y, a.r, a.orig, to.abbr); return; }
    const p = S.players[a.id], from = S.teams[p.teamId];
    from.roster = from.roster.filter(x => x !== p.id);
    for (const k in from.depth) from.depth[k] = (from.depth[k] || []).filter(x => x !== p.id);
    if (from.returners) for (const k in from.returners) if (from.returners[k] === p.id) from.returners[k] = null;
    p.teamId = to.abbr; to.roster.push(p.id); assignJersey(to, p); p.onBlock = false;
    p.morale = clamp(p.morale + (teamMode(to) === 'contend' ? 6 : -4) + ri(-4, 4) + (p.tradeReq ? 15 : 0), 20, 100); p.tradeReq = 0; p.lowWeeks = 0; p.moodLog = []; p.onBlock = false;
    MORALE.note(p, 0.001, 'Traded here');
    p.acquired = { season: S.season, from: from.abbr, how: 'trade' };
  };
  offer.send.forEach(a => move(a, tb)); offer.recv.forEach(a => move(a, ta));
  refreshDepth(ta); refreshDepth(tb);
  for (const t of [ta, tb]) if (t.abbr !== S.user) cpuManage(t, false);
  const rec = { season: S.season, phase: S.phase, week: S.week, a: A, b: B, aGets: offer.recv.map(assetLabel), bGets: offer.send.map(assetLabel) };
  if ((A === S.user || B === S.user) && typeof GM !== 'undefined') GM.note('trade');
  S.trades = S.trades || []; S.trades.unshift(rec); if (S.trades.length > 60) S.trades.length = 60;
  S.tradeOffers = (S.tradeOffers || []).filter(o => !o.send.concat(o.recv).some(a => offer.send.concat(offer.recv).some(b => sameAsset(a, b))));
  addNews(`TRADE: ${ta.abbr} gets ${rec.aGets.join(', ')}; ${tb.abbr} gets ${rec.bGets.join(', ')}.`);
  return rec;
}
function sameAsset(a, b) { return a.type === b.type && (a.type === 'player' ? a.id === b.id : a.y === b.y && a.r === b.r && a.orig === b.orig); }

/* ---------- the league moves on its own ---------- */
function tradeTick() {
  const w = tradeWindow(); if (!w.open) { S.tradeOffers = []; return; }
  const now = timeKey();
  S.tradeOffers = (S.tradeOffers || []).filter(o => o.expires >= now && !validateOffer(o));
  // incoming offers for your players (more likely for players on your trade block)
  const user = S.teams[S.user];
  const closingSoon = S.phase === 'REGULAR' && S.week >= TRADE.DEADLINE_WEEK;
  if (!closingSoon && S.tradeOffers.length < TRADE.MAX_OFFERS && chance(0.45)) {
    const mine = teamPlayers(user).filter(p => !ST_POS.includes(p.pos));
    const blk = mine.filter(p => p.onBlock);
    const pool = blk.length && chance(0.75) ? blk : mine.filter(p => p.ovr >= 66);
    for (let tries = 0; tries < 6 && pool.length; tries++) {
      const p = pick(pool), team = pick(Object.keys(S.teams).filter(a => a !== S.user));
      if (S.tradeOffers.some(o => o.send.some(a => a.id === p.id))) continue;
      const o = cpuOfferFor(team, p);
      if (o) { S.tradeOffers.push(Object.assign(o, { id: 'T' + now + '-' + ri(100, 999), expires: now + 1, from: team })); break; }
    }
  }
  // CPU-to-CPU: contenders buy veterans from rebuilders for picks
  if (chance(0.5)) {
    const teams = Object.values(S.teams).filter(t => t.abbr !== S.user);
    const buyers = teams.filter(t => teamMode(t) !== 'rebuild'), sellers = teams.filter(t => teamMode(t) === 'rebuild');
    for (let tries = 0; tries < 4 && buyers.length && sellers.length; tries++) {
      const buy = pick(buyers), sell = pick(sellers);
      const vets = teamPlayers(sell).filter(p => p.age >= 26 && p.ovr >= 64 && !ST_POS.includes(p.pos) && !isFranchiseQB(p, sell) && !(p.acquired && p.acquired.season === S.season))
        .filter(p => { const d = posDepth(buy, p.pos)[CONFIG.STARTERS[p.pos] - 1]; return !d || p.ovr >= d.ovr + 2; });
      if (!vets.length) continue;
      const p = pick(vets), want = playerValueFor(p, sell, false) * (1 + TRADE.MARGIN);
      const picks = teamPicks(buy.abbr).map(a => ({ a, v: pickValueFor(a, sell) })).sort((a, b) => a.v - b.v);
      const send = []; let tot = 0;
      for (const x of picks) { if (tot >= want) break; if (x.v + tot > want * 1.5 && send.length) continue; send.push(x.a); tot += x.v; if (send.length >= 3) break; }
      const offer = { partner: sell.abbr, send, recv: [{ type: 'player', id: p.id }] };
      if (tot < want || !evaluateTrade(offer, buy.abbr).ok) continue;
      if (packageValue(send, buy, false) > playerValueFor(p, buy, true, { arriving: [p], leaving: [] }) * 1.15 + 60) continue;
      executeTrade(offer, buy.abbr); break;
    }
  }
}
function acceptIncoming(id) {
  const o = (S.tradeOffers || []).find(x => x.id === id); if (!o) return { ok: false, reason: 'That offer has expired.' };
  const bad = validateOffer(o); if (bad) { S.tradeOffers = S.tradeOffers.filter(x => x.id !== id); return { ok: false, reason: bad }; }
  S.tradeOffers = S.tradeOffers.filter(x => x.id !== id);
  return { ok: true, rec: executeTrade(o) };
}
function declineIncoming(id) { S.tradeOffers = (S.tradeOffers || []).filter(x => x.id !== id); }
// Front office popups: new offers and the deadline
function tradeAlerts(add) {
  const w = tradeWindow();
  for (const o of w.open ? S.tradeOffers || [] : []) {
    const t = S.teams[o.from];
    add('toffer-' + o.id, 'info', `Trade offer from ${teamLabel(t)}`, `They want ${o.send.map(assetLabel).join(', ')} and would send ${o.recv.map(assetLabel).join(', ')}.`, { label: 'Review offer', go: `UI.go('market','trades')` });
  }
  if (S.phase === 'REGULAR' && S.week === TRADE.DEADLINE_WEEK) add('deadline-' + S.season, 'warn', 'Trade deadline this week', `Deals have to be done before Week ${TRADE.DEADLINE_WEEK + 1} kicks off. After that, rosters are set until the offseason.`, { label: 'Trade center', go: `UI.go('market','trades')` });
}
