/* =====================================================================
   TEAM LOGOS — layered vector badges (100×100), shared by DOM and canvas
   ===================================================================== */
const LOGO_ART = {
  // Ironvale Forgers — hammer striking an anvil inside a riveted hex badge
  IVF: c => `
    <path d="M50 3 L91 26.5 V73.5 L50 97 L9 73.5 V26.5 Z" fill="${c.ink}"/>
    <path d="M50 9 L86 29.5 V70.5 L50 91 L14 70.5 V29.5 Z" fill="${c.a}"/>
    <path d="M50 14 L81.5 32 V68 L50 86 L18.5 68 V32 Z" fill="${c.p}"/>
    <path d="M50 14 L81.5 32 V50 L18.5 50 V32 Z" fill="#fff" opacity=".10"/>
    ${[[50,17],[79,34],[79,66],[50,83],[21,66],[21,34]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="1.8" fill="${c.ink}"/>`).join('')}
    <g stroke="${c.ink}" stroke-width="3" stroke-linejoin="round">
      <g transform="translate(8 9) scale(.8) rotate(38 52 34)">
        <rect x="48" y="22" width="7" height="34" rx="2" fill="#92400E"/>
        <rect x="34" y="10" width="35" height="14" rx="2" fill="#D6D3D1"/>
        <rect x="34" y="10" width="6" height="14" fill="#A8A29E"/>
      </g>
      <path d="M17 52 C24 52 28 50 31 48 H80 V56.5 H69 C64 58.5 62.5 62 63.5 66 H70 V73 H31 V66 H37.5 C38.5 62 37 58.5 32 56.5 H29 C23 56.5 19 55 17 52 Z" fill="${c.s}"/>
    </g>
    <path d="M31 48 H80 V51 H31 Z" fill="${c.a}" opacity=".85"/>
    <g fill="${c.a}" stroke="${c.ink}" stroke-width="1.2">
      <path d="M24 44 l-7 -5 l9 1 z"/><path d="M28 39 l-3 -8 l6 6 z"/><path d="M34 42 l2 -7 l1 7 z"/>
    </g>`,
  // Port Calder Tidecallers — curling breaker over an orange sun
  PCT: c => `
    <circle cx="50" cy="50" r="47" fill="${c.ink}"/>
    <circle cx="50" cy="50" r="42.5" fill="${c.s}"/>
    <circle cx="50" cy="50" r="38" fill="${c.p}"/>
    <circle cx="60" cy="38" r="15" fill="${c.a}"/>
    <path d="M60 23 A15 15 0 0 1 75 38 H45 A15 15 0 0 1 60 23 Z" fill="#fff" opacity=".18"/>
    <clipPath id="pctc"><circle cx="50" cy="50" r="38"/></clipPath>
    <g clip-path="url(#pctc)" stroke="${c.ink}" stroke-width="3" stroke-linejoin="round">
      <path d="M6 72 C14 52 28 34 48 30 C64 27 76 36 74 48 C72 58 60 60 56 53 C53 48 58 43 63 46 C60 38 48 38 42 46 C34 57 38 70 52 74 C64 77 80 70 96 60 V100 H6 Z" fill="${c.s}"/>
      <path d="M6 84 C24 76 36 82 50 82 C66 82 78 74 96 70 V100 H6 Z" fill="#5EEAD4"/>
    </g>
    <path d="M24 60 C30 48 38 41 47 38" fill="none" stroke="${c.p}" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M30 66 C34 58 38 54 42 51" fill="none" stroke="${c.p}" stroke-width="2.2" stroke-linecap="round"/>`,
  // Mesa Roja Stingers — scorpion tail curled to strike, on a desert shield
  MRS: c => `
    <path d="M8 6 H92 V44 C92 72 72 90 50 98 C28 90 8 72 8 44 Z" fill="${c.ink}"/>
    <path d="M14 12 H86 V44 C86 68 69 84 50 91 C31 84 14 68 14 44 Z" fill="${c.s}"/>
    <path d="M19 17 H81 V44 C81 65 66 79 50 85.5 C34 79 19 65 19 44 Z" fill="${c.p}"/>
    <path d="M19 17 H81 V40 H19 Z" fill="#fff" opacity=".10"/>
    <clipPath id="mrsab"><ellipse cx="0" cy="0" rx="17" ry="11.5"/></clipPath>
    <g stroke="${c.ink}" stroke-width="2.4" stroke-linejoin="round">
      <ellipse cx="44" cy="34" rx="13" ry="6.5" transform="rotate(-60 44 34)" fill="#E0F2FE" opacity=".95"/>
      <ellipse cx="55" cy="32" rx="12" ry="6" transform="rotate(-25 55 32)" fill="#E0F2FE" opacity=".95"/>
      <path d="M26 78 L16 88 L30 82 Z" fill="${c.a}"/>
      <g transform="translate(38 66) rotate(-42)">
        <ellipse cx="0" cy="0" rx="17" ry="11.5" fill="${c.s}"/>
        <g clip-path="url(#mrsab)" fill="${c.a}" stroke="none"><rect x="-9" y="-14" width="5" height="28"/><rect x="1" y="-14" width="5" height="28"/><rect x="11" y="-14" width="8" height="28"/></g>
        <ellipse cx="0" cy="0" rx="17" ry="11.5" fill="none"/>
      </g>
      <circle cx="57" cy="49" r="8.5" fill="${c.a}"/>
      <circle cx="68" cy="39" r="8" fill="${c.s}"/>
    </g>
    <path d="M65 37 L73 34 L70 41 Z" fill="${c.ink}"/>
    <path d="M69 32 C70 26 73 22 77 21 M73 34 C77 30 81 29 84 30" fill="none" stroke="${c.ink}" stroke-width="2" stroke-linecap="round"/>
    <path d="M62 56 L58 64 M54 58 L50 66" stroke="${c.ink}" stroke-width="2.2" stroke-linecap="round"/>
`,
  // Northreach Frost — faceted ice crystal in a diamond
  NRF: c => `
    <path d="M50 2 L98 50 L50 98 L2 50 Z" fill="${c.ink}"/>
    <path d="M50 9 L91 50 L50 91 L9 50 Z" fill="${c.s}"/>
    <path d="M50 15 L85 50 L50 85 L15 50 Z" fill="${c.p}"/>
    <path d="M50 15 L85 50 H15 Z" fill="#fff" opacity=".10"/>
    <g stroke="${c.ink}" stroke-width="2.6" stroke-linejoin="round">
      ${[0,60,120,180,240,300].map(r=>`<g transform="rotate(${r} 50 50)"><path d="M47 50 V24 L50 19 L53 24 V50 Z" fill="${c.s}"/><path d="M50 33 L42 27 L44 24 L50 28 L56 24 L58 27 Z" fill="${c.s}"/></g>`).join('')}
      <path d="M50 41 L58 45.5 V54.5 L50 59 L42 54.5 V45.5 Z" fill="${c.a}"/>
    </g>
    <path d="M50 41 L58 45.5 L50 50 L42 45.5 Z" fill="#fff" opacity=".55"/>`,
  // Cedar Hollow Lumberjacks — crossed axes over a pine
  CHL: c => `
    <path d="M8 6 H92 V44 C92 72 72 90 50 98 C28 90 8 72 8 44 Z" fill="${c.ink}"/>
    <path d="M14 12 H86 V44 C86 68 69 84 50 91 C31 84 14 68 14 44 Z" fill="${c.a}"/>
    <path d="M19 17 H81 V44 C81 65 66 79 50 85.5 C34 79 19 65 19 44 Z" fill="${c.p}"/>
    <path d="M19 17 H81 V40 H19 Z" fill="#fff" opacity=".10"/>
    <path d="M50 20 L60 34 H55 L65 47 H58 L69 61 H31 L42 47 H35 L45 34 H40 Z" fill="#14532D" stroke="${c.ink}" stroke-width="2.4" stroke-linejoin="round"/>
    <rect x="46.5" y="61" width="7" height="8" fill="${c.a}" stroke="${c.ink}" stroke-width="2"/>
    <g stroke="${c.ink}" stroke-width="2.8" stroke-linejoin="round">
      <path d="M27 82 L69 31 L73 34 L31 85 Z" fill="${c.s}"/>
      <path d="M73 82 L31 31 L27 34 L69 85 Z" fill="${c.s}"/>
      <path d="M62 27 C68 20 76 20 81 23 C79 31 76 37 70 41 L67 38 L71 33 L65 29 Z" fill="#CBD5E1"/>
      <path d="M38 27 C32 20 24 20 19 23 C21 31 24 37 30 41 L33 38 L29 33 L35 29 Z" fill="#CBD5E1"/>
    </g>`,
  // Silverton Comets — blazing comet with a star trail
  SLC: c => `
    <circle cx="50" cy="50" r="47" fill="${c.ink}"/>
    <circle cx="50" cy="50" r="42.5" fill="${c.a}"/>
    <circle cx="50" cy="50" r="38" fill="${c.p}"/>
    <g fill="#fff" opacity=".85"><circle cx="30" cy="30" r="1.3"/><circle cx="70" cy="74" r="1.1"/><circle cx="38" cy="72" r="1"/><circle cx="76" cy="30" r="1.2"/><circle cx="24" cy="52" r="0.9"/></g>
    <g stroke="${c.ink}" stroke-width="2.6" stroke-linejoin="round">
      <path d="M20 80 L52 38 L66 52 Z" fill="${c.a}"/>
      <path d="M28 80 L55 44 L62 51 Z" fill="${c.s}"/>
      <path d="M14 66 L50 40 L53 47 Z" fill="${c.a}"/>
      <path d="M34 86 L58 50 L63 55 Z" fill="${c.a}"/>
      <circle cx="62" cy="42" r="14" fill="${c.s}"/>
    </g>
    <circle cx="66" cy="38" r="5" fill="#fff"/>
    <path d="M62 28 A14 14 0 0 1 76 42 L70 42 A8 8 0 0 0 62 34 Z" fill="${c.a}" opacity=".55"/>
    <path d="M80 16 l2.2 5.6 l5.8 .4 l-4.5 3.7 l1.5 5.7 l-5 -3.2 l-5 3.2 l1.5 -5.7 l-4.5 -3.7 l5.8 -.4 z" fill="#FDE68A" stroke="${c.ink}" stroke-width="1.6"/>`,
  // Bayport Gulls — diving gull over the bay
  BPG: c => `
    <circle cx="50" cy="50" r="47" fill="${c.ink}"/>
    <circle cx="50" cy="50" r="42.5" fill="${c.a}"/>
    <circle cx="50" cy="50" r="38" fill="${c.p}"/>
    <clipPath id="bpgc"><circle cx="50" cy="50" r="38"/></clipPath>
    <g clip-path="url(#bpgc)"><path d="M8 72 C22 66 34 74 50 70 C66 66 78 72 92 68 V100 H8 Z" fill="#075985"/><path d="M8 80 C24 76 36 82 52 78 C68 74 80 80 92 77" fill="none" stroke="#7DD3FC" stroke-width="2"/></g>
    <g stroke="${c.ink}" stroke-width="2.8" stroke-linejoin="round">
      <path d="M50 54 C40 40 26 32 12 34 C22 38 30 44 34 52 C40 52 45 54 50 58 Z" fill="${c.s}"/>
      <path d="M50 54 C60 40 74 32 88 34 C78 38 70 44 66 52 C60 52 55 54 50 58 Z" fill="${c.s}"/>
      <path d="M12 34 C18 34 22 36 25 38 L20 40 Z" fill="#334155"/><path d="M88 34 C82 34 78 36 75 38 L80 40 Z" fill="#334155"/>
      <path d="M44 52 C44 44 47 40 50 40 C53 40 56 44 56 52 C56 60 53 66 50 66 C47 66 44 60 44 52 Z" fill="${c.s}"/>
      <path d="M47.5 64 L50 74 L52.5 64 Z" fill="${c.a}"/>
    </g>
    <g fill="${c.ink}"><path d="M46 49 l3 1.5 l-3 1 z"/><path d="M54 49 l-3 1.5 l3 1 z"/></g>`,
  // Granite City Bison — charging bison head
  GCB: c => `
    <path d="M50 3 L91 26.5 V73.5 L50 97 L9 73.5 V26.5 Z" fill="${c.ink}"/>
    <path d="M50 9 L86 29.5 V70.5 L50 91 L14 70.5 V29.5 Z" fill="${c.a}"/>
    <path d="M50 14 L81.5 32 V68 L50 86 L18.5 68 V32 Z" fill="${c.p}"/>
    <path d="M50 14 L81.5 32 V50 L18.5 50 V32 Z" fill="#fff" opacity=".08"/>
    <g stroke="${c.ink}" stroke-width="2.8" stroke-linejoin="round">
      <path d="M31 42 C18 42 11 32 13 18 C18 27 25 31 34 31 Z" fill="#F5F5F4"/>
      <path d="M69 42 C82 42 89 32 87 18 C82 27 75 31 66 31 Z" fill="#F5F5F4"/>
      <path d="M33 28 C40 22 60 22 67 28 C74 34 73 44 68 50 C66 62 60 76 50 79 C40 76 34 62 32 50 C27 44 26 34 33 28 Z" fill="#7C4A26"/>
      <path d="M30 34 C36 22 64 22 70 34 C64 38 57 36 50 41 C43 36 36 38 30 34 Z" fill="#3B2412"/>
      <path d="M42 66 C44 62 56 62 58 66 C58 73 55 78 50 78 C45 78 42 73 42 66 Z" fill="#A16207"/>
      <path d="M37 46 L46 50 L43 53 Z" fill="${c.a}"/><path d="M63 46 L54 50 L57 53 Z" fill="${c.a}"/>
    </g>
    <g fill="${c.ink}"><ellipse cx="46.5" cy="70" rx="1.6" ry="2.4"/><ellipse cx="53.5" cy="70" rx="1.6" ry="2.4"/></g>
`,
};

/* ---------- generated badges for expansion teams ---------- */
const circ = (x, y, r) => `M${x - r} ${y} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0 Z`;
const starPath = (cx, cy, R, r, n) => 'M' + Array.from({ length: n * 2 }, (_, i) => { const a = Math.PI / n * i - Math.PI / 2, rr = i % 2 ? r : R; return (cx + rr * Math.cos(a)).toFixed(1) + ' ' + (cy + rr * Math.sin(a)).toFixed(1); }).join(' L') + ' Z';
const gearPath = () => { const pts = []; for (let i = 0; i < 40; i++) { const a = Math.PI * 2 * i / 40, tooth = Math.floor(i / 2.5) % 2 === 0; const r = tooth ? 36 : 28; pts.push((50 + r * Math.cos(a)).toFixed(1) + ' ' + (52 + r * Math.sin(a)).toFixed(1)); } return 'M' + pts.join(' L') + ' Z ' + circ(50, 52, 11); };
const sunPath = () => circ(50, 52, 16) + ' ' + Array.from({ length: 12 }, (_, i) => { const a = Math.PI * 2 * i / 12, b = 0.16; const p = (r, t) => (50 + r * Math.cos(t)).toFixed(1) + ' ' + (52 + r * Math.sin(t)).toFixed(1); return `M${p(21, a - b)} L${p(38, a)} L${p(21, a + b)} Z`; }).join(' ');
const GEN_GLYPHS = {
  bolt: 'M58 10 L26 56 H46 L38 92 L74 40 H54 L64 10 Z',
  star: starPath(50, 54, 38, 16, 5),
  crown: 'M18 70 L14 30 L34 48 L50 20 L66 48 L86 30 L82 70 Z M18 76 H82 V86 H18 Z',
  flame: 'M50 8 C64 28 80 40 76 64 C74 80 64 90 50 90 C34 90 24 80 24 64 C24 48 34 42 36 28 C42 38 45 44 50 47 C55 36 56 24 50 8 Z',
  paw: 'M50 50 C66 50 76 64 74 75 C72 86 61 88 50 83 C39 88 28 86 26 75 C24 64 34 50 50 50 Z ' + circ(28, 40, 8) + ' ' + circ(42, 27, 8.5) + ' ' + circ(58, 27, 8.5) + ' ' + circ(72, 40, 8),
  anchor: 'M46 28 H54 V76 C64 74 72 68 76 60 L86 64 C80 78 66 88 50 88 C34 88 20 78 14 64 L24 60 C28 68 36 74 46 76 Z M32 34 H68 V42 H32 Z ' + circ(50, 18, 9),
  wing: 'M14 74 C26 40 56 18 88 18 C84 28 76 32 66 34 C76 37 80 42 82 47 C72 49 66 49 58 48 C65 53 68 58 68 63 C57 63 49 61 42 58 C37 67 28 74 14 74 Z',
  gear: gearPath(),
  sun: sunPath(),
  mountain: 'M6 82 L38 30 L52 52 L64 32 L94 82 Z',
  trident: 'M46 30 H54 V92 H46 Z M26 16 L32 44 C33 54 42 58 50 58 C58 58 67 54 68 44 L74 16 L62 28 L62 42 C62 48 56 50 50 50 C44 50 38 48 38 42 L38 28 Z M50 8 L58 26 H42 Z',
  claw: 'M24 16 C36 40 36 64 22 88 L32 88 C46 64 46 40 34 16 Z M42 14 C54 38 54 62 40 88 L50 88 C64 62 64 38 52 14 Z M60 16 C72 40 72 64 58 88 L68 88 C82 64 82 40 70 16 Z',
  fist: 'M26 40 C26 30 34 28 40 31 C42 23 52 23 54 30 C58 23 68 25 68 32 C74 30 78 35 78 42 L78 62 C78 78 66 88 52 88 C36 88 26 78 26 62 Z',
  fin: 'M16 70 C40 66 54 46 64 10 C70 36 76 56 90 70 Z M6 80 C22 70 36 88 50 80 C64 72 78 88 94 80 V92 H6 Z',
  horseshoe: 'M22 14 H40 V54 C40 64 44 70 50 70 C56 70 60 64 60 54 V14 H78 V56 C78 76 66 88 50 88 C34 88 22 76 22 56 Z',
  fang: 'M16 20 H84 C84 38 74 48 64 50 L57 88 L50 56 L43 88 L36 50 C26 48 16 38 16 20 Z',
  swirl: 'M50 12 C76 12 90 32 86 54 C82 74 62 84 46 78 C32 72 28 56 36 46 C44 38 58 40 60 50 C62 58 54 62 50 58 C56 56 54 48 48 48 C40 50 40 64 50 68 C64 72 76 60 74 46 C72 30 56 22 40 26 C22 32 14 50 20 66 C10 52 12 30 26 20 C32 15 40 12 50 12 Z',
  foot: 'M44 40 C60 38 70 52 68 70 C66 84 56 92 46 90 C34 88 30 76 32 62 C33 52 36 42 44 40 Z ' + circ(38, 26, 6) + ' ' + circ(50, 20, 6.5) + ' ' + circ(62, 23, 6) + ' ' + circ(71, 31, 5.5) + ' ' + circ(76, 42, 5),
  lantern: 'M38 14 H62 V22 H38 Z M32 26 H68 L72 76 H28 Z M42 80 H58 V90 H42 Z',
  feather: 'M74 8 C40 20 24 50 28 90 L36 90 C38 60 50 34 74 8 Z M74 8 C66 34 56 52 44 66 C40 58 42 44 46 38 C52 28 62 16 74 8 Z',
};
const darkenHex = (hex, k) => { const n = parseInt(hex.slice(1), 16); const f = c => Math.round(((n >> c) & 255) * (1 - k)); return '#' + [16, 8, 0].map(c => f(c).toString(16).padStart(2, '0')).join(''); };
function genLogo(team) {
  const ink = darkenHex(team.primary, 0.75), shape = SHAPES[team.shape] || SHAPES.circle, g = GEN_GLYPHS[team.glyph] || GEN_GLYPHS.star;
  const sc = (k) => `transform="translate(50 50) scale(${k}) translate(-50 -50)"`;
  return `<path d="${shape}" fill="${ink}"/><path d="${shape}" fill="${team.accent}" ${sc(0.9)}/><path d="${shape}" fill="${team.primary}" ${sc(0.8)}/>
    <clipPath id="gtop"><rect x="0" y="0" width="100" height="50"/></clipPath><path d="${shape}" fill="#fff" opacity=".1" clip-path="url(#gtop)" ${sc(0.8)}/>
    <g ${sc(0.56)}><path d="${g}" fill="${team.secondary}" stroke="${ink}" stroke-width="3.5" stroke-linejoin="round" fill-rule="${team.glyph === 'gear' ? 'evenodd' : 'nonzero'}"/></g>`;
}
const LOGO_INK = { IVF: '#140f0d', PCT: '#042f2e', MRS: '#1c0a0a', NRF: '#0b1430', CHL: '#1a1207', SLC: '#1e0b3d', BPG: '#082036', GCB: '#120f0e' };
// Suggestion #28: 32-team league logos are a plain circle, left half primary, right half secondary
function splitLogo(team) {
  const ink = darkenHex(team.primary, 0.55);
  return `<path d="M50 4 A46 46 0 0 0 50 96 Z" fill="${team.primary}"/><path d="M50 4 A46 46 0 0 1 50 96 Z" fill="${team.secondary}"/>
    <circle cx="50" cy="50" r="46" fill="none" stroke="${ink}" stroke-width="3"/>`;
}
function logoInner(team) {
  if (splitLogoTeam(team)) return splitLogo(team);
  const art = LOGO_ART[team.abbr];
  if (!art && GEN_GLYPHS[team.glyph]) return genLogo(team);
  if (!art) return `<path d="${SHAPES[team.shape]}" fill="${team.primary}" stroke="${team.secondary}" stroke-width="6"/><path d="${GLYPHS[team.glyph]}" fill="${team.secondary}" transform="translate(50 50) scale(.62) translate(-50 -52)"/>`;
  return art({ p: team.primary, s: team.secondary, a: team.accent, ink: LOGO_INK[team.abbr] || darkenHex(team.primary, 0.78) });
}
let LOGO_UID = 0;
// The installed app ships painted logo images; the Claude-link version keeps the drawn badges
// filled in by build.py from the files in logos/ (falls back to the drawn badges for any team without one)
const LOGO_FILE_TEAMS = '__LOGO_FILES__'.split(' ');
const logoFile = team => typeof window !== 'undefined' && window.LOGO_IMG_BASE && !splitLogoTeam(team) && LOGO_FILE_TEAMS.includes(team.abbr) ? window.LOGO_IMG_BASE + team.abbr + '.webp' + (window.LOGO_VER ? '?v=' + window.LOGO_VER : '') : null;
function logoSVG(team, size = 40) {
  const f = logoFile(team);
  if (f) return `<img class="logo" src="${f}" width="${size}" height="${size}" alt="${esc(teamLabel(team))} logo" loading="lazy" decoding="async" draggable="false">`;
  // ids inside each copy must be unique so clip paths don't collide on one page
  const n = ++LOGO_UID, inner = logoInner(team).replace(/id="(\w+)"/g, `id="$1${n}"`).replace(/url\(#(\w+)\)/g, `url(#$1${n})`);
  return `<svg class="logo" width="${size}" height="${size}" viewBox="0 0 100 100" role="img" aria-label="${esc(teamLabel(team))} logo">${inner}</svg>`;
}
const LOGO_IMG = {};
function logoImage(team) {
  if (typeof Image === 'undefined') return null;
  let im = LOGO_IMG[team.abbr];
  if (!im) {
    im = LOGO_IMG[team.abbr] = new Image();
    const f = logoFile(team);
    if (f) { im.src = f; return null; }
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 100 100">${logoInner(team)}</svg>`);
  }
  return im.complete && im.naturalWidth ? im : null;
}

/* ---------- Gridiron Franchise brand mark: shield + helmet ---------- */
const BRAND = { navy:'#0B1E4F', deep:'#081638', orange:'#F26A1B', gold:'#FACC15', chalk:'#F8FAFC' };
const BRAND_MARK_SRC = 'data:image/webp;base64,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';   // the shield + helmet app mark
function brandMark(size) {
  return `<img class="brand-mark" src="${BRAND_MARK_SRC}" width="${size}" height="${size}" alt="Gridiron Franchise">`;
}
function brandLockup(markSize) {
  const m = window.LOGO_IMG_BASE ? `<img class="brand-mark" src="/brand/mark.webp" width="${markSize}" height="${markSize}" alt="Gridiron Franchise">` : brandMark(markSize);
  return `<div class="brand-lockup">${m}<div class="brand-word"><span class="bw-1">GRIDIRON</span><span class="bw-2">FRANCHISE</span></div></div>`;
}
