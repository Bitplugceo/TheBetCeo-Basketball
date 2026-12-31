/* PART of index.html. */
function bbQxIngestRows(rows, leagueKey, source, opts) {
var ledger = {
examined: 0,
accepted: 0,
rejected: {},
examples: []
};
var reject = function(reason, g, error) {
ledger.rejected[reason] = (ledger.rejected[reason] || 0) + 1;
if (ledger.examples.length < 80) ledger.examples.push({
id: g && g.id != null ? String(g.id) : null,
reason: reason,
detail: error ? String(error && error.message || error).slice(0, 180) : undefined
});
};
try {
if (!Array.isArray(rows) || !rows.length) {
return 0;
}
opts = opts || {};
var st = bbQxStoreLoad(), added = 0, lk = String(leagueKey || "");
rows.forEach(function(g) {
ledger.examined++;
try {
if (!g || g.id == null || String(g.id).trim() === "") {
reject("missing_game_id", g);
return;
}
if (g.isEnded === 0 || g.isEnded === false || g.isStarted && g.isEnded === 0) {
reject("unfinished_or_live", g);
return;
}
if (opts.requireStatus && !(g.isEnded === true || g.isEnded === 1)) {
reject("status_unknown", g);
return;
}
var H = g.home || g.homeTeam, A = g.away || g.awayTeam;
if (!H || !A) {
reject("missing_team_side", g);
return;
}
/* Design: the feed of the two European cups hands its games in under its own short name (el_E, el_U); the format is known by the league's name. */
var formatKey = { el_E: "euroleague", el_U: "eurocup" }[lk] || leagueKey, regulationPeriods = typeof getLeagueRegulationPeriods === "function" ? getLeagueRegulationPeriods(formatKey) : null;
if (regulationPeriods !== 2 && regulationPeriods !== 4) {
reject("unknown_regulation_period_format", g);
return;
}
var hAllP = bbQxPeriods(H), aAllP = bbQxPeriods(A);
var hf = Number(H.score), af = Number(A.score);
if (!bbStrictFinite(H.score) || !bbStrictFinite(A.score) || !Number.isInteger(hf) || !Number.isInteger(af) || hf <= 0 || af <= 0) {
reject("missing_or_invalid_final_score", g);
return;
}
var expectedPeriods = regulationPeriods === 2 ? 2 : 4;
var hq = regulationPeriods === 2 ? hAllP && hAllP.length >= 2 ? hAllP.slice(0, 2) : null : bbQxQ4(H);
var aq = regulationPeriods === 2 ? aAllP && aAllP.length >= 2 ? aAllP.slice(0, 2) : null : bbQxQ4(A);
var periodsValid = false, hs = hf, as = af;
if (hq && aq && hAllP && aAllP && hAllP.length === aAllP.length && hAllP.length >= expectedPeriods && hq.length === expectedPeriods && aq.length === expectedPeriods && hq.every(function(v) {
return Number.isInteger(v) && v >= 0;
}) && aq.every(function(v) {
return Number.isInteger(v) && v >= 0;
})) {
var hReg = hq.reduce(function(x, y) {
return x + y;
}, 0), aReg = aq.reduce(function(x, y) {
return x + y;
}, 0);
var hAll = hAllP.reduce(function(x, y) {
return x + y;
}, 0), aAll = aAllP.reduce(function(x, y) {
return x + y;
}, 0);
var gapH = hf - hReg, gapA = af - aReg;
var extraH = hAllP.slice(expectedPeriods), extraA = aAllP.slice(expectedPeriods);
var hasExtraPeriods = hAllP.length > expectedPeriods || aAllP.length > expectedPeriods;
var extraReconciles = hasExtraPeriods && hAllP.length > expectedPeriods && aAllP.length > expectedPeriods && hAllP.length === aAllP.length && extraH.length > 0 && extraA.length === extraH.length && Math.abs(extraH.reduce(function(x, y) {
return x + y;
}, 0) - gapH) < .5 && Math.abs(extraA.reduce(function(x, y) {
return x + y;
}, 0) - gapA) < .5 && (gapH > 0 || gapA > 0);
var statusObj = g.status && typeof g.status === "object" ? g.status : null;
var statusText = [ typeof g.status === "string" ? g.status : "", statusObj && statusObj.type, statusObj && statusObj.name, statusObj && statusObj.description, g.statusType, g.gameStatus ].filter(Boolean).join(" ");
var explicitOT = g.overtime === true || g.isOvertime === true || g.afterExtraTime === true || /afterExtraTime|after extra time|overtime|\bAOT\b/i.test(statusText);
var noScoreGap = gapH === 0 && gapA === 0;
var scoreGapVerified = hasExtraPeriods ? extraReconciles : noScoreGap || explicitOT && (gapH > 0 || gapA > 0);
var allRowsReconcile = hasExtraPeriods ? hAll === hf && aAll === af : hf >= hReg && af >= aReg;
periodsValid = hReg > 0 && aReg > 0 && allRowsReconcile && hf >= hReg && af >= aReg && scoreGapVerified;
if (periodsValid) {
hs = hReg;
as = aReg;
}
}
if (!periodsValid) {
reject("unverified_regulation_periods", g);
return;
}
