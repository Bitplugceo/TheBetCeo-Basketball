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
return out.slice(0, 5);
};
const homeFtRows = _unverifiedVenueFt([ "homeGameRows5", "homeGameRows", "overallGameRows5", "overallGameRows", "gameRows5" ], true);
const awayFtRows = _unverifiedVenueFt([ "awayGameRows5", "awayGameRows", "overallGameRows5", "overallGameRows", "gameRows5" ], false);
