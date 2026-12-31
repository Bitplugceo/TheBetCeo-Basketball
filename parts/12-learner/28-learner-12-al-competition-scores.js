/* PART of index.html. Inside installBBAutonomousLearner, piece 12 of 26. */
function bbALResolveTeamARole(batch, competition) {
const _snap = batch && batch.originalPredictionSnapshot;
if (_snap) {
if (!bbALSnapshotHashValid(_snap)) return "unknown";
if (String(_snap.teamAName || "") !== String(batch.teamAName || "") || String(_snap.teamBName || "") !== String(batch.teamBName || "")) return "unknown";
if (typeof _snap.teamAId === "string" && typeof _snap.teamBId === "string" && typeof _snap.roleA === "string" && (_snap.teamAId !== String(batch.teamAId || "") || _snap.teamBId !== String(batch.teamBId || "") || !bbALRoleKept(_snap, batch))) return "unknown";
}
const comps = competition && Array.isArray(competition.competitors) ? competition.competitors : [];
if (!batch || comps.length < 2) return "unknown";
const [ home, away ] = bbALSides(comps) || [];
if (!home || !away) return "unknown";
const ids = c => [ String(c && c.id || ""), String(c && c.team && c.team.id || "") ].filter(Boolean);
const aid = String(batch.teamAId || batch.metaTeamAId || ""), bid = String(batch.teamBId || "");
const homeIds = ids(home), awayIds = ids(away);
const name = c => c && (c.team?.displayName || c.team?.name || c.displayName || c.name || "");
/* Design: the names decide with the engine's one name rule ("BKN Nets" is "Brooklyn Nets"); equal team numbers decide too, unless the names say the opposite.
   Numbers of two different sources do not match and prove nothing. */
const _at = Number(batch.eventDateMs) || 0, sides = bbGameSides(batch.teamAName || "", batch.teamBName || "", _at, name(home), name(away), Date.parse(String(competition.date || "")) || _at);
if (aid && bid) {
const direct = homeIds.includes(aid) && awayIds.includes(bid);
const reverse = awayIds.includes(aid) && homeIds.includes(bid);
if (direct !== reverse) {
if (sides && sides !== (direct ? "direct" : "reverse")) return "unknown";
const other = window.BBTeams && Math.max(window.BBTeams.teamScore(batch.teamAName, name(direct ? home : away)), window.BBTeams.teamScore(batch.teamBName, name(direct ? away : home))) < 0;
return other ? "unknown" : direct ? "home" : "away";
}
}
return sides === "direct" ? "home" : sides === "reverse" ? "away" : "unknown";
}
/* home and away of a game: the named ones first, the place in the list only for one without a name; null = not clear */
function bbALSides(comps) {
const list = (Array.isArray(comps) ? comps : []).filter(Boolean), h = list.filter(c => c.homeAway === "home"), a = list.filter(c => c.homeAway === "away");
if (h.length > 1 || a.length > 1) return null;
const home = h[0] || list.find(c => c !== a[0]), away = a[0] || list.find(c => c !== home);
return home && away && home !== away ? [ home, away ] : null;
}
function bbALCompetitionScores(batch, competition) {
const comps = Array.isArray(competition && competition.competitors) ? competition.competitors : [];
const [ home, away ] = bbALSides(comps) || [];
if (!home || !away) return null;
const n = v => { const x = typeof v === "boolean" ? NaN : bbSettleNum(v); return x >= 0 ? x : NaN; };
const h = n(home.score), a = n(away.score);
if (!bbSettleFtPlausible(h, a)) return null;
const lh = (home.linescores || []).map(n), la = (away.linescores || []).map(n);
const aRole = bbALResolveTeamARole(batch, competition), teamAIsHome = aRole === "home", known = aRole === "home" || aRole === "away";
let regulationPeriods = null;
try {
regulationPeriods = typeof getLeagueRegulationPeriods === "function" ? getLeagueRegulationPeriods(batch.league || "") : null;
} catch (_e) {}
const hasRegSegments = Number.isInteger(regulationPeriods) && regulationPeriods > 0 && lh.length >= regulationPeriods && la.length >= regulationPeriods && lh.slice(0, regulationPeriods).every(Number.isFinite) && la.slice(0, regulationPeriods).every(Number.isFinite);
const sum = (arr, i, j) => arr.slice(i, j).reduce((x, y) => x + y, 0);
const homeAllValid = lh.length > 0 && lh.every(Number.isFinite), awayAllValid = la.length > 0 && la.every(Number.isFinite);
const lineTotalsAgree = homeAllValid && awayAllValid && Math.abs(sum(lh, 0, lh.length) - h) <= 1e-9 && Math.abs(sum(la, 0, la.length) - a) <= 1e-9;
const regulationHome = hasRegSegments ? sum(lh, 0, regulationPeriods) : NaN;
const regulationAway = hasRegSegments ? sum(la, 0, regulationPeriods) : NaN;
const regulationVerified = !!(hasRegSegments && lineTotalsAgree && (lh.length <= regulationPeriods || regulationHome === regulationAway));
const overtimeObserved = !!(regulationVerified && (lh.length > regulationPeriods || la.length > regulationPeriods));
const ofA = (x, y) => !known ? NaN : teamAIsHome ? x : y, ofB = (x, y) => ofA(y, x);
const regTeamA = ofA(regulationHome, regulationAway), regTeamB = ofB(regulationHome, regulationAway);
const teamA = ofA(h, a), teamB = ofB(h, a);
const firstHalfPeriods = regulationPeriods === 2 ? 1 : regulationPeriods === 4 ? 2 : NaN;
const hasHalfLines = regulationVerified && Number.isInteger(firstHalfPeriods);
const h1Home = hasHalfLines ? sum(lh, 0, firstHalfPeriods) : NaN;
const h1Away = hasHalfLines ? sum(la, 0, firstHalfPeriods) : NaN;
const h2Home = hasHalfLines ? regulationHome - h1Home : NaN;
const h2Away = hasHalfLines ? regulationAway - h1Away : NaN;
const has4 = regulationPeriods === 4 && regulationVerified;
const has2 = regulationPeriods === 2 && regulationVerified;
