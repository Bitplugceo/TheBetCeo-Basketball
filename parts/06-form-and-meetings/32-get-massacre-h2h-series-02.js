/* PART of index.html. */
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
