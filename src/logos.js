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
const LOGO_INK = { IVF: '#140f0d', PCT: '#042f2e', MRS: '#1c0a0a', NRF: '#0b1430', CHL: '#1a1207', SLC: '#1e0b3d', BPG: '#082036', GCB: '#120f0e' };
function logoInner(team) {
  const art = LOGO_ART[team.abbr];
  if (!art) return `<path d="${SHAPES[team.shape]}" fill="${team.primary}" stroke="${team.secondary}" stroke-width="6"/><path d="${GLYPHS[team.glyph]}" fill="${team.secondary}" transform="translate(50 50) scale(.62) translate(-50 -52)"/>`;
  return art({ p: team.primary, s: team.secondary, a: team.accent, ink: LOGO_INK[team.abbr] || '#0B1120' });
}
let LOGO_UID = 0;
function logoSVG(team, size = 40) {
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
    im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 100 100">${logoInner(team)}</svg>`);
  }
  return im.complete && im.naturalWidth ? im : null;
}
