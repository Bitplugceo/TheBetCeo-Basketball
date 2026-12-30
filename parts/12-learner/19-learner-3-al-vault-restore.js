/* PART of index.html. Inside installBBAutonomousLearner, piece 3 of 26. */
const BB_AL_VAULT_TOMBSTONE_KEY = "BB_AL_VAULT_TOMBSTONES_V1";
const BB_AL_VAULT_PUSHED_KEY = "BB_AL_VAULT_PUSHED_IDS_V1";
const BB_AL_VAULT_MERGE_CHECKS_KEY = "BB_AL_VAULT_MERGE_CHECKS_V1";
const BB_AL_VAULT_PULL_CHUNK = 40;
const BB_AL_VAULT_PULL_MAX_CHUNKS = 150;
const BB_AL_VAULT_MERGE_MAX_CHUNKS = 30;
const BB_AL_VAULT_TOMBSTONE_CAP = 500;
const BB_AL_VAULT_ID_SET_CAP = 6000;
const BB_AL_VAULT_MERGE_COOLDOWN_MS = 36e5;
const BB_AL_VAULT_KEEP = 5000;
const BB_AL_VAULT_FILE_FROM = 400;
/* Design: The list comes in parts, with the time each record was written; a device keeps the newest 5,000 records. */
async function bbALVaultList() {
const out = { ids: [], up: {}, tombs: [], truncated: false };
let cursor = "", pages = 5;
for (let i = 0; i < 80; i++) {
let part;
try {
part = await bbALVaultFetch("batches?list=part&meta=1&pages=" + pages + (cursor ? "&cursor=" + encodeURIComponent(cursor) : ""));
} catch (e) {
if (pages === 1) throw e;
pages = 1;
continue;
}
(part && Array.isArray(part.ids) ? part.ids : []).forEach(id => out.ids.push(String(id)));
Object.assign(out.up, part && part.up || {});
if (part && Array.isArray(part.tombs)) out.tombs = part.tombs.map(String);
if (!part || !part.next) break;
cursor = String(part.next);
if (i === 79) out.truncated = true;
}
if (out.ids.length > BB_AL_VAULT_KEEP) {
out.truncated = true;
const keep = new Set(out.ids.slice().sort((a, b) => (out.up[b] || 0) - (out.up[a] || 0) || (a < b ? -1 : 1)).slice(0, BB_AL_VAULT_KEEP));
out.ids = out.ids.filter(id => keep.has(id));
}
return out;
}
/* Design: A device that has almost nothing yet reads all finished records from one file, line by line, instead of a hundred
   pages. A line counts only when the record was not written again since. */
async function bbALVaultFile(wanted, up, take) {
if (typeof DecompressionStream !== "function" || typeof TextDecoderStream !== "function") return 0;
const ctl = new AbortController, inTime = p => { const t = setTimeout(() => ctl.abort(), 3e4); return p.finally(() => clearTimeout(t)); };
const res = await inTime(fetch(bbALVaultUrl("").replace(/\/learn-sync\/v1\/$/, "/evidence/v1/pack"), { headers: { "X-Engine-User": bbALVaultUser() }, signal: ctl.signal }));
if (!res.ok || !res.body) return 0;
const reader = res.body.pipeThrough(new DecompressionStream("gzip")).pipeThrough(new TextDecoderStream()).getReader();
let rest = "", n = 0, rested = 0;
for (;;) {
const got = await inTime(reader.read());
const lines = (rest + (got.value || "")).split("\n");
rest = got.done ? "" : lines.pop();
for (const line of lines) {
const m = /^\{"id":"([^"\\]+)","up":(\d+),"row":/.exec(line);
if (!m || !wanted.has(m[1]) || Number(m[2]) !== up[m[1]]) continue;
take(JSON.parse(line).row);
n++;
}
if (got.done) return n;
if (n - rested >= 40) { rested = n; await bbALWaitIdle(); }
}
}
let bbALVaultRestoreBusy = false;
function bbALVaultIdSetLoad(key, cap) {
let out = [];
try {
const raw = JSON.parse(localStorage.getItem(key) || "[]");
if (Array.isArray(raw)) out = raw.map(String).filter(Boolean);
} catch (_e) {}
return new Set(out.length > cap ? out.slice(out.length - cap) : out);
}
function bbALVaultIdSetSave(key, set, cap) {
try {
localStorage.setItem(key, JSON.stringify(Array.from(set).slice(-cap)));
} catch (_e) {}
}
const bbALCompactRewrite = [];
function bbALDeviceCopy(row) {
const C = window.BBCompact;
if (!C || window.__bbShadowRun === true || !row) return row;
try {
if (row.compact) return bbALSealCompact(row);
return C.ready(row) ? C.compact(row, row.originalPredictionIntegrity === "VERIFIED" ? s => bbALHash(bbALCanonicalJson(s)) : null) : row;
} catch (_e) {
return row;
}
}
function bbALSealCompact(row) {
const s = row && row.originalPredictionSnapshot;
if (s && !s.snapshotHash && s.fullHash && row.originalPredictionIntegrity === "VERIFIED") s.snapshotHash = bbALHash(bbALCanonicalJson(s));
return row;
}
function bbALBusyForUser() {
return window.__engineRunInProgress === true || window.__bbAutoParlayRunning === true || (Number(window.__bbFetchBusy) || 0) > 0;
}
async function bbALWaitIdle() {
for (let i = 0; i < 240 && bbALBusyForUser(); i++) await new Promise(r => setTimeout(r, 1000));
await new Promise(r => setTimeout(r, 60));
}
async function bbALCompactFlush() {
const byId = new Map(g_bbAL.batches.map(b => [ b && b.id, b ]));
while (bbALCompactRewrite.length) {
await bbALWaitIdle();
const part = bbALCompactRewrite.splice(0, 40).map(id => byId.get(id)).filter(b => b && b.compact);
const bad = (await Promise.allSettled(part.map(b => bbALPutBatch(b)))).map((r, i) => r.status === "rejected" ? { id: part[i].id, why: r.reason } : null).filter(Boolean);
if (bad.length) {
bbALCompactRewrite.push(...bad.map(b => b.id));
setTimeout(() => { bbALCompactFlush().catch(() => {}); }, 2e4);
throw bad[0].why;
}
}
}
async function bbALCompactPass(vaultIds) {
if (!window.BBCompact || window.__bbShadowRun === true) return 0;
const held = new Set(vaultIds || []);
let n = 0;
for (let i = 0; i < g_bbAL.batches.length; i++) {
const b = g_bbAL.batches[i];
if (!b || b.compact || !held.has(b.id) || bbALVaultBatchQueue.has(b.id)) continue;
const small = bbALDeviceCopy(b);
if (small === b) continue;
g_bbAL.batches[i] = small;
bbALCompactRewrite.push(small.id);
if (++n % 40 === 0) await bbALWaitIdle();
}
if (n) { bbALInvalidateCaches(true); await bbALCompactFlush(); }
return n;
}
async function bbALVaultRestore(force) {
if (bbALVaultRestoreBusy) return false;
if (!bbALVaultUser()) return false;
const _lastRestoreMs = Date.parse(String(g_bbAL.vault && g_bbAL.vault.lastRestoreAt || ""));
if (!force && Number.isFinite(_lastRestoreMs) && Date.now() - _lastRestoreMs < 20 * 60 * 1000) return true;
bbALVaultRestoreBusy = true;
let ok = true;
try {
g_bbAL.vault.status = "checking";
/* Design: the ready predictions come first, all in one file; only what is still missing is asked for here, forty records at a time. */
if (window.bbReady) await window.bbReady.joined();
const metaRes = await bbALVaultFetch("meta");
const remoteMeta = metaRes && metaRes.meta;
if (remoteMeta && typeof remoteMeta === "object") {
const remoteTs = Date.parse(String(remoteMeta.lastTrainingAt || "")) || 0;
const localTs = Date.parse(String(g_bbAL.lastTrainingAt || "")) || 0;
if (remoteTs > localTs) {
bbALMergeMeta(remoteMeta);
bbALSaveMeta();
}
}
const tombs = bbALVaultIdSetLoad(BB_AL_VAULT_TOMBSTONE_KEY, BB_AL_VAULT_TOMBSTONE_CAP);
let mergeChecks = {};
try {
const mcRaw = JSON.parse(localStorage.getItem(BB_AL_VAULT_MERGE_CHECKS_KEY) || "{}");
if (mcRaw && typeof mcRaw === "object") mergeChecks = mcRaw;
} catch (_mcE) {}
let localIds = new Set((Array.isArray(g_bbAL.batches) ? g_bbAL.batches : []).map(b => b && b.id).filter(Boolean));
let byId = new Map((Array.isArray(g_bbAL.batches) ? g_bbAL.batches : []).map(b => [ b && b.id, b ]));
const listRes = await bbALVaultList();
const vaultIds = listRes.ids;
/* Design: A record deleted on one device leaves every device. */
try {
const serverTombs = listRes && Array.isArray(listRes.tombs) ? listRes.tombs.map(String) : [];
const drop = serverTombs.filter(id => localIds.has(id));
if (drop.length) {
await bbALDeleteBatches(drop);
drop.forEach(id => { tombs.add(id); localIds.delete(id); byId.delete(id); });
bbALVaultIdSetSave(BB_AL_VAULT_TOMBSTONE_KEY, tombs, BB_AL_VAULT_TOMBSTONE_CAP);
try { bbALInvalidateCaches(true); } catch (_ic) {}
g_bbAL.vault.serverDeleted = (Number(g_bbAL.vault.serverDeleted) || 0) + drop.length;
}
} catch (_stE) {}
g_bbAL.vault.lastVaultCount = vaultIds.length;
g_bbAL.vault.vaultTruncated = !!(listRes && listRes.truncated);
const wanted = vaultIds.filter(id => !localIds.has(id) && !tombs.has(id));
let missing = wanted, partialErr = "", fileErr = "";
if (window.__bbShadowRun === true) window.__bbVaultIds = vaultIds.slice();
let restored = 0;
let chunks = 0, failedInARow = 0;
const retryParts = [], fresh = new Set(), puts = [];
const asked = new Set(wanted.map(String));
const takeRow = row => {
/* a ready prediction may have brought the same record in while this was loading */
if (!row || !row.id || !asked.has(String(row.id)) || localIds.has(row.id) || tombs.has(String(row.id)) || g_bbAL.readyIds && g_bbAL.readyIds.has(String(row.id))) return;
bbALSealCompact(row);
localIds.add(row.id);
fresh.add(row.id);
byId.set(row.id, row);
bbALSealOriginalPredictionSnapshot(row, false);
g_bbAL.batches.push(row);
puts.push(Promise.resolve(bbALPutBatch(row)).catch(() => false));
restored++;
};
if (wanted.length >= BB_AL_VAULT_FILE_FROM) {
try { await bbALVaultFile(new Set(wanted), listRes.up, takeRow); } catch (e) { g_bbAL.vault.lastError = fileErr = "file of records: " + String(e && e.message || e); }
missing = wanted.filter(id => !localIds.has(id));
}
g_bbAL.vault.lastFileCount = wanted.length - missing.length;
for (let i = 0; (i < missing.length || retryParts.length) && chunks < BB_AL_VAULT_PULL_MAX_CHUNKS; i += BB_AL_VAULT_PULL_CHUNK) {
const part = i < missing.length ? missing.slice(i, i + BB_AL_VAULT_PULL_CHUNK) : retryParts.shift();
chunks++;
await bbALWaitIdle();
let rows = [];
try {
const res = await bbALVaultFetch("batches?" + (window.BBCompact && window.__bbShadowRun !== true ? "compact=1&" : "") + "ids=" + encodeURIComponent(part.join(",")));
rows = res && Array.isArray(res.rows) ? res.rows : [];
} catch (e) {
/* Design: one failed part never drops the rest; it is asked for once more, then left for the next restore */
g_bbAL.vault.lastError = fileErr = String(e && e.message || e);
if (!part.retried) { const again = part.slice(); again.retried = true; retryParts.push(again); } 
if (++failedInARow >= 3) break;
await new Promise(r => setTimeout(r, 1200));
continue;
}
failedInARow = 0;
rows.forEach(takeRow);
}
if (missing.length < wanted.length && fresh.size === g_bbAL.batches.length) g_bbAL.batches.sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
const nowMs = Date.now();
const mergeIds = [], again = [];
let againChecks = {};
try { againChecks = Object.assign({}, JSON.parse(localStorage.getItem("BB_AL_VAULT_AGAIN_V1") || "{}")); } catch (_aE) {}
vaultIds.forEach(id => {
if (fresh.has(id)) return;
const lb = byId.get(id);
if (!lb || !Array.isArray(lb.markets) || !lb.markets.length) return;
const open = lb.markets.some(m => m && !m.result && !m.settlementNote);
const evMs = Number(lb.eventDateMs || 0);
if (evMs && evMs > nowMs - 2 * 36e5) return;
if (!open) {
if (evMs > nowMs - 10 * 864e5 && nowMs - (Number(againChecks[id]) || 0) >= 864e5) again.push(id);
return;
}
if (!force && nowMs - (Number(mergeChecks[id]) || 0) < BB_AL_VAULT_MERGE_COOLDOWN_MS) return;
mergeIds.push(id);
});
/* the open ones first */
mergeIds.push(...again.slice(0, 200));
let mergedBatches = 0, mergedRows = 0, mergedRemoved = 0;
chunks = 0;
for (let i = 0; i < mergeIds.length && chunks < BB_AL_VAULT_MERGE_MAX_CHUNKS; i += BB_AL_VAULT_PULL_CHUNK) {
const part = mergeIds.slice(i, i + BB_AL_VAULT_PULL_CHUNK);
chunks++;
await bbALWaitIdle();
let rows = [];
try {
const res = await bbALVaultFetch("batches?" + (window.BBCompact && window.__bbShadowRun !== true ? "compact=1&" : "") + "ids=" + encodeURIComponent(part.join(",")));
rows = res && Array.isArray(res.rows) ? res.rows : [];
} catch (e) {
g_bbAL.vault.lastError = partialErr = String(e && e.message || e);
break;
}
part.forEach(id => { if (again.includes(id)) againChecks[id] = nowMs; });
rows.forEach(row => {
const lb = byId.get(row && row.id);
if (!lb || !part.includes(row.id) || !Array.isArray(row.markets)) return;
mergeChecks[row.id] = nowMs;
/* Design: the background run predicted this game again. Then the results belong to the newer prediction, so its whole record takes the place of the older one. */
if (Number(row.capturedAtMs || 0) > Number(lb.capturedAtMs || 0) && row.markets.length) {
bbALSealCompact(row);
bbALSealOriginalPredictionSnapshot(row, false);
const at = g_bbAL.batches.indexOf(lb);
if (at >= 0) g_bbAL.batches[at] = row;
byId.set(row.id, row);
puts.push(Promise.resolve(bbALPutBatch(row)).catch(() => false));
mergedBatches++;
return;
}
const vmById = new Map(row.markets.map(vm => [ String(vm && vm.id || ""), vm ]));
let touched = false;
lb.markets.forEach(lm => {
if (!lm) return;
const vm = vmById.get(String(lm.id || ""));
if (!vm || (!vm.result && !vm.settlementNote)) return;
if (lm.result) {
const by = Date.parse(String(vm.settledAt || "")) || 0, mine = Date.parse(String(lm.settledAt || "")) || 0;
if (!vm.result || by < mine) return;
let differs = false;
[ "result", "actualValue", "actualMargin", "settledAt", "settleSource", "settleSourceKey", "settlementNote", "forecastErrorFinalVerified" ].forEach(k => {
if (vm[k] == null || JSON.stringify(vm[k]) === JSON.stringify(lm[k])) return;
if (k !== "settledAt") differs = true;
lm[k] = vm[k];
});
if (differs) { touched = true; mergedRows++; }
return;
}
lm.result = vm.result;
if (vm.settledAt) lm.settledAt = vm.settledAt;
if (vm.actualValue != null) lm.actualValue = vm.actualValue;
if (vm.actualMargin != null) lm.actualMargin = vm.actualMargin;
if (vm.settleSource) lm.settleSource = vm.settleSource;
if (vm.settleSourceKey) lm.settleSourceKey = vm.settleSourceKey;
if (vm.settlementNote && !lm.settlementNote) lm.settlementNote = vm.settlementNote;
if (vm.forecastErrorFinalVerified) {
lm.forecastErrorFinalVerified = true;
if (vm.forecastErrorFinalSource) lm.forecastErrorFinalSource = vm.forecastErrorFinalSource;
}
touched = true;
mergedRows++;
});
const vmIds = new Set(row.markets.map(vm => String(vm && vm.id || ""))), hasReal = Array.from(vmIds).some(Boolean);
let removed = 0;
const keptMarkets = [];
lb.markets.forEach(lm => {
const lmId = String(lm && lm.id || "");
if (hasReal && lmId && !vmIds.has(lmId) && lm && !lm.result && !lm.settlementNote && !lm.settledAt) {
removed++;
mergedRemoved++;
touched = true;
return;
}
keptMarkets.push(lm);
});
if (removed) lb.markets = keptMarkets;
if (touched) {
try {
bbALRecomputeBatch(lb);
} catch (_rc) {}
bbALSaveBatch(lb);
mergedBatches++;
}
});
}
try {
Object.keys(mergeChecks).forEach(id => { if (nowMs - Number(mergeChecks[id]) >= BB_AL_VAULT_MERGE_COOLDOWN_MS) delete mergeChecks[id]; });
localStorage.setItem(BB_AL_VAULT_MERGE_CHECKS_KEY, JSON.stringify(mergeChecks));
Object.keys(againChecks).forEach(id => { if (nowMs - Number(againChecks[id]) >= 864e5) delete againChecks[id]; });
localStorage.setItem("BB_AL_VAULT_AGAIN_V1", JSON.stringify(againChecks));
} catch (_mcS) {}
const pushed = bbALVaultIdSetLoad(BB_AL_VAULT_PUSHED_KEY, BB_AL_VAULT_ID_SET_CAP);
const extra = [];
let pushErr = "";
localIds.forEach(id => {
if (vaultIds.includes(id) || tombs.has(id) || pushed.has(id)) return;
extra.push(id);
});
if (extra.length) {
byId = new Map((Array.isArray(g_bbAL.batches) ? g_bbAL.batches : []).map(b => [ b && b.id, b ]));
const pushParts = bbALVaultPartitions(extra.map(id => byId.get(id)).filter(b => b && !b.compact));
for (let i = 0; i < pushParts.length; i++) {
try {
await bbALVaultFetch("batches", {
method: "POST",
body: JSON.stringify({
rows: pushParts[i]
})
});
pushParts[i].forEach(b => pushed.add(String(b.id)));
g_bbAL.vault.lastPushAt = bbALNowIso();
} catch (e) {
pushParts[i].forEach(b => bbALVaultBatchQueue.add(b.id));
g_bbAL.vault.lastError = pushErr = String(e && e.message || e);
}
}
bbALVaultIdSetSave(BB_AL_VAULT_PUSHED_KEY, pushed, BB_AL_VAULT_ID_SET_CAP);
}
try { await bbALCompactPass(vaultIds); } catch (_cp) {}
const unsaved = (await Promise.all(puts)).filter(x => x === false).length;
if (unsaved) { restored = Math.max(0, restored - unsaved); partialErr = partialErr || unsaved + " records could not be saved on this phone"; }
g_bbAL.vault.lastTryAt = bbALNowIso();
g_bbAL.vault.lastRestoredCount = restored;
g_bbAL.vault.lastMissedCount = missing.filter(id => !localIds.has(id) && !tombs.has(String(id)) && !(g_bbAL.readyIds && g_bbAL.readyIds.has(String(id)))).length;
/* a part that failed and came with a later try is no fault any more */
if (g_bbAL.vault.lastMissedCount) partialErr = partialErr || fileErr || g_bbAL.vault.lastMissedCount + " records are still missing";
if (!partialErr) g_bbAL.vault.lastRestoreAt = g_bbAL.vault.lastTryAt; else ok = false;
g_bbAL.vault.lastMergedBatches = mergedBatches;
g_bbAL.vault.lastMergedRows = mergedRows;
g_bbAL.vault.lastRemovedRows = mergedRemoved;
if (!pushErr) g_bbAL.vault.lastError = "";
if (partialErr) g_bbAL.vault.lastError = partialErr;
g_bbAL.vault.status = partialErr ? "partial" + (restored ? " \u00b7 restored " + restored : "") : restored || mergedBatches ? "restored " + restored + " \u00b7 merged " + mergedBatches : "synced";
try {
bbIRServerEnable(false);
} catch (_eSrv) {}
if (restored || mergedBatches) {
bbALInvalidateCaches(true);
bbALMarkSizeEstimateDirty();
const bits = [];
if (restored) bits.push("Restored " + restored + " run(s)");
if (mergedBatches) bits.push("merged results into " + mergedBatches + " run(s)");
if (mergedRemoved) bits.push("removed " + mergedRemoved + " stale record(s)");
g_bbAL.lastNotice = bits.join(" and ") + " from the cloud vault.";
try {
if (typeof bbALScheduleTraining === "function") bbALScheduleTraining(false);
} catch (_st) {}
bbALNotify();
}
} catch (e) {
ok = false;
g_bbAL.vault.status = "unavailable";
g_bbAL.vault.lastError = String(e && e.message || e);
} finally {
bbALVaultRestoreBusy = false;
}
return ok;
}
