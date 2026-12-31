/* PART of index.html. */
/* The players of a team who were on the court in one game: their ESPN numbers and names. null when the box score does not say. */
function bbPlayersOnCourt(boxscore, teamId) {
const side = (Array.isArray(boxscore && boxscore.players) ? boxscore.players : []).find(p => matchesTeam(p, teamId));
const block = side && Array.isArray(side.statistics) ? side.statistics[0] : null;
if (!block || !Array.isArray(block.athletes)) return null;
const iMin = (block.names || block.labels || []).findIndex(x => /^MIN(UTES)?$/i.test(String(x || "").trim()));
const out = [];
block.athletes.forEach(row => {
const stats = Array.isArray(row && row.stats) ? row.stats : [];
if (!stats.length || row.didNotPlay === true) return;
if (iMin >= 0 && !(parseFloat(stats[iMin]) > 0)) return;
const a = row.athlete || {};
out.push({
id: String(a.id || ""),
name: bbPlayerNameKey(a.displayName || a.fullName)
});
});
return out.length >= 5 ? out : null;
}
function bbPlayerNameKey(name) {
return String(name || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}
/* In how many of the loaded games a missing player was on the court. The team's average already lacks him in the other games.
null when this is not known: too few box scores, or a player without a number who is in none of them. */
function bbPlayerGames(athlete, onCourt) {
const games = (Array.isArray(onCourt) ? onCourt : []).slice(0, 5), known = games.filter(Array.isArray);
if (!known.length || known.length * 2 < games.length) return null;
const id = String(athlete?.id || (/\/id\/(\d+)/.exec(JSON.stringify(athlete?.links || [])) || [])[1] || "");
const name = bbPlayerNameKey(athlete?.displayName || athlete?.fullName);
const played = known.filter(list => list.some(p => id && p.id ? p.id === id : name !== "" && p.name === name)).length;
if (!played && !(id && known.every(list => list.every(p => p.id)))) return null;
return {
played: played,
of: known.length,
share: played / known.length
};
}
/* LOCKED INPUT fetchInjuryMeta: owner order, do not change. */
async function fetchInjuryMeta(base, teamId, teamAvgScored, league, onCourt) {
const result = {
scoringMult: 1,
notes: [],
outCount: 0,
dtdCount: 0,
unknownImpactCount: 0,
hasUnknownImpact: false,
highUncertainty: false,
countsConfirmed: false
};
try {
const data = await proxyFetch(`${base}/teams/${teamId}/injuries`).catch(() => null);
if (data == null) {
result.scoringMult = 1;
result.fetchFailed = true;
result.highUncertainty = true;
result.minutesUnknownDTD = true;
result.countsConfirmed = false;
result.notes.push({
type: "meta",
text: "Injury fetch failed — availability unknown; no offense haircut applied; grade is not capped"
});
return result;
}
let items = data?.injuries || data?.items || [];
if (!Array.isArray(items) || items.length && !items.some(x => x && typeof x === "object")) {
result.fetchFailed = true;
result.highUncertainty = true;
result.minutesUnknownDTD = true;
result.notes.push({ type: "meta", text: "Injury list not readable — availability unknown; no offense haircut applied; grade is not capped" });
return result;
}
{
const byPlayer = new Map, sev = x => { const c = bbClassifyInjuryStatus(x); return c.isOut ? 2 : c.isDTD ? 1 : 0; };
items.forEach((x, i) => {
const a = x && (x.athlete || x.person) || {}, k = String(a.id || (/\/id\/(\d+)/.exec(JSON.stringify(a.links || [])) || [])[1] || bbPlayerNameKey(a.displayName || a.fullName) || "row" + i), was = byPlayer.get(k);
if (!was) { byPlayer.set(k, x); return; }
const top = sev(x) > sev(was) ? x : was, low = top === x ? was : x, ta = top.athlete || top.person || {}, la = low.athlete || low.person || {};
byPlayer.set(k, ta.statistics || !la.statistics ? top : Object.assign({}, top, { athlete: Object.assign({}, ta, { statistics: la.statistics }) }));
});
items = [ ...byPlayer.values() ];
}
if (!items.length) {
result.scoringMult = 1;
result.confirmedNone = true;
result.emptyFeed = true;
result.fetchFailed = false;
result.highUncertainty = true;
result.countsConfirmed = true;
result.notes.push({
type: "meta",
text: "Injury feed empty — no absences listed; no offense haircut applied; grade is not capped, confirm roster"
});
return result;
}
const avgPPG = bbStrictFinite(teamAvgScored) && Number(teamAvgScored) > 0 ? Number(teamAvgScored) : NaN;
let totalReduction = 0;
let outShare = 0;
for (const inj of items) {
const _cls = bbClassifyInjuryStatus(inj);
const isOut = _cls.isOut;
const isDTD = _cls.isDTD;
if (!isOut && !isDTD) continue;
const athlete = inj?.athlete || inj?.person || {};
const playerName = athlete?.displayName || athlete?.fullName || "Unknown";
const tag = isOut ? "OUT" : "DTD";
if (isOut) result.outCount++;
if (isDTD) result.dtdCount++;
const inGames = bbPlayerGames(athlete, onCourt);
const share5 = inGames ? inGames.share : 1;
const gamesText = inGames ? `, played ${inGames.played} of the last ${inGames.of}` : "";
if (isOut) outShare += share5;
let ppg = 0;
for (const cat of athlete?.statistics?.splits?.categories || []) {
for (const stat of cat.stats || []) {
if (stat.name === "avgPoints" || stat.abbreviation === "PPG") {
if (!(ppg > 0)) ppg = parseFloat(stat.value) || 0;
}
}
}
if (ppg <= 0 || !Number.isFinite(avgPPG)) {
result.unknownImpactCount++;
const _posAbbr = String(athlete?.position?.abbreviation || "").toUpperCase();
const _posImpactMult = _posAbbr === "C" ? 1.3 : _posAbbr === "PF" || _posAbbr === "F" ? 1.15 : _posAbbr === "SF" ? 1.05 : _posAbbr === "SG" || _posAbbr === "G" ? .95 : _posAbbr === "PG" ? .9 : 1;
const unknownPenalty = (isOut ? .02 : .01) * _posImpactMult * share5;
totalReduction += unknownPenalty;
if (isDTD) {
result.minutesUnknownDTD = true;
result.unknownMinutesNames = result.unknownMinutesNames || [];
result.unknownMinutesNames.push(playerName);
}
result.notes.push({
type: isOut ? "out" : "dtd",
text: `${playerName} — ${tag} (impact unknown, ${_posAbbr || "pos?"}${gamesText}) → -${(unknownPenalty * 100).toFixed(1)}%`
});
continue;
}
const share = ppg / avgPPG;
let avgMinutes = 0;
for (const cat of athlete?.statistics?.splits?.categories || []) {
for (const stat of cat.stats || []) {
if (stat.name === "avgMinutes" || stat.name === "minutesPerGame" || stat.abbreviation === "MPG") {
if (!(avgMinutes > 0)) avgMinutes = parseFloat(stat.value) || 0;
}
}
}
const minutesFactor = avgMinutes > 0 ? clampNumber(avgMinutes / 30, .5, 1.3) : 1;
const _posAbbrKnown = String(athlete?.position?.abbreviation || "").toUpperCase();
const _posKnownMult = _posAbbrKnown === "C" ? 1.2 : _posAbbrKnown === "PF" || _posAbbrKnown === "F" ? 1.1 : _posAbbrKnown === "SF" ? 1.05 : _posAbbrKnown === "SG" || _posAbbrKnown === "G" ? .95 : _posAbbrKnown === "PG" ? .9 : 1;
const impact = Math.min((isOut ? share * .65 : share * .3) * minutesFactor * _posKnownMult, .25) * share5;
totalReduction += impact;
if (isDTD && !(avgMinutes > 0)) {
result.minutesUnknownDTD = true;
result.unknownMinutesNames = result.unknownMinutesNames || [];
result.unknownMinutesNames.push(playerName);
}
result.notes.push({
type: isOut ? "out" : "dtd",
text: `${playerName} (${ppg.toFixed(1)} ppg, ${avgMinutes > 0 ? avgMinutes.toFixed(1) + " mpg" : "minutes unknown"}${gamesText}) — ${tag} → -${(impact * 100).toFixed(1)}% offense`
});
}
const _usageRedistributionBase = getParam("injuryUsageRedistribution", league, "ft") ?? .3;
const _outPenalty = outShare * .04;
const _usageRedistribution = Math.max(.05, _usageRedistributionBase - _outPenalty);
const _netReduction = totalReduction * (1 - _usageRedistribution);
const maxInjCap = normalizeLeagueKey(league) === "nba" ? .25 : .2;
result.scoringMult = 1 - Math.min(_netReduction, maxInjCap);
result.netReduction = Math.min(_netReduction, maxInjCap);
result.hasUnknownImpact = result.unknownImpactCount > 0;
result.countsConfirmed = true;
result.scoringMult = Math.max(.3, Math.min(1, result.scoringMult));
result.highUncertainty = result.dtdCount >= 2 || result.unknownImpactCount >= 2 || result.dtdCount >= 1 && result.hasUnknownImpact || result.outCount >= 3;
if (result.hasUnknownImpact) {
result.notes.push({
type: "meta",
text: "Injury caution: some player scoring data unavailable"
});
}
if (result.highUncertainty) {
result.notes.push({
type: "meta",
text: "High injury uncertainty"
});
}
} catch (e) {
logDebug("fetchInjuryMeta failed", e);
result.scoringMult = 1;
result.fetchFailed = true;
result.highUncertainty = true;
result.minutesUnknownDTD = true;
result.countsConfirmed = false;
result.notes.push({
type: "meta",
text: "Injury fetch error — availability unknown; no offense haircut applied; grade is not capped"
});
}
return result;
}
/* END LOCKED INPUT */
function stripOTFromScores(scoreA, scoreB, linesA, linesB, regulationPeriods, context = {}) {
const refuse = reason => ({
a: NaN,
b: NaN,
refused: true,
reason: String(reason || "regulation_score_unverified")
});
const rp = Number(regulationPeriods);
if (rp !== 2 && rp !== 4) return refuse("unknown_regulation_period_format");
const la = Array.isArray(linesA) ? linesA : [];
const lb = Array.isArray(linesB) ? linesB : [];
if (la.length < rp || lb.length < rp) return refuse("missing_regulation_period_scores");
const valuesA = la.map(v => readVal(v)), valuesB = lb.map(v => readVal(v));
if (!valuesA.every(v => bbStrictFinite(v) && Number(v) >= 0 && Number.isInteger(Number(v))) || !valuesB.every(v => bbStrictFinite(v) && Number(v) >= 0 && Number.isInteger(Number(v)))) return refuse("invalid_period_score");
const regA = valuesA.slice(0, rp).reduce((a, b) => a + Number(b), 0);
const regB = valuesB.slice(0, rp).reduce((a, b) => a + Number(b), 0);
const finalA = Number(scoreA), finalB = Number(scoreB);
if (!(regA > 0 && regB > 0) || !Number.isInteger(finalA) || !Number.isInteger(finalB) || finalA < regA || finalB < regB) return refuse("invalid_or_conflicting_final_score");
const extraA = valuesA.slice(rp).map(Number), extraB = valuesB.slice(rp).map(Number);
const gapA = finalA - regA, gapB = finalB - regB;
if (extraA.length !== extraB.length) return refuse("overtime_period_count_mismatch");
if (extraA.length) {
const extraSumA = extraA.reduce((a, b) => a + b, 0), extraSumB = extraB.reduce((a, b) => a + b, 0);
if (gapA + gapB <= 0 || Math.abs(extraSumA - gapA) >= .5 || Math.abs(extraSumB - gapB) >= .5) return refuse("overtime_periods_do_not_reconcile");
} else if (gapA !== 0 || gapB !== 0) {
return refuse("unexplained_score_gap_without_overtime_period_data");
}
if (regA === regB && !extraA.length) return refuse("tied_regulation_without_overtime");
return {
a: regA,
b: regB,
refused: false,
regulationOnly: true
};
}
