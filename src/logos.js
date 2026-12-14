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
function logoInner(team) {
  const art = LOGO_ART[team.abbr];
  if (!art && GEN_GLYPHS[team.glyph]) return genLogo(team);
  if (!art) return `<path d="${SHAPES[team.shape]}" fill="${team.primary}" stroke="${team.secondary}" stroke-width="6"/><path d="${GLYPHS[team.glyph]}" fill="${team.secondary}" transform="translate(50 50) scale(.62) translate(-50 -52)"/>`;
  return art({ p: team.primary, s: team.secondary, a: team.accent, ink: LOGO_INK[team.abbr] || darkenHex(team.primary, 0.78) });
}
let LOGO_UID = 0;
// The installed app ships painted logo images; the Claude-link version keeps the drawn badges
const LOGO_FILE_TEAMS = 'IVF PCT MRS NRF CHL SLC BPG GCB RWR SHL HPK ASM TML CPP DMK EFP SBG MBB PRM TRS GHW BRI SVS KPM OHP RMO CVV WWC PCS LCL SMH IRR'.split(' ');
const logoFile = team => typeof window !== 'undefined' && window.LOGO_IMG_BASE && LOGO_FILE_TEAMS.includes(team.abbr) ? window.LOGO_IMG_BASE + team.abbr + '.webp' : null;
function logoSVG(team, size = 40) {
  const f = logoFile(team);
  if (f) return `<img class="logo" src="${f}" width="${size}" height="${size}" alt="${esc(team.name)} logo" loading="lazy" decoding="async" draggable="false">`;
  // ids inside each copy must be unique so clip paths don't collide on one page
  const n = ++LOGO_UID, inner = logoInner(team).replace(/id="(\w+)"/g, `id="$1${n}"`).replace(/url\(#(\w+)\)/g, `url(#$1${n})`);
  return `<svg class="logo" width="${size}" height="${size}" viewBox="0 0 100 100" role="img" aria-label="${team.name} logo">${inner}</svg>`;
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
function brandMark(size) {
  return `<svg class="brand-mark" width="${size}" height="${size}" viewBox="0 0 100 100" aria-label="Gridiron Franchise"><defs><clipPath id="bmc"><path d="M38 52 C37 38 47.5 28 60.5 28 C73.5 28 82 38 82 51.5 C82 60 78.5 66 72.5 70 L59 70 C56 70 54.5 68.6 54 66 L53 61 L43 61 C40 61 38.3 57.5 38 52 Z"/></clipPath></defs><path d="M50 6 L85 17 V46 C85 70 70 84.5 50 94 C30 84.5 15 70 15 46 V17 Z" fill="#081638" stroke="#F8FAFC" stroke-width="3.2" stroke-linejoin="round"/><path d="M50 13 L78.6 22 V46.3 C78.6 66 66.5 78 50 86.3 C33.5 78 21.4 66 21.4 46.3 V22 Z" fill="none" stroke="#F26A1B" stroke-width="3.2" stroke-linejoin="round"/><g transform="translate(50 51) scale(.86) translate(-56.5 -49.5)"><path d="M38 52 C37 38 47.5 28 60.5 28 C73.5 28 82 38 82 51.5 C82 60 78.5 66 72.5 70 L59 70 C56 70 54.5 68.6 54 66 L53 61 L43 61 C40 61 38.3 57.5 38 52 Z" fill="#F8FAFC"/><path d="M44.5 42.5 C49.5 36.5 55 34.6 60.5 34.6 C69.5 34.6 75.6 40 77.8 48" fill="none" stroke="#F26A1B" stroke-width="4.4" stroke-linecap="round" clip-path="url(#bmc)"/><path d="M38 52 C37 38 47.5 28 60.5 28 C73.5 28 82 38 82 51.5 C82 60 78.5 66 72.5 70 L59 70 C56 70 54.5 68.6 54 66 L53 61 L43 61 C40 61 38.3 57.5 38 52 Z" fill="none" stroke="#081638" stroke-width="1.2"/><circle cx="65" cy="56" r="2.5" fill="#081638"/><path d="M66.50,36.90 L68.32,41.99 L73.73,42.15 L69.45,45.46 L70.97,50.65 L66.50,47.60 L62.03,50.65 L63.55,45.46 L59.27,42.15 L64.68,41.99Z" fill="#FACC15" stroke="#081638" stroke-width="0.9" stroke-linejoin="round"/><g fill="none" stroke="#F26A1B" stroke-linecap="round" stroke-linejoin="round"><path d="M45 47.5 C37 47.5 31.5 50.5 31.5 56.5 C31.5 64.5 37.5 71 48 71" stroke-width="3.4"/><path d="M32.2 55.5 H52.5M34.6 64.3 H54" stroke-width="2.8"/><path d="M40.5 48.2 V70.3" stroke-width="2.6"/></g></g></svg>`;
}
function brandLockup(markSize) {
  const m = window.LOGO_IMG_BASE ? `<img class="brand-mark" src="/brand/mark.webp" width="${markSize}" height="${markSize}" alt="Gridiron Franchise">` : brandMark(markSize);
  return `<div class="brand-lockup">${m}<div class="brand-word"><span class="bw-1">GRIDIRON</span><span class="bw-2">FRANCHISE</span></div></div>`;
}
