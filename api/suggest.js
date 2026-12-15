// In-game suggestions box.
// POST /api/suggest  { name, kind, text, meta }                    -> { ok, id }      (anyone with the app)
// GET  /api/suggest?op=list&key=K[&status=new|all][&limit=50]     -> { items: [...] } (needs SUGGEST_KEY)
// GET  /api/suggest?op=mark&key=K&ids=1,2&status=done&note=...    -> { ok, n }       (needs SUGGEST_KEY)
// GET  /api/suggest?op=health                                      -> { ok, rows }
const { neon } = require('@neondatabase/serverless');
let ready = null;
function db() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  return url ? neon(url) : null;
}
async function setup(sql) {
  if (!ready) ready = (async () => {
    await sql`create table if not exists suggestions (
      id bigserial primary key, created timestamptz not null default now(),
      name text, kind text, body text not null, meta text,
      status text not null default 'new', note text, updated timestamptz)`;
  })().catch(e => { ready = null; throw e; });
  return ready;
}
// Wake Claude right away: fire the "Gridiron Franchise suggestions" routine through its API trigger.
// Set ROUTINE_FIRE_URL and ROUTINE_FIRE_TOKEN in Vercel (from claude.ai/code/routines -> the routine -> API trigger).
// Suggestions sent close together share one run: at most one fire every FIRE_GAP_MIN minutes
// (the routine's hourly schedule still picks up anything left over).
const FIRE_GAP_MIN = 4;
async function wakeClaude(sql, id, kind) {
  const url = process.env.ROUTINE_FIRE_URL, token = process.env.ROUTINE_FIRE_TOKEN;
  if (!url || !token) return 'off';
  await sql`create table if not exists suggest_state (k text primary key, t timestamptz not null)`;
  // claim the slot atomically: only one request in the window gets to fire
  const won = await sql`insert into suggest_state (k, t) values ('last_fire', now())
    on conflict (k) do update set t = now() where suggest_state.t < now() - make_interval(mins => ${FIRE_GAP_MIN})
    returning t`;
  if (!won.length) return 'batched';
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Authorization': 'Bearer ' + token, 'anthropic-version': '2023-06-01', 'anthropic-beta': 'experimental-cc-routine-2026-04-01', 'Content-Type': 'application/json' },
    body: JSON.stringify({ text: `Woken by a new in-game suggestion (#${id}, ${kind}). Handle every new suggestion now.` }),
  });
  if (!r.ok) { await sql`update suggest_state set t = now() - interval '1 hour' where k = 'last_fire'`; return 'fire_failed_' + r.status; }
  return 'fired';
}
const KINDS = ['idea', 'bug', 'balance', 'look'];
const STATUSES = ['new', 'working', 'done', 'skipped'];
const clip = (s, n) => String(s == null ? '' : s).slice(0, n);
const authed = q => !!process.env.SUGGEST_KEY && q.key === process.env.SUGGEST_KEY;

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const sql = db();
  if (!sql) { res.status(503).json({ ok: false, error: 'not_configured' }); return; }
  try {
    await setup(sql);
    if (req.method === 'POST') {
      let b = req.body; if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = {}; } }
      b = b || {};
      const text = clip(b.text, 4000).trim();
      if (text.length < 3) { res.status(400).json({ ok: false, error: 'empty' }); return; }
      const kind = KINDS.includes(b.kind) ? b.kind : 'idea';
      const r = await sql`insert into suggestions (name, kind, body, meta) values (${clip(b.name, 60)}, ${kind}, ${text}, ${clip(typeof b.meta === 'string' ? b.meta : JSON.stringify(b.meta || {}), 4000)}) returning id`;
      let woke = 'off';
      try { woke = await wakeClaude(sql, r[0].id, kind); } catch (e) { woke = 'error'; }
      res.json({ ok: true, id: r[0].id, woke });
      return;
    }
    const q = req.query || {};
    if (q.op === 'health') { const r = await sql`select count(*)::int as n from suggestions`; res.json({ ok: true, rows: r[0].n, instant: !!(process.env.ROUTINE_FIRE_URL && process.env.ROUTINE_FIRE_TOKEN) }); return; }
    if (!authed(q)) { res.status(401).json({ ok: false, error: 'key' }); return; }
    if (q.op === 'wake') { const woke = await wakeClaude(sql, 0, 'manual'); res.json({ ok: true, woke }); return; }   // test the instant trigger
    if (q.op === 'list') {
      const lim = Math.min(200, Math.max(1, parseInt(q.limit, 10) || 50));
      const rows = q.status === 'all'
        ? await sql`select * from suggestions order by id desc limit ${lim}`
        : await sql`select * from suggestions where status = ${STATUSES.includes(q.status) ? q.status : 'new'} order by id asc limit ${lim}`;
      res.json({ ok: true, items: rows });
      return;
    }
    if (q.op === 'mark') {
      const ids = String(q.ids || '').split(',').map(x => parseInt(x, 10)).filter(x => x > 0).slice(0, 100);
      const st = STATUSES.includes(q.status) ? q.status : 'done';
      if (!ids.length) { res.status(400).json({ ok: false, error: 'ids' }); return; }
      const r = await sql`update suggestions set status = ${st}, note = ${clip(q.note, 1000)}, updated = now() where id = any(${ids}) returning id`;
      res.json({ ok: true, n: r.length });
      return;
    }
    res.status(400).json({ ok: false, error: 'op' });
  } catch (e) {
    res.status(500).json({ ok: false, error: String(e && e.message || e).slice(0, 200) });
  }
};
