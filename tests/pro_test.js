// 32-team league (suggestion #25): schedule shape, conference playoffs, several simulated seasons
const C = require('../src/core.js');
C.newLeague('BUF', 777);
let S = C.S, ok = true;
const fail = m => { ok = false; console.log('FAIL', m); };
if (Object.keys(S.teams).length !== 32) fail('teams');
for (let s = 0; s < 4; s++) {
  S = C.S;
  const sch = S.schedule, cnt = {}, seen = {};
  if (sch.length !== 17) fail('weeks ' + sch.length);
  sch.forEach((w, i) => { const wk = new Set(); for (const g of w) { if (wk.has(g.home) || wk.has(g.away)) fail('double booked wk' + i); wk.add(g.home); wk.add(g.away); cnt[g.home] = (cnt[g.home] || 0) + 1; cnt[g.away] = (cnt[g.away] || 0) + 1;
    const k = [g.home, g.away].sort().join('-'); seen[k] = (seen[k] || 0) + 1; } if (wk.size !== 32) fail('week size'); });
  for (const a in S.teams) { if (cnt[a] !== 17) fail('games ' + a); }
  for (const k in seen) { const [a, b] = k.split('-'); const same = S.teams[a].div === S.teams[b].div; if (seen[k] !== (same ? 2 : 1)) fail('pair ' + k + ' ' + seen[k]); }
  C.autoSimSeason(); S = C.S;
  const ch = S.history.champions.at(-1);
  const t = Object.values(S.teams).filter(t => C.rosterIssues(t).length); if (t.length) fail('roster ' + t.map(x => x.abbr));
  console.log('S' + (S.season - 1), 'champ', ch && ch.champ, ch && ch.score, 'players', Object.keys(S.players).length);
}
const ex = C.exportSave(); C.importSave(ex);
console.log(ok ? 'PRO PASS' : 'PRO FAIL', 'save', (ex.length / 1024).toFixed(0) + 'KB', 'roundtrip', C.exportSave() === ex);
