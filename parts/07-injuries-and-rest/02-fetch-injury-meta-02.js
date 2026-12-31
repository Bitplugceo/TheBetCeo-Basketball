/* PART of index.html. */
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
