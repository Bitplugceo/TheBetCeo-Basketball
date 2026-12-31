/* PART of index.html. */
function _bbIdbTx(mode, work, timeoutMs) {
return _bbIdbTxOnce(mode, work, timeoutMs).catch(err => {
const _name = (err && err.name) || "";
const _msg = String((err && err.message) || err || "");
const _retryable = _name === "InvalidStateError" || /connection is closing|database connection is closing|already closed/i.test(_msg);
if (!_retryable) throw err;
_bbResetDb();
return _bbIdbTxOnce(mode, work, timeoutMs);
});
}
async function readAsyncStorage(key) {
try {
return await _bbIdbTx("readonly", store => store.get(key), 4e3);
} catch (err) {
try {
const raw = localStorage.getItem(key);
if (raw === null) return undefined;
try {
return JSON.parse(raw);
} catch (e) {
return raw;
}
} catch (lsErr) {
console.error("[BB Engine] readAsyncStorage localStorage fallback failed", lsErr);
return undefined;
}
}
}
const BB_TRACKER_HEAVY_FIELDS = [ "diagnostics", "fatigueDiagnostics", "fatigueDiag", "advancedStatsDiagnostic", "volatilityDiagnostic", "engineABSnapshot", "integrityDecisionPath", "calibrationProvenance", "marketIntegrity" ];
function bbLeanTrackerJson(value, dropSnapshots) {
try {
const parsed = typeof value === "string" ? JSON.parse(value) : JSON.parse(JSON.stringify(value));
const lean = p => {
if (!p || typeof p !== "object") return p;
const o = {
...p
};
BB_TRACKER_HEAVY_FIELDS.forEach(k => delete o[k]);
if (dropSnapshots) delete o.snapshot;
return o;
};
if (Array.isArray(parsed.activePicks)) parsed.activePicks = parsed.activePicks.map(lean);
if (Array.isArray(parsed.archivedPicks)) parsed.archivedPicks = parsed.archivedPicks.map(lean);
return JSON.stringify(parsed);
} catch (_e) {
return null;
}
}
function bbPruneTrackerJsonArchived(value, keepArchived, dropSnapshots) {
try {
const base = bbLeanTrackerJson(value, dropSnapshots);
if (!base) return null;
const parsed = JSON.parse(base);
if (Array.isArray(parsed.archivedPicks)) {
const _ts = p => bbTrackerPickAgeRefMs(p) || 0;
parsed.archivedPicks = parsed.archivedPicks.slice().sort((a, b) => _ts(b) - _ts(a)).slice(0, Math.max(0, Number(keepArchived) || 0));
}
return JSON.stringify(parsed);
} catch (_e) {
return null;
}
}
