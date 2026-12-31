/* PART of index.html. */
function bbPurgeH2HCaches(base, teamAId) {
const tA = String(teamAId);
const schedPrefix = String(base) + ":sched:" + tA + ":";
const urlPrefix = String(base) + "/teams/" + tA + "/schedule?";
try {
Array.from(_schedCache.keys()).forEach(k => {
if (String(k).indexOf(schedPrefix) === 0) _schedCache.delete(k);
});
} catch (_e1) {}
try {
Array.from(_proxyFetchCache.keys()).forEach(k => {
if (String(k).indexOf(urlPrefix) === 0) _proxyFetchCache.delete(k);
});
} catch (_e2) {}
try {
Array.from(_bbRdInflight.keys()).forEach(k => {
if (String(k).indexOf(urlPrefix) === 0) _bbRdInflight.delete(k);
});
} catch (_e3) {}
try {
const m = window.__bbPrimedH2H && window.__bbPrimedH2H.map || {};
Object.keys(m).forEach(k => { if (k.indexOf(schedPrefix) === 0) delete m[k]; });
Array.from(_summaryCache.keys()).forEach(k => { if (String(k).indexOf(String(base) + ":sum:") === 0) _summaryCache.delete(k); });
[ _proxyFetchCache, _bbRdInflight ].forEach(c => Array.from(c.keys()).forEach(k => { if (String(k).indexOf(String(base) + "/summary?event=") === 0) c.delete(k); }));
} catch (_e4) {}
}
/* LOCKED INPUT bbFetchH2HWithRetry: owner order, do not change. */
async function bbFetchH2HWithRetry(base, teamAId, teamBId, leagueKey) {
let games = [], best = null;
for (let attempt = 0; attempt <= 2; attempt++) {
try {
games = await fetchH2HCore(base, teamAId, teamBId, leagueKey);
} catch (e) {
logDebug("H2H fetch attempt failed", e);
try {
if (typeof bbCaptureEngineErrorNote === "function") bbCaptureEngineErrorNote("h2h", "H2H fetch attempt " + (attempt + 1) + " failed: " + String(e && e.message || e), "", false);
} catch (_h2capE) {}
games = [];
try {
Object.defineProperty(games, "bbIncomplete", {
value: true,
enumerable: false,
configurable: true
});
} catch (_eD) {}
}
if (!Array.isArray(games)) games = [];
if (best && (games.bbIncomplete ? !(best.bbIncomplete && games.length > best.length) : games.length < best.length)) games = best;
best = games;
if (window.__abortSignal && window.__abortSignal.aborted) return games;
const clean = !games.bbIncomplete;
if (games.length >= 5 && clean) return games;
if (clean && attempt >= 1) break;
if (attempt >= 2) break;
bbPurgeH2HCaches(base, teamAId);
await new Promise(r => setTimeout(r, 500 * (attempt + 1)));
if (window.__abortSignal && window.__abortSignal.aborted) return games;
}
try {
if (typeof bbCaptureEngineErrorNote === "function" && (!games || !games.length || games.bbIncomplete === true)) bbCaptureEngineErrorNote("h2h", "H2H incomplete after retries: got " + (games ? games.length : 0) + " game(s)" + (games && games.bbIncomplete === true ? " (provider response incomplete)" : "") + " for " + String(leagueKey || ""), "", false);
} catch (_h2capE2) {}
return games;
}
/* END LOCKED INPUT */
