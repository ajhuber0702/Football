/* =====================================================================
   EXPANSION TEAM LOGOS — hand-drawn badges in the same style as the founders
   ===================================================================== */
const BADGE = {
  shield: ['M8 6 H92 V44 C92 72 72 90 50 98 C28 90 8 72 8 44 Z', 'M14 12 H86 V44 C86 68 69 84 50 91 C31 84 14 68 14 44 Z', 'M19 17 H81 V44 C81 65 66 79 50 85.5 C34 79 19 65 19 44 Z', 'M19 17 H81 V40 H19 Z'],
  circle: ['M50 3 A47 47 0 1 1 49.99 3 Z', 'M50 7.5 A42.5 42.5 0 1 1 49.99 7.5 Z', 'M50 12 A38 38 0 1 1 49.99 12 Z', 'M12 50 A38 38 0 0 1 88 50 Z'],
  hexagon: ['M50 3 L91 26.5 V73.5 L50 97 L9 73.5 V26.5 Z', 'M50 9 L86 29.5 V70.5 L50 91 L14 70.5 V29.5 Z', 'M50 14 L81.5 32 V68 L50 86 L18.5 68 V32 Z', 'M50 14 L81.5 32 V50 L18.5 50 V32 Z'],
  diamond: ['M50 2 L98 50 L50 98 L2 50 Z', 'M50 9 L91 50 L50 91 L9 50 Z', 'M50 15 L85 50 L50 85 L15 50 Z', 'M50 15 L85 50 H15 Z'],
};
// outer ink, rim, field, top sheen; returns markup plus a clip id for art that must stay inside
function badge(kind, c, rim, field, id) {
  const [o, r, f, h] = BADGE[kind];
  return `<path d="${o}" fill="${c.ink}"/><path d="${r}" fill="${rim || c.a}"/><path d="${f}" fill="${field || c.p}"/><path d="${h}" fill="#fff" opacity=".1"/>` + (id ? `<clipPath id="${id}"><path d="${f}"/></clipPath>` : '');
}
const ol = c => `stroke="${c.ink}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"`;
const dot = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;

Object.assign(LOGO_ART, {
  // Redwater Raptors — snarling raptor head over claw slashes
  RWR: c => badge('shield', c, c.s) + `
    <g fill="${c.ink}" opacity=".5"><path d="M22 24 C30 42 30 60 22 80 L26 80 C36 60 36 42 27 24 Z"/><path d="M31 22 C39 42 39 62 31 84 L35 84 C45 62 45 42 36 22 Z"/></g>
    <g ${ol(c)}>
      <path d="M30 44 C34 34 44 28 56 28 C66 28 76 32 86 40 L84 45 L62 49 L56 51 L76 55 L74 60 C66 64 56 66 48 64 L46 76 C40 80 32 80 28 76 C26 66 26 54 30 44 Z" fill="${c.s}"/>
      <path d="M44 30 C50 34 56 34 62 32" fill="none"/>
      <path d="M48 40 L62 37 L60 43 Z" fill="${c.ink}"/>
    </g>
    ${dot(56, 40, 1.6, c.a)}
    <g fill="#fff" stroke="${c.ink}" stroke-width=".9"><path d="M64 48.6 L66 53 L68 48.2 Z"/><path d="M70 47.6 L72 52 L74 47.2 Z"/><path d="M76 46.6 L78 50.5 L80 46 Z"/><path d="M60 55.4 L62 51.5 L64 55.8 Z"/><path d="M66 56.6 L68 52.6 L70 57 Z"/></g>
    <path d="M34 50 C38 48 42 48 46 50 M33 58 C37 56 41 56 45 58 M34 66 C37 64 40 64 43 66" fill="none" stroke="${c.p}" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M80 38 C82 37 84 38 85 40" fill="none" stroke="${c.ink}" stroke-width="1.6"/>`,
  // Sable Harbor Leviathans — sea serpent rising from the waves
  SHL: c => badge('circle', c, c.s, null, 'shlc') + `
    <g clip-path="url(#shlc)">
      <g ${ol(c)}>
        <path d="M22 78 C22 60 34 56 40 64 C44 70 42 80 50 80 C58 80 56 66 64 62 C72 58 80 64 80 78" fill="none" stroke="${c.ink}" stroke-width="11"/>
        <path d="M22 78 C22 60 34 56 40 64 C44 70 42 80 50 80 C58 80 56 66 64 62 C72 58 80 64 80 78" fill="none" stroke="${c.s}" stroke-width="6.5"/>
        <path d="M56 50 C52 36 58 24 70 22 C80 22 84 30 80 36 L72 34 L76 40 C70 46 62 48 56 50 Z" fill="${c.s}"/>
        <path d="M56 50 C58 58 62 62 64 62" fill="none" stroke="${c.ink}" stroke-width="11"/>
        <path d="M56 50 C58 58 62 62 64 62" fill="none" stroke="${c.s}" stroke-width="6.5"/>
        <path d="M58 26 L54 16 L62 22 L62 12 L68 21 L72 13 L73 22" fill="${c.a}" stroke-width="2"/>
      </g>
      ${dot(71, 29, 2.2, c.ink)}${dot(71.6, 28.4, .8, '#fff')}
      <path d="M8 82 C20 74 30 88 44 82 C58 76 68 88 92 80 V100 H8 Z" fill="${c.ink}" opacity=".85"/>
      <path d="M8 86 C22 80 32 92 46 86 C60 80 72 92 92 86" fill="none" stroke="${c.s}" stroke-width="2.2"/>
    </g>`,
  // Highpoint Kestrels — falcon head with the kestrel's cheek stripe
  HPK: c => badge('diamond', c, c.s) + `
    <g ${ol(c)}>
      <path d="M30 76 C20 62 22 44 34 33 C43 25 57 24 67 30 C71 33 73 37 73 41 L72 52 C67 60 59 66 52 70 L47 79 L43 72 L37 81 Z" fill="#F8FAFC"/>
      <path d="M68 33 C79 33 87 42 85 55 C82 51 78 49 74 49 L71 51 Z" fill="${c.s}"/>
      <path d="M34 33 C43 25 57 24 67 30 C59 30 51 34 47 41 C43 37 39 34 34 33 Z" fill="#334155"/>
      <path d="M57 46 C60 54 58 61 53 66 C52 59 53 52 54 46 Z" fill="#334155"/>
    </g>
    ${dot(61, 40, 4, c.ink)}${dot(61, 40, 2.1, c.s)}${dot(62, 39, .9, '#fff')}
    <path d="M55 35 C59 33 64 33 67 35" fill="none" stroke="${c.ink}" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M32 62 L40 58 M34 68 L42 64 M38 74 L45 70" stroke="#94A3B8" stroke-width="1.8" stroke-linecap="round"/>`,
  // Ashford Miners — crossed picks behind a miner's helmet with a lamp beam
  ASM: c => badge('hexagon', c, c.s) + `
    <path d="M50 30 L22 14 L78 14 Z" fill="${c.s}" opacity=".35"/>
    <g ${ol(c)}>
      <path d="M24 78 L70 26 L74 30 L28 82 Z" fill="#a16207"/><path d="M76 78 L30 26 L26 30 L72 82 Z" fill="#a16207"/>
      <path d="M58 20 C66 16 76 18 82 24 L76 30 C72 26 66 24 60 26 Z" fill="${c.a}"/><path d="M42 20 C34 16 24 18 18 24 L24 30 C28 26 34 24 40 26 Z" fill="${c.a}"/>
      <path d="M26 62 C26 44 36 34 50 34 C64 34 74 44 74 62 Z" fill="${c.s}"/>
      <path d="M20 62 H80 V70 H20 Z" fill="${c.s}"/>
      <path d="M44 34 H56 V62 H44 Z" fill="${c.a}" opacity=".6"/>
      <circle cx="50" cy="44" r="7" fill="#FEF9C3"/>
    </g>
    ${dot(50, 44, 3.2, '#fff')}`,
  // Tamarack Loons — loon gliding on the lake
  TML: c => badge('circle', c, c.a, null, 'tmlc') + `
    <g clip-path="url(#tmlc)"><path d="M10 68 H90 V100 H10 Z" fill="#0f3d33"/><path d="M14 72 C26 68 34 76 46 72 M54 76 C66 72 74 80 86 76" fill="none" stroke="${c.s}" stroke-width="1.8" opacity=".7"/></g>
    <g ${ol(c)}>
      <path d="M22 66 C24 54 36 48 50 50 L60 50 C60 40 64 30 72 28 C80 26 86 32 84 38 L92 40 L84 43 C80 46 74 46 72 50 C76 56 76 62 70 66 Z" fill="#111827"/>
      <path d="M30 64 C34 56 44 54 54 56 C62 58 66 62 66 66 Z" fill="${c.s}"/>
    </g>
    <g fill="#111827"><rect x="38" y="57" width="4" height="3"/><rect x="46" y="57" width="4" height="3"/><rect x="54" y="58" width="4" height="3"/><rect x="42" y="61" width="4" height="3"/><rect x="50" y="61" width="4" height="3"/><rect x="58" y="62" width="4" height="3"/></g>
    <path d="M64 44 C68 46 72 46 74 44" fill="none" stroke="${c.s}" stroke-width="2.4" stroke-dasharray="2 2"/>
    ${dot(76, 34, 2.4, c.a)}${dot(76.5, 33.5, .8, '#fff')}`,
  // Copperton Prospectors — gold pan full of nuggets under the hills
  CPP: c => badge('shield', c, c.s, null, 'cppc') + `
    <g clip-path="url(#cppc)"><path d="M10 52 L30 30 L42 42 L56 24 L90 56 V60 H10 Z" fill="${c.ink}" opacity=".6"/><path d="M56 24 L62 30 L58 30 L54 34 L52 28 Z" fill="#fff" opacity=".7"/></g>
    <g ${ol(c)}>
      <path d="M58 22 L68 62 L64 63 L54 23 Z" fill="#a16207"/>
      <path d="M50 18 C58 14 68 16 74 22 L70 26 C66 22 60 20 54 22 Z" fill="#CBD5E1"/>
      <path d="M18 60 H82 C80 72 68 82 50 82 C32 82 20 72 18 60 Z" fill="#78716C"/>
      <path d="M24 62 H76 C74 70 64 76 50 76 C36 76 26 70 24 62 Z" fill="#a8a29e"/>
    </g>
    <g fill="#FACC15" stroke="${c.ink}" stroke-width="1.4"><path d="M34 62 L40 58 L46 61 L44 66 L37 66 Z"/><path d="M48 60 L54 56 L60 60 L57 65 L50 65 Z"/><path d="M60 64 L64 61 L68 64 L66 67 L61 67 Z"/></g>
    <path d="M70 46 l2 -5 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 z" fill="#FEF08A"/>`,
  // Dunmore Knights — great helm with a plume
  DMK: c => badge('shield', c, c.a) + `
    <g ${ol(c)}>
      <path d="M50 22 C60 10 76 12 80 22 C72 20 64 24 60 30 Z" fill="${c.a}"/>
      <path d="M30 40 C30 28 38 22 50 22 C62 22 70 28 70 40 V70 C70 76 64 80 50 80 C36 80 30 76 30 70 Z" fill="${c.s}"/>
      <path d="M30 48 H70 V54 H30 Z" fill="${c.ink}"/>
      <path d="M48 22 H52 V80 H48 Z" fill="#94A3B8" stroke-width="1.4"/>
    </g>
    <g fill="${c.ink}">${[56, 60, 64, 68].map(y => `<rect x="38" y="${y}" width="6" height="2"/><rect x="56" y="${y}" width="6" height="2"/>`).join('')}</g>
    <path d="M34 30 C38 26 44 24 48 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".7"/>`,
  // Ember Falls Phoenix — firebird rising with flaming wings
  EFP: c => badge('diamond', c, c.s) + `
    <g ${ol(c)}>
      <path d="M50 52 C40 40 28 34 14 36 C22 40 26 44 28 48 C20 46 16 48 14 52 C22 52 28 54 32 58 C26 60 24 62 22 66 C32 64 42 64 50 66 Z" fill="${c.s}"/>
      <path d="M50 52 C60 40 72 34 86 36 C78 40 74 44 72 48 C80 46 84 48 86 52 C78 52 72 54 68 58 C74 60 76 62 78 66 C68 64 58 64 50 66 Z" fill="${c.s}"/>
      <path d="M44 66 C42 74 46 82 50 88 C54 82 58 74 56 66 Z" fill="${c.a}"/>
      <path d="M44 70 C42 56 44 44 50 36 C56 44 58 56 56 70 Z" fill="#FB923C"/>
      <path d="M50 36 C46 30 46 24 50 18 C52 24 56 26 54 32 Z" fill="${c.s}"/>
    </g>
    <path d="M30 48 C36 46 42 48 46 52 M70 48 C64 46 58 48 54 52" fill="none" stroke="#FB923C" stroke-width="2" stroke-linecap="round"/>
    ${dot(51, 31, 1.6, c.ink)}`,
});
Object.assign(LOGO_ART, {
  // Stonebridge Golems — stone face with glowing eyes
  SBG: c => badge('hexagon', c, c.s) + `
    <g ${ol(c)}>
      <path d="M28 30 L40 22 L62 22 L74 30 L76 52 L70 72 L56 80 L44 80 L30 72 L24 52 Z" fill="#A8A29E"/>
      <path d="M28 30 L40 22 L62 22 L74 30 L66 34 L36 34 Z" fill="#D6D3D1"/>
      <path d="M30 42 L46 40 L46 50 L32 50 Z" fill="${c.ink}"/><path d="M70 42 L54 40 L54 50 L68 50 Z" fill="${c.ink}"/>
      <path d="M46 54 L54 54 L56 62 L44 62 Z" fill="#78716C"/>
      <path d="M38 68 L62 68 L60 74 L40 74 Z" fill="${c.ink}"/>
    </g>
    <path d="M34 44 L44 43 L44 47 L35 48 Z M66 44 L56 43 L56 47 L65 48 Z" fill="${c.s}"/>
    <path d="M52 22 L48 30 L53 33 L49 38 M70 56 L64 60 L66 66" fill="none" stroke="${c.ink}" stroke-width="1.6" stroke-linecap="round"/>
    ${dot(40, 45.5, 1.2, '#fff')}${dot(60, 45.5, 1.2, '#fff')}`,
  // Marlow Bay Barracudas — toothy barracuda leaping through the bay
  MBB: c => badge('circle', c, c.a, null, 'mbbc') + `
    <g clip-path="url(#mbbc)"><path d="M10 74 C24 68 34 80 50 74 C66 68 76 80 92 74 V100 H10 Z" fill="#164e63"/><path d="M12 80 C26 74 36 86 52 80 C68 74 78 86 92 80" fill="none" stroke="${c.s}" stroke-width="1.8"/></g>
    <g ${ol(c)}>
      <path d="M14 80 L26 70 L18 60 L32 64 C40 50 56 36 76 28 C83 26 89 28 89 33 C88 40 82 45 75 45 C67 52 56 60 46 66 C42 68 38 70 34 72 L38 84 Z" fill="#CBD5E1"/>
      <path d="M46 50 L52 38 L58 46 Z M40 66 L36 76 L48 68 Z" fill="${c.a}"/>
      <path d="M34 66 C46 58 58 50 68 42" fill="none" stroke="#64748B" stroke-width="2"/>
    </g>
    <g fill="#fff" stroke="${c.ink}" stroke-width=".8"><path d="M82 40 L83 43 L85 40 Z"/><path d="M78 42 L79 45 L81 42 Z"/><path d="M74 44 L75 47 L77 44 Z"/></g>
    ${dot(80, 33, 2.2, c.ink)}${dot(80.6, 32.4, .7, "#fff")}
    <g fill="#64748B">${[[40, 62], [46, 58], [52, 54], [58, 50], [64, 46]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.1"/>`).join('')}</g>`,
  // Prairie City Mustangs — horse head with a flowing mane
  PRM: c => badge('shield', c, c.s) + `
    <g ${ol(c)}>
      <path d="M34 80 C30 66 32 52 38 42 C42 32 50 24 58 22 L60 16 L64 24 C70 26 74 32 76 38 L82 56 C84 62 80 66 74 64 L66 60 C62 66 60 74 62 82 Z" fill="${c.s}"/>
      <path d="M58 22 C48 24 40 34 36 46 C32 58 30 70 32 80 L24 76 C22 64 24 50 30 40 C26 40 24 38 22 36 C30 34 32 30 34 26 C40 22 50 20 58 22 Z" fill="${c.a}"/>
      <path d="M74 64 C76 60 80 58 82 56" fill="none"/>
    </g>
    ${dot(64, 36, 2.4, c.ink)}${dot(64.8, 35.2, .8, '#fff')}
    <path d="M78 58 C79 57 80 57 80.5 58" fill="none" stroke="${c.ink}" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M40 50 C44 46 48 44 52 44 M38 60 C42 56 46 54 50 54" fill="none" stroke="${c.p}" stroke-width="2" stroke-linecap="round" opacity=".8"/>`,
  // Thunder Ridge Storm — thundercloud firing a bolt over the ridge
  TRS: c => badge('diamond', c, c.s, null, 'trsc') + `
    <g clip-path="url(#trsc)"><path d="M10 80 L32 62 L44 72 L58 56 L90 80 V100 H10 Z" fill="${c.ink}"/></g>
    <g ${ol(c)}>
      <path d="M26 52 C20 52 18 44 24 40 C24 32 32 28 38 32 C40 24 50 20 58 24 C64 20 74 24 74 32 C82 32 84 42 78 46 C80 52 74 56 68 54 L32 54 C30 54 28 54 26 52 Z" fill="#CBD5E1"/>
      <path d="M30 44 C36 46 42 44 46 40 M54 44 C60 46 66 44 70 40" fill="none" stroke="#94A3B8" stroke-width="2"/>
      <path d="M52 50 L40 70 L50 70 L44 88 L64 62 L54 62 L62 50 Z" fill="${c.s}"/>
    </g>
    <path d="M30 60 L28 66 M36 60 L34 66 M68 60 L66 66 M74 58 L72 64" stroke="${c.a}" stroke-width="2" stroke-linecap="round"/>`,
  // Glenhaven Wolves — wolf head, ears up, ice-blue eyes
  GHW: c => badge('hexagon', c, c.a) + `
    <g ${ol(c)}>
      <path d="M26 22 L40 34 C46 32 54 32 60 34 L74 22 L74 44 C80 50 80 58 76 64 L62 80 L50 86 L38 80 L24 64 C20 58 20 50 26 44 Z" fill="${c.s}"/>
      <path d="M30 30 L38 36 L32 42 Z M70 30 L62 36 L68 42 Z" fill="#94A3B8"/>
      <path d="M40 54 C44 52 56 52 60 54 L56 74 L50 80 L44 74 Z" fill="#F8FAFC"/>
      <path d="M44 72 C46 70 54 70 56 72 L50 78 Z" fill="${c.ink}"/>
      <path d="M26 44 C32 46 38 46 42 44 L40 34 M74 44 C68 46 62 46 58 44 L60 34" fill="none" stroke-width="1.8"/>
    </g>
    <path d="M34 50 L44 47 L42 52 Z M66 50 L56 47 L58 52 Z" fill="${c.a}" stroke="${c.ink}" stroke-width="1.4"/>
    <path d="M34 48 L44 44 M66 48 L56 44" stroke="${c.ink}" stroke-width="2" stroke-linecap="round"/>`,
  // Blackrock Ironclads — riveted anchor with chain
  BRI: c => badge('shield', c, c.a) + `
    <g fill="none" stroke="${c.ink}" stroke-width="5"><path d="M62 24 C72 26 76 34 72 40 C68 46 74 52 80 50"/></g>
    <g fill="none" stroke="#94A3B8" stroke-width="2.6"><path d="M62 24 C72 26 76 34 72 40 C68 46 74 52 80 50"/></g>
    <g ${ol(c)}>
      ${`<circle cx="50" cy="24" r="7" fill="none" stroke="${c.ink}" stroke-width="6"/><circle cx="50" cy="24" r="7" fill="none" stroke="${c.s}" stroke-width="3"/>`}
      <path d="M46 30 H54 V74 C62 72 68 68 72 60 L66 58 L80 50 L80 66 L76 62 C70 74 60 82 50 84 C40 82 30 74 24 62 L20 66 L20 50 L34 58 L28 60 C32 68 38 72 46 74 Z" fill="${c.s}"/>
      <path d="M32 38 H68 V46 H32 Z" fill="${c.s}"/>
    </g>
    <g fill="${c.ink}">${[[36, 42], [44, 42], [56, 42], [64, 42], [50, 40], [50, 52], [50, 62]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.4"/>`).join('')}</g>`,
  // Sunvale Scorchers — blazing sun with flame rays
  SVS: c => badge('circle', c, c.s) + `
    <g ${ol(c)}>
      ${Array.from({ length: 12 }, (_, i) => { const a = i * 30; return `<path d="M50 14 C55 22 56 26 54 30 L46 30 C44 26 45 22 50 14 Z" fill="${i % 2 ? '#FBBF24' : c.s}" transform="rotate(${a} 50 50)"/>`; }).join('')}
      <circle cx="50" cy="50" r="19" fill="#FBBF24"/>
    </g>
    <circle cx="50" cy="50" r="13" fill="#FDE68A"/>
    <path d="M40 46 L47 48 M60 46 L53 48" stroke="${c.a}" stroke-width="2.4" stroke-linecap="round"/>
    ${dot(44, 50, 2, c.a)}${dot(56, 50, 2, c.a)}
    <path d="M42 56 C46 60 54 60 58 56" fill="none" stroke="${c.a}" stroke-width="2.4" stroke-linecap="round"/>`,
  // Kingsport Monarchs — jeweled crown over a royal cross
  KPM: c => badge('shield', c, c.s) + `
    <g ${ol(c)}>
      <path d="M48 16 H52 V22 H58 V26 H52 V32 H48 V26 H42 V22 H48 Z" fill="${c.s}"/>
      <path d="M22 70 L18 38 L34 52 L42 34 L50 46 L58 34 L66 52 L82 38 L78 70 Z" fill="${c.s}"/>
      <path d="M22 70 H78 V80 H22 Z" fill="${c.s}"/>
      <path d="M22 74 H78" fill="none" stroke-width="1.6"/>
    </g>
    ${dot(18, 38, 3, c.s)}${dot(42, 34, 3, c.s)}${dot(58, 34, 3, c.s)}${dot(82, 38, 3, c.s)}
    <g stroke="${c.ink}" stroke-width="1.4">${dot(36, 63, 3.4, '#DC2626')}${dot(50, 61, 4, '#2563EB')}${dot(64, 63, 3.4, '#16A34A')}</g>
    <g fill="${c.ink}">${[28, 36, 44, 56, 64, 72].map(x => `<circle cx="${x}" cy="77" r="1.2"/>`).join('')}</g>`,
});
Object.assign(LOGO_ART, {
  // Old Harbor Privateers — skull in a tricorn over crossed cutlasses
  OHP: c => badge('hexagon', c, c.s) + `
    <g ${ol(c)}>
      <path d="M22 80 L74 28 L78 32 L26 84 Z" fill="#CBD5E1"/><path d="M78 80 L26 28 L22 32 L74 84 Z" fill="#CBD5E1"/>
      <path d="M70 24 L82 22 L80 34 Z M30 24 L18 22 L20 34 Z" fill="#a16207"/>
      <path d="M34 50 C34 38 42 32 50 32 C58 32 66 38 66 50 C66 58 62 62 60 64 V72 H40 V64 C38 62 34 58 34 50 Z" fill="#F5F5F4"/>
      <path d="M20 40 C30 30 40 34 50 26 C60 34 70 30 80 40 C70 40 62 42 50 42 C38 42 30 40 20 40 Z" fill="#111827"/>
    </g>
    <path d="M40 48 C40 44 46 44 46 48 C46 52 40 52 40 48 Z M54 48 C54 44 60 44 60 48 C60 52 54 52 54 48 Z M48 56 L50 53 L52 56 Z" fill="${c.ink}"/>
    <path d="M44 64 V70 M48 64 V70 M52 64 V70 M56 64 V70" stroke="${c.ink}" stroke-width="1.4"/>
    <path d="M44 36 l1.5 -3 l1.5 3 l3 .4 l-2.2 2 l.6 3 l-2.9 -1.5 l-2.9 1.5 l.6 -3 l-2.2 -2 z" fill="${c.a === '#0F172A' ? '#FACC15' : c.a}" transform="translate(5 0)"/>`,
  // Rivermouth Otters — grinning otter face
  RMO: c => badge('circle', c, c.a, null, 'rmoc') + `
    <g clip-path="url(#rmoc)"><path d="M10 74 C24 68 36 80 50 74 C64 68 76 80 90 74 V100 H10 Z" fill="${c.a}" opacity=".85"/></g>
    <g ${ol(c)}>
      <circle cx="27" cy="42" r="4.5" fill="#78350F"/><circle cx="73" cy="42" r="4.5" fill="#78350F"/>
      <path d="M20 54 C20 40 34 32 50 32 C66 32 80 40 80 54 C80 68 66 76 50 76 C34 76 20 68 20 54 Z" fill="${c.p}"/>
      <path d="M30 60 C30 52 40 50 50 52 C60 50 70 52 70 60 C70 68 60 73 50 73 C40 73 30 68 30 60 Z" fill="#FDE68A"/>
      <path d="M45 54 C45 51 55 51 55 54 C55 57 52 59 50 59 C48 59 45 57 45 54 Z" fill="${c.ink}"/>
    </g>
    ${dot(38, 46, 3.2, c.ink)}${dot(62, 46, 3.2, c.ink)}${dot(39, 45, 1.1, '#fff')}${dot(63, 45, 1.1, '#fff')}
    <path d="M44 64 C47 67 53 67 56 64" fill="none" stroke="${c.ink}" stroke-width="2" stroke-linecap="round"/>
    <path d="M18 58 L36 60 M18 64 L36 63 M82 58 L64 60 M82 64 L64 63" stroke="${c.ink}" stroke-width="1.3" stroke-linecap="round"/><g fill="${c.ink}">${dot(41, 61, .9, c.ink)}${dot(44, 63, .9, c.ink)}${dot(59, 61, .9, c.ink)}${dot(56, 63, .9, c.ink)}</g>`,
  // Crown Valley Vipers — striking viper, fangs bared
  CVV: c => badge('diamond', c, c.s) + `
    <g ${ol(c)}>
      <path d="M30 80 C18 74 18 60 30 56 C42 52 54 60 62 54 C68 50 66 42 60 40" fill="none" stroke="${c.ink}" stroke-width="12"/>
      <path d="M30 80 C18 74 18 60 30 56 C42 52 54 60 62 54 C68 50 66 42 60 40" fill="none" stroke="${c.s}" stroke-width="7"/>
      <path d="M40 40 C40 28 52 20 64 22 C76 24 84 32 82 40 L72 42 L76 48 C70 50 62 50 56 48 C48 50 40 48 40 40 Z" fill="${c.s}"/>
      <path d="M56 48 C62 52 70 52 76 48 L72 42 Z" fill="#7F1D1D"/>
    </g>
    <path d="M62 48 L63 54 L65 48 Z M70 48 L71 54 L73 47.5 Z" fill="#fff" stroke="${c.ink}" stroke-width=".8"/>
    <path d="M56 30 L66 32 L58 36 Z" fill="${c.ink}"/>${dot(61, 32.5, 1.3, '#FACC15')}
    <path d="M44 36 C50 32 56 30 62 28" fill="none" stroke="${c.p}" stroke-width="2" stroke-linecap="round"/>
    <g fill="${c.p}">${[[26, 66], [32, 58], [44, 57], [54, 57]].map(([x, y]) => `<path d="M${x} ${y} l3 -2 l3 2 l-3 2 z"/>`).join('')}</g>`,
  // Westwind Cyclones — twisting funnel cloud
  WWC: c => badge('circle', c, c.s, null, 'wwcc') + `
    <g ${ol(c)}>
      <path d="M20 26 C30 20 70 20 80 26 C76 32 24 32 20 26 Z" fill="#E2E8F0"/>
      <path d="M24 36 C34 32 66 32 74 36 C70 42 30 42 24 36 Z" fill="#CBD5E1"/>
      <path d="M30 46 C38 42 62 42 68 46 C64 52 36 52 30 46 Z" fill="#E2E8F0"/>
      <path d="M36 56 C42 53 58 53 62 56 C58 61 40 61 36 56 Z" fill="#CBD5E1"/>
      <path d="M42 65 C46 63 54 63 56 65 C54 69 44 69 42 65 Z" fill="#E2E8F0"/>
      <path d="M46 73 C48 72 52 72 53 73 C52 76 47 76 46 73 Z M48 80 L50 78 L51 81 Z" fill="#CBD5E1"/>
    </g>
    <g fill="${c.a}" stroke="${c.ink}" stroke-width="1"><path d="M22 54 L28 52 L26 58 Z"/><path d="M74 60 L80 58 L78 64 Z"/><path d="M66 72 L70 70 L69 75 Z"/></g>
    <path d="M14 46 C20 44 24 46 26 50 M86 44 C80 42 76 44 74 48" fill="none" stroke="${c.s}" stroke-width="2" stroke-linecap="round"/>`,
  // Pinecrest Sasquatch — shaggy face peering through the pines
  PCS: c => badge('shield', c, c.s, null, 'pcsc') + `
    <g clip-path="url(#pcsc)" fill="#1a2e05" opacity=".8"><path d="M16 70 L24 46 L32 70 Z M68 70 L76 44 L84 70 Z M20 60 L24 40 L28 60 Z M72 58 L76 36 L80 58 Z"/></g>
    <g ${ol(c)}>
      <path d="M26 56 C22 44 28 30 38 26 L42 30 L46 24 L50 30 L54 24 L58 30 L62 26 C72 30 78 44 74 56 C76 66 70 78 62 82 L56 78 L50 84 L44 78 L38 82 C30 78 24 66 26 56 Z" fill="#78350F"/>
      <path d="M34 50 C34 42 42 40 50 42 C58 40 66 42 66 50 C66 62 60 72 50 72 C40 72 34 62 34 50 Z" fill="#D6B88C"/>
      <path d="M34 44 C40 40 46 42 48 46 C42 46 38 46 34 44 Z M66 44 C60 40 54 42 52 46 C58 46 62 46 66 44 Z" fill="#451a03"/>
      <path d="M44 58 C46 55 54 55 56 58 L50 62 Z" fill="#451a03"/>
    </g>
    ${dot(42, 50, 2.4, c.ink)}${dot(58, 50, 2.4, c.ink)}${dot(42.6, 49.4, .8, '#fff')}${dot(58.6, 49.4, .8, '#fff')}
    <path d="M42 66 C46 68 54 68 58 66" fill="none" stroke="#451a03" stroke-width="2" stroke-linecap="round"/>`,
  // Lantern City Lamplighters — ornate street lantern throwing light
  LCL: c => badge('hexagon', c, c.s) + `
    <g fill="${c.s}" opacity=".25">${Array.from({ length: 8 }, (_, i) => `<path d="M50 50 L46 18 L54 18 Z" transform="rotate(${i * 45} 50 50)"/>`).join('')}</g>
    <g ${ol(c)}>
      <path d="M44 16 H56 L58 22 H42 Z" fill="${c.a}"/>
      <path d="M38 24 H62 L60 30 H40 Z" fill="${c.a}"/>
      <path d="M40 30 H60 L64 64 H36 Z" fill="#FEF3C7"/>
      <path d="M34 64 H66 V70 H34 Z" fill="${c.a}"/>
      <path d="M46 70 H54 V86 H46 Z" fill="${c.a}"/>
      <path d="M50 30 V64 M38 47 H62" fill="none" stroke-width="2"/>
    </g>
    <path d="M50 38 C54 44 54 50 50 56 C46 50 46 44 50 38 Z" fill="#F59E0B"/>${dot(50, 50, 2.2, '#FEF08A')}`,
  // Saltmarsh Herons — heron standing tall in the reeds
  SMH: c => badge('diamond', c, c.s, null, 'smhc') + `
    <g clip-path="url(#smhc)"><path d="M10 74 C24 70 36 78 50 74 C64 70 76 78 90 74 V100 H10 Z" fill="${c.ink}" opacity=".7"/>
      <g stroke="#84CC16" stroke-width="2" stroke-linecap="round"><path d="M24 76 V58 M28 76 V62 M74 76 V56 M78 76 V62"/></g></g>
    <g ${ol(c)}>
      <path d="M48 62 L46 80 M54 62 L56 76 L60 74" fill="none" stroke="${c.ink}" stroke-width="3.4"/>
      <path d="M48 62 L46 80 M54 62 L56 76 L60 74" fill="none" stroke="${c.a}" stroke-width="1.6"/>
      <path d="M36 52 C36 42 46 38 56 42 C62 45 64 52 62 58 C58 64 48 66 40 62 C38 60 36 56 36 52 Z" fill="${c.s}"/>
      <path d="M56 44 C54 36 54 30 58 26 C62 22 66 22 68 24" fill="none" stroke="${c.ink}" stroke-width="7"/>
      <path d="M56 44 C54 36 54 30 58 26 C62 22 66 22 68 24" fill="none" stroke="${c.s}" stroke-width="3.6"/>
      <path d="M66 20 C70 20 72 22 72 25 L88 28 L72 29 C70 30 66 29 65 26 Z" fill="${c.a}"/>
      <path d="M36 52 C30 54 26 58 24 62 C30 62 36 60 40 58 Z" fill="#CBD5E1"/>
    </g>
    ${dot(68, 23.5, 1.3, c.ink)}<path d="M64 20 C60 18 56 18 54 20" fill="none" stroke="${c.ink}" stroke-width="1.8" stroke-linecap="round"/>`,
  // Ironridge Rivets — riveted gear with a wrench through it
  IRR: c => badge('hexagon', c, c.s) + `
    <g ${ol(c)}>
      <path d="${Array.from({ length: 10 }, (_, i) => { const a0 = i * 36, p = (r, d) => { const t = (a0 + d) * Math.PI / 180; return (50 + r * Math.cos(t)).toFixed(1) + ' ' + (50 + r * Math.sin(t)).toFixed(1); }; return (i ? 'L' : 'M') + p(27, -14) + ' L' + p(35, -9) + ' L' + p(35, 9) + ' L' + p(27, 14); }).join(' ') + ' Z'}" fill="#94A3B8"/>
      <circle cx="50" cy="50" r="12" fill="${c.p}"/>
      <path d="M26 76 L58 44 C56 38 60 30 68 28 L64 36 L70 40 L76 34 C76 42 70 48 62 48 L30 80 C28 82 24 80 26 76 Z" fill="${c.s}"/>
    </g>
    <g fill="${c.ink}">${Array.from({ length: 10 }, (_, i) => { const t = (i * 36 + 18) * Math.PI / 180; return `<circle cx="${(50 + 22 * Math.cos(t)).toFixed(1)}" cy="${(50 + 22 * Math.sin(t)).toFixed(1)}" r="1.5"/>`; }).join('')}</g>`,
});
