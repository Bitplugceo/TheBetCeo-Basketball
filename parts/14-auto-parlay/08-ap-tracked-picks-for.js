/* PART of index.html. Inside , piece 7 of 15. */
var AP_NO_LINES = "Bookmaker lines were not loaded for this game (timeout or missing market lines)";
function apHasLines() {
return [ "ftMarket", "h1Market", "h2Market", "teamAMarket", "teamBMarket", "h1TeamAMarket", "h1TeamBMarket", "q1Market", "q2Market", "q3Market", "q4Market", "teamAQ1Market", "teamBQ1Market", "hqMarket", "lqMarket", "hcpMarket" ].some(function(id) {
var el = $(id), t = String(el && el.value || "").trim();
return t !== "" && isFinite(Number(t)) && (id === "hcpMarket" || Number(t) > 0);
});
}
/* a stored answer that was worked out without one line: it says nothing about the game */
function apNoLineGame(g) {
return !!g && !g.best && (g.projections || []).length > 0 && g.projections.every(function(p) { return !p || p.line === null || p.line === undefined; });
}
/* Design: a market whose line did not come this time keeps the answer of the ready prediction, which had one. */
function apKeepReady(g, picks) {
var r = null;
try { r = apShadowSlatePicksFor(g, "ready"); } catch (_kr) { r = null; }
if (!r || r.broken) return picks;
var by = {}, lock = picks.some(function(p) { return p && p.isLock; });
r.picks.forEach(function(p) { if (isFinite(usedLine(p))) by[String(p.marketKey).toLowerCase()] = p; });
return picks.map(function(p) {
var k = p && !isFinite(usedLine(p)) ? by[String(p.marketKey || "").toLowerCase()] : null;
return !k ? p : lock && k.isLock ? Object.assign({}, k, { isLock: false }) : k;
});
}
/* Design: booking details are asked for three games at a time, so a table that is filled at once does not send a hundred questions together. */
var _apBook = { on: 0, wait: [] };
function apBookTurn(fn) {
return new Promise(function(res, rej) {
function go() {
_apBook.on++;
Promise.resolve().then(fn).then(res, rej).then(function() {
_apBook.on--;
var next = _apBook.wait.shift();
if (next) next();
});
}
if (_apBook.on < 3) go(); else _apBook.wait.push(go);
});
}
/* Design: Auto Parlay fills from picks that were already predicted; it never predicts them again. */
var apBookSearch = {};
async function apFinishGame(g, picks, meta) {
g.sidesTurned = !!(meta && meta.homeAwayReversedWarning);
try {
apAttachSportyBook(picks, meta, g);
} catch (_bkId) {}
try {
if (typeof apResolveSportyBookAsync === "function") {
/* Design: the searches of one game are numbered; only the answer to the newest prediction may write into the game. */
var turn = apBookSearch[g.key] = (apBookSearch[g.key] || 0) + 1, from = g.src === "shadow" ? g.shadowBatchId : "";
apBookTurn(function () { return apResolveSportyBookAsync(picks, meta, g); }).then(function (n) {
if (!(Number(n) > 0)) return;
if (from && window.bbReady) window.bbReady.keepBooks(from, picks);
if (apBookSearch[g.key] !== turn) return;
var freshBook = bestOfGame(picks, meta);
if (freshBook && freshBook.best && S.games && S.games[g.key] === g) {
g.best = freshBook.best;
g.alts = freshBook.alts && freshBook.alts.length ? freshBook.alts : [ freshBook.best ];
try { save(); renderLive(); } catch (_renderBook) {}
}
}).catch(function () {});
}
} catch (_bkRes) {  }
var res = bestOfGame(picks, meta);
g.projections = picks.map(function(p) {
if (!p || typeof p !== "object") return null;
var proj = fin(p.proj) ? Number(p.proj) : fin(p.projection) ? Number(p.projection) : fin(p.projectedTotal) ? Number(p.projectedTotal) : fin(p.meanProjection) ? Number(p.meanProjection) : NaN;
var ln = usedLine(p), rawPick = String(p.displayPick || p.bufferedPickText || p.pick || "NO PLAY").trim();
var isNoPlay = !rawPick || /^NO PLAY$/i.test(rawPick);
if (!isFinite(proj) && !isNoPlay && !p.projectionOnly) return null;
return {
market: marketName(p),
marketKey: String(p.marketKey || ""),
line: isFinite(ln) ? ln : null,
projection: isFinite(proj) ? Number(proj) : null,
pick: rawPick || "NO PLAY",
grade: bbCanonicalPredictionGrade(p),
win: fin(p.winProbability) ? Number(p.winProbability) : null,
lock: !!p.isLock,
reason: String(p.noPlayReason || p.whyPick || p.note || "")
};
}).filter(Boolean);
g.at = Date.now();
g.err = "";
g.eventId = String(meta.eventId || g.value || "");
if (meta.eventDate && !g.eventDate) g.eventDate = String(meta.eventDate);

if (res.best) {
g.status = "play";
g.best = res.best;
g.alts = res.alts && res.alts.length ? res.alts : [ res.best ];
} else {
var _allLineBlocked = g.projections.length > 0 && g.projections.every(function(pr) {
return pr.line == null && String(pr.pick || "").toUpperCase() === "NO PLAY" && /line/i.test(String(pr.reason || ""));
});
g.status = _allLineBlocked ? "noline" : (g.projections && g.projections.length ? "projection" : "noplay");
g.best = null;
g.alts = [];
g.err = _allLineBlocked ? AP_NO_LINES : "No actionable pick cleared the engine's own eligibility rules";
}
}
