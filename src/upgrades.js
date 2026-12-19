/* =====================================================================
   COACHING CREDITS — earn them by playing, spend them to raise any
   rating on your own players (like Retro Bowl). Costs rise with the
   rating, double once a player is past his potential, and each player
   can gain at most CC.SEASON_CAP rating points per season.
   ===================================================================== */
const CC = {
  SEASON_CAP: 12, START: 15,
  bal() { return S.cc == null ? (S.cc = CC.START) : S.cc; },
  cost(p, k) {
    const r = p.ratings[k]; let c = Math.max(1, Math.ceil((r - 45) / 10));
    if (p.ovr >= p.potential) c *= 2;
    if (p.age >= 32) c += 1;
    return c;
  },
  left(p) { return CC.SEASON_CAP - (p.upThis || 0); },
  can(p, k) { return p.teamId === S.user && p.ratings[k] < 99 && CC.left(p) > 0 && CC.bal() >= CC.cost(p, k); },
  up(id, k) {
    const p = S.players[id]; if (!p || !CC.can(p, k)) return;
    const c = CC.cost(p, k), before = p.ovr;
    S.cc -= c; p.ratings[k]++; p.upThis = (p.upThis || 0) + 1;
    p.ovr = ovrOf(p.ratings, p.pos); if (p.ovr > p.potential) p.potential = p.ovr;
    AUDIO.init(); AUDIO.click(); vibrate(8);
    const pill = document.getElementById('ccPill'); if (pill) pill.textContent = S.cc;
    UI.autosave();
    // refresh the screen behind the card (roster OVRs, depth chart) so it is current when the card closes
    if (document.querySelector('.hub')) { const c = document.getElementById('content'), y = c ? c.scrollTop : 0; UI.render(); const c2 = document.getElementById('content'); if (c2) c2.scrollTop = y; }
    UI.playerCard(id);
    if (p.ovr > before) UI.toast(`${playerName(p, true)} is now ${p.ovr} OVR`);
  },
  // after each of your games (played or simmed)
  afterGame(won, isPlayoff, tds) {
    const n = 2 + (won ? 3 : 0) + (isPlayoff && won ? 4 : 0) + Math.min(3, tds || 0);
    S.cc = CC.bal() + n;
    return n;
  },
  // the +/cost control on a rating row of your player's card
  rowBtn(p, k) {
    if (p.teamId !== S.user) return '';
    if (p.ratings[k] >= 99) return '<span class="ccmax">MAX</span>';
    const c = CC.cost(p, k), ok = CC.can(p, k);
    return `<button class="ccup ${ok ? '' : 'off'}" ${ok ? '' : 'disabled'} onclick="event.stopPropagation();CC.up('${p.id}','${k}')">+<i>${c}</i></button>`;
  },
  header(p) {
    if (p.teamId !== S.user) return '';
    return `<div class="cchead"><b>${CC.bal()} CC</b><span>Coaching credits · tap + to raise a rating · ${CC.left(p)} upgrade${CC.left(p) === 1 ? '' : 's'} left for him this season${p.ovr >= p.potential ? ' · past his potential: double cost' : ''}</span></div>`;
  },
};

/* =====================================================================
   MANAGING (Suggestion #74) — spend coaching credits on the front office:
   extra salary cap room, team funds, scout points, and facility upgrades.
   Limits reset each league year (S.mgr.yr); cap room bought lasts until
   the season ends (t.capBonus is cleared when the cap grows).
   ===================================================================== */
const MGR = {
  CC_PER_M: 6,      // facility upgrades: 6 CC per $1M of their funds price
  ITEMS: {
    cap:  { name: 'Cap room',     max: 15, cost: n => 12 + 4 * n, desc: '+$1M salary cap for this season (up to +$15M)' },   // Suggestion #75: up to $15M a season
    cash: { name: 'Owner backing', max: 5, cost: n => 8 + 2 * n,  desc: '+$1M team funds' },
    sp:   { name: 'Scout budget',  max: 4, cost: n => 5 + n,      desc: '+15 scout points' },
  },
  st() {
    if (!S.mgr || S.mgr.yr !== S.season) S.mgr = { yr: S.season, cap: 0, cash: 0, sp: 0 };
    return S.mgr;
  },
  used(k) { return MGR.st()[k] || 0; },
  cost(k) { return MGR.ITEMS[k].cost(MGR.used(k)); },
  facCost(k, lvl) { return Math.ceil(CONFIG.FACILITIES[k].cost[lvl] * MGR.CC_PER_M); },
  why(k) {
    const t = S.teams[S.user], it = MGR.ITEMS[k];
    if (S.exhibition) return 'Not in exhibition games.';
    if (MGR.used(k) >= it.max) return `Limit reached for this season (${it.max}).`;
    if (k === 'sp' && t.sp >= CONFIG.SP_MAX) return `Scout points are full (${CONFIG.SP_MAX}).`;
    if (CC.bal() < MGR.cost(k)) return `Need ${MGR.cost(k)} CC.`;
    return '';
  },
  done(msg) {
    AUDIO.init(); AUDIO.click(); vibrate(8);
    UI.toast(msg); UI.autosave(); UI.render();
  },
  buy(k) {
    const t = S.teams[S.user], w = MGR.why(k);
    if (w) { UI.toast(w, 'bad'); return; }
    const c = MGR.cost(k); S.cc -= c; MGR.st()[k] = MGR.used(k) + 1;
    if (k === 'cap') { t.capBonus = m2((t.capBonus || 0) + 1); MGR.done(`Cap raised to ${fmtM(teamCap(t))} for this season (−${c} CC).`); }
    else if (k === 'cash') { ledger(t, 1, 'Owner backing (coaching credits)'); MGR.done(`+$1M team funds (−${c} CC).`); }
    else if (k === 'sp') { t.sp = Math.min(CONFIG.SP_MAX, t.sp + 15); MGR.done(`Scout points now ${t.sp} (−${c} CC).`); }
  },
  fac(k) {
    const t = S.teams[S.user], lvl = t.facilities[k], f = CONFIG.FACILITIES[k];
    if (lvl >= 3) { UI.toast('Already max level.', 'bad'); return; }
    const c = MGR.facCost(k, lvl);
    if (CC.bal() < c) { UI.toast(`Need ${c} CC (you have ${CC.bal()}).`, 'bad'); return; }
    S.cc -= c; t.facilities[k] = lvl + 1;
    MGR.done(`${f.name} upgraded to level ${lvl + 1} (−${c} CC).`);
  },
  panel(t) {
    const rows = Object.entries(MGR.ITEMS).map(([k, it]) => {
      const w = MGR.why(k), n = MGR.used(k), full = n >= it.max;
      return `<div class="mgr-row"><div class="grow"><b>${it.name}</b><div class="muted small">${it.desc} · ${n}/${it.max} this season</div></div>
        <button class="btn sm ${w ? '' : 'primary'}" ${full ? 'disabled' : ''} onclick="MGR.buy('${k}')">${full ? 'Done' : MGR.cost(k) + ' CC'}</button></div>`;
    }).join('');
    return `<div class="cchead"><b>${CC.bal()} CC</b><span>Coaching credits · spend them on players (open a card, tap +) or on the front office below</span></div>
      <div class="card mgr"><h3>Front office</h3>${rows}
      <p class="muted small">Cap now ${fmtM(teamCap(t))}${t.capBonus ? ` (incl. +${fmtM(t.capBonus)} bought)` : ''} · space ${fmtM(capSpace(t))}. Bought cap room (up to +$15M a season) ends when the season does: be under the normal cap by next season. Prices rise with each purchase.</p></div>`;
  },
};
