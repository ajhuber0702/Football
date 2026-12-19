/* =====================================================================
   LEAGUE EXPANSION
   - Every few seasons the league announces two new franchises a season
     ahead (the NFL announces years ahead; we announce in the preseason).
   - They join in the offseason after that season. Each existing team leaves
     some players unprotected and the newcomers take turns choosing from that
     pool (an expansion draft), losing at most one player to each new team.
   - New teams pick first in their first college draft, start with extra cash
     and fan buzz, and fill out the roster in free agency.
   - Divisions are realigned as the league grows. Capped at 32 teams.
   ===================================================================== */
const EXPANSION = { FIRST_ANNOUNCE: 2, GAP: 3, PER: 2, MAX: 32, EXPOSE: 5, PICKS_PER_TEAM: 10 };
const EXPANSION_POOL = [
  { abbr: 'RWR', city: 'Redwater',      name: 'Raptors',      primary: '#7C2D12', secondary: '#FDBA74', accent: '#111827', shape: 'shield',  glyph: 'claw',     word: 'wideItal',  stadium: 'Talon Field',          slogan: 'Strike First',      fans: 'Rowdy' },
  { abbr: 'SHL', city: 'Sable Harbor',  name: 'Leviathans',   primary: '#134E4A', secondary: '#99F6E4', accent: '#0F172A', shape: 'circle',  glyph: 'trident',  word: 'heavyCond', stadium: 'The Deep',             slogan: 'Rise Up',           fans: 'Loyal' },
  { abbr: 'HPK', city: 'Highpoint',     name: 'Kestrels',     primary: '#1D4ED8', secondary: '#FDE68A', accent: '#0B1120', shape: 'diamond', glyph: 'wing',     word: 'italSans',  stadium: 'Skyline Park',         slogan: 'Fly High',          fans: 'Fair-weather' },
  { abbr: 'ASM', city: 'Ashford',       name: 'Miners',       primary: '#292524', secondary: '#FBBF24', accent: '#78716C', shape: 'hexagon', glyph: 'gear',     word: 'slab',      stadium: 'The Pit',              slogan: 'Dig Deep',          fans: 'Demanding' },
  { abbr: 'TML', city: 'Tamarack',      name: 'Loons',        primary: '#064E3B', secondary: '#F8FAFC', accent: '#DC2626', shape: 'circle',  glyph: 'wing',     word: 'round',     stadium: 'Lakeshore Grounds',    slogan: 'Call of the Lake',  fans: 'Loyal' },
  { abbr: 'CPP', city: 'Copperton',     name: 'Prospectors',  primary: '#9A3412', secondary: '#FED7AA', accent: '#1C1917', shape: 'shield',  glyph: 'mountain', word: 'rugged',    stadium: 'Lode Stadium',         slogan: 'Strike It Rich',    fans: 'Rowdy' },
  { abbr: 'DMK', city: 'Dunmore',       name: 'Knights',      primary: '#312E81', secondary: '#E5E7EB', accent: '#F59E0B', shape: 'shield',  glyph: 'crown',    word: 'slab',      stadium: 'The Keep',             slogan: 'Hold the Line',     fans: 'Demanding' },
  { abbr: 'EFP', city: 'Ember Falls',   name: 'Phoenix',      primary: '#C2410C', secondary: '#FEF08A', accent: '#450A0A', shape: 'diamond', glyph: 'flame',    word: 'wideItal',  stadium: 'Cinder Bowl',          slogan: 'From the Ashes',    fans: 'Fair-weather' },
  { abbr: 'SBG', city: 'Stonebridge',   name: 'Golems',       primary: '#57534E', secondary: '#A3E635', accent: '#1C1917', shape: 'hexagon', glyph: 'fist',     word: 'heavyCond', stadium: 'Granite Works',        slogan: 'Unbreakable',       fans: 'Loyal' },
  { abbr: 'MBB', city: 'Marlow Bay',    name: 'Barracudas',   primary: '#0E7490', secondary: '#F1F5F9', accent: '#E11D48', shape: 'circle',  glyph: 'fin',      word: 'condItal',  stadium: 'Reef Stadium',         slogan: 'Bite Back',         fans: 'Rowdy' },
  { abbr: 'PRM', city: 'Prairie City',  name: 'Mustangs',     primary: '#854D0E', secondary: '#FEF3C7', accent: '#1E3A8A', shape: 'shield',  glyph: 'horseshoe', word: 'rugged',   stadium: 'Open Range Field',     slogan: 'Run Free',          fans: 'Loyal' },
  { abbr: 'TRS', city: 'Thunder Ridge', name: 'Storm',        primary: '#1E1B4B', secondary: '#FACC15', accent: '#6366F1', shape: 'diamond', glyph: 'bolt',     word: 'italSans',  stadium: 'The Summit',           slogan: 'Bring the Thunder', fans: 'Fair-weather' },
  { abbr: 'GHW', city: 'Glenhaven',     name: 'Wolves',       primary: '#374151', secondary: '#E5E7EB', accent: '#22D3EE', shape: 'hexagon', glyph: 'paw',      word: 'heavyCond', stadium: 'The Den',              slogan: 'Run With the Pack', fans: 'Demanding' },
  { abbr: 'BRI', city: 'Blackrock',     name: 'Ironclads',    primary: '#111827', secondary: '#CBD5E1', accent: '#EF4444', shape: 'shield',  glyph: 'anchor',   word: 'slab',      stadium: 'Dry Dock Stadium',     slogan: 'Full Steam',        fans: 'Loyal' },
  { abbr: 'SVS', city: 'Sunvale',       name: 'Scorchers',    primary: '#EA580C', secondary: '#FFFBEB', accent: '#7F1D1D', shape: 'circle',  glyph: 'sun',      word: 'wideItal',  stadium: 'High Noon Park',       slogan: 'Turn Up the Heat',  fans: 'Fair-weather' },
  { abbr: 'KPM', city: 'Kingsport',     name: 'Monarchs',     primary: '#581C87', secondary: '#FDE047', accent: '#0F172A', shape: 'shield',  glyph: 'crown',    word: 'slab',      stadium: 'Regal Field',          slogan: 'Long Live the Crown', fans: 'Demanding' },
  { abbr: 'OHP', city: 'Old Harbor',    name: 'Privateers',   primary: '#7F1D1D', secondary: '#F5F5F4', accent: '#0F172A', shape: 'hexagon', glyph: 'anchor',   word: 'rugged',    stadium: 'Wharfside Stadium',    slogan: 'Take No Prisoners', fans: 'Rowdy' },
  { abbr: 'RMO', city: 'Rivermouth',    name: 'Otters',       primary: '#92400E', secondary: '#E0F2FE', accent: '#0369A1', shape: 'circle',  glyph: 'paw',      word: 'round',     stadium: 'The Delta',            slogan: 'Make Waves',        fans: 'Loyal' },
  { abbr: 'CVV', city: 'Crown Valley',  name: 'Vipers',       primary: '#14532D', secondary: '#BEF264', accent: '#0B1120', shape: 'diamond', glyph: 'fang',     word: 'condItal',  stadium: 'Serpent Pit',          slogan: 'Strike Fast',       fans: 'Rowdy' },
  { abbr: 'WWC', city: 'Westwind',      name: 'Cyclones',     primary: '#0C4A6E', secondary: '#BAE6FD', accent: '#F97316', shape: 'circle',  glyph: 'swirl',    word: 'italSans',  stadium: 'The Vortex',           slogan: 'Spin It',           fans: 'Fair-weather' },
  { abbr: 'PCS', city: 'Pinecrest',     name: 'Sasquatch',    primary: '#3F6212', secondary: '#FDE68A', accent: '#422006', shape: 'shield',  glyph: 'foot',     word: 'rugged',    stadium: 'Bigfoot Bowl',         slogan: 'Believe',           fans: 'Loyal' },
  { abbr: 'LCL', city: 'Lantern City',  name: 'Lamplighters', primary: '#1E293B', secondary: '#FCD34D', accent: '#B45309', shape: 'hexagon', glyph: 'lantern',  word: 'slab',      stadium: 'Gaslight Field',       slogan: 'Light the Way',     fans: 'Demanding' },
  { abbr: 'SMH', city: 'Saltmarsh',     name: 'Herons',       primary: '#155E75', secondary: '#F0FDFA', accent: '#EAB308', shape: 'diamond', glyph: 'feather',  word: 'round',     stadium: 'Tidewater Park',       slogan: 'Stand Tall',        fans: 'Fair-weather' },
  { abbr: 'IRR', city: 'Ironridge',     name: 'Rivets',       primary: '#334155', secondary: '#FB923C', accent: '#0F172A', shape: 'hexagon', glyph: 'gear',     word: 'heavyCond', stadium: 'The Foundry Yard',     slogan: 'Built Different',   fans: 'Rowdy' },
];

/* ---------- divisions ---------- */
// Keeps East/West for 8 teams; two conferences with North/South/East/West divisions as the league grows
function realignDivisions() {
  const teams = Object.values(S.teams), n = teams.length;
  if (n <= 8) return;
  const D = Math.max(2, 2 * Math.round(n / 8));           // even number of divisions, about 4 teams each
  const confs = ['Atlantic', 'Pacific'], dirs = ['North', 'South', 'East', 'West'];
  const names = [];
  for (let i = 0; i < D; i++) { const conf = confs[i % 2], k = Math.floor(i / 2); names.push(D <= 2 ? conf : `${conf} ${dirs[k] || 'Division ' + (k + 1)}`); }
  // keep old rivals together: order by current division, founding teams first, then expansion teams
  const order = teams.slice().sort((a, b) => (a.joined || 0) - (b.joined || 0) || String(a.div).localeCompare(String(b.div)) || a.abbr.localeCompare(b.abbr));
  const per = names.map(() => []);
  order.forEach((t, i) => { const d = Math.floor(i / Math.ceil(n / D)); per[Math.min(D - 1, d)].push(t); });
  // even them out (sizes differ by at most one)
  for (let guard = 0; guard < 50; guard++) {
    const big = per.reduce((a, b, i) => per[a].length >= b.length ? a : i, 0), small = per.reduce((a, b, i) => per[a].length <= b.length ? a : i, 0);
    if (per[big].length - per[small].length <= 1) break; per[small].push(per[big].pop());
  }
  per.forEach((list, i) => list.forEach(t => t.div = names[i]));
}

/* ---------- announcing ---------- */
function expansionTick() {     // called at the start of each preseason
  if (S.expansion || nTeams() >= EXPANSION.MAX) return;
  const last = S.lastExpansion || 0;
  if (S.season < EXPANSION.FIRST_ANNOUNCE || (last && S.season - last < EXPANSION.GAP - 1)) return;
  const used = new Set(Object.keys(S.teams).concat(S.usedIdentities || []));
  const pool = EXPANSION_POOL.filter(d => !used.has(d.abbr));
  if (pool.length < EXPANSION.PER) return;
  const ids = shuffle(pool.slice()).slice(0, Math.min(EXPANSION.PER, EXPANSION.MAX - nTeams()));
  S.expansion = { announced: S.season, joinAfter: S.season, teams: ids.map(d => d.abbr), exposed: null };
  addNews(`EXPANSION: The CGL will grow to ${nTeams() + ids.length} teams. ${ids.map(d => teamLabel(d)).join(' and ')} join after this season, with an expansion draft in the offseason.`);
}
function expansionIdentity(abbr) { return EXPANSION_POOL.find(d => d.abbr === abbr); }

/* ---------- the expansion draft ---------- */
function protectValue(p) { return typeof basePlayerValue === 'function' ? basePlayerValue(p) : p.ovr; }
// The players a team leaves unprotected
function autoExposed(t) {
  const keep = new Set(starterList(t).map(p => p.id));
  const cands = teamPlayers(t).filter(p => !ST_POS.includes(p.pos)).sort((a, b) => protectValue(a) - protectValue(b));
  // NFL teams expose expensive veterans and spare parts: bench players first, then a starter or two with big contracts
  const bench = cands.filter(p => !keep.has(p.id));
  const pricey = cands.filter(p => keep.has(p.id) && (p.age >= 30 || p.contract.salary > marketValue(p) * 1.15));
  return bench.slice(-2).concat(pricey.slice(0, 1), bench.slice(0, 4)).filter((p, i, a) => a.indexOf(p) === i).slice(0, EXPANSION.EXPOSE).map(p => p.id);
}
function userExposed() {
  const t = S.teams[S.user], ids = (S.expansion && S.expansion.exposed || []).filter(id => S.players[id] && S.players[id].teamId === S.user);
  if (!S.expansion || !S.expansion.exposed) return autoExposed(t);
  // the user's picks stand; a short list is topped up with the lowest-value players they didn't choose
  const chosen = ids.slice(0, EXPANSION.EXPOSE);
  const fill = teamPlayers(t).filter(p => !ST_POS.includes(p.pos) && !chosen.includes(p.id)).sort((a, b) => protectValue(a) - protectValue(b));
  return chosen.concat(fill.slice(0, EXPANSION.EXPOSE - chosen.length).map(p => p.id));
}
function runExpansion() {      // called from finishResign, before the college draft
  const X = S.expansion; if (!X || X.joinAfter !== S.season) return [];
  const created = [];
  for (const abbr of X.teams) {
    const d = expansionIdentity(abbr); if (!d || S.teams[abbr]) continue;
    const t = newTeam(Object.assign({}, d, { div: 'TBD' }));
    t.joined = S.season + 1; t.cash = CONFIG.START_CASH + 10; t.fanHype = 1.15; t.prestige = 40; t.lastWins = 0; t.lastPD = -999; t.expansion = true;
    S.teams[abbr] = t; created.push(t);
    for (const [slot, role] of COACH_SLOTS) cpuHireCoach(t, role);
    (S.usedIdentities = S.usedIdentities || []).push(abbr);
  }
  // pool of unprotected players
  const pool = [], lostTo = {};
  for (const t of Object.values(S.teams)) {
    if (created.includes(t)) continue;
    const ids = t.abbr === S.user ? userExposed() : autoExposed(t);
    for (const id of ids) pool.push(id);
  }
  // newcomers alternate picks; no team loses more than one player to the same newcomer
  const taken = [];
  for (let round = 0; round < EXPANSION.PICKS_PER_TEAM; round++) {
    const order = round % 2 ? created.slice().reverse() : created;
    for (const nt of order) {
      const counts = {}; for (const p of teamPlayers(nt)) counts[p.pos] = (counts[p.pos] || 0) + 1;
      const cand = pool.map(id => S.players[id]).filter(p => p && p.teamId && !created.some(c => c.abbr === p.teamId) && !(lostTo[p.teamId + nt.abbr]))
        .sort((a, b) => (protectValue(b) * ((counts[b.pos] || 0) < CONFIG.ROSTER_REQ[b.pos] ? 1.3 : 0.7)) - (protectValue(a) * ((counts[a.pos] || 0) < CONFIG.ROSTER_REQ[a.pos] ? 1.3 : 0.7)))[0];
      if (!cand) continue;
      const from = S.teams[cand.teamId]; lostTo[from.abbr + nt.abbr] = true;
      from.roster = from.roster.filter(x => x !== cand.id);
      for (const k in from.depth) from.depth[k] = (from.depth[k] || []).filter(x => x !== cand.id);
      if (from.returners) for (const k in from.returners) if (from.returners[k] === cand.id) from.returners[k] = null;
      cand.teamId = nt.abbr; nt.roster.push(cand.id); assignJersey(nt, cand); cand.acquired = { season: S.season, from: from.abbr, how: 'expansion draft' }; MORALE.arrive(cand, nt, 'expansion draft', from);
      pool.splice(pool.indexOf(cand.id), 1);
      taken.push({ p: cand, from: from.abbr, to: nt.abbr });
      refreshDepth(from);
    }
  }
  for (const nt of created) { cpuManage(nt, false); autoDepth(nt); }
  realignDivisions();
  S.newTeams = created.map(t => t.abbr);
  S.lastExpansion = S.season; S.expansion = null;
  S.expansionLog = (S.expansionLog || []).concat([{ season: S.season, teams: created.map(t => t.abbr), picks: taken.map(x => ({ id: x.p.id, from: x.from, to: x.to })) }]);
  const mine = taken.filter(x => x.from === S.user);
  addNews(`Expansion draft: ${created.map(t => teamLabel(t)).join(' and ')} built their first rosters, taking ${taken.length} players.${mine.length ? ` ${S.teams[S.user].city} lost ${mine.map(x => x.p.pos + ' ' + playerName(x.p, true)).join(', ')}.` : ''}`);
  addNews(`The CGL now has ${nTeams()} teams in ${leagueDivs().length} divisions. ${created.map(t => t.abbr).join(' and ')} pick first in the draft.`);
  return taken;
}
function expansionAlerts(add) {
  const X = S.expansion; if (!X) return;
  const names = X.teams.map(a => { const d = expansionIdentity(a); return d ? teamLabel(d) : a; }).join(' and ');
  add('exp-ann-' + X.announced, 'info', 'The league is expanding', `${names} join after this season. In the offseason there's an expansion draft: you leave ${EXPANSION.EXPOSE} players unprotected and each new team can take one of them.`, { label: 'Protect players', go: 'UI.protectSheet()' });
  if (S.phase === 'RESIGN' && X.joinAfter === S.season) add('exp-draft-' + S.season, 'warn', 'Expansion draft next', `Pick the ${EXPANSION.EXPOSE} players you'll leave unprotected before you head to the draft. If you don't choose, your lowest-value players are exposed.`, { label: 'Protect players', go: 'UI.protectSheet()' });
}
