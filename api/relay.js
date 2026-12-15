// Head-to-head relay: two phones pass game messages through a 4-letter room code.
// POST /api/relay  { op: 'create' } -> { code }
//                  { op: 'send', code, from: 'H'|'G', body }  -> { id }
//                  { op: 'poll', code, from, after }          -> { msgs: [{ id, from, body }] }  (the other side's messages)
const { neon } = require('@neondatabase/serverless');
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
let ready = null;
function db() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) return null;
  return neon(url);
}
async function setup(sql) {
  if (!ready) ready = (async () => {
    await sql`create table if not exists h2h_msgs (id bigserial primary key, room text not null, sender text not null, body text not null, created timestamptz not null default now())`;
    await sql`create index if not exists h2h_room_id on h2h_msgs (room, id)`;
  })().catch(e => { ready = null; throw e; });
  return ready;
}
const okCode = c => typeof c === 'string' && /^[A-Z]{4}$/.test(c);
const okSide = s => s === 'H' || s === 'G';
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const sql = db();
  if (req.method === 'GET') {   // health check: /api/relay?op=health
    if (!sql) { res.status(503).json({ ok: false, error: 'not_configured' }); return; }
    try { await setup(sql); const r = await sql`select count(*)::int as n from h2h_msgs`; res.json({ ok: true, rows: r[0].n }); }
    catch (e) { res.status(500).json({ ok: false, error: String(e && e.message || e).slice(0, 200) }); }
    return;
  }
  if (req.method !== 'POST') { res.status(405).json({ error: 'POST only' }); return; }
  if (!sql) { res.status(503).json({ error: 'not_configured' }); return; }
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = null; } }
  if (!b || typeof b !== 'object') { res.status(400).json({ error: 'bad request' }); return; }
  try {
    await setup(sql);
    if (b.op === 'create') {
      await sql`delete from h2h_msgs where created < now() - interval '1 day'`;
      for (let i = 0; i < 12; i++) {
        let code = ''; for (let k = 0; k < 4; k++) code += LETTERS[Math.floor(Math.random() * LETTERS.length)];
        const rows = await sql`select 1 from h2h_msgs where room = ${code} limit 1`;
        if (!rows.length) { res.json({ code }); return; }
      }
      res.status(503).json({ error: 'busy' }); return;
    }
    if (!okCode(b.code) || !okSide(b.from)) { res.status(400).json({ error: 'bad code' }); return; }
    if (b.op === 'send') {
      const body = typeof b.body === 'string' ? b.body : JSON.stringify(b.body);
      if (body.length > 400000) { res.status(413).json({ error: 'too big' }); return; }
      const rows = await sql`insert into h2h_msgs (room, sender, body) values (${b.code}, ${b.from}, ${body}) returning id`;
      res.json({ id: Number(rows[0].id) }); return;
    }
    if (b.op === 'poll') {
      const after = Number.isFinite(+b.after) ? +b.after : 0;
      const rows = await sql`select id, sender, body from h2h_msgs where room = ${b.code} and sender <> ${b.from} and id > ${after} order by id limit 50`;
      res.json({ msgs: rows.map(r => ({ id: Number(r.id), from: r.sender, body: r.body })) }); return;
    }
    res.status(400).json({ error: 'bad op' });
  } catch (e) {
    res.status(500).json({ error: 'server', detail: String(e && e.message || e).slice(0, 200) });
  }
};
