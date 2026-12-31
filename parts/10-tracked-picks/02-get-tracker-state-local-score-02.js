/* PART of index.html. */
function getTrackerStateLocalScore(state) {
const activeRaw = Array.isArray(state?.activePicks) ? state.activePicks : [];
const archivedRaw = Array.isArray(state?.archivedPicks) ? state.archivedPicks : [];
const deleted = Array.isArray(state?.deletedSignatures) ? state.deletedSignatures : [];
const notDeleted = p => !(typeof isPickDeleted === "function" && isPickDeleted(p, deleted));
const activeValid = activeRaw.filter(notDeleted);
const archivedValid = archivedRaw.filter(notDeleted);
const all = [ ...activeValid, ...archivedValid ];
const category = p => typeof bbTrackerStatusCategory === "function" ? bbTrackerStatusCategory(p) : String(p?.resultStatus || "pending").toLowerCase();
const kinds = all.map(category), count = k => kinds.filter(x => x === k).length;
const pendingActive = kinds.slice(0, activeValid.length).filter(x => x === "pending").length;
const wins = count("win");
const losses = count("loss");
const pushes = count("push");
const settledCount = wins + losses + pushes;
const hasVerifiedFixtureIdentity = p => {
const leagueRaw = String(p?.league || "").trim();
const leagueKey = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(leagueRaw) : leagueRaw.toLowerCase();
const hasKnownLeague = !!leagueKey && ![ "unknown", "unk", "other", "null", "undefined" ].includes(String(leagueKey).toLowerCase());
const timeValues = [ p?.eventDate, p?.startTime, p?.kickoffTime, p?.scheduledAt, p?.sportyKickoff ];
let hasVerifiedTime = false;
for (const rawTime of timeValues) {
if (rawTime == null || rawTime === "") continue;
const timeText = String(rawTime).trim();
const hasClock = /^\d{10,13}$/.test(timeText) || /(?:T|\s)\d{1,2}:\d{2}/.test(timeText);
if (!hasClock) continue;
const timeMs = typeof bbParseEventTimeMs === "function" ? bbParseEventTimeMs(rawTime) : Date.parse(timeText);
if (Number.isFinite(Number(timeMs)) && Number(timeMs) > 0) {
hasVerifiedTime = true;
break;
}
}
const homeId = String(p?.homeId || p?.teamAId || p?.homeTeamId || "").trim();
const awayId = String(p?.awayId || p?.teamBId || p?.awayTeamId || "").trim();
const idPlaceholders = new Set([ "", "0", "-", "—", "–", "nan", "?", "n/a", "na", "none", "unknown", "null", "undefined", "home", "away" ]);
const hasPairIds = !!(homeId && awayId && homeId !== awayId && !idPlaceholders.has(homeId.toLowerCase()) && !idPlaceholders.has(awayId.toLowerCase()));
const homeName = String(p?.homeTeam || p?.homeTeamName || p?.teamAName || p?.teamA || "").trim();
const awayName = String(p?.awayTeam || p?.awayTeamName || p?.teamBName || p?.teamB || "").trim();
const homeNorm = typeof bbNormTeam === "function" ? bbNormTeam(homeName).join("") : homeName.toLowerCase().replace(/[^a-z0-9]/g, "");
const awayNorm = typeof bbNormTeam === "function" ? bbNormTeam(awayName).join("") : awayName.toLowerCase().replace(/[^a-z0-9]/g, "");
const placeholders = new Set([ "", "a", "b", "home", "away", "team", "teama", "teamb", "unknown", "null", "undefined", "na", "nan", "none", "n/a" ]);
const hasNamedPair = !!(homeNorm && awayNorm && homeNorm !== awayNorm && !placeholders.has(homeNorm) && !placeholders.has(awayNorm));
return hasKnownLeague && hasVerifiedTime && (hasPairIds || hasNamedPair);
};
const known = all.map(hasVerifiedFixtureIdentity);
const fixtureIdentityCount = known.filter(Boolean).length;
const verifiedSettledCount = known.filter((k, i) => k && [ "win", "loss", "push" ].includes(kinds[i])).length;
const activeCount = activeValid.length, archivedCount = archivedValid.length, totalCount = activeCount + archivedCount;
const updatedAtMs = Date.parse(state?.updatedAt || "") || 0;
return {
hasPicks: totalCount > 0 ? 1 : 0,
pendingActive: pendingActive,
totalCount: totalCount,
settledCount: settledCount,
verifiedSettledCount: verifiedSettledCount,
wins: wins,
losses: losses,
pushes: pushes,
fixtureIdentityCount: fixtureIdentityCount,
activeCount: activeCount,
archivedCount: archivedCount,
updatedAtMs: updatedAtMs,
canon: bbTrackerStateCanonStamp({
activePicks: activeValid,
archivedPicks: archivedValid
})
};
}
function isBetterTrackerStateCandidate(nextState, bestState) {
if (!nextState) return false;
if (!bestState) return true;
const next = getTrackerStateLocalScore(nextState);
const best = getTrackerStateLocalScore(bestState);
if (next.hasPicks !== best.hasPicks) return next.hasPicks > best.hasPicks;
if (next.verifiedSettledCount !== best.verifiedSettledCount) return next.verifiedSettledCount > best.verifiedSettledCount;
if (next.fixtureIdentityCount !== best.fixtureIdentityCount) return next.fixtureIdentityCount > best.fixtureIdentityCount;
if (next.settledCount !== best.settledCount) return next.settledCount > best.settledCount;
if (next.totalCount !== best.totalCount) return next.totalCount > best.totalCount;
if (next.updatedAtMs !== best.updatedAtMs) return next.updatedAtMs > best.updatedAtMs;
if (next.wins !== best.wins) return next.wins > best.wins;
if (next.losses !== best.losses) return next.losses > best.losses;
if (next.pushes !== best.pushes) return next.pushes > best.pushes;
if (next.activeCount !== best.activeCount) return next.activeCount > best.activeCount;
if (next.archivedCount !== best.archivedCount) return next.archivedCount > best.archivedCount;
if (next.pendingActive !== best.pendingActive) return next.pendingActive < best.pendingActive;
return String(next.canon) > String(best.canon);
}
function unionDeletedSignaturesAcrossCandidates(candidates = []) {
const out = new Set;
candidates.forEach(c => {
if (c && Array.isArray(c.deletedSignatures)) {
c.deletedSignatures.forEach(s => {
if (s) out.add(String(s));
});
}
});
if (g_deletedSigLock) g_deletedSigLock.forEach(s => out.add(String(s)));
return [ ...out ];
}
