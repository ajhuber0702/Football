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
