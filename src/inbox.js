/* =====================================================================
   INBOX — every front-office message is kept here: alerts, trade offers,
   your game results, free agency moves, the season review. Saved with the
   franchise. Pop-ups can be turned off so messages just collect here.
   ===================================================================== */
const INBOX = {
  MAX: 200,
  CATS: [['all', 'All'], ['unread', 'Unread'], ['contracts', 'Contracts'], ['roster', 'Roster'], ['staff', 'Staff'], ['money', 'Money'], ['trades', 'Trades'], ['games', 'Games'], ['league', 'League']],
  ICON: { contracts: '✍️', roster: '🩹', staff: '🧢', money: '💰', trades: '🔁', games: '🏈', league: '📰', scouting: '🔍' },
  cat(key) {
    const k = key || '';
    if (/^(exp-\d|resign|mood)/.test(k)) return 'contracts';
    if (/^(inj|back|hole|big)/.test(k)) return 'roster';
    if (/^vac/.test(k)) return 'staff';
    if (/^(cap|cash|proj|floor|owner)/.test(k)) return 'money';
    if (/^(toffer|deadline)/.test(k)) return 'trades';
    if (/^game/.test(k)) return 'games';
    if (/^sp-/.test(k)) return 'scouting';
    return 'league';
  },
  when() {
    return S.phase === 'REGULAR' ? `S${S.season} · Week ${S.week}` : S.phase === 'PLAYOFFS' ? `S${S.season} · Playoffs` : `S${S.season} · ${{ PRESEASON: 'Preseason', RESIGN: 'Re-signing', DRAFT: 'Draft', FA: 'Free agency day ' + S.faDay, AWARDS: 'Awards' }[S.phase] || S.phase}`;
  },
  list() {
    if (!S.inbox) {   // older saves: bring the old alert log over
      S.inbox = (S.alertLog || []).map((a, i) => ({ id: 'old' + i, key: '', cat: 'league', level: a.level, title: a.title, text: a.text, when: `S${a.season} · ${a.phase === 'REGULAR' ? 'Week ' + a.week : a.phase}`, read: true }));
    }
    return S.inbox;
  },
  add(m) {
    const L = INBOX.list();
    if (m.key && L.some(x => x.key === m.key)) return;
    L.unshift(Object.assign({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), when: INBOX.when(), read: false, level: 'info' }, m, { cat: m.cat || INBOX.cat(m.key) }));
    if (L.length > INBOX.MAX) { const firstRead = L.map(x => x.read).lastIndexOf(true); L.splice(firstRead >= 0 ? firstRead : L.length - 1, 1); }
  },
  unread() { return S && S.inbox ? S.inbox.filter(x => !x.read).length : 0; },
  popups() { try { return localStorage.getItem('cgl_popups') !== 'off'; } catch (e) { return true; } },
  // your game results (played or simmed) become messages
  gameResults() {
    const V = S.vetDrop;
    if (V && V.ids.every(id => S.players[id])) { const ps = V.ids.map(id => S.players[id]).filter(p => !p.teamId); if (ps.length) INBOX.add({ key: `vets-${S.season}-${V.week}`, cat: 'league', level: 'info', title: `Veterans on the market`, text: `${ps.map(p => `${p.pos} ${playerName(p, true)} (${p.ovr} OVR)`).join(' and ')} ${ps.length > 1 ? 'were' : 'was'} just released and can sign with anyone.`, act: "UI.go('market','fa')", actLabel: 'Free agents' }); }
    if (S.cc != null) INBOX.add({ key: 'cc-intro', cat: 'roster', level: 'info', title: 'Coaching credits', text: `You earn credits every game (more for wins, TDs and playoff wins). Spend them on any of your players: open his card and tap + next to a rating. You have ${S.cc} CC.`, act: "UI.go('roster')", actLabel: 'Roster' });
    const mine = (S.results || []).filter(r => (r.home === S.user || r.away === S.user) && r.season === S.season);
    for (const r of mine.slice(-3)) {
      const home = r.home === S.user, us = home ? r.hs : r.as, them = home ? r.as : r.hs, opp = S.teams[home ? r.away : r.home];
      if (!opp) continue;
      const res = us > them ? 'W' : us < them ? 'L' : 'T', t = S.teams[S.user];
      INBOX.add({ key: `game-${r.season}-${r.week}-${r.home}`, cat: 'games', level: res === 'L' ? 'warn' : 'info',
        title: `${r.week > seasonWeeks() ? 'Playoffs' : 'Week ' + r.week}: ${res} ${us}–${them} ${home ? 'vs' : '@'} ${cityLabel(opp)}`,
        text: INBOX.gameText(r), act: "UI.go('league','standings')", actLabel: 'Standings',
        when: `S${r.season} · ${r.week > seasonWeeks() ? 'Playoffs' : 'Week ' + r.week}`, read: true });   // you just saw this game, so it's filed as read
    }
  },
  ccFor(r) { const g = (S.schedule[r.week - 1] || []).find(x => x.home === r.home && x.away === r.away); return g && r.season === S.season ? g.cc || 0 : 0; },
  // "Port Calder move to 2-0." — the record right after that game, not today's record
  gameText(r) {
    const t = S.teams[S.user], sw = seasonWeeks(), mineR = x => (x.home === S.user || x.away === S.user) && x.season === r.season;
    const res = x => { const h = x.home === S.user, us = h ? x.hs : x.as, th = h ? x.as : x.hs; return us > th ? 'w' : us < th ? 'l' : 't'; };
    const me = res(r);
    if (r.week > sw) return me === 'w' ? `Playoff win — ${t.city} move on.` : me === 'l' ? `Playoff loss — ${t.city}'s season is over.` : 'Playoff game tied.';
    const rec = { w: 0, l: 0, t: 0 };
    for (const x of S.results || []) if (mineR(x) && x.week <= r.week && x.week <= sw) rec[res(x)]++;
    const str = `${rec.w}–${rec.l}${rec.t ? '–' + rec.t : ''}`;
    const cc = INBOX.ccFor(r);
    return `${t.city} ${me === 'w' ? 'improve to' : me === 'l' ? 'fall to' : 'move to'} ${str}.${cc ? ` +${cc} coaching credits.` : ''}`;
  },
  // older saves stored the wrong record in game messages: rewrite them from the results
  fixGameTexts() {
    for (const m of INBOX.list()) {
      const k = /^game-(\d+)-(\d+)-(.+)$/.exec(m.key || ''); if (!k) continue;
      const r = (S.results || []).find(x => x.season === +k[1] && x.week === +k[2] && String(x.home) === k[3]);
      if (r) m.text = INBOX.gameText(r);
    }
  },
  // the inbox screen
  open(cat) {
    INBOX.fixGameTexts();
    INBOX.cur = cat || INBOX.cur || 'all';
    const L = INBOX.list(), c = INBOX.cur;
    const shown = L.filter(m => c === 'all' ? true : c === 'unread' ? !m.read : m.cat === c);
    const counts = {}; for (const m of L) if (!m.read) counts[m.cat] = (counts[m.cat] || 0) + 1;
    const lvl = { critical: '!', warn: '⚠', info: 'i' };
    UI.sheet(`<div class="inboxhead"><h3>Inbox</h3><span class="small muted">${INBOX.unread()} unread · ${L.length} kept</span></div>
      <div class="inboxcats">${INBOX.CATS.map(([k, l]) => { const n = k === 'all' ? 0 : k === 'unread' ? INBOX.unread() : counts[k] || 0; return `<button class="chip ${c === k ? 'on' : ''}" onclick="INBOX.open('${k}')">${l}${n ? ` <i class="ibn">${n}</i>` : ''}</button>`; }).join('')}</div>
      <div class="inboxlist">${shown.length ? shown.map(m => `<div class="imsg ${m.read ? '' : 'unread'} lv-${m.level}" onclick="INBOX.read('${m.id}')">
          <div class="imsg-ic">${INBOX.ICON[m.cat] || lvl[m.level] || 'i'}</div>
          <div class="grow"><div class="imsg-top"><b>${esc(m.title)}</b>${m.read ? '' : '<i class="udot"></i>'}</div><p>${esc(m.text || '')}</p>
            <div class="imsg-foot"><span class="small muted">${esc(m.when || '')}${m.level === 'critical' ? ' · <b class="neg">urgent</b>' : ''}</span>${m.act ? `<button class="chip sm" onclick="event.stopPropagation();INBOX.go('${m.id}')">${esc(m.actLabel || 'Open')} →</button>` : ''}<button class="chip sm ghost" aria-label="Delete" onclick="event.stopPropagation();INBOX.del('${m.id}')">✕</button></div></div></div>`).join('')
        : `<p class="muted center mt">${c === 'unread' ? 'You are all caught up.' : 'Nothing here yet.'}</p>`}</div>
      <div class="row gap mt" style="flex-wrap:wrap"><button class="btn grow" onclick="INBOX.readAll()">Mark all read</button><button class="btn ghost grow" onclick="INBOX.clearRead()">Delete read</button></div>
      <label class="kv mt"><span>Pop-ups between games</span><select class="input" onchange="INBOX.setPopups(this.value)"><option value="on" ${INBOX.popups() ? 'selected' : ''}>Show them</option><option value="off" ${INBOX.popups() ? '' : 'selected'}>Inbox only</option></select></label>
      <button class="btn primary big mt" onclick="UI.closeSheet();UI.render()">Done</button>`);
  },
  read(id) { const m = INBOX.list().find(x => x.id === id); if (m && !m.read) { m.read = true; UI.autosave(); INBOX.open(); } },
  go(id) { const m = INBOX.list().find(x => x.id === id); if (!m) return; m.read = true; UI.autosave(); UI.closeSheet(); setTimeout(() => { try { new Function(m.act)(); } catch (e) {} }, 30); },
  del(id) { S.inbox = INBOX.list().filter(x => x.id !== id); UI.autosave(); INBOX.open(); },
  readAll() { for (const m of INBOX.list()) m.read = true; UI.autosave(); INBOX.open(); },
  clearRead() { S.inbox = INBOX.list().filter(x => !x.read); UI.autosave(); INBOX.open(); },
  setPopups(v) { try { localStorage.setItem('cgl_popups', v); } catch (e) {} UI.toast(v === 'off' ? 'Messages will collect in your inbox.' : 'Pop-ups are back on.'); },
  // small card on HOME
  card() {
    const L = INBOX.list(), n = INBOX.unread(), top = L.filter(m => !m.read).slice(0, 3);
    if (!L.length) return '';
    return `<div class="card inboxcard" onclick="INBOX.open('${n ? 'unread' : 'all'}')"><div class="row gap"><h3 class="grow" style="margin:0">Inbox</h3>${n ? `<span class="ibadge">${n} new</span>` : '<span class="small muted">All caught up</span>'}</div>
      ${top.map(m => `<div class="ipeek lv-${m.level}"><span>${INBOX.ICON[m.cat] || '•'}</span><b>${esc(m.title)}</b></div>`).join('')}
      ${n > 3 ? `<div class="small muted">+${n - 3} more</div>` : ''}</div>`;
  },
  bell() { const n = INBOX.unread(); return `<button class="iconbtn bell" aria-label="Inbox${n ? ', ' + n + ' unread' : ''}" onclick="INBOX.open('${n ? 'unread' : 'all'}')">🔔${n ? `<i class="bellcount">${n > 99 ? '99+' : n}</i>` : ''}</button>`; },
};
