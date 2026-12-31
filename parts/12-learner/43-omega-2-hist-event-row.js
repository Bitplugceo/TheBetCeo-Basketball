/* PART of index.html. Inside installBBOmega, piece 2 of 19. */
async function kvSet(key, val) {
const db = await kvOpen();
if (val == null) {
try { localStorage.removeItem("BB_OMEGA_KV2_" + key); localStorage.removeItem("BB_OMEGA_KV_" + key); } catch (_e) {}
if (!db || await kvWriteDb(db, key, null)) return true;
try { localStorage.setItem("BB_OMEGA_KV2_" + key, JSON.stringify({ __gone: 1 })); return true; } catch (_e) { return false; }
}
if (db && await kvWriteDb(db, key, val)) {
try {
localStorage.removeItem("BB_OMEGA_KV2_" + key);
localStorage.removeItem("BB_OMEGA_KV_" + key);
} catch (_e) {}
return true;
}
try {
/* a value the big storage refused is the newest one: it is kept under its own name and read first */
localStorage.setItem((db ? "BB_OMEGA_KV2_" : "BB_OMEGA_KV_") + key, JSON.stringify(val));
return true;
} catch (_e) {
return false;
}
}
async function kvGet(key) {
const db = await kvOpen();
const lsKey = "BB_OMEGA_KV_" + key;
try {
const late = JSON.parse(localStorage.getItem("BB_OMEGA_KV2_" + key) || "null");
if (late != null && late.__gone === 1) {
if (db && await kvWriteDb(db, key, null)) localStorage.removeItem("BB_OMEGA_KV2_" + key);
return null;
}
if (late != null) {
if (db && await kvWriteDb(db, key, late)) localStorage.removeItem("BB_OMEGA_KV2_" + key);
return late;
}
} catch (_e) {}
if (db) {
const v = await new Promise(res => {
try {
const rq = db.transaction([ KV_STORE ], "readonly").objectStore(KV_STORE).get(key);
rq.onsuccess = () => res(rq.result == null ? null : rq.result);
rq.onerror = () => res(null);
} catch (_e) {
res(null);
}
});
if (v != null) return v;
let fb = null;
try {
fb = JSON.parse(localStorage.getItem(lsKey) || "null");
} catch (_e) {
fb = null;
}
if (fb == null) return null;
await kvWriteDb(db, key, fb);
return fb;
}
try {
return JSON.parse(localStorage.getItem(lsKey) || "null");
} catch (_e) {
return null;
}
}
const HIST_RECOVERY_KEY = "verifiedHistoricalRecoveryV3";
async function histCpSave(cp) {
return await kvSet(HIST_RECOVERY_KEY, cp);
}
async function histCpLoad() {
return await kvGet(HIST_RECOVERY_KEY);
}
const HIST_RECOVERY_CHUNK = 40;
let histRecoveryBusy = false, histRecoveryPromise = null;
const histValidScore = v => bbStrictFinite(v) && Number(v) >= 0 && Number(v) <= 200 && Math.abs(Number(v) - Math.round(Number(v))) < 1e-6;
const histValidTotal = v => bbStrictFinite(v) && Number(v) >= 0 && Number(v) <= 400 && Math.abs(Number(v) - Math.round(Number(v))) < 1e-6;
const histValidMargin = v => bbStrictFinite(v) && Math.abs(Number(v)) <= 200 && Math.abs(Number(v) - Math.round(Number(v))) < 1e-6;
const histListsOk = l => !!(l && Array.isArray(l.a) && Array.isArray(l.b) && l.a.length === l.b.length && l.a.concat(l.b).every(v => typeof v === "number" && histValidScore(v)));
const histNorm = v => norm(v).replace(/\s+/g, " ").trim();
function histBatchId(b) {
return String(b && b.id || "legacy:" + cyrb53(JSON.stringify([ b && b.eventId, b && b.eventDateMs, b && b.capturedAtMs, b && b.eventKey, b && b.teamAName, b && b.teamBName ])));
}
function histBatchKey(b) {
const settled = (b && Array.isArray(b.markets) ? b.markets : []).map(m => [ String(m && m.marketKey || "").toLowerCase(), m && m.actualValue != null ? Number(m.actualValue) : null, m && m.settledAt || null, String(m && m.result || "").toUpperCase() ]).sort((a, c) => String(a[0]).localeCompare(String(c[0])));
return histBatchId(b) + ":" + cyrb53(JSON.stringify(settled));
}
