/* PART of index.html. Inside installBBAutonomousLearner, piece 3 of 26. */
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
