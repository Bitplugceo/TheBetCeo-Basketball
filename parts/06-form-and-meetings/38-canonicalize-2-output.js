/* PART of index.html. Inside canonicalize, piece 2 of 2. */
candidates.sort((a, b) => b.timestamp - a.timestamp);
const cutoffRaw = typeof bbResolvePredictionCutoffMs === "function" ? bbResolvePredictionCutoffMs(null, typeof AppState !== "undefined" && AppState.context && AppState.context.data || null) : NaN;
const cutoff = Number.isFinite(cutoffRaw) ? cutoffRaw : function() {
const _d = new Date;
_d.setHours(23, 59, 59, 999);
return _d.getTime();
}();
const eligible = candidates.filter(r => {
const _settleMs = Number.isFinite(r.providerSettledAtMs) ? r.providerSettledAtMs : Number.isFinite(r.settledAtMs) ? r.settledAtMs : r.availabilityEstimateMs;
return Number.isFinite(_settleMs) && _settleMs < cutoff && _settleMs <= Date.now() && r.timestamp <= Date.now();
});
const rows = eligible.slice(0, 10);
const pick = key => rows.map(r => r[key]);
const halfRows = rows.filter(r => [ r.h1, r.oh1, r.h2, r.oh2 ].every(Number.isSafeInteger));
const quarterRows = rows.filter(r => [ r.q1, r.q2, r.q3, r.q4, r.oppQ1, r.oppQ2, r.oppQ3, r.oppQ4 ].every(Number.isSafeInteger));
const _venueRowsFromStats = (keys, wantHome, requiredKeys) => {
const source = [];
keys.forEach(k => listRows(stats, k).forEach(r => {
if (r) source.push(r);
}));
const seen = new Set, out = [];
source.forEach(r => {
const id = String(r.eventId || r.id || r.fixtureId || "").trim();
const rTeam = String(r.teamId || "").trim();
const my = Number(r.myFT), opp = Number(r.oppFT);
const date = r.date || r.timestamp || r.startTime || null, dateMs = msOf(date);
if (!id || seen.has(id) || r.isHome !== wantHome || !rTeam || teamId && rTeam !== teamId || r.completed !== true || !String(r.provider || "").trim()) return;
if (!Number.isSafeInteger(my) || !Number.isSafeInteger(opp) || my <= 0 || opp <= 0) return;
if (r.regulationScoreVerified !== true || Number(r.regulationScore) !== my || Number(r.opponentRegulationScore) !== opp) return;
if (!Number.isFinite(dateMs) || dateMs <= 0) return;
const _doneMs = [ r.providerSettledAtMs, r.settledAtMs, r.settledAt, r.resultAvailableAt, r.completedAt ].map(msOf).find(ms => Number.isFinite(ms) && ms > 0);
if (!((Number.isFinite(_doneMs) ? _doneMs : dateMs + 108e5) < cutoff)) return;
if (dateMs > Date.now() || (Number.isFinite(_doneMs) ? _doneMs : dateMs + 108e5) > Date.now()) return;
if (requiredKeys.some(k => !safeInt(r[k]))) return;
const _needsHalf = requiredKeys.some(k => k === "h1" || k === "oh1" || k === "h2" || k === "oh2");
if (_needsHalf && (![ r.h1, r.oh1, r.h2, r.oh2 ].every(safeInt) || Number(r.h1) + Number(r.h2) !== my || Number(r.oh1) + Number(r.oh2) !== opp)) return;
const _needsQuarter = requiredKeys.some(k => /^q[1-4]$/.test(k) || /^oppQ[1-4]$/.test(k));
if (_needsQuarter && periods === 4) {
const _qMine = [ r.q1, r.q2, r.q3, r.q4 ], _qOpp = [ r.oppQ1, r.oppQ2, r.oppQ3, r.oppQ4 ];
if (!_qMine.every(safeInt) || !_qOpp.every(safeInt) || _qMine.reduce((a, v) => a + Number(v), 0) !== my || _qOpp.reduce((a, v) => a + Number(v), 0) !== opp) return;
if ([ r.h1, r.oh1, r.h2, r.oh2 ].every(safeInt) && (Number(r.q1) + Number(r.q2) !== Number(r.h1) || Number(r.oppQ1) + Number(r.oppQ2) !== Number(r.oh1) || Number(r.q3) + Number(r.q4) !== Number(r.h2) || Number(r.oppQ3) + Number(r.oppQ4) !== Number(r.oh2))) return;
}
seen.add(id);
out.push(Object.assign({}, r, {
eventId: id,
id: id,
date: date,
teamId: rTeam,
myFT: my,
oppFT: opp,
isHome: wantHome,
regulationScore: my,
opponentRegulationScore: opp
}, Object.fromEntries([ "h1", "oh1", "h2", "oh2", "q1", "q2", "q3", "q4", "oppQ1", "oppQ2", "oppQ3", "oppQ4" ].filter(k => safeInt(r[k])).map(k => [ k, Number(r[k]) ]))));
});
out.sort((a, b) => msOf(b.date) - msOf(a.date));
return out.slice(0, 10);
};
const homeRows = _venueRowsFromStats([ "homeGameRows5", "homeGameRows" ], true, []);
const awayRows = _venueRowsFromStats([ "awayGameRows5", "awayGameRows" ], false, []);
const homeFallback = rows.filter(r => r.isHome === true).slice(0, 10), awayFallback = rows.filter(r => r.isHome === false).slice(0, 10);
[ [ homeRows, homeFallback ], [ awayRows, awayFallback ] ].forEach(([ list, more ]) => {
more.forEach(r => { if (list.length < 10 && !list.some(x => String(x.eventId) === String(r.eventId))) list.push(r); });
list.sort((a, b) => msOf(b.date) - msOf(a.date));
});
const homeH1Rows = _venueRowsFromStats([ "homeH1GameRows5", "homeGameRows5", "homeGameRows" ], true, [ "h1", "oh1" ]);
const awayH1Rows = _venueRowsFromStats([ "awayH1GameRows5", "awayGameRows5", "awayGameRows" ], false, [ "h1", "oh1" ]);
const homeH2Rows = _venueRowsFromStats([ "homeH2GameRows5", "homeGameRows5", "homeGameRows" ], true, [ "h2", "oh2" ]);
const awayH2Rows = _venueRowsFromStats([ "awayH2GameRows5", "awayGameRows5", "awayGameRows" ], false, [ "h2", "oh2" ]);
const _venueQuarterRows = (side, wantHome, qNum) => _venueRowsFromStats([ side + "Q" + qNum + "GameRows5", side + "GameRows5", side + "GameRows" ], wantHome, [ "q" + qNum, "oppQ" + qNum ]);
const homeQRows = [ 1, 2, 3, 4 ].map(q => _venueQuarterRows("home", true, q));
const awayQRows = [ 1, 2, 3, 4 ].map(q => _venueQuarterRows("away", false, q));
const _mergeVenueFallback = (primary, base, keys) => {
const out = Array.isArray(primary) ? primary.slice() : [], seen = new Set(out.map(r => String(r && (r.eventId || r.id) || "")));
(Array.isArray(base) ? base : []).forEach(r => {
const id = String(r && (r.eventId || r.id) || "");
if (!id || seen.has(id) || !keys.every(k => safeInt(r && r[k]))) return;
const adds = (ks, total) => ks.every(k => safeInt(r[k])) && ks.reduce((x, k) => x + Number(r[k]), 0) === Number(total);
if (keys.some(k => /^o?h[12]$/.test(k)) && !(adds([ "h1", "h2" ], r.myFT) && adds([ "oh1", "oh2" ], r.oppFT))) return;
if (keys.some(k => /^(?:q|oppQ)[1-4]$/.test(k)) && !(adds([ "q1", "q2", "q3", "q4" ], r.myFT) && adds([ "oppQ1", "oppQ2", "oppQ3", "oppQ4" ], r.oppFT))) return;
seen.add(id);
out.push(r);
});
out.sort((a, b) => msOf(b.date) - msOf(a.date));
return out.slice(0, 10);
};
const _homeQRowsFallback = [ 1, 2, 3, 4 ].map((q, i) => _mergeVenueFallback(homeQRows[i], homeRows, [ "q" + q, "oppQ" + q ]));
const _awayQRowsFallback = [ 1, 2, 3, 4 ].map((q, i) => _mergeVenueFallback(awayQRows[i], awayRows, [ "q" + q, "oppQ" + q ]));
const homeH1RowsFinal = _mergeVenueFallback(homeH1Rows, homeRows, [ "h1", "oh1" ]);
const awayH1RowsFinal = _mergeVenueFallback(awayH1Rows, awayRows, [ "h1", "oh1" ]);
const homeH2RowsFinal = _mergeVenueFallback(homeH2Rows, homeRows, [ "h2", "oh2" ]);
const awayH2RowsFinal = _mergeVenueFallback(awayH2Rows, awayRows, [ "h2", "oh2" ]);
const pickFrom = (arr, key) => arr.map(r => r[key]);
const output = Object.assign({}, stats, {
teamId: teamId || stats.teamId || null,
scored: pick("myFT"),
allowed: pick("oppFT"),
scoredList: pick("myFT"),
allowedList: pick("oppFT"),
scored5: pick("myFT"),
allowed5: pick("oppFT"),
scored5List: pick("myFT"),
allowed5List: pick("oppFT"),
h1Scored: pickFrom(halfRows, "h1"),
h1Allowed: pickFrom(halfRows, "oh1"),
h1ScoredList: pickFrom(halfRows, "h1"),
h1AllowedList: pickFrom(halfRows, "oh1"),
h1Scored5: pickFrom(halfRows, "h1"),
h1Allowed5: pickFrom(halfRows, "oh1"),
h2Scored: pickFrom(halfRows, "h2"),
h2Allowed: pickFrom(halfRows, "oh2"),
h2ScoredList: pickFrom(halfRows, "h2"),
h2AllowedList: pickFrom(halfRows, "oh2"),
h2Scored5: pickFrom(halfRows, "h2"),
h2Allowed5: pickFrom(halfRows, "oh2"),
scoredDates: pick("date"),
allowedDates: pick("date"),
scoredDates5: pick("date"),
allowedDates5: pick("date"),
ftScoredDates5: pick("date"),
ftAllowedDates5: pick("date"),
h1ScoredDates: pickFrom(halfRows, "date"),
h1AllowedDates: pickFrom(halfRows, "date"),
h1ScoredDates5: pickFrom(halfRows, "date"),
h1AllowedDates5: pickFrom(halfRows, "date"),
h2ScoredDates5: pickFrom(halfRows, "date"),
h2AllowedDates5: pickFrom(halfRows, "date"),
eventIds: pick("eventId"),
eventIds5: pick("eventId"),
overallGameRows: rows,
overallGameRows5: rows,
gameRows5: rows,
periodGameRows: halfRows,
periodGameRows5: halfRows,
h1GameRows: halfRows,
h1GameRows5: halfRows,
h2GameRows: halfRows,
h2GameRows5: halfRows,
q1GameRows5: periods === 4 ? quarterRows : [],
q2GameRows5: periods === 4 ? quarterRows : [],
q3GameRows5: periods === 4 ? quarterRows : [],
q4GameRows5: periods === 4 ? quarterRows : [],
qScored: periods === 4 ? [ 1, 2, 3, 4 ].map(qn => pickFrom(quarterRows, "q" + qn)) : [ [], [], [], [] ],
qAllowed: periods === 4 ? [ 1, 2, 3, 4 ].map(qn => pickFrom(quarterRows, "oppQ" + qn)) : [ [], [], [], [] ],
qGames: periods === 4 ? quarterRows.length : 0,
qGames5: periods === 4 ? quarterRows.length : 0,
ftGames: rows.length,
qHistoryAuthoritative: periods === 4 && quarterRows.length > 0 && stats.qHistoryAuthoritative === true,
homeGameRows: homeRows,
homeGameRows5: homeRows,
awayGameRows: awayRows,
awayGameRows5: awayRows,
homeH1GameRows5: homeH1RowsFinal,
awayH1GameRows5: awayH1RowsFinal,
homeH2GameRows5: homeH2RowsFinal,
awayH2GameRows5: awayH2RowsFinal,
homeQ1GameRows5: _homeQRowsFallback[0],
homeQ2GameRows5: _homeQRowsFallback[1],
homeQ3GameRows5: _homeQRowsFallback[2],
homeQ4GameRows5: _homeQRowsFallback[3],
awayQ1GameRows5: _awayQRowsFallback[0],
awayQ2GameRows5: _awayQRowsFallback[1],
awayQ3GameRows5: _awayQRowsFallback[2],
awayQ4GameRows5: _awayQRowsFallback[3],
availabilityIntegrity: {
providerRows: rows.filter(function(r) {
return !r.availabilityEstimated;
}).length,
estimatedRows: rows.filter(function(r) {
return r.availabilityEstimated;
}).length,
policy: "estimated_rows_are_conservative_proxies_not_settlement_proof"
},
inputIntegrity: {
ok: rows.length === 10,
overallAligned: true,
completeOverall: rows.length,
completeH1: halfRows.length,
completeH2: halfRows.length,
completeQuarters: quarterRows.length,
completeHome: homeRows.length,
completeAway: awayRows.length,
eventIds: pick("eventId"),
overallGameRows: rows,
overallGameRows5: rows,
h1GameRows5: halfRows,
h2GameRows5: halfRows,
qGameRows5: periods === 4 ? quarterRows : [],
sameEventSample: true,
periods: periods,
reason: rows.length === 10 ? (periods === 4 ? quarterRows.length : halfRows.length) === 10 ? "all markets share the same 10 verified event IDs" : "full-game sample verified; period series cover " + (periods === 4 ? quarterRows.length : halfRows.length) + "/10 verified games" : "only " + rows.length + " complete same-event regulation records available"
},
canonicalSampleEventIds: pick("eventId"),
lastGameDate: rows[0] && rows[0].date || ""
});
return output;
}
