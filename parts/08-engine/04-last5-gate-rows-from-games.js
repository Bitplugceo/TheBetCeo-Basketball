/* PART of index.html. */
function bbQuartersOf(side) {
try {
if (side && Number(side.regPeriods) === 2) return null;
var q = side && (side.quarters || side.partials);
if (!q) return null;
var v = [ q.q1 ?? q.partials1, q.q2 ?? q.partials2, q.q3 ?? q.partials3, q.q4 ?? q.partials4 ].map(function(x) {
return x == null || String(x).trim() === "" ? NaN : Number(x);
});
if (!v.every(function(x) {
return Number.isSafeInteger(x) && x >= 0;
})) return null;
var sc = Number(side.score);
if (!(Number.isSafeInteger(sc) && sc > 0)) return null;
if (Number.isFinite(sc) && sc > 0) {
var s4 = v[0] + v[1] + v[2] + v[3], otp = typeof bbSideOtPoints === "function" ? bbSideOtPoints(side) : 0;
if (Math.abs(s4 - sc) >= .5 && !(otp > 0 && Math.abs(s4 + otp - sc) < .5)) return null;
}
return v;
} catch (_eQ) {
return null;
}
}
function bbQuartersFromArr(arr, total) {
if (!Array.isArray(arr) || arr.length !== 4 || !arr.every(function(x) {
return Number.isSafeInteger(x) && x >= 0;
})) return null;
return Math.abs(arr[0] + arr[1] + arr[2] + arr[3] - Number(total)) < .5 ? arr : null;
}
function bbLast5FillQuarterBoxes(entries) {
var ok = (entries || []).filter(function(e) {
return e && Array.isArray(e.aQ) && Array.isArray(e.bQ) && e.aQ.length === 4 && e.bQ.length === 4;
});
var set = function(id, arr) {
var el = document.getElementById(id);
if (el) el.value = arr.slice(0, BB_H2H_WINDOW).join(",");
};
BB_H2H_Q_IDS.forEach(function(id) {
var el = document.getElementById(id);
if (el) el.value = "";
});
if (ok.length < 2) return ok.length;
for (var i = 0; i < 4; i++) {
set("aQ" + (i + 1) + "H2H", ok.map(function(e) {
return e.aQ[i];
}));
set("bQ" + (i + 1) + "H2H", ok.map(function(e) {
return e.bQ[i];
}));
}
var tots = ok.map(function(e) {
return e.aQ.map(function(x, i) {
return x + e.bQ[i];
});
});
set("hqH2H", tots.map(function(t) {
return Math.max.apply(null, t);
}));
set("lqH2H", tots.map(function(t) {
return Math.min.apply(null, t);
}));
return ok.length;
}
function bbH2HStrictScoreInt(value) {
if (value == null || typeof value === "boolean" || String(value).trim() === "") return NaN;
var n = Number(value);
return Number.isSafeInteger(n) && n >= 0 ? n : NaN;
}
function bbH2HValidatedQuarterPair(aRaw, bRaw, regARaw, regBRaw) {
if (!Array.isArray(aRaw) || !Array.isArray(bRaw) || aRaw.length !== 4 || bRaw.length !== 4) return null;
var a = aRaw.map(bbH2HStrictScoreInt), b = bRaw.map(bbH2HStrictScoreInt);
var regA = bbH2HStrictScoreInt(regARaw), regB = bbH2HStrictScoreInt(regBRaw);
if (!a.every(Number.isSafeInteger) || !b.every(Number.isSafeInteger) || !Number.isSafeInteger(regA) || !Number.isSafeInteger(regB)) return null;
if (a.reduce(function(x, y) {
return x + y;
}, 0) !== regA || b.reduce(function(x, y) {
return x + y;
}, 0) !== regB) return null;
return {
a: a,
b: b,
regulationA: regA,
regulationB: regB
};
}
function bbLast5GateRowsFromGames(games, isTeamA, selectionMeta) {
return (games || []).map(function(g, i) {
var A = isTeamA(g.teamAId), n = function(x) {
return bbStrictFinite(x) ? Number(x) : NaN;
};
var aFT = n(A ? g.scoreA : g.scoreB), bFT = n(A ? g.scoreB : g.scoreA);
var h1a = n(A ? g.h1A : g.h1B), h1b = n(A ? g.h1B : g.h1A);
var directH2A = n(A ? g.h2A : g.h2B), directH2B = n(A ? g.h2B : g.h2A);
var _quarterPair = bbH2HValidatedQuarterPair(A ? g.qA : g.qB, A ? g.qB : g.qA, A ? g.scoreA : g.scoreB, A ? g.scoreB : g.scoreA);
var aq = _quarterPair ? _quarterPair.a : null, bq = _quarterPair ? _quarterPair.b : null;
var quarterH2Valid = !!_quarterPair;
var aH2 = quarterH2Valid ? aq[2] + aq[3] : directH2A;
var bH2 = quarterH2Valid ? bq[2] + bq[3] : directH2B;
var otFlag = !!(g.ot === true || g.overtime === true || g.isOT === true || typeof bbIsOtEvent === "function" && bbIsOtEvent(g));
return {
id: String(g.eventId || g.id || "g" + i),
ts: h2hGameTimeMs(g),
aFT: aFT,
bFT: bFT,
aFull: n(A ? g.fullScoreA : g.fullScoreB),
bFull: n(A ? g.fullScoreB : g.fullScoreA),
ot: otFlag,
aH1: h1a,
bH1: h1b,
aH2: aH2,
bH2: bH2,
hasH1: h1a >= 0 && h1b >= 0,
aQ: aq,
bQ: bq,
competitionId: bbH2HEventCompetitionId(g),
teamAId: String(A ? g.teamAId || "" : g.teamBId || ""),
teamBId: String(A ? g.teamBId || "" : g.teamAId || ""),
eventStatus: String(g.status && (g.status.type || g.status.name) || g.status || g.statusName || g.statusText || ""),
h2hSelectionVerified: g.__bbH2HScopeVerified === true,
feedScopeVerified: g.feedScopeVerified === true,
feedScopeProvider: String(g.feedScopeProvider || ""),
feedScopeKey: String(g.feedScopeKey || ""),
feedCompetitionCode: String(g.feedCompetitionCode || ""),
feedSeasonCode: String(g.feedSeasonCode || ""),
seasonCategory: String(g.seasonCategory || "").toUpperCase(),
provider: String(g.provider || ""),
selectedLeague: String(g.__bbH2HSelectedLeague || selectionMeta && selectionMeta.league || "").toLowerCase(),
__bbH2HSelectedCompetitionIds: Array.isArray(g.__bbH2HSelectedCompetitionIds) ? g.__bbH2HSelectedCompetitionIds.slice() : selectionMeta && Array.isArray(selectionMeta.selectedCompetitionIds) ? selectionMeta.selectedCompetitionIds.slice() : []
};
});
}
