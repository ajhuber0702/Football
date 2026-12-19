/* =====================================================================
   WEATHER — every outdoor game gets conditions from the home city's
   climate and the time of season. Domes and arenas are always calm.
   Effects are deliberately small:
     rain  slicker ball (catches, fumbles, throws), a touch slower cuts
     snow  slower players, worse footing, shorter kicks
     wind  pushes passes and kicks (head/tail wind changes distance,
           crosswind pushes them sideways) for both teams; it blows toward
           one end, so it helps one side and hurts the other, and teams
           switch ends at the half
   The same league seed gives the same weather on every phone.
   ===================================================================== */
const WEATHER = {
  ICON: { dome: '🏟️', clear: '☀️', cloudy: '⛅', rain: '🌧️', snow: '❄️', wind: '💨' },
  LABEL: { dome: 'Indoors', clear: 'Clear', cloudy: 'Cloudy', rain: 'Rain', snow: 'Snow', wind: 'Windy' },
  climate(team) {
    if (team.climate) return team.climate;
    const s = (team.city + ' ' + (team.stadium || '')).toLowerCase();
    if (/dome|arena/.test(s)) return 'dome';
    if (/mesa|sun|ember|cinder|copper|high noon|canyon|dust/.test(s)) return 'desert';
    if (/port|bay|harbor|harbour|marsh|reef|wharf|dock|tide|lantern|river|delta|deep|lake|pier/.test(s)) return 'coastal';
    if (/prairie|west|range|plain|wind|thunder/.test(s)) return 'plains';
    if (/north|cedar|tamarack|pine|granite|iron|stone|black|ridge|summit|glen|crown|frost|timber|quarry|keep|bigfoot/.test(s)) return 'cold';
    return 'temperate';
  },
  hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; },
  forGame(g) {
    if (!g || typeof S === 'undefined' || !S) return { type: 'clear', temp: 65, mph: 0, wx: 0, wy: 0 };
    if (g._wx) return g._wx;
    const home = S.teams[g.home]; if (!home) return { type: 'clear', temp: 65, mph: 0, wx: 0, wy: 0 };
    const cl = WEATHER.climate(home);
    if (cl === 'dome') return { type: 'dome', temp: 72, mph: 0, wx: 0, wy: 0 };
    const seed = S.wxSeed != null ? S.wxSeed : (S.wxSeed = WEATHER.hash(Object.values(S.players).slice(0, 5).map(p => p.lastName).join()));
    let h = WEATHER.hash([seed, S.season, g.week, g.home, g.away].join('|'));
    const r = () => { h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0; return ((h ^= h >>> 16) >>> 0) / 4294967296; };
    const weeks = typeof seasonWeeks === 'function' ? seasonWeeks() : 14;
    const f = g.week ? clamp(g.week / weeks, 0, 1.2) : 0.5;       // 0 early season → 1 late (playoffs a bit colder still)
    const base = { desert: 90 - 24 * f, coastal: 66 - 26 * f, plains: 72 - 38 * f, cold: 62 - 42 * f, temperate: 70 - 32 * f }[cl];   // Suggestion #64: coastal winters a bit colder
    const temp = Math.round(base + (r() - 0.5) * 14);
    let mph = Math.round(r() * 12 + (cl === 'plains' || cl === 'coastal' ? 6 : 0) + (r() < 0.15 ? 8 : 0));
    const pRain = { desert: 0.05, coastal: 0.3, plains: 0.15, cold: 0.16, temperate: 0.22 }[cl];
    const pSnow = temp <= 33 ? (cl === 'cold' ? 0.36 : 0.22) : 0;
    let type = 'clear'; const x = r();
    // Suggestion #64: when it's cold enough the rain falls as snow instead (wet snow up to 36°F)
    if (x < pSnow) type = 'snow'; else if (x < pSnow + pRain) type = temp <= 36 ? 'snow' : 'rain';
    else if (mph >= 16) type = 'wind'; else if (r() < 0.3) type = 'cloudy';
    const ang = r() * Math.PI * 2;
    return { type, temp, mph, wx: Math.cos(ang), wy: Math.sin(ang), climate: cl };
  },
  text(w) {
    if (!w || w.type === 'dome') return 'Indoors · 72°F';
    return `${WEATHER.LABEL[w.type]} · ${w.temp}°F${w.mph >= 6 ? ' · wind ' + w.mph + ' mph' : ''}`;
  },
  short(w) { return w.type === 'dome' ? '🏟️' : `${WEATHER.ICON[w.type]} ${w.temp}°`; },
  // Suggestion #64: the conditions change players' ratings for the game (on top of the slick ball and footing below).
  // Players whose home stadium has this weather (the home team outdoors) are used to it and lose only half.
  RATING_MODS: {
    snow: { SPD: -3, ACC: -4, AGI: -5, CTH: -4, THA: -3, CAR: -3 },
    rain: { CTH: -4, CAR: -4, THA: -3, AGI: -2 },
    frigid: { THA: -2, CTH: -2, CAR: -1 },   // 20°F or colder: cold hands
    heat: { SPD: -1, ACC: -2 },              // 90°F or hotter: heavy legs late in drives
  },
  RNAME: { SPD: 'Speed', ACC: 'Accel', AGI: 'Agility', CTH: 'Catching', THA: 'Throw acc', CAR: 'Ball security' },
  ratingMods(w) {
    const m = {}; if (!w || w.type === 'dome') return m;
    const add = o => { for (const k in o) m[k] = (m[k] || 0) + o[k]; };
    if (WEATHER.RATING_MODS[w.type]) add(WEATHER.RATING_MODS[w.type]);
    if (w.temp <= 20) add(WEATHER.RATING_MODS.frigid);
    if (w.temp >= 90) add(WEATHER.RATING_MODS.heat);
    return m;
  },
  ratingAdj(w, k, homeTeam) { const v = WEATHER.ratingMods(w)[k]; return v ? (homeTeam ? Math.round(v / 2) : v) : 0; },
  modsText(w) {
    const m = WEATHER.ratingMods(w), ks = Object.keys(m); if (!ks.length) return '';
    return ks.map(k => `${WEATHER.RNAME[k] || k} ${m[k]}`).join(' · ');
  },
  // live-game multipliers
  fx(w) {
    const t = w ? w.type : 'clear';
    return {
      spd: t === 'snow' ? 0.94 : t === 'rain' ? 0.985 : 1,
      acc: t === 'snow' ? 0.84 : t === 'rain' ? 0.92 : 1,
      catch: t === 'rain' ? 0.06 : t === 'snow' ? 0.04 : 0,
      throwErr: t === 'rain' ? 1.18 : t === 'snow' ? 1.12 : 1,
      fumble: t === 'rain' ? 1.6 : t === 'snow' ? 1.3 : 1,
      kick: t === 'snow' ? 0.93 : t === 'rain' ? 0.97 : 1,
    };
  },
  // wind in the frame of whoever has the ball (their offense always goes "up"): it flips at halftime
  // when the teams switch ends, and flips again when the AI has the ball (playable defense draws the
  // field from their side), so a wind at your back is in their face.
  wind() { const w = G && G.wx; if (!w || !w.mph) return { x: 0, y: 0, mph: 0 }; const s = (G.half === 2 ? -1 : 1) * (G.def ? -1 : 1); return { x: w.wx * w.mph * s, y: w.wy * w.mph * s, mph: w.mph }; },
  // simulated drives (opponent drives in your game, and every sim game)
  simMods(w) {
    const m = { td: 0, fg: 0, to: 0 };
    if (!w) return m;
    if (w.type === 'rain') { m.td -= 0.02; m.to += 0.015; }
    if (w.type === 'snow') { m.td -= 0.03; m.to += 0.01; m.fg -= 0.02; }
    if (w.mph >= 15) { m.fg -= 0.03; m.td -= 0.01; }
    return m;
  },
};

/* ---------- drawing: rain streaks, snowflakes, a snowy field, the HUD chip ---------- */
const WXFX = { parts: [], type: null };
function drawWeather(ctx, W, H) {
  const w = G && G.wx; if (!w || (w.type !== 'rain' && w.type !== 'snow')) return;
  const n = w.type === 'rain' ? 90 : 70, wind = WEATHER.wind();
  if (WXFX.type !== w.type || WXFX.parts.length !== n) { WXFX.type = w.type; WXFX.parts = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, s: 0.6 + Math.random() * 0.8 })); }
  const ts = typeof VIEW !== 'undefined' && isFinite(VIEW.tscale) ? clamp(VIEW.tscale, 0.05, 1) : 1;   // slow-mo passes slow the weather too
  const dt = ts / 60, drift = wind.x * 3;
  if (w.type === 'snow') { ctx.fillStyle = 'rgba(241,245,249,.16)'; ctx.fillRect(0, 0, W, H); }
  ctx.save();
  if (w.type === 'rain') { ctx.strokeStyle = 'rgba(203,213,225,.45)'; ctx.lineWidth = 1.2; ctx.beginPath(); }
  else ctx.fillStyle = 'rgba(255,255,255,.85)';
  for (const p of WXFX.parts) {
    if (!G.paused) {
      if (w.type === 'rain') { p.y += 900 * p.s * dt; p.x += (drift + 120) * dt; }
      else { p.y += 60 * p.s * dt; p.x += (drift + Math.sin((p.y + p.s * 100) / 40) * 20) * dt; }
      if (p.y > H) { p.y = -10; p.x = Math.random() * W; } if (p.x > W + 10) p.x = -10; if (p.x < -10) p.x = W + 10;
    }
    if (w.type === 'rain') { ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 4 - drift * 0.03, p.y - 14 * p.s); }
    else { ctx.beginPath(); ctx.arc(p.x, p.y, 1.6 * p.s, 0, 7); ctx.fill(); }
  }
  if (w.type === 'rain') ctx.stroke();
  ctx.restore();
}
function drawWeatherChip(ctx, W) {
  const w = G && G.wx; if (!w) return;
  const wind = WEATHER.wind(), top = VIEW.safeTop + 8 + 64 + 6;
  const txt = w.type === 'dome' ? 'Indoors' : `${WEATHER.LABEL[w.type]} ${w.temp}°`;
  ctx.font = '700 12px system-ui'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const label = (WEATHER.ICON[w.type] || '') + ' ' + txt, lw = ctx.measureText(label).width + 4;   // measure the icon too (emoji are wide on iPhone)
  const windW = wind.mph >= 6 ? ctx.measureText(wind.mph + ' mph').width + 30 : 0;
  const tw = lw + windW + 18, x = 12;
  ctx.fillStyle = 'rgba(15,23,42,.78)'; roundRect(ctx, x, top, tw, 22, 11); ctx.fill();
  ctx.fillStyle = '#E2E8F0';
  ctx.fillText(label, x + 9, top + 11.5);
  if (wind.mph >= 6) {   // arrow shows which way it blows on screen (upfield is up)
    const ax = x + 9 + lw + 12, ay = top + 11, a = Math.atan2(-wind.y, wind.x);
    ctx.save(); ctx.translate(ax, ay); ctx.rotate(a); ctx.strokeStyle = '#FACC15'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-7, 0); ctx.lineTo(7, 0); ctx.moveTo(3, -4); ctx.lineTo(7, 0); ctx.lineTo(3, 4); ctx.stroke(); ctx.restore();
    ctx.fillStyle = '#FACC15'; ctx.fillText(wind.mph + ' mph', ax + 12, ay + 0.5);
  }
}
