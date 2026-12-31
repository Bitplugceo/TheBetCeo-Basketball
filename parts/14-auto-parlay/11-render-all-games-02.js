/* PART of index.html. Inside , piece 10 of 15. */
function candidateRank(x) {
var mode = String(S.cfg.rankBy || "WIN").toUpperCase();
if (mode === "TIME") return -startMs(g);
return Number(x.win);
}
return src.sort(function(a, b) {
var ar = candidateRank(a), br = candidateRank(b);
if (ctx.sortTime === true || String(S.cfg.rankBy || "WIN").toUpperCase() === "TIME") {
return (startMs(g) || 9e15) - (startMs(g) || 9e15) || Number(b.win) - Number(a.win);
}
if (Number.isFinite(ar) !== Number.isFinite(br)) return Number.isFinite(br) ? 1 : -1;
if (Number.isFinite(ar) && Math.abs(br - ar) > 1e-9) return br - ar;
return Number(!!b.lock) - Number(!!a.lock) || gradeRank(b.grade) - gradeRank(a.grade);
});
}
var hardHiddenGames = 0;
var groups = all.map(function(g) {
var picks = g && g.status === "play" ? candidates(g) : [];
var main = picks.filter(function(x) {
return !!x.lock;
})[0] || picks[0] || null;
if (g && g.status === "play" && !picks.length && apStoredHasH2HFail(g)) hardHiddenGames++;
return {
g: g,
picks: picks,
main: main,
backups: main ? picks.filter(function(x) {
return x !== main;
}) : []
};
}).filter(function(gr) {
return !!gr.main;
});
groups.sort(function(a, b) {
var mode = ctx.sortTime === true ? "TIME" : String(S.cfg.rankBy || "WIN").toUpperCase();
if (mode === "TIME") return (startMs(a.g) || 9e15) - (startMs(b.g) || 9e15) || Number(b.main.win) - Number(a.main.win);
return Number(b.main.win) - Number(a.main.win) || gradeRank(b.main.grade) - gradeRank(a.main.grade) || (startMs(a.g) || 9e15) - (startMs(b.g) || 9e15);
});
var configuredLegCount = SlipMix.keep(S.cfg);
var activeRankMode = ctx.sortTime === true ? "TIME" : String(S.cfg.rankBy || "WIN").toUpperCase();
var parlaySelection = selectParlayEx(all, configuredLegCount, {
now: Date.now(),
track: getTrackCached(),
rankBy: activeRankMode,
minGrade: S.cfg.minGrade || "C",
requireBookIdentity: false
});
var selectedOrder = new Map;
var selectedLegs = Array.isArray(parlaySelection.sel) ? parlaySelection.sel : [];
selectedLegs.forEach(function(leg, index) {
selectedOrder.set(String(leg.key || ""), index);
var gr = groups.find(function(x) {
return String(x.g && x.g.key || "") === String(leg.key || "");
});
if (gr) {
gr.main = leg.best;
var selectedIdentity = [ leg.best && leg.best.marketKey, leg.best && leg.best.pick, leg.best && leg.best.line, leg.best && leg.best.book && leg.best.book.eventId, leg.best && leg.best.book && leg.best.book.marketId, leg.best && leg.best.book && leg.best.book.specifier, leg.best && leg.best.book && leg.best.book.outcomeId ].map(function(v) {
return String(v == null ? "" : v);
}).join("|");
gr.backups = gr.picks.filter(function(candidate) {
var candidateIdentity = [ candidate && candidate.marketKey, candidate && candidate.pick, candidate && candidate.line, candidate && candidate.book && candidate.book.eventId, candidate && candidate.book && candidate.book.marketId, candidate && candidate.book && candidate.book.specifier, candidate && candidate.book && candidate.book.outcomeId ].map(function(v) {
return String(v == null ? "" : v);
}).join("|");
return candidateIdentity !== selectedIdentity;
});
gr.selectedCal = leg.cal;
}
});
groups.sort(function(a, b) {
var ai = selectedOrder.has(String(a.g.key || "")) ? selectedOrder.get(String(a.g.key || "")) : Infinity;
var bi = selectedOrder.has(String(b.g.key || "")) ? selectedOrder.get(String(b.g.key || "")) : Infinity;
if (ai !== bi) return ai - bi;
if (activeRankMode === "TIME") return (startMs(a.g) || 9e15) - (startMs(b.g) || 9e15);
return Number(b.main && b.main.win) - Number(a.main && a.main.win) || gradeRank(b.main && b.main.grade) - gradeRank(a.main && a.main.grade);
});
ctx.tableSel = selectedLegs; ctx.canLegs = parlaySelection.games; /* how many legs there could be */
function liveStatusRows() {
if (ctx.fullView === true) return [];
return all.filter(function(g) {
return g && [ "pending", "error", "nodata", "noline", "gone" ].indexOf(g.status) >= 0 && (ctx.running || g.status !== "pending"); /* what failed stays in the table with its reason when the run is over */
}).map(function(g) {
var st = g.status === "pending" ? "PENDING" : g.status === "error" ? "ERROR" : g.status === "noline" ? "NO LINES — SKIPPED" : g.status === "gone" ? "DROPPED" : "NO DATA";
return '<tr class="apStatusRow"><td>' + esc(fmtTime(g)) + "</td><td>" + esc(g.leagueLabel || g.league || "NaN") + "</td><td>" + esc((g.home || "NaN") + " vs " + (g.away || "NaN")) + '</td><td colspan="4" style="opacity:.65">' + st + (g.err ? " · " + esc(g.err) : "") + "</td><td>NaN</td></tr>";
});
}
ctx.shown = groups.length;
var liveRows = liveStatusRows();
if (!groups.length && !liveRows.length) {
ctx.tableSel = [];
wrap.innerHTML = '<div class="apEmpty">No picks available.' + (hardHiddenGames ? " " + esc(hardHiddenGames + " game" + (hardHiddenGames === 1 ? "" : "s") + " left out in Hard: the meetings or the last five games are against the pick.") : "") + "</div>";
return;
}
/* the lock of the game; when a setting hides that pick, the pick that is shown first carries it */
function isLocked(b, g) {
var gr = groups.find(function(x) { return x.g === g; });
if (!gr) return false;
var real = [ gr.main ].concat(gr.backups).filter(function(x) { return x && x.lock; })[0];
return real ? b === real : b === gr.main && [].concat(g.alts || [], g.best || []).some(function(x) { return x && !!(x.lock || x.c && x.c.lock); }); /* a game without a lock shows none */
}
