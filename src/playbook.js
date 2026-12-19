/* =====================================================================
   MY PLAYBOOK — draw your own plays
   Custom plays live in localStorage (cgl_myplays) and are mirrored into the
   franchise save (S.myPlays) so they travel with backups and cloud saves.
   Routes are stored as absolute [dx, dy] yard offsets from the player's spot:
   dx > 0 = toward the right sideline, dy > 0 = upfield.
   ===================================================================== */
const MYPLAYS = {
  MAX: 24,
  KEY: 'cgl_myplays',
  ROLES: ['WR1', 'WR2', 'WR3', 'WR4', 'RB'],
  COLORS: { WR1: '#38BDF8', WR2: '#FACC15', WR3: '#F472B6', WR4: '#FB923C', RB: '#A3E635' },
  LABEL: { WR1: 'WR left', WR2: 'WR right', WR3: 'Slot', WR4: 'TE', RB: 'RB' },
  HOLES: [['Left edge', -8, true], ['Left', -3, false], ['Middle', 0, false], ['Right', 3, false], ['Right edge', 8, true]],
  list: [],
  load() {
    let a = [];
    try { a = JSON.parse(localStorage.getItem(MYPLAYS.KEY) || '[]'); } catch (e) { a = []; }
    MYPLAYS.list = Array.isArray(a) ? a.filter(MYPLAYS.valid) : [];
    MYPLAYS.register();
  },
  valid(p) { return p && typeof p.name === 'string' && p.routes && (p.type === 'pass' || p.type === 'run'); },
  store() {
    try { localStorage.setItem(MYPLAYS.KEY, JSON.stringify(MYPLAYS.list)); } catch (e) {}
    if (typeof S !== 'undefined' && S && !S.exhibition) { S.myPlays = JSON.parse(JSON.stringify(MYPLAYS.list)); if (UI.autosave) UI.autosave(); }
    MYPLAYS.register();
  },
  // a loaded franchise brings its plays along: merge by name (the save wins for plays it holds)
  syncFromSave() {
    if (typeof S === 'undefined' || !S || !Array.isArray(S.myPlays)) { if (S && !S.exhibition && MYPLAYS.list.length) S.myPlays = JSON.parse(JSON.stringify(MYPLAYS.list)); return; }
    const by = new Map(MYPLAYS.list.map(p => [p.name, p]));
    for (const p of S.myPlays) if (MYPLAYS.valid(p)) by.set(p.name, p);
    MYPLAYS.list = [...by.values()].slice(0, MYPLAYS.MAX);
    try { localStorage.setItem(MYPLAYS.KEY, JSON.stringify(MYPLAYS.list)); } catch (e) {}
    S.myPlays = JSON.parse(JSON.stringify(MYPLAYS.list));
    MYPLAYS.register();
  },
  // put the custom plays into PLAYS so the game engine can run them
  register() {
    for (const n of Object.keys(PLAYS)) if (PLAYS[n].custom) delete PLAYS[n];
    for (const c of MYPLAYS.list) PLAYS[c.name] = MYPLAYS.toPlay(c);
  },
  depth(c) { let m = 0; for (const r of MYPLAYS.ROLES) { const rt = c.routes[r]; if (Array.isArray(rt)) for (const [, y] of rt) m = Math.max(m, y); } return m; },
  // Suggestion #49: custom starting spots for WR1/WR2/WR3/RB ([x, y] from the ball; y < 0 = behind the line)
  spotsOf(c) {
    if (!c.spots || typeof c.spots !== 'object') return null;
    const out = {}; for (const r of MYPLAYS.ROLES) { const v = c.spots[r]; if (Array.isArray(v) && v.length === 2 && isFinite(v[0]) && isFinite(v[1])) out[r] = MYPLAYS.clampSpot(r, v[0], v[1]); }
    return Object.keys(out).length ? out : null;
  },
  clampSpot(r, x, y) { const minY = r === 'RB' ? -9 : -6, maxY = r === 'RB' ? -2.5 : -0.5; return [Math.round(clamp(x, -24, 24) * 10) / 10, Math.round(clamp(y, minY, maxY) * 10) / 10]; },
  toPlay(c) {
    const routes = {}, spots = MYPLAYS.spotsOf(c);
    for (const r of MYPLAYS.ROLES) { const rt = c.routes[r]; if (rt === 'block') routes[r] = 'block'; else if (Array.isArray(rt) && rt.length) routes[r] = rt.map(([x, y]) => [x, y]); }
    if (c.type === 'run') {
      const h = MYPLAYS.HOLES.find(h => h[1] === c.hole) || MYPLAYS.HOLES[2];
      delete routes.RB;
      const rp = { custom: true, abs: true, cat: 'RUN', type: 'run', run: { absHole: h[1], handT: h[2] ? 0.25 : 0.38, pitch: h[2] }, routes, tags: [], desc: MYPLAYS.describe(c) };
      if (spots) { delete spots.RB; if (Object.keys(spots).length) rp.spots = spots; }   // the RB stays in the backfield to take the handoff
      return rp;
    }
    const deep = MYPLAYS.depth(c) > 14;
    const pp = { custom: true, abs: true, cat: deep ? 'DEEP' : 'SHORT', type: 'pass', mode: deep ? 'deep' : 'short', pa: !!c.pa, boot: !!c.boot, routes, tags: [], desc: MYPLAYS.describe(c) };
    if (spots) pp.spots = spots;
    return pp;
  },
  describe(c) {
    if (c.type === 'run') {
      const h = MYPLAYS.HOLES.find(h => h[1] === c.hole) || MYPLAYS.HOLES[2];
      return `Your run: ${h[2] ? 'pitch' : 'handoff'} to the ${h[0].toLowerCase()}.`;
    }
    const n = MYPLAYS.ROLES.filter(r => Array.isArray(c.routes[r]) && c.routes[r].length).length;
    return `Your pass: ${n} route${n === 1 ? '' : 's'}, deepest ${Math.round(MYPLAYS.depth(c))} yds${c.pa ? ', play-action' : ''}${c.boot ? ', rollout' : ''}.`;
  },
  cleanName(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9 \-.]/g, '').replace(/\s+/g, ' ').trim().slice(0, 18); },
  uniqueName(name, oldName) {
    let base = MYPLAYS.cleanName(name) || 'MY PLAY', n = base, i = 2;
    const taken = x => (PLAYS[x] && !PLAYS[x].custom) || MYPLAYS.list.some(p => p.name === x && p.name !== oldName);
    while (taken(n)) n = (base.slice(0, 15) + ' ' + i++);
    return n;
  },
};

/* ---------- route geometry helpers ---------- */
function rdp(pts, eps) {
  if (pts.length < 3) return pts.slice();
  const [a, b] = [pts[0], pts[pts.length - 1]];
  let idx = -1, dmax = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1e-6;
    const d = Math.abs(dy * p[0] - dx * p[1] + b[0] * a[1] - b[1] * a[0]) / L;
    if (d > dmax) { dmax = d; idx = i; }
  }
  if (dmax <= eps) return [a, b];
  return rdp(pts.slice(0, idx + 1), eps).slice(0, -1).concat(rdp(pts.slice(idx), eps));
}
function presetRoute(role, key) {
  const side = role === 'RB' ? 1 : SIDE[role];
  return RT[key].map(([dx, dy]) => [Math.round(-side * dx * 10) / 10, dy]);
}

/* ---------- the designer screen ---------- */
const PD = {
  c: null, sel: 'WR1', drawing: null, oldName: null, from: null,
  PRESETS: [['go', 'Go'], ['slant', 'Slant'], ['out', 'Out'], ['curl', 'Curl'], ['dig', 'Dig'], ['post', 'Post'], ['corner', 'Corner'], ['comeback', 'Comeback'], ['drag', 'Drag'], ['cross', 'Cross'], ['flat', 'Flat'], ['wheel', 'Wheel']],
  open(name, from) {
    PD.from = from || null;
    const ex = name ? MYPLAYS.list.find(p => p.name === name) : null;
    PD.oldName = ex ? ex.name : null;
    PD.c = ex ? JSON.parse(JSON.stringify(ex)) : { name: '', type: 'pass', pa: false, boot: false, hole: 3, routes: { WR1: 'block', WR2: 'block', WR3: 'block', WR4: 'block', RB: 'block' } };
    PD.sel = 'WR1'; PD.move = false;
    let el = document.getElementById('designer');
    if (!el) { el = document.createElement('div'); el.id = 'designer'; document.body.appendChild(el); }
    el.hidden = false; PD.render();
  },
  close() {
    const el = document.getElementById('designer'); if (el) { el.hidden = true; el.innerHTML = ''; }
    if (PD.from === 'game' && typeof G !== 'undefined' && G && G.state === 'PLAY_SELECT') { UI.pbCat = 'MINE'; UI.gamePlaySelect(); }
    else if (PD.from === 'manager') PD.manager();
  },
  move: false,
  base: () => ({ QB: [0, -4.5], RB: [0, -7], OL1: [-1.5, -0.5], OL2: [1.5, -0.5], WR1: [-18, -0.5], WR2: [18, -0.5], WR3: [10, -1.5], WR4: [-4.5, -0.5] }),
  start: () => { const F = PD.base(), sp = PD.c && PD.c.spots; if (sp) for (const r of MYPLAYS.ROLES) if (Array.isArray(sp[r]) && !(r === 'RB' && PD.c.type === 'run')) F[r] = MYPLAYS.clampSpot(r, sp[r][0], sp[r][1]); return F; },
  field() {
    const c = PD.c, F = PD.start(), CX = 26.67, X = x => (CX + x).toFixed(2), Y = y => (-y).toFixed(2);
    let s = `<svg id="pdField" viewBox="0 -40 53.33 52" preserveAspectRatio="xMidYMid meet">`;
    s += `<rect x="0" y="-40" width="53.33" height="52" fill="#1F6B35"/>`;
    for (let y = -10; y <= 40; y += 5) s += `<line x1="0" x2="53.33" y1="${Y(y)}" y2="${Y(y)}" stroke="rgba(255,255,255,${y % 10 === 0 ? .35 : .18})" stroke-width=".18"/>`;
    for (let y = -10; y <= 40; y += 1) for (const hx of [LIVE.HASH_L, LIVE.HASH_R]) s += `<line x1="${hx - .5}" x2="${hx + .5}" y1="${Y(y)}" y2="${Y(y)}" stroke="rgba(255,255,255,.22)" stroke-width=".12"/>`;
    for (const y of [10, 20, 30]) s += `<text x="2" y="${+Y(y) + 1}" font-size="2.4" fill="rgba(255,255,255,.45)" font-weight="700">${y}</text>`;
    s += `<line x1="0" x2="53.33" y1="0" y2="0" stroke="#3B82F6" stroke-width=".35"/>`;
    // ghost defense for reference
    for (const [x, y] of [[-1.5, 1], [1.5, 1], [-4, 5], [4, 5], [-18, 6], [18, 6], [0, 14]]) s += `<text x="${X(x)}" y="${+Y(y) + .8}" font-size="2.4" text-anchor="middle" fill="rgba(255,255,255,.35)" font-weight="900">×</text>`;
    // run arrow
    if (c.type === 'run') {
      const h = MYPLAYS.HOLES.find(h => h[1] === c.hole) || MYPLAYS.HOLES[2];
      const pts = [[0, -7], [h[1] * (h[2] ? 1 : .6), -2], [h[1], 7]];
      s += `<polyline points="${pts.map(([a, b]) => X(a) + ',' + Y(b)).join(' ')}" fill="none" stroke="#FACC15" stroke-width=".55" stroke-linejoin="round" marker-end="url(#pdArrowRB)"/>`;
    }
    if (c.boot && c.type === 'pass') s += `<polyline points="${X(0)},${Y(-4.5)} ${X(9)},${Y(-5)}" fill="none" stroke="#FACC15" stroke-width=".45" stroke-dasharray="1 .6"/>`;
    s += '<defs>' + MYPLAYS.ROLES.map(r => `<marker id="pdArrow${r}" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${r === 'RB' && c.type === 'run' ? '#FACC15' : MYPLAYS.COLORS[r]}"/></marker>`).join('') + '</defs>';
    // routes
    for (const r of MYPLAYS.ROLES) {
      if (r === 'RB' && c.type === 'run') continue;
      const [x0, y0] = F[r], rt = c.routes[r], col = MYPLAYS.COLORS[r];
      if (rt === 'block') s += `<path d="M${X(x0)} ${Y(y0 + .9)} L${X(x0)} ${Y(y0 + 2.6)} M${+X(x0) - 1.1} ${Y(y0 + 2.6)} L${+X(x0) + 1.1} ${Y(y0 + 2.6)}" stroke="${col}" stroke-width=".4" opacity=".8"/>`;
      else if (Array.isArray(rt) && rt.length) s += `<polyline points="${[[0, 0], ...rt].map(([a, b]) => X(x0 + a) + ',' + Y(y0 + b)).join(' ')}" fill="none" stroke="${col}" stroke-width="${r === PD.sel ? .6 : .42}" stroke-linejoin="round" stroke-linecap="round" marker-end="url(#pdArrow${r})"/>`;
    }
    if (PD.drawing) s += `<polyline id="pdLive" points="" fill="none" stroke="#fff" stroke-width=".5" stroke-linejoin="round"/>`;
    // players
    for (const [role, [x, y]] of Object.entries(F)) {
      const isR = MYPLAYS.ROLES.includes(role), col = isR ? MYPLAYS.COLORS[role] : (role === 'QB' ? '#F8FAFC' : '#94A3B8');
      if (isR && role === PD.sel) s += `<circle cx="${X(x)}" cy="${Y(y)}" r="2.3" fill="none" stroke="#fff" stroke-width=".35"/>`;
      s += `<circle cx="${X(x)}" cy="${Y(y)}" r="${isR ? 1.5 : 1.15}" fill="${col}" stroke="#0F172A" stroke-width=".3"/>`;
      s += `<text x="${X(x)}" y="${+Y(y) + .55}" font-size="1.35" text-anchor="middle" font-weight="900" fill="#0F172A">${role === 'QB' ? 'QB' : role === 'RB' ? 'RB' : role.startsWith('OL') ? '' : role === 'WR3' ? 'S' : role === 'WR4' ? 'TE' : role === 'WR1' ? 'L' : 'R'}</text>`;
    }
    return s + '</svg>';
  },
  render() {
    const c = PD.c, sel = PD.sel, rt = c.routes[sel];
    const runRB = c.type === 'run' && sel === 'RB';
    const el = document.getElementById('designer');
    el.innerHTML = `<div class="pd-top">
        <button class="chip" onclick="PD.close()">Cancel</button>
        <input id="pdName" class="input pd-name" maxlength="18" placeholder="Name your play" value="${esc(c.name)}" oninput="PD.c.name=this.value" autocomplete="off">
        <button class="btn primary sm" onclick="PD.save()">Save</button></div>
      <div class="seg pd-type"><button class="chip ${c.type === 'pass' ? 'on' : ''}" onclick="PD.setType('pass')">Pass play</button><button class="chip ${c.type === 'run' ? 'on' : ''}" onclick="PD.setType('run')">Run play</button>
        ${c.type === 'pass' ? `<button class="chip ${c.pa ? 'on' : ''}" onclick="PD.c.pa=!PD.c.pa;PD.render()">Play-action</button><button class="chip ${c.boot ? 'on' : ''}" onclick="PD.c.boot=!PD.c.boot;PD.render()">QB rollout</button>` : ''}</div>
      ${c.type === 'run' ? `<div class="pd-row"><span class="small muted">RB runs to</span>${MYPLAYS.HOLES.map(h => `<button class="chip ${c.hole === h[1] ? 'on' : ''}" onclick="PD.c.hole=${h[1]};PD.render()">${h[0]}</button>`).join('')}</div>` : ''}
      <div class="pd-row pd-moverow"><button class="chip ${PD.move ? 'on' : ''}" onclick="PD.move=!PD.move;PD.render()">${PD.move ? '✓ Moving players' : '✥ Move players'}</button>${c.spots && Object.keys(c.spots).length ? `<button class="chip" onclick="delete PD.c.spots;PD.render()">Reset spots</button>` : ''}</div>
      <div class="pd-fieldwrap${PD.move ? ' moving' : ''}">${PD.field()}</div>
      <div class="pd-who">${MYPLAYS.ROLES.map(r => `<button class="pd-player ${r === sel ? 'on' : ''}" style="--pc:${MYPLAYS.COLORS[r]}" onclick="PD.sel='${r}';PD.render()"><i></i>${MYPLAYS.LABEL[r]}<span>${r === 'RB' && c.type === 'run' ? 'ball carrier' : c.routes[r] === 'block' ? 'blocks' : Array.isArray(c.routes[r]) ? 'route' : '—'}</span></button>`).join('')}</div>
      ${runRB ? '<p class="small muted pd-help">On a run play the RB carries the ball. Pick where he runs above.</p>' : `
      ${PD.move ? '<p class="small muted pd-help">Drag a receiver or the RB to where he lines up (behind the line). His route moves with him. Tap ✓ Moving players when you are done.</p>' : ''}${PD.move ? '' : `<p class="small muted pd-help">Drag on the field to draw the <b style="color:${MYPLAYS.COLORS[sel]}">${MYPLAYS.LABEL[sel]}</b> route, or pick one:</p>`}
      <div class="pd-presets">${PD.PRESETS.filter(([k]) => sel === 'RB' ? ['flat', 'wheel', 'go', 'slant', 'drag', 'out', 'curl'].includes(k) : true).map(([k, l]) => `<button class="chip" onclick="PD.preset('${k}')">${l}</button>`).join('')}
        <button class="chip ${rt === 'block' ? 'on' : ''}" onclick="PD.c.routes[PD.sel]='block';PD.render()">Block</button></div>`}
      <div class="pd-foot"><span class="small muted">${esc(MYPLAYS.describe(c))}</span>${PD.oldName ? `<button class="chip pd-del" onclick="PD.remove()">Delete play</button>` : ''}</div>`;
    PD.bind();
  },
  setType(t) { PD.c.type = t; if (t === 'run' && PD.sel === 'RB') PD.sel = 'WR1'; PD.render(); },
  preset(k) { PD.c.routes[PD.sel] = presetRoute(PD.sel, k); PD.render(); },
  toField(ev) {
    const svg = document.getElementById('pdField'), pt = svg.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
    return [p.x - 26.67, -p.y];
  },
  bind() {
    const svg = document.getElementById('pdField'); if (!svg) return;
    const F = PD.start();
    svg.addEventListener('pointerdown', ev => {
      ev.preventDefault();
      const [x, y] = PD.toField(ev);
      const near = MYPLAYS.ROLES.filter(r => !(r === 'RB' && PD.c.type === 'run')).map(r => [r, Math.hypot(F[r][0] - x, F[r][1] - y)]).filter(a => a[1] < 4).sort((a, b) => a[1] - b[1])[0];
      if (PD.move) {   // Suggestion #49: drag a player to set where he lines up (his route moves with him)
        if (!near) return;
        PD.sel = near[0]; PD.dragging = near[0];
        try { svg.setPointerCapture(ev.pointerId); } catch (e) {}
        return;
      }
      if (near && near[0] !== PD.sel) { PD.sel = near[0]; PD.render(); return; }
      if (PD.sel === 'RB' && PD.c.type === 'run') return;
      PD.drawing = { role: PD.sel, pts: [] };
      try { svg.setPointerCapture(ev.pointerId); } catch (e) {}
      PD.addPt(x, y);
    });
    svg.addEventListener('pointermove', ev => {
      if (PD.dragging) {
        ev.preventDefault(); const [x, y] = PD.toField(ev), r = PD.dragging;
        PD.c.spots = PD.c.spots || {}; PD.c.spots[r] = MYPLAYS.clampSpot(r, x, y);
        const g = document.getElementById('pdField'); if (g) g.innerHTML = PD.field().replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
        return;
      }
      if (!PD.drawing) return; ev.preventDefault(); const [x, y] = PD.toField(ev); PD.addPt(x, y); });
    const end = () => {
      if (PD.dragging) { PD.dragging = null; PD.render(); return; }
      const d = PD.drawing; if (!d) return; PD.drawing = null;
      const live = document.getElementById('pdLive'); if (live) live.remove();
      let pts = rdp(d.pts, 0.9).slice(1);
      if (pts.length && Math.hypot(pts[pts.length - 1][0], pts[pts.length - 1][1]) >= 2) {
        if (pts.length > 6) pts = rdp(d.pts, 1.8).slice(1, 7);
        PD.c.routes[d.role] = pts.map(([a, b]) => [Math.round(a * 10) / 10, Math.round(b * 10) / 10]);
      }
      PD.render();
    };
    svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
  },
  addPt(x, y) {
    const d = PD.drawing, F = PD.start(), [x0, y0] = F[d.role];
    const fx = clamp(x, -26.2, 26.2) - x0, fy = clamp(y, -9, 40) - y0;
    if (!d.pts.length) d.pts.push([0, 0]);
    const last = d.pts[d.pts.length - 1];
    if (Math.hypot(fx - last[0], fy - last[1]) < 0.4) return;
    d.pts.push([fx, fy]);
    let live = document.getElementById('pdLive');
    if (!live) { live = document.createElementNS('http://www.w3.org/2000/svg', 'polyline'); live.id = 'pdLive'; live.setAttribute('fill', 'none'); live.setAttribute('stroke', '#fff'); live.setAttribute('stroke-width', '.5'); live.setAttribute('stroke-linejoin', 'round'); document.getElementById('pdField').appendChild(live); }
    live.setAttribute('points', d.pts.map(([a, b]) => (26.67 + x0 + a).toFixed(2) + ',' + (-(y0 + b)).toFixed(2)).join(' '));
  },
  save() {
    const c = PD.c;
    if (!MYPLAYS.cleanName(c.name)) { UI.toast('Give your play a name first.'); const i = document.getElementById('pdName'); if (i) i.focus(); return; }
    if (c.type === 'pass' && !MYPLAYS.ROLES.some(r => Array.isArray(c.routes[r]) && c.routes[r].length)) { UI.toast('A pass play needs at least one route.'); return; }
    if (!PD.oldName && MYPLAYS.list.length >= MYPLAYS.MAX) { UI.toast(`Your playbook is full (${MYPLAYS.MAX} plays). Delete one first.`); return; }
    c.name = MYPLAYS.uniqueName(c.name, PD.oldName);
    if (c.type === 'run') delete c.routes.RB_route;
    const i = MYPLAYS.list.findIndex(p => p.name === PD.oldName);
    if (i >= 0) MYPLAYS.list[i] = c; else MYPLAYS.list.push(c);
    MYPLAYS.store();
    UI.toast(`${c.name} saved to your playbook.`);
    PD.close();
  },
  remove() {
    MYPLAYS.list = MYPLAYS.list.filter(p => p.name !== PD.oldName);
    MYPLAYS.store(); UI.toast('Play deleted.'); PD.close();
  },
  // list of saved plays (from the ☰ menu)
  manager() {
    const L = MYPLAYS.list;
    UI.sheet(`<h3>My playbook</h3><p class="small muted">Draw your own plays. They show up in the <b>Mine</b> tab of your playbook during games.</p>
      <div class="pbgrid pd-list">${L.map(p => `<button class="playcard" onclick="UI.closeSheet();PD.open('${p.name}','manager')"><span class="pdwrap">${UI.playDiagram(p.name)}</span><b>${esc(p.name)}</b><span class="small">Tap to edit</span></button>`).join('')}</div>
      ${L.length ? '' : '<p class="small muted">No plays yet.</p>'}
      <div class="row gap mt"><button class="btn primary" onclick="UI.closeSheet();PD.open(null,'manager')" ${L.length >= MYPLAYS.MAX ? 'disabled' : ''}>+ Draw a play</button><button class="btn ghost" onclick="UI.closeSheet()">Done</button></div>`);
  },
};
MYPLAYS.load();
