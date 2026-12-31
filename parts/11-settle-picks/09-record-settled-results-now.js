/* PART of index.html. */
/* Design: A result is asked for only when the game can be over, and not again within four minutes. */
const BB_GAME_CAN_END_MS = 75 * 6e4, BB_RESULT_ASK_GAP_MS = 4 * 6e4;
const g_bbResultAskedAt = new Map;
function bbTrackerResultDue(p, now, force) {
const ts = safeParseDate(p && p.eventDate);
if (!ts || now - ts < BB_GAME_CAN_END_MS) return false;
return force || now - (g_bbResultAskedAt.get(String(p.eventId)) || 0) >= BB_RESULT_ASK_GAP_MS;
}
/* Design: a pick saved under a bookmaker's own number ("sr:match:37814168") gets the number its final score is found under: ESPN's for the leagues the app reads there,
   Sportradar's for all others. The server knows both; an answer is kept, a missing one is asked again after ten minutes. */
const g_bbRealIds = new Map;
async function bbRealGameIds(picks) {
const now = Date.now(), num = v => { const m = /^(?:sr:match:)(\d{1,12})$/.exec(String(v || "").trim()); return m ? m[1] : ""; };
const ask = Array.from(new Set((picks || []).map(p => num(p && p.eventId)).filter(n => n && !(g_bbRealIds.has(n) && (g_bbRealIds.get(n).sr || g_bbRealIds.get(n).espn || now - g_bbRealIds.get(n).at < 6e5)))));
for (let i = 0; i < ask.length; i += 60) {
const part = ask.slice(i, i + 60);
let got = null;
try {
const ctl = new AbortController, stop = setTimeout(() => ctl.abort(), 6e3);
try {
const r = await fetch(bbWorkerBase() + "/sporty/realid?ids=" + part.join(","), { cache: "no-store", signal: ctl.signal });
got = r.ok ? (await r.json()).ids : null;
} finally { clearTimeout(stop); }
} catch (_e) {}
if (got) part.forEach(n => g_bbRealIds.set(n, { at: now, sr: String(got[n] && got[n].sr || ""), espn: String(got[n] && got[n].espn || "") }));
}
return p => { const n = num(p && p.eventId); return n ? g_bbRealIds.get(n) || null : null; };
}
/* Design: both ways of settling (live board and results check) write the same log and start the same learning. */
/* a pick that is opened again: its entry leaves the accuracy list and the numbers made of it */
function bbAccuracyName(p) { return [ p.pickId || p.id || p.trackingId || p.signature || p.eventId || "", p.marketKey || "", p.side || "", p.lineAtPick != null ? p.lineAtPick : p.line != null ? p.line : "" ].map(String).join("|"); }
function bbForgetSettledResult(p) {
const id = String(p.id || p.trackingId || p.eventId || "") + "|" + String(p.marketKey || "") + "|" + String(p.lineAtPick != null ? p.lineAtPick : p.line != null ? p.line : "");
const log = JSON.parse(localStorage.getItem("bb_engine_accuracy_log") || "[]"), left = (Array.isArray(log) ? log : []).filter(e => !(e && (e.pickId === bbAccuracyName(p) || e.pickId === id)));
if (!Array.isArray(log) || left.length === log.length) return false;
localStorage.setItem("bb_engine_accuracy_log", JSON.stringify(left));
if (left.filter(e => e && e.brierContrib !== null && bbStrictFinite(e.brierContrib) && bbStrictFinite(e.decWinProb)).length < 20) localStorage.removeItem("BB_CALIBRATION_METRICS");
else bbRecordSettledResults([]);
return true;
}
function bbRecordSettledResults(changedPicks) {
try { bbRecordSettledResultsNow(changedPicks); } catch (_x) { if (typeof trackerDebug === "function") trackerDebug("swallowed: recordSettled", { error: String(_x && _x.message || _x).slice(0, 200) }); throw _x; }
}
function bbRecordSettledResultsNow(changedPicks) {
try {
const _ACCLOG = "bb_engine_accuracy_log";
let _log = [];
try {
_log = JSON.parse(localStorage.getItem(_ACCLOG)) || [];
} catch (_) {
_log = Array.isArray(_log) ? _log.filter(e => e && typeof e === "object" && !Array.isArray(e)) : [];
engineDebug("bb_engine_accuracy_log parse failed (settle path)", {
error: _?.message || String(_)
});
}
const bbDecisiveProbability = function(winProbability, pushProbability) {
const wp = Number(winProbability), pp = Number(pushProbability);
if (!Number.isFinite(wp) || wp < 0 || wp > 1 || !Number.isFinite(pp) || pp < 0 || pp >= 1 || wp > 1 - pp + 1e-12) return null;
return Math.min(1, Math.max(0, wp / (1 - pp)));
};
(changedPicks || []).filter(p => {
const s = String(p.resultStatus || "").toLowerCase();
return (s === "win" || s === "loss" || s === "push") && p.actualScore != null && (p.projection != null || p.proj != null);
}).forEach(p => {
const _isMarginAcc = /^(?:handicap|w_ou|winner)$/.test(String(p.marketKey || "").toLowerCase());
const _proj = Number(p.projection != null ? p.projection : p.proj), _actual = _isMarginAcc ? null : typeof actualForMarket === "function" && Number.isFinite(actualForMarket(p)) ? actualForMarket(p) : Number(p.actualScore);
if (!bbStrictFinite(_proj) || !_isMarginAcc && !bbStrictFinite(_actual)) return;
const _result = String(p.resultStatus || "").toLowerCase();
const _outcome = _result === "win" ? 1 : _result === "loss" ? 0 : .5;
const _wp = bbStrictFinite(p.winProbability) ? Number(p.winProbability) : null;
const _dec = bbStrictFinite(p.decisiveWinProbability) && Number(p.decisiveWinProbability) >= 0 && Number(p.decisiveWinProbability) <= 1 ? Math.min(1, Math.max(0, Number(p.decisiveWinProbability))) : bbStrictFinite(p.winProbability) && bbStrictFinite(p.pushProbability) ? bbDecisiveProbability(p.winProbability, p.pushProbability) : null;
const _sig = bbAccuracyName(p), _oldSig = String(p.id || p.trackingId || p.eventId || "") + "|" + String(p.marketKey || "") + "|" + String(p.lineAtPick != null ? p.lineAtPick : p.line != null ? p.line : "");
const _entry = {
pickId: _sig,
ts: (new Date).toISOString(),
league: p.league || "",
market: p.marketKey || "",
side: p.side || "",
proj: _proj,
actual: _actual,
line: Number(p.lineAtPick || p.line || 0),
error: _isMarginAcc ? null : _actual - _proj,
result: _result,
grade: bbNormalizeGradeLabel(p.confidenceGrade || p.confidence || ""),
winProb: _wp,
decWinProb: _result !== "win" && _result !== "loss" ? null : _dec,
probabilityBasis: "decisive",
brierContrib: _result !== "win" && _result !== "loss" || _dec === null ? null : Math.pow(_dec - _outcome, 2),
edgePct: bbStrictFinite(p.edgePct) ? Number(p.edgePct) : null
};
