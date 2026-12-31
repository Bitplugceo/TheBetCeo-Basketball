/* PART of index.html. Inside fetchScheduleCore, piece 2 of 6. */
const _summarizeRef = async ref => {
let ms = NaN;
let os = NaN;
let isHome = null;
let h1m = 0, h1o = 0;
let gotLS = false;
let qMine = null;
let qOpp = null;
let advanced = null;
let advancedAudit = null;
let pacePlayerFallbackAttempted = false;
let paceWentToOT = false;
let onCourt = null;
try {
const key = `${base}:sum:${ref.id}`;
const summaryUrl = `${base}/summary?event=${encodeURIComponent(ref.id)}`;
let data = null;
const _maxSummaryAttempts = 2;
const _requiredLineCount = _verifiedRegP;
for (let _attempt = 1; _attempt <= _maxSummaryAttempts; _attempt++) {
try {
const _summaryPromise = _summaryCache.has(key) ? _summaryCache.get(key) : (() => {
const _p = proxyFetch(summaryUrl, 12e3).catch(err => {
_summaryCache.delete(key);
throw err;
});
cacheSet(_summaryCache, key, _p);
return _p;
})();
data = await _summaryPromise;
ref.summaryResponseReceived = !!data;
const _probeComp = data?.header?.competitions?.[0];
const _probeTeams = Array.isArray(_probeComp?.competitors) ? _probeComp.competitors : [];
const _probeMine = _probeTeams.find(c => matchesTeam(c, tId));
const _probeOpp = _probeTeams.find(c => c !== _probeMine);
if (!_probeComp || !_probeMine || !_probeOpp) {
throw new Error("summary response is missing the target team/opponent rows");
}
if (_requiredLineCount === 2 || _requiredLineCount === 4) {
const _periodCheck = stripOTFromScores(_probeMine?.score, _probeOpp?.score, _probeMine?.linescores, _probeOpp?.linescores, _requiredLineCount, {
provider: "espn_summary_retry",
eventId: String(ref.id || "")
});
if (!_periodCheck || _periodCheck.refused !== false || _periodCheck.regulationOnly !== true) {
throw new Error("summary response lacks valid regulation-period scores that reconcile to the official final" + (_periodCheck && _periodCheck.reason ? ": " + _periodCheck.reason : ""));
}
}
ref.summaryAttempts = _attempt;
ref.summaryFetchOk = true;
ref.summaryError = "";
break;
} catch (_summaryAttemptError) {
ref.summaryAttempts = _attempt;
ref.summaryError = String(_summaryAttemptError?.message || _summaryAttemptError || "summary request failed").slice(0, 240);
_summaryCache.delete(key);
try {
if (typeof _proxyFetchCache !== "undefined") _proxyFetchCache.delete(summaryUrl);
} catch (_proxyCacheDrop) {}
if (_attempt >= _maxSummaryAttempts || window.__abortSignal && window.__abortSignal.aborted) throw _summaryAttemptError;
engineDebug("fetchScheduleCore summary retry", {
teamId: tId,
eventId: String(ref.id),
date: ref.date || null,
attempt: _attempt,
reason: ref.summaryError
});
await new Promise(resolve => setTimeout(resolve, 350 * _attempt));
}
}
const hc = data?.header?.competitions?.[0];
const boxscore = data?.boxscore;
onCourt = bbPlayersOnCourt(boxscore, tId);
if (hc) {
const competitors = hc?.competitors || [];
const mine = competitors.find(c => matchesTeam(c, tId));
