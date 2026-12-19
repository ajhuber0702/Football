/* =====================================================================
   BRAND RENDERING (logos shared by canvas and DOM)
   ===================================================================== */
function polyPath(pts) { return 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L') + ' Z'; }
function rotPts(pts, cx, cy, a) { const c = Math.cos(a), s = Math.sin(a); return pts.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]); }
function rotRect(cx, cy, w, h, a) { return polyPath(rotPts([[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2]], cx, cy, a)); }
const SHAPES = {
  hexagon: polyPath([0, 1, 2, 3, 4, 5].map(i => [50 + 46 * Math.cos(Math.PI / 3 * i - Math.PI / 2), 50 + 46 * Math.sin(Math.PI / 3 * i - Math.PI / 2)])),
  circle: 'M50 4 A46 46 0 1 1 49.99 4 Z',
  shield: 'M12 8 H88 V44 C88 70 70 88 50 97 C30 88 12 70 12 44 Z',
  diamond: 'M50 3 L97 50 L50 97 L3 50 Z',
};
const GLYPHS = {
  anvil: 'M22 36 H78 L72 46 H61 V56 H71 V66 H29 V56 H39 V46 H34 C26 46 18 42 12 38 Z',
  wave: 'M16 62 C24 44 38 36 50 44 C57 49 55 58 47 58 C54 65 66 60 72 49 C76 42 82 42 86 47 C82 64 67 73 52 71 C38 70 28 64 16 62 Z',
  stinger: 'M42 80 C27 67 25 44 40 31 C53 21 71 24 75 38 L82 29 L81 47 L65 42 L72 38 C66 30 54 30 46 38 C36 48 38 65 51 75 Z',
  flake: [0, 1, 2].map(i => rotRect(50, 50, 8, 64, i * Math.PI / 3)).join(' ') + ' ' + [0, 1, 2, 3, 4, 5].map(i => polyPath(rotPts([[50, 22], [42, 14], [46, 12], [50, 17], [54, 12], [58, 14]], 50, 50, i * Math.PI / 3))).join(' '),
  axes: rotRect(50, 54, 6, 62, 0.7) + ' ' + rotRect(50, 54, 6, 62, -0.7) + ' ' + polyPath(rotPts([[36, 20], [52, 24], [50, 38], [34, 34]], 38, 29, -0.7)) + ' ' + polyPath(rotPts([[64, 20], [48, 24], [50, 38], [66, 34]], 62, 29, 0.7)),
  comet: 'M68 22 A14 14 0 1 1 67.99 22 Z M57 33 L17 63 L21 69 L59 45 Z M60 50 L30 78 L35 82 L66 56 Z',
  gull: 'M12 54 Q32 32 50 50 Q68 32 88 54 Q68 44 50 64 Q32 44 12 54 Z',
  horns: 'M28 64 C13 54 13 31 26 20 C26 37 32 49 46 55 Z M72 64 C87 54 87 31 74 20 C74 37 68 49 54 55 Z M39 53 H61 L57 74 C54 81 46 81 43 74 Z',
};
const P2D = {};
function path2d(key, str) { if (typeof Path2D === 'undefined') return null; return P2D[key] || (P2D[key] = new Path2D(str)); }
function drawLogo(ctx, team, x, y, size, alpha = 1) {
  const im = logoImage(team);
  if (im) { ctx.save(); ctx.globalAlpha = alpha; ctx.drawImage(im, x - size / 2, y - size / 2, size, size); ctx.restore(); return; }
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x - size / 2, y - size / 2); ctx.scale(size / 100, size / 100);
  const shape = path2d('s' + team.shape, SHAPES[team.shape]), glyph = path2d('g' + team.glyph, GLYPHS[team.glyph]);
  ctx.fillStyle = team.primary; ctx.fill(shape);
  ctx.lineWidth = 6; ctx.strokeStyle = team.secondary; ctx.stroke(shape);
  ctx.save(); ctx.translate(50, 50); ctx.scale(0.86, 0.86); ctx.translate(-50, -50); ctx.lineWidth = 3; ctx.strokeStyle = team.accent; ctx.stroke(shape); ctx.restore();
  ctx.save(); ctx.translate(50, 50); ctx.scale(0.62, 0.62); ctx.translate(-50, -52); ctx.fillStyle = team.secondary; ctx.fill(glyph); ctx.restore();
  ctx.restore();
}
const WORD_CSS = {
  slab: "font-family:Rockwell,'Roboto Slab',Georgia,serif;font-weight:900;letter-spacing:.02em",
  condItal: 'font-weight:800;font-style:italic;font-stretch:condensed;letter-spacing:-.02em',
  wideItal: 'font-weight:900;font-style:italic;letter-spacing:.12em',
  geo: 'font-weight:700;letter-spacing:.22em',
  rugged: "font-family:Georgia,'Times New Roman',serif;font-weight:900;letter-spacing:.05em",
  italSans: 'font-weight:800;font-style:italic;letter-spacing:.03em',
  round: "font-family:'Arial Rounded MT Bold','Nunito',system-ui,sans-serif;font-weight:800",
  heavyCond: 'font-weight:900;font-stretch:condensed;letter-spacing:-.03em',
};
function wordmark(team, sizePx) { return `<span class="wordmark" style="${WORD_CSS[team.word]};font-size:${sizePx}px">${esc(teamNick(team).toUpperCase())}</span>`; }
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function lum(h) { const c = hexRgb(h).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
function contrast(a, b) { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
function darken(h, f) { const [r, g, b] = hexRgb(h); return '#' + [r, g, b].map(v => Math.round(v * (1 - f)).toString(16).padStart(2, '0')).join(''); }
// Home team wears its primary jersey and primary helmet; the away team wears white with its primary helmet.
function uniform(team, away) {
  if (away) return { body: '#F8FAFC', num: team.primary, helmet: team.primary, rim: darken(team.primary, 0.35), stripe: team.accent };
  return { body: team.primary, num: team.secondary, helmet: team.primary, rim: team.secondary, stripe: team.accent };
}
function awayInWhite(home) { return lum(home.primary) < 0.6; }   // only a near-white home jersey would clash with white

/* =====================================================================
   AUDIO (Web Audio synth)
   ===================================================================== */
const AUDIO = {
  ctx: null, master: null, muted: false, crowd: null, crowdGain: null, crowdLevel: 0.05,
  init() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}   // play even with the iPhone ring switch on silent
    if (this.ctx) { if (this.ctx.state !== 'running') this.ctx.resume(); return; }
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain(); this.master.gain.value = this.muted ? 0 : 0.9;
      const comp = this.ctx.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 6; comp.attack.value = 0.003; comp.release.value = 0.15;
      const make = this.ctx.createGain(); make.gain.value = 2.6;
      this.master.connect(comp); comp.connect(make); make.connect(this.ctx.destination);
      this.out = this.master;
    } catch (e) { this.ctx = null; }
    this.loadSamples();
  },
  // ---- recorded sounds (CC0: Kenney Impact Sounds, Soundza). Each falls back to the synth when its file is missing ----
  samples: {}, _loading: false,
  SAMPLES: ['tackle0', 'tackle1', 'tackle2', 'tackle3', 'pads0', 'pads1', 'pads2', 'catch', 'kick', 'throw', 'cheer', 'clap', 'fanfare', 'buzzer'],
  loadSamples() {
    if (!this.ctx || this._loading || !window.SFX_BASE) return; this._loading = true;
    for (const n of this.SAMPLES) fetch(window.SFX_BASE + n + '.mp3' + (window.SFX_VER ? '?v=' + window.SFX_VER : ''))
      .then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status))
      .then(b => new Promise((res, rej) => this.ctx.decodeAudioData(b, res, rej)))
      .then(buf => { this.samples[n] = buf; }).catch(() => {});
  },
  play(name, vol = 1, delay = 0, rate = 1) {   // true when the recorded sound played
    const b = this.samples[name]; if (!b || !this.ctx) return false; if (this.muted) return true;
    const t = this.ctx.currentTime + delay, s = this.ctx.createBufferSource(), g = this.ctx.createGain();
    s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g); g.connect(this.master); s.start(t); return true;
  },
  any(prefix, n, vol, delay = 0) { return this.play(prefix + Math.floor(Math.random() * n), vol, delay, 0.92 + Math.random() * 0.16); },
  setMuted(m) { this.muted = m; if (this.master) this.master.gain.value = m ? 0 : 0.9; },
  env(g, t0, peak, dur, atk = 0.005) { g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(peak, t0 + atk); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); },
  osc(type, f, dur, peak = 0.3, f2, delay = 0, dest) {
    if (!this.ctx || this.muted) return; const t = this.ctx.currentTime + delay, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    this.env(g, t, peak, dur); o.connect(g); g.connect(dest || this.master); o.start(t); o.stop(t + dur + 0.05); return o;
  },
  _buf: {},
  noiseBuf(kind, secs) {
    const k = kind + secs; if (this._buf[k]) return this._buf[k];
    const sr = this.ctx.sampleRate, len = Math.floor(sr * secs), b = this.ctx.createBuffer(1, len, sr), d = b.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1;
      if (kind === 'pink') { b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913; d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.2; } else d[i] = w; }
    return (this._buf[k] = b);
  },
  noise(dur, ftype, freq, peak = 0.3, q = 1, delay = 0, atk = 0.005, kind = 'white', f2) {
    if (!this.ctx || this.muted) return; const t = this.ctx.currentTime + delay;
    const s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    s.buffer = this.noiseBuf(kind, Math.max(0.5, Math.ceil(dur * 2) / 2)); f.type = ftype; f.frequency.setValueAtTime(freq, t); if (f2) f.frequency.exponentialRampToValueAtTime(f2, t + dur); f.Q.value = q;
    this.env(g, t, peak, dur, atk); s.connect(f); f.connect(g); g.connect(this.master); s.start(t); s.stop(t + dur + 0.05);
  },
  // ---- stadium crowd: a looping murmur that swells with the action ----
  crowdStart() {
    this.init(); if (!this.ctx || this.crowd) return;
    const s = this.ctx.createBufferSource(); s.buffer = this.noiseBuf('pink', 6); s.loop = true;
    const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 0.6;
    const lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
    const g = this.ctx.createGain(); g.gain.value = 0.0001;
    const lfo = this.ctx.createOscillator(), lg = this.ctx.createGain(); lfo.frequency.value = 0.23; lg.gain.value = 0.012; lfo.connect(lg); lg.connect(g.gain); lfo.start();
    s.connect(bp); bp.connect(lp); lp.connect(g); g.connect(this.master); s.start();
    this.crowd = { s, lfo, bp }; this.crowdGain = g; this.crowdTo(this.crowdLevel, 1.5);
  },
  crowdTo(level, secs = 0.6) { if (!this.crowdGain) return; const t = this.ctx.currentTime, gg = this.crowdGain.gain; gg.cancelScheduledValues(t); gg.setValueAtTime(Math.max(0.0001, gg.value), t); gg.linearRampToValueAtTime(Math.max(0.0001, level), t + secs); },
  crowdSwell(peak, hold = 0.6, back = 1.8) { if (!this.crowdGain || this.muted) return; this.crowdTo(peak, 0.25); setTimeout(() => this.crowdTo(this.crowdLevel, back), (0.25 + hold) * 1000); },
  crowdStop() { if (!this.crowd) return; this.crowdTo(0.0001, 0.5); const c = this.crowd; setTimeout(() => { try { c.s.stop(); c.lfo.stop(); } catch (e) {} }, 700); this.crowd = null; this.crowdGain = null; },
  // ---- the sounds ----
  voice(f, dur, delay, vowel) {   // a shouted syllable: buzzy source through two vowel formants
    if (!this.ctx || this.muted) return; const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 1.15, t); o.frequency.exponentialRampToValueAtTime(f * 0.85, t + dur);
    const g = this.ctx.createGain(); this.env(g, t, 0.5, dur, 0.012);
    for (const [ff, q, a] of vowel) { const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = ff; bp.Q.value = q; const ga = this.ctx.createGain(); ga.gain.value = a; o.connect(bp); bp.connect(ga); ga.connect(g); }
    g.connect(this.master); o.start(t); o.stop(t + dur + 0.05);
  },
  setCall() { this.noise(0.05, 'highpass', 4000, 0.12, 1, 0); this.voice(150, 0.17, 0.01, [[520, 6, 1.6], [1850, 8, 0.8]]); },   // "SET"
  snap() { // "HUT!", leather snap, linemen collide
    this.noise(0.04, 'highpass', 2500, 0.18, 1, 0); this.voice(175, 0.14, 0.01, [[700, 6, 1.8], [1150, 7, 1.0]]);
    this.noise(0.05, 'bandpass', 900, 0.35, 2, 0.08); this.pads(0.2, 0.55); this.pads(0.25, 0.45); this.pads(0.31, 0.4);
    this.crowdTo(this.crowdLevel * 1.8, 0.4);
  },
  pads(delay = 0, hard = 1) { // helmets and shoulder pads colliding
    if (this.any('pads', 3, Math.min(0.9, 0.4 * hard), delay)) return;
    this.noise(0.09, 'bandpass', 1700, 0.45 * hard, 3, delay, 0.002); this.noise(0.18, 'lowpass', 500, 0.6 * hard, 1, delay, 0.003);
    this.osc('sine', 95, 0.14, 0.55 * hard, 50, delay); this.osc('square', 210, 0.03, 0.08 * hard, 120, delay);
  },
  throwBall() { if (this.play('throw', 0.35, 0, 0.95 + Math.random() * 0.1)) return; this.noise(0.22, 'bandpass', 700, 0.12, 1.2, 0, 0.03, 'white', 2200); },
  catch() { if (!this.play('catch', 0.6, 0, 0.95 + Math.random() * 0.1)) { this.noise(0.05, 'bandpass', 1100, 0.55, 4); this.osc('sine', 180, 0.07, 0.35, 120); } setTimeout(() => this.crowdSwell(0.12, 0.3), 60); },
  tackle(big) { if (!this.any('tackle', 4, big ? 0.95 : 0.7)) this.pads(0, big ? 1.7 : 1.35); else if (big) this.any('pads', 3, 0.4, 0.05); this.crowdSwell(big ? 0.18 : 0.1, 0.25, 1.2); },
  whistle() { // referee's pea whistle: two detuned tones with a rattling trill
    if (!this.ctx || this.muted) return;
    for (const f of [3150, 3320]) { const o = this.osc('sine', f, 0.42, 0.16); if (!o) continue; const lfo = this.ctx.createOscillator(), lg = this.ctx.createGain(); lfo.frequency.value = 38; lg.gain.value = 140; lfo.connect(lg); lg.connect(o.frequency); lfo.start(); lfo.stop(this.ctx.currentTime + 0.5); }
    this.noise(0.42, 'bandpass', 3200, 0.05, 3);
  },
  incomplete() { this.noise(0.12, 'lowpass', 300, 0.35); this.osc('sine', 140, 0.1, 0.25, 80); this.crowdGroan(0.08); },
  firstDown() { this.crowdSwell(0.16, 0.5); if (!this.play('clap', 0.4)) this.horn([392, 523.25], 0.35, 0.12); },
  buzzer() { if (!this.play('buzzer', 0.45)) this.horn([196, 246.94], 0.9, 0.2); },
  crowdGroan(peak = 0.14) { this.noise(1.1, 'bandpass', 700, peak, 0.8, 0, 0.08, 'pink', 260); },
  horn(notes, dur, peak = 0.16, delay = 0) { // brassy stadium horn
    if (!this.ctx || this.muted) return; const t = this.ctx.currentTime + delay, lp = this.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(600, t); lp.frequency.linearRampToValueAtTime(2400, t + 0.08); lp.connect(this.master);
    for (const f of notes) for (const d of [-4, 4]) { const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; this.env(g, t, peak / notes.length, dur, 0.04); o.connect(g); g.connect(lp); o.start(t); o.stop(t + dur + 0.05); }
  },
  td() { // crowd erupts + fight-song fanfare
    this.crowdSwell(0.42, 2.2, 3);
    if (this.samples.cheer && this.samples.fanfare) { this.play('cheer', 0.75); this.play('fanfare', 0.55, 0.15); for (let i = 0; i < 4; i++) this.noise(0.08, 'lowpass', 160, 0.4, 1, 0.1 + i * 0.19); return; } this.noise(2.6, 'bandpass', 1300, 0.25, 0.5, 0, 0.15, 'pink');
    const n = [[392, 0.16], [523.25, 0.16], [659.25, 0.16], [783.99, 0.5]]; let d = 0.1;
    for (const [f, l] of n) { this.horn([f, f / 2], l, 0.22, d); d += l + 0.03; }
    this.horn([523.25, 659.25, 783.99], 0.9, 0.24, d);
    for (let i = 0; i < 6; i++) this.noise(0.08, 'lowpass', 160, 0.5, 1, 0.1 + i * 0.19);  // bass drum
  },
  kick() { if (!this.play('kick', 0.9)) { this.noise(0.06, 'lowpass', 900, 0.7, 1, 0, 0.002); this.osc('sine', 120, 0.12, 0.6, 60); } this.crowdSwell(0.14, 1.0); },
  fgGood() { this.whistle(); this.crowdSwell(0.32, 1.4, 2.5); if (this.play('cheer', 0.55, 0.1)) return; this.horn([523.25, 659.25, 783.99], 0.7, 0.2, 0.2); },
  pick() { this.crowdGroan(0.3); this.osc('sawtooth', 330, 0.5, 0.12, 165); },
  click() { this.noise(0.03, 'bandpass', 2400, 0.15, 3); },
};

/* =====================================================================
   LIVE GAME — config, plays
   ===================================================================== */
const LIVE = Object.freeze({
  FIELD_W: 53.33, R: 0.9, HASH_L: 23.58, HASH_R: 29.75,
  BASE: { QB: [6.5, 18], RB: [8.2, 24], WR: [8.0, 22], OL: [5.0, 14], DL: [6.0, 16], LB: [7.2, 20], CB: [7.9, 22], S: [7.7, 21] },
  PASS_SPEED: { short: 22, deep: 28 },
  HANDOFF_T: 0.35, OPTION_T: 0.6, AUTO_SNAP: 5, DEAD_T: 2.4, SCORE_T: 2.5, TURNOVER_T: 2.0,
  CAM_LERP: 0.12, CAM_FRAC: 0.62, ZOOM: 1.45, LOOK_AHEAD: 8, HUD_PX: 100,
  FORMATION: { QB: [0, -4.5], RB: [0, -7], OL1: [-1.5, -0.5], OL2: [1.5, -0.5], WR1: [-18, -0.5], WR2: [18, -0.5], WR3: [10, -1.5], WR4: [-4.5, -0.5] },
  DFORM: { DL1: [-1.5, 1], DL2: [1.5, 1], LB1: [-4, 5], LB2: [4, 5], CB1: null, CB2: null, S1: [0, 14], S2: [-5, 7] },
});
/* ---------- Route library ----------
   Each route is a list of [dx, dy] waypoints relative to the receiver's start.
   dx > 0 means "toward the middle of the field"; it is mirrored for receivers on the left. */
const RT = {
  go: [[0, 42]], seam: [[0, 42]], fade: [[-2, 10], [-5, 42]],
  slant: [[0, 3], [6, 9]], quickOut: [[0, 3], [-7, 3]], out: [[0, 6], [-8, 6]],
  dig: [[0, 12], [14, 12]], curl: [[0, 9], [1, 7]], hitch: [[0, 5], [0, 4]], stick: [[0, 6], [1, 5]],
  post: [[0, 11], [8, 34]], corner: [[0, 11], [-8, 24]], comeback: [[0, 14], [-3, 11]],
  drag: [[0, 2], [24, 4]], shallow: [[0, 3], [24, 5]], cross: [[0, 8], [26, 14]],
  postCorner: [[0, 8], [4, 13], [-9, 30]], sluggo: [[0, 4], [3, 6], [0, 42]],
  flat: [[-7, 1], [-12, 2]], swing: [[-5, -1], [-11, 1]], wheel: [[-6, 0], [-9, 4], [-9, 34]],
  bubble: [[-4, -1.5], [-7, -0.5]], screen: [[-3, 2], [-7, 3.5]],
  hailIn: [[0, 10], [9, 48]], hailOut: [[0, 48]],
};
const PLAY_CATS = [['RUN', 'Run'], ['SHORT', 'Short'], ['DEEP', 'Deep'], ['OPTION', 'Option']];
const BK = 'block';
const PLAYS = {
  // ---- RUN ----
  'HB DIVE':      { cat: 'RUN', type: 'run', desc: 'Quick handoff straight up the middle.', run: { hole: 0, handT: 0.35 }, routes: { WR1: BK, WR2: BK, WR3: BK, WR4: BK }, tags: ['short', 'goal'] },
  'INSIDE ZONE':  { cat: 'RUN', type: 'run', desc: 'RB reads the line and cuts to daylight.', run: { hole: 2, handT: 0.4 }, routes: { WR1: BK, WR2: BK, WR3: BK, WR4: BK }, tags: ['short', 'base'] },
  'OFF TACKLE':   { cat: 'RUN', type: 'run', desc: 'Hit the edge of the line on the wide side.', run: { hole: 5, handT: 0.4 }, routes: { WR1: BK, WR2: BK, WR3: BK, WR4: BK }, tags: ['base', 'edge'] },
  'TOSS':         { cat: 'RUN', type: 'run', desc: 'Pitch it out and race for the sideline.', run: { hole: 8, handT: 0.25, pitch: true }, routes: { WR1: BK, WR2: BK, WR3: BK, WR4: BK }, tags: ['edge'] },
  'COUNTER':      { cat: 'RUN', type: 'run', desc: 'Step one way, cut back the other. Freezes linebackers.', run: { hole: 4, handT: 0.55, counter: true }, routes: { WR1: BK, WR2: BK, WR3: BK, WR4: BK }, tags: ['aggressive'] },
  'HB DRAW':      { cat: 'RUN', type: 'run', desc: 'Looks like a pass, then a late handoff. Beats the blitz.', run: { hole: 0, handT: 0.75, draw: true }, routes: { WR1: RT.go, WR2: RT.go, WR3: RT.seam, WR4: BK }, tags: ['long', 'blitz'] },
  'QB SNEAK':     { cat: 'RUN', type: 'qbrun', desc: 'QB lunges forward behind the center. For inches.', run: { hole: 0, sneak: true }, routes: { WR1: BK, WR2: BK, WR3: BK, RB: BK, WR4: BK }, tags: ['inches', 'goal'] },
  'POWER SWEEP':  { cat: 'RUN', type: 'run', scheme: 'Ground & Pound', desc: 'Linemen pull and lead the RB around the edge.', run: { hole: 7, handT: 0.3, pitch: true, pull: true }, routes: { WR1: BK, WR2: BK, WR3: BK, WR4: BK }, tags: ['edge', 'short'] },
  'COUNTER TREY': { cat: 'RUN', type: 'run', scheme: 'Ground & Pound', desc: 'Both linemen pull for a big cutback lane.', run: { hole: 5, handT: 0.55, counter: true, pull: true }, routes: { WR1: BK, WR2: BK, WR3: BK, WR4: BK }, tags: ['aggressive', 'base'] },
  // ---- SHORT PASS ----
  'QUICK SLANTS': { cat: 'SHORT', type: 'pass', mode: 'short', desc: 'Two slants and a quick out. Get it out fast.', routes: { WR1: RT.slant, WR2: RT.quickOut, WR3: RT.slant, RB: BK, WR4: RT.hitch }, tags: ['quick', 'man', 'blitz'] },
  'CURLS':        { cat: 'SHORT', type: 'pass', mode: 'short', desc: 'Receivers sit down in the soft spots of the zone.', routes: { WR1: RT.curl, WR2: RT.curl, WR3: RT.out, RB: RT.swing, WR4: RT.stick }, tags: ['zone', 'base'] },
  'STICK':        { cat: 'SHORT', type: 'pass', mode: 'short', desc: 'Slot sits at 6 yards with a flat beside him. Safe chains-mover.', routes: { WR1: RT.slant, WR2: RT.go, WR3: RT.stick, RB: RT.flat, WR4: RT.drag }, tags: ['zone', 'short'] },
  'HB SCREEN':    { cat: 'SHORT', type: 'pass', mode: 'short', screen: true, desc: 'Let the rush in, dump it to the RB with blockers in front.', routes: { WR1: RT.go, WR2: RT.go, WR3: RT.go, RB: RT.screen, WR4: BK }, tags: ['blitz', 'long'] },
  'BUBBLE SCREEN': { cat: 'SHORT', type: 'pass', mode: 'short', desc: 'Instant throw to the slot behind a block.', routes: { WR1: RT.go, WR2: BK, WR3: RT.bubble, RB: BK, WR4: BK }, tags: ['quick', 'blitz'] },
  'SHALLOW CROSS': { cat: 'SHORT', type: 'pass', mode: 'short', desc: 'A drag underneath and a dig over the top.', routes: { WR1: RT.shallow, WR2: RT.go, WR3: RT.dig, RB: BK, WR4: RT.curl }, tags: ['man', 'base'] },
  'MESH':         { cat: 'SHORT', type: 'pass', mode: 'short', scheme: 'Air Raid', desc: 'Two crossers rub past each other. Man coverage killer.', routes: { WR1: RT.shallow, WR2: RT.seam, WR3: RT.drag, RB: RT.wheel, WR4: RT.stick }, tags: ['man', 'quick'] },
  'SPACING':      { cat: 'SHORT', type: 'pass', mode: 'short', scheme: 'West Coast', desc: 'Three hitches and an RB flat. High-percentage.', routes: { WR1: RT.hitch, WR2: RT.hitch, WR3: RT.hitch, RB: RT.flat, WR4: RT.hitch }, tags: ['zone', 'quick', 'short'] },
  'DRIVE':        { cat: 'SHORT', type: 'pass', mode: 'short', scheme: 'West Coast', desc: 'Shallow cross under a dig: a high-low on the linebacker.', routes: { WR1: RT.shallow, WR2: RT.go, WR3: RT.dig, RB: RT.flat, WR4: RT.curl }, tags: ['zone', 'man'] },
  // ---- DEEP PASS ----
  'FOUR VERTS':   { cat: 'DEEP', type: 'pass', mode: 'deep', desc: 'Everybody goes deep. Stretch the safeties.', routes: { WR1: RT.go, WR2: RT.go, WR3: RT.seam, RB: RT.wheel, WR4: RT.seam }, tags: ['long', 'outside'] },
  'DAGGER':       { cat: 'DEEP', type: 'pass', mode: 'deep', desc: 'Slot clears the middle, outside receiver digs in behind him.', routes: { WR1: RT.dig, WR2: RT.go, WR3: RT.seam, RB: BK, WR4: RT.flat }, tags: ['middle', 'long'] },
  'SMASH':        { cat: 'DEEP', type: 'pass', mode: 'deep', desc: 'Hitch underneath, corner over the top. Beats Cover 2.', routes: { WR1: RT.post, WR2: RT.hitch, WR3: RT.corner, RB: BK, WR4: RT.flat }, tags: ['cover2', 'zone'] },
  'POST CORNER':  { cat: 'DEEP', type: 'pass', mode: 'deep', desc: 'Sell the post, break to the corner.', routes: { WR1: RT.postCorner, WR2: RT.postCorner, WR3: RT.curl, RB: BK, WR4: RT.drag }, tags: ['man', 'long'] },
  'PA POST':      { cat: 'DEEP', type: 'pass', mode: 'deep', pa: true, desc: 'Fake the handoff to pull the linebackers up, then go deep.', routes: { WR1: RT.post, WR2: RT.comeback, WR3: RT.drag, RB: RT.flat, WR4: BK }, tags: ['pa', 'middle'] },
  'DOUBLE MOVE':  { cat: 'DEEP', type: 'pass', mode: 'deep', desc: 'Stutter, fake the slant, then go. Punishes jumpy corners.', routes: { WR1: RT.sluggo, WR2: RT.sluggo, WR3: RT.hitch, RB: BK, WR4: BK }, tags: ['man', 'press'] },
  'HAIL MARY':    { cat: 'DEEP', type: 'pass', mode: 'deep', desc: 'Everyone to the end zone. Last resort.', routes: { WR1: RT.hailIn, WR2: RT.hailIn, WR3: RT.hailOut, RB: RT.wheel, WR4: RT.hailIn }, tags: ['hail'] },
  'Y-CROSS':      { cat: 'DEEP', type: 'pass', mode: 'deep', scheme: 'Air Raid', desc: 'Slot crosses the whole field under a post.', routes: { WR1: RT.post, WR2: RT.comeback, WR3: RT.cross, RB: RT.flat, WR4: RT.seam }, tags: ['zone', 'middle'] },
  // ---- OPTION & TRICK ----
  'QB DRAW':      { cat: 'OPTION', type: 'qbrun', desc: 'QB drops like a pass, then takes off up the middle.', run: { hole: 0, qbdraw: true }, routes: { WR1: RT.go, WR2: RT.go, WR3: RT.seam, RB: BK, WR4: BK }, tags: ['blitz', 'long'] },
  'BOOTLEG':      { cat: 'OPTION', type: 'pass', mode: 'short', pa: true, boot: true, desc: 'Fake the run, QB rolls right with receivers flooding that side.', routes: { WR1: RT.cross, WR2: RT.corner, WR3: [[0, 4], [-8, 8]], RB: BK, WR4: RT.drag }, tags: ['pa', 'zone'] },
  'JET SWEEP':    { cat: 'OPTION', type: 'jet', desc: 'Slot receiver in motion takes the handoff at full speed.', run: { handT: 0.4 }, routes: { WR1: BK, WR2: BK, RB: BK, WR4: BK }, tags: ['edge', 'aggressive'] },
  'ZONE READ':    { cat: 'OPTION', type: 'option', scheme: 'Spread Option', desc: 'Hand off, or keep it with the QB. You choose in a split second.', routes: { WR1: BK, WR2: BK, WR3: BK, WR4: BK }, tags: ['base', 'edge'] },
  'SPEED OPTION': { cat: 'OPTION', type: 'pitchOption', scheme: 'Spread Option', desc: 'QB sprints to the edge with the RB trailing. Pitch when the defender commits.', routes: { WR1: BK, WR2: BK, WR3: BK, WR4: BK }, tags: ['edge', 'aggressive'] },
};
const SCHEME_PLAYS = {}; for (const [n, p] of Object.entries(PLAYS)) if (p.scheme) (SCHEME_PLAYS[p.scheme] = SCHEME_PLAYS[p.scheme] || []).push(n);

const v2 = { len: (x, y) => Math.hypot(x, y), dist: (a, b) => Math.hypot(a.x - b.x, a.y - b.y) };

/* =====================================================================
   LIVE GAME — state & setup
   ===================================================================== */
let G = null;
function liveRating(e, k) {
  let v = e.p.ratings[k];
  if (e.side === 'O') {
    const oc = G.oc;
    if (oc && oc.scheme === 'Ground & Pound' && (e.pos === 'OL' || e.pos === 'RB') && (k === 'BLK' || k === 'STR')) v += 4 * schemeMult(oc);
    if (oc && oc.scheme === 'Spread Option' && e.pos === 'QB' && k === 'SPD') v += 5 * schemeMult(oc);
  }
  if (e.p.traits.includes('Clutch') && G.clock < 30) {
    const mine = e.side === 'O' ? G.score.user : G.score.opp, theirs = e.side === 'O' ? G.score.opp : G.score.user;
    if (mine < theirs) v += 5;
  }
  v += MORALE.ratingAdj(e.p.morale == null ? MORALE.MID : e.p.morale);   // mood: about −3 to +2.5
  if (!G.h2h && ((e.side === 'D') !== !!G.def)) v += diffCfg().cpu;   // Suggestion #48: difficulty shifts the computer's players
  if (G.wxMods && G.wxMods[k]) { const mine = (e.side === 'O') !== !!G.def; v += WEATHER.ratingAdj(G.wx, k, (mine ? G.user : G.opp) === G.home); }   // Suggestion #64
  return clamp(v, 1, 110);
}
const GAME_LENGTHS = { short: 120, normal: 180, long: 240 };
// Suggestion #48: difficulty levels for live games (a setting on this phone, like game length).
//   cpu: rating points added to the computer's players on the field; react: extra time before the defense reacts
//   when you have the ball; sim: change in the opponent's touchdown chance on drives that are simmed.
//   lag: multiplier on how far corners trail receivers; blitz: extra blitz chance; spd: extra defender speed;
//   reach: how far away a defender still contests a catch (x1.5 yd); open: change to the catch chance when nobody is close
//   (all of these only when you have the ball)
const DIFFS = { easy: { label: 'Easy', cpu: -7, react: 0.06, sim: -0.03, lag: 1.1, blitz: -0.02, spd: -0.03, reach: 0.95, open: 0 }, normal: { label: 'Normal', cpu: 0, react: 0, sim: 0, lag: 1, blitz: 0, spd: 0 }, hard: { label: 'Hard', cpu: 5, react: -0.04, sim: 0.025, lag: 0.91, blitz: 0.02, spd: 0.025, reach: 1.08, open: -0.02 }, dynamic: { label: 'Dynamic', dyn: true } };
function diffKey() { try { const k = localStorage.getItem('cgl_diff'); return DIFFS[k] ? k : 'normal'; } catch (e) { return 'normal'; } }
// Dynamic difficulty: a level from 0 to 10 kept on this phone (3 plays like Normal, 5 like Hard, 10 is far beyond).
// It starts at 5, moves after every live game you play by the final margin, and inside a game it leans
// harder while you pull away and eases off when you fall well behind.
const DYN = { START: 5, MIN: 0, MAX: 10 };
function dynLevel() { try { const v = parseFloat(localStorage.getItem('cgl_dyn')); return isFinite(v) ? clamp(v, DYN.MIN, DYN.MAX) : DYN.START; } catch (e) { return DYN.START; } }
function dynSet(v) { v = Math.round(clamp(v, DYN.MIN, DYN.MAX) * 10) / 10; try { localStorage.setItem('cgl_dyn', String(v)); } catch (e) {} return v; }
function dynCfg(d) { const x = d - 3; return { label: 'Dynamic', cpu: x * 2.5, react: -x * 0.02, sim: x * 0.0125, lag: clamp(1 - 0.045 * x, 0.65, 1.15), blitz: x * 0.01, spd: x * 0.0125, reach: clamp(1 + 0.04 * x, 0.9, 1.3), open: Math.min(0, -0.01 * x), level: d }; }
function dynInGame() {   // the extra push from the current score (live games only)
  if (typeof G === 'undefined' || !G || !G.score || G.h2h) return 0;
  const m = G.score.user - G.score.opp;
  return m >= 21 ? 1.5 : m >= 14 ? 1 : m >= 8 ? 0.5 : m <= -14 ? -1 : m <= -8 ? -0.5 : 0;
}
function dynAfterGame(user, opp, plays) {   // returns [before, after] or null when the game doesn't count
  if (plays < 12) return null;   // mostly simmed: leave it alone
  const m = user - opp, before = dynLevel();
  const step = m >= 21 ? 1 : m >= 14 ? 0.7 : m >= 7 ? 0.45 : m > 0 ? 0.25 : m === 0 ? 0 : m > -7 ? -0.2 : m > -14 ? -0.4 : -0.7;
  return [before, dynSet(before + step)];
}
function diffCfg() {
  const c = DIFFS[(typeof G !== 'undefined' && G && G.diff) || diffKey()] || DIFFS.normal;
  return c.dyn ? dynCfg(clamp(dynLevel() + dynInGame(), DYN.MIN, DYN.MAX)) : c;
}
function gameLengthKey() { try { return localStorage.getItem('cgl_len') || 'normal'; } catch (e) { return 'normal'; } }
function gameHalfLen() { return GAME_LENGTHS[gameLengthKey()] || CONFIG.HALF_SECONDS; }
function startLiveGame(opts) {
  // opts: { game, exhibition, onEnd(result) }
  const g = opts.game;
  const user = S.teams[S.user], oppAbbr = g.home === S.user ? g.away : g.home, opp = S.teams[oppAbbr];
  const home = S.teams[g.home], away = S.teams[g.away];
  const white = awayInWhite(home);
  G = {
    opts, g, user, opp, home, away, isPlayoff: !!g.label, ot: 0,
    uni: { user: uniform(user, white && user === away), opp: uniform(opp, white && opp === away) },
    oc: S.coaches[user.oc], oppDc: S.coaches[opp.dc],
    uSt: starters(user), oSt: starters(opp), oppR: teamRatings(opp),
    score: { user: 0, opp: 0 }, half: 1, clock: gameHalfLen(), halfLen: gameHalfLen(), userTDs: 0,
    state: 'INTRO', stateT: 0, drive: null, ents: [], ball: null, carrier: null, ctrl: null,
    particles: [], banners: [], shake: 0, shakeAmp: 0, camY: 30, camX: 26.67, flash: [],
    stats: { passYds: 0, rushYds: 0, longest: 0, ints: 0, plays: 0, firstDowns: 0 },
    log: [], paused: false, firstReceiver: null,
  };
  // home field: the home crowd makes life a little easier for the home side (2-phone games stay neutral)
  G.homeEdge = opts.h2h ? 0 : g.home === S.user ? 1 : -1;
  G.diff = opts.h2h ? 'normal' : diffKey();
  G.oppR.defense += G.homeEdge > 0 ? -1.0 : G.homeEdge < 0 ? 1.5 : 0;
  G.wx = WEATHER.forGame(g); G.wxFx = WEATHER.fx(G.wx); G.wxMods = WEATHER.ratingMods(G.wx);
  G.firstReceiver = chance(0.5) ? 'user' : 'opp';
  G.reduced = matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  UI.showGame();
  if (G.wx.type !== 'clear' && G.wx.type !== 'cloudy' && G.wx.type !== 'dome') setTimeout(() => G && pushBanner(WEATHER.text(G.wx).toUpperCase(), '#0F172A', 1.6, true), 400);
  if (WEATHER.modsText(G.wx)) setTimeout(() => G && UI.toast && UI.toast(`${WEATHER.ICON[G.wx.type] || ''} ${WEATHER.LABEL[G.wx.type]} ${G.wx.temp}°: ratings drop this game (${G.home.abbr} half)`), 900);
  if (G.homeEdge && !opts.resume) setTimeout(() => G && pushBanner(G.homeEdge > 0 ? 'HOME CROWD IS ON YOUR SIDE' : 'HOSTILE CROWD ON THE ROAD', G.homeEdge > 0 ? '#15803D' : '#B45309', 1.3, true), G.wx.type !== 'clear' && G.wx.type !== 'cloudy' && G.wx.type !== 'dome' ? 2200 : 400);
  if (opts.resume) { setTimeout(() => resumeLive(opts.resume), 50); return; }
  if (opts.h2h) { setTimeout(() => H2H.begin(), 50); return; }
  setTimeout(() => { if (G.firstReceiver === 'user') startReturn('KO', null, 'You receive the opening kickoff.'); else runOppDrive(false, 'opp receives'); }, 50);
}
function newUserDrive(startY, note) {
  G.drive = { los: startY, firstLine: Math.min(startY + 10, 110), down: 1, startY, ballX: 26.67, plays: 0 };
  if (note) pushBanner(note, '#0F172A', 1.4, true);
  toPlaySelect();
}
/* ---------- Mid-game autosave: a snapshot at every play call and before every opponent drive ---------- */
function liveKey(g) { return [S.season, S.phase, g.week, g.home, g.away].join('|'); }
function saveLive(kind) {
  if (!S || S.exhibition || !G || G.opts.exhibition) return;
  const c = x => JSON.parse(JSON.stringify(x || {}));
  S.liveGame = { key: liveKey(G.g), kind, short: !!G.pendingShort, score: c(G.score), half: G.half, clock: G.clock, halfLen: G.halfLen, userTDs: G.userTDs,
    ot: G.ot, otStage: G.otStage || null, firstReceiver: G.firstReceiver, drive: G.drive ? c(G.drive) : null, stats: c(G.stats), catStats: c(G.catStats),
    playLog: c(G.playLog), lastPlays: (G.lastPlays || []).slice(), snap: UI._snap || null, oppStart: G.oppStart || null, savedAt: Date.now() };
  UI.autosave();
}
function resumeLive(L) {
  Object.assign(G, { score: L.score, half: L.half, clock: L.clock, halfLen: L.halfLen || G.halfLen, userTDs: L.userTDs, ot: L.ot, otStage: L.otStage,
    firstReceiver: L.firstReceiver, stats: L.stats, catStats: L.catStats, playLog: L.playLog, lastPlays: L.lastPlays });
  if (L.kind === 'def' || !L.drive) { G.oppStart = L.oppStart || null; runOppDrive(L.short); return; }
  G.drive = L.drive; pushBanner('GAME RESUMED', '#0F172A', 1.2, true); toPlaySelect();
}
function toPlaySelect() { G.state = 'PLAY_SELECT'; G.stateT = 0; G.play = null; setupFormation(null); G.suggestion = suggestPlay(); UI.gamePlaySelect(); saveLive('play'); if (G.h2h) H2H.onPlaySelect(); }
function availablePlays() { return Object.keys(PLAYS).filter(n => !PLAYS[n].scheme || (G.oc && G.oc.scheme === PLAYS[n].scheme)); }
function mkEnt(p, side, role, x, y) {
  const pos = p.pos === role.replace(/\d/g, '') ? p.pos : role.replace(/\d/g, '');
  return { p, side, role, pos, x, y, vx: 0, vy: 0, fx: 0, fy: side === 'D' ? -1 : 1, route: null, wi: 0, contact: 0, stumble: 0, jukeT: 0, juked: 0, lastPos: { x, y } };
}
function entSpeed(e) {
  const b = LIVE.BASE[e.pos] || LIVE.BASE.WR;
  let s = b[0] * (0.82 + 0.30 * liveRating(e, 'SPD') / 99);
  if (e.p.traits.includes('Speedster')) s *= 1.04;
  if (e.burst > 0) s *= 1.07;
  if (e.side === 'O' && G.oc && G.oc.scheme === 'Air Raid' && e === G.carrier && G.play && G.play.cat === 'RUN') s *= 0.97;
  if (e.side === 'D' && G.diffSpeed) s *= G.diffSpeed;
  if (G.wxFx) s *= G.wxFx.spd;
  return s;
}
function entAccel(e) { const b = LIVE.BASE[e.pos] || LIVE.BASE.WR; return b[1] * (0.75 + 0.40 * liveRating(e, 'ACC') / 99) * (G.wxFx ? G.wxFx.acc : 1); }
const SIDE = { WR1: -1, WR2: 1, WR3: 1, WR4: -1 };   // WR4 = the tight end (Suggestion #70), inline on the left
function setupFormation(playName) {
  const d = G.drive, bx = d.ballX, los = d.los, ents = [];
  G.motion = null;
  const u = G.uSt, o = G.oSt;
  const fx = x => clamp(bx + x, 2, LIVE.FIELD_W - 2);
  // Suggestion #49: a play from your designer can set where the receivers and the RB line up
  const P = playName && PLAYS[playName], F = Object.assign({}, LIVE.FORMATION, P && P.spots ? P.spots : {});
  ents.push(mkEnt(u.QB[0], 'O', 'QB', fx(F.QB[0]), los + F.QB[1]));
  ents.push(mkEnt(u.RB[0], 'O', 'RB', fx(F.RB[0]), los + F.RB[1]));
  ents.push(mkEnt(u.OL[0], 'O', 'OL1', fx(F.OL1[0]), los + F.OL1[1]));
  ents.push(mkEnt(u.OL[1] || u.OL[0], 'O', 'OL2', fx(F.OL2[0]), los + F.OL2[1]));
  ents.push(mkEnt(u.WR[0], 'O', 'WR1', fx(F.WR1[0]), los + F.WR1[1]));
  ents.push(mkEnt(u.WR[1] || u.WR[0], 'O', 'WR2', fx(F.WR2[0]), los + F.WR2[1]));
  ents.push(mkEnt(u.WR[2] || u.WR[0], 'O', 'WR3', fx(F.WR3[0]), los + F.WR3[1]));
  ents.push(mkEnt(u.WR[3] || u.WR[2] || u.WR[0], 'O', 'WR4', fx(F.WR4[0]), los + F.WR4[1]));
  const wr1 = ents[4], wr2 = ents[5];
  const cush = cbCushion();
  ents.push(mkEnt(o.DL[0], 'D', 'DL1', fx(-1.5), los + 1));
  ents.push(mkEnt(o.DL[1] || o.DL[0], 'D', 'DL2', fx(1.5), los + 1));
  const lbD = G.stacked ? 3.2 : 5;
  ents.push(mkEnt(o.LB[0], 'D', 'LB1', fx(-4), los + lbD));
  ents.push(mkEnt(o.LB[1] || o.LB[0], 'D', 'LB2', fx(4), los + lbD));
  ents.push(mkEnt(o.CB[0], 'D', 'CB1', wr1.x, los + 6 - (1.5 - cush) * 2));
  ents.push(mkEnt(o.CB[1] || o.CB[0], 'D', 'CB2', wr2.x, los + 6 - (1.5 - cush) * 2));
  ents.push(mkEnt(o.S[0], 'D', 'S1', fx(0), los + (G.stacked ? 9 : 14)));
  ents.push(mkEnt(o.S[1] || o.S[0], 'D', 'S2', fx(-6), los + (G.stacked ? 5 : 9)));   // Suggestion #70: strong safety over the tight end
  for (const e of ents) e.id = e.role;
  G.ents = ents;
  G.ball = { state: 'held', holder: ents[0], x: bx, y: los, h: 0 };
  G.carrier = ents[0]; G.ctrl = ents[0];
  G.wide = bx < 26.67 ? 1 : -1;
  G.hole = bx;
  if (!playName) return;
  const play = PLAYS[playName]; G.play = Object.assign({ name: playName }, play);
  const R = play.run || {};
  if (R.hole != null) G.hole = clamp(bx + G.wide * R.hole, 4, LIVE.FIELD_W - 4);
  if (R.absHole != null) G.hole = clamp(bx + R.absHole, 4, LIVE.FIELD_W - 4);
  if (play.type === 'jet') G.hole = clamp(bx - 12, 4, LIVE.FIELD_W - 4);
  if (play.type === 'pitchOption') G.hole = clamp(bx + G.wide * 10, 4, LIVE.FIELD_W - 4);
  for (const e of ents) {
    if (e.side !== 'O' || e.role === 'QB' || e.pos === 'OL') continue;
    let spec = play.routes[e.role];
    if (spec === undefined && e.role === 'WR4') spec = 'block';   // plays drawn before the tight end existed: he blocks
    const side = e.role === 'RB' ? G.wide : SIDE[e.role];
    if (spec === 'block') { e.blocker = true; continue; }
    if (spec) e.route = fitRoute(spec.map(([dx, dy]) => ({ x: clamp(play.abs ? e.x + dx : e.x - side * dx, 1, LIVE.FIELD_W - 1), y: e.y + dy })), e);
  }
  if (play.type === 'jet') { const w3 = ents[6]; w3.route = [{ x: clamp(bx - 13, 2, LIVE.FIELD_W - 2), y: los - 1.5 }, { x: clamp(bx - 15, 2, LIVE.FIELD_W - 2), y: los + 8 }]; }
  // formation slide-in
  for (const e of ents) { e.tx = e.x; e.ty = e.y; e.x = bx + (e.x - bx) * 0.2; e.y = los + (e.side === 'O' ? -8 : 8); }
}
// keep a route inside the field: anything past the back of the end zone is pulled in,
// so go routes stop at the end line and corners/fades flatten out along it
const BACK_LINE = 118.5;
// pass-defense tuning (deep balls)
const TUNE_OFF = { airReact: [0.15, 0.25], reach: 4, airMul: 1.03, lag: true, distPen: 0.006, deepPc: 0.88, read: 0.6, flow: 1 };   // you have the ball
const TUNE_DEF = { airReact: [0, 0], reach: 99, airMul: 1.15, lag: false, distPen: 0.012, deepPc: 0.95, read: 0, flow: 0 };      // the AI has the ball
// read: defenders react to the runner's cuts a beat late (Suggestion #44). flow: only the men near the ball attack him,
// the rest flow to the play on an angle instead of all bee-lining at him.
const TUNE = Object.assign({}, TUNE_OFF);
function fitRoute(pts, e) {
  const out = [];
  for (const p of pts) {
    const q = { x: clamp(p.x, 1, LIVE.FIELD_W - 1), y: Math.min(p.y, BACK_LINE) };
    const last = out[out.length - 1] || { x: e.x, y: e.y };
    if (Math.hypot(q.x - last.x, q.y - last.y) > 0.4) out.push(q);
  }
  return out.length ? out : [{ x: e.x, y: Math.min(e.y + 3, BACK_LINE) }];
}
function cbCushion() {
  const diff = clamp((G.oppR.defense - 60) / 30, 0, 1);
  let c = 1.5 - 0.7 * diff;
  if (G.oppDc && G.oppDc.scheme === 'Man Press') c -= 0.5 * schemeMult(G.oppDc);
  return Math.max(0.3, c);
}
function choosePlay(name) {
  if (!availablePlays().includes(name)) return;
  if (G.h2h && !H2H.defReady(name)) return;
  AUDIO.init(); AUDIO.click();
  const hist = G.lastPlays || [];
  const runsLately = hist.slice(0, 4).filter(n => isRunCall(n)).length;
  G.stacked = runsLately >= 3;                 // they load the box after a run-heavy stretch
  G.keyed = hist[0] === name;                  // same call twice in a row: they're waiting for it
  G.lastPlays = [name].concat(hist).slice(0, 6);
  setupFormation(name);
  if (G.stacked) pushBanner('THEY\'RE STACKING THE BOX', '#B45309', 0.9, true);
  else if (G.keyed) pushBanner('THEY SAW THAT ONE COMING', '#B45309', 0.9, true);
  G.state = 'PRE_SNAP'; G.stateT = 0; AUDIO.crowdStart(); setTimeout(() => { if (G && G.state === 'PRE_SNAP') AUDIO.setCall(); }, 450);
  UI.gamePreSnap();
}
function isRunCall(n) { const p = PLAYS[n]; return !!p && p.type !== 'pass'; }
function isRunBlock() { const p = G.play; return p.type !== 'pass' && !(p.run && p.run.draw && !G.handed); }
function snap() {
  if (G.state === 'KICK_AIM') return kickTap();
  if (G.state !== 'PRE_SNAP') return;
  if (G.motion && !G.motion.done) return;      // a man is in motion: the ball is snapped when he gets there
  if (G.def && !G.motion && !DEF.snapReady()) return;     // on defense the offense snaps a beat after you tap, so you can get set
  for (const e of G.ents) if (e.tx != null) { e.x = e.tx; e.y = e.ty; e.tx = null; }
  // Suggestion #43: on a jet sweep the slot goes in motion first, and the ball is snapped as he crosses in front of the QB
  if (G.play && G.play.type === 'jet' && !G.motion) { const w3 = ent('WR3'); if (w3) { G.motion = { who: w3, t: 0, done: false }; AUDIO.click(); if (!G.def) { $('#snapBtn').hidden = true; UI.hint('Motion…'); } return; } }
  AUDIO.snap(); vibrate(12);
  const play = G.play, diff = clamp((G.oppR.defense - 60) / 30, 0, 1);
  G.react = 0.30 - 0.18 * diff - (G.oppDc && G.oppDc.rating >= 80 ? 0.04 : 0) - (G.stacked ? 0.06 : 0) - (G.keyed ? 0.07 : 0);
  G.diffSpeed = 1 + 0.08 * diff;
  const dc = !G.h2h && !G.def ? diffCfg() : null;
  if (dc) { G.react = Math.max(0.06, G.react + dc.react); G.diffSpeed *= 1 + (dc.spd || 0); }
  let blitz = (dc ? dc.blitz || 0 : 0) + 0.10 + 0.25 * diff + (G.stacked ? 0.12 : 0) + (G.oppDc && G.oppDc.scheme === 'Blitz Heavy' ? 0.20 * schemeMult(G.oppDc) : 0);
  G.blitzers = new Set(); for (const r of ['LB1', 'LB2']) if (chance(blitz * 0.6)) G.blitzers.add(r);
  const passLike = play.type === 'pass' || (play.run && (play.run.draw || play.run.qbdraw));
  for (const e of G.ents) {
    if (e.pos === 'DL') {
      const ol = G.ents.filter(x => x.pos === 'OL');
      let block = play.screen ? 0.8 : passLike ? 3.0 : 1.9;
      const blk = Math.max(...ol.map(o => liveRating(o, 'BLK'))), prs = liveRating(e, 'PRS');
      block = clamp(block * (0.6 + 0.8 * (blk - prs + 50) / 100), 0.4, 4.0);
      if (ol.some(o => o.p.traits.includes('Brick Wall'))) block += 0.5;
      e.blockLeft = block;
    }
  }
  if (isRunBlock()) {
    const hp = { x: G.hole, y: G.drive.los + 1 };
    const fronts = G.ents.filter(d => d.side === 'D' && (d.pos === 'DL' || d.pos === 'LB')).sort((a, b) => v2.dist(a, hp) - v2.dist(b, hp));
    const ols = G.ents.filter(o => o.pos === 'OL').sort((a, b) => Math.abs(a.x - G.hole) - Math.abs(b.x - G.hole));
    ols.forEach((o, i) => o.blockTgt = fronts[i] ? fronts[i].role : null);
    for (const w of G.ents) if (w.side === 'O' && w.blocker && w.pos !== 'OL') { const d = nearestD(w, x => x.pos === 'CB' || x.pos === 'S' || (x.pos === 'LB' && !ols.some(o => o.blockTgt === x.role))); w.blockTgt = d ? d.role : null; }
  } else for (const e of G.ents) e.blockTgt = null;
  if (play.type === 'jet' && !(G.motion && G.motion.done)) { const w3 = ent('WR3'); w3.x = G.drive.ballX + 4; w3.y = G.drive.los - 2.2; w3.vx = -entSpeed(w3) * 0.9; }
  G.motion = null;
  G.t = 0; G.thrown = false; G.handed = false; G.optionDone = false; G.qbRunner = false; G.optionPitchOpen = true;
  G.canPass = play.type === 'pass';
  G.jukesMax = 3; G.jukesUsed = 0; G.jukeCd = 0;
  G.catchSpot = null; G.phase = 'pre'; G.fp = null;
  G.cov = { CB1: 'WR1', CB2: 'WR2', LB2: 'WR3', S2: 'WR4' }; G.swapT = -9; G.picks = []; G.pickT = {}; G.flag = null; G.penalty = null; G.penChoice = null; G.penNote = null;
  for (const e of G.ents) { e.turned = false; e.recover = 0; e.dpiT = 0; e.dpiRolled = false; e.detourS = 0; }
  for (const e of G.ents) if (e.pos === 'CB') {   // how far behind he ends up when a receiver runs by him
    const wr = ent(e.role === 'CB1' ? 'WR1' : 'WR2'), spdGap = wr ? (wr.p.ratings.SPD - e.p.ratings.SPD) : 0;
    e.lag = clamp((rf(0.2, 1.5) + (1 - liveRating(e, 'COV') / 99) * 1.0 + spdGap * 0.05) * (dc ? dc.lag || 1 : 1), 0.2, 2.4);
  }
  if (play.type === 'qbrun' && play.run.sneak) { G.qbRunner = true; G.phase = 'run'; }
  Object.assign(TUNE, G.def ? TUNE_DEF : TUNE_OFF);
  G.aiQbT = 0; for (const e of G.ents) { e.diveT = 0; e.hitStick = false; e.rblock = null; e.seen = null; }
  if (G.def) DEF.onSnap();
  G.stats.plays++; G.drive.plays++;
  G.state = 'LIVE'; G.stateT = 0;
  UI.gameLive();
}
function ent(role) { return G.ents.find(e => e.role === role); }
// jet motion: the slot runs flat across the formation, then the ball is snapped with him at full speed
function motionStep(dt) {
  const M = G.motion, w = M.who, d = G.drive; M.t += dt;
  const spd = entSpeed(w), tvx = -spd * 0.9, ty = d.los - 2.2;
  accelTo(w, tvx, (ty - w.y) * 3, dt * 2);
  w.x += w.vx * dt; w.y += w.vy * dt;
  const sp = Math.hypot(w.vx, w.vy); if (sp > 0.5) { w.fx = w.vx / sp; w.fy = w.vy / sp; }
  if (w.x <= d.ballX + 4 || M.t > 3) { M.done = true; w.vx = Math.min(w.vx, -spd * 0.85); snap(); }
}

/* =====================================================================
   LIVE GAME — simulation step
   ===================================================================== */
const INPUT = { jx: 0, jy: 0, active: false, id: null, ox: 0, oy: 0, kx: 0, ky: 0, keys: {} };
function steer(e, tx, ty, speedMul = 1, dt) {
  let dx = tx - e.x, dy = ty - e.y; const d = Math.hypot(dx, dy);
  let max = entSpeed(e) * speedMul;
  if (d < 0.3) { dx = 0; dy = 0; } else { const arrive = Math.min(1, d / 1.5); dx = dx / d * max * arrive; dy = dy / d * max * arrive; }
  accelTo(e, dx, dy, dt);
}
// route around an opponent in your lane (linemen excluded) instead of running into him
function detour(e, tx, ty, ignore) {
  let dx = tx - e.x, dy = ty - e.y; const L = Math.hypot(dx, dy); if (L < 0.5) return [tx, ty];
  dx /= L; dy /= L; const px = -dy, py = dx;
  let best = null, ba = 1e9;
  for (const o of G.ents) {
    if (o === e || o === ignore || o.side === e.side || o.pos === 'OL' || o.pos === 'DL') continue;
    const rx = o.x - e.x, ry = o.y - e.y, along = rx * dx + ry * dy;
    if (along <= 0.2 || along > Math.min(L + 0.6, 3.2)) continue;
    const lat = rx * px + ry * py; if (Math.abs(lat) > 1.6) continue;
    if (along < ba) { ba = along; best = [o, lat]; }
  }
  if (!best) return [tx, ty];
  const [o, lat] = best, s = lat > 0.15 ? -1 : lat < -0.15 ? 1 : (e.detourS || (e.detourS = e.x < 26.67 ? -1 : 1));
  return [o.x + px * s * 2.0 + dx * 0.9, o.y + py * s * 2.0 + dy * 0.9];
}
function steerAround(e, tx, ty, mul, dt, ignore) { const [x, y] = detour(e, tx, ty, ignore); steer(e, x, y, mul, dt); }
// the player you control cuts and stops faster than the AI, more so when reversing direction (and for agile players)
function ctrlAccelTo(e, tvx, tvy, dt) {
  // the player you control changes direction instantly (like a real cut), keeping most of his speed;
  // sharper cuts cost more speed, less for agile players. Then he accelerates toward full speed.
  const sp = Math.hypot(e.vx, e.vy), ts = Math.hypot(tvx, tvy);
  if (ts > 0.5 && sp > 0.3 && !(e.jukeT > 0) && !(e.diveT > 0)) {
    const cos = (e.vx * tvx + e.vy * tvy) / (sp * ts), agi = liveRating(e, 'AGI') / 99;
    const keep = 1 - (1 - cos) / 2 * (0.55 - 0.3 * agi);          // straight: 100%, reverse: 45-75%
    const ns = Math.min(sp * keep, ts);
    e.vx = tvx / ts * ns; e.vy = tvy / ts * ns;
  }
  accelTo(e, tvx, tvy, dt * (ts > 0.5 ? 1.35 : 2.2));            // let go of the stick: quick stop
}
function accelTo(e, tvx, tvy, dt) {
  const a = entAccel(e) * dt; let ax = tvx - e.vx, ay = tvy - e.vy; const l = Math.hypot(ax, ay);
  if (l > a) { ax = ax / l * a; ay = ay / l * a; }
  e.vx += ax; e.vy += ay;
}
// Is the controlled player a runner (auto-runs upfield when you let go of the stick)?
function isRunner(e) {
  if (e !== G.carrier) return false;
  if (e.role !== 'QB') return true;
  return G.qbRunner || e.y > G.drive.los + 0.5;
}
// Auto-run: upfield, drifting away from defenders in front and toward the hole on run plays.
function autoRunDir(e) {
  const edge = (G.play.run && G.play.run.pitch) || G.play.type === 'jet' || G.play.type === 'pitchOption';
  const preLos = e.y < G.drive.los + (edge ? 2.5 : 1.5) && G.play.cat !== 'SHORT' && G.play.cat !== 'DEEP' && Math.abs(e.x - G.hole) > (edge ? 1.5 : 0);
  let best = [0, 1], bs = -1e9;
  for (let a = -75; a <= 75; a += 15) {
    const r = a * Math.PI / 180, dx = Math.sin(r), dy = Math.cos(r);
    let sc = dy * 2.2;
    for (const [k, w] of [[1.5, 1.6], [3, 1.1], [5, 0.7]]) {
      const px = e.x + dx * k, py = e.y + dy * k;
      if (px < 1 || px > LIVE.FIELD_W - 1) sc -= 3;
      for (const d of G.ents) {
        if (d.side !== 'D') continue;
        const engaged = (d.blockLeft > 0 || d.rblock > 0) && G.ents.some(o => o.side === 'O' && o !== e && o.role !== 'QB' && v2.dist(o, d) < 1.8);
        const dist = Math.hypot(d.x - px, d.y - py);
        if (dist < 3) sc -= (3 - dist) * w * (engaged ? 0.4 : 1);
      }
    }
    if (preLos) sc -= Math.abs(e.x + dx * 3 - G.hole) * (edge ? 0.7 : 0.22);
    if (sc > bs) { bs = sc; best = [dx, dy]; }
  }
  const p = e.arDir || best; let x = p[0] * 0.75 + best[0] * 0.25, y = p[1] * 0.75 + best[1] * 0.25; const l = Math.hypot(x, y) || 1;
  e.arDir = [x / l, y / l];
  return e.arDir;
}
// What the QB does on his own (when you aren't steering him)
function qbScript(qb) {
  const p = G.play, R = p.run || {}, los = G.drive.los, bx = G.drive.ballX;
  if (p.type === 'pitchOption') { if (G.t > 1.6) { G.qbRunner = true; return null; } return [qb.x + G.wide * 6, los - 1]; }
  if (R.qbdraw) { if (G.t > 0.45) { G.qbRunner = true; G.phase = 'run'; return null; } return [bx, los - 3.2]; }
  if (R.draw && !G.handed) return [bx, los - 5.5];
  if (p.type === 'option' && !G.optionDone) return [qb.x, qb.y];
  if (p.type === 'pass') {
    if (p.pa && G.t < 0.45) return [bx + G.wide * 0.8, los - 4.8];
    if (p.boot && G.t < 1.7) return [clamp(bx + 9, 3, LIVE.FIELD_W - 3), los - 5];
    if (G.t < 0.7) return [bx, los - 6.5];
  }
  return [qb.x, qb.y];
}
function stepLive(dt) {
  G.t += dt; if (!G.drive.conv) G.clock = Math.max(0, G.clock - dt);
  const qb = ent('QB'), los = G.drive.los, play = G.play, R = play.run || {};
  if (G.jukeCd > 0) G.jukeCd -= dt;
  // handoffs, pitches and options
  if (!G.handed && G.ball.state === 'held' && G.ball.holder === qb) {
    if (play.type === 'run' && G.t >= R.handT) { if (R.pitch) pitchTo(ent('RB')); else handoff(ent('RB')); }
    if (play.type === 'jet' && G.t >= R.handT) handoff(ent('WR3'));
    if (play.type === 'option' && G.t >= LIVE.OPTION_T && !G.optionDone) { G.optionDone = true; G.qbRunner = true; G.phase = 'run'; ent('RB').blocker = true; UI.gameActions(); }
  }
  // QB crossing LOS ends passing
  if (G.carrier === qb && G.ball.state === 'held' && qb.y > los + 0.5 && !G.thrown) { if (G.canPass) { G.canPass = false; UI.gameActions(); } G.phase = 'run'; }
  if (play.type === 'pitchOption' && !G.handed && qb.y > los + 1.5 && G.optionPitchOpen) { G.optionPitchOpen = false; ent('RB').blocker = true; G.qbRunner = true; UI.gameActions(); }
  if (play.type === 'pass') coverageTick(dt, los);
  const rc = G.h2h ? H2H.rctl() : null;   // multiplayer: the defender your friend steers from their phone
  // --- movement
  for (const e of G.ents) {
    if (e.stumble > 0) e.stumble -= dt;
    if (e.jukeT > 0) e.jukeT -= dt;
    moveTick(e, dt);
    if (e.burst > 0) e.burst -= dt;
    let mul = e.stumble > 0 ? 0.6 : 1;
    if (e === G.ctrl && G.def) { DEF.ctrlStep(e, dt, mul, qb, los); continue; }
    if (e === rc) { DEF.ctrlStep(e, dt, mul, qb, los, H2H.rinput()); continue; }
    if (e === G.ctrl) {
      let jx = INPUT.jx + INPUT.kx, jy = INPUT.jy + INPUT.ky; let l = Math.hypot(jx, jy); if (l > 1) { jx /= l; jy /= l; l = 1; }
      const manual = l > 0.15;
      let spd = entSpeed(e) * mul * (e.jukeT > 0 ? 1.25 : 1) * moveSpd(e);
      if (e === G.carrier && G.ents.some(d => d.side === 'D' && v2.dist(d, e) < 2)) spd *= 0.92;
      if (!manual && isRunner(e)) { [jx, jy] = autoRunDir(e); }
      else if (!manual && e.role === 'QB') { const tg = qbScript(e); if (tg) { steer(e, tg[0], tg[1], mul, dt); continue; } [jx, jy] = autoRunDir(e); }
      if (jukeHold(e, dt)) continue;
      if (e.jukeT > 0 && !manual) { jx = jx * 0.5 + e.fx * 0.5; jy = jy * 0.5 + e.fy * 0.5; const k = Math.hypot(jx, jy) || 1; jx /= k; jy /= k; }
      ctrlAccelTo(e, jx * spd, jy * spd, dt * (e.jukeT > 0 ? 2 : 1));
      continue;
    }
    if (e.side === 'O') offenseAI(e, dt, mul, qb, los);
    else defenseAI(e, dt, mul, qb, los);
  }
  // integrate
  for (const e of G.ents) {
    e.lastPos = { x: e.x, y: e.y };
    e.x += e.vx * dt; e.y += e.vy * dt;
    if (e !== G.carrier && e.y > 119.6) { e.y = 119.6; if (e.vy > 0) e.vy = 0; }   // nobody runs off the back of the end zone
    if (e.y < 0.4) { e.y = 0.4; if (e.vy < 0) e.vy = 0; }                         // ...either end zone (Suggestion #39)
    const sp = Math.hypot(e.vx, e.vy); if (sp > 0.5) { e.fx = e.vx / sp; e.fy = e.vy / sp; }
    if (e.side === 'D') e.x = clamp(e.x, 0.5, LIVE.FIELD_W - 0.5);
    if (e.side === 'O' && e !== G.carrier) e.x = clamp(e.x, 0.5, LIVE.FIELD_W - 0.5);
  }
  // soft separation (not between carrier and defenders: that is the tackle)
  for (let i = 0; i < G.ents.length; i++) for (let j = i + 1; j < G.ents.length; j++) {
    const a = G.ents[i], b = G.ents[j]; if ((a === G.carrier && b.side === 'D') || (b === G.carrier && a.side === 'D')) continue;
    if (a.side !== b.side) { const d = a.side === 'D' ? a : b; if (G.phase === 'run' && (d.pos === 'DL' ? d.blockLeft <= 0 : (d.rblock != null && d.rblock <= 0))) continue; }
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = LIVE.R * 2;
    if (d > 0 && d < min) {
      let wa = 0.5;
      if (a === G.carrier) wa = 0.8; else if (b === G.carrier) wa = 0.2;
      else if (a.side !== b.side) { const dd = a.side === 'D' ? a : b; const drive = isRunBlock() && (dd.blockLeft > 0 || dd.rblock > 0); const dm = drive ? 0.7 : 0.3; wa = a.side === 'D' ? dm : 1 - dm; }
      const ov = min - d, nx = dx / d, ny = dy / d; a.x -= nx * ov * wa; a.y -= ny * ov * wa; b.x += nx * ov * (1 - wa); b.y += ny * ov * (1 - wa);
    }
  }
  for (const e of G.ents) { if (e.y < 0.4) e.y = 0.4; e.rvx = (e.x - e.lastPos.x) / dt; e.rvy = (e.y - e.lastPos.y) / dt; }
  // ball
  if (G.ball.state === 'held') { G.ball.x = G.ball.holder.x; G.ball.y = G.ball.holder.y; G.ball.h = 0; }
  else if (G.ball.state === 'air') {
    const Bl = G.ball; Bl.t += dt; const k = Math.min(1, Bl.t / Bl.dur);
    if (Bl.pitch) { Bl.tx = Bl.target.x; Bl.ty = Bl.target.y; }
    Bl.x = Bl.fx + (Bl.tx - Bl.fx) * k; Bl.y = Bl.fy + (Bl.ty - Bl.fy) * k; Bl.h = 4 * Bl.arc * k * (1 - k); Bl.spin += dt * 12;
    if (k >= 1) { if (Bl.pitch) catchPitch(); else resolvePass(); }
  }
  if (G.state !== 'LIVE') return;
  const c = G.carrier;
  if (G.ball.state === 'held' && c) {
    if (c.y >= 110 && c.x >= 0 && c.x <= LIVE.FIELD_W) return endPlay('td', 110);
    if (c.x < 0 || c.x > LIVE.FIELD_W) return endPlay('oob', c.y);
    tackleCheck(c);
  }
}
function nearestD(p, filter) { let best = null, bd = 1e9; for (const d of G.ents) if (d.side === 'D' && (!filter || filter(d))) { const k = v2.dist(d, p); if (k < bd) { bd = k; best = d; } } return best; }
function offenseAI(e, dt, mul, qb, los) {
  const play = G.play, c = G.carrier, R = play.run || {};
  // linemen (and the RB when he's a pass blocker)
  if (e.pos === 'OL' || ((e.role === 'RB' || e.role === 'WR4') && e.blocker && G.phase === 'pre' && play.type === 'pass')) {
    if (play.screen && G.t > 0.9 && e.pos === 'OL') {
      const rb = ent('RB'), lead = c && c.side === 'O' ? c : rb, d = nearestD(lead);
      if (d) { steer(e, d.x + (lead.x - d.x) * 0.3, d.y + (lead.y - d.y) * 0.3, mul, dt); return; }
    }
    if (isRunBlock()) {
      if (R.pull && G.t < 0.35 && e.pos === 'OL') { steer(e, G.hole + (e.role === 'OL1' ? -1 : 1), los - 0.3, mul, dt); return; }
      const tgt = (e.blockTgt && ent(e.blockTgt)) || nearestD(e, d => d.pos === 'DL' || G.blitzers.has(d.role) || (d.pos === 'LB' && v2.dist(d, e) < 7));
      if (tgt) { const out = tgt.x < G.hole ? 1.2 : -1.2; steer(e, tgt.x + out, tgt.y - 0.2, mul, dt); } else steer(e, e.x, e.y + 3, mul, dt);
      return;
    }
    const tgt = nearestD(e, d => d.pos === 'DL' || G.blitzers.has(d.role));
    const prot = c && c.side === 'O' ? c : qb;
    if (tgt) { steer(e, tgt.x + (prot.x - tgt.x) * 0.3, tgt.y + (prot.y - tgt.y) * 0.3, mul, dt); return; }
    steer(e, e.x, e.y, mul, dt); return;
  }
  if (G.def && e.role === 'QB' && G.ball.holder === e) { DEF.aiQB(e, dt, mul, los); return; }
  if (e === c) { const [jx, jy] = autoRunDir(e); accelTo(e, jx * entSpeed(e) * mul, jy * entSpeed(e) * mul, dt); return; }
  if (e.role === 'QB') {
    if (G.handed) steer(e, G.drive.ballX - G.wide * 4, e.y - 1, mul, dt);
    else if (play.pa && G.t < 0.5) steer(e, G.drive.ballX + G.wide * 0.8, los - 4.8, mul, dt);
    else steer(e, e.x, e.y, mul, dt);
    return;
  }
  // running back before the handoff
  if (e.role === 'RB' && !G.handed && G.ball.holder === qb) {
    if (play.type === 'run') {
      if (R.counter && G.t < 0.3) { steer(e, G.drive.ballX - G.wide * 3, qb.y - 0.5, mul, dt); return; }
      if (R.pitch) { steer(e, G.hole, los - 3, mul, dt); return; }
      if (R.draw) { steer(e, qb.x + 1, qb.y + 0.5, mul * 0.5, dt); return; }
      steer(e, qb.x + (G.hole - qb.x) * 0.5, los - 1, mul * 0.85, dt); return;
    }
    if (play.type === 'option' && !G.optionDone) { steer(e, qb.x + G.wide * 1.5, los - 1, mul * 0.8, dt); return; }
    if (play.type === 'pitchOption') { steer(e, qb.x + G.wide * 4, qb.y - 1.5, mul, dt); return; }
    if (play.pa && G.t < 0.5) { steer(e, G.drive.ballX + G.wide * 1, los - 4, mul, dt); return; }
  }
  // blockers: run plays, and everyone else once the ball is caught/handed off
  if (e.blocker || (G.phase === 'run' && c && c.side === 'O' && e !== c && e.role !== 'QB')) {
    const lead = c && c.side === 'O' && c.role !== 'QB' || G.qbRunner ? c : null;
    let d = e.blockTgt && G.t < 2.5 ? ent(e.blockTgt) : null;
    if (!d && lead) { d = nearestD(e, x => v2.dist(x, lead) < 14 && x.y > lead.y - 3); }
    if (!d) d = nearestD(e, x => x.pos === 'CB' || x.pos === 'S' || x.pos === 'LB');
    if (d) { const ref = lead || { x: G.hole, y: los }; steer(e, d.x + (ref.x - d.x) * 0.25, d.y + (ref.y - d.y) * 0.25, mul, dt); return; }
  }
  // the intended receiver adjusts to the ball in the air
  if (G.ball.state === 'air' && !G.ball.pitch && G.ball.target === e) { steer(e, G.ball.tx, G.ball.ty, mul * 1.1, dt); return; }
  if (e.route) {
    if (e.wi < e.route.length) {
      const w = e.route[e.wi]; steerAround(e, w.x, w.y, mul * 1.2, dt, null);
      if (Math.hypot(w.x - e.x, w.y - e.y) < 0.6) e.wi++;
    } else {
      const n = e.route.length, a = n > 1 ? e.route[n - 2] : { x: e.x, y: e.y - 1 }, b = e.route[n - 1];
      let dx = b.x - a.x, dy = b.y - a.y; const l = Math.hypot(dx, dy) || 1;
      if ((dy < 0 && l < 2) || G.play.screen || l < 3.2) { steer(e, b.x, b.y, mul, dt); return; }   // hitch/curl/screen: settle
      let gx = e.x + dx / l * 5, gy = e.y + dy / l * 5;
      if (gy > BACK_LINE) gy = BACK_LINE;                                // at the end line: drift along it, then sit
      gx = clamp(gx, 1, LIVE.FIELD_W - 1);
      if (Math.hypot(gx - e.x, gy - e.y) < 1.2) { steer(e, e.x, Math.min(e.y, BACK_LINE), mul * 0.6, dt); return; }
      steerAround(e, gx, gy, mul, dt, null);
    }
    return;
  }
  steer(e, e.x, e.y, mul, dt);
}
function defenseAI(e, dt, mul, qb, los) {
  if (G.t < G.react + (e.role === 'S2' ? 0.6 : 0)) { e.vx *= 0.9; e.vy *= 0.9; return; }   // the strong safety reads before he moves (keeps 8-on-8 scoring level with 7-on-7)
  const c = G.carrier, Bl = G.ball, play = G.play;
  // blocked?
  if (e.pos === 'DL' && e.blockLeft > 0 && (G.phase === 'pre' || isRunBlock())) {
    const blocker = G.ents.find(o => o.side === 'O' && (o.pos === 'OL' || ((o.role === 'RB' || o.role === 'WR4') && o.blocker)) && v2.dist(o, e) < 1.8);
    if (blocker) { e.blockLeft -= dt; mul *= e.p.traits.includes('Edge Demon') ? 0.6 : isRunBlock() ? 0.35 : 0.25; }
  }
  if (e.pos === 'DL' && G.phase === 'run' && play.type === 'pass') e.blockLeft = Math.min(e.blockLeft, 0.4);
  if (e.pos !== 'DL' && (isRunBlock() || G.phase === 'run')) {
    const blocker = G.ents.find(o => o.side === 'O' && o !== G.carrier && o.role !== 'QB' && v2.dist(o, e) < 1.9);
    if (e.rblock == null && blocker) e.rblock = clamp(0.8 + (liveRating(blocker, 'BLK') - liveRating(e, 'TAK')) / 60 + rf(-0.15, 0.25), 0.45, 1.6);
    if (blocker && e.rblock > 0) { e.rblock -= dt; mul *= 0.4; }
  }
  // counters and play-action freeze the linebackers
  if (e.pos === 'LB' && play.run && play.run.counter && G.t < G.react + 0.22) { steer(e, G.drive.ballX - G.wide * 3, los + 3.5, mul * 0.7, dt); return; }
  if (play.pa && G.t < G.react + 0.6 && (e.pos === 'LB' || e.pos === 'S')) { steer(e, e.x, e.pos === 'S' ? los + 9 : los + 2, mul, dt); return; }
  if (e.pos === 'LB' && isRunBlock() && !G.keyed && !G.stacked && G.t < G.react + ((play.run && play.run.pitch) || play.type === 'jet' || play.type === 'pitchOption' ? 0.3 : 0.08)) { e.vx *= 0.9; e.vy *= 0.9; return; }
  if (G.blitzers.has(e.role) && G.phase === 'pre') {
    const blocker = G.ents.find(o => (o.role === 'RB' || o.role === 'WR4') && o.blocker && v2.dist(o, e) < 1.8);
    if (blocker) mul *= 0.4;
  }
  // ball in the air: break on it
  if (Bl.state === 'air' && !Bl.pitch) {
    const react = TUNE.airReact[0] + TUNE.airReact[1] * (1 - liveRating(e, 'AWR') / 99);
    const dSpot = Math.hypot(Bl.tx - e.x, Bl.ty - e.y), tLeft = Math.max(0, Bl.dur - Bl.t);
    if (Bl.t > react && dSpot < 12 && dSpot - entSpeed(e) * (tLeft + 0.3) < TUNE.reach) { steer(e, Bl.tx, Bl.ty, mul * TUNE.airMul, dt); return; }
  }
  const tgt = c || (Bl.pitch ? Bl.target : null);
  const pursuing = G.phase === 'run' || (tgt && tgt !== qb) || (tgt === qb && (qb.y > los || G.qbRunner));
  if (pursuing && tgt) {
    // option: the edge defender has to choose QB or pitch man
    let chase = tgt;
    if (play.type === 'pitchOption' && !G.handed && tgt === qb && (e.role === 'DL2' || e.role === 'LB2')) chase = e.role === 'LB2' ? ent('RB') : qb;
    const sp = entSpeed(e) * mul; const d = v2.dist(e, chase); const t = Math.min(1.5, d / Math.max(1, sp));
    let vx = chase.rvx || 0, vy = chase.rvy || 0;
    if (TUNE.read && chase === c) {
      // he reads where the runner is going from what he's seen, so a sharp cut leaves him leaning the wrong way for a moment
      const tau = (0.14 + 0.24 * (1 - liveRating(e, 'AWR') / 99)) * TUNE.read * (d < 2.5 ? 0.5 : d > 10 ? 1.4 : 1);
      if (!e.seen || e.seen.who !== chase.role) e.seen = { who: chase.role, vx, vy };
      const k = 1 - Math.exp(-dt / tau); e.seen.vx += (vx - e.seen.vx) * k; e.seen.vy += (vy - e.seen.vy) * k;
      vx = e.seen.vx; vy = e.seen.vy;
    }
    const tx = chase.x + vx * t, ty = chase.y + vy * t;
    // far from the ball: flow toward the play instead of an all-out sprint at him (slower still once he's past you)
    if (TUNE.flow && chase === c && d > 10) mul *= 1 - TUNE.flow * (e.y < chase.y - 3 ? 0.18 : 0.1);
    steer(e, tx, ty, mul, dt); return;
  }
  // pre-throw coverage
  const role = e.role;
  if (e.pos === 'DL' || G.blitzers.has(role)) { steer(e, qb.x, qb.y, mul, dt); return; }
  const cover2 = G.oppDc && G.oppDc.scheme === 'Cover 2';
  const bend = G.oppDc && G.oppDc.scheme === "Bend Don't Break";
  if (role === 'CB1' || role === 'CB2') {
    const wr = ent((G.cov && G.cov[role]) || (role === 'CB1' ? 'WR1' : 'WR2'));
    if (wr.blocker) { steer(e, wr.x, wr.y + 3, mul, dt); return; }
    const cush = cbCushion();
    const jam = G.oppDc && G.oppDc.scheme === 'Man Press' && G.t < 0.2 + G.react;
    if (jam && v2.dist(wr, e) < 2.5) wr.stumble = Math.max(wr.stumble, 0.05);
    if (!e.turned && v2.dist(wr, e) < 2.7 && wr.vy > 4.5 && G.t > G.react + 0.2) { e.turned = true; e.flipT = TUNE.lag ? clamp(0.15 + 0.25 * (1 - liveRating(e, 'AGI') / 99) + (wr.p.ratings.SPD - e.p.ratings.SPD) / 250, 0.05, 0.45) : 0; }   // flipping the hips costs a beat   // he's closed the cushion going deep: flip the hips and run
    if (e.turned && wr.vy < 0.5) { e.turned = false; e.recover = 0.35; }                          // he stopped or came back: the corner is a step late
    if (e.recover > 0) { e.recover -= dt; steer(e, e.x, e.y + 0.6, mul * 0.5, dt); return; }
    if (e.turned) { const inside = wr.x < 26.67 ? 1 : -1; if (e.flipT > 0) { e.flipT -= dt; mul *= 0.72; } const ty = wr.y < e.y - 0.3 ? (TUNE.lag ? Math.max(wr.y + 1.0 + wr.vy * 0.15, e.y + 0.4) : e.y + 2) : (TUNE.lag ? wr.y - (e.lag || 1) + wr.vy * 0.05 : wr.y - 0.5 + wr.vy * 0.12); steerAround(e, wr.x + inside * 1.4 + wr.vx * 0.2, ty, mul * 1.03, dt, wr); return; }
    steerAround(e, wr.x + wr.vx * 0.35, wr.y + cush + wr.vy * 0.25, mul * 1.03, dt, wr); return;
  }
  if (role === 'S1') {
    const threat = G.ents.filter(o => o.side === 'O' && o.route && (o.role === 'WR3' || o.role === 'WR4' || o.role === 'RB') && o.route[o.route.length - 1].y > los + 10).sort((a, b) => b.route[b.route.length - 1].y - a.route[a.route.length - 1].y)[0];
    if (threat && !cover2) { steerAround(e, threat.x * 0.75 + 26.67 * 0.25 + threat.vx * 0.3, Math.max(threat.y + 5, los + 11), mul * 1.05, dt, threat); return; }
    const deep = G.ents.filter(o => o.side === 'O' && o.route).sort((a, b) => b.y - a.y)[0];
    let tx = 26.67, ty = los + 14;
    if (cover2) tx = deep && deep.x < 26.67 ? 14 : 39;
    if (deep) { tx = tx + (deep.x - tx) * 0.4; if (deep.y > e.y - 3) ty = deep.y + 4; }
    steer(e, tx, Math.max(ty, los + 10), mul, dt); return;
  }
  // Suggestion #70: the strong safety carries the tight end; when the TE stays in to block he reads the play from the middle
  if (role === 'S2') {
    const te = ent((G.cov && G.cov.S2) || 'WR4');
    if (te && te.route && !te.blocker && te.y > los - 1) { steerAround(e, te.x + te.vx * 0.2, te.y + 3 + te.vy * 0.1, mul * 0.95, dt, te); return; }
    if (G.phase === 'pre') { steer(e, G.drive.ballX - 6, los + 10, mul, dt); return; }   // TE stays in: sit back as a deep robber
  }
  if (role === 'LB2' && cover2) {
    const deep = G.ents.filter(o => o.side === 'O' && o.route && o.x > 26.67).sort((a, b) => b.y - a.y)[0];
    let ty = los + 13; if (deep && deep.y > e.y - 3) ty = deep.y + 4;
    steer(e, 39, ty, mul, dt); return;
  }
  if (role === 'LB2') {
    const wr3 = ent((G.cov && G.cov.LB2) || 'WR3'); if (wr3.route && wr3.y < los + 12 && (v2.dist(wr3, e) < 10 || wr3.y > los + 3)) { steerAround(e, wr3.x + wr3.vx * 0.3, wr3.y + 1.5, mul, dt, wr3); return; }
  }
  const inZone = G.ents.filter(o => o.side === 'O' && o.route && o.y > los && v2.dist(o, e) < 6).sort((a, b) => v2.dist(a, e) - v2.dist(b, e))[0];
  if (inZone) { steerAround(e, inZone.x + inZone.vx * 0.3, inZone.y + 1 + inZone.vy * 0.3, mul, dt, inZone); return; }
  const fooled = play.run && (play.run.draw || play.run.qbdraw) && G.phase === 'pre';
  const depth = los + (fooled ? 10 : 7) + (bend ? 2 * schemeMult(G.oppDc) : 0);
  const homeX = role === 'LB1' ? G.drive.ballX - 5 : role === 'S2' ? G.drive.ballX - 2 : G.drive.ballX + 5;
  const rb = ent('RB');
  if (rb.route && rb.y > los - 2 && v2.dist(rb, e) < 7) { steerAround(e, rb.x, rb.y + 1.5, mul, dt, rb); return; }
  steer(e, homeX * 0.5 + qb.x * 0.5, depth, mul, dt);
}
// man defenders swap receivers when routes cross (a "switch"), picks and interference get noticed
function coverageTick(dt, los) {
  const Bl = G.ball;
  if (G.phase === 'pre' && G.cov && G.t - G.swapT > 0.8) {
    const men = ['CB1', 'CB2', 'LB2', 'S2'].map(ent).filter(d => d && !G.blitzers.has(d.role));
    for (let i = 0; i < men.length; i++) for (let j = i + 1; j < men.length; j++) {
      const a = men[i], b = men[j], ma = ent(G.cov[a.role]), mb = ent(G.cov[b.role]);
      if (!ma || !mb || ma.blocker || mb.blocker || ma.y < los + 1 || mb.y < los + 1) continue;
      if (v2.dist(a, mb) + v2.dist(b, ma) < v2.dist(a, ma) + v2.dist(b, mb) - 4) { G.cov[a.role] = mb.role; G.cov[b.role] = ma.role; a.turned = b.turned = false; G.swapT = G.t; }
    }
  }
  // offensive pass interference: a route runner walls off a defender who is covering someone else
  if (G.phase === 'pre' && !G.thrown && G.cov) {
    for (const r of G.ents) {
      if (r.side !== 'O' || !r.route || r.blocker || r.y <= los + 1) continue;
      for (const d of G.ents) {
        const man = d.side === 'D' && G.cov[d.role]; if (!man || man === r.role) continue;
        if (v2.dist(r, d) > LIVE.R * 2.05) continue;
        if (r.vx * (d.x - r.x) + r.vy * (d.y - r.y) <= 0) continue;   // the receiver is moving into him
        const k = r.role + d.role; G.pickT[k] = (G.pickT[k] || 0) + dt;
        if (G.pickT[k] > 0.18 && !G.picks.some(p => p.k === k)) G.picks.push({ k, t: G.t, r: r.role, d: d.role, man });
      }
    }
  }
  // defensive pass interference: going through the receiver before the ball gets there
  if (Bl.state === 'air' && !Bl.pitch && Bl.target && !G.flag) {
    const T = Bl.target, left = Bl.dur - Bl.t;
    for (const d of G.ents) {
      if (d.side !== 'D' || d.pos === 'DL' || d.dpiRolled) continue;
      if (v2.dist(d, T) < LIVE.R * 2) d.dpiT += dt;
      if (d.dpiT > 0.22 && left > 0.12) {
        d.dpiRolled = true;
        const playingBall = Math.hypot(d.x - Bl.tx, d.y - Bl.ty) < Math.hypot(T.x - Bl.tx, T.y - Bl.ty) - 0.4;
        if (!playingBall && chance(clamp(0.32 + (60 - liveRating(d, 'COV')) / 200 + (d.p.morale < 35 ? 0.06 : 0), 0.12, 0.5))) throwFlag({ type: 'DPI', x: T.x, y: T.y, by: d });
      }
    }
  }
}
function throwFlag(f) {
  if (G.def) return;
  if (G.flag) return; G.flag = f;
  pushBanner('FLAG · ' + penName(f).toUpperCase(), '#EAB308', 1.2, true);
  floatText('FLAG', f.x != null ? f.x : G.ball.x, (f.y != null ? f.y : G.ball.y) + 1.5, '#FACC15');
}
// Suggestion #72: always say which penalty it was and who it was on
function penName(f) { return (f.type === 'OPI' ? 'Offensive' : 'Defensive') + ' pass interference'; }
function penWho(f) { const e = f.by; return e && e.p ? ` on ${e.p.lastName} (${e.pos || e.role || ''})` : ''; }
// who accepts what: the defense takes OPI unless the play already gave them the ball; you get DPI unless you scored
function penaltyCall(f, reason, spotY) {
  if (f.type === 'OPI') return ['int', 'fumble', 'safety'].includes(reason) ? 'decline' : 'accept';
  if (reason === 'td') return 'decline';
  return 'ask';   // the flag is in your favor: you choose to take it or keep the play
}
function applyPenalty(f) {
  const d = G.drive, los0 = d.los;
  G.state = 'BETWEEN'; G.penalty = null; G.penChoice = null; UI.html('#gOverlay', '');
  if (f.type === 'OPI') {
    const yds = d.conv ? 10 : (d.los - 10 < 20 ? Math.round((d.los - 10) / 2 * 2) / 2 : 10);
    d.los = Math.max(d.conv ? 85 : 11, d.los - yds);
    if (!d.conv && d.firstLine < 110) d.firstLine = Math.max(d.firstLine, d.los + 1);
    pushBanner(`OFFENSIVE PASS INTERFERENCE · ${yds} YDS · REPEAT ${d.conv ? 'THE TRY' : ordinal(Math.min(d.down, 4)).toUpperCase() + ' DOWN'}`, '#EAB308', 1.6);
    G.penNote = `${penName(f)}${penWho(f)}: ${yds}-yard penalty, ${d.conv ? 'repeat the try' : 'repeat ' + ordinal(Math.min(d.down, 4)) + ' down'}.`;
    if (G.clock <= 0 && !d.conv) { endUserDrive('CLOCK', d.los); return; }
  } else {
    const y = Math.max(d.los + 1, Math.min(f.y, 109));
    d.los = Math.round(y * 2) / 2; d.ballX = clamp(f.x, LIVE.HASH_L, LIVE.HASH_R);
    if (!d.conv) { d.down = 1; d.firstLine = Math.min(d.los + 10, 110); }
    pushBanner(`DEFENSIVE PASS INTERFERENCE · ${Math.round(d.los - los0)} YDS · ${d.conv ? 'REPLAY THE TRY' : 'FIRST DOWN'}`, '#EAB308', 1.6);
    G.penNote = `${penName(f)}${penWho(f)}: ${Math.round(d.los - los0)}-yard penalty, spotted where the foul happened. ${d.conv ? 'Replay the try.' : 'Automatic first down.'}`;
  }
  AUDIO.whistle();
  toPlaySelect();
}
function penaltyChoice() {
  const P = G.penChoice, f = P.flag, d = G.drive, y = Math.max(d.los + 1, Math.min(f.y, 109)), r = P.reason || 'tackle';
  G.state = 'PEN_CHOICE';
  const where = v => v <= 60 ? 'own ' + Math.round(v - 10) : 'opp ' + Math.round(110 - v);
  const g = Math.round(P.spotY - d.los);
  const keep = r === 'int' ? 'keep the interception' : r === 'fumble' ? 'keep the fumble' : r === 'inc' ? 'keep the incompletion'
    : r === 'sack' ? `keep the ${Math.abs(g)}-yd sack` : r === 'safety' ? 'keep the safety' : g >= 0 ? `keep the ${g}-yd play` : `keep the ${Math.abs(g)}-yd loss`;
  const take = d.conv ? 'replay the try' : `1st down at the ${where(y)}`;
  const better = ['int', 'fumble', 'inc', 'sack', 'safety'].includes(r) || P.spotY < y;
  UI.html('#gOverlay', `<div class="oppcard center"><b class="banner-text big-t" style="color:#FACC15">FLAG · DEFENSIVE PASS INTERFERENCE</b>
    <div class="small">On ${esc(f.by.p.lastName)} (${f.by.pos}). Take the penalty, or keep the play?</div>
    <div class="row gap mt" style="justify-content:center;flex-wrap:wrap"><button class="btn ${better ? 'primary ' : ''}big" onclick="acceptPenalty(true)">Accept · ${take}</button>
    <button class="btn ${better ? '' : 'primary '}big" onclick="acceptPenalty(false)">Decline · ${keep}</button></div></div>`);
}
function acceptPenalty(yes) {
  if (G.state !== 'PEN_CHOICE') return; AUDIO.init(); AUDIO.click();
  const P = G.penChoice; G.penChoice = null; UI.html('#gOverlay', '');
  if (yes) applyPenalty(P.flag); else { pushBanner('PENALTY DECLINED', '#EAB308', 0.8, true); G.penNote = `${penName(P.flag)}${penWho(P.flag)}: you declined it and kept the play.`; G.state = 'DEAD'; evalDeadBall(); }
}
function handoff(r) {
  G.handed = true; G.carrier = r; if (!G.def) G.ctrl = r; G.ball.state = 'held'; G.ball.holder = r; G.phase = 'run'; G.canPass = false; r.route = null; r.blocker = false; r.burst = (G.play.run && (G.play.run.draw || G.play.type === 'jet')) ? 1.0 : 0.5;
  UI.gameActions();
}
function pitchTo(r) {
  const qb = ent('QB');
  G.handed = true; G.canPass = false; G.carrier = null; G.phase = 'run';
  G.ball = { state: 'air', pitch: true, fx: qb.x, fy: qb.y, tx: r.x, ty: r.y, x: qb.x, y: qb.y, t: 0, dur: 0.25, arc: 1, h: 0, spin: 0, target: r, dist: 3 };
  r.route = null; r.blocker = false;
  UI.gameActions();
}
function catchPitch() {
  const r = G.ball.target;
  G.ball = { state: 'held', holder: r, x: r.x, y: r.y, h: 0 };
  G.carrier = r; if (!G.def) G.ctrl = r; r.burst = 1.0; AUDIO.catch();
}
// Tap a receiver (or the action buttons): throw, hand off, or pitch depending on the play
function throwTo(r) {
  const qb = ent('QB'), play = G.play;
  if (!r || G.state !== 'LIVE' || G.ball.state !== 'held' || G.ball.holder !== qb || G.handed) return;
  if (play.type === 'option') { if (!G.optionDone && r.role === 'RB') handoff(r); return; }
  if (play.type === 'pitchOption') { if (r.role === 'RB' && qb.y <= G.drive.los + 1.5) pitchTo(r); return; }
  if (!G.canPass || G.thrown || r.blocker) return;
  const mode = play.mode || 'short';
  let speed = LIVE.PASS_SPEED[mode] * (0.85 + 0.30 * liveRating(qb, 'THP') / 99);
  if (G.oc && G.oc.scheme === 'Air Raid') speed *= 1 + 0.05 * schemeMult(G.oc);
  if (G.oc && G.oc.scheme === 'Ground & Pound' && mode === 'deep') speed *= 1 - 0.05 * schemeMult(G.oc);
  let tx = r.x, ty = r.y;
  for (let i = 0; i < 4; i++) { const t = Math.hypot(tx - qb.x, ty - qb.y) / speed; [tx, ty] = predictPos(r, t); }
  ty = Math.min(ty, 119.2); tx = clamp(tx, 0.8, LIVE.FIELD_W - 0.8);
  const dist = Math.hypot(tx - qb.x, ty - qb.y);
  const err = (0.35 + (1 - liveRating(qb, 'THA') / 99) * 4.0) * (dist / 25) * Math.sqrt(rnd()) * (G.wxFx ? G.wxFx.throwErr : 1), ang = rnd() * Math.PI * 2;
  tx += Math.cos(ang) * err; ty += Math.sin(ang) * err;
  const wd = WEATHER.wind(); if (wd.mph) { tx += wd.x * dist / 420; ty += wd.y * dist / 650; }   // the wind carries the ball
  AUDIO.throwBall();
  G.ball = { state: 'air', fx: qb.x, fy: qb.y, tx, ty, x: qb.x, y: qb.y, t: 0, dur: dist / speed, arc: 0.15 * dist, h: 0, spin: 0, target: r, dist, timing: G.def ? null : { press: null }, dtiming: G.def ? { press: null } : null };
  G.thrown = true; G.canPass = false; G.carrier = null; G.phase = 'air';
  const pk = (G.picks || []).filter(p => p.t > G.t - 1.6).pop();
  if (pk && chance(r.role === pk.man ? 0.8 : 0.45)) { const pr = ent(pk.r); throwFlag({ type: 'OPI', x: pr.x, y: pr.y, by: pr }); }
  addStat(qb.p, 'att', 1);
  UI.gameActions();
}
// Openness of a receiver: yards to the nearest defender
function predictPos(e, t) {
  let x = e.x, y = e.y, left = t, spd = Math.max(Math.hypot(e.vx, e.vy), entSpeed(e) * 0.85);
  if (e.route) {
    for (let i = e.wi; i < e.route.length && left > 0; i++) {
      const w = e.route[i], d = Math.hypot(w.x - x, w.y - y), tt = d / spd;
      if (tt >= left) { x += (w.x - x) * left / tt; y += (w.y - y) * left / tt; return [x, y]; }
      x = w.x; y = w.y; left -= tt;
    }
    const n = e.route.length; if (n && left > 0) {
      const a = n > 1 ? e.route[n - 2] : { x: e.x, y: e.y - 1 }, b = e.route[n - 1], dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1;
      if ((dy < 0 && l < 2) || G.play.screen || l < 3.2) return [x, y];
      return [x + dx / l * spd * left, y + dy / l * spd * left];
    }
    return [x, y];
  }
  return [e.x + e.vx * t, e.y + e.vy * t];
}
function separation(e) { let m = 99; for (const d of G.ents) if (d.side === 'D') m = Math.min(m, v2.dist(d, e)); return m; }

/* =====================================================================
   COACH SUGGESTION — your OC recommends a call
   ===================================================================== */
// Typical result of each play for a player who reads the open receiver and lets runners auto-run:
// [mean yards (big plays capped at 25), spread, turnover rate]. Measured with automated test games.
const PLAY_EV = {"HB DIVE":[3.9,1.5,0.0],"INSIDE ZONE":[4.3,1.5,0.017],"OFF TACKLE":[5.2,1.5,0.017],"TOSS":[2.0,1.5,0.017],"COUNTER":[2.5,2.1,0.0],"HB DRAW":[0.9,1.5,0.0],"QB SNEAK":[2.9,1.5,0.017],"POWER SWEEP":[2.3,1.5,0.017],"COUNTER TREY":[3.9,1.5,0.017],"QUICK SLANTS":[5.6,4.0,0.05],"CURLS":[3.4,2.3,0.05],"STICK":[4.1,2.0,0.033],"HB SCREEN":[8.7,6.2,0.05],"BUBBLE SCREEN":[9.9,7.5,0.083],"SHALLOW CROSS":[7.6,4.5,0.033],"MESH":[6.1,7.0,0.067],"SPACING":[2.9,1.5,0.017],"DRIVE":[7.6,4.5,0.033],"FOUR VERTS":[9.7,9.8,0.2],"DAGGER":[10.2,9.7,0.183],"SMASH":[11.7,8.0,0.05],"POST CORNER":[9.6,7.2,0.05],"PA POST":[11.6,7.7,0.017],"DOUBLE MOVE":[4.2,5.5,0.033],"HAIL MARY":[9.8,9.6,0.183],"Y-CROSS":[10.5,6.9,0.017],"QB DRAW":[1.1,1.5,0.017],"BOOTLEG":[3.8,2.3,0.067],"JET SWEEP":[1.2,1.5,0.017],"ZONE READ":[3.4,1.5,0.017],"SPEED OPTION":[5.8,1.5,0.017]};
function normCdf(z) { const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp(-z * z / 2), p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; }
function suggestPlay() {
  const d = G.drive, togo = d.firstLine >= 110 ? 110 - d.los : d.firstLine - d.los, down = d.down, toGoal = 110 - d.los;
  const trailing = G.score.user < G.score.opp, leading = G.score.user > G.score.opp, late = (G.half === 2 || G.ot) && G.clock < 75 * G.halfLen / 180;
  const dcS = G.oppDc ? G.oppDc.scheme : null;
  if (down === 4) {
    const fg = fgInfo(), diff = G.score.user - G.score.opp, mustScore = late && diff < 0;
    let st = null, why = '';
    if (mustScore && diff < -3) st = null;
    else if (fg.p >= 0.55 && !(togo <= 1 && toGoal <= 3)) { st = 'FIELD GOAL'; why = `${fg.dist}-yard try, about ${Math.round(fg.p * 100)}% from here. Take the points.`; }
    else if (d.los < 60 && !(togo <= 1 && d.los >= 45)) { st = 'PUNT'; why = `4th & ${Math.round(togo)} in our own territory. Flip the field.`; }
    else if (togo > 4 && fg.p < 0.55) { st = 'PUNT'; why = `4th & ${Math.round(togo)} is too far and the kick is a long shot. Pin them deep.`; }
    if (st) return { name: st, special: true, reason: why, alts: [] };
  }
  const hist = G.lastPlays || [], stackedNext = hist.slice(0, 4).filter(n => isRunCall(n)).length >= 3;
  let situ = 'base';
  if (late && trailing) situ = 'hurry'; else if (late && leading) situ = 'clock';
  else if (toGoal <= 10) situ = 'goal'; else if (togo <= 1) situ = 'inches'; else if (togo <= 3) situ = 'short'; else if ((down >= 2 && togo >= 8) || togo >= 13) situ = 'long';
  // what counts as success on this down
  const need = Math.min(toGoal, down === 1 ? Math.min(togo, 4) : down === 2 ? Math.max(1, togo * 0.6) : togo);
  const log = G.playLog || {};
  const scored = availablePlays().filter(n => !PLAYS[n].custom).map(name => {
    const p = PLAYS[name], t = p.tags || [], base = PLAY_EV[name] || [3, 4, 0.05];
    const cat = p.cat === 'OPTION' ? (p.type === 'pass' ? 'SHORT' : 'RUN') : p.cat;
    const L = log[name], k = 4;
    const mean = L ? (base[0] * k + L.yds) / (k + L.n) : base[0];
    const to = L ? (base[2] * k + L.to) / (k + L.n) : base[2];
    const sd = Math.max(base[1], cat === 'RUN' ? 2.5 : cat === 'SHORT' ? 4 : 7);
    const pSucc = 1 - normCdf((need - mean) / sd);
    let v = pSucc - to * 2.2 + Math.min(mean, 15) / 60, why = [];
    const add = (x, r) => { v += x; if (r && x > 0) why.push([x, r]); };
    if (situ === 'hurry') { add(cat === 'RUN' ? -0.3 : cat === 'DEEP' ? 0.1 : 0.05, 'hurry'); if (G.clock < 12 && toGoal > 30 && name === 'HAIL MARY') add(1, 'hail'); }
    if (situ === 'clock') add(cat === 'RUN' ? 0.25 : cat === 'DEEP' ? -0.25 : -0.05, 'clock');
    if (situ === 'goal' && cat === 'DEEP' && !t.includes('cover2')) add(-0.15);
    if (name === 'HAIL MARY' && !(situ === 'hurry' && G.clock < 12)) add(-1);
    if (name === 'QB SNEAK' && togo > 1.5) add(-0.4);
    if (stackedNext) { if (cat === 'RUN') add(-0.2); if (t.includes('pa') || cat === 'DEEP') add(0.15, 'stacked'); }
    if (hist[0] === name) add(-0.25);
    if (hist.slice(0, 2).every(n => n && PLAYS[n] && PLAYS[n].cat === p.cat)) add(-0.04);
    if (dcS === 'Blitz Heavy' && t.includes('blitz')) add(0.1, 'blitz');
    if (dcS === 'Cover 2' && (t.includes('middle') || t.includes('cover2'))) add(0.1, 'c2');
    if (dcS === 'Man Press' && (t.includes('man') || t.includes('press'))) add(0.1, 'man');
    if (dcS === "Bend Don't Break" && cat === 'DEEP') add(-0.08);
    if (dcS === "Bend Don't Break" && cat === 'SHORT') add(0.06, 'bend');
    if (p.scheme) add(0.04, 'scheme');
    if (L && L.n >= 2 && L.yds / L.n >= 7) why.push([0.5, 'hot']);
    v += Math.random() * 0.03;
    why.sort((a, b) => b[0] - a[0]);
    return { name, v, pSucc, why: why.map(w => w[1]) };
  }).sort((a, b) => b.v - a.v);
  const best = scored[0];
  const dd = `${ordinal(Math.min(down, 4))} & ${d.firstLine >= 110 ? 'goal' : Math.max(1, Math.round(togo))}`;
  const sitText = { inches: `${dd}. We need inches.`, short: `${dd}. Short yardage.`, long: `${dd}. We need a chunk.`, goal: 'Goal to go. Be quick and decisive.', hurry: `We're behind with ${Math.ceil(G.clock)} seconds left. Move it fast.`, clock: "We're ahead. Keep the clock running.", base: `${dd}.` }[situ];
  const why = { blitz: 'They love to blitz, so make them pay.', c2: 'Their Cover 2 leaves the middle open.', man: "They're in tight man coverage. This beats it.", bend: "They won't give up the deep ball. Take what's underneath.", stacked: "They're stacking the box, so make them pay through the air.", hot: "That's been working today.", scheme: `It's one of our ${G.oc ? G.oc.scheme : ''} specials.`, hail: 'Throw it up and pray.', hurry: '', clock: '' };
  const conv = down >= 3 ? ` About ${Math.round(best.pSucc * 100)}% to convert.` : '';
  const reason = [sitText].concat(best.why.slice(0, 1).map(k => why[k]).filter(Boolean)).join(' ') + conv;
  return { name: best.name, reason, alts: scored.slice(1, 3).map(x => x.name) };
}

function resolvePass() {
  const B = G.ball, spot = { x: B.tx, y: B.ty };
  const offs = G.ents.filter(e => e.side === 'O' && (e.role.startsWith('WR') || e.role === 'RB')).map(e => [e, Math.hypot(e.x - spot.x, e.y - spot.y)]).sort((a, b) => a[1] - b[1]);
  const defs = G.ents.filter(e => e.side === 'D').map(e => [e, Math.hypot(e.x - spot.x, e.y - spot.y)]).sort((a, b) => a[1] - b[1]);
  const tgt = B.target && Math.hypot(B.target.x - spot.x, B.target.y - spot.y) <= 2.0 ? B.target : null;
  const recv = tgt || (offs[0] && offs[0][1] <= 1.2 ? offs[0][0] : null);
  const dk = !G.h2h && !G.def ? diffCfg() : null;   // difficulty: tighter contests when you have the ball
  const nearD = defs[0] && defs[0][1] <= 1.5 * (dk && dk.reach || 1) ? defs[0][0] : null;
  const deep = B.dist >= 15;
  let pc = 0, pi = 0;
  if (recv && !nearD) { pc = (deep ? TUNE.deepPc : 0.95) + (dk && dk.open || 0); pi = 0; }
  else if (recv && nearD) { pc = 0.6; pi = 0.06; }
  else if (!recv && nearD && defs[0][1] <= 1.2) { pc = 0; pi = B.dist >= 15 ? 0.15 : 0.25; }
  if (recv) {
    let adj = (liveRating(recv, 'CTH') - (nearD ? liveRating(nearD, 'COV') : 60)) / 4;
    if (nearD && recv.p.traits.includes('Sure Hands')) adj += 10;
    if (!deep && G.oc && G.oc.scheme === 'West Coast') adj += 5 * schemeMult(G.oc);
    if (G.oppDc) {
      const m = schemeMult(G.oppDc);
      if (G.oppDc.scheme === 'Cover 2') adj += deep ? -10 * m : 5 * m;
      if (G.oppDc.scheme === 'Blitz Heavy' && deep) adj += 8 * m;
    }
    pc = clamp(pc + adj / 100 - Math.max(0, B.dist - 15) * TUNE.distPen, 0.02, 0.98); pi = Math.max(0, pi - adj / 200);
  }
  if (nearD && nearD.p.traits.includes('Ballhawk')) pi += 0.08;
  // your CATCH timing
  let grade = null;
  if (B.timing && recv) {
    const d = B.timing.press == null ? null : B.timing.press - B.dur;     // seconds before arrival (negative)
    grade = d == null ? 'none' : d >= -0.13 ? 'perfect' : d >= -0.3 ? 'good' : 'early';
    if (grade === 'perfect') { pc = Math.min(0.99, pc + 0.18); pi *= 0.4; }
    else if (grade === 'good') pc = Math.min(0.97, pc + 0.04);
    else if (grade === 'early') pc *= 0.6;
    else pc *= 0.35;
    G.lastTiming = grade;
  }
  // your SWAT timing on defense: a defender of yours near the ball can break it up (and now and then pick it)
  let swat = null, swatBy = null; G.swatInPos = false;
  if (B.dtiming && B.dtiming.press != null) {
    const d = B.dtiming.press - B.dur, me = G.ctrl && G.ctrl.side === 'D' ? G.ctrl : null;
    swatBy = me && Math.hypot(me.x - spot.x, me.y - spot.y) <= 3.0 ? me : (defs[0] && defs[0][1] <= 2.2 ? defs[0][0] : null);
    swat = !swatBy ? 'far' : d >= -0.13 ? 'perfect' : d >= -0.3 ? 'good' : 'early';
    const own = swatBy === me ? 1 : 0.75;                    // the man you're playing reaches it best
    if (swat === 'perfect') { pc *= 1 - 0.6 * own; pi += 0.07 * own; }
    else if (swat === 'good') { pc *= 1 - 0.3 * own; pi += 0.02 * own; }
    else if (swat === 'early') pc = Math.min(0.98, pc * 1.05);   // bit too soon: he's beaten
    // Suggestion #29: in position = right at the catch point and in front of the receiver (between him and the QB).
    // Then a well-timed swat turns many break-ups into picks, more for good hands and perfect timing.
    const qbE = ent('QB'), from = qbE ? qbE : { x: B.fx, y: B.fy };
    const inPos = swatBy && (swat === 'perfect' || swat === 'good') && Math.hypot(swatBy.x - spot.x, swatBy.y - spot.y) <= 1.6 &&
      (!recv || Math.hypot(swatBy.x - from.x, swatBy.y - from.y) < Math.hypot(recv.x - from.x, recv.y - from.y) - 0.3);
    if (inPos) {
      const hands = liveRating(swatBy, 'CTH');
      const k = swat === 'perfect' ? clamp(0.55 + (hands - 60) / 200, 0.4, 0.75) : clamp(0.25 + (hands - 60) / 400, 0.15, 0.35);
      pi += Math.max(0, 1 - pc - pi) * k * own;
    }
    G.lastSwat = swat; G.swatInPos = !!inPos;
  }
  const pInc = Math.max(0, 1 - pc - pi), tot = pc + pi + pInc;
  const r = rnd() * tot;
  const qb = ent('QB');
  if (recv && r < pc && (recv.y > 120 || recv.x < 0 || recv.x > LIVE.FIELD_W)) {
    G.ball.state = 'dead';
    floatText(recv.y > 120 ? 'OUT OF THE END ZONE' : 'OUT OF BOUNDS', recv.x, Math.min(recv.y, 119) + 1.5, '#CBD5E1');
    return endPlay('inc', G.drive.los);
  }
  if (recv && r < pc) {
    G.ball = { state: 'held', holder: recv, x: recv.x, y: recv.y, h: 0 };
    G.carrier = recv; if (!G.def) G.ctrl = recv; G.phase = 'run'; recv.route = null;
    G.catchSpot = recv.y; G.passer = qb; recv.stumble = 0.12; recv.burst = 0.9;
    addStat(qb.p, 'comp', 1); addStat(recv.p, 'rec', 1);
    AUDIO.catch(); floatText(grade === 'perfect' ? 'PERFECT CATCH!' : 'CATCH', recv.x, recv.y + 1.5, grade === 'perfect' ? '#FACC15' : '#F8FAFC');
    if (grade === 'perfect') { recv.burst = 1.4; recv.stumble = 0; }
    UI.gameActions();
    if (G.oppDc && G.oppDc.scheme === 'Man Press') recv.manPress = 5 * schemeMult(G.oppDc);
    return;
  }
  if (r < pc + pi && (swatBy || nearD || defs[0])) {
    const d = (swat === 'perfect' || swat === 'good') && swatBy ? swatBy : nearD || defs[0][0];
    addStat(qb.p, 'int', 1); addStat(d.p, 'defInt', 1); G.stats.ints++;
    G.ball = { state: 'held', holder: d, x: d.x, y: d.y, h: 0 };
    AUDIO.pick(); floatText(G.def && G.swatInPos && d === swatBy ? 'JUMPED IT! PICKED!' : 'PICKED!', d.x, d.y + 1.5, G.def ? '#22C55E' : '#EF4444');
    return endPlay('int', d.y);
  }
  G.ball.state = 'dead';
  if (recv && (swat === 'perfect' || swat === 'good')) { floatText('SWATTED!', spot.x, spot.y + 1.5, '#22C55E'); AUDIO.pads(0, 0.7); }
  else floatText('INCOMPLETE', spot.x, spot.y + 1.5, '#CBD5E1');
  endPlay('inc', G.drive.los);
}
function tackleCheck(c) {
  // forward progress: once a free defender is on the runner, the furthest point he reached is kept,
  // so being driven (or spun) backwards in the tackle doesn't cost yards. Retreating with nobody on you still does.
  const onHim = G.ents.some(d => d.side === 'D' && v2.dist(d, c) < 2.4 &&
    !((d.pos === 'DL' && d.blockLeft > 0) || (d.pos !== 'DL' && d.rblock > 0)));
  if (!onHim) G.fp = null;
  else if (!G.fp || G.fp.who !== c) G.fp = { who: c, y: c.y };
  else if (c.y > G.fp.y) G.fp.y = c.y;
  for (const d of G.ents) {
    if (d.side !== 'D') continue;
    const engaged = G.ents.some(o => o.side === 'O' && o !== c && o.role !== 'QB' && v2.dist(o, d) < 1.8);
    if (engaged && ((d.pos === 'DL' && d.blockLeft > 0) || (d.pos !== 'DL' && d.rblock > 0))) { d.contact = 0; continue; }
    // a dive only reaches further if he's actually diving at the runner (Suggestion #34)
    const diveAt = d.diveT > 0 && d.diveDx != null && ((c.x - d.x) * d.diveDx + (c.y - d.y) * d.diveDy) / (v2.dist(d, c) || 1) > 0.6;
    const reach = diveAt ? LIVE.R * (d.hitStick ? 2.7 : 3.3) : LIVE.R * 2;
    if (v2.dist(d, c) < reach) d.contact = Math.max(d.contact + 1, d.diveT > 0 ? 2 : 0); else d.contact = 0;
    if (d.contact >= 2 && c.jukeT <= 0) {
      if (d.diveT > 0) { d.diveT = 0; d.vx *= 0.2; d.vy *= 0.2; }
      if (moveBreak(c, d)) return;
      c.broke = c.broke || {};
      if (!c.broke[d.role]) {
        c.broke[d.role] = true;
        let ch = clamp((liveRating(c, 'STR') + liveRating(c, 'AGI')) / 2 - (liveRating(d, 'TAK') + liveRating(d, 'HIT')) / 2, 0, 40) + (c.manPress || 0);
        if (rnd() * 100 < ch) {
          c.stumble = 0.25; const dx = d.x - c.x, dy = d.y - c.y, l = Math.hypot(dx, dy) || 1; d.x += dx / l * 1.4; d.y += dy / l * 1.4; d.vx = 0; d.vy = 0; d.contact = -20;
          floatText('BROKEN TACKLE', c.x, c.y + 1.5, '#FACC15'); AUDIO.pads(0, 0.8); AUDIO.crowdSwell(0.2, 0.5); return;
        }
      }
      // tackled
      tackleContact(d, c);
      G.lastTackler = d.role; addStat(d.p, 'tkl', 1);
      const qb = ent('QB');
      const sack = c === qb && !G.thrown && c.y < G.drive.los && G.play.type === 'pass' && !G.qbRunner;
      if (sack) addStat(d.p, 'sacks', 1);
      shake(sack ? 8 : 4); dust(c.x, c.y); AUDIO.tackle(sack); vibrate(20);
      const fum = clamp((liveRating(d, 'HIT') - liveRating(c, 'CAR')) / 8, 0, 6) * (G.wxFx ? G.wxFx.fumble : 1) * (d.hitStick ? 3 : 1) + (d.hitStick ? 3 : 0);
      if (d.hitStick) { shake(7); floatText('BIG HIT!', d.x, d.y + 2, '#FACC15'); }
      if (rnd() * 100 < fum && chance(0.6)) { floatText('FUMBLE!', c.x, c.y + 1.5, '#EF4444'); return endPlay('fumble', c.y); }
      // runners fall forward through contact (more for strong backs and QB sneaks)
      let fall = sack ? 0 : clamp(Math.max(0, c.vy) * 0.12 + (liveRating(c, 'STR') - 55) / 40, 0, 1.6);
      if (G.play.run && G.play.run.sneak && c === qb) fall += rf(0.2, 0.9) + (liveRating(c, 'STR') - 50) / 90;
      let spotY = c.y + fall;
      const fp = !sack && G.fp && G.fp.who === c ? G.fp.y : null;
      if (fp != null && fp > spotY) { spotY = fp; if (fp - c.y >= 1) floatText('FORWARD PROGRESS', c.x, c.y + 1.5, '#F8FAFC'); }
      G.fp = null;
      if (spotY < 10) return endPlay('safety', spotY);
      return endPlay(sack ? 'sack' : 'tackle', spotY);
    }
  }
}
// Suggestion #34: the tackler ends up visibly on the runner (bodies touching, facing him), never tackling from a gap
function tackleContact(d, c) {
  const dx = c.x - d.x, dy = c.y - d.y, l = Math.hypot(dx, dy) || 1, touch = LIVE.R * 1.9;
  if (l > touch) { d.x = c.x - dx / l * touch; d.y = c.y - dy / l * touch; }
  d.fx = dx / l; d.fy = dy / l; d.vx = 0; d.vy = 0;
}
function addStat(p, k, v) { p.stats.season[k] += v; p.stats.career[k] += v; }
function endPlay(reason, spotY) {
  if (G.state !== 'LIVE') return;
  // falling forward over the goal line (or stepping out in the end zone) breaks the plane: touchdown, never a spot inside the end zone
  if ((reason === 'tackle' || reason === 'oob') && spotY >= 110 && G.carrier && G.ball.state === 'held') { reason = 'td'; spotY = 110; }
  // Suggestion #42: carried out of bounds in your own end zone is a safety, just like being tackled there
  if (reason === 'oob' && spotY < 10 && G.carrier && G.ball.state === 'held') reason = 'safety';
  G.state = 'DEAD'; G.stateT = 0; G.deadReason = reason; G.deadSpot = spotY; G.party = false;
  AUDIO.whistle();
  const d = G.drive, c = G.carrier;
  if (G.flag) {
    const call = penaltyCall(G.flag, reason, spotY), f = G.flag; G.flag = null;
    if (call === 'accept') { G.penalty = f; reason = 'pen'; G.deadReason = 'pen'; spotY = d.los; G.deadSpot = d.los; }
    else if (call === 'ask') G.penChoice = { flag: f, spotY, reason };
    else { pushBanner(penName(f).toUpperCase() + ' · DECLINED', '#EAB308', 1.1, true); G.penNote = `${penName(f)}${penWho(f)}: declined, ${f.type === 'OPI' ? 'the defense kept the result of the play' : 'you kept the touchdown'}.`; }
  }
  const gained = (reason === 'inc' || reason === 'int' || reason === 'pen') ? 0 : Math.round((spotY - d.los) * 2) / 2;
  settleBegin(reason, spotY);
  if (['tackle', 'oob', 'td', 'sack', 'safety'].includes(reason) && c && !d.conv) {
    if (G.catchSpot != null && c.role !== 'QB') { addStat(G.passer.p, 'passYds', Math.round(gained)); addStat(c.p, 'recYds', Math.round(gained)); G.stats.passYds += gained; }
    else { addStat(c.p, 'rushYds', Math.round(gained)); G.stats.rushYds += gained; }
    if (reason === 'td') { if (G.catchSpot != null && c.role !== 'QB') { addStat(G.passer.p, 'passTD', 1); addStat(c.p, 'recTD', 1); } else addStat(c.p, 'rushTD', 1); }
    G.stats.longest = Math.max(G.stats.longest, gained);
  }
  if (c && c.x >= 0 && c.x <= LIVE.FIELD_W) d.nextX = c.x; else d.nextX = c ? clamp(c.x, 0, LIVE.FIELD_W) : d.ballX;
  G.lastGain = gained;
  resultBanner(reason, gained);
  // confetti and the crowd go off together with the banner, not after the dead-ball pause
  if (reason === 'td' && !G.def) { AUDIO.td(); confetti(); G.party = true; }
  else if (G.def && (reason === 'int' || reason === 'fumble')) { AUDIO.crowdSwell(0.45, 1.6, 2.5); AUDIO.play('cheer', 0.6); confetti(); G.party = true; }
}
// The big result banner (TOUCHDOWN, +7 YDS, INCOMPLETE...) goes up the moment the whistle blows
function resultBanner(reason, gained) {
  const g = Math.round(gained), yds = (g >= 0 ? '+' : '') + g + ' YDS', D = !!G.def;
  const T = D ? { td: [`${G.opp.abbr} TOUCHDOWN`, '#DC2626'], int: ['INTERCEPTION!', '#16A34A'], fumble: ['FUMBLE RECOVERED!', '#16A34A'], safety: ['SAFETY! +2', '#16A34A'],
      inc: ['INCOMPLETE', '#16A34A'], sack: ['SACK!  ' + g + ' YDS', '#16A34A'], oob: [yds + ' · OUT OF BOUNDS', '#475569'],
      tackle: [g === 0 ? 'NO GAIN' : yds, g > 0 ? '#DC2626' : g < 0 ? '#16A34A' : '#475569'] }
    : { td: [G.drive && G.drive.conv === '2pt' ? 'TWO-POINT CONVERSION IS GOOD' : 'TOUCHDOWN!', '#16A34A'], int: ['INTERCEPTED', '#DC2626'], fumble: ['FUMBLE LOST', '#DC2626'], safety: [`SAFETY · +2 ${G.opp.abbr}`, '#DC2626'],
      inc: ['INCOMPLETE', '#475569'], sack: ['SACK  ' + g + ' YDS', '#DC2626'], oob: [yds + ' · OUT OF BOUNDS', '#475569'],
      tackle: [g === 0 ? 'NO GAIN' : yds, g > 0 ? '#16A34A' : g < 0 ? '#DC2626' : '#475569'] };
  const t = T[reason]; if (t) pushBanner(t[0], t[1], 1.1);
}
function evalDeadBall() {
  if (G.def) return DEF.evalDead();
  const d = G.drive, r = G.deadReason, spot = G.deadSpot;
  if (r === 'pen' && G.penalty) { applyPenalty(G.penalty); return; }
  if (G.penChoice) { penaltyChoice(); return; }
  if (d.conv) { convResult(r); return; }
  if (G.play) { G.playLog = G.playLog || {}; const pl = G.playLog[G.play.name] = G.playLog[G.play.name] || { n: 0, yds: 0, to: 0 }; pl.n++; pl.to += (r === 'int' || r === 'fumble') ? 1 : 0; pl.yds += (r === 'td' ? Math.min(25, 110 - d.los) : r === 'int' || r === 'fumble' || r === 'inc' ? 0 : Math.min(25, G.lastGain || 0)); }
  if (G.play) { G.catStats = G.catStats || {}; const k = G.play.cat === 'OPTION' ? (G.play.type === 'pass' ? 'SHORT' : 'RUN') : G.play.cat; const cs = G.catStats[k] = G.catStats[k] || { n: 0, yds: 0 }; cs.n++; cs.yds += (r === 'td' ? 110 - d.los : r === 'int' || r === 'fumble' ? -10 : G.lastGain || 0); }
  if (r === 'td') { G.score.user += 6; G.userTDs++; if (!G.party) { AUDIO.td(); confetti(); } G.state = 'SCORE'; G.stateT = 0; return; }
  if (r === 'int' || r === 'fumble') {
    if (r === 'fumble') AUDIO.crowdGroan(0.3);
    let to = spot; if (r === 'int' && spot >= 110) { to = 90; pushBanner('TOUCHBACK', '#475569', 0.9, true); }   // Suggestion #41: picked in the end zone = touchback, their 20
    G.state = 'TURNOVER'; G.stateT = 0; G.toSpot = to; G.toKind = 'TO'; return;
  }
  if (r === 'safety') { G.score.opp += 2; pushBanner(`${G.opp.abbr} GETS THE FREE KICK`, '#475569', 0.9, true); G.state = 'TURNOVER'; G.stateT = 0; G.toSpot = spot; G.toKind = 'SAFETY'; return; }
  const gained = G.lastGain;
  clockRunoff(r);
  if (r === 'inc') AUDIO.incomplete();
  const newLos = r === 'inc' ? d.los : spot;
  let x = d.nextX != null ? d.nextX : d.ballX; if (x < LIVE.HASH_L) x = LIVE.HASH_L; if (x > LIVE.HASH_R) x = LIVE.HASH_R; d.ballX = x; d.nextX = null;
  if (newLos >= d.firstLine) {
    d.los = newLos; d.down = 1; d.firstLine = Math.min(newLos + 10, 110); G.stats.firstDowns++;
    if (r !== 'oob') pushBanner('FIRST DOWN', '#16A34A', 0.9);
    setTimeout(() => AUDIO.firstDown(), 350);
  } else {
    d.los = Math.max(1, newLos); d.down++;
    if (d.down > 4) { pushBanner('TURNOVER ON DOWNS', '#DC2626'); AUDIO.crowdGroan(0.25); G.state = 'TURNOVER'; G.stateT = 0; G.toSpot = d.los; G.toKind = 'DOWNS'; return; }
  }
  if (G.clock <= 0) { endUserDrive('CLOCK', d.los); return; }
  toPlaySelect();
}
// Suggestion #56: real clock rules, the same for both sides. After a tackle in bounds or a sack the clock keeps running
// through the huddle (about 6 game-seconds on a 3:00 half); an incompletion, going out of bounds, a score, a turnover
// or a penalty stops it until the next snap.
const CLOCK_RUNOFF = 6;
function clockRunoff(reason) {
  if (reason !== 'tackle' && reason !== 'sack') return;
  if (G.drive && G.drive.conv) return;
  G.clock = Math.max(0, G.clock - Math.round(CLOCK_RUNOFF * G.halfLen / 180));
}
function fgInfo() { const d = G.drive, dist = Math.round(110 - d.los + 17); let p = dist > 62 ? 0 : clamp(0.99 - Math.max(0, dist - 25) * 0.014, 0.05, 0.99); if (p > 0 && G.wx) { const w = WEATHER.wind(); p = clamp(p - Math.abs(w.x) * 0.004 * dist / 30 + w.y * 0.002 - (G.wx.type === 'snow' ? 0.05 : G.wx.type === 'rain' ? 0.02 : 0), 0.03, 0.99); } return { dist, p }; }
function specialTeams(kind) {
  if (G.state !== 'PLAY_SELECT') return;
  AUDIO.init(); AUDIO.click();
  G.lastPlays = [kind].concat(G.lastPlays || []).slice(0, 6);
  startKick(kind);
}
function endUserDrive(kind, spot) {
  G.oppStart = kind === 'PUNT' ? clamp(120 - spot, 5, 90) : (kind === 'TO' || kind === 'DOWNS') ? clamp(120 - spot, 5, 95) : kind === 'MISS' ? Math.max(30, clamp(120 - (spot - 7), 5, 90)) : kind === 'SAFETY' ? 40 : 35;
  // kind: TD | TO | DOWNS | SAFETY | CLOCK
  if (G.h2h) { H2H.driveEnded(kind, spot); return; }
  if (G.ot > 0 && G.otStage === 'user') { G.otStage = 'opp'; runOppDrive(false); return; }
  if (G.clock <= 0) { endHalf(); return; }
  const short = (kind === 'TO' || kind === 'DOWNS' || kind === 'MISS') && spot < 60;
  runOppDrive(short);
}
const DEF_CALLS = {
  Blitz: { d: 'Send pressure. More sacks and turnovers, but big plays if they pick it up.', base: { td: 0.02, to: 0.03 } },
  Zone:  { d: 'Keep everything in front. Fewer touchdowns, more field goals.', base: { td: -0.01, fg: 0.03 } },
  Man:   { d: 'Lock up every receiver. Balanced, wins if your corners are better.', base: {} },
};
const DEF_MATCHUPS = { 'Air Raid': { good: 'Zone', bad: 'Man' }, 'Ground & Pound': { good: 'Blitz', bad: 'Zone' }, 'West Coast': { good: 'Man', bad: 'Blitz' }, 'Spread Option': { good: 'Zone', bad: 'Blitz' } };
const DC_FIT = { 'Blitz Heavy': 'Blitz', 'Cover 2': 'Zone', "Bend Don't Break": 'Zone', 'Man Press': 'Man' };
function defMods(call) {
  const m = Object.assign({ td: 0, fg: 0, to: 0 }, DEF_CALLS[call].base);
  const oc = S.coaches[G.opp.oc], mu = oc && DEF_MATCHUPS[oc.scheme];
  if (mu && mu.good === call) { m.td -= 0.07; m.to += 0.04; }
  if (mu && mu.bad === call) { m.td += 0.06; m.to -= 0.02; }
  const dc = S.coaches[G.user.dc]; if (dc && DC_FIT[dc.scheme] === call) m.td -= 0.02;
  return m;
}
// Your DC recommends a call; better DCs read the opponent correctly more often
function dcAdvice() {
  const oc = S.coaches[G.opp.oc], dc = S.coaches[G.user.dc], mu = oc && DEF_MATCHUPS[oc.scheme];
  const right = mu ? mu.good : 'Man', acc = dc ? clamp(0.5 + (dc.rating - 50) / 90, 0.45, 0.95) : 0.4;
  const call = rnd() < acc ? right : pick(Object.keys(DEF_CALLS).filter(c => c !== right));
  const why = { Blitz: 'get after the quarterback before it develops', Zone: "sit in zones and keep it in front of us", Man: 'lock up their receivers man to man' }[call];
  return { call, text: oc ? `They run a ${oc.scheme} offense. I say we ${why}.` : `I say we ${why}.` };
}
function runOppDrive(short) {
  G.pendingShort = short; saveLive('def'); G.state = 'DEF_CALL'; G.stateT = 0;
  G.defAdvice = dcAdvice();
  if (UI.autoDef && !G.h2h) { resolveOppDrive(G.defAdvice.call); return; }
  if (!G.h2h) { DEF.start(); return; }        // playing defense is the default; "Sim drive" sits next to SNAP
  UI.gameDefCall(G.defAdvice);
}
function resolveOppDrive(call) {
  if (G.state !== 'DEF_CALL') return;
  const short = G.pendingShort;
  const mods = defMods(call); { const wm = WEATHER.simMods(G.wx); mods.td += wm.td; mods.fg += wm.fg; mods.to += wm.to; } if (G.homeEdge) { mods.td -= 0.015 * G.homeEdge; mods.to += 0.01 * G.homeEdge; } if (G.pinned) { mods.td -= 0.05; mods.fg -= 0.02; } G.pinned = false; if (!G.h2h) mods.td += diffCfg().sim;
  const r = simDrive(G.opp, G.user, short, true, mods); G.lastOppResult = r.result;
  r.call = call;
  G.score.opp += r.pts;
  const cost = G.ot > 0 ? 0 : Math.round(ri(25, 50) * G.halfLen / 180);
  G.clock = Math.max(0, G.clock - cost);
  const label = { TD: 'TOUCHDOWN', FG: 'FIELD GOAL', TO: 'TURNOVER', PUNT: 'PUNT' }[r.result];
  G.state = 'OPP_DRIVE'; G.stateT = 0;
  let nextY = r.result === 'TD' || r.result === 'FG' ? 35 : r.result === 'PUNT' ? 30 + ri(0, 15) : 45 + ri(0, 15);
  G.pendingStart = nextY;
  UI.gameOppDrive({ team: G.opp, plays: r.plays, yds: r.yds, label, line: r.line, pts: r.pts, result: r.result, clockCost: cost, call });
}
function afterOppDrive() {
  if (G.ot > 0) { finishOT(); return; }
  if (G.clock <= 0) { endHalf(); return; }
  const res = G.lastOppResult;
  if (res === 'TD' || res === 'FG') startReturn('KO');
  else if (res === 'PUNT') startReturn('PUNT', G.pendingStart);
  else newUserDrive(G.pendingStart);
}
function endHalf() {
  if (G.half === 1) {
    G.half = 2; G.clock = G.halfLen; AUDIO.buzzer();
    const userReceives = G.firstReceiver === 'opp';
    UI.gameMessage('HALFTIME', `${G.user.abbr} ${G.score.user} — ${G.opp.abbr} ${G.score.opp}`, () => {
      if (userReceives) startReturn('KO', null, 'You receive the second-half kickoff.'); else runOppDrive(false);
    });
    return;
  }
  if (G.score.user === G.score.opp) { startOT(); return; }
  finishLiveGame();
}
function startOT() {
  G.ot++; G.otStage = 'user'; G.clock = 90;
  UI.gameMessage(G.ot === 1 ? 'OVERTIME' : 'OVERTIME ' + G.ot, 'You get one drive, then they get one.', () => newUserDrive(35));
}
function finishOT() {
  if (G.score.user === G.score.opp && (G.isPlayoff || G.opts.exhibition === 'playoff')) { startOT(); return; }
  finishLiveGame();
}
function finishLiveGame() {
  AUDIO.buzzer(); AUDIO.crowdStop();
  G.state = 'FINAL'; if (S) S.liveGame = null;
  const userHome = G.g.home === S.user;
  const result = { hs: userHome ? G.score.user : G.score.opp, as: userHome ? G.score.opp : G.score.user, userTDs: G.userTDs, stats: G.stats, user: G.score.user, opp: G.score.opp };
  if (G.diff === 'dynamic' && !G.h2h) { const ch = dynAfterGame(G.score.user, G.score.opp, G.stats.plays || 0); if (ch && ch[1] !== ch[0]) result.dyn = ch; }
  setTimeout(() => G.opts.onEnd(result), 400);
}
/* ---- ball-carrier moves (Madden right-stick style): tap = stiff arm, swipe left/right = juke,
   up = truck, down = dead leg, half circle = spin. They share the per-play budget and cooldown. ---- */
const MOVE_INFO = { juke: ['JUKE', 0.35, '#22C55E'], spin: ['SPIN', 0.5, '#A855F7'], truck: ['TRUCK', 0.6, '#EF4444'], stiff: ['STIFF ARM', 0.7, '#3B82F6'], deadleg: ['DEAD LEG', 0.55, '#22D3EE'] };
function moveTick(e, dt) { if (e.move) { e.move.t += dt; if (e.move.t > e.move.dur) e.move = null; } }
function moveSpd(e) {
  const m = e.move; if (!m) return 1;
  return m.type === 'spin' ? 0.85 : m.type === 'truck' ? 0.95 : m.type === 'stiff' ? 0.93 : m.type === 'deadleg' ? (m.t < 0.16 ? 0.4 : 1.3) : 1;
}
function doMove(type, dir) {
  if (G.state !== 'LIVE' && G.state !== 'RETURN') return false;
  const c = G.carrier;
  if (!c || c !== G.ctrl || G.jukeCd > 0 || G.jukesUsed >= G.jukesMax) return false;
  const agi = liveRating(c, 'AGI') / 99, sp = Math.hypot(c.vx, c.vy); let fx = sp > 0.5 ? c.vx / sp : c.fx, fy = sp > 0.5 ? c.vy / sp : c.fy;
  c.move = { type, t: 0, dur: MOVE_INFO[type][1], used: false };
  if (type === 'juke') {   // hard sideways cut
    // Suggestion #58/#53: left/right is relative to the screen (camera), not to the way he faces, and a juke never
    // sends him backwards: the sideways burst is straight across the screen and keeps a little upfield drive.
    dir = dir || 1; const v = entSpeed(c), px = dir, py = 0;
    fx = 0; fy = Math.max(0.35, fy);
    // Suggestion #35: a real sideways jump. The cut is held for its first part even while you push the stick upfield,
    // so the juke carries him about 2.5-3.5 yards to the side instead of being straightened out at once.
    const lat = v * (1.05 + 0.3 * agi);
    c.vx = px * lat + fx * v * 0.3; c.vy = py * lat + fy * v * 0.3;
    c.jukeT = 0.26 + 0.16 * agi; c.jukeHold = 0.2 + 0.08 * agi; c.jukeV = { x: c.vx, y: c.vy };
  }
  if (type === 'juke' || type === 'deadleg') {   // defenders closing in can bite on it and stumble
    for (const d of G.ents) {
      if (d.side !== 'D' || d.stumble > 0) continue; const dist = v2.dist(d, c); if (dist > 3.5) continue;
      const closing = ((c.x - d.x) * d.vx + (c.y - d.y) * d.vy) / (dist || 1);
      if (closing > 2 && rnd() < clamp(0.35 + (liveRating(c, 'AGI') - liveRating(d, 'TAK')) / 90, 0.15, 0.7)) { d.stumble = 0.45; d.vx *= 0.3; d.vy *= 0.3; if (type === 'deadleg') floatText('BIT ON IT', d.x, d.y + 1.5, '#FACC15'); }
    }
  }
  G.jukeCd = 0; G.jukeCdMax = 0;   // no cooldown: moves can be chained back to back
  G.jukesUsed++;
  floatText(MOVE_INFO[type][0], c.x, c.y + 2.2, MOVE_INFO[type][2]);
  vibrate(type === 'truck' ? 25 : 12); AUDIO.osc('triangle', type === 'truck' ? 160 : 300, 0.12, 0.2, type === 'truck' ? 110 : 600);
  return true;
}
// at contact: does an active spin / truck / stiff arm win? true = tackle beaten
function moveBreak(c, d) {
  const m = c.move; if (!m || m.used || !['spin', 'truck', 'stiff'].includes(m.type)) return false;
  m.used = true;
  const agi = liveRating(c, 'AGI'), str = liveRating(c, 'STR'), tak = liveRating(d, 'TAK'), hit = liveRating(d, 'HIT'), small = ['CB', 'S'].includes(d.pos) ? 10 : d.pos === 'DL' ? -12 : 0;
  const ch = m.type === 'spin' ? 38 + 0.55 * (agi - 50) - 0.45 * (tak - 60)
           : m.type === 'truck' ? 36 + 0.6 * (str - 50) - 0.4 * (hit - 60) + small
           : 36 + 0.5 * (str - 50) - 0.4 * (tak - 60) + small * 0.5;
  c.broke = c.broke || {}; c.broke[d.role] = true;
  if (rnd() * 100 >= clamp(ch, 8, 80)) return false;
  const dx = d.x - c.x, dy = d.y - c.y, l = Math.hypot(dx, dy) || 1, push = m.type === 'truck' ? 2.4 : 1.5;
  d.x += dx / l * push; d.y += dy / l * push; d.vx = 0; d.vy = 0; d.contact = -25; d.stumble = m.type === 'truck' ? 1.3 : 0.6;
  if (m.type === 'truck') { c.stumble = 0.15; shake(5); }
  floatText(m.type === 'spin' ? 'SPUN OUT!' : m.type === 'truck' ? 'TRUCKED!' : 'STIFF ARM!', c.x, c.y + 1.5, '#FACC15');
  AUDIO.pads(0, m.type === 'truck' ? 1.4 : 0.9); AUDIO.crowdSwell(0.24, 0.6);
  return true;
}
// while a juke is "held" the carrier keeps the sideways burst whatever the stick says
function jukeHold(e, dt) {
  if (!(e.jukeHold > 0) || !e.jukeV) return false;
  e.jukeHold -= dt; e.vx = e.jukeV.x; e.vy = e.jukeV.y;
  if (e.jukeHold <= 0) e.jukeV = null;
  return true;
}
function doJuke() {
  const sx = (INPUT.jx + INPUT.kx) || (G.carrier ? 0 : 1); return doMove('juke', sx < 0 ? -1 : 1);
}
function catchPress() {
  const B = G.ball; if (!B || B.state !== 'air' || !B.timing || B.timing.press != null) return;
  B.timing.press = B.t; const d = B.t - B.dur;
  const g = d >= -0.13 ? 'PERFECT' : d >= -0.3 ? 'GOOD' : 'EARLY';
  floatText(g, B.tx, B.ty + 2.4, g === 'PERFECT' ? '#22C55E' : g === 'GOOD' ? '#FACC15' : '#EF4444');
  vibrate(g === 'PERFECT' ? 25 : 10); AUDIO.osc('triangle', g === 'PERFECT' ? 880 : g === 'GOOD' ? 660 : 300, 0.1, 0.18);
  UI.gameActions();
}
// on defense: tap SWAT as the ring closes on the landing spot
function swatPress() {
  const B = G.ball; if (!B || B.state !== 'air' || !B.dtiming || B.dtiming.press != null) return false;
  B.dtiming.press = B.t; const d = B.t - B.dur;
  const g = d >= -0.13 ? 'PERFECT' : d >= -0.3 ? 'GOOD' : 'EARLY';
  floatText(g, B.tx, B.ty + 2.4, g === 'PERFECT' ? '#22C55E' : g === 'GOOD' ? '#FACC15' : '#EF4444');
  vibrate(g === 'PERFECT' ? 25 : 10); AUDIO.osc('triangle', g === 'PERFECT' ? 880 : g === 'GOOD' ? 660 : 300, 0.1, 0.18);
  UI.gameActions();
  return true;
}
function vibrate(ms) { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} }

/* =====================================================================
   LIVE GAME — juice
   ===================================================================== */
function pushBanner(text, color, hold = 0.9, small) { G.banners.push({ text, color, t: 0, hold, small }); if (G.banners.length > 3) G.banners.shift(); }
function floatText(text, x, y, color) { G.flash.push({ text, x, y, color, t: 0 }); }
function shake(a) { if (G.reduced) return; G.shakeAmp = a; G.shake = 0.18; }
function dust(x, y) { for (let i = 0; i < 6; i++) G.particles.push({ x, y, vx: rf(-3, 3), vy: rf(-3, 3), life: 0.5, max: 0.5, color: '#9CA3AF', size: rf(0.2, 0.4), g: 0 }); }
function confetti() {
  const n = G.reduced ? 30 : 120, cols = [G.user.primary, G.user.accent, '#FACC15', '#FFFFFF'];
  const cy = G.camY + 6;
  for (let i = 0; i < n; i++) G.particles.push({ x: rf(2, 51), y: cy + rf(0, 8), vx: rf(-4, 4), vy: rf(4, 14), life: 1.8, max: 1.8, color: pick(cols), size: rf(0.25, 0.45), g: -30, rot: rf(0, 6) });
}

/* =====================================================================
   LIVE GAME — main loop & rendering
   ===================================================================== */
const VIEW = { cv: null, ctx: null, W: 0, H: 0, dpr: 1, ppy: 10, safeTop: 0, acc: 0, last: 0, running: false };
function gameResize() {
  const cv = VIEW.cv; if (!cv) return;
  VIEW.dpr = Math.min(2.5, window.devicePixelRatio || 1);
  VIEW.W = cv.clientWidth; VIEW.H = cv.clientHeight;
  cv.width = Math.round(VIEW.W * VIEW.dpr); cv.height = Math.round(VIEW.H * VIEW.dpr);
  // aim for ~11–13 px per yard on any phone; wider screens show a little more field
  VIEW.ppyClose = clamp(VIEW.W / (LIVE.FIELD_W + 4) * LIVE.ZOOM * 1.2, 11, 14);
  VIEW.ppyWide = Math.min(VIEW.ppyClose, VIEW.W / (LIVE.FIELD_W + 1.5));   // both sidelines on screen
  VIEW.ppy = camWide() ? VIEW.ppyWide : VIEW.ppyClose;
  const probe = document.getElementById('safeProbe'); VIEW.safeTop = probe ? probe.offsetHeight : 0;
  const ab = document.getElementById('actBar'); VIEW.botPad = Math.max(96, ab && ab.offsetHeight ? ab.offsetHeight + 12 : 110);
}
// camera zoom: 'auto' pulls back to the full field width while routes matter, 'wide' always, 'close' never
function camMode() { try { return localStorage.getItem('cgl_cam') || 'auto'; } catch (e) { return 'auto'; } }
function camWide() {
  const m = VIEW.camMode || (VIEW.camMode = camMode());
  if (m === 'wide') return true; if (m === 'close' || !G) return false;
  const st = G.state;
  if (st === 'PLAY_SELECT' || st === 'PRE_SNAP' || st === 'REPLAY' || st === 'LIVEDC' || st === 'WATCH' || st === 'CONV_CHOICE') return true;
  if (st === 'LIVE' && G.play && G.play.type === 'pass') {
    const B = G.ball; if (!B) return false;
    if (B.state === 'air' && !B.kick) return true;
    return B.state === 'held' && B.holder && B.holder.role === 'QB' && !G.thrown;
  }
  return false;
}
function sx(x) { return VIEW.W / 2 + (x - G.camX) * VIEW.ppy; }
function sy(y) { return VIEW.H * LIVE.CAM_FRAC - (y - G.camY) * VIEW.ppy; }
function wx(px) { return G.camX + (px - VIEW.W / 2) / VIEW.ppy; }
function wy(py) { return G.camY + (VIEW.H * LIVE.CAM_FRAC - py) / VIEW.ppy; }
// Safety net: if a step or a frame ever fails, or the camera goes bad, put the game back in a playable state
// instead of leaving a blank field on screen.
function gameRecover(err) {
  try {
    const msg = err ? String(err && err.stack || err).slice(0, 400) : 'bad camera';
    try { localStorage.setItem('cgl_lasterr', new Date().toISOString() + ' ' + (G && G.state) + ' ' + msg); } catch (e) {}
    if (!G) return;
    VIEW.recovers = (VIEW.recovers || 0) + 1;
    if (!isFinite(G.camY)) G.camY = G.drive && isFinite(G.drive.los) ? G.drive.los : 30;
    if (!isFinite(G.camX)) G.camX = 26.67;
    if (!isFinite(VIEW.ppy) || VIEW.ppy <= 0) VIEW.ppy = VIEW.ppyClose || 11;
    if (!err) return;                                  // just the camera: fixed
    if (G.def) { G.def = null; DEF.restore(); }
    G.settle = null; G.defWait = null; G.paused = false;
    UI.html('#gOverlay', ''); $('#pauseOverlay').hidden = true;
    if (VIEW.recovers > 6) return;                     // don't loop forever on a persistent error
    UI.toast('Recovered from a glitch');
    const los = G.drive && isFinite(G.drive.los) ? clamp(G.drive.los, 5, 95) : 35;
    G.state = 'BETWEEN'; newUserDrive(los);
  } catch (e) {}
}
// slow motion while a pass is in the air: always for your CATCH timing; on defense (SWAT) only when one of
// your defenders can actually make a play on it, not when the receiver is wide open (Suggestion #37)
function passSlowMo() {
  const B = G.ball; if (!B || B.state !== 'air' || G.state !== 'LIVE') return false;
  if (B.timing) return true;
  if (!B.dtiming) return false;
  if (B.covered == null || (B.covT = (B.covT || 0) + 1) % 6 === 0)
    B.covered = G.ents.some(d => d.side === 'D' && (Math.hypot(d.x - B.tx, d.y - B.ty) < 4 || (B.target && v2.dist(d, B.target) < 2.5)));
  return B.covered;
}
function loop(ts) {
  if (!VIEW.running) return;
  requestAnimationFrame(loop);
  const now = ts / 1000; let frame = Math.min(0.25, now - (VIEW.last || now)); VIEW.last = now;
  if (G && !G.paused) {
    const slow = passSlowMo() ? 0.4 : 1;
    VIEW.tscale = (VIEW.tscale || 1) + (slow - (VIEW.tscale || 1)) * 0.25;
    if (!isFinite(VIEW.acc) || !isFinite(VIEW.tscale)) { VIEW.acc = 0; VIEW.tscale = 1; }
    VIEW.acc += frame * VIEW.tscale;
    try { while (VIEW.acc >= 1 / 60) { tick(1 / 60); VIEW.acc -= 1 / 60; } } catch (err) { VIEW.acc = 0; gameRecover(err); }
  }
  if (G) {
    if (!isFinite(G.camY) || !isFinite(G.camX) || !isFinite(VIEW.ppy)) gameRecover(null);
    try { render(); } catch (err) { gameRecover(err); }
  }
}
function tick(dt) {
  G.stateT += dt;
  if (G.state === 'PRE_SNAP') {
    const k = Math.min(1, G.stateT / 0.6), e2 = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    for (const e of G.ents) if (e.tx != null) { e.ax = e.ax ?? e.x; e.ay = e.ay ?? e.y; e.x = e.ax + (e.tx - e.ax) * e2; e.y = e.ay + (e.ty - e.ay) * e2; }
    if (G.motion && !G.motion.done) motionStep(dt);
    else if (G.def && G.def.count != null) { G.def.count -= dt; if (G.def.count <= 0) snap(); }   // defensive snap count
  } else if (G.state === 'LIVE') stepLive(dt);
  else if (G.state === 'DEAD') { settleStep(dt); if (G.stateT >= LIVE.DEAD_T) evalDeadBall(); }
  else if (G.state === 'SCORE') { settleStep(dt); if (G.stateT >= LIVE.SCORE_T) startConversion(); }
  else if (G.state === 'KICK_AIM') kickAimStep(dt);
  else if (G.state === 'KICK_FLIGHT') kickFlightStep(dt);
  else if (G.state === 'PUNT_RET') puntReturnStep(dt);
  else if (G.state === 'RETURN') stepReturn(dt);
  else if (G.state === 'RET_DEAD') { settleStep(dt); if (G.stateT >= G.ret.hold) finishReturn(); }
  else if (G.state === 'CONV_DONE') { settleStep(dt); if (G.stateT >= 2.0) finishConversion(); }
  else if (G.state === 'CONV_CHOICE' || G.state === 'OPP_DRIVE' || G.state === 'DEF_CALL' || G.state === 'PEN_CHOICE') settleStep(dt);
  else if (G.state === 'DEF_END') { settleStep(dt); DEF.waitStep(); }
  else if (G.state === 'TURNOVER') { settleStep(dt); if (G.stateT >= LIVE.TURNOVER_T) { G.state = 'BETWEEN'; endUserDrive(G.toKind, G.toSpot); } }
  else if (G.state === 'REPLAY') H2H.replayStep(dt);
  else if (G.state === 'LIVEDC') H2H.liveStep(dt);
  if (G.h2h && G.state !== 'REPLAY') H2H.tick(dt);
  // camera zoom eases between wide (whole field width) and close
  if (VIEW.ppyWide) { const tz = camWide() ? VIEW.ppyWide : VIEW.ppyClose; VIEW.ppy += (tz - VIEW.ppy) * 0.09; if (Math.abs(tz - VIEW.ppy) < 0.01) VIEW.ppy = tz; }
  // camera
  let target = G.ball ? G.ball.y : G.drive ? G.drive.los : 30;
  if (!(VIEW.frameN = (VIEW.frameN || 0) + 1) || VIEW.frameN % 20 === 0) { const ab = document.getElementById('actBar'); if (ab) VIEW.botPad = Math.max(96, ab.offsetHeight ? ab.offsetHeight + 12 : 110); }
  // look downfield while the QB holds the ball so routes stay on screen
  const qbHolding = G.ball && G.ball.state === 'held' && G.ball.holder && G.ball.holder.role === 'QB' && !G.thrown;
  if (G.state === 'PRE_SNAP' || (G.state === 'LIVE' && qbHolding && G.drive && G.ball.y <= G.drive.los + 0.5)) target += LIVE.LOOK_AHEAD;
  // before the snap keep the line and the backfield above the bottom panel (the defensive playbook strip is tall)
  if (G.state === 'PRE_SNAP' && G.drive && VIEW.ppy) {
    const botPad0 = VIEW.botPad || 110, maxCam = G.drive.los - (G.def ? 7.5 : 5) + (VIEW.H - botPad0 - 8 - VIEW.H * LIVE.CAM_FRAC) / VIEW.ppy;
    if (target > maxCam) target = maxCam;
  }
  G.camY += (target - G.camY) * LIVE.CAM_LERP;
  // keep both end zones fully visible between the scoreboard and the play buttons
  const topPad = (VIEW.safeTop || 0) + LIVE.HUD_PX, botPad = VIEW.botPad || 110, F = VIEW.H * LIVE.CAM_FRAC;
  const hiCam = 121 - (F - topPad) / VIEW.ppy, loCam = -1 + (VIEW.H - botPad - F) / VIEW.ppy;
  G.camY = hiCam >= loCam ? clamp(G.camY, loCam, hiCam) : (hiCam + loCam) / 2;
  const tx = (G.ball && VIEW.ppy > VIEW.ppyWide + 1.5) ? G.ball.x : 26.67, halfW = VIEW.W / 2 / VIEW.ppy;
  G.camX += (tx - G.camX) * LIVE.CAM_LERP;
  G.camX = halfW * 2 >= LIVE.FIELD_W + 4 ? LIVE.FIELD_W / 2 : clamp(G.camX, -2 + halfW, LIVE.FIELD_W + 2 - halfW);
  for (const p of G.particles) { p.life -= dt; p.vy += (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.rot != null) p.rot += dt * 8; }
  G.particles = G.particles.filter(p => p.life > 0);
  for (const b of G.banners) b.t += dt; G.banners = G.banners.filter(b => b.t < 0.28 + b.hold + 0.2);
  for (const f of G.flash) f.t += dt; G.flash = G.flash.filter(f => f.t < 1);
  if (G.shake > 0) G.shake -= dt;
  if (G.state === 'LIVE' || G.state === 'PRE_SNAP') UI.gameHudTick();
  DEF.syncSwitch();
}
function render() {
  const { ctx, W, H, dpr, ppy } = VIEW;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#14532D'; ctx.fillRect(0, 0, W, H);
  let ox = 0, oy = 0;
  if (G.shake > 0) { const a = G.shakeAmp * (G.shake / 0.18); ox = rf(-a, a); oy = rf(-a, a); }
  ctx.save(); ctx.translate(ox, oy);
  drawField(ctx, W, H, ppy);
  if (G.drive) {
    // LOS & first-down lines
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#3B82F6'; ctx.beginPath(); ctx.moveTo(sx(0), sy(G.drive.los)); ctx.lineTo(sx(LIVE.FIELD_W), sy(G.drive.los)); ctx.stroke();
    if (G.drive.firstLine < 110) { ctx.strokeStyle = '#FACC15'; ctx.beginPath(); ctx.moveTo(sx(0), sy(G.drive.firstLine)); ctx.lineTo(sx(LIVE.FIELD_W), sy(G.drive.firstLine)); ctx.stroke(); }
  }
  // routes pre-snap (not the other team's: on defense you have to read it)
  if (G.state === 'PRE_SNAP' && !G.def) {
    ctx.save(); ctx.setLineDash([6, 4]); ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2;
    for (const e of G.ents) if (e.route && e.tx != null) {
      const pts = [{ x: e.tx, y: e.ty }, ...e.route]; ctx.beginPath(); ctx.moveTo(sx(pts[0].x), sy(pts[0].y));
      for (const p of pts.slice(1)) ctx.lineTo(sx(p.x), sy(p.y)); ctx.stroke();
      const a = pts[pts.length - 2], b = pts[pts.length - 1], ang = Math.atan2(sy(b.y) - sy(a.y), sx(b.x) - sx(a.x));
      ctx.setLineDash([]); ctx.beginPath(); ctx.moveTo(sx(b.x), sy(b.y)); ctx.lineTo(sx(b.x) - 9 * Math.cos(ang - 0.5), sy(b.y) - 9 * Math.sin(ang - 0.5)); ctx.moveTo(sx(b.x), sy(b.y)); ctx.lineTo(sx(b.x) - 9 * Math.cos(ang + 0.5), sy(b.y) - 9 * Math.sin(ang + 0.5)); ctx.stroke(); ctx.setLineDash([6, 4]);
    }
    ctx.restore();
  }
  // players
  const r = LIVE.R * ppy * 1.08;
  G.badges = [];
  for (const e of G.ents) {
    const x = sx(e.x), gy = sy(e.y), y = gy - (e.hop || 0) * ppy * 0.55;
    // Suggestion #50: the receiver numbers also show before the snap (your pass plays), and on defense on the
    // offense's receivers (every play, so they don't give away run or pass) until the ball is thrown or handed off
    const isRec = e.side === 'O' && (/^WR\d$/.test(e.role) || e.role === 'RB');
    const offBadge = !G.def && !G.watching && G.play && G.play.type === 'pass' && !e.blocker && ((G.state === 'LIVE' && G.canPass && !G.thrown) || G.state === 'PRE_SNAP');
    const defBadge = !!G.def && (G.state === 'PRE_SNAP' || (G.state === 'LIVE' && !G.thrown && !G.handed));
    if (isRec && (offBadge || defBadge)) {
      const n = e.role === 'RB' ? 4 : e.role === 'WR4' ? 5 : +e.role[2];
      const covered = defBadge ? false : G.state === 'LIVE' && G.ents.some(d => d.side === 'D' && v2.dist(d, e) < 2);
      const dy = defBadge ? 1.7 * ppy : -1.9 * ppy;   // on defense the number sits behind him, clear of the corner in his face
      const bx = clamp(x, 18, W - 18), by = clamp(y + dy, VIEW.safeTop + 96, H - 18), off = bx !== x || by !== y + dy;
      G.badges.push({ e, x: bx, y: by, n, covered, off, def: defBadge, pre: G.state === 'PRE_SNAP' });
    }
    if (y < -40 || y > H + 40 || x < -40 || x > W + 40) continue;
    // Suggestion #52: a player keeps the jersey he had when he took the field; the defense/offense flags flip a moment
    // before the players leave at a change of possession, which used to repaint everyone in the other team's colors
    if (e.uniU == null || e.replay) e.uniU = (e.side === 'O') !== !!(G.watching || G.def);
    const u = e.uniU ? G.uni.user : G.uni.opp;
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(x + 0.2 * ppy, gy + 0.3 * ppy, r, r * 0.8, 0, 0, 7); ctx.fill();
    if (e === G.ctrl && (G.state === 'LIVE' || G.state === 'PRE_SNAP' || G.state === 'RETURN' || G.state === 'LIVEDC')) {
      ctx.strokeStyle = '#FACC15'; ctx.globalAlpha = 0.5 + 0.5 * (0.5 + 0.5 * Math.sin(performance.now() / 1000 * Math.PI * 4)); ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(x, y, 1.4 * ppy, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
    }
    // Suggestion #65: a special move shows as a colored ring around the runner (red = truck, blue = stiff arm,
    // green = juke, purple = spin, cyan = dead leg) instead of a line sticking out of him
    // Suggestion #66: only while the ball is live; move timers stop ticking once the play is dead (TD, tackle, PAT),
    // so a move made on the last snap would otherwise leave its ring stuck on the player
    const ballLive = G.state === 'LIVE' || G.state === 'RETURN' || G.state === 'PUNT_RET';
    const mv = !ballLive ? null : e.move && e.move.t < e.move.dur ? e.move : e.jukeT > 0 ? { type: 'juke', t: 0, dur: 1 } : null;
    if (mv && MOVE_INFO[mv.type]) {
      const col = MOVE_INFO[mv.type][2], k = clamp(mv.t / mv.dur, 0, 1), rr = r * (1.45 + 0.25 * k);
      ctx.globalAlpha = 0.28 * (1 - k * 0.6); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, rr, 0, 7); ctx.fill();
      ctx.globalAlpha = 1 - k * 0.5; ctx.strokeStyle = col; ctx.lineWidth = Math.max(2.5, 0.16 * ppy); ctx.beginPath(); ctx.arc(x, y, rr, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
    }
    ctx.fillStyle = u.body; ctx.strokeStyle = darken(u.body === '#F8FAFC' ? '#94A3B8' : u.body, 0.35); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke();
    let hfx = e.fx, hfy = e.fy; if (e.move && e.move.type === 'spin') { const an = e.move.t / e.move.dur * Math.PI * 2, ca = Math.cos(an), sa = Math.sin(an); hfx = e.fx * ca - e.fy * sa; hfy = e.fx * sa + e.fy * ca; }
    const hx = x + hfx * 0.3 * ppy, hy = y - hfy * 0.3 * ppy;
    // jersey number: small, on the back half of the jersey (behind the helmet), drawn first so the helmet stays on top
    ctx.fillStyle = u.num; ctx.font = `800 ${Math.max(6, 0.46 * ppy)}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(e.p.jersey, x - hfx * 0.5 * ppy, y + hfy * 0.5 * ppy);
    ctx.fillStyle = u.helmet; ctx.beginPath(); ctx.arc(hx, hy, 0.55 * ppy, 0, 7); ctx.fill();
    if (u.rim) { ctx.strokeStyle = u.rim; ctx.lineWidth = Math.max(1, 0.08 * ppy); ctx.stroke(); }
    ctx.strokeStyle = u.stripe; ctx.lineWidth = Math.max(1.5, 0.12 * ppy); ctx.beginPath(); ctx.moveTo(hx - e.fx * 0.5 * ppy, hy + e.fy * 0.5 * ppy); ctx.lineTo(hx + e.fx * 0.5 * ppy, hy - e.fy * 0.5 * ppy); ctx.stroke();
    if (G.state === 'LIVE' && G.play && ((G.play.type === 'option' && !G.optionDone) || (G.play.type === 'pitchOption' && G.optionPitchOpen)) && !G.handed && e.role === 'RB') {
      ctx.fillStyle = '#FACC15'; ctx.font = `900 ${Math.max(9, 0.7 * ppy)}px system-ui`; ctx.fillText(G.play.type === 'option' ? 'HAND OFF' : 'PITCH', x, y - 1.9 * ppy);
    }
  }
  // ball-carrier marker: a little football + arrow above whoever has the ball (live plays and returns)
  if ((G.state === 'LIVE' || G.state === 'RETURN' || G.state === 'REPLAY') && G.ball && G.ball.state === 'held' && G.ball.holder) {
    const h = G.ball.holder, x = sx(h.x), y = sy(h.y) - (h.hop || 0) * ppy * 0.55, bob = Math.sin(performance.now() / 1000 * Math.PI * 3) * 2;
    const s = Math.max(11, 0.6 * ppy), my = y - Math.max(r, 8) - s * 1.7 + bob;
    if (x > -20 && x < W + 20 && my > -20 && my < H + 20) {
      ctx.save();
      ctx.fillStyle = '#F8FAFC'; ctx.strokeStyle = 'rgba(15,23,42,.85)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, my + s * 1.05); ctx.lineTo(x - s * 0.55, my + s * 0.45); ctx.lineTo(x + s * 0.55, my + s * 0.45); ctx.closePath(); ctx.stroke(); ctx.fill();
      ctx.fillStyle = '#92400E'; ctx.beginPath(); ctx.ellipse(x, my - s * 0.2, s * 1.05, s * 0.62, 0, 0, 7); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#F8FAFC'; ctx.lineWidth = Math.max(1.2, s * 0.14);
      ctx.beginPath(); ctx.moveTo(x - s * 0.4, my - s * 0.2); ctx.lineTo(x + s * 0.4, my - s * 0.2);
      for (let i = -1; i <= 1; i++) { ctx.moveTo(x + i * s * 0.2, my - s * 0.38); ctx.lineTo(x + i * s * 0.2, my - s * 0.02); }
      ctx.stroke(); ctx.restore();
    }
  }
  // receiver badges (clamped to the screen edge when off-screen, and tappable)
  for (const b of G.badges) {
    const rad = Math.max(13, 0.75 * ppy);
    ctx.globalAlpha = b.covered ? 0.45 : 1;
    if (b.pre || b.def) ctx.globalAlpha = 0.8;
    ctx.fillStyle = b.def ? '#F8FAFC' : '#FACC15'; ctx.beginPath(); ctx.arc(b.x, b.y, rad, 0, 7); ctx.fill();
    if (b.off) { ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 2; ctx.stroke(); }
    ctx.fillStyle = '#0F172A'; ctx.font = `900 ${rad * 1.2}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(b.off ? (b.x < 30 ? '◂' : b.x > W - 30 ? '▸' : '') + b.n : b.n, b.x, b.y + 1); ctx.globalAlpha = 1;
  }
  // catch timing ring: shrinks onto the landing spot; tap CATCH as it closes
  if (G.ball && G.ball.state === 'air' && (G.ball.timing || G.ball.dtiming) && G.state === 'LIVE') {
    const B = G.ball, left = B.dur - B.t, cx = sx(B.tx), cy = sy(B.ty), r0 = 1.1 * ppy, pr = (B.timing || B.dtiming).press;
    const zone = left <= 0.13 ? '#22C55E' : left <= 0.3 ? '#FACC15' : '#F8FAFC';
    ctx.save(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(cx, cy, r0, 0, 7); ctx.stroke();
    if (pr == null) { ctx.strokeStyle = zone; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, cy, r0 + Math.max(0, left) * 7 * ppy, 0, 7); ctx.stroke(); }
    else { const g = pr - B.dur >= -0.13 ? '#22C55E' : pr - B.dur >= -0.3 ? '#FACC15' : '#EF4444'; ctx.fillStyle = g; ctx.globalAlpha = 0.35; ctx.beginPath(); ctx.arc(cx, cy, r0, 0, 7); ctx.fill(); }
    if (B.dtiming && pr == null) { ctx.globalAlpha = 1; ctx.fillStyle = '#F8FAFC'; ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 3; ctx.font = `900 ${Math.max(11, 0.7 * ppy)}px system-ui`; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.miterLimit = 2; ctx.strokeText('TAP TO SWAT', cx, cy - r0 - 6); ctx.fillText('TAP TO SWAT', cx, cy - r0 - 6); }
    ctx.restore();
  }
  // ball
  if (G.ball && G.ball.state !== 'dead') {
    const B = G.ball; const s = 1 + (B.h || 0) / (B.arc || 1) * 0.4;
    const bx = sx(B.x), by = sy(B.y) - (B.h || 0) * ppy * 0.25;
    if (B.state === 'air' || B.state === 'loose') { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(sx(B.x), sy(B.y), 0.35 * ppy, 0.2 * ppy, 0, 0, 7); ctx.fill(); }
    if (B.state === 'air' || B.state === 'loose' || B.state === 'tee' || G.state === 'PRE_SNAP' || G.state === 'PLAY_SELECT') {
      ctx.save(); ctx.translate(bx, by); ctx.rotate(B.rot != null ? B.rot : B.state === 'air' ? Math.atan2(B.ty - B.fy, B.tx - B.fx) * -1 + Math.PI / 2 + (B.kick ? B.spin : 0) : B.state === 'loose' ? B.spin : 0); ctx.scale(s, s);
      ctx.fillStyle = '#8B4513'; ctx.beginPath(); ctx.ellipse(0, 0, 0.32 * ppy, 0.5 * ppy, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1.2; const sp = Math.sin(B.spin || 0) * 0.12 * ppy;
      ctx.beginPath(); ctx.moveTo(sp, -0.2 * ppy); ctx.lineTo(sp, 0.2 * ppy); ctx.stroke(); ctx.restore();
    }
  }
  // particles
  for (const p of G.particles) { ctx.globalAlpha = Math.max(0, p.life / p.max); ctx.fillStyle = p.color; const s = p.size * ppy; ctx.save(); ctx.translate(sx(p.x), sy(p.y)); if (p.rot != null) ctx.rotate(p.rot); ctx.fillRect(-s / 2, -s / 2, s, s * (p.rot != null ? 0.5 : 1)); ctx.restore(); }
  ctx.globalAlpha = 1;
  for (const f of G.flash) { ctx.globalAlpha = 1 - f.t; ctx.fillStyle = f.color; ctx.font = `900 italic ${Math.max(12, 0.9 * ppy)}px system-ui`; ctx.textAlign = 'center'; ctx.strokeStyle = '#0F172A'; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.miterLimit = 2; const y = sy(f.y) - f.t * 30; ctx.strokeText(f.text, sx(f.x), y); ctx.fillText(f.text, sx(f.x), y); }
  ctx.globalAlpha = 1;
  ctx.restore();
  drawWeather(ctx, W, H);
  drawJoystick(ctx);
  drawKickMeter(ctx, W, H);
  drawBanners(ctx, W, H);
  drawHUD(ctx, W);
  drawWeatherChip(ctx, W);
}
function drawField(ctx, W, H, ppy) {
  const y0 = Math.floor(wy(H)) - 1, y1 = Math.ceil(wy(0)) + 1;
  // stripes every 5 yd
  for (let y = Math.max(10, Math.floor(y0 / 5) * 5); y < Math.min(110, y1); y += 5) { ctx.fillStyle = (y / 5) % 2 ? '#2A7230' : '#2E7D32'; ctx.fillRect(sx(0), sy(y + 5), LIVE.FIELD_W * ppy, 5 * ppy + 1); }
  // end zones
  const ez = (yA, yB, col, team) => {
    ctx.fillStyle = col; ctx.fillRect(sx(0), sy(yB), LIVE.FIELD_W * ppy, (yB - yA) * ppy);
    ctx.save(); ctx.globalAlpha = 0.3; ctx.fillStyle = team.secondary; ctx.font = `900 italic ${5 * ppy}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(teamNick(team).toUpperCase(), sx(LIVE.FIELD_W / 2), sy((yA + yB) / 2)); ctx.restore();
  };
  ez(110, 120, '#0F172A', G.home); ez(0, 10, '#1E293B', G.away);
  // sidelines
  ctx.fillStyle = '#F5F5F5'; ctx.fillRect(sx(-0.5), sy(120), 0.5 * ppy, 120 * ppy); ctx.fillRect(sx(LIVE.FIELD_W), sy(120), 0.5 * ppy, 120 * ppy);
  ctx.fillRect(sx(0), sy(120), LIVE.FIELD_W * ppy, 0.5 * ppy); ctx.fillRect(sx(0), sy(0), LIVE.FIELD_W * ppy, 0.5 * ppy);
  drawGoalPosts(ctx, ppy);
  // midfield logo
  if (y0 < 56 && y1 > 44) drawLogo(ctx, G.home, sx(LIVE.FIELD_W / 2), sy(60), 12 * ppy, 0.35);
  // yard lines
  ctx.strokeStyle = 'rgba(245,245,245,.9)';
  for (let y = 10; y <= 110; y += 5) {
    if (y < y0 || y > y1) continue;
    ctx.lineWidth = y % 10 === 0 ? 3 : 1.5; ctx.beginPath(); ctx.moveTo(sx(0), sy(y)); ctx.lineTo(sx(LIVE.FIELD_W), sy(y)); ctx.stroke();
    if (y % 10 === 0 && y > 10 && y < 110) {
      const n = y <= 60 ? y - 10 : 110 - y;
      ctx.fillStyle = 'rgba(245,245,245,.9)'; ctx.font = `800 ${2 * ppy}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      for (const [xx, rot] of [[9, Math.PI / 2], [44.33, -Math.PI / 2]]) { ctx.save(); ctx.translate(sx(xx), sy(y)); ctx.rotate(rot); ctx.fillText(n, 0, 0); ctx.restore(); }
    }
  }
  ctx.fillStyle = 'rgba(245,245,245,.9)';
  for (let y = Math.max(11, Math.floor(y0)); y < Math.min(110, y1); y++) {
    if (y % 5 === 0) continue;
    for (const hx of [LIVE.HASH_L, LIVE.HASH_R, 0.3, LIVE.FIELD_W - 1]) ctx.fillRect(sx(hx), sy(y), 0.67 * ppy, 1.5);
  }
}
function drawJoystick(ctx) {
  if (!INPUT.active) return;
  ctx.globalAlpha = 0.35; ctx.fillStyle = '#F8FAFC'; ctx.beginPath(); ctx.arc(INPUT.ox, INPUT.oy, 52, 0, 7); ctx.fill();
  ctx.globalAlpha = 0.8; ctx.beginPath(); ctx.arc(INPUT.ox + INPUT.jx * 45, INPUT.oy - INPUT.jy * 45, 26, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
}
function easeOutBack(t) { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
function bannerLayout(ctx, text, W, small) {
  // Fit a banner inside the screen: wrap to at most 2 lines (break at " · " first), shrink if needed.
  const maxW = W - 48, font = s => `400 ${s}px Anton, Impact, system-ui, sans-serif`;
  const wrap = (s) => {
    ctx.font = font(s); const parts = text.split(' · '), lines = [];
    for (const part of parts) {
      let line = '';
      for (const w of part.split(' ')) { const t = line ? line + ' ' + w : w; if (line && ctx.measureText(t).width > maxW) { lines.push(line); line = w; } else line = t; }
      lines.push(line);
    }
    return lines;
  };
  let size = Math.min(small ? W * 0.06 : W * 0.12, small ? 22 : 54), lines = wrap(size);
  while (size > 14 && (lines.length > 2 || lines.some(l => ctx.measureText(l).width > maxW))) { size -= 2; lines = wrap(size); }
  ctx.font = font(size);
  return { size, lines, w: Math.min(maxW, Math.max(...lines.map(l => ctx.measureText(l).width))) };
}
function drawBanners(ctx, W, H) {
  let y0 = H * 0.36;
  G.banners.forEach((b) => {
    if (!b.lay || b.lay.W !== W) { b.lay = bannerLayout(ctx, b.text, W, b.small); b.lay.W = W; }
    const { size, lines, w } = b.lay, lh = size * 1.12, boxH = lines.length * lh + size * 0.35;
    let x = W / 2, a = 1;
    if (b.t < 0.28) x = -W / 2 + W * easeOutBack(b.t / 0.28);
    else if (b.t > 0.28 + b.hold) a = Math.max(0, 1 - (b.t - 0.28 - b.hold) / 0.2);
    const y = y0 + boxH / 2; y0 += boxH + 8;
    ctx.globalAlpha = a; ctx.font = `400 ${size}px Anton, Impact, system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const bw = Math.min(W - 16, w + 32);
    ctx.fillStyle = b.color; ctx.save(); ctx.translate(x, y); ctx.transform(1, 0, -0.12, 1, 0, 0); ctx.fillRect(-bw / 2, -boxH / 2, bw, boxH); ctx.restore();
    lines.forEach((l, i) => { const ly = y - (lines.length - 1) * lh / 2 + i * lh; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.miterLimit = 2; ctx.strokeStyle = '#0F172A'; ctx.strokeText(l, x, ly); ctx.fillStyle = '#FFFFFF'; ctx.fillText(l, x, ly); });
  });
  ctx.globalAlpha = 1;
}
function drawHUD(ctx, W) {
  const top = VIEW.safeTop + 8, m = 12, h = 64;
  ctx.fillStyle = 'rgba(15,23,42,.78)'; roundRect(ctx, m, top, W - 2 * m, h, 12); ctx.fill();
  const fmtClock = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const pill = (x, team, score, align) => {
    const w = Math.min(110, (W - 2 * m) * 0.32);
    ctx.fillStyle = team.primary; roundRect(ctx, align === 'l' ? x : x - w, top + 8, w, 30, 15); ctx.fill();
    drawLogo(ctx, team, align === 'l' ? x + 16 : x - w + 16, top + 23, 22);
    ctx.fillStyle = contrast(team.primary, '#FFFFFF') >= 3 ? '#FFFFFF' : '#0F172A'; ctx.font = '800 15px system-ui'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.fillText(team.abbr, (align === 'l' ? x : x - w) + 32, top + 24);
    ctx.textAlign = 'right'; ctx.font = '900 18px system-ui'; ctx.fillText(score, (align === 'l' ? x + w : x) - 10, top + 24);
  };
  pill(m + 8, G.user, G.score.user, 'l'); pill(W - m - 8, G.opp, G.score.opp, 'r');
  const low = G.clock < 30;
  ctx.textAlign = 'center'; ctx.font = '900 22px system-ui'; ctx.fillStyle = low ? '#EF4444' : '#F8FAFC';
  if (low) ctx.globalAlpha = 0.6 + 0.4 * Math.abs(Math.sin(performance.now() / 300));
  ctx.fillText(fmtClock(G.clock), W / 2, top + 22); ctx.globalAlpha = 1;
  const half = G.ot ? 'OT' : (G.half === 1 ? '1st' : '2nd');
  if (G.isPlayoff && G.g && G.g.label) {   // Suggestion #57: playoff games wear gold
    ctx.strokeStyle = '#FACC15'; ctx.lineWidth = 2; roundRect(ctx, m, top, W - 2 * m, h, 12); ctx.stroke();
    const lbl = G.g.label.replace('Divisional round', 'Divisional').replace('Conference final', 'Conf. final').replace('Continental Cup', 'Cup final').toUpperCase();
    ctx.font = '800 10px system-ui'; ctx.fillStyle = '#FACC15'; ctx.fillText(lbl + ' · ' + half, W / 2, top + 40);
  } else { ctx.font = '700 12px system-ui'; ctx.fillStyle = '#94A3B8'; ctx.fillText(half, W / 2, top + 40); }
  if (G.drive) {
    const d = G.drive, togo = d.firstLine >= 110 ? 'Goal' : Math.max(1, Math.round(d.firstLine - d.los));
    const yl = d.los <= 60 ? 'OWN ' + Math.round(d.los - 10) : 'OPP ' + Math.round(110 - d.los);
    ctx.font = '800 13px system-ui'; ctx.fillStyle = '#FACC15'; ctx.textAlign = 'left';
    ctx.fillText(d.conv ? (d.conv === 'xp' ? 'Extra point' : '2-pt try') : `${ordinal(Math.min(d.down, 4))} & ${togo}`, m + 12, top + 52);
    ctx.textAlign = 'center'; ctx.fillStyle = '#F8FAFC'; ctx.fillText(yl, W / 2, top + 56);
    ctx.textAlign = 'right'; ctx.fillStyle = '#94A3B8'; ctx.fillText(G.play && G.state !== 'PLAY_SELECT' ? (G.def ? (G.state === 'PRE_SNAP' ? 'DEF · ' + DEF.playOf(G.def).toUpperCase() : G.play.name) : G.play.name) : '', W - m - 12, top + 52);
  } else if (G.play && G.play.type === 'return') { ctx.font = '800 13px system-ui'; ctx.fillStyle = '#FACC15'; ctx.textAlign = 'center'; ctx.fillText(G.play.name, W / 2, top + 56); }
}
function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

/* =====================================================================
   INPUT
   ===================================================================== */
function setupGameInput(cv) {
  const zone = (x, y) => y > VIEW.H * 0.38;
  cv.addEventListener('pointerdown', ev => {
    AUDIO.init();
    if (!G || G.paused) return;
    const x = ev.clientX, y = ev.clientY;
    if (G.state === 'KICK_AIM') { kickTap(); return; }
    if (G.def && G.state === 'PRE_SNAP') { if (DEF.pickAt({ x: wx(x), y: wy(y) })) return; }
    if (G.state === 'LIVE' && G.ball && G.ball.state === 'air' && G.ball.timing) { catchPress(); return; }
    if (G.state === 'LIVE' && G.ball && G.ball.state === 'air' && G.ball.dtiming && G.ball.dtiming.press == null) { swatPress(); if (!(UI.dpadOn === false && zone(x, y))) return; }   // any tap on the field swats (#46); with the drag stick on, the tap still starts the stick
    if (G.state === 'LIVE' && !G.def) {
      // tap a receiver?
      const w = { x: wx(x), y: wy(y) };
      const qb = ent('QB');
      if (G.ball.state === 'held' && G.ball.holder === qb && G.badges && G.badges.length) {
        const hit = G.badges.map(b => [b, Math.hypot(b.x - x, b.y - y)]).filter(a => a[1] < 34).sort((a, b) => a[1] - b[1])[0];
        if (hit) { throwTo(hit[0].e); return; }
      }
      if (G.ball.state === 'held' && G.ball.holder === qb && !G.handed) {
        const cands = G.ents.filter(e => e.side === 'O' && (e.role.startsWith('WR') || e.role === 'RB') && Math.hypot(e.x - w.x, e.y - w.y) < 2.5);
        if (cands.length) { throwTo(cands.sort((a, b) => Math.hypot(a.x - w.x, a.y - w.y) - Math.hypot(b.x - w.x, b.y - w.y))[0]); return; }
      }
    }
    // steering is on the move pad; the old drag-anywhere stick only works if the pad is turned off (pause menu)
    if ((G.state === 'LIVE' || G.state === 'PRE_SNAP' || G.state === 'RETURN') && zone(x, y) && !INPUT.active && UI.dpadOn === false) {
      INPUT.active = true; INPUT.id = ev.pointerId; INPUT.ox = x; INPUT.oy = y; INPUT.jx = 0; INPUT.jy = 0;
      try { cv.setPointerCapture(ev.pointerId); } catch (e) {}
    }
  });
  cv.addEventListener('pointermove', ev => {
    if (!INPUT.active || ev.pointerId !== INPUT.id) return;
    let dx = (ev.clientX - INPUT.ox) / 45, dy = -(ev.clientY - INPUT.oy) / 45; const l = Math.hypot(dx, dy);
    if (l > 1) { dx /= l; dy /= l; INPUT.ox = ev.clientX - dx * 45; INPUT.oy = ev.clientY + dy * 45; }   // drag the stick's center along
    if (l < 0.1) { dx = 0; dy = 0; }
    INPUT.jx = dx; INPUT.jy = dy;
  });
  const up = ev => { if (ev.pointerId === INPUT.id) { INPUT.active = false; INPUT.jx = 0; INPUT.jy = 0; INPUT.id = null; } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  // typing in a text box (suggestions, play designer names) must not drive the game: space, P, Q, 1-4...
  const typing = ev => { const t = ev.target; return !!t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || '')); };
  window.addEventListener('keydown', ev => {
    if (!G || !VIEW.running || typing(ev)) return;
    INPUT.keys[ev.key.toLowerCase()] = true; updateKeys();
    const k = ev.key.toLowerCase();
    if (k === ' ') { ev.preventDefault(); if (G.state === 'PRE_SNAP' || G.state === 'KICK_AIM') snap(); else if (G.ball && G.ball.state === 'air' && G.ball.timing) catchPress(); else if (G.def && !swatPress()) DEF.pad('stiff'); else doJuke(); }
    if (k === 'z' && G.def) DEF.switchBtn();
    const mk = { q: ['juke', -1], e: ['juke', 1], r: ['truck'], f: ['spin'], c: ['deadleg'], x: ['stiff'] }[k]; if (mk && (G.state === 'LIVE' || G.state === 'RETURN')) { if (G.def) DEF.pad(mk[0], mk[1]); else doMove(mk[0], mk[1]); }
    if (['1', '2', '3', '4', '5'].includes(k) && G.state === 'LIVE' && !G.def) { const e = ent(k === '4' ? 'RB' : k === '5' ? 'WR4' : 'WR' + k); if (e) throwTo(e); }
    if (k === 'p' || k === 'escape') UI.togglePause();
  });
  window.addEventListener('keyup', ev => { if (typing(ev)) return; INPUT.keys[ev.key.toLowerCase()] = false; updateKeys(); });
}
function updateKeys() {
  const k = INPUT.keys;
  INPUT.kx = (k['d'] || k['arrowright'] ? 1 : 0) - (k['a'] || k['arrowleft'] ? 1 : 0);
  INPUT.ky = (k['w'] || k['arrowup'] ? 1 : 0) - (k['s'] || k['arrowdown'] ? 1 : 0);
}
