/* PART of index.html. */
const BB_H2H_TIME_DECAY_HALF_LIFE_DAYS = 730;
function bbH2HTemporalDecayProfile(rows, referenceMs) {
var ref = Number(referenceMs), halfLife = BB_H2H_TIME_DECAY_HALF_LIFE_DAYS;
var weights = (Array.isArray(rows) ? rows : []).map(function(row) {
var ms = bbStrictFinite(row) ? Number(row) : row && bbStrictFinite(row.ms) ? Number(row.ms) : NaN;
if (!(Number.isFinite(ms) && ms > 0 && Number.isFinite(ref) && ms < ref)) return NaN;
return Math.pow(.5, Math.max(0, (ref - ms) / 864e5) / halfLife);
});
var valid = weights.filter(function(w) {
return Number.isFinite(w) && w > 0;
});
return {
weights: weights,
temporalFactor: valid.length ? valid.reduce(function(a, b) {
return a + b;
}, 0) / valid.length : 0,
halfLifeDays: halfLife,
datedCount: valid.length,
contextContinuityFactor: 1,
contextContinuityStatus: "NOT_SUPPLIED_BY_CURRENT_HISTORY_FEEDS"
};
}
function bbValidatedH2HFallback(marketKey, context) {
try {
const ctx = context || {}, cut = Number.isFinite(Number(ctx.asOfMs)) ? Number(ctx.asOfMs) : bbLast5CutoffMs(), from = bbLast5H2HFromMs();
const targetPair = ctx.targetPair && ctx.targetPair.verified ? ctx.targetPair : null;
const targetCompetition = String(ctx.competitionId || "").trim();
const asOfScoped = Number.isFinite(Number(ctx.asOfMs));
const excluded = ctx.excludeEventIds instanceof Set ? ctx.excludeEventIds : new Set;
if (!Number.isFinite(cut) || !Number.isFinite(from) || context && !targetPair || asOfScoped && (!targetPair || !targetCompetition)) return {
A: [],
B: [],
weights: null,
temporalFactor: 0,
competitionVerified: false,
reason: "asof_fallback_requires_exact_cutoff_team_pair_and_competition"
};
const rows = window.__h2hGateRows, srcRows = Array.isArray(rows) && rows.length ? rows : window.__h2hEntryCache || [], seen = new Set, seenIds = new Set, picked = [];
srcRows.forEach(function(e) {
if (!e || e.id == null || seen.has(String(e.id)) || seenIds.has(String(e.id)) || !bbH2HGateRowCompetitionVerified(e)) return;
const eventId = bbH2HCleanId(e.id), providerEventId = bbH2HCleanId(e.eventId);
if (eventId && excluded.has(eventId) || providerEventId && excluded.has(providerEventId)) return;
if (targetPair && !bbH2HExactTeamPair(e, targetPair.teamAId, targetPair.teamBId)) return;
const eventCompetition = String(bbH2HEventCompetitionId(e) || "").trim();
if (targetCompetition && eventCompetition !== targetCompetition) return;
if (asOfScoped && (!targetPair || !targetCompetition || !eventCompetition)) return;
const ms = bbParseEventTimeMs(e.ts);
if (!(Number.isFinite(ms) && ms >= from && ms < cut) || !bbEventStrictlyBeforeCutoff(e.ts, cut)) return;
const status = String(e.eventStatus || "").toLowerCase();
if (/void|cancel|abandon|postpon|walkover|retired|suspend|not.?played|in.?progress|live/.test(status)) return;
if (marketKey === "h1" && !e.hasH1) return;
const a = marketKey === "h1" ? e.aH1 : e.aFT, b = marketKey === "h1" ? e.bH1 : e.bFT;
if (!Number.isSafeInteger(bbH2HStrictScoreInt(a)) || !Number.isSafeInteger(bbH2HStrictScoreInt(b))) return;
const fp = bbH2HCanonicalGameFingerprint(e) || String(e.id);
if (bbH2HSeenTwin(seen, fp)) return;
seen.add(fp);
seenIds.add(String(e.id));
picked.push({
ms: ms,
a: Number(a),
b: Number(b)
});
});
picked.sort(function(a, b) {
return b.ms - a.ms;
});
const top = picked.slice(0, BB_H2H_WINDOW), profile = bbH2HTemporalDecayProfile(top.map(function(x) {
return x.ms;
}), cut);
return {
A: top.map(function(x) {
return x.a;
}),
B: top.map(function(x) {
return x.b;
}),
weights: top.length ? profile.weights : null,
temporalFactor: profile.temporalFactor,
halfLifeDays: profile.halfLifeDays,
contextContinuityFactor: 1,
contextContinuityStatus: profile.contextContinuityStatus,
competitionVerified: top.length >= BB_H2H_MIN_MEETINGS,
selectedCompetitionId: targetCompetition || null,
asOfMs: cut
};
} catch (_eVal) {
return {
A: [],
B: [],
weights: null,
temporalFactor: 0,
competitionVerified: false
};
}
}
function getMassacreH2HSeries(marketKey, fixtureMeta, parsed, contextData = null) {
const _h2hRoot = contextData || (typeof AppState !== "undefined" ? AppState.context?.data : null) || {};
const _h2hLeagueRaw = String(_h2hRoot.league || _h2hRoot.leagueKey || fixtureMeta?.league || "").toLowerCase();
const _h2hLeagueKey = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(_h2hLeagueRaw) : _h2hLeagueRaw;
let games = Array.isArray(_h2hRoot.h2hGames) ? _h2hRoot.h2hGames.filter(function(g) {
const selected = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(String(g && g.__bbH2HSelectedLeague || "").toLowerCase()) : String(g && g.__bbH2HSelectedLeague || "").toLowerCase();
return !!(g && g.__bbH2HScopeVerified === true && selected === _h2hLeagueKey);
}) : [];
const _h2hAsOf = resolvePredictionAsOf(_h2hRoot?.predictionDate || _h2hRoot?.asOf || _h2hRoot?.eventDate, _h2hRoot);
const _h2hCutoff = _h2hAsOf ? normalizeAsOfCutoff(_h2hAsOf) : null;
const _currentH2HEventIds = bbH2HCurrentFixtureEventIds(_h2hRoot, fixtureMeta);
const _h2hMetaA = bbH2HCleanId(fixtureMeta?.teamAId || fixtureMeta?.selectedTeamAId || _h2hRoot && _h2hRoot.fixtureMeta && _h2hRoot.fixtureMeta.teamAId);
const _h2hMetaB = bbH2HCleanId(fixtureMeta?.teamBId || fixtureMeta?.selectedTeamBId || _h2hRoot && _h2hRoot.fixtureMeta && _h2hRoot.fixtureMeta.teamBId);
const _h2hTargetPair = _h2hMetaA && _h2hMetaB ? {
teamAId: _h2hMetaA,
teamBId: _h2hMetaB,
verified: _h2hMetaA !== _h2hMetaB
} : bbH2HTargetPair(_h2hRoot);
const _h2hCompetitionId = String(fixtureMeta?.competitionId || fixtureMeta?.competitionID || _h2hRoot.fixtureMeta?.competitionId || _h2hRoot.competitionId || (typeof bbModelCompetitionId === "function" ? bbModelCompetitionId(_h2hRoot) : "") || "").trim();
if (_h2hAsOf && !Number.isFinite(_h2hCutoff)) return {
A: [],
B: []
};
let _h2hDecayRefMs = Number.isFinite(_h2hCutoff) ? _h2hCutoff : NaN;
if (!Number.isFinite(_h2hDecayRefMs)) {
const _kickFields = [ fixtureMeta?.startTime, fixtureMeta?.startTimestamp, fixtureMeta?.tipoff, fixtureMeta?.gameDateTime, fixtureMeta?.commenceTime, fixtureMeta?.commence_time, fixtureMeta?.dateTime, fixtureMeta?.eventDate, fixtureMeta?.date ];
for (const _kv of _kickFields) {
const _km = bbParseEventTimeMs(_kv);
if (Number.isFinite(_km)) {
_h2hDecayRefMs = _km;
break;
}
}
if (!Number.isFinite(_h2hDecayRefMs)) {
try {
const _rc = bbResolvePredictionCutoffMs(null, _h2hRoot);
if (Number.isFinite(_rc)) _h2hDecayRefMs = _rc;
} catch (_rcErr) {}
}
}
if (_h2hAsOf) {
games = games.filter(g => {
const gid = String(g?.eventId || g?.id || "");
if (gid && _currentH2HEventIds.has(bbH2HCleanId(gid))) return false;
return bbEventStrictlyBeforeCutoff(g?.date, _h2hCutoff);
});
} else if (_currentH2HEventIds.size) {
games = games.filter(g => !_currentH2HEventIds.has(bbH2HCleanId(g?.eventId || g?.id)));
}
if (!_h2hAsOf && Number.isFinite(_h2hDecayRefMs)) games = games.filter(g => bbEventStrictlyBeforeCutoff(g?.date, _h2hDecayRefMs));
if (!games.length) {
if (_h2hAsOf && (marketKey === "ft" || marketKey === "h1")) {
const _validatedAsOfFallback = bbValidatedH2HFallback(marketKey, {
asOfMs: _h2hCutoff,
excludeEventIds: _currentH2HEventIds,
targetPair: _h2hTargetPair,
competitionId: _h2hCompetitionId,
leagueKey: _h2hLeagueKey
});
if (_validatedAsOfFallback && Array.isArray(_validatedAsOfFallback.A) && _validatedAsOfFallback.A.length && Array.isArray(_validatedAsOfFallback.B) && _validatedAsOfFallback.B.length) return _validatedAsOfFallback;
return {
A: [],
B: [],
competitionVerified: false,
reason: "no_scoped_asof_h2h_rows_or_validated_cache"
};
}
if (marketKey === "ft" || marketKey === "h1") return bbValidatedH2HFallback(marketKey, {
excludeEventIds: _currentH2HEventIds,
targetPair: _h2hTargetPair,
competitionId: _h2hCompetitionId,
leagueKey: _h2hLeagueKey
});
if (marketKey === "h2") return {
A: [],
B: []
};
return {
A: [],
B: []
};
}
const _h2hFromMs = bbLast5H2HFromMs();
if (Number.isFinite(_h2hFromMs)) games = games.filter(g => {
const ms = bbParseEventTimeMs(g?.date);
return Number.isFinite(ms) && ms >= _h2hFromMs;
});
const _seenH2HIds = new Set, _seenH2HFingerprints = new Set;
games = games.filter(g => {
const id = String(g?.eventId || g?.id || "");
const _fp = bbH2HCanonicalGameFingerprint(g);
if (bbH2HSeenTwin(_seenH2HFingerprints, _fp)) return false;
if (_fp) _seenH2HFingerprints.add(_fp);
if (!id) {
const _dt = bbParseEventTimeMs(g?.date), _tids = String(g?.teamAId ?? "") + "|" + String(g?.teamBId ?? "");
if (!Number.isFinite(_dt) || _tids === "|") return true;
const _ck = "k:" + _dt + "|" + _tids + "|" + String(g?.scoreA) + "|" + String(g?.scoreB) + "|" + String(g?.h1A) + "|" + String(g?.h1B);
if (_seenH2HIds.has(_ck)) return false;
_seenH2HIds.add(_ck);
return true;
}
if (_seenH2HIds.has(id)) return false;
_seenH2HIds.add(id);
return true;
});
games.sort((a, b) => (bbParseEventTimeMs(b.date) || 0) - (bbParseEventTimeMs(a.date) || 0));
const h2hSampleWindow = BB_H2H_WINDOW;
if (_h2hTargetPair.verified) games = games.filter(g => bbH2HExactTeamPair(g, _h2hTargetPair.teamAId, _h2hTargetPair.teamBId)).slice(0, h2hSampleWindow);
const rawA = [];
const rawB = [];
const decayWeights = [];
games.forEach(g => {
if (rawA.length >= h2hSampleWindow) return;
if (!_h2hTargetPair.verified || !bbH2HExactTeamPair(g, _h2hTargetPair.teamAId, _h2hTargetPair.teamBId)) return;
const _h2hOrient = bbH2HCleanId(g.teamAId || g.homeId) === bbH2HCleanId(_h2hTargetPair.teamAId) ? "A" : "B";
const isTeamA = _h2hOrient === "A";
const _regPeriodsH2H = getLeagueRegulationPeriods(_h2hRoot.league || _h2hRoot.leagueKey || fixtureMeta?.league || "");
const _h2RawOk = v => v != null && typeof v !== "boolean" && String(v).trim() !== "" && Number.isFinite(Number(v)) && Number(v) >= 0;
const _h2QNum = v => v != null && typeof v !== "boolean" && String(v).trim() !== "" && Number.isSafeInteger(Number(v)) ? Number(v) : NaN;
const _qaForH2 = Array.isArray(g.qA) ? g.qA.slice(0, 4).map(_h2QNum) : [];
const _qbForH2 = Array.isArray(g.qB) ? g.qB.slice(0, 4).map(_h2QNum) : [];
const _scoreAForH2 = Number.isSafeInteger(bbH2HStrictScoreInt(g.scoreA)) ? bbH2HStrictScoreInt(g.scoreA) : NaN, _scoreBForH2 = Number.isSafeInteger(bbH2HStrictScoreInt(g.scoreB)) ? bbH2HStrictScoreInt(g.scoreB) : NaN;
const _h1AForH2 = Number.isSafeInteger(bbH2HStrictScoreInt(g.h1A)) ? bbH2HStrictScoreInt(g.h1A) : NaN, _h1BForH2 = Number.isSafeInteger(bbH2HStrictScoreInt(g.h1B)) ? bbH2HStrictScoreInt(g.h1B) : NaN;
if (marketKey === "h1" && _regPeriodsH2H === 4 && Array.isArray(g.qA) && Array.isArray(g.qB)) {
const _h1QuarterPair = bbH2HValidatedQuarterPair(g.qA, g.qB, g.scoreA, g.scoreB);
if (!_h1QuarterPair || !Number.isSafeInteger(_h1AForH2) || !Number.isSafeInteger(_h1BForH2) || _h1QuarterPair.a[0] + _h1QuarterPair.a[1] !== _h1AForH2 || _h1QuarterPair.b[0] + _h1QuarterPair.b[1] !== _h1BForH2) return;
}
var _h2AForH2 = NaN, _h2BForH2 = NaN;
if (_regPeriodsH2H === 4 && _qaForH2.length === 4 && _qbForH2.length === 4 && _qaForH2.every(function(v) {
return Number.isFinite(v) && v >= 0;
}) && _qbForH2.every(function(v) {
return Number.isFinite(v) && v >= 0;
}) && Number.isFinite(_scoreAForH2) && Number.isFinite(_scoreBForH2) && Math.abs(_qaForH2.reduce(function(a, b) {
return a + b;
}, 0) - _scoreAForH2) < .5 && Math.abs(_qbForH2.reduce(function(a, b) {
return a + b;
}, 0) - _scoreBForH2) < .5) {
_h2AForH2 = _qaForH2[2] + _qaForH2[3];
_h2BForH2 = _qbForH2[2] + _qbForH2[3];
} else if (_regPeriodsH2H === 2 && bbStrictFinite(g.h2A) && bbStrictFinite(g.h2B) && Number(g.h2A) >= 0 && Number(g.h2B) >= 0 && Number.isSafeInteger(Number(g.h2A)) && Number.isSafeInteger(Number(g.h2B))) {
_h2AForH2 = Number(g.h2A);
_h2BForH2 = Number(g.h2B);
}
const valueA = marketKey === "ft" ? isTeamA ? g.scoreA : g.scoreB : marketKey === "h1" ? isTeamA ? g.h1A : g.h1B : marketKey === "h2" ? isTeamA ? _h2AForH2 : _h2BForH2 : NaN;
const valueB = marketKey === "ft" ? isTeamA ? g.scoreB : g.scoreA : marketKey === "h1" ? isTeamA ? g.h1B : g.h1A : marketKey === "h2" ? isTeamA ? _h2BForH2 : _h2AForH2 : NaN;
const vA = Number(valueA);
const vB = Number(valueB);
const _rawA = marketKey === "ft" ? isTeamA ? g.scoreA : g.scoreB : marketKey === "h1" ? isTeamA ? g.h1A : g.h1B : _h2AForH2;
const _rawB = marketKey === "ft" ? isTeamA ? g.scoreB : g.scoreA : marketKey === "h1" ? isTeamA ? g.h1B : g.h1A : _h2BForH2;
if (marketKey !== "h2" && (_h2RawOk(g.scoreA) && !Number.isSafeInteger(_scoreAForH2) || _h2RawOk(g.scoreB) && !Number.isSafeInteger(_scoreBForH2) || _h1AForH2 > _scoreAForH2 || _h1BForH2 > _scoreBForH2 || !Number.isSafeInteger(bbH2HStrictScoreInt(_rawA)) || !Number.isSafeInteger(bbH2HStrictScoreInt(_rawB)))) return;
const _okA = _h2RawOk(_rawA) && bbStrictFinite(vA) && vA >= 0;
const _okB = _h2RawOk(_rawB) && bbStrictFinite(vB) && vB >= 0;
if (_okA && _okB) {
rawA.push(vA);
rawB.push(vB);
decayWeights.push({
ms: bbParseEventTimeMs(g.date)
});
}
});
const _h2hTemporal = bbH2HTemporalDecayProfile(decayWeights, _h2hDecayRefMs);
return {
A: rawA,
B: rawB,
weights: rawA.length ? _h2hTemporal.weights : null,
temporalFactor: _h2hTemporal.temporalFactor,
halfLifeDays: _h2hTemporal.halfLifeDays,
contextContinuityFactor: 1,
contextContinuityStatus: _h2hTemporal.contextContinuityStatus,
competitionVerified: rawA.length >= BB_H2H_MIN_MEETINGS
};
}
