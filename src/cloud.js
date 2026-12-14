/* =====================================================================
   CLOUD SAVES — a private copy of every save in this artifact's database,
   under data/users/<your id>/, so it survives cleared browser storage and
   follows you to other devices. Local storage stays as the fast copy.
   Each slot: a meta document "slotN" plus "slotN_p0..pK" parts (gzip +
   base64, split to stay under the 256 KiB document limit).
   ===================================================================== */
const CLOUD = { db: null, uid: null, ready: false, status: 'connecting', metas: {}, timer: null, writing: false, again: false, lastOk: 0, lastErr: '' };
const CLOUD_PART = 190000;     // characters per part document
function cloudCol() { return CLOUD.db.collection('data/users/' + CLOUD.uid); }
function withTimeout(p, ms) { return Promise.race([p, new Promise((_, rej) => setTimeout(() => rej({ code: 'timeout' }), ms))]); }
async function cloudInit() {
  try {
    if (!window.claude || typeof window.claude.use !== 'function') { CLOUD.status = 'unavailable'; UI.cloudChanged(); return; }
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    if (!db || !user) { CLOUD.status = 'unavailable'; UI.cloudChanged(); return; }
    const uid = await user.id();
    if (!uid) { CLOUD.status = 'unavailable'; UI.cloudChanged(); return; }
    CLOUD.db = db; CLOUD.uid = uid; CLOUD.ready = true; CLOUD.status = 'ready';
    await cloudRefreshMetas();
    UI.cloudChanged();
  } catch (e) { CLOUD.status = 'unavailable'; UI.cloudChanged(); }
}
async function cloudRefreshMetas() {
  if (!CLOUD.ready) return;
  for (const s of [1, 2, 3]) {
    try {
      const snap = await withTimeout(cloudCol().doc('slot' + s).get(), 10000);
      CLOUD.metas[s] = snap.exists ? snap.data() : null;
    } catch (e) { /* keep whatever we had */ }
  }
}
// --- packing
function bufToB64(buf) { const b = new Uint8Array(buf); let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); }
function b64ToBuf(str) { const s = atob(str), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; }
async function packSave(json) {
  if (typeof CompressionStream !== 'undefined') {
    const stream = new Blob([json]).stream().pipeThrough(new CompressionStream('gzip'));
    return { enc: 'gzip-b64', data: bufToB64(await new Response(stream).arrayBuffer()) };
  }
  return { enc: 'json', data: json };
}
async function unpackSave(enc, data) {
  if (enc === 'json') return data;
  const stream = new Blob([b64ToBuf(data)]).stream().pipeThrough(new DecompressionStream('gzip'));
  return await new Response(stream).text();
}
// --- write (one at a time; a request during a write runs once more afterwards)
function cloudQueue(slot) {
  if (!CLOUD.ready || !S || S.exhibition) return;
  CLOUD.pendingSlot = slot;
  clearTimeout(CLOUD.timer); CLOUD.timer = setTimeout(cloudFlush, 1500);
}
async function cloudFlush() {
  if (!CLOUD.ready || CLOUD.pendingSlot == null || !S) return;
  if (CLOUD.writing) { CLOUD.again = true; return; }
  const slot = CLOUD.pendingSlot; CLOUD.pendingSlot = null; CLOUD.writing = true; CLOUD.status = 'saving'; UI.cloudChanged();
  try {
    const json = exportSave(), packed = await packSave(json);
    const ver = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const parts = Math.ceil(packed.data.length / CLOUD_PART) || 1;
    const col = cloudCol(), t = S.teams[S.user];
    for (let i = 0; i < parts; i++) await withTimeout(col.doc(`slot${slot}_p${i}`).set({ ver, i, data: packed.data.slice(i * CLOUD_PART, (i + 1) * CLOUD_PART) }), 20000);
    const meta = { ver, parts, enc: packed.enc, savedAt: Date.now(), abbr: S.user, team: t.city + ' ' + t.name, season: S.season, rec: `${t.rec.w}-${t.rec.l}${t.rec.t ? '-' + t.rec.t : ''}`, phase: S.phase, bytes: json.length };
    await withTimeout(col.doc('slot' + slot).set(meta), 20000);
    const old = CLOUD.metas[slot];
    CLOUD.metas[slot] = meta; CLOUD.lastOk = Date.now(); CLOUD.status = 'saved'; CLOUD.lastErr = '';
    if (old && old.parts > parts) for (let i = parts; i < old.parts; i++) col.doc(`slot${slot}_p${i}`).delete().catch(() => {});
  } catch (e) {
    CLOUD.status = 'error'; CLOUD.lastErr = e && e.code === 'quota_exceeded' ? 'Cloud storage is full.' : 'Could not reach cloud storage. Your local save is fine; it will retry.';
    if (e && (e.code === 'revoked' || e.code === 'not_granted')) CLOUD.ready = false;
    else { CLOUD.pendingSlot = CLOUD.pendingSlot ?? slot; clearTimeout(CLOUD.timer); CLOUD.timer = setTimeout(cloudFlush, 15000); }
  }
  CLOUD.writing = false; UI.cloudChanged();
  if (CLOUD.again) { CLOUD.again = false; cloudFlush(); }
}
// --- read
async function cloudLoad(slot) {
  const meta = CLOUD.metas[slot]; if (!CLOUD.ready || !meta) throw new Error('No cloud save in this slot');
  const col = cloudCol(); let data = '';
  for (let i = 0; i < meta.parts; i++) {
    const snap = await withTimeout(col.doc(`slot${slot}_p${i}`).get(), 15000);
    const d = snap.exists ? snap.data() : null;
    if (!d || d.ver !== meta.ver) throw new Error('Cloud save is incomplete (a newer save may be in progress). Try again in a moment.');
    data += d.data;
  }
  const json = await unpackSave(meta.enc, data);
  importSave(json);                         // validates and loads into S
  return true;
}
async function cloudDelete(slot) {
  const meta = CLOUD.metas[slot]; if (!CLOUD.ready || !meta) return;
  const col = cloudCol();
  try { await col.doc('slot' + slot).delete(); for (let i = 0; i < meta.parts; i++) await col.doc(`slot${slot}_p${i}`).delete(); } catch (e) {}
  CLOUD.metas[slot] = null;
}
// Newest copy of a slot: local or cloud
function slotBest(s) {
  const loc = slotInfo(s), c = CLOUD.metas[s];
  if (c && (!loc || (c.savedAt || 0) > (loc.last || 0) + 60000)) return { src: 'cloud', abbr: c.abbr, team: c.team, season: c.season, rec: c.rec, phase: c.phase, last: c.savedAt, cloud: true };
  if (loc) return Object.assign({ src: 'local', cloud: !!(c && Math.abs((c.savedAt || 0) - (loc.last || 0)) < 120000) }, loc);
  return null;
}
