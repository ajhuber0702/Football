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
      res.json({ ok: true, id: r[0].id });
      return;
    }
    const q = req.query || {};
    if (q.op === 'health') { const r = await sql`select count(*)::int as n from suggestions`; res.json({ ok: true, rows: r[0].n }); return; }
    if (!authed(q)) { res.status(401).json({ ok: false, error: 'key' }); return; }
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
