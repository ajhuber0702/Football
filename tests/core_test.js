const C=require('../src/core.js');
console.log('names',C.FIRST_NAMES.length,C.LAST_NAMES.length);
C.newLeague('IVF',12345);
let S=C.S;
const checks={capNever:true,dupNames:0,legal:true,maxWins:{}};
for(let s=0;s<10;s++){
  C.autoSimSeason(); S=C.S;
  const all=Object.values(S.players); const names=new Set(); for(const p of all){const n=p.firstName+' '+p.lastName; if(names.has(n))checks.dupNames++; names.add(n);}
  for(const t of Object.values(S.teams)){ if(C.capSpace(t)< -0.01){checks.capNever=false;console.log('over cap',t.abbr,C.capSpace(t));} const iss=C.rosterIssues(t); if(iss.length){checks.legal=false;console.log(S.season,t.abbr,iss);} }
  const ch=S.history.champions.at(-1); const last=S.results.filter(r=>r.season===S.season-1);
  const wins={}; for(const r of last){ if(r.hs>r.as) wins[r.home]=(wins[r.home]||0)+1; else if(r.as>r.hs) wins[r.away]=(wins[r.away]||0)+1;}
  for(const a in wins) if(wins[a]>=13) checks.maxWins[a]=(checks.maxWins[a]||0)+1;
  const ts=Object.values(S.teams).map(t=>`${t.abbr}:${Math.round(C.capHit(t))}/$${t.cash.toFixed(0)}`).join(' ');
  console.log('S'+(S.season-1),'champ',ch&&ch.champ,ch&&ch.score,'wins',JSON.stringify(wins),'| players',all.length);
}
console.log(ts=Object.values(C.S.teams).map(t=>`${t.abbr} cap ${C.capHit(t)} cash ${t.cash} roster ${t.roster.length}`).join('\n'));
console.log(checks);
const ex=C.exportSave(); C.importSave(ex); console.log('roundtrip', C.exportSave()===ex, (ex.length/1024).toFixed(0)+'KB');
