/* PART of index.html. */
let BB_ARCHIVE_QUEUE_MEM = null;
let BB_ARCHIVE_QUEUE_READY = null;
let BB_ARCHIVE_QUEUE_WRITE = Promise.resolve();
function bbArchiveEmptyQueue() { return { records: {}, overflow: [] }; }
function bbArchiveParseQueue(v) {
  if (!v || typeof v !== "object" || !v.records || typeof v.records !== "object" || Array.isArray(v.records)) return null;
  if (!Array.isArray(v.overflow)) v.overflow = [];
  return v;
}
function bbArchiveQueueMerge(base, extra) {
  const out = bbArchiveParseQueue(base) || bbArchiveEmptyQueue();
  const add = bbArchiveParseQueue(extra);
  if (!add) return out;
  const has = new Set(Object.keys(out.records).concat(out.overflow.map(function (r) { return String(r && r.signature || ""); })));
  Object.keys(add.records).forEach(function (sig) { if (!has.has(String(sig))) { Object.defineProperty(out.records, sig, { value: add.records[sig], enumerable: true, writable: true, configurable: true }); has.add(String(sig)); } });
  add.overflow.forEach(function (r) { const sig = String(r && r.signature || ""); if (sig && !has.has(sig)) { out.overflow.push(r); has.add(sig); } });
  return out;
}
async function bbArchiveEnsureQueueReady() {
  if (BB_ARCHIVE_QUEUE_MEM) return BB_ARCHIVE_QUEUE_MEM;
  if (BB_ARCHIVE_QUEUE_READY) return BB_ARCHIVE_QUEUE_READY;
  BB_ARCHIVE_QUEUE_READY = (async function () {
    let idbQueue = null, legacyQueue = null, idbError = null;
    try { idbQueue = bbArchiveParseQueue(await _bbIdbTx("readonly", function (store) { return store.get(BB_ARCHIVE_QUEUE_KEY); }, 8000)); }
    catch (e) { idbError = e; }
    try { const raw = localStorage.getItem(BB_ARCHIVE_QUEUE_KEY); legacyQueue = raw ? bbArchiveParseQueue(JSON.parse(raw)) : null; } catch (_e) {}
    if (idbQueue) BB_ARCHIVE_QUEUE_MEM = bbArchiveQueueMerge(idbQueue, legacyQueue);
    else BB_ARCHIVE_QUEUE_MEM = legacyQueue || bbArchiveEmptyQueue();
    if (legacyQueue) {
      try {
        await _bbIdbTx("readwrite", function (store) { store.put(BB_ARCHIVE_QUEUE_MEM, BB_ARCHIVE_QUEUE_KEY); return null; }, 10000);
        try { localStorage.removeItem(BB_ARCHIVE_QUEUE_KEY); } catch (_removeLegacy) {}
        bbArchiveLog("pending-snapshot queue migrated to IndexedDB", { records: Object.keys(BB_ARCHIVE_QUEUE_MEM.records).length, overflow: BB_ARCHIVE_QUEUE_MEM.overflow.length });
      } catch (e) {
        bbArchiveLog("pending-snapshot legacy queue kept for migration retry; IndexedDB is unavailable", { error: String(e && e.message || e), previousReadError: idbError && String(idbError.message || idbError) });
      }
    } else if (idbError) {
      bbArchiveLog("pending-snapshot queue IndexedDB read failed; new queue remains in memory until persistence is available", { error: String(idbError && idbError.message || idbError) });
    }
    return BB_ARCHIVE_QUEUE_MEM;
  })().catch(function (e) {
    BB_ARCHIVE_QUEUE_READY = null;
    if (!BB_ARCHIVE_QUEUE_MEM) BB_ARCHIVE_QUEUE_MEM = bbArchiveEmptyQueue();
    bbArchiveLog("pending-snapshot queue initialization failed; keeping an in-memory queue for this session", { error: String(e && e.message || e) });
    return BB_ARCHIVE_QUEUE_MEM;
  });
  return BB_ARCHIVE_QUEUE_READY;
}
function bbArchiveLoadQueue() {
  if (!BB_ARCHIVE_QUEUE_MEM) BB_ARCHIVE_QUEUE_MEM = bbArchiveEmptyQueue();
  return BB_ARCHIVE_QUEUE_MEM;
}
async function bbArchiveSaveQueue(q) {
  const next = bbArchiveParseQueue(q) || bbArchiveEmptyQueue();
  BB_ARCHIVE_QUEUE_MEM = next;
  const snapshot = JSON.parse(JSON.stringify(next));
  BB_ARCHIVE_QUEUE_WRITE = BB_ARCHIVE_QUEUE_WRITE.catch(function () {}).then(function () {
    return _bbIdbTx("readwrite", function (store) { store.put(snapshot, BB_ARCHIVE_QUEUE_KEY); return null; }, 10000);
  });
  try {
    await BB_ARCHIVE_QUEUE_WRITE;
    try { localStorage.removeItem(BB_ARCHIVE_QUEUE_KEY); } catch (_removeLegacy) {}
    return true;
  } catch (e) {
    bbArchiveLog("PENDING-SNAPSHOT IndexedDB queue write failed — queue retained in memory for retry", { error: String(e && e.message || e), records: Object.keys(next.records).length, overflow: next.overflow.length });
    try { bbArchiveAlertThrottled("queue_idb_write", "[archive] pending-snapshot IndexedDB write failed — records are retained in memory for this session and will retry; keep the app open until online sync completes"); } catch (_alert) {}
    return false;
  }
}
function bbArchiveQueueHas(q, sig) {
  return !!(q && q.records && Object.prototype.hasOwnProperty.call(q.records, sig) && q.records[sig]) || !!(q && Array.isArray(q.overflow) && q.overflow.some(r => r && String(r.signature) === String(sig)));
}
function bbArchiveQueueInsert(q, record, opts) {
  if (!q || !record || !record.signature) return false;
  const sig = String(record.signature);
  if (!q.records || typeof q.records !== "object") q.records = {};
  if (!Array.isArray(q.overflow)) q.overflow = [];
  if (bbArchiveQueueHas(q, sig)) return true;
  const total = Object.keys(q.records).length + q.overflow.length;
  if (total >= BB_ARCHIVE_MAX_QUEUE + BB_ARCHIVE_MAX_OVERFLOW) {
    if (opts && opts.backlog) return false;
    bbArchiveLog("QUEUE FULL — new snapshot REFUSED; stays an unverified preview", { total: total });
    bbArchiveAlertThrottled("queue_full", "[archive] pending-snapshot queue full (" + total + ") — new pick NOT archived (preview only); open the app online to drain to R2");
    return false;
  }
  Object.defineProperty(q.records, sig, { value: record, enumerable: true, writable: true, configurable: true });
  const sigs = Object.keys(q.records);
  if (sigs.length > BB_ARCHIVE_MAX_QUEUE) {
    sigs.map(s => ({ s: s, at: String(q.records[s] && q.records[s].archivedAt || "") })).sort((a, b) => a.at.localeCompare(b.at))
      .slice(0, sigs.length - BB_ARCHIVE_MAX_QUEUE).forEach(({ s }) => { q.overflow.push(q.records[s]); delete q.records[s]; });
  }
  return true;
}
function bbArchiveFlagPreview(p) {
  if (!p || p.isShadow) return;
  if (p.archive && p.archive.status === "r2_verified") return;
  if (!p.archive || p.archive.status !== "preview") p.archive = { status: "preview", attempts: Number(p.archive && p.archive.attempts || 0) };
}
