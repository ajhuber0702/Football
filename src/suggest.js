/* =====================================================================
   SUGGESTIONS BOX — ideas and bug reports go to the game's server
   (/api/suggest). If the phone is offline they wait on the device and
   send next time. Opened from the menu and the pause screen.
   ===================================================================== */
const SUGGEST = {
  URL: '/api/suggest',
  KINDS: [['idea', 'Idea'], ['bug', 'Bug'], ['balance', 'Balance'], ['look', 'Look & feel']],
  name() { try { return localStorage.getItem('cgl_sugname') || ''; } catch (e) { return ''; } },
  queue() { try { return JSON.parse(localStorage.getItem('cgl_sugq') || '[]') || []; } catch (e) { return []; } },
  saveQueue(q) { try { localStorage.setItem('cgl_sugq', JSON.stringify(q.slice(-20))); } catch (e) {} },
  sent() { try { return JSON.parse(localStorage.getItem('cgl_sugsent') || '[]') || []; } catch (e) { return []; } },
  // where the player is, so a bug can be found
  meta() {
    let lastErr = ''; try { lastErr = localStorage.getItem('cgl_lasterr') || ''; } catch (e) {}
    const t = typeof S !== 'undefined' && S && S.teams ? S.teams[S.user] : null;
    return {
      where: typeof G !== 'undefined' && G ? `in game: ${G.state}${G.def ? ' (defense)' : ''}${G.play ? ' · ' + G.play.name : ''}` : `menu: ${UI.tab || ''}`,
      season: S && S.season, week: S && S.week, phase: S && S.phase, team: t ? t.abbr : '',
      screen: `${innerWidth}x${innerHeight}`, ua: navigator.userAgent.slice(0, 160),
      ver: window.APP_VER || '', build: (document.querySelector('meta[name="cgl-build"]') || {}).content || '', lastErr: lastErr.slice(0, 600),
    };
  },
  open(kind) {
    const sel = kind || 'idea', sent = SUGGEST.sent().slice(-5).reverse(), q = SUGGEST.queue();
    UI.sheet(`<h3>Suggestions</h3>
      <p class="muted small">Ideas, bugs, balance or looks. Each one goes straight to the build queue; changes get made and pushed to the app.</p>
      <div class="sugkinds">${SUGGEST.KINDS.map(([k, l]) => `<button class="chip ${k === sel ? 'on' : ''}" onclick="SUGGEST.pickKind('${k}')">${l}</button>`).join('')}</div>
      <textarea id="sugText" class="input" rows="5" maxlength="4000" placeholder="What should change? Be as specific as you like, e.g. 'Punt returns are too easy: the coverage team is too slow.'"></textarea>
      <input id="sugName" class="input mt" maxlength="60" placeholder="Your name (optional)" value="${esc(SUGGEST.name())}">
      <label class="small row gap mt"><input type="checkbox" id="sugMeta" checked> Include where I am in the game (helps with bugs)</label>
      <button class="btn primary block mt" id="sugSend" onclick="SUGGEST.send()">Send suggestion</button>
      ${q.length ? `<div class="small muted mt">${q.length} waiting to send (no connection). <a href="#" onclick="SUGGEST.flush(true);return false">Try now</a></div>` : ''}
      ${sent.length ? `<div class="mt"><div class="small muted">Recently sent</div>${sent.map(s => `<div class="sugsent"><b>${esc(s.kind)}</b> ${esc(s.text.slice(0, 90))}${s.text.length > 90 ? '…' : ''}</div>`).join('')}</div>` : ''}
      <button class="btn ghost block mt" onclick="UI.closeSheet()">Close</button>`);
    SUGGEST._kind = sel;
  },
  pickKind(k) {
    SUGGEST._kind = k;
    document.querySelectorAll('.sugkinds .chip').forEach((b, i) => b.classList.toggle('on', SUGGEST.KINDS[i][0] === k));
  },
  async post(item) {
    const r = await fetch(SUGGEST.URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(item) });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  },
  async send() {
    const ta = $('#sugText'), text = (ta && ta.value || '').trim();
    if (text.length < 3) { UI.toast('Type your suggestion first'); return; }
    const name = ($('#sugName').value || '').trim(); try { localStorage.setItem('cgl_sugname', name); } catch (e) {}
    const item = { name, kind: SUGGEST._kind || 'idea', text, meta: $('#sugMeta').checked ? SUGGEST.meta() : {} };
    const btn = $('#sugSend'); if (btn) { btn.disabled = true; btn.textContent = 'Sending…'; }
    try { const j = await SUGGEST.post(item); SUGGEST.remember(item); UI.closeSheet(); UI.toast(j && (j.woke === 'fired' || j.woke === 'batched') ? 'Sent! Claude is on it' : 'Sent! Thanks'); }
    catch (e) { const q = SUGGEST.queue(); q.push(item); SUGGEST.saveQueue(q); UI.closeSheet(); UI.toast('No connection, it will send automatically later'); }
  },
  remember(item) { const s = SUGGEST.sent(); s.push({ kind: item.kind, text: item.text, at: Date.now() }); try { localStorage.setItem('cgl_sugsent', JSON.stringify(s.slice(-20))); } catch (e) {} },
  async flush(loud) {
    const q = SUGGEST.queue(); if (!q.length) return;
    const left = [];
    for (const item of q) { try { await SUGGEST.post(item); SUGGEST.remember(item); } catch (e) { left.push(item); } }
    SUGGEST.saveQueue(left);
    if (loud) { UI.toast(left.length ? 'Still no connection' : 'Sent!'); UI.closeSheet(); }
  },
};
// send anything that was waiting from last time
setTimeout(() => SUGGEST.flush(false), 4000);
