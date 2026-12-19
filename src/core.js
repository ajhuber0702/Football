'use strict';
/* =====================================================================
   1. CONFIG — every tunable number lives here
   ===================================================================== */
const CONFIG = Object.freeze({
  VERSION: 2,
  SAVE_PREFIX: 'cgl_franchise_v2_slot',
  HALF_SECONDS: 180,
  SALARY_CAP: 120, CAP_GROWTH: 0.03, MIN_SALARY: 0.75, MAX_SALARY_PCT: 22 / 120, CAP_FLOOR_PCT: 0.8, CAP_EXTRA: 25,
  START_CASH: 25, GATE: 3.0, AWAY_SHARE: 1.0, TV: 1.5, WIN_BONUS: 0.75, TD_BONUS: 0.05,
  PLAYOFF_GAME: 3.0, CUP_WIN: 10.0, FIRED_CASH: -10, OPERATING: 3.0, FA_POOL_MAX: 70,
  SP_WEEKLY: 10, SP_MAX: 60, SP_OFFSEASON: 40, SCOUT_COST: [2, 4, 7], SCOUT_TRIP: 0.5,
  ROSTER_REQ: { QB: 2, RB: 2, WR: 5, OL: 3, DL: 3, LB: 3, CB: 3, S: 3, K: 1, P: 1 },
  ROSTER_MAX: 28,
  STARTERS: { QB: 1, RB: 1, WR: 4, OL: 2, DL: 2, LB: 2, CB: 2, S: 2, K: 1, P: 1 },   // 8 on 8 (Suggestion #70): 4th WR plays tight end, 2 safeties
  WEEKS: 14, DRAFT_ROUNDS: 3, PROSPECTS: 48, FA_DAYS: 5, INITIAL_FA: 30,
  INJURY_CHANCE: 0.011, INJURY_WEEKS: [[1, 55], [2, 28], [3, 12], [4, 5]],
  FACILITIES: {
    train:   { name: 'Training Center', cost: [6, 12, 20], desc: ['+1', '+2', '+3'].map(s => s + ' progression for every player each offseason') },
    med:     { name: 'Medical Wing',    cost: [4, 8, 14],  desc: ['Injuries −20%', 'Injuries −35%, 1 wk faster recovery', 'Injuries −50%, 1 wk faster recovery'] },
    scout:   { name: 'Scouting Dept',   cost: [3, 6, 10],  desc: ['+4 SP/week', '+8 SP/week', '+12 SP/week'] },
    stadium: { name: 'Stadium Upgrade', cost: [10, 18, 30], desc: ['Home gate ×1.10', 'Home gate ×1.20', 'Home gate ×1.35'] },
  },
  ROOKIE_TOP: 4.0, ROOKIE_BOTTOM: 0.75,
  OFFER_ACCEPT: 70, OFFER_COUNTER: 60, MAX_OFFERS: 3,
});

/* =====================================================================
   2. UTILS
   ===================================================================== */
let S = null;                    // the one game state
let NAMESET = new Set();         // runtime index of full names (rebuilt on load)
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const m2 = x => Math.round(x * 100) / 100;            // money rounding ($M, 2dp)
const m05 = x => Math.round(x * 20) / 20;             // round to $0.05M
function rnd() {                                       // mulberry32 seeded from state
  S.rng = (S.rng + 0x6D2B79F5) >>> 0; S.rngCalls = (S.rngCalls || 0) + 1;
  let t = S.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const rf = (a, b) => a + (b - a) * rnd();
const ri = (a, b) => Math.floor(rf(a, b + 1));
const pick = arr => arr[Math.floor(rnd() * arr.length)];
const chance = p => rnd() < p;
function gauss() { let u = 0, v = 0; while (u === 0) u = rnd(); v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
function weighted(pairs) { const tot = pairs.reduce((s, p) => s + p[1], 0); let r = rnd() * tot; for (const p of pairs) { r -= p[1]; if (r <= 0) return p[0]; } return pairs[pairs.length - 1][0]; }
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const fmtM = x => (x < 0 ? '−\u2060$' : '$') + Math.abs(x).toFixed(2) + 'M';   // word-joiner keeps the minus with the number
const ordinal = n => n + (['th', 'st', 'nd', 'rd'][(n % 100 - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th');

/* =====================================================================
   11. DATA
   ===================================================================== */
const POS = ['QB', 'RB', 'WR', 'OL', 'DL', 'LB', 'CB', 'S', 'K', 'P'];
const ST_POS = ['K', 'P'], RET_POS = ['RB', 'WR', 'CB', 'S'];
const OFF_POS = ['QB', 'RB', 'WR', 'OL'], DEF_POS = ['DL', 'LB', 'CB', 'S'];
const RAT = ['SPD', 'ACC', 'AGI', 'STR', 'AWR', 'THP', 'THA', 'CTH', 'RTE', 'CAR', 'BLK', 'PRS', 'TAK', 'COV', 'HIT', 'KPW', 'KAC'];
const RAT_NAMES = { KPW: 'Kick Power', KAC: 'Kick Accuracy', SPD: 'Speed', ACC: 'Acceleration', AGI: 'Agility', STR: 'Strength', AWR: 'Awareness', THP: 'Throw Power', THA: 'Throw Accuracy', CTH: 'Catching', RTE: 'Route Running', CAR: 'Ball Security', BLK: 'Blocking', PRS: 'Pass Rush', TAK: 'Tackling', COV: 'Coverage', HIT: 'Hit Power' };
const WEIGHTS = {
  QB: { THA: .30, THP: .20, AWR: .25, SPD: .10, AGI: .10, CAR: .05 },
  RB: { SPD: .25, AGI: .20, ACC: .15, CAR: .15, STR: .10, CTH: .10, AWR: .05 },
  WR: { SPD: .25, CTH: .25, RTE: .25, ACC: .10, AGI: .10, AWR: .05 },
  OL: { BLK: .45, STR: .30, AWR: .20, ACC: .05 },
  DL: { PRS: .40, STR: .25, TAK: .15, ACC: .15, AWR: .05 },
  LB: { TAK: .30, AWR: .20, SPD: .15, COV: .15, HIT: .10, PRS: .10 },
  CB: { COV: .40, SPD: .25, AGI: .15, AWR: .10, CTH: .05, TAK: .05 },
  S:  { COV: .30, TAK: .20, SPD: .20, AWR: .20, HIT: .10 },
  K:  { KPW: .45, KAC: .45, AWR: .10 },
  P:  { KPW: .50, KAC: .35, AWR: .15 },
};
const MEANS = {
  QB: { SPD: 60, ACC: 62, AGI: 60, STR: 55, AWR: 72, THP: 76, THA: 74, CAR: 65, CTH: 40 },
  RB: { SPD: 82, ACC: 82, AGI: 80, STR: 66, AWR: 62, CTH: 62, RTE: 50, CAR: 74, BLK: 45 },
  WR: { SPD: 84, ACC: 80, AGI: 78, STR: 52, AWR: 64, CTH: 74, RTE: 72, CAR: 60 },
  OL: { SPD: 48, ACC: 55, AGI: 45, STR: 78, AWR: 66, BLK: 74 },
  DL: { SPD: 60, ACC: 66, AGI: 55, STR: 76, AWR: 62, PRS: 72, TAK: 66, HIT: 66 },
  LB: { SPD: 70, ACC: 70, AGI: 62, STR: 68, AWR: 66, PRS: 58, TAK: 72, COV: 60, HIT: 68 },
  CB: { SPD: 84, ACC: 80, AGI: 78, STR: 52, AWR: 64, CTH: 58, COV: 72, TAK: 58, HIT: 52 },
  S:  { SPD: 80, ACC: 76, AGI: 72, STR: 60, AWR: 68, CTH: 56, COV: 68, TAK: 68, HIT: 66 },
  K:  { SPD: 52, ACC: 54, AGI: 52, STR: 45, AWR: 64, KPW: 76, KAC: 76, TAK: 30 },
  P:  { SPD: 54, ACC: 54, AGI: 52, STR: 48, AWR: 64, KPW: 76, KAC: 72, TAK: 30, THA: 50 },
};
const BODY = { QB: [74, 220], RB: [70, 212], WR: [73, 196], OL: [77, 312], DL: [76, 290], LB: [74, 240], CB: [71, 190], S: [72, 205], K: [72, 192], P: [74, 208] };
const JERSEY = { QB: [[1, 19]], RB: [[20, 49]], WR: [[10, 19], [80, 89]], OL: [[60, 79]], DL: [[90, 99]], LB: [[40, 59]], CB: [[20, 39]], S: [[20, 49]], K: [[1, 9]], P: [[1, 19]] };
const TRAITS = {
  'Speedster':     { d: '+4% max speed', pos: ['QB', 'RB', 'WR', 'LB', 'CB', 'S'] },
  'Sure Hands':    { d: 'Contested catch +10 pts', pos: ['RB', 'WR'] },
  'Ballhawk':      { d: 'Interception chance +8 pts', pos: ['LB', 'CB', 'S'] },
  'Brick Wall':    { d: 'Block duration +0.5 s', pos: ['OL'] },
  'Edge Demon':    { d: 'Only slowed to 60% (not 25%) when blocked', pos: ['DL'] },
  'Escape Artist': { d: 'Juke cooldown −1.0 s', pos: ['QB'] },
  'Big Leg':       { d: '+4 yards of kick range', pos: ['K', 'P'] },
  'Ice Veins':     { d: 'Kick meter stays steady late in close games', pos: ['K'] },
  'Coffin Corner': { d: 'Punts aimed at a sideline drift less', pos: ['P'] },
  'Return Man':    { d: '+5% speed on kick and punt returns', pos: ['RB', 'WR', 'CB', 'S'] },
  'Clutch':        { d: '+5 all ratings when trailing under 0:30', pos: POS },
  'Iron Man':      { d: 'Never injured', pos: POS },
  'Glass':         { d: 'Injury chance ×2', pos: POS },
  'Leader':        { d: '+5 morale to all teammates', pos: POS },
  'Diva':          { d: '−10 morale when not starting', pos: POS },
  'Gym Rat':       { d: '+1 progression each offseason', pos: POS },
};
const TEAMS_DATA = [
  { abbr: 'IVF', city: 'Ironvale',     name: 'Forgers',     primary: '#B45309', secondary: '#1C1917', accent: '#FBBF24', shape: 'hexagon', glyph: 'anvil',  word: 'slab',      stadium: 'The Foundry',       slogan: 'Hammer Down',    fans: 'Loyal',        div: 'East' },
  { abbr: 'PCT', city: 'Port Calder',  name: 'Tidecallers', primary: '#0F766E', secondary: '#E2E8F0', accent: '#F97316', shape: 'circle',  glyph: 'wave',   word: 'condItal',  stadium: 'Harborlight Field', slogan: 'Ride the Swell', fans: 'Fair-weather', div: 'East' },
  { abbr: 'MRS', city: 'Mesa Roja',    name: 'Stingers',    primary: '#B91C1C', secondary: '#FDE68A', accent: '#111827', shape: 'shield',  glyph: 'stinger', word: 'wideItal', stadium: 'Sunscorch Stadium', slogan: 'Feel the Sting', fans: 'Rowdy',        div: 'East' },
  { abbr: 'NRF', city: 'Northreach',   name: 'Frost',       primary: '#1E40AF', secondary: '#E0F2FE', accent: '#94A3B8', shape: 'diamond', glyph: 'flake',  word: 'geo',       stadium: 'Glacier Dome',      slogan: 'Cold Blooded',   fans: 'Demanding',    div: 'East' },
  { abbr: 'CHL', city: 'Cedar Hollow', name: 'Lumberjacks', primary: '#166534', secondary: '#FEF3C7', accent: '#78350F', shape: 'shield',  glyph: 'axes',   word: 'rugged',    stadium: 'Timberline Park',   slogan: 'Timber!',        fans: 'Loyal',        div: 'West' },
  { abbr: 'SLC', city: 'Silverton',    name: 'Comets',      primary: '#6D28D9', secondary: '#F5F5F4', accent: '#22D3EE', shape: 'circle',  glyph: 'comet',  word: 'italSans',  stadium: 'Starfall Arena',    slogan: 'Light It Up',    fans: 'Fair-weather', div: 'West' },
  { abbr: 'BPG', city: 'Bayport',      name: 'Gulls',       primary: '#0369A1', secondary: '#FFFFFF', accent: '#FACC15', shape: 'circle',  glyph: 'gull',   word: 'round',     stadium: 'Pierside Stadium',  slogan: 'Swoop & Score',  fans: 'Rowdy',        div: 'West' },
  { abbr: 'GCB', city: 'Granite City', name: 'Bison',       primary: '#44403C', secondary: '#D6D3D1', accent: '#DC2626', shape: 'hexagon', glyph: 'horns',  word: 'heavyCond', stadium: 'The Quarry',        slogan: 'Stampede',       fans: 'Demanding',    div: 'West' },
];
// The 32-team league (suggestion #25): two conferences, eight divisions of four
const PRO_TEAMS = [
  ['AFC East',  'BUF', 'Buffalo',       'Bison',     '#00338D', '#FFFFFF', '#C60C30', 'hexagon',  'horns',     'heavyCond', 'Lakeside Stadium',     'Stampede',          'Loyal',        'cold'],
  ['AFC East',  'MIA', 'Miami',         'Porpoises',      '#008E97', '#FFFFFF', '#F58220', 'circle',  'fin',       'condItal',  'Bayfront Stadium',     'Ride the Wave',      'Fair-weather', 'coastal'],
  ['AFC East',  'NWE', 'New England',   'Minutemen',    '#002244', '#FFFFFF', '#C60C30', 'hexagon',  'anchor',      'slab',      'Commonwealth Field',   'Ready in a Minute',  'Demanding',    'cold'],
  ['AFC East',  'NYA', 'New York',      'Rockets',      '#125740', '#FFFFFF', '#0B0B0B', 'shield',  'crown',     'slab',      'Harbor Yard',          'Lift Off',      'Rowdy',        'temperate'],
  ['AFC North', 'BAL', 'Baltimore',     'Crows',      '#241773', '#FFFFFF', '#0B0B0B', 'circle', 'trident',    'rugged',    'Inner Harbor Field',   'Caw Caw',        'Loyal',        'temperate'],
  ['AFC North', 'CIN', 'Cincinnati',    'Tigers',     '#FB4F14', '#0B0B0B', '#FFFFFF', 'diamond', 'fang',       'wideItal',  'Riverfront Park',      'Who Dey',       'Rowdy',        'temperate'],
  ['AFC North', 'CLE', 'Cleveland',     'Bulldogs',      '#311D00', '#FF3C00', '#FFFFFF', 'shield', 'anchor',      'heavyCond', 'Lakefront Yard',       'Dawg Pound',       'Loyal',        'cold'],
  ['AFC North', 'PIT', 'Pittsburgh',    'Ironmen',        '#101820', '#FFB612', '#A5ACAF', 'hexagon', 'anvil',      'slab',      'The Mill',             'Forged Tough',          'Demanding',    'cold'],
  ['AFC South', 'HOU', 'Houston',       'Lone Stars',  '#03202F', '#FFFFFF', '#A71930', 'hexagon',  'gear',       'wideItal',  'Bayou Dome',           'Shine Bright',         'Fair-weather', 'dome'],
  ['AFC South', 'IND', 'Indianapolis',  'Stallions',       '#002C5F', '#FFFFFF', '#A2AAAD', 'shield', 'horseshoe',      'italSans',  'Brickyard Dome',       'Full Gallop',      'Loyal',        'dome'],
  ['AFC South', 'JAX', 'Jacksonville',  'Leopards',    '#006778', '#FFFFFF', '#101820', 'diamond', 'feather',       'round',     'Riverside Field',      'Spot On',   'Fair-weather', 'coastal'],
  ['AFC South', 'TEN', 'Tennessee',     'Spartans',      '#4B92DB', '#0C2340', '#FFFFFF', 'diamond',  'bolt',      'heavyCond', 'Cumberland Park',      'This Is Tennessee',      'Rowdy',        'temperate'],
  ['AFC West',  'DEN', 'Denver',        'Mustangs',        '#FB4F14', '#002244', '#FFFFFF', 'shield',  'foot',  'rugged',    'Summit Field',         'Altitude',           'Demanding',    'cold'],
  ['AFC West',  'KAN', 'Kansas City',   'Captains',        '#E31837', '#FFB81C', '#FFFFFF', 'circle',  'sun',     'wideItal',  'Prairie Fire Stadium', 'Steady the Ship',      'Rowdy',        'plains'],
  ['AFC West',  'LVG', 'Las Vegas',     'Marauders', '#101010', '#A5ACAF', '#FFFFFF', 'shield', 'crown',      'italSans',  'Neon Dome',            'All In',             'Fair-weather', 'dome'],
  ['AFC West',  'LAA', 'Los Angeles',   'Volts',         '#0080C6', '#FFC20E', '#0B1F3A', 'circle',  'comet',       'round',     'Sunset Dome',          'Power Up',     'Fair-weather', 'dome'],
  ['NFC East',  'DAL', 'Dallas',        'Wranglers',    '#0033A0', '#869397', '#FFFFFF', 'hexagon',  'paw', 'slab',      'Lone Star Dome',       'Saddle Up',          'Demanding',    'dome'],
  ['NFC East',  'NYN', 'New York',      'Goliaths',      '#0B2265', '#FFFFFF', '#A71930', 'hexagon', 'lantern',   'condItal',  'Empire Field',         'Big City Ball',      'Demanding',    'temperate'],
  ['NFC East',  'PHI', 'Philadelphia',  'Hawks',      '#004C54', '#A5ACAF', '#FFFFFF', 'diamond',  'wing',   'slab',      'Independence Field',   'Fly High',      'Rowdy',        'temperate'],
  ['NFC East',  'WAS', 'Washington',    'Generals',    '#5A1414', '#FFB612', '#FFFFFF', 'circle',  'wing',      'geo',       'Capitol Field',        'Hold the Line',      'Loyal',        'temperate'],
  ['NFC North', 'CHI', 'Chicago',       'Grizzlies',         '#0B162A', '#C83803', '#FFFFFF', 'circle',  'swirl',     'heavyCond', 'Lakeshore Field',      'Monsters of the Lake',     'Loyal',        'cold'],
  ['NFC North', 'DET', 'Detroit',       'Cougars',       '#0076B6', '#B0B7BC', '#FFFFFF', 'hexagon', 'gear',      'italSans',  'Assembly Dome',        'Roar Back',          'Loyal',        'dome'],
  ['NFC North', 'GBY', 'Green Bay',     'Haulers',       '#203731', '#FFB612', '#FFFFFF', 'diamond',  'flake',       'rugged',    'Frostbite Field',      'Embrace the Cold',   'Loyal',        'cold'],
  ['NFC North', 'MIN', 'Minnesota',     'Norsemen',    '#4F2683', '#FFC62F', '#FFFFFF', 'shield', 'axes',     'slab',      'North Star Dome',      'Skol',          'Demanding',    'dome'],
  ['NFC South', 'ATL', 'Atlanta',       'Peregrines',    '#A71930', '#101820', '#FFFFFF', 'diamond',  'flame',     'wideItal',  'Peachtree Dome',       'Dive Bomb',        'Fair-weather', 'dome'],
  ['NFC South', 'CAR', 'Carolina',      'Wildcats',  '#0085CA', '#101820', '#BFC0BF', 'shield', 'stinger',      'condItal',  'Piedmont Stadium',     'Keep Pounding',    'Rowdy',        'temperate'],
  ['NFC South', 'NOR', 'New Orleans',   'Crusaders',        '#D3BC8D', '#101820', '#FFFFFF', 'circle',  'paw',       'round',     'Bayou Bowl Dome',      'Let It Roll',        'Rowdy',        'dome'],
  ['NFC South', 'TBY', 'Tampa Bay',     'Corsairs',      '#D50A0A', '#FFFFFF', '#5A5550', 'circle',  'gull',       'condItal',  'Gulfside Stadium',     'Fire the Cannons',             'Fair-weather', 'coastal'],
  ['NFC West',  'ARI', 'Arizona',       'Redbirds',    '#97233F', '#FFFFFF', '#101820', 'shield', 'claw',      'wideItal',  'Desert Dome',          'Strike in the Heat', 'Fair-weather', 'dome'],
  ['NFC West',  'LAN', 'Los Angeles',   'Bighorns',        '#003594', '#FFD100', '#FFFFFF', 'hexagon', 'fist',      'italSans',  'Starlight Dome',       'Horns Up',           'Fair-weather', 'dome'],
  ['NFC West',  'SFO', 'San Francisco', 'Prospectors',    '#AA0000', '#B3995D', '#FFFFFF', 'shield',  'mountain',  'slab',      'Bayview Park',         'Strike Gold',        'Demanding',    'coastal'],
  ['NFC West',  'SEA', 'Seattle',       'Ospreys',        '#002244', '#69BE28', '#A5ACAF', 'circle',  'wave',   'round',     'Sound Stadium',        'Make Some Noise',    'Rowdy',        'coastal'],
].map(([div, abbr, city, name, primary, secondary, accent, shape, glyph, word, stadium, slogan, fans, climate]) =>
  ({ abbr, city, name, primary, secondary, accent, shape, glyph, word, stadium, slogan, fans, climate, div, conf: div.slice(0, 3) }));
// Suggestion #28: in the 32-team league teams go by their location only. Nicknames stay stored (old saves, classic league).
// st = the league state to judge by (defaults to the open one; save-slot previews pass the stored state)
// Alex (Dec 16): the 32-team league shows nicknames and crests again, so no team is location-only now.
function plainTeam(t, st = S) { return false; }
// 32-team league teams (and teams in a 32-team save) use the plain half-and-half circle logo (#28), with nicknames shown
// 32-team league teams whose NFL-style crest is finished show it; the rest keep the plain half-and-half circle (#28)
const PRO_CRESTS_READY = []; // Alex (Dec 19): every 32-team league team keeps the circle logo; crests stay in logos/ unused
function splitLogoTeam(t, st = S) { return !!t && !PRO_CRESTS_READY.includes(t.abbr) && (isProAbbr(t.abbr) || !!(st && st.pro && !TEAMS_DATA.some(d => d.abbr === t.abbr))); }
function sharesCity(t, st = S) { const pool = st && st.teams ? Object.values(st.teams) : PRO_TEAMS; return pool.some(o => o.abbr !== t.abbr && o.city === t.city); }
// Full display name: "Buffalo", "New York AFC" / "New York NFC"; classic teams keep "Ironvale Forgers"
function teamLabel(t, st = S) { if (!t) return ''; if (!plainTeam(t, st)) return t.city + ' ' + t.name; return sharesCity(t, st) ? t.city + ' ' + (t.conf || t.abbr) : t.city; }
// What a wordmark / end zone shows: the nickname, or the location in the 32-team league
function teamNick(t) { return plainTeam(t) ? teamLabel(t) : t.name; }
// City, plus the nickname when two teams share a city (New York, Los Angeles)
function cityLabel(t) { if (!t) return ''; if (plainTeam(t)) return teamLabel(t); return S && Object.values(S.teams).some(o => o !== t && o.city === t.city) ? t.city + ' ' + t.name : t.city; }
const isProAbbr = abbr => PRO_TEAMS.some(d => d.abbr === abbr);
// Identity of any team (classic, 32-team league or expansion) by its abbreviation
function teamData(abbr) {
  return TEAMS_DATA.find(d => d.abbr === abbr) || PRO_TEAMS.find(d => d.abbr === abbr) ||
    (typeof EXPANSION_POOL !== 'undefined' && EXPANSION_POOL.find(d => d.abbr === abbr)) || (S && S.teams && S.teams[abbr]) || null;
}
const FIRST_NAMES = ('Marcus Tyrell Jalen DeShawn Caleb Ethan Mason Logan Brody Colton Hunter Wyatt Dalton Garrett Trent Cody Blake Austin Tanner Bryce ' +
  'Darius Malik Jamal Andre Terrence Kendrick Isaiah Elijah Josiah Micah Xavier Dominic Mateo Diego Rafael Luis Javier Andres Carlos Emilio ' +
  'Kai Koa Makoa Tavita Sione Mosese Kenji Hiro Daniel Samuel Joel Aaron Nathan Owen Liam Noah Lucas Henry Jack Grady ' +
  'Rhett Beau Cash Knox Ty Reid Zane Cole Drew Grant Tobias Felix Anders Nils Soren Viktor Mikhail Dmitri Bogdan Luka ' +
  'Marko Nikola Stefan Emeka Chidi Obi Kwame Kofi Tunde Ade Femi Yusuf Omar Amir Karim Tariq Hassan Idris Ravi Arjun ' +
  'Dev Sanjay Minjun Tae Jae Kian Rory Declan Finn Callum Ewan Angus Quinton Marquise Lamont Vance Royce Dante Tobin Easton ' +
  'Jericho Ezra Silas Abram Thaddeus Cyrus').split(' ');
const LAST_NAMES = ('Okafor Adeyemi Mensah Boateng Nwosu Eze Balogun Achebe Washburn Jeffries Coleman Brooks Hayes Tate Merritt Holloway Pruitt Whitlock Calloway Ransom ' +
  'Thornton Kincaid Langford Brannon Vickers Delgado Navarro Castillo Ibarra Quintero Salazar Fuentes Villalobos Medina Rios Tuilagi Fonoti Mauga Leiataua Faleolo ' +
  'Tavai Kahale Nakamura Tanaka Morita Park Seo Han Kowalski Novak Petrov Volkov Jankovic Horvat Lindqvist Berg Dahl Halvorsen Engstrom ORourke ' +
  'Callahan Brennan Doyle Gallagher McAllister Fraser Munro Sinclair Abernathy Ashby Barlow Beckett Bishop Bramwell Carver Cheatham Colby Crenshaw Dempsey Draper ' +
  'Easley Fairley Fenwick Garland Gentry Gilchrist Goodwin Granger Harlan Haskins Hendrix Hollis Ingram Jessup Keel Kirkland Lassiter Lockhart Mabry Marlowe ' +
  'Maddox McCray Merriweather Nance Oakley Odom Palmer Pettaway Quarles Rainey Redding Rutledge Sandifer Scales Shelton Strickland Summers Talley Thrash Truitt ' +
  'Underwood Varner Wadley Whitfield Winslow Womack Yarbrough York Zeller Ackerman Bellamy Blackwell Bostic Burrell Cato Darby Ellery Ferrell Gaines Hairston ' +
  'Ivory Kearse Larkin Mosley Overton Pryor Quaye Renfro Sayles Upshaw Vail Wynn Abara Diallo Toure Kamara Sesay Bangura Haidara Sato ' +
  'Ishida Mahoney Kealoha Akana Palakiko Moreau Laurent Dubois Rossi Bianchi Esposito Ferraro Greco Halstead Pemberton').split(' ')
  .map(n => n === 'ORourke' ? "O'Rourke" : n);
const NAME_BLOCKLIST = new Set(['Marcus Allen', 'Lamont Jordan', 'Cole Beasley', 'Drew Brees', 'Noah Brown', 'Aaron Jones', 'Jalen Hurts']);
const COLLEGES = ['Ridgeline State', 'Coastal Plains', 'Ironwood Tech', 'Pinecrest', 'Lakeshore A&M', 'Redstone', 'Eastvale', 'Highmont', 'Sable River', 'Cobalt Valley',
  'Westbrook', 'Summit Ridge', 'Prairie State', 'Oakhaven', 'Northgate', 'Copper Basin', 'Bluewater', 'Stonebridge', 'Harbor Bay', 'Silver Lake',
  'Thunder Mesa', 'Fallbrook', 'Kestrel', 'Marrow Creek', 'Bramble', 'Crescent Coast', 'Larkspur', 'Hollow Pine', 'Arden Tech', 'Wolf Ridge'];
const NICKNAMES = ['Iron', 'Jet', 'Night Train', 'Hammer', 'Bolt', 'Freight', 'Ghost', 'Tank', 'Flash', 'The Wall', 'Big Sky', 'Rocket', 'Smooth', 'Showtime', 'Thunder', 'Juice',
  'Blaze', 'Hurricane', 'Ice', 'Diesel', 'Snake', 'Hollywood', 'Silk', 'Gator', 'Moose', 'Cannon', 'Wheels', 'Doc', 'Sarge', 'Professor', 'Viper', 'Bulldozer', 'Turbo',
  'Sledge', 'Mayor', 'Whisper', 'Avalanche', 'Cyclone', 'Spider', 'Lightning'];
const OC_SCHEMES = {
  'Air Raid':       { play: 'MESH',        d: 'Unlocks MESH and Y-CROSS. Pass speed +5%, run speed −3%.' },
  'Ground & Pound': { play: 'POWER SWEEP', d: 'Unlocks POWER SWEEP and COUNTER TREY. Blockers +4 BLK/STR, deep pass −5%.' },
  'West Coast':     { play: 'SPACING',     d: 'Unlocks SPACING and DRIVE. Short catches +5 pts.' },
  'Spread Option':  { play: 'ZONE READ',   d: 'Unlocks ZONE READ and SPEED OPTION. QB speed +5.' },
};
const DC_SCHEMES = {
  'Blitz Heavy':       { d: 'Blitz chance +20%. More sacks, more deep catches allowed.' },
  'Cover 2':           { d: 'Two deep safeties. Deep catches −10 pts, short +5.' },
  'Man Press':         { d: 'Tighter cushion, jams at the line.' },
  "Bend Don't Break":  { d: 'Soft underneath, stingy in the red zone.' },
};
const ST_SCHEMES = {
  'Return Game':        { d: 'Return blockers +6 BLK and hold blocks longer. Returner +3% speed.' },
  'Coverage Unit':      { d: 'Coverage players +5% speed on kicks and punts. Their punt returns shrink.' },
  'Kicking Specialist': { d: 'Kick meter green zone +25% and +3 yards of range for your K and P.' },
};
const COACH_SCHEMES = { OC: OC_SCHEMES, DC: DC_SCHEMES, STC: ST_SCHEMES }, COACH_SLOTS = [['oc', 'OC'], ['dc', 'DC'], ['stc', 'STC']];
const COACH_TITLE = { OC: 'Offensive coordinator', DC: 'Defensive coordinator', STC: 'Special teams coordinator' };
const COACH_TRAITS = { Mentor: '+1 progression for young players on his side', Motivator: '+5 morale for his side', Innovator: 'Scheme effects ×1.5', 'Old School': 'Scheme ×0.75, +2 rating bonus' };

/* =====================================================================
   12. GENERATORS
   ===================================================================== */
function ovrOf(r, pos) { let s = 0; for (const k in WEIGHTS[pos]) s += r[k] * WEIGHTS[pos][k]; return Math.round(s); }
function uniqueName() {
  for (let i = 0; i < 500; i++) {
    const f = pick(FIRST_NAMES), l = pick(LAST_NAMES), full = f + ' ' + l;
    if (!NAMESET.has(full) && !NAME_BLOCKLIST.has(full)) { NAMESET.add(full); return [f, l]; }
  }
  const f = pick(FIRST_NAMES), l = pick(LAST_NAMES) + '-' + pick(LAST_NAMES); NAMESET.add(f + ' ' + l); return [f, l];
}
function genRatings(pos, target) {
  const r = {};
  for (const k of RAT) r[k] = clamp(Math.round((MEANS[pos][k] || 40) + gauss() * 7), 25, 99);
  for (let it = 0; it < 4; it++) {                  // nudge weighted ratings to hit target OVR
    const diff = target - ovrOf(r, pos);
    if (Math.abs(diff) < 1) break;
    for (const k in WEIGHTS[pos]) r[k] = clamp(Math.round(r[k] + diff), 25, 99);
  }
  return r;
}
function newId(prefix) { S.nextId = (S.nextId || 1) + 1; return prefix + String(S.nextId).padStart(5, '0'); }
function genPlayer(pos, target, age, opts = {}) {
  const [firstName, lastName] = uniqueName();
  const ratings = genRatings(pos, target);
  const ovr = ovrOf(ratings, pos);
  const potential = opts.potential != null ? opts.potential : clamp(ovr + (age <= 23 ? ri(4, 14) : age <= 26 ? ri(1, 7) : ri(0, 2)), ovr, 99);
  const eligible = Object.keys(TRAITS).filter(t => TRAITS[t].pos.includes(pos));
  const traits = [];
  const nT = weighted([[0, 50], [1, 38], [2, 12]]);
  while (traits.length < nT) {
    const t = pick(eligible);
    if (!traits.includes(t) && !(t === 'Glass' && traits.includes('Iron Man')) && !(t === 'Iron Man' && traits.includes('Glass'))) traits.push(t);
  }
  const [h, w] = BODY[pos];
  const p = {
    id: newId('P'), firstName, lastName, nickname: null, age, pos,
    jersey: null, heightIn: h + ri(-2, 3), weightLb: w + ri(-15, 20), college: opts.college || pick(COLLEGES),
    yearsPro: opts.yearsPro != null ? opts.yearsPro : Math.max(0, age - 22 - ri(0, 1)),
    ratings, ovr, potential, traits, morale: 70, teamId: null,
    contract: { salary: CONFIG.MIN_SALARY, yearsLeft: 1, signingBonus: 0 },
    injury: 0, scout: 0, noise: {}, spurned: 0, offers: 0, prospect: !!opts.prospect,
    stats: { season: emptyStats(), career: emptyStats() },
  };
  for (const k of RAT.concat(['ovr', 'pot'])) p.noise[k] = ri(-3, 3);
  if (ovr >= 88 && chance(0.3)) p.nickname = pick(NICKNAMES);
  S.players[p.id] = p;
  return p;
}
function emptyStats() { return { gp: 0, passYds: 0, passTD: 0, int: 0, comp: 0, att: 0, rushYds: 0, rushTD: 0, rec: 0, recYds: 0, recTD: 0, tkl: 0, sacks: 0, defInt: 0 }; }
function recalcOvr(p) { p.ovr = ovrOf(p.ratings, p.pos); }
// Suggestion #67: move a player to another position. His ratings stay; OVR is re-read with the new position's weights,
// his potential keeps the same headroom over OVR, and traits that don't apply at the new spot are dropped.
function posChangePreview(p, pos) {
  const ovr = ovrOf(p.ratings, pos), room = Math.max(0, (p.potential || p.ovr) - p.ovr);
  return { pos, ovr, pot: clamp(ovr + room, ovr, 99), lost: p.traits.filter(tr => TRAITS[tr] && !TRAITS[tr].pos.includes(pos)) };
}
function changePosition(p, pos) {
  if (!POS.includes(pos) || pos === p.pos) return false;
  const pv = posChangePreview(p, pos), t = p.teamId ? S.teams[p.teamId] : null;
  p.origPos = p.origPos || p.pos;
  p.pos = pos; p.ovr = pv.ovr; p.potential = pv.pot; p.traits = p.traits.filter(tr => !pv.lost.includes(tr));
  if (t) MORALE.add(p, p.age <= 24 ? -2 : -5, `Moved to ${pos}`);
  if (t) { for (const k in t.depth) t.depth[k] = (t.depth[k] || []).filter(x => x !== p.id); refreshDepth(t); }
  return true;
}
function playerName(p, short) { return short ? p.firstName[0] + '. ' + p.lastName : p.firstName + (p.nickname ? ' "' + p.nickname + '" ' : ' ') + p.lastName; }
function marketValue(p) {
  const cap = S.cap;
  const max = cap * CONFIG.MAX_SALARY_PCT;
  let base = p.ovr >= 50 ? CONFIG.MIN_SALARY + Math.pow((p.ovr - 50) / 49, 2.2) * (max - CONFIG.MIN_SALARY) : CONFIG.MIN_SALARY;
  base *= p.age <= 25 ? 1.10 : p.age <= 29 ? 1.0 : p.age <= 31 ? 0.85 : 0.65;
  base *= { QB: 1.35, WR: 1.05, CB: 1.05, DL: 1.0, LB: 0.95, S: 0.9, RB: 0.85, OL: 0.9, K: 0.4, P: 0.35 }[p.pos];
  return clamp(m05(base), CONFIG.MIN_SALARY, m05(max));
}
function assignJersey(team, p) {
  const used = new Set(team.roster.map(id => S.players[id].jersey));
  const opts = [];
  for (const [a, b] of JERSEY[p.pos]) for (let n = a; n <= b; n++) if (!used.has(n)) opts.push(n);
  p.jersey = opts.length ? pick(opts) : ri(0, 99);
}
function genCoach(role) {
  const [firstName, lastName] = uniqueName();
  const rating = clamp(Math.round(62 + gauss() * 11), 40, 95);
  const asking = m05((0.4 + (rating - 40) / 55 * 2.6) * rf(0.9, 1.1) * (role === 'STC' ? 0.55 : 1));
  const c = {
    id: newId('C'), firstName, lastName, age: ri(32, 68), role, rating,
    scheme: pick(Object.keys(COACH_SCHEMES[role])),
    trait: chance(0.4) ? pick(Object.keys(COACH_TRAITS)) : null,
    salary: asking, asking, yearsLeft: ri(1, 4), teamId: null, record: { w: ri(0, 60), l: ri(0, 60) }, blockedUntil: 0,
  };
  S.coaches[c.id] = c;
  return c;
}
function newTeam(d) {
  return Object.assign({}, d, {
    roster: [], depth: {}, oc: null, dc: null, stc: null, returners: { KR: null, PR: null }, cash: CONFIG.START_CASH, ledger: [], fanHype: 1.0, owner: 60,
    facilities: { train: 0, med: 0, scout: 0, stadium: 0 }, deadCap: [0, 0, 0, 0], prestige: 50, sp: 20,
    rec: { w: 0, l: 0, t: 0, pf: 0, pa: 0, dw: 0, dl: 0, streak: 0 }, lastWins: 7, lastPlayoff: false, cups: [],
    userDepth: false, scoutedColleges: [],
  });
}

/* =====================================================================
   12b. LEAGUE GENERATION
   ===================================================================== */
function newLeague(userAbbr, seed, rename) {
  S = { version: CONFIG.VERSION, rng: seed >>> 0, rngCalls: 0, nextId: 1, season: 1, week: 1, phase: 'PRESEASON', faDay: 0,
    cap: CONFIG.SALARY_CAP, capExtra: CONFIG.CAP_EXTRA, user: userAbbr, teams: {}, players: {}, coaches: {}, schedule: [], results: [], playoffs: null,
    news: [], history: { champions: [], awards: [] }, draft: null, coachMarket: [], created: Date.now(), lastPlayed: Date.now() };
  NAMESET = new Set(); S.wxSeed = seed >>> 0;
  const pro = isProAbbr(userAbbr), DATA = pro ? PRO_TEAMS : TEAMS_DATA;
  if (pro) S.pro = true;
  const targets = shuffle(DATA.map((_, i) => 68 + i * 10 / (DATA.length - 1)));
  DATA.forEach((d, i) => {
    const t = newTeam(d);
    if (d.abbr === userAbbr && rename) { if (rename.city) t.city = rename.city; if (rename.name) t.name = rename.name; }
    S.teams[d.abbr] = t;
    const tOvr = targets[i];
    for (const pos of POS) {
      const n = CONFIG.ROSTER_REQ[pos], st = CONFIG.STARTERS[pos];
      for (let k = 0; k < n; k++) {
        const target = k < st ? tOvr + ri(-4, 4) : tOvr - 8 + ri(-4, 4);
        const p = genPlayer(pos, Math.round(target), ri(22, 33));
        signPlayer(t, p, m05(marketValue(p) * rf(0.8, 1.15)), ri(1, 4), 0, true);
      }
    }
    // scale salaries to 85–97% of cap
    const usage = rf(0.85, 0.97) * S.cap;
    const sum = t.roster.reduce((s, id) => s + S.players[id].contract.salary, 0);
    for (const id of t.roster) { const c = S.players[id].contract; c.salary = clamp(m05(c.salary * usage / sum), CONFIG.MIN_SALARY, m05(S.cap * CONFIG.MAX_SALARY_PCT)); }
    for (const [slot, role] of COACH_SLOTS) { const co = genCoach(role); co.teamId = t.abbr; t[slot] = co.id; }
    autoDepth(t);
  });
  for (let i = 0; i < CONFIG.INITIAL_FA * (pro ? 2 : 1); i++) { const pos = pick(POS); genPlayer(pos, ri(50, 72), ri(23, 33)); }
  addStarFAs(pro ? 18 : 8, 72, pro ? 84 : 83);
  for (const p of Object.values(S.players)) if (!p.teamId) p.contract = { salary: marketValue(p), yearsLeft: 0, signingBonus: 0 };
  refreshCoachMarket(true);
  S.schedule = makeSchedule(Object.keys(S.teams));
  addNews('Welcome to the CGL! Season 1 is about to begin.');
  return S;
}
// Round-robin schedule for any even number of teams. Small leagues play everyone twice;
// bigger leagues play a 17-game season (everyone once, then rematches as needed).
function makeSchedule(abbrs) {
  if (S && S.pro) { const pro = makeProSchedule(); if (pro) return pro; }
  const n = abbrs.length, arr = shuffle(abbrs.slice()), rounds = [];
  for (let r = 0; r < n - 1; r++) {
    const games = [];
    for (let i = 0; i < n / 2; i++) {
      const a = arr[i], b = arr[n - 1 - i];
      games.push(r % 2 === 0 ? { home: a, away: b } : { home: b, away: a });
    }
    rounds.push(games);
    arr.splice(1, 0, arr.pop());
  }
  const W = Math.min(17, 2 * (n - 1));
  const second = rounds.map(g => g.map(x => ({ home: x.away, away: x.home })));
  const all = W <= n - 1 ? rounds.slice(0, W) : rounds.concat(second.slice(0, W - (n - 1)));
  const out = all.map((games, w) => games.map(g => Object.assign(g, { week: w + 1, played: false, hs: 0, as: 0 })));
  if (S) S.weeks = out.length;
  return out;
}
// 32-team league, 17 games: 6 against the division (home and away), 4 against another division in the
// conference, 4 against a division in the other conference, 3 against a third division in the conference.
// The division pairings rotate every season. Every week each team plays exactly once.
function makeProSchedule() {
  const teams = Object.values(S.teams), confs = [];
  for (const t of teams) if (t.conf && !confs.includes(t.conf)) confs.push(t.conf);
  if (confs.length !== 2) return null;
  const divs = confs.map(c => leagueDivs().filter(d => teams.some(t => t.div === d && t.conf === c)).map(d => teams.filter(t => t.div === d).map(t => t.abbr).sort()));
  if (divs.some(cd => cd.length !== 4 || cd.some(d => d.length !== 4))) return null;
  const yr = S.season || 1, weeks = [];
  const RR = [[[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]]];
  for (let rep = 0; rep < 2; rep++) for (const r of RR) {               // division home-and-away
    const w = []; for (const cd of divs) for (const d of cd) for (const [a, b] of r) w.push(rep ? { home: d[b], away: d[a] } : { home: d[a], away: d[b] });
    weeks.push(w);
  }
  const vs = (x, y, k) => x.map((a, i) => { const b = y[(i + k) % 4]; return (i + k + yr) % 2 ? { home: a, away: b } : { home: b, away: a }; });
  const confWeeks = (pairing, ks) => { for (const k of ks) { const w = []; for (const cd of divs) for (const [a, b] of RR[pairing]) w.push(...vs(cd[a], cd[b], k)); weeks.push(w); } };
  confWeeks(yr % 3, [0, 1, 2, 3]);
  confWeeks((yr + 1) % 3, [0, 1, 2].map(j => (j + yr) % 4));
  for (let k = 0; k < 4; k++) { const w = []; for (let i = 0; i < 4; i++) w.push(...vs(divs[0][i], divs[1][(i + yr) % 4], k)); weeks.push(w); }
  const out = shuffle(weeks).map((games, w) => games.map(g => Object.assign(g, { week: w + 1, played: false, hs: 0, as: 0 })));
  S.weeks = out.length;
  return out;
}
function seasonWeeks() { return (S && S.weeks) || CONFIG.WEEKS; }
function nTeams() { return Object.keys(S.teams).length; }
function leagueDivs() { const seen = []; for (const t of Object.values(S.teams)) if (!seen.includes(t.div)) seen.push(t.div); return seen; }
// real talent on the market: proven veterans looking for a new team
function addStarFAs(n, lo, hi) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const pos = pick(POS.filter(x => x !== 'K' && x !== 'P').concat(['QB', 'WR', 'RB', 'CB', 'DL']));
    const p = genPlayer(pos, ri(lo, hi), ri(26, 31));
    p.contract = { salary: marketValue(p), yearsLeft: 0, signingBonus: 0 }; out.push(p);
  }
  return out.sort((a, b) => b.ovr - a.ovr);
}
function addNews(text) { S.news.unshift({ text, season: S.season, week: S.week }); if (S.news.length > 40) S.news.length = 40; }

/* =====================================================================
   14. ECONOMY
   ===================================================================== */
function capHit(t) { return m2(t.roster.reduce((s, id) => s + S.players[id].contract.salary, 0) + t.deadCap[0]); }
// Suggestion #76: new leagues start with +$25M of cap room on top of S.cap (S.capExtra). Salaries, market values and the
// cap floor stay pegged to S.cap, so the extra is real breathing room. Old saves have no capExtra (0).
function leagueCap() { return m2(S.cap + (S.capExtra || 0)); }
function teamCap(t) { return m2(leagueCap() + (t.capBonus || 0)); }   // capBonus: extra cap room bought with coaching credits (this league year)
function capSpace(t) { return m2(teamCap(t) - capHit(t)); }
function ledger(t, amount, label) {
  t.cash = m2(t.cash + amount);
  if (t.abbr === S.user) { t.ledger.unshift({ season: S.season, week: S.week, label, amount: m2(amount), bal: t.cash }); if (t.ledger.length > 300) t.ledger.length = 300; }
}
function signPlayer(t, p, salary, years, bonus, initial) {
  if (p.teamId) { const old = S.teams[p.teamId]; old.roster = old.roster.filter(x => x !== p.id); }
  const wasProspect = p.prospect, fromT = p.teamId && p.teamId !== t.abbr ? S.teams[p.teamId] : null;
  p.teamId = t.abbr; p.prospect = false; p.injury = p.injury || 0;
  p.contract = { salary: m05(salary), yearsLeft: years, signingBonus: m2(bonus || 0) };
  if (!initial) { if (!wasProspect) p.morale = Math.max(p.morale, 62); MORALE.arrive(p, t, wasProspect ? 'draft' : 'sign', fromT); }
  assignJersey(t, p);
  t.roster.push(p.id);
  if (bonus > 0 && !initial) ledger(t, -bonus, 'Signing bonus: ' + playerName(p, true));
  p.offers = 0;
  if (!initial) refreshDepth(t);
}
function releasePlayer(t, p) {
  if (t.abbr === S.user && typeof GM !== 'undefined') GM.note('release');
  const dead = deadCapFor(p);
  for (let i = 0; i < dead.length; i++) t.deadCap[i] = m2(t.deadCap[i] + dead[i]);
  t.roster = t.roster.filter(x => x !== p.id);
  p.lastTeam = t.abbr; p.teamId = null; p.contract = { salary: marketValue(p), yearsLeft: 0, signingBonus: 0 }; p.offers = 0;
  for (const pos in t.depth) t.depth[pos] = t.depth[pos].filter(x => x !== p.id);
  if (t.roster.some(id => S.players[id].traits.includes('Leader')) === false && p.traits.includes('Leader'))
    for (const id of t.roster) MORALE.add(S.players[id], -10, `Lost a team leader (${playerName(p, true)})`);
  refreshDepth(t);
}
// What the user *thinks* a player will ask for, from the scouted rating estimate
function marketValueEst(p) {
  if (p.teamId === S.user || p.scout >= 3) return marketValue(p);
  const v = scoutView(p), true_ = p.ovr; p.ovr = Math.round((v.ovr[0] + v.ovr[1]) / 2);
  const est = marketValue(p); p.ovr = true_; return est;
}
function deadCapFor(p) {
  const c = p.contract, arr = [0, 0, 0, 0];
  arr[0] = m2(c.salary * 0.5);
  for (let y = 1; y < Math.min(c.yearsLeft, 4); y++) arr[y] = m2(c.salary * 0.25);
  return arr;
}
// Player interest in an offer (section 16 formula). Returns { score, startingChance }
function offerScore(t, p, salary, years, bonus) {
  const asking = p.teamId === t.abbr && p.expiring ? p.resignAsk : p.teamId === t.abbr && canExtend(p) ? extendAsk(p) : marketValue(p);
  const offerValue = (salary + (bonus || 0) / Math.max(1, years)) / asking;
  const prestige = t.prestige;
  const coach = S.coaches[OFF_POS.includes(p.pos) ? t.oc : t.dc];
  const coachTerm = coach ? 10 * (coach.rating - 60) / 35 : 0;
  const same = t.roster.map(id => S.players[id]).filter(x => x.pos === p.pos && x.id !== p.id).sort((a, b) => b.ovr - a.ovr);
  const startingChance = (same.length < CONFIG.STARTERS[p.pos] || p.ovr > same[CONFIG.STARTERS[p.pos] - 1].ovr) ? 1 : 0.3;
  let yearsPref = 0;
  if (p.age <= 27 && years >= 2 && years <= 3) yearsPref = 5;
  if (p.age >= 30 && years >= 3) yearsPref = 5;
  let score = 65 * offerValue + 10 * prestige / 100 + coachTerm + 5 * startingChance + yearsPref * 0.6 - 5;
  if (p.teamId === t.abbr) score += 10;                             // loyalty on re-sign
  if (p.spurned && p.spurnedBy === t.abbr) score -= 15;
  return { score, asking };
}
// In-season extension: a player in the final year of his deal can sign a new one now.
// The new terms start next season (stored as contract.next) so this year's cap doesn't change.
function canExtend(p) { return !!p && !!p.teamId && !p.expiring && !p.prospect && p.contract.yearsLeft === 1 && !p.contract.next; }
function extendAsk(p) { return m05(marketValue(p) * (p.morale >= 70 ? 1.05 : p.morale < 50 ? 1.20 : 1.10)); }
// Make an offer. Returns {result:'accept'|'counter'|'reject'|'blocked', msg, counter}
function makeOffer(t, p, salary, years, bonus, isResign, isExtend) {
  if (isExtend && !canExtend(p)) return { result: 'blocked', msg: `${playerName(p, true)} can't be extended right now.` };
  salary = m05(salary); bonus = m2(bonus || 0);
  const maxSal = m05(S.cap * CONFIG.MAX_SALARY_PCT);
  if (salary < CONFIG.MIN_SALARY || salary > maxSal) return { result: 'blocked', msg: `Salary must be between ${fmtM(CONFIG.MIN_SALARY)} and ${fmtM(maxSal)}.` };
  const capAfter = isResign || isExtend ? capSpace(t) + p.contract.salary - salary : capSpace(t) - salary;
  if (capAfter < 0) return { result: 'blocked', msg: `Over the cap by ${fmtM(-capAfter)}.` };
  if (bonus > 0 && t.cash - bonus < 0) return { result: 'blocked', msg: 'Not enough cash for that bonus.' };
  if (t.cash < 0 && !isResign) return { result: 'blocked', msg: 'Team funds are negative — no signings until cash is positive.' };
  if (!isResign && !isExtend && t.roster.length >= CONFIG.ROSTER_MAX) return { result: 'blocked', msg: `Roster is full (${CONFIG.ROSTER_MAX}). Release someone first.` };
  if ((p.offers || 0) >= CONFIG.MAX_OFFERS) return { result: 'blocked', msg: `${playerName(p, true)} won't take any more offers right now.` };
  if (p.spurnedBy === t.abbr && p.spurnedUntil && p.spurnedUntil > timeKey()) return { result: 'blocked', msg: `${playerName(p, true)} isn't returning your calls yet.` };
  p.offers = (p.offers || 0) + 1;
  let { score, asking } = offerScore(t, p, salary, years, bonus);
  if (isResign || isExtend) { if (p.morale < 30) score -= 12; }
  if (score >= CONFIG.OFFER_ACCEPT) {
    if (isExtend) {
      p.contract.next = { salary, years };
      if (bonus) ledger(t, -bonus, 'Extension bonus: ' + playerName(p, true));
      MORALE.add(p, salary >= asking ? 8 : 5, 'Signed an extension');
      if (t.abbr === S.user && typeof GM !== 'undefined') GM.note('extend', { asking, salary });
      addNews(`${cityLabel(t)} extended ${p.pos} ${playerName(p)} (${years} yr, ${fmtM(salary)}/yr from next season).`);
      return { result: 'accept', msg: `${playerName(p, true)} signed the extension!` };
    }
    if (isResign) { p.contract = { salary, yearsLeft: years, signingBonus: bonus }; if (bonus) ledger(t, -bonus, 'Re-sign bonus: ' + playerName(p, true)); p.expiring = false; }
    else signPlayer(t, p, salary, years, bonus);
    MORALE.add(p, salary >= asking ? 6 : 3, isResign ? 'Re-signed' : 'Signed a new deal');
    if (t.abbr === S.user && typeof GM !== 'undefined') GM.note(isResign ? 'resign' : 'sign', { asking, salary });
    addNews(`${cityLabel(t)} ${isResign ? 're-signed' : 'signed'} ${p.pos} ${playerName(p)} (${years} yr, ${fmtM(salary)}/yr).`);
    return { result: 'accept', msg: `${playerName(p, true)} accepted!` };
  }
  if (score >= CONFIG.OFFER_COUNTER) {
    const need = (CONFIG.OFFER_ACCEPT - score) / 60 * asking;
    const counter = m05(salary + need + 0.05);
    return { result: 'counter', msg: `${playerName(p, true)} counters at ${fmtM(counter)}/yr.`, counter };
  }
  p.spurned = 1; p.spurnedBy = t.abbr; p.spurnedUntil = timeKey() + 1;
  MORALE.add(p, -15, 'Insulted by a contract offer');
  return { result: 'reject', msg: `${playerName(p, true)} was insulted by that offer and walked away.` };
}
function timeKey() { return S.season * 1000 + (S.phase === 'FA' ? 100 + S.faDay : S.week); }
function refreshCoachMarket(full) {
  const keep = full ? [] : S.coachMarket.filter(id => !S.coaches[id].teamId);
  for (const id of S.coachMarket) if (!keep.includes(id) && !S.coaches[id].teamId) delete S.coaches[id];
  S.coachMarket = keep;
  for (const [, role] of COACH_SLOTS) while (S.coachMarket.filter(id => S.coaches[id].role === role).length < (role === 'STC' ? 4 : 6)) S.coachMarket.push(genCoach(role).id);
}
function coachOffer(t, c, salary, years) {
  salary = m05(salary);
  if (t.cash < 0) return { result: 'blocked', msg: 'Team funds are negative — no hires until cash is positive.' };
  if (c.blockedUntil && c.blockedUntil > timeKey()) return { result: 'blocked', msg: `${c.lastName} isn't interested right now.` };
  const ratio = salary / c.asking;
  let ok = ratio >= 0.95 || (ratio >= 0.8 && chance((ratio - 0.8) * 5));
  if (!ok) { if (ratio < 0.8) c.blockedUntil = timeKey() + 2; return { result: 'reject', msg: `${c.firstName} ${c.lastName} turned you down.` }; }
  const slot = c.role.toLowerCase();
  if (t[slot]) fireCoach(t, S.coaches[t[slot]]);
  c.teamId = t.abbr; c.salary = salary; c.yearsLeft = years; t[slot] = c.id;
  if (t.abbr === S.user && typeof GM !== 'undefined') GM.note('hire');
  S.coachMarket = S.coachMarket.filter(x => x !== c.id);
  refreshCoachMarket(false);
  addNews(`${cityLabel(t)} hired ${c.role} ${c.firstName} ${c.lastName} (${c.scheme}).`);
  return { result: 'accept', msg: `${c.firstName} ${c.lastName} is your new ${c.role}!` };
}
function fireCoach(t, c) {
  const owed = m2(c.salary * c.yearsLeft * 0.5);
  if (owed > 0) ledger(t, -owed, `Fired ${c.role} ${c.lastName} (buyout)`);
  const slot = c.role.toLowerCase();
  if (t[slot] === c.id) t[slot] = null;
  delete S.coaches[c.id];
}
function buyFacility(t, key) {
  const lvl = t.facilities[key];
  if (lvl >= 3) return { result: 'blocked', msg: 'Already max level.' };
  const cost = CONFIG.FACILITIES[key].cost[lvl];
  if (t.cash < cost) return { result: 'blocked', msg: `Need ${fmtM(cost)} in team funds.` };
  ledger(t, -cost, `${CONFIG.FACILITIES[key].name} L${lvl + 1}`);
  t.facilities[key] = lvl + 1;
  return { result: 'accept', msg: `${CONFIG.FACILITIES[key].name} upgraded to level ${lvl + 1}.` };
}

/* =====================================================================
   15. SCOUTING (fog of war)
   ===================================================================== */
function isKnown(p) { return p.teamId === S.user; }
function scoutView(p) {
  // Returns display info that never leaks exact values below level 3.
  if (isKnown(p) || p.scout >= 3) return { exact: true, ovr: [p.ovr, p.ovr], pot: p.potential, ratings: Object.fromEntries(RAT.map(k => [k, [p.ratings[k], p.ratings[k]]])), traits: p.traits, potGrade: grade(p.potential) };
  const L = p.scout;
  const spread = [12, 6, 2][L];
  const c = clamp(p.ovr + p.noise.ovr, 25, 99);
  const ovr = [clamp(c - spread, 25, 99), clamp(c + spread, 25, 99)];
  const ratings = {};
  if (L >= 1) {
    const top = Object.keys(WEIGHTS[p.pos]).sort((a, b) => WEIGHTS[p.pos][b] - WEIGHTS[p.pos][a]);
    const show = L >= 2 ? RAT : top.slice(0, 3);
    const rs = L >= 2 ? 3 : 6;
    for (const k of show) { const v = clamp(p.ratings[k] + p.noise[k], 25, 99); ratings[k] = [clamp(v - rs, 25, 99), clamp(v + rs, 25, 99)]; }
  }
  const traits = L >= 2 ? p.traits : L >= 1 ? p.traits.slice(0, 1) : [];
  return { exact: false, ovr, pot: null, ratings, traits, potGrade: L >= 2 ? grade(clamp(p.potential + p.noise.pot, 40, 99)) : '?' };
}
function grade(v) { return v >= 85 ? 'A' : v >= 75 ? 'B' : v >= 65 ? 'C' : 'D'; }
function scoutCost(p) { return CONFIG.SCOUT_COST[p.scout] + (p.prospect ? 0 : 1); }
function scoutPlayer(p) {
  const t = S.teams[S.user];
  if (p.scout >= 3) return { result: 'blocked', msg: 'Fully scouted.' };
  const cost = scoutCost(p);
  if (t.sp < cost) return { result: 'blocked', msg: `Need ${cost} SP (you have ${t.sp}).` };
  t.sp -= cost; p.scout++;
  return { result: 'accept', msg: `${playerName(p, true)} scouted to level ${p.scout}.` };
}
function scoutingTrip(college) {
  const t = S.teams[S.user];
  if (t.cash < CONFIG.SCOUT_TRIP) return { result: 'blocked', msg: 'Not enough team funds.' };
  ledger(t, -CONFIG.SCOUT_TRIP, 'Scouting trip: ' + college);
  let n = 0;
  for (const p of Object.values(S.players)) if (p.prospect && p.college === college && p.scout < 1) { p.scout = 1; n++; }
  return { result: 'accept', msg: `Trip to ${college}: ${n} prospects scouted to level 1.` };
}
function combine(p) {
  const r = p.ratings, rr = (p.noise.SPD || 0) / 75;
  return {
    forty: (5.05 - 0.75 * r.SPD / 99 + rr * 0.04 * 0.75).toFixed(2),
    bench: Math.round(8 + 27 * r.STR / 99 + (p.noise.STR || 0) * 0.66),
    vert: Math.round(24 + 18 * ((r.ACC + r.AGI) / 2) / 99 + (p.noise.ACC || 0) * 0.5),
    shuttle: (4.75 - 0.70 * r.AGI / 99 + (p.noise.AGI || 0) * 0.013).toFixed(2),
  };
}

/* =====================================================================
   13. LEAGUE: depth chart, team ratings, simulation
   ===================================================================== */
function teamPlayers(t) { return t.roster.map(id => S.players[id]); }
function autoDepth(t) {
  for (const pos of POS) t.depth[pos] = teamPlayers(t).filter(p => p.pos === pos).sort((a, b) => (a.injury > 0) - (b.injury > 0) || b.ovr - a.ovr).map(p => p.id);
}
function refreshDepth(t) {
  if (t.abbr !== S.user || !t.userDepth) { autoDepth(t); return; }
  for (const pos of POS) {
    const ids = teamPlayers(t).filter(p => p.pos === pos).map(p => p.id);
    const cur = (t.depth[pos] || []).filter(id => ids.includes(id));
    for (const id of ids) if (!cur.includes(id)) cur.push(id);
    t.depth[pos] = cur;
  }
}
// Starting lineup: healthy players in depth order; fill gaps with best healthy leftover anywhere.
function kickScore(p, pos) { return pos === 'P' ? p.ratings.KPW * 0.6 + p.ratings.KAC * 0.4 : p.ratings.KPW * 0.5 + p.ratings.KAC * 0.5; }
function starters(t) {
  refreshDepth(t);
  const used = new Set(), out = {};
  for (const pos of POS) {
    out[pos] = [];
    for (const id of t.depth[pos]) { const p = S.players[id]; if (out[pos].length < CONFIG.STARTERS[pos] && p.injury <= 0) { out[pos].push(p); used.add(id); } }
  }
  for (const pos of POS) {
    while (out[pos].length < CONFIG.STARTERS[pos]) {
      const kickPos = pos === 'K' || pos === 'P', em = kickPos && t.emergency && S.players[t.emergency[pos]];
      const score = kickPos ? (p => kickScore(p, pos)) : (p => p.ovr);   // no healthy kicker/punter: use whoever kicks best, not the best athlete
      const free = p => !used.has(p.id) || (kickPos && !out[pos].includes(p));   // a starter elsewhere can still kick in an emergency
      const fill = (em && em.teamId === t.abbr && free(em) && em.injury <= 0 ? em : null)
        || teamPlayers(t).filter(p => free(p) && p.injury <= 0).sort((a, b) => score(b) - score(a))[0]
        || teamPlayers(t).filter(p => !used.has(p.id)).sort((a, b) => score(b) - score(a))[0];
      if (!fill) break;
      out[pos].push(fill); used.add(fill.id);
    }
  }
  return out;
}
// Kick and punt returners: your pick from the depth chart, otherwise the quickest healthy RB/WR/CB/S
function returnScore(p) { return p.ratings.SPD * 0.45 + p.ratings.AGI * 0.3 + p.ratings.CAR * 0.15 + p.ratings.CTH * 0.1 + (p.traits.includes('Return Man') ? 6 : 0); }
function returner(t, kind) {
  const id = t.returners && t.returners[kind], p = id && S.players[id];
  if (p && p.teamId === t.abbr && p.injury <= 0) return p;
  return teamPlayers(t).filter(q => RET_POS.includes(q.pos) && q.injury <= 0).sort((a, b) => returnScore(b) - returnScore(a))[0] || null;
}
// Older saves: add kickers, punters, special teams coordinators and kicking ratings
function upgradeSpecialTeams() {
  for (const p of Object.values(S.players)) { if (p.ratings.KPW == null) p.ratings.KPW = ri(28, 52); if (p.ratings.KAC == null) p.ratings.KAC = ri(28, 52); if (p.noise && p.noise.KPW == null) { p.noise.KPW = ri(-3, 3); p.noise.KAC = ri(-3, 3); } }
  let added = false;
  for (const t of Object.values(S.teams)) {
    if (!t.returners) t.returners = { KR: null, PR: null };
    if (!('stc' in t) || (!t.stc && t.abbr !== S.user)) { t.stc = null; const co = genCoach('STC'); co.teamId = t.abbr; t.stc = co.id; added = true; }
    for (const pos of ST_POS) if (!teamPlayers(t).some(p => p.pos === pos)) {
      const avg = teamPlayers(t).reduce((s, p) => s + p.ovr, 0) / Math.max(1, t.roster.length);
      const p = genPlayer(pos, Math.round(avg + ri(-5, 5)), ri(23, 33)); signPlayer(t, p, CONFIG.MIN_SALARY, ri(1, 3), 0, true); added = true;
    }
    refreshDepth(t);
  }
  if (added) {
    for (let i = 0; i < 4; i++) for (const pos of ST_POS) { const p = genPlayer(pos, ri(50, 70), ri(23, 33)); p.contract = { salary: marketValue(p), yearsLeft: 0, signingBonus: 0 }; }
    refreshCoachMarket(false); addNews('Special teams arrive: every team now carries a kicker, a punter and a special teams coordinator.');
  }
}

/* ---------- Morale ----------
   Each player has a mood from 0 to 100. What moves it (once per game): the result and the streak, playing time,
   injuries, feeling underpaid, a Leader or a Motivator coach lifting the low ones, and a pull toward the rest of the
   locker room and toward a calm middle. Events add their own jolts (trade block, position change, a new contract,
   an insulting offer). What it does: live game ratings (MORALE.ratingAdj), simmed team strength (teamRatings),
   offseason development, contract asks, and very unhappy players ask to be traded. */
const MORALE = {
  MID: 65,
  // small per-player counters are only stored when they matter (saves stay small in a 32-team league)
  setf(p, k, v) { if (v) p[k] = v; else delete p[k]; },
  // why lines kept for the player card (your team only, last 6)
  note(p, d, why) {
    if (!d || !p || p.teamId !== S.user) return;
    const L = p.moodLog = p.moodLog || [];
    const last = L[L.length - 1];
    if (last && last.why === why && last.s === S.season) { last.d = Math.round((last.d + d) * 10) / 10; last.w = S.week; last.n = (last.n || 1) + 1; }
    else L.push({ d, why, s: S.season, w: S.week });
    while (L.length > 6) L.shift();
  },
  add(p, d, why) { if (!p || !d) return; p.morale = clamp(Math.round(p.morale + d), 0, 100); if (why) MORALE.note(p, d, why); },
  label(m) { return m >= 85 ? 'Fired up' : m >= 70 ? 'Happy' : m >= 50 ? 'Content' : m >= 30 ? 'Frustrated' : 'Miserable'; },
  teamLabel(m) { return m >= 80 ? 'Buzzing' : m >= 68 ? 'Upbeat' : m >= 55 ? 'Steady' : m >= 42 ? 'Uneasy' : 'Toxic'; },
  // live game rating points from mood: 90 → +2.5, 65 → 0, 40 → −2.5, 20 → −3
  ratingAdj(m) { return clamp((m - MORALE.MID) / 10, -3, 2.5); },
  // offseason development points from the mood they ended the season in
  devAdj(p) { return p.age > 29 ? 0 : p.morale >= 80 ? 1 : p.morale < 35 ? -1 : 0; },
  // after every game, for both teams
  afterGame(t, pts, opp, isPlayoff) {
    const won = pts > opp, lost = pts < opp, margin = pts - opp;
    t.mstreak = won ? Math.max(1, (t.mstreak || 0) + 1) : lost ? Math.min(-1, (t.mstreak || 0) - 1) : 0;
    let team = won ? 2 : lost ? -2 : 0, why = won ? 'Won' : lost ? 'Lost' : 'Tie';
    if (Math.abs(margin) >= 21) { team += Math.sign(margin); why = won ? 'Blowout win' : 'Blown out'; }
    if (isPlayoff && won) { team += 2; why = 'Playoff win'; }
    if (t.mstreak >= 3) { team += 1; why = `${t.mstreak}-game win streak`; } else if (t.mstreak <= -3) { team -= 1; why = `${-t.mstreak}-game losing streak`; }
    const ps = teamPlayers(t); if (!ps.length) return;
    const st = new Set(starterList(t).map(p => p.id));
    const worstStarter = {};
    for (const p of ps) if (st.has(p.id)) worstStarter[p.pos] = Math.min(worstStarter[p.pos] == null ? 99 : worstStarter[p.pos], p.ovr);
    const leader = ps.some(p => p.traits.includes('Leader') && p.injury <= 0);
    const avg = ps.reduce((s, p) => s + p.morale, 0) / ps.length;
    const motiv = { O: S.coaches[t.oc] && S.coaches[t.oc].trait === 'Motivator', D: S.coaches[t.dc] && S.coaches[t.dc].trait === 'Motivator' };
    for (const p of ps) {
      let d = team; const whys = [];
      if (team) whys.push([team, why]);
      const exp = MORALE.expects(p);
      if (p.injury > 0) { d -= 1; whys.push([-1, 'Hurt and sitting out']); }
      else if (st.has(p.id)) {
        d += exp === 'backup' ? 1.5 : 0.5; if (exp === 'backup' && (p.gsRun || 0) < 3) whys.push([1.5, 'Loving the bigger role']);
        MORALE.setf(p, 'gsRun', Math.min(99, (p.gsRun || 0) + 1)); delete p.benchRun; if (p.gsRun >= 6 && exp !== 'starter') MORALE.setExpect(p, 'starter');
      } else {
        MORALE.setf(p, 'benchRun', Math.min(99, (p.benchRun || 0) + 1)); delete p.gsRun;
        if (exp === 'starter' && p.ovr >= 60) { const x = p.benchRun <= 3 ? -3 : -2; d += x; whys.push([x, p.benchRun <= 3 ? 'Lost his starting job' : 'Wants his starting job back']); if (p.benchRun >= 10) MORALE.setExpect(p, null); }
        else if (exp !== 'backup' && p.ovr >= 65 && p.age >= 24 && worstStarter[p.pos] != null && p.ovr >= worstStarter[p.pos] - 2) { d -= 2; whys.push([-2, 'Wants more snaps']); }
        if (p.benchRun >= 14 && exp !== 'starter' && exp !== 'backup') MORALE.setExpect(p, 'backup');   // he's settled into the role
      }
      if (p.ovr >= 72 && (p.contract.yearsLeft || 0) >= 1 && p.contract.salary < 0.6 * marketValue(p)) { d -= 1; whys.push([-1, 'Feels underpaid']); }
      if (leader && p.morale < 50 && !p.traits.includes('Leader')) { d += 1; whys.push([1, 'A team leader picked him up']); }
      if (motiv[OFF_POS.includes(p.pos) ? 'O' : 'D'] && p.morale < 60) { d += 1; whys.push([1, 'His coordinator keeps him going']); }
      if (p.tradeReq && !p.onBlock) { d -= 1; whys.push([-1, 'Still waiting on his trade request']); }
      // veterans take it in stride, young players swing more
      d *= MORALE.steadiness(p);
      // the locker room and time: drift toward the team's mood and toward the middle
      d += (avg - p.morale) * 0.06 + (MORALE.MID - p.morale) * 0.04;
      p.morale = clamp(Math.round(p.morale + d), 0, 100);
      if (t.abbr === S.user) for (const [x, w] of whys) MORALE.note(p, x, w);
      // trade requests: three straight games miserable
      MORALE.setf(p, 'lowWeeks', p.morale < 25 ? (p.lowWeeks || 0) + 1 : 0);
      if (!p.tradeReq && p.lowWeeks >= 3 && p.ovr >= 60 && !isPlayoff) { p.tradeReq = S.season; if (t.abbr === S.user) MORALE.note(p, 0.001, 'Asked to be traded'); }
      else if (p.tradeReq && p.morale >= 45) delete p.tradeReq;
    }
  },
  // the user's locker room at a glance: mood, label and the players worth knowing about
  report(t) {
    const ps = teamPlayers(t), m = Math.round(teamMorale(t));
    const st = new Set(starterList(t).map(p => p.id));
    const issues = ps.filter(p => p.tradeReq || p.morale < 40).sort((a, b) => (b.tradeReq ? 1 : 0) - (a.tradeReq ? 1 : 0) || (st.has(b.id) ? 1 : 0) - (st.has(a.id) ? 1 : 0) || a.morale - b.morale);
    const happy = ps.filter(p => p.morale >= 85).length;
    return { m, label: MORALE.teamLabel(m), issues, happy, n: ps.length };
  },
  // ---- where he comes from: his last stop shapes how he arrives and what he expects ----
  // career role from games started per season (gp counts starts): starter ~9+ a year, backup under 4
  careerRole(p) { const y = Math.max(1, p.yearsPro || 0), r = ((p.stats && p.stats.career && p.stats.career.gp) || 0) / y; return (p.yearsPro || 0) >= 2 && r >= 9 ? 'starter' : (p.yearsPro || 0) >= 3 && r < 4 ? 'backup' : null; },
  // his most recent stretch: this season on the team he's leaving (once a few games are in), else last season
  history(p, from) {
    if (from && from.rec) { const g = (from.rec.w || 0) + (from.rec.l || 0) + (from.rec.t || 0); if (g >= 3) return { team: from.abbr, w: from.rec.w, l: from.rec.l, starter: (p.stats.season.gp || 0) >= 0.6 * g, season: S.season, now: true }; }
    const q = p.prev; if (Array.isArray(q) && q[3]) return { team: q[0], season: q[1], starter: q[2] >= 0.5 * q[3], w: q[4], l: q[5] };
    return null;
  },
  expects(p) { return p.expect === undefined ? MORALE.careerRole(p) : p.expect || null; },
  setExpect(p, v) { v = v || null; if (v === MORALE.careerRole(p)) delete p.expect; else p.expect = v || 0; },
  // every way onto a roster: trade, signing, draft, expansion draft
  arrive(p, to, how, from) {
    const before = p.morale, h = how === 'draft' ? null : MORALE.history(p, from), notes = [];
    for (const k of ['moodLog', 'tradeReq', 'lowWeeks', 'gsRun', 'benchRun', 'arrival']) delete p[k];
    if (how === 'draft') { p.morale = 72; MORALE.setExpect(p, null); notes.push([2, 'Drafted: thrilled to be here']); }
    else {
      const role = h ? (h.starter ? 'starter' : 'backup') : null;
      if (h && h.l >= h.w + 3) notes.push([4, `Fresh start after ${h.w}–${h.l} in ${h.team}`]);
      else if (h && h.starter && h.w >= h.l + 4) notes.push([-2, `Misses the winning team in ${h.team}`]);
      if (role === 'backup') {
        const worst = Math.min(...starterList(to).filter(x => x.pos === p.pos && x.id !== p.id).map(x => x.ovr), 99);
        if (p.ovr >= worst - 1) notes.push([3, 'Sees a bigger role here']);
      }
      MORALE.setExpect(p, role === 'starter' || MORALE.careerRole(p) === 'starter' ? 'starter' : MORALE.careerRole(p) === 'backup' || (role === 'backup' && (p.yearsPro || 0) >= 4) ? 'backup' : null);
      for (const [d, w] of notes) p.morale = clamp(Math.round(p.morale + d), 0, 100);
    }
    const from_ = how === 'draft' ? 'the draft' : from ? from.abbr : p.lastTeam ? p.lastTeam : 'free agency';
    if (to.abbr === S.user) p.arrival = { how, from: from_, s: S.season, w: S.phase === 'REGULAR' ? S.week : 0, before: Math.round(before), after: p.morale, rec: h ? `${h.w}–${h.l}` : null, role: h ? (h.starter ? 'starter' : 'backup') : null, hteam: h ? h.team : null };
    if (to.abbr === S.user) { MORALE.note(p, 0.001, how === 'trade' ? `Traded here from ${from_}` : how === 'draft' ? 'Drafted' : how === 'expansion draft' ? 'Taken in the expansion draft' : `Signed from ${from_}`); for (const [d, w] of notes) MORALE.note(p, d, w); }
  },
  // how much a game's events move him: veterans steady, rookies swing
  steadiness(p) { const y = p.yearsPro || 0; return y >= 8 ? 0.7 : y >= 4 ? 0.85 : y <= 1 ? 1.2 : 1; },
  lastWhy(p) { const L = p.moodLog || []; for (let i = L.length - 1; i >= 0; i--) if (L[i].d < 0) return L[i].why; return null; },
  // the reason that fits his mood now: the latest good thing for happy players, the latest bad thing otherwise
  moodWhy(p) { const L = p.moodLog || [], up = p.morale >= 60 && !p.tradeReq; for (let i = L.length - 1; i >= 0; i--) if (up ? L[i].d > 0.01 : L[i].d < 0) return L[i].why; return null; },
};
function teamMorale(t) {
  const ps = teamPlayers(t); if (!ps.length) return 70;
  const leader = ps.some(p => p.traits.includes('Leader')) ? 5 : 0;
  return ps.reduce((s, p) => s + p.morale, 0) / ps.length + leader;
}
function coachBonus(c) { if (!c) return -3; return (c.rating - 60) / 5 + (c.trait === 'Old School' ? 2 : 0); }
function sideMorale(t, side) {
  const c = S.coaches[side === 'O' ? t.oc : t.dc];
  return teamMorale(t) + (c && c.trait === 'Motivator' ? 5 : 0);
}
function teamRatings(t) {
  const st = starters(t);
  const wavg = list => { let s = 0, w = 0; for (const [p, k] of list) if (p) { s += p.ovr * k; w += k; } return w ? s / w : 40; };
  const off = wavg([[st.QB[0], 2], [st.RB[0], 1], ...st.WR.map(p => [p, 1]), ...st.OL.map(p => [p, 0.8])]);
  const def = wavg([...st.DL.map(p => [p, 1]), ...st.LB.map(p => [p, 1]), ...st.CB.map(p => [p, 1.1]), ...st.S.map(p => [p, 1.1])]);
  const offense = off + coachBonus(S.coaches[t.oc]) + (sideMorale(t, 'O') - MORALE.MID) / 10;
  const defense = def + coachBonus(S.coaches[t.dc]) + (sideMorale(t, 'D') - MORALE.MID) / 10;
  return { offense, defense, overall: Math.round((off + def) / 2), st };
}
function schemeMult(c) { return !c ? 0 : c.trait === 'Innovator' ? 1.5 : c.trait === 'Old School' ? 0.75 : 1; }
// One simulated drive. Returns {result:'TD'|'FG'|'TO'|'PUNT', pts, plays, yds, line}
function simDrive(off, def, shortField, statsOn, mods) {
  const ro = off._r || teamRatings(off), rd = def._r || teamRatings(def);
  const diff = clamp(ro.offense - rd.defense, -30, 30);
  let pTD = clamp(0.28 + 0.011 * diff, 0.06, 0.60), pFG = clamp(0.18 + 0.003 * diff, 0.08, 0.28), pTO = clamp(0.11 - 0.004 * diff, 0.03, 0.24);
  const oc = S.coaches[off.oc], dc = S.coaches[def.dc];
  const om = schemeMult(oc), dm = schemeMult(dc);
  if (oc) {
    if (oc.scheme === 'Air Raid') { pTD += 0.02 * om; pTO += 0.01 * om; }
    if (oc.scheme === 'Ground & Pound') { pTO -= 0.01 * om; pFG += 0.02 * om; }
    if (oc.scheme === 'West Coast') { pTD += 0.01 * om; pTO -= 0.01 * om; }
    if (oc.scheme === 'Spread Option') { pTD += 0.02 * om; }
  }
  if (dc) {
    if (dc.scheme === 'Blitz Heavy') { pTO += 0.03 * dm; pTD += 0.02 * dm; }
    if (dc.scheme === 'Cover 2') { pTD -= 0.02 * dm; pFG += 0.02 * dm; }
    if (dc.scheme === 'Man Press') { pTO += 0.01 * dm; }
    if (dc.scheme === "Bend Don't Break") { pTD -= 0.04 * dm; pFG += 0.03 * dm; }
  }
  const kk = ro.st.K && ro.st.K[0]; if (kk) pFG *= 0.8 + 0.4 * clamp((kk.ovr - 50) / 45, 0, 1);
  if (shortField) pTD += 0.10;
  if (mods) { pTD += mods.td || 0; pFG += mods.fg || 0; pTO += mods.to || 0; }
  pTD = Math.max(0.03, pTD); pFG = Math.max(0.03, pFG); pTO = Math.max(0.02, pTO);
  let pP = 1 - pTD - pFG - pTO;
  if (pP < 0.05) { const k = 0.95 / (pTD + pFG + pTO); pTD *= k; pFG *= k; pTO *= k; pP = 0.05; }
  const result = weighted([['TD', pTD], ['FG', pFG], ['TO', pTO], ['PUNT', pP]]);
  const plays = ri(4, 13);
  const yds = result === 'TD' ? ri(45, 80) : result === 'FG' ? ri(30, 60) : result === 'TO' ? ri(0, 40) : ri(5, 35);
  const pts = result === 'TD' ? 7 : result === 'FG' ? 3 : 0;
  let line = '';
  if (statsOn) line = creditDrive(off, def, ro.st, rd.st, result, yds);
  return { result, pts, plays, yds, line };
}
function creditDrive(off, def, so, sd, result, yds) {
  const qb = so.QB[0], rb = so.RB[0];
  const targets = [...so.WR, rb].filter(Boolean);
  const passYds = Math.round(yds * rf(0.45, 0.75)), rushYds = yds - passYds;
  const add = (p, k, v) => { if (p) { p.stats.season[k] += v; p.stats.career[k] += v; } };
  const att = ri(2, 7), comp = Math.max(1, att - ri(0, 3));
  add(qb, 'att', att); add(qb, 'comp', comp); add(qb, 'passYds', passYds); add(rb, 'rushYds', rushYds);
  let left = passYds, catches = [];
  for (let i = 0; i < comp; i++) {
    const r = weighted(targets.map(p => [p, p.ovr * (p.pos === 'RB' ? 0.5 : 1)]));
    const y = i === comp - 1 ? left : Math.round(left * rf(0.2, 0.6));
    left -= y; add(r, 'rec', 1); add(r, 'recYds', y); catches.push([r, y]);
  }
  const defs = [...sd.DL, ...sd.LB, ...sd.CB, ...sd.S].filter(Boolean);
  for (let i = 0; i < ri(3, 8); i++) add(weighted(defs.map(p => [p, (p.ratings.TAK || 50)])), 'tkl', 1);
  if (chance(0.3)) add(weighted([...sd.DL, ...sd.LB].filter(Boolean).map(p => [p, p.ratings.PRS || 50])), 'sacks', 1);
  let line = '';
  const big = catches.sort((a, b) => b[1] - a[1])[0];
  if (result === 'TD') {
    if (chance(0.6) && big) { add(qb, 'passTD', 1); add(big[0], 'recTD', 1); line = `${playerName(big[0], true)} ${Math.max(1, Math.min(big[1], ri(3, 35)))}-yd TD catch`; }
    else { add(rb, 'rushTD', 1); line = `${playerName(rb, true)} ${ri(1, 25)}-yd TD run`; }
  } else if (result === 'TO') {
    if (chance(0.6)) { add(qb, 'int', 1); const dp = weighted([...sd.CB, ...sd.S, ...sd.LB].filter(Boolean).map(p => [p, p.ratings.COV || 50])); add(dp, 'defInt', 1); line = `Intercepted by ${playerName(dp, true)}`; }
    else line = 'Fumble recovered by ' + def.abbr;
  } else if (result === 'FG') line = 'Field goal is good';
  else line = big ? `${playerName(big[0], true)} ${big[1]}-yd catch, then a punt` : 'Three and out, punt';
  return line;
}
// Full CPU-vs-CPU (or quick-sim) game
function simGame(g, isPlayoff) {
  const home = S.teams[g.home], away = S.teams[g.away];
  home._r = teamRatings(home); away._r = teamRatings(away);
  home._r.offense += 1.5; home._r.defense += 1.0;                                 // small home edge
  let hs = 0, as = 0, short = [false, false];
  const wm = typeof WEATHER !== 'undefined' ? WEATHER.simMods(WEATHER.forGame(g)) : undefined;
  let off = chance(0.5) ? 0 : 1;
  for (let d = 0; d < 12; d++) {
    const o = off === 0 ? home : away, de = off === 0 ? away : home;
    const r = simDrive(o, de, short[off], true, wm);
    if (off === 0) hs += r.pts; else as += r.pts;
    short[1 - off] = r.result === 'TO' && chance(0.6);
    short[off] = false;
    off = 1 - off;
  }
  let ot = 0;
  while (hs === as && (isPlayoff || ot < 1)) {
    const a = simDrive(home, away, false, true, wm), b = simDrive(away, home, false, true, wm);
    hs += a.pts; as += b.pts; ot++;
    if (ot > 10) { hs += 3; break; }
  }
  delete home._r; delete away._r;
  return { hs, as };
}

/* =====================================================================
   Week processing
   ===================================================================== */
function currentGames() {
  if (S.phase === 'REGULAR') return S.schedule[S.week - 1] || [];
  if (S.phase === 'PLAYOFFS' && S.playoffs) return S.playoffs.rounds[S.playoffs.round] || [];
  return [];
}
function userGame() { return currentGames().find(g => g.home === S.user || g.away === S.user) || null; }
function finishGame(g, hs, as, isPlayoff, userTDs) {
  g.hs = hs; g.as = as; g.played = true;
  const home = S.teams[g.home], away = S.teams[g.away];
  for (const t of [home, away]) for (const p of starterList(t)) { p.stats.season.gp++; p.stats.career.gp++; }
  if (!isPlayoff) {
    const hr = home.rec, ar = away.rec, sameDiv = home.div === away.div;
    hr.pf += hs; hr.pa += as; ar.pf += as; ar.pa += hs;
    if (hs > as) { hr.w++; ar.l++; if (sameDiv) { hr.dw++; ar.dl++; } hr.streak = Math.max(1, hr.streak + 1); ar.streak = Math.min(-1, ar.streak - 1); }
    else if (as > hs) { ar.w++; hr.l++; if (sameDiv) { ar.dw++; hr.dl++; } ar.streak = Math.max(1, ar.streak + 1); hr.streak = Math.min(-1, hr.streak - 1); }
    else { hr.t++; ar.t++; hr.streak = 0; ar.streak = 0; }
    S.results.push({ season: S.season, week: g.week, home: g.home, away: g.away, hs, as });
  }
  // money
  const gateMult = [1, 1.10, 1.20, 1.35][home.facilities.stadium];
  ledger(home, m2(CONFIG.GATE * home.fanHype * gateMult), `Home gate vs ${away.abbr}`);
  ledger(away, CONFIG.AWAY_SHARE, `Away share at ${home.abbr}`);
  if (isPlayoff) { ledger(home, CONFIG.PLAYOFF_GAME, 'Playoff game'); ledger(away, CONFIG.PLAYOFF_GAME, 'Playoff game'); }
  const winner = hs > as ? home : as > hs ? away : null, loser = winner === home ? away : winner === away ? home : null;
  if ((g.home === S.user || g.away === S.user) && typeof CC !== 'undefined') { const me = S.teams[S.user]; g.cc = CC.afterGame(winner === me, isPlayoff, userTDs != null ? userTDs : Math.floor((g.home === S.user ? hs : as) / 7)); }
  if (winner) ledger(winner, CONFIG.WIN_BONUS, 'Win bonus');
  for (const [t, pts, opp] of [[home, hs, as], [away, as, hs]]) {
    const tds = t.abbr === S.user && userTDs != null ? userTDs : Math.floor(pts / 7);
    if (tds > 0) ledger(t, m2(tds * CONFIG.TD_BONUS), `TD bonuses (${tds})`);
    // fan hype
    const won = pts > opp, lost = pts < opp;
    let dh = 0;
    if (t.fans === 'Loyal') dh = won ? 0.02 : lost ? -0.02 : 0;
    if (t.fans === 'Fair-weather') dh = won ? 0.06 : lost ? -0.06 : 0;
    if (t.fans === 'Demanding') dh = won ? 0.02 : lost ? -0.06 : 0;
    if (t.fans === 'Rowdy') dh = won ? 0.04 : lost ? -0.04 : 0;
    if (pts - opp >= 21) dh += 0.03;
    t.fanHype = m2(clamp(t.fanHype + dh, 0.5, 1.5));
    MORALE.afterGame(t, pts, opp, isPlayoff);
    // injuries
    const medMult = [1, 0.8, 0.65, 0.5][t.facilities.med];
    for (const p of starterList(t)) {
      if (p.traits.includes('Iron Man')) continue;
      const ch = CONFIG.INJURY_CHANCE * medMult * (p.traits.includes('Glass') ? 2 : 1);
      if (chance(ch)) {
        p.injury = weighted(CONFIG.INJURY_WEEKS) + 1;           // +1: decremented at week end
        if (t.facilities.med >= 2) p.injury = Math.max(1, p.injury - 1);
        if (t.abbr === S.user || p.ovr >= 80) addNews(`${t.abbr} ${p.pos} ${playerName(p, true)} injured (${p.injury - 1 || 1} wk).`);
      }
    }
  }
  // Diva morale
  for (const t of [home, away]) { const st = new Set(starterList(t).map(p => p.id)); for (const p of teamPlayers(t)) if (p.traits.includes('Diva') && !st.has(p.id) && p.injury <= 0) MORALE.add(p, -6, 'Diva: not starting'); }
  if (winner && (winner.abbr === S.user || loser.abbr === S.user || Math.abs(hs - as) >= 24))
    addNews(`${cityLabel(winner)} ${Math.max(hs, as)}, ${cityLabel(loser)} ${Math.min(hs, as)}${isPlayoff ? ' (playoffs)' : ''}.`);
}
function starterList(t) { const st = starters(t); return POS.flatMap(pos => st[pos]); }
// Sim everything left in the current week, then advance. If userResult provided, it's the user's played game.
function advanceWeek(userResult) {
  const isPlayoff = S.phase === 'PLAYOFFS';
  for (const g of currentGames()) {
    if (g.played) continue;
    if (userResult && (g.home === S.user || g.away === S.user)) finishGame(g, userResult.hs, userResult.as, isPlayoff, userResult.userTDs);
    else { const r = simGame(g, isPlayoff); finishGame(g, r.hs, r.as, isPlayoff); }
  }
  weekEnd();
  if (typeof tradeTick === 'function' && S.phase === 'REGULAR') tradeTick();
  if (S.phase === 'REGULAR') {
    if (S.week >= seasonWeeks()) startPlayoffs(); else { S.week++; if (S.week % (S.pro ? 2 : 3) === 0) { const vets = S.pro ? addStarFAs(ri(1, 2), 72, 82) : addStarFAs(ri(1, 2), 70, 80); const t = pick(Object.values(S.teams).filter(x => x.abbr !== S.user)); addNews(`${cityLabel(t)} released ${vets.map(p => `${p.pos} ${playerName(p, true)} (${p.ovr})`).join(', ').replace(/, ([^,]*)$/, ' and $1')} in a cap move. ${vets.length > 1 ? 'They\'re' : 'He\'s'} a free agent.`); S.vetDrop = { week: S.week, ids: vets.map(p => p.id), team: t.abbr }; } }
  } else if (S.phase === 'PLAYOFFS') advancePlayoffs();
  S.lastPlayed = Date.now();
}
function weekEnd() {
  for (const t of Object.values(S.teams)) {
    ledger(t, CONFIG.TV, 'TV revenue');
    ledger(t, -CONFIG.OPERATING, 'Operating costs (travel, staff, stadium)');
    for (const slot of ['oc', 'dc', 'stc']) { const c = S.coaches[t[slot]]; if (c && S.phase === 'REGULAR') ledger(t, -m2(c.salary / seasonWeeks()), `${c.role} salary (${c.lastName})`); }
    t.sp = Math.min(CONFIG.SP_MAX, t.sp + CONFIG.SP_WEEKLY + [0, 4, 8, 12][t.facilities.scout]);
    for (const p of teamPlayers(t)) if (p.injury > 0) p.injury--;
    if (S.phase === 'REGULAR' && S.week % 4 === 0) {
      for (const p of starterList(t)) if (p.age <= 25) { growPlayer(p, 1); }
    }
    if (t.abbr !== S.user) cpuManage(t, false);
    else refreshDepth(t);
    t.owner = clamp(Math.round(50 + 4 * (t.rec.w - t.rec.l) + (t.cash > 0 ? 5 : -15) + (t.fanHype - 1) * 30), 0, 100);
  }
}
function growPlayer(p, pts) {
  const keys = Object.keys(WEIGHTS[p.pos]);
  for (let i = 0; i < Math.abs(pts); i++) {
    const k = chance(0.6) ? weighted(keys.map(x => [x, WEIGHTS[p.pos][x]])) : pick(RAT);
    if (pts > 0 && (k === 'SPD' || k === 'ACC') && p.age > 27) continue;
    p.ratings[k] = clamp(p.ratings[k] + Math.sign(pts) * 1, 25, 99);
  }
  const before = p.ovr; recalcOvr(p);
  if (pts > 0 && p.ovr > Math.max(p.potential, before)) { p.potential = p.ovr; }
}
/* ---------- Standings & playoffs ---------- */
function standings(div) {
  const teams = Object.values(S.teams).filter(t => !div || t.div === div);
  return teams.sort((a, b) => cmpTeams(a, b));
}
function winPct(t) { const g = t.rec.w + t.rec.l + t.rec.t; return g ? (t.rec.w + 0.5 * t.rec.t) / g : 0; }
function cmpTeams(a, b) {
  const d = winPct(b) - winPct(a); if (Math.abs(d) > 1e-9) return d;
  const h2h = S.results.filter(r => r.season === S.season && ((r.home === a.abbr && r.away === b.abbr) || (r.home === b.abbr && r.away === a.abbr)));
  let aw = 0, bw = 0; for (const r of h2h) { const aS = r.home === a.abbr ? r.hs : r.as, bS = r.home === b.abbr ? r.hs : r.as; if (aS > bS) aw++; else if (bS > aS) bw++; }
  if (aw !== bw) return bw - aw;
  const pd = (b.rec.pf - b.rec.pa) - (a.rec.pf - a.rec.pa); if (pd) return pd;
  if (b.rec.pf !== a.rec.pf) return b.rec.pf - a.rec.pf;
  return a.abbr < b.abbr ? -1 : 1;                                              // deterministic "coin flip"
}
function playoffSize(n) { return n <= 10 ? 4 : n <= 16 ? 6 : n <= 24 ? 8 : 12; }
function roundLabel(left) { return left <= 2 ? 'Continental Cup' : left <= 4 ? 'Semifinal' : left <= 8 ? 'Quarterfinal' : 'Wild Card'; }
// Division winners are seeded first, then the best remaining records (wild cards)
function confsOf() { const c = []; for (const t of Object.values(S.teams)) if (t.conf && !c.includes(t.conf)) c.push(t.conf); return c; }
function proPlayoffs() { return !!(S.pro && confsOf().length === 2); }
function seeds() {
  if (proPlayoffs()) {          // 7 per conference: division winners first, then three wild cards
    return confsOf().flatMap(c => {
      const winners = leagueDivs().map(d => standings(d)[0]).filter(t => t.conf === c).sort(cmpTeams);
      return winners.concat(standings().filter(t => t.conf === c && !winners.includes(t))).slice(0, 7);
    });
  }
  const P = playoffSize(nTeams());
  const winners = leagueDivs().map(d => standings(d)[0]).sort(cmpTeams).slice(0, P);
  const rest = standings().filter(t => !winners.includes(t));
  return winners.concat(rest).slice(0, P);
}
// Suggestion #59: clinch / elimination marks for the standings.
//   z = clinched the No. 1 seed (top of the conference, or of the league), y = clinched the division,
//   x = clinched a playoff spot, e = eliminated. Worked out conservatively from the games left (a mark is only
//   shown when no result can undo it; ties on record don't count as clinched since tiebreakers could go either way).
function clinchMarks() {
  const out = {}, teams = Object.values(S.teams);
  if (S.playoffs && S.playoffs.seeds) {            // the field is set: read it off the seeds
    const sd = S.playoffs.seeds, pro = proPlayoffs();
    const divWin = new Set(leagueDivs().map(d => (standings(d)[0] || {}).abbr));
    for (const t of teams) {
      const i = sd.indexOf(t.abbr);
      if (i < 0) { out[t.abbr] = 'e'; continue; }
      const top = pro ? sd.filter(a => S.teams[a].conf === t.conf)[0] === t.abbr : i === 0;
      out[t.abbr] = top ? 'z' : divWin.has(t.abbr) ? 'y' : 'x';
    }
    return out;
  }
  if (S.phase !== 'REGULAR') return out;
  const left = {}; for (const t of teams) left[t.abbr] = 0;
  for (const wk of S.schedule) for (const g of wk) if (!g.played) { left[g.home]++; left[g.away]++; }
  const pctAt = (t, extraW) => { const g = t.rec.w + t.rec.l + t.rec.t + left[t.abbr]; return g ? (t.rec.w + 0.5 * t.rec.t + extraW) / g : 0; };
  const lo = t => pctAt(t, 0), hi = t => pctAt(t, left[t.abbr]);
  const pro = proPlayoffs(), P = pro ? 7 : playoffSize(teams.length);
  const pool = t => pro ? teams.filter(o => o.conf === t.conf) : teams;
  for (const t of teams) {
    const others = pool(t).filter(o => o !== t), rivals = teams.filter(o => o !== t && o.div === t.div);
    const nDivs = new Set(pool(t).map(o => o.div)).size;
    const divClinched = rivals.every(o => hi(o) < lo(t));
    const canWinDiv = !rivals.some(o => lo(o) > hi(t));
    const atOrAbove = others.filter(o => hi(o) >= lo(t)).length;          // teams that could still finish level or ahead
    const surelyAbove = others.filter(o => lo(o) > hi(t)).length;         // teams sure to finish ahead
    let m = '';
    if (divClinched && others.every(o => hi(o) < lo(t))) m = 'z';
    else if (divClinched && nDivs <= P) m = 'y';
    else if (atOrAbove + (nDivs - 1) < P) m = 'x';
    else if (!canWinDiv && surelyAbove >= P) m = 'e';
    out[t.abbr] = m;
  }
  return out;
}
// Highest remaining seed plays the lowest (NFL reseeding)
function pairRound(alive, round) {
  if (proPlayoffs() && alive.length > 2) {   // conference brackets until the Cup final
    const label = { 12: 'Wild Card', 8: 'Divisional round', 4: 'Conference final' }[alive.length] || roundLabel(alive.length), games = [];
    for (const c of confsOf()) {
      const list = alive.filter(a => S.teams[a].conf === c);
      while (list.length > 1) { const hi = list.shift(), lo = list.pop(); games.push({ home: hi, away: lo, week: seasonWeeks() + round + 1, played: false, hs: 0, as: 0, label }); }
    }
    return games;
  }
  if (proPlayoffs()) alive = alive.slice().sort((a, b) => cmpTeams(S.teams[a], S.teams[b]));
  const games = [], list = alive.slice(), label = roundLabel(alive.length);
  while (list.length > 1) { const hi = list.shift(), lo = list.pop(); games.push({ home: hi, away: lo, week: seasonWeeks() + round + 1, played: false, hs: 0, as: 0, label }); }
  return games;
}
function startPlayoffs() {
  const sd = seeds().map(t => t.abbr);
  S.phase = 'PLAYOFFS';
  if (proPlayoffs()) {
    const byeList = confsOf().map(c => sd.find(a => S.teams[a].conf === c));
    S.playoffs = { seeds: sd, round: 0, byes: byeList, rounds: [pairRound(sd.filter(a => !byeList.includes(a)), 0)] };
    for (const t of Object.values(S.teams)) t.lastPlayoff = sd.includes(t.abbr);
    addNews(`Playoffs set. ${confsOf().map(c => c + ': ' + sd.filter(a => S.teams[a].conf === c).map((a, i) => (i + 1) + '. ' + a).join(', ')).join('. ')}. Each No. 1 seed gets a bye.`);
    return;
  }
  let B = 2; while (B < sd.length) B *= 2;
  const byes = B - sd.length;
  S.playoffs = { seeds: sd, round: 0, byes: sd.slice(0, byes), rounds: [pairRound(sd.slice(byes), 0)] };
  for (const t of Object.values(S.teams)) t.lastPlayoff = sd.includes(t.abbr);
  addNews(`Playoffs set: ${sd.map((a, i) => (i + 1) + '. ' + a).join(', ')}${byes ? ` (top ${byes} get a bye)` : ''}.`);
}
function advancePlayoffs() {
  const P = S.playoffs, games = P.rounds[P.round];
  const winners = games.map(g => g.hs > g.as ? g.home : g.away);
  const alive = (P.round === 0 ? (P.byes || []) : []).concat(winners).sort((x, y) => P.seeds.indexOf(x) - P.seeds.indexOf(y));
  if (alive.length > 1) {
    P.round++; P.rounds.push(pairRound(alive, P.round));
    const g = P.rounds[P.round];
    if (alive.length === 2) addNews(`The Continental Cup: ${cityLabel(S.teams[g[0].home])} vs ${cityLabel(S.teams[g[0].away])}!`);
    return;
  }
  const g = games[0], champ = alive[0], runner = champ === g.home ? g.away : g.home;
  ledger(S.teams[champ], CONFIG.CUP_WIN, 'Continental Cup champions!');
  S.teams[champ].cups.push(S.season);
  P.champion = champ; P.runnerUp = runner;
  S.history.champions.push({ season: S.season, champ, runner, score: `${Math.max(g.hs, g.as)}-${Math.min(g.hs, g.as)}` });
  addNews(`🏆 ${teamLabel(S.teams[champ])} win the Continental Cup!`);
  startOffseason();
}

/* =====================================================================
   16/18. OFFSEASON: awards, retirements, progression, contracts, draft, FA
   ===================================================================== */
function computeAwards() {
  const all = Object.values(S.players).filter(p => p.teamId);
  const st = p => p.stats.season;
  const offScore = p => st(p).passYds * 0.04 + st(p).passTD * 4 - st(p).int * 2 + st(p).rushYds * 0.1 + st(p).rushTD * 6 + st(p).recYds * 0.1 + st(p).recTD * 6;
  const defScore = p => st(p).tkl + st(p).sacks * 4 + st(p).defInt * 5;
  const best = (arr, f) => arr.slice().sort((a, b) => f(b) - f(a))[0];
  const winBoost = p => offScore(p) * (0.8 + winPct(S.teams[p.teamId]) * 0.4);
  const mvp = best(all, winBoost), opoy = best(all.filter(p => p !== mvp), offScore);
  const dpoy = best(all.filter(p => DEF_POS.includes(p.pos)), defScore);
  const roy = best(all.filter(p => p.yearsPro === 0), p => offScore(p) + defScore(p) * 2);
  const coaches = Object.values(S.coaches).filter(c => c.teamId);
  const coy = best(coaches, c => winPct(S.teams[c.teamId]) * 100 + c.rating / 10);
  const allPro = {};
  for (const pos of POS) allPro[pos] = all.filter(p => p.pos === pos).sort((a, b) => (offScore(b) + defScore(b) * 3 + b.ovr) - (offScore(a) + defScore(a) * 3 + a.ovr)).slice(0, CONFIG.STARTERS[pos]).map(p => desc(p));
  function desc(p) { return p ? `${playerName(p)} (${p.pos}, ${p.teamId})` : '—'; }
  const aw = { season: S.season, MVP: desc(mvp), OPOY: desc(opoy), DPOY: desc(dpoy), ROY: desc(roy), COY: coy ? `${coy.firstName} ${coy.lastName} (${coy.role}, ${coy.teamId})` : '—', allPro };
  S.history.awards.push(aw);
  return aw;
}
function startOffseason() {
  S.lastAwards = computeAwards();
  S.phase = 'AWARDS';
}
// Run the bulk offseason processing (called when the user leaves the awards screen)
function runOffseasonProcessing() {
  const report = { retired: [], progressed: [], expiring: [], dev: [], myRetired: [], leagueRetired: [], coachesLost: [] };
  { // season recap for the review screen
    const ut = S.teams[S.user], P = S.playoffs;
    report.season = S.season; report.rec = { w: ut.rec.w, l: ut.rec.l, t: ut.rec.t || 0, pf: ut.rec.pf, pa: ut.rec.pa }; report.capOld = S.cap;
    const rank = standings().findIndex(t => t.abbr === S.user) + 1, n = Object.keys(S.teams).length;
    if (P && P.champion === S.user) report.finish = 'Won the Continental Cup';
    else if (P && P.runnerUp === S.user) report.finish = 'Lost in the Continental Cup final';
    else if (P && P.seeds && P.seeds.includes(S.user)) { let lab = 'playoffs'; for (const r of P.rounds) for (const g of r) if ((g.home === S.user || g.away === S.user) && g.played) lab = g.label || lab; report.finish = 'Lost in the ' + lab; }
    else report.finish = `Missed the playoffs (${rank} of ${n})`;
  }
  // retirements
  for (const p of Object.values(S.players)) {
    if (p.prospect) continue;
    let ch = 0;
    if (p.age >= 33) ch = 0.25 + 0.10 * (p.age - 33);
    if (p.ovr < 55 && p.yearsPro >= 6) ch = Math.max(ch, 0.30);
    if (!p.teamId && p.age >= 31) ch = Math.max(ch, 0.4);
    if (chance(ch)) {
      if (p.teamId === S.user || p.ovr >= 80) report.retired.push(`${playerName(p)} (${p.pos}, ${p.teamId || 'FA'})`);
      if (p.teamId === S.user) report.myRetired.push(`${p.pos} ${playerName(p)} (age ${p.age})`); else if (p.ovr >= 78) report.leagueRetired.push(`${playerName(p)} (${p.pos}, ${p.teamId || 'FA'})`);
      if (p.teamId) { const t = S.teams[p.teamId]; t.roster = t.roster.filter(x => x !== p.id); }
      NAMESET.delete(p.firstName + ' ' + p.lastName);
      delete S.players[p.id];
    }
  }
  // progression & aging
  for (const p of Object.values(S.players)) {
    const t = p.teamId ? S.teams[p.teamId] : null;
    let pts = p.age <= 23 ? ri(4, 8) : p.age <= 26 ? ri(2, 5) : p.age <= 29 ? ri(-1, 2) : p.age <= 31 ? ri(-3, 0) : ri(-6, -2);
    if (t) {
      pts += t.facilities.train;
      const c = S.coaches[OFF_POS.includes(p.pos) ? t.oc : t.dc];
      if (c && c.trait === 'Mentor' && p.age <= 24) pts += 1;
    }
    if (p.traits.includes('Gym Rat')) pts += 1;
    if (t) pts += MORALE.devAdj(p);   // happy players put in the work; miserable ones don't
    if (pts > 0 && p.ovr >= p.potential) pts = Math.min(pts, 1);
    const before = p.ovr;
    // points are rating points; ~1.5 rating points per OVR in weighted keys
    growPlayer(p, Math.round(pts * 1.5));
    if (p.age >= 30) for (const k of ['SPD', 'ACC']) p.ratings[k] = clamp(p.ratings[k] - ri(1, 3), 25, 99);
    recalcOvr(p);
    if (p.teamId === S.user && Math.abs(p.ovr - before) >= 3) report.progressed.push(`${playerName(p, true)} ${before} → ${p.ovr}`);
    if (p.teamId === S.user && p.ovr !== before) report.dev.push({ name: playerName(p, true), pos: p.pos, age: p.age + 1, before, after: p.ovr });
    p.age++; p.yearsPro++;
    if (t) p.prev = [t.abbr, S.season, p.stats.season.gp || 0, (t.rec.w || 0) + (t.rec.l || 0) + (t.rec.t || 0), t.rec.w, t.rec.l];   // last season: team, season, starts, games, W, L
    p.stats.season = emptyStats(); p.injury = 0; p.offers = 0; p.spurned = 0;
    p.morale = Math.round((p.morale + 70) / 2); delete p.lowWeeks; if (p.moodLog) { p.moodLog = p.moodLog.filter(x => x.s >= S.season); if (!p.moodLog.length) delete p.moodLog; }
  }
  // contracts
  for (const t of Object.values(S.teams)) {
    t.deadCap.shift(); t.deadCap.push(0);
    for (const p of teamPlayers(t)) {
      p.contract.yearsLeft--;
      if (p.contract.yearsLeft <= 0 && p.contract.next) {   // extension signed during the season kicks in
        p.contract = { salary: p.contract.next.salary, yearsLeft: p.contract.next.years, signingBonus: 0 };
      } else if (p.contract.yearsLeft <= 0) {
        p.expiring = true;
        p.resignAsk = m05(marketValue(p) * (p.morale >= 70 ? 1.05 : p.morale < 50 ? 1.20 : 1.10));
        if (t.abbr === S.user) report.expiring.push(p.id);
      }
    }
    // coaches
    for (const slot of ['oc', 'dc', 'stc']) {
      const c = S.coaches[t[slot]]; if (!c) continue;
      c.record.w += t.rec.w; c.record.l += t.rec.l;
      c.yearsLeft--; c.age++;
      if (c.yearsLeft <= 0) {
        if (t.abbr !== S.user && c.rating >= 65 && chance(0.6)) c.yearsLeft = ri(1, 3);
        else { if (t.abbr === S.user) { addNews(`Your ${c.role} ${c.firstName} ${c.lastName}'s contract expired.`); report.coachesLost.push(`Your ${c.role} ${c.firstName} ${c.lastName}'s contract ran out.`); } t[slot] = null; delete S.coaches[c.id]; }
      }
    }
    // prestige
    t.lastWins = t.rec.w; t.lastPD = t.rec.pf - t.rec.pa;
    t.prestige = clamp(50 + 5 * (t.rec.w - 7) + (t.lastPlayoff ? 10 : 0) + (t.cups.some(s => s >= S.season - 1) ? 15 : 0), 0, 100);
  }
  // CPU coordinator turnover: bottom-2 finish & bottom-3 side
  const order = standings();
  const bottom2 = order.slice(-2);
  const offRank = Object.values(S.teams).map(t => [t, teamRatings(t)]);
  for (const t of bottom2) {
    if (t.abbr === S.user) continue;
    const r = offRank.find(x => x[0] === t)[1];
    const offR = offRank.filter(x => x[1].offense > r.offense).length, defR = offRank.filter(x => x[1].defense > r.defense).length;
    if (offR >= 5 && t.oc) { const c = S.coaches[t.oc]; t.oc = null; delete S.coaches[c.id]; }
    if (defR >= 5 && t.dc) { const c = S.coaches[t.dc]; t.dc = null; delete S.coaches[c.id]; }
  }
  refreshCoachMarket(true);
  // season end finance check
  const ut = S.teams[S.user];
  S.fired = ut.cash < CONFIG.FIRED_CASH;
  // cap growth
  S.cap = m2(Math.round(S.cap * (1 + CONFIG.CAP_GROWTH) * 10) / 10);
  for (const t of Object.values(S.teams)) t.capBonus = 0;   // bought cap room lasts one league year
  // cap casualties: proven veterans hit the market as soon as the season ends
  // (32-team league only; the small league's market already stays stocked)
  const cuts = S.pro ? addStarFAs(ri(4, 6), 74, 85) : [];
  if (cuts.length) addNews(`Cap casualties: ${cuts.slice(0, 3).map(p => `${p.pos} ${playerName(p, true)} (${p.ovr})`).join(', ')}${cuts.length > 3 ? ` and ${cuts.length - 3} more` : ''} were released and are free agents now.`);
  // free agents' asking prices refresh
  for (const p of Object.values(S.players)) if (!p.teamId) p.contract = { salary: marketValue(p), yearsLeft: 0, signingBonus: 0 };
  report.capNew = S.cap;
  if (typeof GM !== 'undefined') GM.seasonEnd(report);   // GM career: season record, contract, job offers
  S.offseasonReport = report;
  S.phase = 'RESIGN';
  return report;
}
// User finished re-signing: CPU teams handle theirs, expiring become FAs, then draft
function finishResign() {
  for (const t of Object.values(S.teams)) {
    for (const p of teamPlayers(t)) {
      if (!p.expiring) continue;
      if (t.abbr !== S.user) {
        const st = starters(t); const isStarter = POS.some(pos => st[pos].includes(p));
        if (isStarter && p.ovr >= 70 && capSpace(t) + p.contract.salary - p.resignAsk > 0 && p.morale >= 30) {
          p.contract = { salary: p.resignAsk, yearsLeft: ri(1, 4), signingBonus: 0 }; p.expiring = false; continue;
        }
      }
      // becomes free agent (no dead cap for expired deals)
      t.roster = t.roster.filter(x => x !== p.id);
      p.lastTeam = t.abbr; p.teamId = null; p.expiring = false; p.contract = { salary: marketValue(p), yearsLeft: 0, signingBonus: 0 };
      for (const pos in t.depth) t.depth[pos] = t.depth[pos].filter(x => x !== p.id);
    }
    refreshDepth(t);
  }
  for (const t of Object.values(S.teams)) {
    for (const slot of ['oc', 'dc', 'stc']) if (!t[slot] && t.abbr !== S.user) cpuHireCoach(t, slot.toUpperCase());
    t.rec = { w: 0, l: 0, t: 0, pf: 0, pa: 0, dw: 0, dl: 0, streak: 0 };
  }
  if (typeof runExpansion === 'function') runExpansion();
  startDraft();
}
function cpuHireCoach(t, role) {
  const cands = S.coachMarket.map(id => S.coaches[id]).filter(c => c.role === role && c.asking <= Math.max(1.0, t.cash * 0.25)).sort((a, b) => b.rating - a.rating);
  const c = cands[0] || S.coachMarket.map(id => S.coaches[id]).filter(c => c.role === role).sort((a, b) => a.asking - b.asking)[0];
  if (!c) return;
  c.teamId = t.abbr; c.salary = c.asking; c.yearsLeft = ri(2, 4); t[role.toLowerCase()] = c.id;
  S.coachMarket = S.coachMarket.filter(x => x !== c.id);
  refreshCoachMarket(false);
}
function genDraftClass() {
  for (const p of Object.values(S.players)) if (p.prospect) { NAMESET.delete(p.firstName + ' ' + p.lastName); delete S.players[p.id]; }
  for (let i = 0, nP = Math.max(CONFIG.PROSPECTS, 6 * nTeams()); i < nP; i++) {
    const pos = weighted(POS.map(p => [p, CONFIG.ROSTER_REQ[p]]));
    const potential = weighted([[ri(85, 95), 5], [ri(75, 84), 20], [ri(62, 74), 45], [ri(45, 61), 30]]);
    const cur = clamp(potential - ri(8, 22), 35, 90);
    const p = genPlayer(pos, cur, ri(21, 23), { potential, prospect: true, yearsPro: 0 });
    p.potential = Math.max(p.potential, p.ovr);
    p.contract = { salary: CONFIG.ROOKIE_BOTTOM, yearsLeft: 0, signingBonus: 0 };
  }
}
function startDraft() {
  genDraftClass();
  const t = S.teams[S.user]; t.sp = Math.min(CONFIG.SP_MAX, t.sp + CONFIG.SP_OFFSEASON);
  for (const o of Object.values(S.teams)) if (o !== t) o.sp = Math.min(CONFIG.SP_MAX, o.sp + CONFIG.SP_OFFSEASON);
  // order: reverse standings; champion last, runner-up 7th
  const P = S.playoffs || {};
  let order = Object.values(S.teams).sort((a, b) => a.lastWins - b.lastWins || a.lastPD - b.lastPD).map(x => x.abbr).filter(a => a !== P.champion && a !== P.runnerUp);
  if (S.newTeams && S.newTeams.length) order = S.newTeams.filter(a => S.teams[a]).concat(order.filter(a => !S.newTeams.includes(a)));   // expansion teams pick first
  if (P.runnerUp) order.push(P.runnerUp);
  if (P.champion) order.push(P.champion);
  const picks = [];
  const N = order.length;
  for (let r = 0; r < CONFIG.DRAFT_ROUNDS; r++) order.forEach((abbr, i) => picks.push({ no: r * N + i + 1, round: r + 1, team: (S.pickOwn && S.pickOwn[S.season + '-' + (r + 1) + '-' + abbr]) || abbr, orig: abbr, player: null }));
  S.draft = { picks, cur: 0, board: [] };
  S.phase = 'DRAFT';
  addNews(`Season ${S.season} draft is open. ${cityLabel(S.teams[order[0]])} picks first.`);
}
function rookieSalary(no) { return m05(CONFIG.ROOKIE_TOP - (CONFIG.ROOKIE_TOP - CONFIG.ROOKIE_BOTTOM) * (no - 1) / Math.max(1, CONFIG.DRAFT_ROUNDS * nTeams() - 1)); }
function draftPick(playerId) {
  const D = S.draft, pk = D.picks[D.cur];
  const p = S.players[playerId]; const t = S.teams[pk.team];
  signPlayer(t, p, rookieSalary(pk.no), 3, 0, false);
  p.yearsPro = 0; p.prospect = false; p.drafted = { season: S.season, no: pk.no, team: t.abbr };
  if (t.abbr === S.user && typeof GM !== 'undefined' && !S.exhibition) { p.gmPick = true; GM.note('draft'); }
  pk.player = playerId;
  if (chance(0.10)) p.potential = Math.max(p.ovr, p.potential - ri(10, 15));     // silent bust
  D.cur++;
  D.board = D.board.filter(id => id !== playerId);
  if (t.abbr === S.user || pk.no <= 3) addNews(`Pick ${pk.no}: ${t.abbr} selects ${p.pos} ${playerName(p)} (${p.college}).`);
  return p;
}
function cpuDraftChoice(t) {
  const pool = Object.values(S.players).filter(p => p.prospect);
  const counts = {}; for (const p of teamPlayers(t)) counts[p.pos] = (counts[p.pos] || 0) + 1;
  const score = p => { const est = clamp(p.ovr + p.noise.ovr * 2, 25, 99), pot = clamp(p.potential + p.noise.pot * 2, 40, 99); return est * 0.6 + pot * 0.4 + ((counts[p.pos] || 0) < CONFIG.ROSTER_REQ[p.pos] ? 6 : 0) - draftSurplus(counts, p.pos); };
  return pool.sort((a, b) => score(b) - score(a))[0];
}
// Don't stack kickers and punters (or any spot that's already full) in the draft
function draftSurplus(counts, pos) { const have = counts[pos] || 0, need = CONFIG.ROSTER_REQ[pos]; return have < need ? 0 : ST_POS.includes(pos) ? 40 : 4 * (have - need + 1); }
function userDraftAuto() {
  const D = S.draft;
  const pool = Object.values(S.players).filter(p => p.prospect);
  const fromBoard = D.board.map(id => S.players[id]).find(p => p && p.prospect);
  const counts = {}; for (const p of teamPlayers(S.teams[S.user])) counts[p.pos] = (counts[p.pos] || 0) + 1;
  const val = p => scoutView(p).ovr[1] + (p.scout >= 2 ? 3 : 0) - draftSurplus(counts, p.pos);
  return fromBoard || pool.sort((a, b) => val(b) - val(a))[0];
}
// Advance CPU picks until it's the user's turn or the draft ends. Returns true if draft over.
function draftRunCPU() {
  const D = S.draft;
  while (D.cur < D.picks.length && D.picks[D.cur].team !== S.user) { const t = S.teams[D.picks[D.cur].team]; const p = cpuDraftChoice(t); if (!p) break; draftPick(p.id); }
  if (D.cur >= D.picks.length) { endDraft(); return true; }
  return false;
}
function endDraft() {
  S.newTeams = [];
  if (S.pickOwn) for (const k of Object.keys(S.pickOwn)) if (+k.split('-')[0] <= S.season) delete S.pickOwn[k];
  for (const p of Object.values(S.players)) if (p.prospect) { p.prospect = false; p.contract = { salary: marketValue(p), yearsLeft: 0, signingBonus: 0 }; }
  S.phase = 'FA'; S.faDay = 1;
  const stars = addStarFAs(S.pro ? ri(12, 15) : ri(9, 12), 75, 89);
  addNews(`Free agency is open! 5 days to build your roster. Top names: ${stars.slice(0, 3).map(p => `${p.pos} ${playerName(p, true)} (${p.ovr})`).join(', ')}.`);
}
// CPU free agency bidding for one day
function cpuFreeAgencyDay() {
  for (const t of Object.values(S.teams)) {
    if (t.abbr === S.user) continue;
    cpuManage(t, true);
  }
}
function cpuManage(t, faDay) {
  // fill holes
  const counts = () => { const c = {}; for (const p of teamPlayers(t)) c[p.pos] = (c[p.pos] || 0) + 1; return c; };
  let c = counts();
  for (const pos of POS) {
    let guard = 0;
    while ((c[pos] || 0) < CONFIG.ROSTER_REQ[pos] && guard++ < 4) {
      const fa = Object.values(S.players).filter(p => !p.teamId && !p.prospect && p.pos === pos && marketValue(p) <= capSpace(t)).sort((a, b) => b.ovr - a.ovr)[0];
      const cheap = fa || Object.values(S.players).filter(p => !p.teamId && !p.prospect && p.pos === pos).sort((a, b) => marketValue(a) - marketValue(b))[0];
      if (cheap) signPlayer(t, cheap, fa ? marketValue(cheap) : CONFIG.MIN_SALARY, ri(1, 3), 0);
      else signPlayer(t, genPlayer(pos, ri(48, 58), ri(24, 30)), CONFIG.MIN_SALARY, 1, 0);
      c = counts();
    }
  }
  // one upgrade bid per FA day at biggest need
  if (faDay && capSpace(t) > 3) {
    const st = starters(t);
    let worst = null;
    for (const pos of POS) for (const p of st[pos]) if (!worst || p.ovr < worst.ovr) worst = p;
    if (worst) {
      const fa = Object.values(S.players).filter(p => !p.teamId && !p.prospect && p.pos === worst.pos && p.ovr > worst.ovr + 2 && marketValue(p) <= capSpace(t) - 3).sort((a, b) => b.ovr - a.ovr)[0];
      if (fa && t.roster.length < CONFIG.ROSTER_MAX) { signPlayer(t, fa, marketValue(fa), ri(1, 4), 0); if (fa.ovr >= 72) addNews(`${cityLabel(t)} signed ${fa.pos} ${playerName(fa)}.`); if (ST_POS.includes(fa.pos) && worst.contract.yearsLeft <= 1) releasePlayer(t, worst); }
    }
  }
  // trim roster
  c = counts();
  while (t.roster.length > CONFIG.ROSTER_MAX) {
    const cut = teamPlayers(t).filter(p => (c[p.pos] || 0) > CONFIG.ROSTER_REQ[p.pos]).sort((a, b) => a.ovr - b.ovr)[0] || teamPlayers(t).sort((a, b) => a.ovr - b.ovr)[0];
    releasePlayer(t, cut); c = counts();
  }
  // stay under the cap: cut lowest-value non-starters if over
  let guard = 0;
  while (capSpace(t) < (faDay ? 0 : 0) && guard++ < 10) {
    const st = new Set(starterList(t).map(p => p.id));
    const bySal = (a, b) => b.contract.salary - a.contract.salary;
    const cut = teamPlayers(t).filter(p => !st.has(p.id) && (c[p.pos] || 0) > CONFIG.ROSTER_REQ[p.pos]).sort(bySal)[0]
      || teamPlayers(t).filter(p => !st.has(p.id) && (c[p.pos] || 0) > CONFIG.STARTERS[p.pos] && p.contract.salary > CONFIG.MIN_SALARY * 1.5).sort(bySal)[0];   // bigger 8-on-8 rosters: an expensive backup goes too
    if (!cut) break; releasePlayer(t, cut); c = counts();
  }
  for (const slot of ['oc', 'dc', 'stc']) if (!t[slot]) cpuHireCoach(t, slot.toUpperCase());
  // reach the cap floor by restructuring starters' deals upward (avoids the league penalty)
  const floor = S.cap * CONFIG.CAP_FLOOR_PCT;
  if (!faDay && capHit(t) < floor) {
    const st = starterList(t), add = (floor - capHit(t)) / Math.max(1, st.length) + 0.05;
    for (const p of st) p.contract.salary = Math.min(m05(S.cap * CONFIG.MAX_SALARY_PCT), m05(p.contract.salary + add));
  }
  autoDepth(t);
}
function advanceFADay() {
  cpuFreeAgencyDay();
  for (const p of Object.values(S.players)) if (!p.teamId) p.offers = 0;
  S.faDay++;
  if (S.faDay > CONFIG.FA_DAYS) startPreseason();
  if (typeof tradeTick === 'function') tradeTick();
}
function startPreseason() {
  for (const p of Object.values(S.players)) p.upThis = 0;   // new season: upgrade limits reset
  S.phase = 'PRESEASON'; S.faDay = 0;
  for (const t of Object.values(S.teams)) if (t.abbr !== S.user) cpuManage(t, false);
  const fas = Object.values(S.players).filter(p => !p.teamId && !p.prospect).sort((a, b) => b.ovr - a.ovr);
  for (const p of fas.slice(S.pro ? 2 * CONFIG.FA_POOL_MAX : CONFIG.FA_POOL_MAX)) { NAMESET.delete(p.firstName + ' ' + p.lastName); delete S.players[p.id]; }
  for (const p of Object.values(S.players)) if (!p.teamId) { p.offers = 0; }
  // training-camp cuts keep a few real starters on the market after free agency
  const camp = S.pro ? addStarFAs(ri(3, 5), 72, 80) : [];
  if (camp.length) addNews(`Training-camp cuts: ${camp.slice(0, 3).map(p => `${p.pos} ${playerName(p, true)} (${p.ovr})`).join(', ')}${camp.length > 3 ? ` and ${camp.length - 3} more` : ''} are free agents.`);
  addNews(`Preseason ${S.season + 1}. Set your depth chart and staff.`);
  S.season++; S.week = 1;
  S.results = S.results.filter(r => r.season >= S.season - 2);   // keep saves small as the league grows
  S.schedule = makeSchedule(Object.keys(S.teams)); S.playoffs = null;
  if (typeof expansionTick === 'function') expansionTick();
  for (const p of Object.values(S.players)) p.stats.season = emptyStats();
}
// Validate the user's roster before kickoff of the regular season / any game
function rosterIssues(t) {
  const issues = [], c = {};
  for (const p of teamPlayers(t)) c[p.pos] = (c[p.pos] || 0) + 1;
  for (const pos of POS) if ((c[pos] || 0) < CONFIG.STARTERS[pos]) issues.push(`Need at least ${CONFIG.STARTERS[pos]} ${pos} (have ${c[pos] || 0}).`);
  if (t.roster.length > CONFIG.ROSTER_MAX) issues.push(`Roster has ${t.roster.length} players; max is ${CONFIG.ROSTER_MAX}.`);
  if (capSpace(t) < 0) issues.push(`Over the salary cap by ${fmtM(-capSpace(t))}.`);
  return issues;
}
// Soft warnings shown on the hub (the game can still be played)
function depthWarnings(t) {
  const w = [], ps = teamPlayers(t);
  for (const pos of POS) {
    const all = ps.filter(p => p.pos === pos), healthy = all.filter(p => p.injury <= 0);
    if (healthy.length < CONFIG.STARTERS[pos]) w.push(`No healthy ${pos}${CONFIG.STARTERS[pos] > 1 ? ' depth' : ''}: someone out of position will start there.`);
    else if (all.length < CONFIG.ROSTER_REQ[pos]) w.push(`Thin at ${pos}: ${all.length} of ${CONFIG.ROSTER_REQ[pos]} recommended.`);
  }
  if (capHit(t) < S.cap * CONFIG.CAP_FLOOR_PCT && ['PRESEASON', 'FA', 'RESIGN', 'DRAFT'].includes(S.phase)) w.push(`Below the cap floor by ${fmtM(S.cap * CONFIG.CAP_FLOOR_PCT - capHit(t))}. The league charges that in cash at kickoff.`);
  return w;
}
// Sign the best affordable free agents at positions below the recommended count
function autoFillRoster(t) {
  const signed = [];
  for (const pos of POS) {
    let guard = 0;
    while (teamPlayers(t).filter(p => p.pos === pos).length < CONFIG.ROSTER_REQ[pos] && t.roster.length < CONFIG.ROSTER_MAX && guard++ < 4) {
      let fa = Object.values(S.players).filter(p => !p.teamId && !p.prospect && p.pos === pos && marketValue(p) <= capSpace(t)).sort((a, b) => b.ovr - a.ovr)[0];
      if (!fa && capSpace(t) >= CONFIG.MIN_SALARY) { fa = genPlayer(pos, ri(48, 56), ri(24, 30)); fa.contract = { salary: CONFIG.MIN_SALARY, yearsLeft: 0, signingBonus: 0 }; }
      if (!fa) break;
      signPlayer(t, fa, Math.min(marketValue(fa), Math.max(CONFIG.MIN_SALARY, capSpace(t))), 1, 0); signed.push(`${pos} ${playerName(fa, true)} (${fmtM(fa.contract.salary)})`);
    }
  }
  if (signed.length) addNews(`${cityLabel(t)} filled out the roster: ${signed.join(', ')}.`);
  return signed;
}
// Raise starters' salaries just enough to reach the cap floor (no cash cost)
function restructureToFloor(t) {
  const need = S.cap * CONFIG.CAP_FLOOR_PCT - capHit(t); if (need <= 0) return 0;
  const st = starterList(t), add = need / Math.max(1, st.length) + 0.05;
  for (const p of st) p.contract.salary = Math.min(m05(S.cap * CONFIG.MAX_SALARY_PCT), m05(p.contract.salary + add));
  return m2(need);
}
/* =====================================================================
   FRONT OFFICE ALERTS — crucial things the player might miss.
   Each alert has a key; it is shown once per key (keys include the
   season/week when a problem should be repeated while it lasts).
   ===================================================================== */
function collectAlerts() {
  const t = S.teams[S.user], out = [], seen = S.alertsSeen = S.alertsSeen || {};
  const yr = S.season, wk = S.phase === 'REGULAR' ? S.week : S.phase === 'PLAYOFFS' ? 15 : 0;
  const add = (key, level, title, text, action) => { if (!seen[key]) out.push({ key, level, title, text, action }); };
  const ps = teamPlayers(t);
  const stIds = new Set(starterList(t).map(p => p.id));
  const name = p => `${p.pos} ${playerName(p, true)}`;
  const inSeason = S.phase === 'REGULAR' || S.phase === 'PLAYOFFS' || S.phase === 'PRESEASON';
  // --- contracts ending after this season (players and coordinators)
  if (inSeason) {
    const exp = ps.filter(p => p.contract.yearsLeft === 1 && !p.contract.next).sort((a, b) => b.ovr - a.ovr);
    const coaches = ['oc', 'dc', 'stc'].map(k => S.coaches[t[k]]).filter(c => c && c.yearsLeft === 1);
    const stage = S.phase === 'PRESEASON' || wk <= 2 ? 'early' : wk >= seasonWeeks() - 3 && wk <= seasonWeeks() ? 'late' : null;
    if (stage && (exp.length || coaches.length)) {
      const keyP = exp.filter(p => stIds.has(p.id) || p.ovr >= 70);
      const lines = [...coaches.map(c => `${c.role} ${c.firstName[0]}. ${c.lastName} (${c.rating})`), ...keyP.slice(0, 6).map(p => `${name(p)} (${p.ovr}${stIds.has(p.id) ? ', starter' : ''})`)];
      const more = exp.length - keyP.slice(0, 6).length;
      add(`exp-${yr}-${stage}`, coaches.length || keyP.some(p => stIds.has(p.id)) ? 'warn' : 'info',
        stage === 'early' ? 'Contracts ending after this season' : `Contracts expire in ${seasonWeeks() - wk + 1} week${seasonWeeks() - wk + 1 === 1 ? '' : 's'}`,
        `${lines.join(', ')}${more > 0 ? ` and ${more} more` : ''}. Tap Extend on Roster → Expiring to lock them up now, or re-sign them when the offseason starts.${coaches.length ? ' Coordinators whose deals end leave unless you hire a replacement.' : ''}`,
        { label: 'Extend players', go: "UI.go('roster','expiring')" });
    }
  }
  // --- coordinator vacancies
  for (const [k, role] of COACH_SLOTS) if (!t[k]) add(`vac-${k}-${yr}-${wk}-${S.phase}`, 'critical', `No ${role} on staff`, `You need a ${COACH_TITLE[role].toLowerCase()}. If you don't hire one, the cheapest candidate is hired for you at kickoff.`, { label: 'Hire a coach', go: "UI.go('market','coaches')" });
  // --- injuries and returns
  for (const p of ps) {
    if (p.injury > 0 && !p.injAlerted) { p.injAlerted = true; add(`inj-${p.id}-${yr}-${wk}`, stIds.has(p.id) || p.ovr >= 70 ? 'warn' : 'info', `${name(p)} is injured`, `Out about ${Math.max(1, p.injury - 1)} week${p.injury - 1 > 1 ? 's' : ''}. ${CONFIG.STARTERS[p.pos] ? 'His backup starts in his place.' : ''}`, { label: 'Depth chart', go: "UI.go('roster','depth')" }); }
    if (p.injury <= 0 && p.injAlerted) { p.injAlerted = false; add(`back-${p.id}-${yr}-${wk}`, 'info', `${name(p)} is healthy again`, 'Check that he is back in your starting lineup.', { label: 'Depth chart', go: "UI.go('roster','depth')" }); }
  }
  // --- nobody healthy at a position
  for (const pos of POS) {
    const healthy = ps.filter(p => p.pos === pos && p.injury <= 0).length;
    if (healthy < CONFIG.STARTERS[pos]) add(`hole-${pos}-${yr}-${wk}-${S.phase}`, 'critical', `No healthy ${pos} to start`, `Someone from another position will play ${pos} until you sign one.`, { label: 'Find a ' + pos, go: `UI.scoutPos='${pos}';UI.go('market','fa')` });
  }
  // --- roster size
  if (t.roster.length > CONFIG.ROSTER_MAX) add(`big-${yr}-${S.phase}-${S.faDay}`, 'critical', 'Roster is over the limit', `You have ${t.roster.length} players. Release ${t.roster.length - CONFIG.ROSTER_MAX} before the season starts.`, { label: 'View roster', go: "UI.go('roster','list')" });
  // --- money
  if (capSpace(t) < 0) add(`cap-${yr}-${wk}-${S.phase}`, 'critical', 'Over the salary cap', `You're ${fmtM(-capSpace(t))} over. You can't start the season until you get under it.`, { label: 'View roster', go: "UI.go('roster','list');UI.sort={key:'salary',dir:-1};UI.render()" });
  if (t.cash < 0) add(`cash-${yr}-${Math.floor(wk / 4)}-${S.phase}`, t.cash < CONFIG.FIRED_CASH + 5 ? 'critical' : 'warn', 'Team funds are negative', `You have ${fmtM(t.cash)}. You can't sign anyone or hire coaches until funds are positive, and the owner fires you if they are below ${fmtM(CONFIG.FIRED_CASH)} at season's end.`, { label: 'Finances', go: "UI.go('home');UI.ledgerSheet()" });
  if (S.phase === 'REGULAR' && wk >= 8 && t.cash > CONFIG.FIRED_CASH) {
    const coachCost = ['oc', 'dc', 'stc'].reduce((s, k) => s + (S.coaches[t[k]] ? S.coaches[t[k]].salary : 0), 0);
    const proj = t.cash + (seasonWeeks() - wk + 1) * (CONFIG.TV - CONFIG.OPERATING + (CONFIG.GATE * t.fanHype + CONFIG.AWAY_SHARE) / 2 - coachCost / seasonWeeks());
    if (proj < CONFIG.FIRED_CASH) add(`proj-${yr}`, 'critical', "You're on track to be fired", `Team funds are projected to end the season around ${fmtM(proj)}, below the ${fmtM(CONFIG.FIRED_CASH)} limit. Win home games to raise fan hype, or cut costs.`, { label: 'Finances', go: "UI.go('home');UI.ledgerSheet()" });
  }
  if (S.phase === 'PRESEASON' && capHit(t) < S.cap * CONFIG.CAP_FLOOR_PCT) add(`floor-${yr}`, 'warn', 'Below the salary floor', `You're ${fmtM(S.cap * CONFIG.CAP_FLOOR_PCT - capHit(t))} under the floor. The league takes that from your funds at kickoff unless you sign players or restructure.`, { label: 'Fix it', go: "UI.go('home')" });
  // --- owner and morale
  if (t.owner < 35 && wk >= 3) add(`owner-${yr}-${t.owner < 20 ? 'hot' : 'low'}`, t.owner < 20 ? 'critical' : 'warn', t.owner < 20 ? 'The owner is losing patience' : 'Owner confidence is low', `Confidence is ${t.owner}/100. It rises with wins, positive funds and fan hype.`, null);
  for (const p of ps) if (p.tradeReq) add(`treq-${p.id}-${p.tradeReq}`, 'critical', `${name(p)} wants a trade`, `Morale ${p.morale}/100 after weeks of frustration${MORALE.lastWhy(p) ? ' (' + MORALE.lastWhy(p).toLowerCase() + ')' : ''}. Until you put him on the trade block or move him, his mood keeps sliding and it drags the locker room with it.`, { label: 'Player card', go: `UI.playerCard('${p.id}')` });
  for (const p of ps) if (p.morale < 30 && !p.tradeReq && (stIds.has(p.id) || p.ovr >= 72)) add(`mood-${p.id}-${yr}`, 'warn', `${name(p)} is unhappy`, `Morale ${p.morale}/100${MORALE.lastWhy(p) ? ' (' + MORALE.lastWhy(p).toLowerCase() + ')' : ''}. Unhappy players play worse (up to −3 to ratings) and are harder to re-sign.${p.traits.includes('Diva') ? ' He wants to start.' : ''}`, { label: 'View player', go: `UI.playerCard('${p.id}')` });
  // --- scouting points capped
  if (t.sp >= CONFIG.SP_MAX && S.phase !== 'PLAYOFFS') add(`sp-${yr}-${S.phase === 'REGULAR' ? Math.floor(wk / 5) : S.phase}`, 'info', 'Scout Points are maxed out', `You have ${t.sp} SP, the most you can bank. Points earned from now on are wasted until you spend some.`, { label: 'Scout', go: "UI.go('scout')" });
  // --- offseason milestones
  if (S.phase === 'RESIGN') { const n = ps.filter(p => p.expiring).length; if (n) add(`resign-${yr}`, 'warn', `${n} contract${n > 1 ? 's' : ''} just expired`, 'Re-sign the players you want to keep now. Anyone left unsigned becomes a free agent when you go to the draft.', { label: 'Re-sign players', go: "UI.go('market','resign')" }); }
  if (S.phase === 'FA' && S.faDay === CONFIG.FA_DAYS) add(`falast-${yr}`, 'info', 'Last day of free agency', 'Other teams sign the best remaining players when the day ends.', { label: 'Free agents', go: "UI.go('market','fa')" });
  if (typeof tradeAlerts === 'function') tradeAlerts(add);
  if (typeof expansionAlerts === 'function') expansionAlerts(add);
  const order = { critical: 0, warn: 1, info: 2 };
  return out.sort((a, b) => order[a.level] - order[b.level]);
}
function markAlertsSeen(list) {
  S.alertsSeen = S.alertsSeen || {}; S.alertLog = S.alertLog || [];
  for (const a of list) { S.alertsSeen[a.key] = 1; S.alertLog.unshift({ season: S.season, week: S.week, phase: S.phase, level: a.level, title: a.title, text: a.text }); }
  S.alertLog.length = Math.min(S.alertLog.length, 40);
  const keys = Object.keys(S.alertsSeen); if (keys.length > 600) for (const k of keys.slice(0, keys.length - 400)) delete S.alertsSeen[k];
}
function startRegularSeason() {
  const t = S.teams[S.user];
  const iss = rosterIssues(t); if (iss.length) return { ok: false, issues: iss };
  for (const tm of Object.values(S.teams)) {
    for (const [slot, role] of COACH_SLOTS) if (!tm[slot]) cpuHireCoach(tm, role);
    const floor = S.cap * CONFIG.CAP_FLOOR_PCT, spent = capHit(tm);
    if (spent < floor) ledger(tm, -m2(floor - spent), 'Cap floor penalty');
  }
  S.phase = 'REGULAR'; S.week = 1;
  addNews(`Week 1 of season ${S.season} is here!`);
  return { ok: true };
}

/* =====================================================================
   17. SAVE / LOAD
   ===================================================================== */
function saveGame(slot) {
  try {
    S.lastPlayed = Date.now();
    localStorage.setItem(CONFIG.SAVE_PREFIX + slot, JSON.stringify({ version: CONFIG.VERSION, state: S }));
    localStorage.setItem('cgl_last_slot', String(slot));
    return true;
  } catch (e) { return false; }
}
function migrate(obj) { if (!obj || typeof obj !== 'object') throw new Error('Not a save'); if (obj.version !== 2) throw new Error('Unknown save version'); return obj.state; }
function validateState(st) {
  const need = ['teams', 'players', 'coaches', 'schedule', 'season', 'phase', 'user', 'rng', 'cap'];
  for (const k of need) if (!(k in st)) throw new Error('Save is missing ' + k);
  if (!st.teams[st.user]) throw new Error('User team not found');
  return true;
}
// Earlier default nicknames of the 32-team league; saves that still carry one get the current name and slogan
const OLD_PRO_NAMES = ('Blizzard Riptide Colonials Knights Anchors Prowlers Ironmen Forge Wildcatters Racers Stingrays Thunder Peaks Smoke|High Rollers|Surf ' +
  'Wranglers Gothams Liberty Sentinels Gale Motors Tundra Voyageurs Firebirds Copperheads Krewe Tarpons Scorpions Stars|Gold Rush|Orcas ' +
  'Bulls Sharks Corsairs Paladins|Sea Dragons|Cobras Dreadnoughts Smelters Roughnecks Stallions Egrets Lightning Yetis Blaze Royals Meteors ' +
  'Coyotes Beacons Peregrines Canvasbacks Twisters Gearheads Timbermen Thunderbirds Yellowjackets Gators Pelicans|Gila Monsters|Titans Sourdoughs Breakers')
  .split(/[ |]/).filter(Boolean).concat(['High Rollers', 'Gold Rush', 'Sea Dragons', 'Gila Monsters']);
function refreshProNames(st) {
  for (const t of Object.values(st.teams || {})) {
    const d = PRO_TEAMS.find(x => x.abbr === t.abbr);
    if (d && t.name !== d.name && OLD_PRO_NAMES.includes(t.name)) { t.name = d.name; t.slogan = d.slogan; }
  }
}
function loadState(st) { validateState(st); refreshProNames(st); S = st; NAMESET = new Set(Object.values(S.players).map(p => p.firstName + ' ' + p.lastName).concat(Object.values(S.coaches).map(c => c.firstName + ' ' + c.lastName))); upgradeSpecialTeams(); if (typeof MYPLAYS !== 'undefined') MYPLAYS.syncFromSave(); }
function loadGame(slot) {
  try { const raw = localStorage.getItem(CONFIG.SAVE_PREFIX + slot); if (!raw) return false; loadState(migrate(JSON.parse(raw))); return true; } catch (e) { return false; }
}
function slotInfo(slot) {
  try { const raw = localStorage.getItem(CONFIG.SAVE_PREFIX + slot); if (!raw) return null; const st = JSON.parse(raw).state; const t = st.teams[st.user]; return { abbr: st.user, team: teamLabel(t, st), season: st.season, rec: `${t.rec.w}-${t.rec.l}${t.rec.t ? '-' + t.rec.t : ''}`, phase: st.phase, last: st.lastPlayed }; } catch (e) { return null; }
}
function exportSave() { return JSON.stringify({ version: CONFIG.VERSION, state: S }); }
function importSave(text) { const st = migrate(JSON.parse(text)); validateState(st); loadState(st); return true; }

/* =====================================================================
   Auto-play the whole season machine (debug / tests)
   ===================================================================== */
function autoSimSeason() {
  let guard = 0;
  while (guard++ < 400) {
    if (S.phase === 'PRESEASON') { const t = S.teams[S.user]; cpuManage(t, false); const r = startRegularSeason(); if (!r.ok) { cpuManage(t, false); while (capSpace(t) < 0) { const cut = teamPlayers(t).sort((a, b) => b.contract.salary - a.contract.salary).find(p => teamPlayers(t).filter(x => x.pos === p.pos).length > CONFIG.STARTERS[p.pos]); if (!cut) break; releasePlayer(t, cut); } startRegularSeason(); } }
    else if (S.phase === 'REGULAR' || S.phase === 'PLAYOFFS') advanceWeek(null);
    else if (S.phase === 'AWARDS') { runOffseasonProcessing(); }
    else if (S.phase === 'RESIGN') { finishResign(); }
    else if (S.phase === 'DRAFT') { while (!draftRunCPU()) { draftPick(userDraftAuto().id); } }
    else if (S.phase === 'FA') { cpuManage(S.teams[S.user], true); advanceFADay(); if (S.phase === 'PRESEASON') return; }
  }
}
if (typeof module !== 'undefined') module.exports = { PRO_TEAMS, teamData, seeds, makeSchedule, marketValueEst, autoFillRoster, depthWarnings, restructureToFloor, CONFIG, newLeague, get S() { return S; }, autoSimSeason, clinchMarks, teamPlayers, capSpace, capHit, rosterIssues, standings, POS, FIRST_NAMES, LAST_NAMES, scoutView, exportSave, importSave, makeOffer, marketValue, NAMESETref: () => NAMESET };
