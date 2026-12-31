/* PART of index.html. */
function bbH2HGateRowCompetitionVerified(e) {
if (!e || typeof e !== "object" || e.h2hSelectionVerified !== true) return false;
const rawLeague = String(e.selectedLeague || e.__bbH2HSelectedLeague || "").toLowerCase();
const rawCurrent = String(typeof bbLast5LeagueKey === "function" ? bbLast5LeagueKey() : document.getElementById("leagueSelect")?.value || "").toLowerCase();
const league = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(rawLeague) : rawLeague;
const current = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(rawCurrent) : rawCurrent;
if (!league || current && league !== current) return false;
const ids = Array.isArray(e.__bbH2HSelectedCompetitionIds) ? e.__bbH2HSelectedCompetitionIds : [];
const actual = bbH2HEventCompetitionId(e);
if (ids.length && actual && bbH2HVerifyEventCompetition(actual, ids).verified) return true;
if (typeof bbH2HVerifyIncrowdEuroFeedScope === "function" && bbH2HVerifyIncrowdEuroFeedScope(e, league).verified === true) return true;
if (typeof bbH2HVerifyKblOfficialFeedScope === "function" && bbH2HVerifyKblOfficialFeedScope(e, league).verified === true && (!ids.length || ids.indexOf("kbl:domestic-regular") >= 0)) return true;
if (ids.length) return false;
return true;
}
/* the numbers of a meeting that are there have to be possible; one that is missing is judged where it is needed */
function bbH2HPossible(e) {
const has = v => bbStrictFinite(v), ok = v => !has(v) || Number.isSafeInteger(Number(v)) && Number(v) >= 0;
if (![ e.aFT, e.bFT, e.aH1, e.bH1, e.aH2, e.bH2 ].every(ok)) return false;
return [ [ e.aFT, e.aH1, e.aH2 ], [ e.bFT, e.bH1, e.bH2 ] ].every(([ f, x, y ]) => !has(f) || (!has(x) || Number(x) <= Number(f)) && (!has(y) || Number(y) <= Number(f)) && (!has(x) || !has(y) || Number(x) + Number(y) === Number(f)));
}
function bbLast5H2H(mk) {
try {
var cut = bbLast5CutoffMs(), from = bbLast5H2HFromMs(), map = {
ft: "f",
team_a: "f",
team_b: "f",
h1: "h",
h1_team_a: "h",
h1_team_b: "h",
h2: "2h",
q1: "q",
q2: "q",
q3: "q",
q4: "q",
hq: "q",
lq: "q"
};
if (/^q1_team_[ab]$/.test(mk)) map[mk] = "qteam";
if (!Object.prototype.hasOwnProperty.call(map, mk) || !Number.isFinite(cut)) return null;
var kind = map[mk], isA = /_a$/.test(mk), isB = /_b$/.test(mk), seen = new Set, seenFingerprints = new Set, meetings = [];
var rows = window.__h2hGateRows, src = Array.isArray(rows) && rows.length ? rows : window.__h2hEntryCache || [];
var _targetEventIds = bbH2HCurrentFixtureEventIds(), _targetPair = bbH2HTargetPair(typeof AppState !== "undefined" ? AppState.context?.data : null);
src.forEach(function(e) {
if (!e || e.id == null || seen.has(String(e.id)) || !bbH2HGateRowCompetitionVerified(e)) return;
if (_targetPair.verified && !bbH2HExactTeamPair(e, _targetPair.teamAId, _targetPair.teamBId)) return;
if (!_targetPair.verified) return;
var _es = String(e.eventStatus || "").toLowerCase();
if (/void|cancel|abandon|postpon|walkover|retired|suspend|not.?played|in.?progress|live/.test(_es)) return;
if (_targetEventIds.has(bbH2HCleanId(e.id)) || _targetEventIds.has(bbH2HCleanId(e.eventId))) return;
var ms = bbParseEventTimeMs(e.ts);
if (!(Number.isFinite(ms) && ms >= from) || !bbEventStrictlyBeforeCutoff(Number(e.ts), cut)) return;
var _aliasIds = [ e.id, e.eventId, e.providerEventId, e.sportyEventId, e.incrowdEventId, e.sofaEventId ].map(function(v) {
return String(v || "").trim();
}).filter(Boolean);
var _pair = [ String(e.teamAId || ""), String(e.teamBId || "") ].sort().join("|");
var _canonical = bbH2HCanonicalGameFingerprint(e) || (_aliasIds.length ? "alias:" + _aliasIds.sort()[0] : _pair ? "pair:" + String(e.competitionId || "") + "|" + _pair + "|" + String(ms) : "id:" + String(e.id));
if (seen.has(_canonical) || bbH2HSeenTwin(seenFingerprints, _canonical)) return;
seen.add(String(e.id));
seen.add(_canonical);
seenFingerprints.add(_canonical);
meetings.push({
row: e,
timestamp: ms
});
});
meetings.sort(function(x, y) {
return y.timestamp - x.timestamp;
});
var latest = meetings; /* all of them: the loop stops at five with a score for this market */
if (latest.length < BB_H2H_MIN_MEETINGS) return null;
var out = [];
for (var j = 0; j < latest.length && out.length < BB_H2H_WINDOW; j++) {
var e = latest[j].row, v = NaN;
if (!bbH2HPossible(e)) continue;
if (kind === "q") {
var _qPair = bbH2HValidatedQuarterPair(e.aQ, e.bQ, e.aFT, e.bFT);
if (!_qPair) continue;
v = bbQxActualFromQuarters(mk, _qPair.a.map(function(x, i) {
return x + _qPair.b[i];
}));
} else if (kind === "qteam") {
var _qtPair = bbH2HValidatedQuarterPair(e.aQ, e.bQ, e.aFT, e.bFT);
if (!_qtPair) continue;
var _qIndex = Number(mk.charAt(1)) - 1;
if (!Number.isInteger(_qIndex) || _qIndex < 0 || _qIndex > 3) continue;
var _qaTeam = _qtPair.a[_qIndex], _qbTeam = _qtPair.b[_qIndex];
v = isA ? _qaTeam : _qbTeam;
} else if (kind === "2h") {
var _aH2 = NaN, _bH2 = NaN;
if (Array.isArray(e.aQ) && Array.isArray(e.bQ) && e.aQ.length >= 4 && e.bQ.length >= 4) {
var _qa = e.aQ.slice(0, 4).map(Number), _qb = e.bQ.slice(0, 4).map(Number);
if (_qa.every(function(x) {
return Number.isFinite(x) && x >= 0;
}) && _qb.every(function(x) {
return Number.isFinite(x) && x >= 0;
}) && bbStrictFinite(e.aFT) && bbStrictFinite(e.bFT) && Math.abs(_qa.reduce(function(z, x) {
return z + x;
}, 0) - Number(e.aFT)) < .5 && Math.abs(_qb.reduce(function(z, x) {
return z + x;
}, 0) - Number(e.bFT)) < .5) {
_aH2 = _qa[2] + _qa[3];
_bH2 = _qb[2] + _qb[3];
}
}
if (!Number.isFinite(_aH2) || !Number.isFinite(_bH2)) {
if (bbStrictFinite(e.aH2) && bbStrictFinite(e.bH2) && Number(e.aH2) >= 0 && Number(e.bH2) >= 0) {
_aH2 = Number(e.aH2);
_bH2 = Number(e.bH2);
}
}
if (!Number.isFinite(_aH2) || !Number.isFinite(_bH2)) continue;
v = isA ? _aH2 : isB ? _bH2 : _aH2 + _bH2;
} else {
if (kind === "h" && !e.hasH1) continue;
var a = kind === "h" ? e.aH1 : e.aFT, b = kind === "h" ? e.bH1 : e.bFT;
if (!bbStrictFinite(a) || !bbStrictFinite(b)) continue;
v = isA ? Number(a) : isB ? Number(b) : Number(a) + Number(b);
}
if (!bbStrictFinite(v) || Number(v) < 0) continue;
out.push({
fixtureId: String(e.id),
timestamp: latest[j].timestamp,
value: Number(v)
});
}
return out;
} catch (_eH2H) {
return null;
}
}
