/* PART of index.html. Inside canonicalize, piece 1 of 2. */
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
