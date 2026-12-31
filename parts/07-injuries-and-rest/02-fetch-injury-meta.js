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
