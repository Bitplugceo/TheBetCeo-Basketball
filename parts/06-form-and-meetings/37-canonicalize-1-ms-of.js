/* PART of index.html. Inside canonicalize, piece 1 of 2. */
(function installBBStage10CanonicalHistory() {
if (window.__bbStage10CanonicalHistoryInstalled) return;
window.__bbStage10CanonicalHistoryInstalled = true;
const safeInt = v => v !== null && v !== undefined && String(v).trim() !== "" && Number.isSafeInteger(Number(v)) && Number(v) >= 0;
const msOf = v => {
try {
if (typeof bbParseEventTimeMs === "function") return bbParseEventTimeMs(v);
} catch (_e) {}
const n = Date.parse(String(v || ""));
return Number.isFinite(n) ? n : NaN;
};
const listRows = (stats, key) => Array.isArray(stats && stats[key]) ? stats[key] : [];
function canonicalize(stats, side, league, expectedId) {
if (!stats || typeof stats !== "object") return stats;
const periods = typeof getLeagueRegulationPeriods === "function" ? getLeagueRegulationPeriods(league) : null;
const teamId = String(expectedId || stats.teamId || "").trim();
if (periods !== 2 && periods !== 4) {
const _unverifiedVenueFt = (keys, wantHome) => {
const source = [];
keys.forEach(k => listRows(stats, k).forEach(r => {
if (r) source.push(r);
}));
const seen = new Set, out = [];
source.forEach(r => {
const id = String(r.eventId || r.id || r.fixtureId || "").trim(), rTeam = String(r.teamId || "").trim();
const my = Number(r.myFT), opp = Number(r.oppFT), date = r.date || r.timestamp || r.startTime || null, dateMs = msOf(date);
if (!id || seen.has(id) || r.isHome !== wantHome || !rTeam || teamId && rTeam !== teamId || r.completed !== true || !String(r.provider || "").trim()) return;
if (!Number.isSafeInteger(my) || !Number.isSafeInteger(opp) || my <= 0 || opp <= 0) return;
if (r.regulationScoreVerified !== true || Number(r.regulationScore) !== my || Number(r.opponentRegulationScore) !== opp) return;
if (!Number.isFinite(dateMs) || dateMs <= 0 || dateMs > Date.now()) return;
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
opponentRegulationScore: opp,
h1: null,
oh1: null,
h2: null,
oh2: null,
q1: null,
q2: null,
q3: null,
q4: null,
oppQ1: null,
oppQ2: null,
oppQ3: null,
oppQ4: null
}));
});
out.sort((a, b) => msOf(b.date) - msOf(a.date));
return out.slice(0, 10);
};
const homeFtRows = _unverifiedVenueFt([ "homeGameRows5", "homeGameRows", "overallGameRows5", "overallGameRows", "gameRows5" ], true);
const awayFtRows = _unverifiedVenueFt([ "awayGameRows5", "awayGameRows", "overallGameRows5", "overallGameRows", "gameRows5" ], false);
const empty = Object.assign({}, stats, {
scored: [],
allowed: [],
scoredList: [],
allowedList: [],
h1Scored: [],
h1Allowed: [],
h2Scored: [],
h2Allowed: [],
qScored: [ [], [], [], [] ],
qAllowed: [ [], [], [], [] ],
ftGames: 0,
qGames: 0,
qGames5: 0,
qHistoryAuthoritative: false,
overallGameRows5: [],
h1GameRows5: [],
h2GameRows5: [],
q1GameRows5: [],
q2GameRows5: [],
q3GameRows5: [],
q4GameRows5: [],
homeGameRows: homeFtRows,
homeGameRows5: homeFtRows,
awayGameRows: awayFtRows,
awayGameRows5: awayFtRows,
homeH1GameRows5: [],
awayH1GameRows5: [],
homeH2GameRows5: [],
awayH2GameRows5: [],
homeQ1GameRows5: [],
homeQ2GameRows5: [],
homeQ3GameRows5: [],
homeQ4GameRows5: [],
awayQ1GameRows5: [],
awayQ2GameRows5: [],
awayQ3GameRows5: [],
awayQ4GameRows5: [],
inputIntegrity: {
ok: false,
completeOverall: 0,
completeH1: 0,
completeH2: 0,
overallAligned: false,
completeHome: homeFtRows.length,
completeAway: awayFtRows.length,
reason: "unverified_regulation_period_format"
},
venuePeriodFormatVerified: false
});
return empty;
}
const sourceRows = [];
[ "overallGameRows", "overallGameRows5", "gameRows5" ].forEach(k => listRows(stats, k).forEach(r => {
if (r) sourceRows.push(r);
}));
const providerRows = new Map;
const allLedgers = [ "h1GameRows5", "h2GameRows5", "periodGameRows5", "q1GameRows5", "q2GameRows5", "q3GameRows5", "q4GameRows5" ];
allLedgers.forEach(k => listRows(stats, k).forEach(r => {
const id = String(r && (r.eventId || r.id || r.fixtureId) || "").trim();
if (!id) return;
if (!providerRows.has(id)) providerRows.set(id, []);
providerRows.get(id).push(r);
}));
const byId = new Map;
sourceRows.forEach(r => {
const id = String(r && (r.eventId || r.id || r.fixtureId) || "").trim();
if (!id) return;
if (!byId.has(id)) byId.set(id, []);
byId.get(id).push(r);
});
const candidates = [];
byId.forEach((records, id) => {
const given = v => v != null && String(v).trim() !== "", when = r => r.date || r.timestamp || r.startTime || null;
const first = records.find(r => given(r.myFT) && given(r.oppFT) && given(r.provider) && given(r.teamId) && when(r)) || records[0];
const myFT = Number(first.myFT), oppFT = Number(first.oppFT);
if (!Number.isSafeInteger(myFT) || !Number.isSafeInteger(oppFT) || myFT <= 0 || oppFT <= 0) return;
if (records.some(r => given(r.myFT) && Number(r.myFT) !== myFT || given(r.oppFT) && Number(r.oppFT) !== oppFT)) return;
const _periodIdentityFields = [ "h1", "oh1", "h2", "oh2", "q1", "q2", "q3", "q4", "oppQ1", "oppQ2", "oppQ3", "oppQ4" ];
const _seenPeriod = {};
if (records.some(r => _periodIdentityFields.some(k => {
const b = r[k]; if (_seenPeriod[k] == null && b != null && String(b).trim() !== "") _seenPeriod[k] = b;
const a = _seenPeriod[k];
if (a == null || String(a).trim() === "" || b == null || String(b).trim() === "") return false;
return !Number.isSafeInteger(Number(a)) || !Number.isSafeInteger(Number(b)) || Number(a) !== Number(b);
}))) return;
const provider = String(first.provider || "").trim();
if (!provider || records.some(r => given(r.provider) && String(r.provider).trim() !== provider)) return;
const rowTeam = String(first.teamId || "").trim();
if (!rowTeam || teamId && rowTeam !== teamId || records.some(r => given(r.teamId) && String(r.teamId).trim() !== rowTeam)) return;
if (!records.some(r => r.completed === true) || records.some(r => r.completed === false)) return;
const date = first.date || first.timestamp || first.startTime || null;
const dateMs = msOf(date);
if (!Number.isFinite(dateMs) || dateMs <= 0) return;
const _firstOf = k => String((records.find(r => String(r[k] || "").trim()) || {})[k] || "").trim();
const rowOpponent = _firstOf("opponentId"), rowCompetition = _firstOf("competitionId");
if (records.some(r => {
const rDate = r.date || r.timestamp || r.startTime;
if (rDate != null && rDate !== "" && msOf(rDate) !== dateMs) return true;
const rOpp = String(r.opponentId || "").trim(), rComp = String(r.competitionId || "").trim();
if (rowOpponent && rOpp && rOpp !== rowOpponent) return true;
if (rowCompetition && rComp && rComp !== rowCompetition) return true;
return false;
})) return;
const merged = {};
records.forEach(r => Object.keys(r).forEach(k => {
if (r[k] !== null && r[k] !== undefined && r[k] !== "") merged[k] = r[k];
}));
(providerRows.get(id) || []).forEach(extra => {
if (!extra || String(extra.eventId || extra.id || extra.fixtureId || "") !== id) return;
if (extra.completed !== true) return;
if (!String(extra.teamId || "").trim() || String(extra.teamId).trim() !== rowTeam) return;
if (!String(extra.provider || "").trim() || String(extra.provider).trim() !== provider) return;
if (!Number.isSafeInteger(Number(extra.myFT)) || !Number.isSafeInteger(Number(extra.oppFT)) || Number(extra.myFT) !== myFT || Number(extra.oppFT) !== oppFT) return;
const extraDate = extra.date || extra.timestamp || extra.startTime;
if (extraDate != null && extraDate !== "" && msOf(extraDate) !== dateMs) return;
const extraOpponent = String(extra.opponentId || "").trim(), extraCompetition = String(extra.competitionId || "").trim();
if (rowOpponent && extraOpponent && rowOpponent !== extraOpponent) return;
if (rowCompetition && extraCompetition && rowCompetition !== extraCompetition) return;
Object.keys(extra).forEach(k => {
if ((merged[k] == null || merged[k] === "") && extra[k] != null && extra[k] !== "") merged[k] = extra[k];
});
});
let q = [ merged.q1, merged.q2, merged.q3, merged.q4 ].map(v => v == null || String(v).trim() === "" ? NaN : Number(v));
let oq = [ merged.oppQ1, merged.oppQ2, merged.oppQ3, merged.oppQ4 ].map(v => v == null || String(v).trim() === "" ? NaN : Number(v));
let h1 = merged.h1 == null || String(merged.h1).trim() === "" ? NaN : Number(merged.h1);
let oh1 = merged.oh1 == null || String(merged.oh1).trim() === "" ? NaN : Number(merged.oh1);
let h2 = merged.h2 == null || String(merged.h2).trim() === "" ? NaN : Number(merged.h2);
let oh2 = merged.oh2 == null || String(merged.oh2).trim() === "" ? NaN : Number(merged.oh2);
const regMy = Number(merged.regulationScore), regOpp = Number(merged.opponentRegulationScore);
const explicitVerified = merged.regulationScoreVerified === true && regMy === myFT && regOpp === oppFT;
const halvesReconciled = [ h1, oh1, h2, oh2 ].every(safeInt) && h1 + h2 === myFT && oh1 + oh2 === oppFT;
let qValid = false;
if (periods === 4) {
qValid = q.every(safeInt) && oq.every(safeInt) && q.reduce((a, v) => a + v, 0) === myFT && oq.reduce((a, v) => a + v, 0) === oppFT;
if (qValid) {
const qh1 = q[0] + q[1], oqh1 = oq[0] + oq[1], qh2 = q[2] + q[3], oqh2 = oq[2] + oq[3];
if (!Number.isSafeInteger(h1)) h1 = qh1;
if (!Number.isSafeInteger(oh1)) oh1 = oqh1;
if (!Number.isSafeInteger(h2)) h2 = qh2;
if (!Number.isSafeInteger(oh2)) oh2 = oqh2;
if (h1 !== qh1 || oh1 !== oqh1 || h2 !== qh2 || oh2 !== oqh2 || h1 + h2 !== myFT || oh1 + oh2 !== oppFT) qValid = false;
}
}
const halvesOk = halvesReconciled || qValid && [ h1, oh1, h2, oh2 ].every(safeInt) && h1 + h2 === myFT && oh1 + oh2 === oppFT;
if (!explicitVerified && !halvesOk && !qValid) return;
if (!halvesOk) {
h1 = null;
oh1 = null;
h2 = null;
oh2 = null;
}
if (!qValid) {
q = [ null, null, null, null ];
oq = [ null, null, null, null ];
}
const _settledMs = [ merged.settledAt, merged.resultAvailableAt, merged.completedAt ].map(msOf).find(ms => Number.isFinite(ms) && ms > 0);
const _isHomeVotes = records.map(r => r && r.isHome === true ? true : r && r.isHome === false ? false : null).filter(v => v !== null);
const rowIsHome = _isHomeVotes.length && _isHomeVotes.every(v => v === _isHomeVotes[0]) ? _isHomeVotes[0] : null;
candidates.push({
eventId: id,
id: id,
date: date,
teamId: rowTeam,
opponentId: String(merged.opponentId || ""),
isHome: rowIsHome,
competitionId: merged.competitionId || null,
competitionName: merged.competitionName || "",
seasonId: merged.seasonId || null,
feedScopeVerified: merged.feedScopeVerified === true,
feedScopeProvider: merged.feedScopeProvider || null,
feedScopeKey: merged.feedScopeKey || null,
feedCompetitionCode: merged.feedCompetitionCode || null,
feedSeasonCode: merged.feedSeasonCode || null,
__bbSourceProvider: merged.__bbSourceProvider || null,
completed: true,
provider: provider,
regulationScore: myFT,
opponentRegulationScore: oppFT,
regulationScoreVerified: true,
myFT: myFT,
oppFT: oppFT,
h1: h1,
oh1: oh1,
h2: h2,
oh2: oh2,
q1: periods === 4 ? q[0] : null,
q2: periods === 4 ? q[1] : null,
q3: periods === 4 ? q[2] : null,
q4: periods === 4 ? q[3] : null,
oppQ1: periods === 4 ? oq[0] : null,
oppQ2: periods === 4 ? oq[1] : null,
oppQ3: periods === 4 ? oq[2] : null,
oppQ4: periods === 4 ? oq[3] : null,
overtime: merged.overtime === true,
timestamp: dateMs,
eventStartMs: dateMs,
providerSettledAtMs: Number.isFinite(_settledMs) ? _settledMs : null,
availabilityEstimateMs: Number.isFinite(_settledMs) ? null : dateMs + 108e5,
availabilitySource: Number.isFinite(_settledMs) ? "provider_result_timestamp" : "estimated_event_start_plus_3h",
availabilityEstimated: !Number.isFinite(_settledMs),
availabilityConfidence: Number.isFinite(_settledMs) ? "provider" : "estimated_conservative",
settledAtMs: Number.isFinite(_settledMs) ? _settledMs : dateMs + 108e5
});
});
