/* PART of index.html. */
/* Design: the owner's order of 24 Dec 2026: no season limit. The rule, the projection and the last check count the very meetings that stand in the boxes, the newest five since this day, in every league. */
function bbLast5H2HFromMs() {
return bbParseEventTimeMs(BB_H2H_FROM_ISO);
}
function bbLast5H2HTeamIds() {
const league = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(bbLast5LeagueKey()) : String(bbLast5LeagueKey() || "").toLowerCase().trim();
if (league !== "ncaa" && league !== "ncaaw") {
try {
return bbQxTeamIds();
} catch (_qxIdsErr) {
return null;
}
}
try {
const pair = window.__bbNcaaCurrentTeams;
if (!pair || pair.verified !== true) {
const root = AppState.context && AppState.context.data || {}, idA = String(root.A && root.A.teamId || ""), idB = String(root.B && root.B.teamId || "");
if (idA && idB && idA !== idB) return { A: idA, B: idB, via: "team IDs of the fetched game" };
return {
A: "",
B: "",
via: "NCAA schedule pair not verified"
};
}
const expectedSport = league === "ncaaw" ? "basketball-women" : "basketball-men";
const teamA = pair.A || {}, teamB = pair.B || {};
const idA = String(teamA.id || "").trim(), idB = String(teamB.id || "").trim();
const divisionA = String(teamA.division || "").trim().toLowerCase();
const divisionB = String(teamB.division || "").trim().toLowerCase();
const compA = String(teamA.competitionId || "").trim().toLowerCase();
const compB = String(teamB.competitionId || "").trim().toLowerCase();
const pairCompetitionId = String(pair.pairCompetitionId || "").trim().toLowerCase();
const requested = pair.requestedNames || {};
const currentA = String(document.getElementById("teamAName")?.value || "").trim();
const currentB = String(document.getElementById("teamBName")?.value || "").trim();
const namesStillMatch = !!(requested.A && requested.B && currentA && currentB && bbNCAANormalizeName(currentA) === bbNCAANormalizeName(requested.A) && bbNCAANormalizeName(currentB) === bbNCAANormalizeName(requested.B));
const sameVerifiedDivision = !!(divisionA && divisionA === divisionB && [ "d1", "d2", "d3" ].includes(divisionA) && compA && compA === compB && compA === ("ncaa:" + expectedSport + ":" + divisionA).toLowerCase() && pairCompetitionId === compA);
const _looseSame = function(x, y) {
if (!x || !y) return false;
if (bbNCAANormalizeName(x) === bbNCAANormalizeName(y)) return true;
return typeof bbLooseTeamNameMatch === "function" && bbLooseTeamNameMatch(x, y);
};
let namesTolerant = false;
try {
const selA = typeof selectedTeamIds !== "undefined" && selectedTeamIds ? String(selectedTeamIds.A || "") : "";
const selB = typeof selectedTeamIds !== "undefined" && selectedTeamIds ? String(selectedTeamIds.B || "") : "";
const idsFromThisFetch = !!(selA && selB && selA === idA && selB === idB);
const sameAsRequested = _looseSame(currentA, requested.A) && _looseSame(currentB, requested.B);
const sameAsCanonical = _looseSame(currentA, teamA.canonicalName) && _looseSame(currentB, teamB.canonicalName);
namesTolerant = sameAsRequested || idsFromThisFetch && sameAsCanonical;
} catch (_tolerantErr) {
namesTolerant = false;
}
const _namesOk = namesStillMatch || namesTolerant;
const valid = !!(pair.sport === expectedSport && idA && idB && idA !== idB && sameVerifiedDivision && _namesOk);
if (!valid) {
let _why = "";
if (pair.sport !== expectedSport) _why = "pair was fetched for a different NCAA league (" + pair.sport + ")"; else if (!idA || !idB) _why = "an NCAA team id is missing"; else if (idA === idB) _why = "both sides resolved to the same team"; else if (divisionA !== divisionB) _why = "the teams resolved to different divisions (A=" + (divisionA || "?") + ", B=" + (divisionB || "?") + ")"; else if (![ "d1", "d2", "d3" ].includes(divisionA)) _why = "division '" + divisionA + "' is not D1/D2/D3"; else if (!sameVerifiedDivision) _why = "competition ids disagree (" + compA + " / " + compB + " / " + pairCompetitionId + ")"; else if (!_namesOk) _why = "team names changed after the fetch (fetched '" + (requested.A || "") + "' vs '" + (requested.B || "") + "', now '" + currentA + "' vs '" + currentB + "')"; else _why = "pair is stale";
return {
A: "",
B: "",
via: "NCAA pair rejected: " + _why
};
}
if (typeof selectedTeamIds !== "undefined" && selectedTeamIds) {
selectedTeamIds.A = idA;
selectedTeamIds.B = idB;
}
window.__bbResolvedCompetitionId = pairCompetitionId;
return {
A: idA,
B: idB,
namespace: pairCompetitionId,
via: "verified NCAA same-division schedule"
};
} catch (_ncaaIdsErr) {
return {
A: "",
B: "",
via: "NCAA pair validation failed"
};
}
}
function bbLast5PrerequisiteReason(mk) {
try {
const quarterOnlyMarket = /^q[1-4]$/.test(mk) || /^q1_team_[ab]$/.test(mk) || mk === "hq" || mk === "lq";
if (quarterOnlyMarket) {
const periods = getLeagueRegulationPeriods(bbLast5LeagueKey());
if (periods !== 4) return periods === 2 ? "LEAGUE_NOT_FOUR_PERIOD" : "LEAGUE_FORMAT_UNKNOWN";
}
const ids = bbLast5H2HTeamIds();
if (!ids || !ids.A || !ids.B) return "TEAM_IDS_UNRESOLVED";
if (!Number.isFinite(bbLast5CutoffMs())) return "CUTOFF_UNAVAILABLE";
} catch (_eLast5Pre) {}
return "";
}
function bbLast5RegulationRows(_idx, teamId, cutoffMs, limit, requireRegulation) {
const root = typeof AppState !== "undefined" && AppState.context && AppState.context.data;
const side = teamId === "A" || teamId === "B" ? teamId : "";
if (!root || !side || !Number.isFinite(cutoffMs)) return [];
const rows = root[side]?.overall?.overallGameRows5 || [];
const max = Number.isFinite(Number(limit)) && Number(limit) > 0 ? Math.min((typeof BB_LIVE_FORM_WINDOW === "number" ? BB_LIVE_FORM_WINDOW : 5), Math.floor(Number(limit))) : 5;
return rows.filter(r => r && r.regulationScoreVerified === true && Number.isSafeInteger(r.myFT) && Number.isSafeInteger(r.oppFT) && Number.isFinite(bbParseEventTimeMs(r.date)) && bbParseEventTimeMs(r.date) < cutoffMs).slice(0, max).map(r => ({
fixtureId: String(r.eventId),
timestamp: bbParseEventTimeMs(r.date),
own: r.myFT,
opp: r.oppFT,
fullOwn: r.myFT,
fullOpp: r.oppFT,
fullTotal: r.myFT + r.oppFT,
fullKnown: true,
ot: r.overtime === true,
sameComp: true
}));
}
function bbLast5FtSeries(limit) {
const none = {
A: null,
B: null,
h2h: null
};
try {
const cutoffMs = bbLast5CutoffMs();
if (!Number.isFinite(cutoffMs)) return none;
const toSeries = function(rows) {
return rows.map(function(r) {
return {
fixtureId: r.fixtureId,
timestamp: r.timestamp,
value: r.fullTotal
};
});
};
const aRows = bbLast5RegulationRows(null, "A", cutoffMs, limit, false), bRows = bbLast5RegulationRows(null, "B", cutoffMs, limit, false);
const otCount = function(rows) {
return rows.filter(function(r) {
return r.ot;
}).length;
};
const otUnknown = function(rows) {
return rows.filter(function(r) {
return r.ot === true && r.fullKnown === false;
}).length;
};
return {
A: toSeries(aRows),
B: toSeries(bRows),
h2h: null,
otGames: {
A: otCount(aRows),
B: otCount(bRows)
},
otFullUnknown: {
A: otUnknown(aRows),
B: otUnknown(bRows)
}
};
} catch (_eLast5Ft) {
return none;
}
}
