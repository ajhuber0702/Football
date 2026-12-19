/* =====================================================================
   SPECIAL TEAMS & AFTER THE WHISTLE
   - Post-play motion: players ease off, pile on, celebrate
   - Kick meter for field goals, extra points and punts
   - Live kickoff and punt returns (you steer the returner)
   - Extra point or two-point try after every touchdown
   ===================================================================== */
const ST = { GOAL_HALF: 3.08, BAR_H: 3.33, FG_MAX: 64, PUNT_MAX: 56, AIM_DEG: 10, PUNT_DEG: 26, KO_Y: 75 };
const tri = (t, period) => { const k = (t / period) % 1; return k < 0.5 ? k * 2 : 2 - k * 2; };
const gsn = () => (rf(-1, 1) + rf(-1, 1) + rf(-1, 1)) / 3;
const allSt = st => Object.values(st).flat();

/* ---------- after the whistle ---------- */
function settleBegin(kind, spot) {
  const c = G.carrier;
  G.settle = { kind, t: 0, x: c ? c.x : (G.ball ? G.ball.x : 26.67), y: spot != null ? spot : (c ? c.y : 50), carrier: c, spike: false };
  for (const e of G.ents) { e.hop = 0; e.hopV = 0; e.settleDelay = rf(0.05, 0.5); e.ringA = Math.atan2(e.y - G.settle.y, e.x - G.settle.x) + rf(-0.4, 0.4); }
}
function separateEnts() {
  const min = LIVE.R * 2;
  for (let i = 0; i < G.ents.length; i++) for (let j = i + 1; j < G.ents.length; j++) {
    const a = G.ents[i], b = G.ents[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d > 0 && d < min) { const ov = (min - d) / 2, nx = dx / d, ny = dy / d; a.x -= nx * ov; a.y -= ny * ov; b.x += nx * ov; b.y += ny * ov; }
  }
}
function settleStep(dt) {
  const st = G.settle;
  if (!st) { for (const e of G.ents) { e.vx *= 0.9; e.vy *= 0.9; e.x += e.vx * dt; e.y += e.vy * dt; } return; }
  st.t += dt;
  const party = st.kind === 'td', c = st.carrier;
  if (party && c) { st.x = c.x; st.y = c.y; }
  for (const e of G.ents) {
    const spd = entSpeed(e), toSpot = Math.hypot(e.x - st.x, e.y - st.y);
    if (e === c) {
      if (party) {
        if (st.t < 1.1) { // keeps running through the end zone, easing off
          const f = Math.max(0.12, 1 - st.t / 1.1), sp = Math.hypot(e.vx, e.vy) || 1;
          let tvx = e.vx / sp * spd * f, tvy = e.vy / sp * spd * f;
          if (e.y > 116.5) tvy = Math.min(tvy, 0);
          accelTo(e, tvx, tvy, dt);
          if (st.t > 0.8 && !st.spike) spikeBall(e);
        } else { accelTo(e, 0, 0, dt * 2); if (e.hop <= 0 && Math.random() < dt * 2.4) e.hopV = 3.4; }
      } else { const k = Math.exp(-dt / 0.16); e.vx *= k; e.vy *= k; }      // brought down: momentum dies fast
    } else if (party && e.side === c.side) {   // teammates run over to celebrate
      if (st.t < e.settleDelay) { const k = Math.exp(-dt / 0.5); e.vx *= k; e.vy *= k; }
      else if (toSpot > 2.6) steer(e, st.x + Math.cos(e.ringA) * 2.1, st.y + Math.sin(e.ringA) * 2.1, toSpot > 12 ? 0.62 : 0.45, dt);
      else { accelTo(e, 0, 0, dt * 2); if (e.hop <= 0 && Math.random() < dt * 1.7) e.hopV = 2.8; }
    } else if (party) {                          // the other side coasts down, then walks off
      if (st.t < 0.9) { const k = Math.exp(-dt / 0.45); e.vx *= k; e.vy *= k; }
      else { const a = Math.atan2(e.y - st.y, e.x - st.x); accelTo(e, Math.cos(a) * spd * 0.12, Math.sin(a) * spd * 0.12, dt * 0.5); }
    } else {                                     // ordinary whistle: nearby players close in on the pile, the rest pull up
      const near = toSpot < 7 && st.t > e.settleDelay;
      if (near && toSpot > 1.7) steer(e, st.x + Math.cos(e.ringA) * 1.5, st.y + Math.sin(e.ringA) * 1.5, 0.3, dt);
      else { const k = Math.exp(-dt / (toSpot < 7 ? 0.25 : 0.6)); e.vx *= k; e.vy *= k; }
    }
    if (e.hop > 0 || e.hopV) { e.hop += e.hopV * dt; e.hopV -= 16 * dt; if (e.hop <= 0) { e.hop = 0; e.hopV = 0; } }
  }
  for (const e of G.ents) {
    e.x += e.vx * dt; e.y += e.vy * dt; e.y = clamp(e.y, -1, 121);
    const sp = Math.hypot(e.vx, e.vy);
    if (sp > 0.7) { e.fx = e.vx / sp; e.fy = e.vy / sp; }
    else if (e !== c) { // stopped players turn to watch the ball
      const a = Math.atan2(st.y - e.y, st.x - e.x); let fx = e.fx + (Math.cos(a) - e.fx) * dt * 3, fy = e.fy + (Math.sin(a) - e.fy) * dt * 3; const l = Math.hypot(fx, fy) || 1; e.fx = fx / l; e.fy = fy / l;
    }
  }
  separateEnts();
  const B = G.ball;
  if (B && B.state === 'held' && B.holder) { B.x = B.holder.x; B.y = B.holder.y; B.h = 0; }
  else if (B && B.state === 'loose') stepLoose(B, dt);
  else if (B && B.state === 'air' && B.kick) stepKickBall(B, dt);
}
function spikeBall(e) {
  G.settle.spike = true;
  G.ball = { state: 'loose', x: e.x, y: e.y, h: 1.4, vx: e.vx * 0.2 + rf(-1, 1), vy: e.vy * 0.2, vh: -6, spin: 0, arc: 1 };
  setTimeout(() => AUDIO.noise(0.07, 'lowpass', 380, 0.4), 120);
}
function stepLoose(B, dt) {
  B.vh -= 20 * dt; B.h += B.vh * dt; B.spin += dt * (Math.hypot(B.vx, B.vy) * 2 + 3);
  if (B.h <= 0) { B.h = 0; if (Math.abs(B.vh) > 1.5) { B.vh = -B.vh * 0.45; B.vx = B.vx * 0.7 + rf(-1.5, 1.5); B.vy *= 0.7; } else B.vh = 0; const k = Math.exp(-dt / 0.6); B.vx *= k; B.vy *= k; }
  B.x += B.vx * dt; B.y += B.vy * dt;
}

/* ---------- kicks: field goals, extra points and punts ---------- */

function setupKick(kind) {
  const d = G.drive, los = d.los, bx = clamp(d.ballX, LIVE.HASH_L, LIVE.HASH_R), us = allSt(G.uSt).filter(p => OFF_POS.includes(p.pos)), them = allSt(G.oSt).filter(p => DEF_POS.includes(p.pos));
  const E = (p, side, role, x, y) => { const e = mkEnt(p, side, role, x, y); e.pos = p.pos; e.x0 = x; return e; };
  const ents = [], line = [-2.4, -1.2, 0, 1.2, 2.4];
  const ol = us.filter(p => p.pos === 'OL'), rest = us.filter(p => p.pos !== 'OL' && p.pos !== 'QB');
  let linemen = ol.concat(rest).slice(0, 5);
  if (kind === 'PUNT') {   // the two fastest skill players split wide as gunners to cover the punt
    const fast = rest.slice().sort((a, b) => (b.ratings.SPD || 0) - (a.ratings.SPD || 0)).slice(0, 2);
    const mid = ol.concat(rest.filter(p => !fast.includes(p))).slice(0, 3);
    if (fast.length === 2 && mid.length === 3) linemen = [fast[0], ...mid, fast[1]];
  }
  linemen.forEach((p, i) => {
    const gun = kind === 'PUNT' && (i === 0 || i === 4);
    ents.push(E(p, 'O', 'L' + i, gun ? clamp(bx + (i === 0 ? -11 : 11), 3, LIVE.FIELD_W - 3) : bx + line[i], los - 0.6));
  });
  const qb = us.find(p => p.pos === 'QB'), kick = (kind === 'PUNT' ? G.uSt.P && G.uSt.P[0] : G.uSt.K && G.uSt.K[0]) || us.find(p => p.pos === 'RB') || us[0];
  if (kind === 'PUNT') {
    ents.push(E(qb, 'O', 'PP', bx, los - 5));
    ents.push(E(kick, 'O', 'K', bx, los - 13));
  } else {
    ents.push(E(qb, 'O', 'H', bx, los - 7));
    ents.push(E(kick, 'O', 'K', bx - 1.6, los - 9.6));
  }
  them.forEach((p, i) => {
    if (kind === 'PUNT' && i === them.length - 1) ents.push(E(p, 'D', 'PR', bx, clamp(los + 42, los + 20, 116)));
    else if (kind === 'PUNT' && i === them.length - 2) ents.push(E(p, 'D', 'R6', bx + 4, los + 7));
    else ents.push(E(p, 'D', 'R' + i, bx + (i - 2.5) * 1.6, los + 0.8));
  });
  G.ents = ents; G.carrier = null; G.ctrl = null;
  G.ball = { state: 'tee', x: bx, y: los, h: 0 };
}
function legOf(kind) {   // your kicker or punter, plus the special teams coach
  const p = kind === 'PUNT' ? G.uSt.P && G.uSt.P[0] : G.uSt.K && G.uSt.K[0], stc = S.coaches[G.user.stc];
  const pw = p ? p.ratings.KPW : 45, ac = p ? p.ratings.KAC : 45, spec = stc && stc.scheme === 'Kicking Specialist' ? schemeMult(stc) : 0, cr = stc ? (stc.rating - 60) / 40 : -0.4;
  const big = p && p.traits.includes('Big Leg') ? 4 : 0;
  const late = (G.half === 2 || G.ot) && G.clock < 60 && Math.abs(G.score.user - G.score.opp) <= 8;
  return { p, pw, ac, max: (kind === 'PUNT' ? 40 + 18 * pw / 99 : 47 + 22 * pw / 99) + big + 3 * spec,
    zoneMul: (0.75 + 0.5 * ac / 99) * (1 + 0.25 * spec) * (1 + 0.05 * cr), steady: p && p.traits.includes('Ice Veins'), late, corner: p && p.traits.includes('Coffin Corner'),
    noise: (kind === 'PUNT' ? 3.5 - 2 * ac / 99 : 1.5 - 0.9 * ac / 99) };
}
function fgNeed(D, max) { return clamp((D / max - 0.45) / 0.55, 0, 1); }
function startKick(kind) {
  setupKick(kind);
  const d = G.drive, bx = clamp(d.ballX, LIVE.HASH_L, LIVE.HASH_R);
  const leg = legOf(kind), k = { kind, stage: 'power', t: 0, pow: 0, acc: 0, bx, leg, max: leg.max };
  const nerves = leg.late && !leg.steady ? 0.85 : 1;
  if (kind === 'PUNT') { k.spotY = d.los - 13; k.powPer = 1.25; k.aimPer = 1.15 * nerves; }
  else { k.spotY = d.los - 7; k.D = 120 - k.spotY; k.base = Math.atan2(26.67 - bx, k.D); k.powPer = 1.3; k.aimPer = clamp(1.2 - (k.D - 20) / 90, 0.7, 1.2) * (0.85 + 0.3 * leg.ac / 99) * nerves; k.zone = Math.min(0.9, Math.atan(ST.GOAL_HALF / k.D) * 180 / Math.PI / ST.AIM_DEG * leg.zoneMul); k.need = fgNeed(k.D + 2, k.max); }
  G.kick = k; G.play = { name: d.conv === 'xp' ? 'EXTRA POINT' : kind, type: 'kick', cat: 'ST' };
  G.state = 'KICK_AIM'; G.stateT = 0; AUDIO.crowdStart();
  UI.html('#gOverlay', ''); UI.html('#actBar', '');
  const sb = $('#snapBtn'); sb.textContent = 'KICK'; sb.hidden = false; $('#jukeBtn').hidden = true;
  UI.hint('');
}
const KICK_LAG = 0.05;   // seconds of touch-screen lag forgiven: the meter reads where it was when you tapped
function kickTap() {
  const k = G.kick; if (!k || G.state !== 'KICK_AIM') return;
  const now = performance.now(); if (k.lastTap && now - k.lastTap < 120) return; k.lastTap = now;
  AUDIO.init(); AUDIO.click(); vibrate(10);
  const t = Math.max(0, k.t - KICK_LAG);
  if (k.stage === 'power') { k.pow = tri(t, k.powPer); k.stage = 'aim'; k.t = 0; k.fx = 0.3; return; }
  if (k.stage === 'aim') { k.acc = tri(t + k.aimPer / 4, k.aimPer) * 2 - 1; launchKick(); }
}
function kickAimStep(dt) {
  const k = G.kick; k.t += dt; if (k.fx) k.fx = Math.max(0, k.fx - dt);
  if (k.stage === 'power') k.pow = tri(k.t, k.powPer);
  else if (k.stage === 'aim') k.acc = tri(k.t + k.aimPer / 4, k.aimPer) * 2 - 1;
}
function launchKick() {
  const k = G.kick, d = G.drive;
  k.stage = 'go'; k.t = 0;
  $('#snapBtn').hidden = true; $('#snapBtn').textContent = 'SNAP'; UI.hint('');
  AUDIO.snap();
  G.state = 'KICK_FLIGHT'; G.stateT = 0;
  // the snap travels back first
  const back = G.ents.find(e => e.role === (k.kind === 'PUNT' ? 'K' : 'H'));
  G.ball = { state: 'air', snapBall: true, fx: k.bx, fy: d.los, tx: back.x, ty: back.y, x: k.bx, y: d.los, t: 0, dur: k.kind === 'PUNT' ? 0.55 : 0.35, arc: 0.4, h: 0, spin: 0 };
}
function kickBallOff() {
  const k = G.kick, kicker = G.ents.find(e => e.role === 'K');
  AUDIO.kick(); shake(2);
  if (k.kind === 'PUNT') {
    const wd = WEATHER.wind(), gross = k.max * (0.45 + 0.55 * k.pow) * (G.wxFx ? G.wxFx.kick : 1) * (1 + wd.y / 110), ang = (k.acc * ST.PUNT_DEG + gsn() * k.leg.noise * (k.leg.corner && Math.abs(k.acc) > 0.5 ? 0.4 : 1)) * Math.PI / 180;
    const fx = kicker.x, fy = kicker.y; let lx = fx + gross * Math.sin(ang) + wd.x * 0.18, ly = fy + gross * Math.cos(ang), oob = null;
    if (lx < 0 || lx > LIVE.FIELD_W) { const edge = lx < 0 ? 0 : LIVE.FIELD_W, f = (edge - fx) / (lx - fx); oob = fy + (ly - fy) * f; }
    const hang = 3.2 + 1.4 * k.pow;      // real hang time: the ball stays up this long so the coverage can get there
    k.res = { gross, lx, ly, oob, hang };
    G.ball = { state: 'air', kick: true, fx, fy, tx: lx, ty: ly, x: fx, y: fy, t: 0, dur: hang, arc: 12 + 10 * k.pow, h: 0, spin: 0 };
  } else {
    const wd = WEATHER.wind(), carry = k.max * (0.45 + 0.55 * k.pow) * (G.wxFx ? G.wxFx.kick : 1) * (1 + wd.y / 140), ang = k.base + (k.acc * ST.AIM_DEG + gsn() * k.leg.noise + wd.x * 0.1) * Math.PI / 180;
    const L = Math.min(carry, k.D + 14), fx = k.bx, fy = k.spotY;
    const arc = carry * 0.2, kAt = Math.min(1, k.D / L), hAt = L >= k.D ? 4 * arc * kAt * (1 - kAt) : 0, xAt = fx + k.D * Math.tan(ang);
    const good = carry >= k.D && hAt >= ST.BAR_H && Math.abs(xAt - 26.67) < ST.GOAL_HALF;
    const why = good ? '' : carry < k.D ? 'short' : hAt < ST.BAR_H ? 'off the crossbar' : xAt < 26.67 ? 'wide left' : 'wide right';
    k.res = { good, why, dist: Math.round(k.D) };
    G.ball = { state: 'air', kick: true, fx, fy, tx: fx + L * Math.tan(ang), ty: fy + L, x: fx, y: fy, t: 0, dur: 1.0 + L / 42, arc, h: 0, spin: 0 };
  }
}
function stepKickBall(B, dt) {
  B.t += dt; const k = Math.min(1, B.t / B.dur);
  B.x = B.fx + (B.tx - B.fx) * k; B.y = B.fy + (B.ty - B.fy) * k; B.h = 4 * B.arc * k * (1 - k); B.spin += dt * 10;
  if (k >= 1) { B.state = 'loose'; B.vx = (B.tx - B.fx) / B.dur * 0.25; B.vy = (B.ty - B.fy) / B.dur * 0.25; B.vh = 4; B.h = 0.1; }
}
const PUNT_COV = { gap: 8, gun: 0.95 };   // punt coverage: gunners stop this many yards short of the catch, at this share of top speed
function kickFlightStep(dt) {
  const k = G.kick, B = G.ball, d = G.drive; k.t += dt;
  const kicker = G.ents.find(e => e.role === 'K');
  // linemen hold, rushers push, coverage releases on punts
  for (const e of G.ents) {
    if (e === kicker) continue;
    if (e.side === 'D' && e.role.startsWith('R')) steer(e, e.x0 * 0.7 + k.bx * 0.3, d.los + (B.kick ? 0.2 : 0.4), 0.35, dt);
    else if (e.side === 'D' && e.role === 'PR' && k.res) steer(e, k.res.oob != null ? e.x : k.res.lx, k.res.oob != null ? e.y : k.res.ly, 0.9, dt);
    else if (e.side === 'O' && k.kind === 'PUNT' && (e.role === 'L0' || e.role === 'L4') && k.t > 0.25) {
      // gunners release at the snap and run under the ball (pulling up a few yards short so there's a real return to cover)
      if (k.res && k.res.oob == null) steer(e, k.res.lx + (e.x0 - k.bx) * 0.15, k.res.ly - PUNT_COV.gap, PUNT_COV.gun, dt); else steer(e, e.x0 + (k.bx - e.x0) * 0.3, e.y + 12, 1, dt);
    }
    else if (e.side === 'O' && k.kind === 'PUNT' && B.kick && e.role !== 'K') steer(e, k.res ? k.res.lx + (e.x0 - k.bx) * 0.6 : e.x, k.res ? k.res.ly - 3 : e.y + 10, 0.95, dt);
    else accelTo(e, 0, 0, dt);
  }
  if (B.snapBall) {
    B.t += dt; const q = Math.min(1, B.t / B.dur); B.x = B.fx + (B.tx - B.fx) * q; B.y = B.fy + (B.ty - B.fy) * q; B.h = 4 * B.arc * q * (1 - q);
    if (k.kind !== 'PUNT') steer(kicker, k.bx - 0.5, k.spotY - 1.2, 0.55, dt);
    if (q >= 1) { B.snapBall = false; B.state = 'held'; B.holder = G.ents.find(e => e.role === (k.kind === 'PUNT' ? 'K' : 'H')); k.hold = 0; }
  } else if (B.state === 'held') {
    k.hold += dt;
    if (k.kind !== 'PUNT') steer(kicker, k.bx - 0.2, k.spotY - 0.6, 0.6, dt);
    else steer(kicker, kicker.x, kicker.y + 1, 0.4, dt);
    B.x = B.holder.x; B.y = B.holder.y;
    if (k.hold > 0.35) kickBallOff();
  } else if (B.kick && B.state === 'air') {
    accelTo(kicker, 0, 0, dt);
    stepKickBall(B, dt);
    if (B.state === 'loose') kickLanded();
  } else if (B.state === 'loose') stepLoose(B, dt);
  for (const e of G.ents) { e.x += e.vx * dt; e.y += e.vy * dt; const sp = Math.hypot(e.vx, e.vy); if (sp > 0.6) { e.fx = e.vx / sp; e.fy = e.vy / sp; } }
  separateEnts();
}
function kickLanded() {
  const k = G.kick, d = G.drive, conv = d.conv;
  G.clock = conv ? G.clock : Math.max(0, G.clock - 6 * G.halfLen / 180);
  if (k.kind === 'PUNT') {
    const r = k.res; let spot, txt;
    if (r.oob != null) { spot = clamp(r.oob, d.los + 1, 109); txt = `PUNT · ${Math.round(spot - d.los)} YDS · OUT OF BOUNDS`; G.ball.vx *= 0.2; }
    else if (r.ly >= 110) { spot = 90; txt = 'PUNT · TOUCHBACK'; }
    else {
      const pr = G.ents.find(e => e.role === 'PR');
      const fair = r.hang > 4.1 ? chance(0.55) : chance(0.15);
      const side = Math.abs(r.lx - 26.67) > 17 ? 4 : 0;
      const stc = S.coaches[G.user.stc], cov = stc ? (stc.rating - 60) / 10 + (stc.scheme === 'Coverage Unit' ? 4 * schemeMult(stc) : 0) : -2;
      const ret = fair ? 0 : Math.max(-2, Math.round(Math.pow(rnd(), 1.4) * 20 - (r.hang - 3.2) * 4 - side - cov));
      spot = clamp(r.ly - ret, d.los + 1, 109);
      if (pr) { pr.x = r.lx; pr.y = r.ly; G.ball = { state: 'held', holder: pr, x: pr.x, y: pr.y, h: 0 }; G.carrier = pr; k.retTo = spot; k.retT = 0; }
      txt = fair ? `PUNT · ${Math.round(spot - d.los)} YDS · FAIR CATCH` : `PUNT · ${Math.round(r.ly - d.los)} YDS`;
      if (fair) k.retTo = null; else k.catchY = r.ly;
      AUDIO.catch();
    }
    pushBanner(txt, '#334155', 1.4);
    G.toKind = 'PUNT'; G.toSpot = spot; G.pinned = spot >= 95;
    if (k.retTo != null) { G.state = 'PUNT_RET'; G.stateT = 0; return; }
    AUDIO.whistle(); settleBegin('kick', spot); G.state = 'TURNOVER'; G.stateT = 0;
    return;
  }
  const r = k.res;
  if (conv) {
    if (r.good) { G.score.user += 1; pushBanner('EXTRA POINT IS GOOD', '#16A34A'); AUDIO.fgGood(); }
    else { pushBanner('EXTRA POINT NO GOOD · ' + r.why.toUpperCase(), '#DC2626'); AUDIO.crowdGroan(0.3); }
    settleBegin('kick', d.los); G.state = 'CONV_DONE'; G.stateT = 0; return;
  }
  if (r.good) { G.score.user += 3; pushBanner(`${r.dist}-YD FIELD GOAL IS GOOD`, '#16A34A'); AUDIO.fgGood(); }
  else { pushBanner(`${r.dist}-YD FIELD GOAL NO GOOD · ${r.why.toUpperCase()}`, '#DC2626'); AUDIO.crowdGroan(0.3); }
  G.toKind = r.good ? 'FG' : 'MISS'; G.toSpot = d.los;
  settleBegin('kick', d.los); G.state = 'TURNOVER'; G.stateT = 0;
}
// their returner runs it back, our coverage closes in
// the return ends when one of your cover men actually gets to him (never past the yardage he earned)
function puntReturnStep(dt) {
  const k = G.kick, pr = G.carrier;
  if (k.meetT == null) k.meetT = Math.max(0.5, (pr.y - k.retTo) / (entSpeed(pr) * 0.8));
  k.retT += dt;
  const room = pr.y > k.retTo + 0.3;
  if (room) {   // he cuts away from the closest cover man
    let cx = null, cd = 99; for (const e of G.ents) if (e.side === 'O') { const dd = Math.hypot(e.x - pr.x, e.y - pr.y); if (dd < cd) { cd = dd; cx = e.x; } }
    const dodge = cx != null && cd < 7 ? (pr.x >= cx ? 1 : -1) * (7 - cd) * 0.9 : 0;
    steer(pr, clamp(pr.x + (26.67 - pr.x) * 0.1 + dodge, 2, LIVE.FIELD_W - 2), k.retTo - 0.5, 0.95, dt);
  }
  else steer(pr, pr.x + Math.sin(k.retT * 5) * 1.2, k.retTo, 0.35, dt);   // out of room: dancing for the last yard
  let near = 99;
  for (const e of G.ents) {
    if (e === pr) continue;
    if (e.side === 'O') {
      // pace the pursuit so the first cover man meets him where his return runs out, then close at full speed
      const left = k.meetT - k.retT, d = Math.hypot(e.x - pr.x, e.y - k.retTo);
      if (left > 0.15) steer(e, pr.x, k.retTo - 0.4, clamp(d / (left * entSpeed(e)), 0.3, 1), dt);
      else steer(e, pr.x + pr.vx * 0.2, pr.y + pr.vy * 0.2, 1, dt);
      near = Math.min(near, Math.hypot(e.x - pr.x, e.y - pr.y));
    }
    else accelTo(e, 0, -3, dt);
  }
  for (const e of G.ents) { e.x += e.vx * dt; e.y += e.vy * dt; const sp = Math.hypot(e.vx, e.vy); if (sp > 0.6) { e.fx = e.vx / sp; e.fy = e.vy / sp; } }
  if (pr.y < k.retTo) pr.y = k.retTo;
  separateEnts();
  G.ball.x = pr.x; G.ball.y = pr.y;
  if (near < LIVE.R * 2 + 0.5 || k.retT > 4.5) {
    const spot = clamp(Math.max(k.retTo, pr.y), G.drive.los + 1, 109), ret = Math.round((k.catchY != null ? k.catchY : spot) - spot);
    G.toSpot = spot; G.pinned = spot >= 95; k.retEnd = spot;
    pushBanner(ret > 0 ? `RETURNED ${ret} YDS` : 'DOWNED', '#334155', 1.2);
    const tk = G.ents.filter(e => e.side === 'O').sort((a, b) => v2.dist(a, pr) - v2.dist(b, pr))[0];
    if (tk && v2.dist(tk, pr) < 4) tackleContact(tk, pr);
    AUDIO.tackle(); dust(pr.x, pr.y); AUDIO.whistle(); settleBegin('tackle', spot); G.state = 'TURNOVER'; G.stateT = 0;
  }
}
function drawKickMeter(ctx, W, H) {
  const k = G.kick; if (!k || G.state !== 'KICK_AIM') return;
  const ppy = VIEW.ppy;
  // aim line on the field
  const kicker = G.ents.find(e => e.role === 'K'), from = k.kind === 'PUNT' ? { x: kicker.x, y: kicker.y } : { x: k.bx, y: k.spotY };
  const ang = k.kind === 'PUNT' ? k.acc * ST.PUNT_DEG * Math.PI / 180 : k.base + k.acc * ST.AIM_DEG * Math.PI / 180;
  const len = k.kind === 'PUNT' ? k.max * (0.45 + 0.55 * k.pow) : Math.min(k.D + 4, k.max * (0.45 + 0.55 * k.pow));
  ctx.save(); ctx.setLineDash([8, 6]); ctx.lineWidth = 3; ctx.strokeStyle = k.stage === 'aim' ? 'rgba(250,204,21,.95)' : 'rgba(255,255,255,.55)';
  ctx.beginPath(); ctx.moveTo(sx(from.x), sy(from.y)); ctx.lineTo(sx(from.x + len * Math.sin(ang)), sy(from.y + len * Math.cos(ang))); ctx.stroke(); ctx.restore();
  // meter panel
  const pw = Math.min(W - 32, 420), px = (W - pw) / 2, ph = 92, py = H - (VIEW.botPad || 110) - ph - 8;
  ctx.fillStyle = 'rgba(15,23,42,.86)'; roundRect(ctx, px, py, pw, ph, 14); ctx.fill();
  ctx.fillStyle = '#F8FAFC'; ctx.font = '900 13px system-ui'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const title = k.kind === 'PUNT' ? 'PUNT' : (G.drive.conv ? 'EXTRA POINT' : `${Math.round(k.D)}-YD FIELD GOAL`);
  ctx.fillText(title, px + 14, py + 16);
  if (k.leg.p) { ctx.font = '700 10px system-ui'; ctx.fillStyle = '#94A3B8'; const wd = WEATHER.wind(); ctx.fillText(`${k.leg.p.pos} ${k.leg.p.lastName} · PWR ${k.leg.pw} · ACC ${k.leg.ac}${wd.mph >= 6 ? ` · wind ${wd.mph} mph ${Math.abs(wd.x) > Math.abs(wd.y) ? (wd.x > 0 ? 'pushes right →' : '← pushes left') : (wd.y > 0 ? 'at your back' : 'in your face')}` : ''}`, px + 14, py + 28); }
  ctx.textAlign = 'right'; ctx.fillStyle = '#FACC15'; ctx.fillText(k.stage === 'power' ? 'TAP TO SET POWER' : k.kind === 'PUNT' ? 'TAP TO AIM · SIDELINES PIN THEM' : 'TAP IN THE GREEN', px + pw - 14, py + 16);
  const bx = px + 14, bw = pw - 28;
  // power bar
  let y = py + 34; ctx.fillStyle = '#1E293B'; roundRect(ctx, bx, y, bw, 14, 7); ctx.fill();
  const g = ctx.createLinearGradient(bx, 0, bx + bw, 0); g.addColorStop(0, '#22C55E'); g.addColorStop(0.7, '#FACC15'); g.addColorStop(1, '#EF4444');
  ctx.fillStyle = g; roundRect(ctx, bx, y, Math.max(14, bw * k.pow), 14, 7); ctx.fill();
  if (k.fx) { ctx.globalAlpha = k.fx / 0.3; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 3; roundRect(ctx, bx - 2, y - 2, bw + 4, 18, 9); ctx.stroke(); ctx.globalAlpha = 1; }
  if (k.kind !== 'PUNT') { const nx = bx + bw * k.need; ctx.fillStyle = '#F8FAFC'; ctx.fillRect(nx - 1.5, y - 4, 3, 22); ctx.font = '700 10px system-ui'; ctx.textAlign = 'center'; ctx.fillText('needed', clamp(nx, bx + 20, bx + bw - 20), y + 26); }
  else { ctx.font = '700 10px system-ui'; ctx.fillStyle = '#94A3B8'; ctx.textAlign = 'right'; ctx.fillText(Math.round(k.max * (0.45 + 0.55 * k.pow)) + ' yds', bx + bw, y + 26); }
  // aim bar
  y = py + 66; ctx.fillStyle = '#1E293B'; roundRect(ctx, bx, y, bw, 14, 7); ctx.fill();
  if (k.kind !== 'PUNT') { const zw = bw * k.zone; ctx.fillStyle = 'rgba(34,197,94,.85)'; ctx.fillRect(bx + bw / 2 - zw / 2, y, zw, 14); }
  else { ctx.fillStyle = 'rgba(250,204,21,.35)'; ctx.fillRect(bx, y, bw * 0.18, 14); ctx.fillRect(bx + bw * 0.82, y, bw * 0.18, 14); }
  ctx.fillStyle = '#F8FAFC'; ctx.fillRect(bx + bw / 2 - 1, y - 2, 2, 18);
  if (k.stage === 'aim') { const nx = bx + bw * (0.5 + k.acc / 2); ctx.fillStyle = '#FACC15'; ctx.beginPath(); ctx.moveTo(nx, y - 3); ctx.lineTo(nx - 6, y - 11); ctx.lineTo(nx + 6, y - 11); ctx.fill(); ctx.fillRect(nx - 2, y - 3, 4, 20); }
}
function drawGoalPosts(ctx, ppy) {
  for (const gy of [0, 120]) {
    const y = sy(gy), l = sx(26.67 - ST.GOAL_HALF), r = sx(26.67 + ST.GOAL_HALF), up = gy === 120 ? -1 : 1, hgt = 3.2 * ppy;
    if (y < -hgt - 20 || y > VIEW.H + hgt + 20) continue;
    ctx.strokeStyle = '#FDE047'; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(3, 0.35 * ppy);
    ctx.beginPath(); ctx.moveTo(sx(26.67), y - up * 0.9 * ppy); ctx.lineTo(sx(26.67), y); ctx.moveTo(l, y); ctx.lineTo(r, y); ctx.moveTo(l, y); ctx.lineTo(l, y + up * hgt); ctx.moveTo(r, y); ctx.lineTo(r, y + up * hgt); ctx.stroke();
    ctx.lineCap = 'butt';
  }
}

/* ---------- touchdowns: extra point or two-point try ---------- */
function startConversion() {
  if (G.h2h) H2H.flush();
  G.state = 'CONV_CHOICE'; G.stateT = 0; $('#jukeBtn').hidden = true;
  const need = G.score.opp - G.score.user;
  const tip = need === 2 ? 'Down 2: going for two ties it.' : need === 1 ? 'Down 1: two puts you ahead, a kick ties it.' : need === -1 ? 'Up 1: two makes it a field-goal game.' : 'Kicks are good most of the time; two points about half.';
  UI.html('#gOverlay', `<div class="oppcard center"><b class="banner-text big-t">AFTER THE TOUCHDOWN</b><div class="muted small">${tip}</div>
    <div class="row gap mt" style="justify-content:center;flex-wrap:wrap"><button class="btn primary big" onclick="chooseConversion('xp')">Kick extra point · +1</button><button class="btn big" onclick="chooseConversion('2pt')">Go for two · +2</button></div></div>`);
  UI.html('#actBar', ''); UI.hint('');
}
function chooseConversion(kind) {
  if (G.state !== 'CONV_CHOICE') return;
  AUDIO.init(); AUDIO.click(); UI.html('#gOverlay', '');
  G.savedDrive = G.drive;
  if (kind === 'xp') { G.drive = { los: 95, firstLine: 110, down: 1, startY: 95, ballX: 26.67, plays: 0, conv: 'xp' }; startKick('FIELD GOAL'); }
  else { G.drive = { los: 108, firstLine: 110, down: 3, startY: 108, ballX: 26.67, plays: 0, conv: '2pt' }; pushBanner('TWO-POINT TRY', '#0F172A', 1.1, true); toPlaySelect(); }
}
function convResult(r) { // called from evalDeadBall on a two-point try
  if (r === 'td') { G.score.user += 2; if (!G.party) { pushBanner('TWO-POINT CONVERSION IS GOOD', '#16A34A'); AUDIO.td(); confetti(); } }
  else { pushBanner('TWO-POINT TRY FAILS', '#DC2626'); AUDIO.crowdGroan(0.3); }
  G.state = 'CONV_DONE'; G.stateT = 0;
}
function finishConversion() { G.state = 'BETWEEN'; G.drive = G.savedDrive || G.drive; endUserDrive('TD', 110); }

/* ---------- kickoff and punt returns (you have the ball) ---------- */
function startReturn(kind, landHint, note) {
  const us = allSt(G.uSt).concat(teamPlayers(G.user).filter(p => RET_POS.includes(p.pos) && p.injury <= 0)).filter((p, i, a) => a.indexOf(p) === i), them = teamPlayers(G.opp).filter(p => p.injury <= 0 && ['LB', 'CB', 'S', 'WR', 'RB'].includes(p.pos)).sort((a, b) => (b.ratings.SPD + b.ratings.TAK) - (a.ratings.SPD + a.ratings.TAK)).slice(0, 6);
  them.push(them[0]);   // slot 7 becomes the kicker/punter below
  const oppK = G.oSt.K && G.oSt.K[0], oppP = G.oSt.P && G.oSt.P[0];
  const E = (p, side, role, x, y) => { const e = mkEnt(p, side, role, x, y); e.pos = p.pos; e.x0 = x; return e; };
  G.drive = null; G.settle = null; G.play = { name: kind === 'KO' ? 'KICKOFF RETURN' : 'PUNT RETURN', type: 'return', cat: 'ST' };
  const retP = returner(G.user, kind === 'KO' ? 'KR' : 'PR') || us[0], others = us.filter(p => p !== retP && !ST_POS.includes(p.pos)).sort((a, b) => (b.ratings.BLK || 0) - (a.ratings.BLK || 0)).slice(0, 6);
  const ustc = S.coaches[G.user.stc], ostc = S.coaches[G.opp.stc];
  G.retMods = { blk: (ustc ? (ustc.rating - 60) / 4 + (ustc.scheme === 'Return Game' ? 6 * schemeMult(ustc) : 0) : -5), retSpd: 1 + (ustc && ustc.scheme === 'Return Game' ? 0.03 * schemeMult(ustc) : 0) + (retP.traits.includes('Return Man') ? 0.05 : 0),
    covSpd: 1 + (ostc ? (ostc.rating - 60) / 800 + (ostc.scheme === 'Coverage Unit' ? 0.05 * schemeMult(ostc) : 0) : -0.03) };
  const R = { kind, t: 0, phase: 'set', fair: false, note };
  let kickY, kickX = 26.67;
  if (kind === 'KO') {
    const kp = oppK ? oppK.ratings.KPW : 60; kickY = ST.KO_Y; R.landY = clamp(rf(1, 14) + (70 - kp) / 4, -2, 22); R.landX = rf(16, 37); R.hang = rf(2.8, 3.2);
  } else {
    R.landY = clamp((landHint || 38) + rf(-3, 3), 14, 60); R.landX = rf(14, 39); R.hang = rf(3.4, 4.0);
    kickY = clamp(R.landY + rf(38, 46), R.landY + 30, 108);
  }
  // the opponent kicks toward your end zone (down the screen): wind blowing that way (y < 0) carries it deeper,
  // into their face holds it up; crosswind drifts it sideways
  const wd = WEATHER.wind();
  if (wd.mph) {
    if (kind === 'KO') R.landY = clamp(R.landY + wd.y * 0.4, -4, 26);
    else { R.landY = clamp(R.landY + wd.y * 0.3, 10, 64); kickY = Math.max(kickY, R.landY + 24); }
    R.landX = clamp(R.landX + wd.x * 0.18, 6, LIVE.FIELD_W - 6);
  }
  R.kickY = kickY;
  const ents = [];
  const ret = E(retP, 'O', 'RET', clamp(R.landX + rf(-6, 6), 8, 45), kind === 'KO' ? 6 : R.landY - 6);
  ents.push(ret);
  others.forEach((p, i) => {
    let x, y;
    if (kind === 'KO') { x = [9, 18, 26.67, 35, 44, 26.67][i]; y = i < 5 ? 44 + (i % 2) * 2 : 22; }
    else { x = i < 4 ? kickX + (i - 1.5) * 2.4 : (i === 4 ? 4 : 49); y = kickY - 14; }
    ents.push(E(p, 'O', 'B' + i, x, y));
  });
  them.forEach((p, i) => {
    let x, y;
    const last = i === them.length - 1;
    if (kind === 'KO') { x = last ? 26.67 : 4 + i * 9.06; y = last ? kickY + 5 : kickY + 1; }
    else { x = i === 0 ? 3 : i === 1 ? 50 : last ? kickX : kickX + (i - 3.5) * 2.2; y = last ? kickY : kickY - 13; }
    const isK = last, kp = isK ? (kind === 'KO' ? oppK : oppP) || p : p;
    const e = E(kp, 'D', isK ? 'K' : 'C' + i, x, y); ents.push(e);
  });
  // the kicker plus one more stay back as safeties; the outside men keep contain
  const cov = ents.filter(e => e.side === 'D');
  cov.sort((a, b) => a.x0 - b.x0); cov[0].lane = 'contain'; cov[cov.length - 1].lane = 'contain';
  // the two fastest middle men are the safeties; the kicker trails as a last resort
  const mids = cov.filter(e => !e.lane && e.role !== 'K').sort((a, b) => entSpeed(b) - entSpeed(a));
  if (mids[0]) mids[0].lane = 'safety'; if (mids[1]) mids[1].lane = 'safety2';
  const kEnt = cov.find(e => e.role === 'K'); if (kEnt) kEnt.lane = 'kicker';
  G.ents = ents; G.ctrl = ret; G.carrier = null; G.ret = R;
  G.ball = { state: 'tee', x: kickX, y: kind === 'KO' ? kickY : kickY, h: 0 };
  G.jukesMax = 3; G.jukesUsed = 0; G.jukeCd = 0; G.t = 0;
  G.state = 'RETURN'; G.stateT = 0; AUDIO.crowdStart();
  if (note) pushBanner(note, '#0F172A', 1.4, true);
  $('#snapBtn').hidden = true; $('#jukeBtn').hidden = false;
  returnActions();
}
// where a chaser should run to cut the returner off (pursuit angle)
function interceptPoint(e, c, spd) {
  const vx = c.vx || 0, vy = c.vy || 0; let t = v2.dist(e, c) / Math.max(1, spd);
  for (let i = 0; i < 3; i++) { const px = c.x + vx * t, py = c.y + vy * t; t = Math.min(1.6, Math.hypot(px - e.x, py - e.y) / Math.max(1, spd)); }
  return { x: clamp(c.x + vx * t, 0.5, LIVE.FIELD_W - 0.5), y: c.y + vy * t };
}
function returnActions() {
  const R = G.ret; if (!R || G.state !== 'RETURN') { UI.html('#actBar', ''); return; }
  let h = '';
  if (R.phase !== 'run') {
    if (R.kind === 'PUNT' && !R.fair) h += `<button class="rcv act" onpointerdown="event.preventDefault();callFairCatch()"><b>✋</b><span>FAIR CATCH</span><i>no return, no hit</i></button>`;
    if (R.fair) h += `<button class="rcv" disabled><b>✋</b><span>FAIR CATCH CALLED</span><i>catch it</i></button>`;
  }
  if (R.phase === 'run' && R.kind === 'KO' && G.carrier && G.carrier.y < 10 && !R.leftEz) h += `<button class="rcv act" onpointerdown="event.preventDefault();takeKnee()"><b>⤓</b><span>TAKE A KNEE</span><i>touchback · own 25</i></button>`;
  h += `<button class="rcv" onpointerdown="event.preventDefault();simReturn()"><b>»</b><span>SIM RETURN</span><i>skip it</i></button>`;
  UI.html('#actBar', h);
  UI.hint(R.phase === 'run' ? 'Steer with the move pad. Follow your blockers and swipe the MOVES pad to make a man miss.' : 'Use the move pad to line up under the ball. Your blockers will set up a wall.');
}
function callFairCatch() { if (!G.ret || G.ret.phase === 'run') return; G.ret.fair = true; AUDIO.click(); returnActions(); }
function takeKnee() { if (!G.ret || G.state !== 'RETURN') return; endReturn('knee', 35); }
function simReturn() {
  const R = G.ret; if (!R || G.state !== 'RETURN') return;
  let spot = R.kind === 'KO' ? 35 + Math.round(Math.pow(rnd(), 1.5) * 18 - 4) : clamp(Math.round(R.landY + Math.pow(rnd(), 1.4) * 14 - 2), 11, 100);
  G.state = 'BETWEEN'; UI.html('#actBar', ''); UI.hint('');
  newUserDrive(clamp(spot, 11, 100), R.kind === 'KO' ? 'Kickoff return to the ' + yardLabel(spot) : 'Punt return to the ' + yardLabel(spot));
}
function yardLabel(y) { return y <= 60 ? 'own ' + Math.round(y - 10) : 'opp ' + Math.round(110 - y); }
function returnAutoDir(e) {
  let best = [0, 1], bs = -1e9;
  for (let a = -80; a <= 80; a += 10) {
    const r = a * Math.PI / 180, dx = Math.sin(r), dy = Math.cos(r); let sc = dy * 2.4;
    for (const [k, w] of [[2, 1.6], [4, 1.1], [7, 0.6]]) {
      const px = e.x + dx * k, py = e.y + dy * k; if (px < 1.5 || px > LIVE.FIELD_W - 1.5) sc -= 3;
      for (const d of G.ents) { if (d.side !== 'D') continue; const dist = Math.hypot(d.x - px, d.y - py); if (dist < 4) sc -= (4 - dist) * w * (d.blkT > 0 ? 0.3 : 1); }
    }
    if (sc > bs) { bs = sc; best = [dx, dy]; }
  }
  const p = e.arDir || best; let x = p[0] * 0.7 + best[0] * 0.3, y = p[1] * 0.7 + best[1] * 0.3; const l = Math.hypot(x, y) || 1;
  return (e.arDir = [x / l, y / l]);
}
function stepReturn(dt) {
  const R = G.ret, B = G.ball, ret = G.ctrl; R.t += dt;
  if (G.jukeCd > 0) G.jukeCd -= dt;
  const kicker = G.ents.find(e => e.role === 'K');
  // the kick
  if (R.phase === 'set') {
    if (kicker) steer(kicker, B.x, B.y + (R.kind === 'KO' ? 0.6 : 0), 0.7, dt);
    if (R.t > 0.8) {
      R.phase = 'air'; AUDIO.kick();
      const fx = R.kind === 'KO' ? B.x : kicker.x, fy = R.kind === 'KO' ? B.y : kicker.y;
      G.ball = { state: 'air', kick: true, fx, fy, tx: R.landX, ty: R.landY, x: fx, y: fy, t: 0, dur: R.hang, arc: 1.25 * R.hang * R.hang, h: 0, spin: 0 };
      returnActions();
    }
  }
  // the ball
  if (G.ball.state === 'air') {
    const b = G.ball; b.t += dt; const k = Math.min(1, b.t / b.dur);
    b.x = b.fx + (b.tx - b.fx) * k; b.y = b.fy + (b.ty - b.fy) * k; b.h = 4 * b.arc * k * (1 - k); b.spin += dt * 10;
    if (k >= 1) {
      if (Math.hypot(ret.x - b.x, ret.y - b.y) < 2.2) {
        G.ball = { state: 'held', holder: ret, x: ret.x, y: ret.y, h: 0 }; G.carrier = ret; AUDIO.catch(); R.catchY = ret.y;
        if (R.fair) return endReturn('fair', ret.y);
        R.phase = 'run'; R.leftEz = ret.y >= 10; returnActions();
      } else { b.state = 'loose'; b.vx = (b.tx - b.fx) / b.dur * 0.35 + rf(-2, 2); b.vy = (b.ty - b.fy) / b.dur * 0.35; b.vh = 5; b.h = 0.1; AUDIO.noise(0.07, 'lowpass', 380, 0.4); }
    }
  } else if (G.ball.state === 'loose') {
    stepLoose(G.ball, dt);
    const b = G.ball;
    if (b.h < 1.2 && Math.hypot(ret.x - b.x, ret.y - b.y) < 1.4) { G.ball = { state: 'held', holder: ret, x: ret.x, y: ret.y, h: 0 }; G.carrier = ret; R.catchY = ret.y; if (R.fair) return endReturn('fair', ret.y); R.phase = 'run'; R.leftEz = ret.y >= 10; returnActions(); }
    else if (b.y < 0 && R.kind === 'KO') return endReturn('touchback', 35);
    else if (R.kind === 'PUNT' && b.h < 0.5) {
      if (b.y < 10) return endReturn('touchback', 30);
      const cov = G.ents.find(e => e.side === 'D' && Math.hypot(e.x - b.x, e.y - b.y) < 1.2); if (cov) return endReturn('downed', b.y);
      if (Math.hypot(b.vx, b.vy) < 0.4 && R.t > R.hang + 3) return endReturn('downed', b.y);
    }
  } else if (G.ball.state === 'held') { G.ball.x = ret.x; G.ball.y = ret.y; }
  // movement
  const target = G.ball.state === 'held' ? ret : G.ball.state === 'air' ? { x: G.ball.tx, y: G.ball.ty } : G.ball;
  for (const e of G.ents) {
    if (e.jukeT > 0) e.jukeT -= dt; if (e.stumble > 0) e.stumble -= dt; moveTick(e, dt);
    const mul = e.stumble > 0 ? 0.6 : 1;
    if (e === ret) {
      let jx = INPUT.jx + INPUT.kx, jy = INPUT.jy + INPUT.ky; const l = Math.hypot(jx, jy); if (l > 1) { jx /= l; jy /= l; }
      const manual = l > 0.15, spd = entSpeed(e) * mul * (e.jukeT > 0 ? 1.25 : 1) * moveSpd(e) * (G.retMods ? G.retMods.retSpd : 1);
      if (jukeHold(e, dt)) { /* keep the juke's sideways burst */ }
      else if (manual) ctrlAccelTo(e, jx * spd, jy * spd, dt * (e.jukeT > 0 ? 2 : 1));
      else if (R.phase === 'run') { const [ax, ay] = returnAutoDir(e); accelTo(e, ax * spd, ay * spd, dt); }
      else steer(e, target.x, target.y - 0.3, mul, dt);
      continue;
    }
    if (e.side === 'O') {         // blockers
      if (e.blk && e.blk.blkT > 0) { const d = e.blk; steer(e, d.x + (ret.x - d.x) * 0.08, d.y - 0.9, 0.9, dt); continue; }
      if (e.blk) { e.blk = null; e.blkCd = 1.3; }
      if (e.blkCd > 0) e.blkCd -= dt;
      // each coverage man can only be blocked twice: after that he has shed his blockers
      const threats = G.ents.filter(d => d.side === 'D' && !(d.blkT > 0) && (d.blkN || 0) < 2);
      const near = threats.filter(d => d.y > ret.y - 2).sort((a, b) => v2.dist(a, e) - v2.dist(b, e))[0];
      if (R.phase === 'set') { accelTo(e, 0, 0, dt); continue; }
      // Suggestion #51: on punts the return team blocks while the ball is in the air. Each blocker picks up a
      // coverage man at the snap (the outside pair take the gunners), rides him downfield between him and the
      // ball and jams him when he gets close, then peels back to the wall once the catch is made.
      if (R.kind === 'PUNT' && R.phase === 'air') {
        if (!e.man || !G.ents.includes(e.man)) {
          const taken = new Set(G.ents.filter(o => o.side === 'O' && o.man).map(o => o.man));
          e.man = G.ents.filter(d => d.side === 'D' && d.lane !== 'kicker' && !taken.has(d)).sort((a, b) => v2.dist(a, e) - v2.dist(b, e))[0] || null;
        }
        const m = e.man;
        if (R.t < 0.95 || !m) { accelTo(e, 0, 0, dt); continue; }   // the snap and the punt
        const bx = m.x + (target.x - m.x) * 0.12, by = m.y + (target.y - m.y) * 0.12 - 0.4;   // shade between him and the ball
        steer(e, bx, by, mul * 1.02, dt);
        if (v2.dist(m, e) < LIVE.R * 2.4 && !(e.blkCd > 0) && !(m.blkT > 0) && (m.jamN || 0) < 2) {
          const pow = (liveRating(e, 'BLK') + liveRating(e, 'STR')) / 2 + (G.retMods ? G.retMods.blk : 0) - (liveRating(m, 'TAK') + liveRating(m, 'STR')) / 2;
          m.blkT = clamp(0.45 + pow / 60 + rf(-0.15, 0.2), 0.25, 0.9); m.jamN = (m.jamN || 0) + 1; e.blkCd = 0.9; AUDIO.pads(0, 0.25);
        }
        continue;
      }
      if (near && (v2.dist(near, e) < 9 || R.phase === 'run')) {
        const tx = near.x + (ret.x - near.x) * 0.25, ty = near.y + (ret.y - near.y) * 0.25; steer(e, tx, ty, mul, dt);
        if (v2.dist(near, e) < LIVE.R * 2.4 && !(e.blkCd > 0)) { const pow = (liveRating(e, 'BLK') + liveRating(e, 'STR')) / 2 + (G.retMods ? G.retMods.blk : 0) - (liveRating(near, 'TAK') + liveRating(near, 'STR')) / 2; near.blkT = clamp(0.75 + pow / 45 + rf(-0.25, 0.3), 0.3, 1.4) * (R.phase === 'run' ? 1 : 0.6); near.blkN = (near.blkN || 0) + 1; e.blk = near; AUDIO.pads(0, 0.35); }
      } else steer(e, (e.x0 * 0.5 + target.x * 0.5), target.y + 10 + (e.role === 'B5' ? -6 : 0), 0.75, dt);
      continue;
    }
    // coverage
    if (R.phase === 'set') { accelTo(e, 0, 0, dt); continue; }
    if (e.diveT > 0) { e.diveT -= dt; const k = Math.exp(-dt / 0.15); e.vx *= k; e.vy *= k; continue; }   // on the ground after a missed dive
    if (e.blkT > 0) { e.blkT -= dt; accelTo(e, e.vx * 0.3, e.vy * 0.3, dt * 2); continue; }
    const cs = mul * (G.retMods ? G.retMods.covSpd : 1) * 1.07;
    const c = G.carrier || target;
    if (R.phase === 'run' || G.ball.state === 'loose') {
      if ((e.lane === 'safety' || e.lane === 'safety2') && c.y < e.y - 9) {
        // last line: hold depth and mirror the returner until he gets close, then attack
        const ox = e.lane === 'safety2' ? (e.x0 < 26.67 ? -3 : 3) : 0;
        steer(e, clamp(c.x + ox, 2, LIVE.FIELD_W - 2), e.y - 0.4, cs * 0.8, dt); continue;
      }
      const intc = interceptPoint(e, c, entSpeed(e) * cs);
      let tx = intc.x, ty = intc.y;
      if (e.lane === 'contain' && c.y < e.y - 2) { tx = e.x0 < 26.67 ? Math.min(tx, c.x - 1.5) : Math.max(tx, c.x + 1.5); }
      steer(e, tx, ty, cs, dt);
    } else {
      const lx = R.landX + (e.x0 - 26.67) * 0.55, hold = e.lane === 'kicker' ? 22 : e.lane === 'safety' ? 13 : e.lane === 'safety2' ? 9 : e.lane === 'contain' ? 6 : 3;
      steer(e, lx, R.landY + hold, cs, dt);
    }
  }
  for (const e of G.ents) {
    e.lastPos = { x: e.x, y: e.y }; e.x += e.vx * dt; e.y += e.vy * dt;
    const sp = Math.hypot(e.vx, e.vy); if (sp > 0.5) { e.fx = e.vx / sp; e.fy = e.vy / sp; }
    if (e !== G.carrier) e.x = clamp(e.x, 0.5, LIVE.FIELD_W - 0.5);
  }
  const c = G.carrier, min = LIVE.R * 2;
  for (let i = 0; i < G.ents.length; i++) for (let j = i + 1; j < G.ents.length; j++) {
    const a = G.ents[i], b = G.ents[j]; if ((a === c && b.side === 'D') || (b === c && a.side === 'D')) continue;
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d > 0 && d < min) { const ov = (min - d) / 2, nx = dx / d, ny = dy / d; a.x -= nx * ov; a.y -= ny * ov; b.x += nx * ov; b.y += ny * ov; }
  }
  if (G.state !== 'RETURN' || !c) return;
  if (c.y >= 10 && !R.leftEz) { R.leftEz = true; returnActions(); }
  if (c.y >= 110 && c.x >= 0 && c.x <= LIVE.FIELD_W) return endReturn('td', 110);
  if (c.x < 0 || c.x > LIVE.FIELD_W) return endReturn('oob', c.y);
  for (const d of G.ents) {
    if (d.side !== 'D' || d.blkT > 0 || d.diveT > 0) continue;
    const dist = v2.dist(d, c);
    if (dist < LIVE.R * 3.4 && dist > LIVE.R * 2 && !(d.diveCd > 0) && c.jukeT <= 0) {
      // diving tackle from a step away: tacklers win more often than agile returners
      d.diveCd = 1.2; const p = clamp(0.5 + (liveRating(d, 'TAK') - liveRating(c, 'AGI')) / 120, 0.25, 0.75);
      if (rnd() < p) { tackleContact(d, c); addStat(d.p, 'tkl', 1); shake(4); dust(c.x, c.y); AUDIO.tackle(false); vibrate(20); floatText('DIVING STOP', c.x, c.y + 1.5, '#F8FAFC'); return endReturn(c.y < 10 ? 'touchback' : 'tackle', c.y < 10 ? (R.kind === 'KO' ? 35 : 30) : c.y); }
      d.diveT = 0.9; d.vx = (c.x - d.x) * 2; d.vy = (c.y - d.y) * 2; floatText('MISSED', d.x, d.y + 1.5, '#FACC15'); continue;
    }
    if (d.diveCd > 0) d.diveCd -= 1 / 60;
  }
  for (const d of G.ents) {
    if (d.side !== 'D' || d.blkT > 0 || d.diveT > 0) { if (d.side === 'D') d.contact = 0; continue; }
    if (v2.dist(d, c) < LIVE.R * 2) d.contact = (d.contact || 0) + 1; else d.contact = 0;
    if (d.contact >= 2 && c.jukeT <= 0) {
      if (moveBreak(c, d)) continue;
      c.broke = c.broke || {};
      if (!c.broke[d.role]) {
        c.broke[d.role] = true;
        const ch = clamp((liveRating(c, 'STR') + liveRating(c, 'AGI')) / 2 - (liveRating(d, 'TAK') + liveRating(d, 'HIT')) / 2, 0, 30);
        if (rnd() * 100 < ch) { c.stumble = 0.25; const dx = d.x - c.x, dy = d.y - c.y, l = Math.hypot(dx, dy) || 1; d.x += dx / l * 1.4; d.y += dy / l * 1.4; d.vx = 0; d.vy = 0; d.contact = -20; floatText('BROKEN TACKLE', c.x, c.y + 1.5, '#FACC15'); AUDIO.pads(0, 0.8); AUDIO.crowdSwell(0.2, 0.5); continue; }
      }
      tackleContact(d, c); addStat(d.p, 'tkl', 1); shake(4); dust(c.x, c.y); AUDIO.tackle(false); vibrate(20);
      return endReturn(c.y < 10 ? 'touchback' : 'tackle', c.y < 10 ? (R.kind === 'KO' ? 35 : 30) : c.y);
    }
  }
}
function endReturn(reason, y) {
  const R = G.ret; if (G.state !== 'RETURN') return;
  if (reason !== 'td') AUDIO.whistle();
  G.state = 'RET_DEAD'; G.stateT = 0; R.result = { reason, y };
  UI.html('#actBar', ''); UI.hint(''); $('#jukeBtn').hidden = true;
  const yds = R.catchY != null ? Math.round(y - R.catchY) : 0;
  if (reason === 'td') {
    G.score.user += 6; G.userTDs++; if (G.carrier) addStat(G.carrier.p, 'rushTD', 1);
    pushBanner(R.kind === 'KO' ? 'KICKOFF RETURN TOUCHDOWN!' : 'PUNT RETURN TOUCHDOWN!', '#16A34A', 1.6); AUDIO.td(); confetti(); settleBegin('td', 110); R.hold = 3.2;
  } else {
    settleBegin('tackle', y); R.hold = 1.4;
    const txt = { knee: 'TOUCHBACK', touchback: 'TOUCHBACK', fair: 'FAIR CATCH', downed: 'PUNT DOWNED', oob: `RETURN · ${yds} YDS · OUT OF BOUNDS`, tackle: `RETURN · ${yds} YDS` }[reason];
    pushBanner(txt, reason === 'tackle' && yds >= 25 ? '#16A34A' : '#334155', 1.1);
    if (reason === 'tackle' && yds >= 25) AUDIO.crowdSwell(0.3, 0.8);
  }
}
function finishReturn() {
  const r = G.ret.result; G.state = 'BETWEEN';
  if (r.reason === 'td') { startConversion(); return; }
  newUserDrive(clamp(Math.round(r.y * 2) / 2, 11, 109));
}
