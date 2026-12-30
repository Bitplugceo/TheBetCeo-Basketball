/* PART of index.html. */
function getLeagueMarketEligibility(league, marketKey) {
const key = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league || "").trim().toLowerCase();
const mk = String(marketKey || "").trim().toLowerCase();
const periods = getLeagueRegulationPeriods(key);
if ((mk === "h1" || mk === "h2" || mk.startsWith("h1_") || mk === "hq" || mk === "lq" || /^q[1-4]$/.test(mk) || /^q1_team_[ab]$/.test(mk)) && periods !== 2 && periods !== 4) {
return {
playable: false,
reason: "Unknown league regulation-period format; period-dependent market is NO PLAY."
};
}
if ((mk === "hq" || mk === "lq" || /^q[1-4]$/.test(mk) || /^q1_team_[ab]$/.test(mk)) && periods !== 4) {
return {
playable: false,
reason: "Quarter market requires four verified regulation periods."
};
}
if (!getAllowedMarketsForLeague(key).has(mk)) return {
playable: false,
reason: "Market is not allowed for this league's verified format."
};
return {
playable: true,
reason: ""
};
}
function getAllowedMarketsForLeague(league) {
const key = typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league || "").toLowerCase().trim();
if (key === "ncaa") return new Set([ "ft", "h1", "h2", "team_a", "team_b", "handicap", "w_ou" ].concat(MoreMarkets.allowed(2)));
const periods = getLeagueRegulationPeriods(key);
const isWnba = BB_WNBA_FAMILY.has(key);
/* LOCKED NOTE #7: chosen by the owner, see LOCKED-NOTES.md. */
const _set = new Set([ "ft", "team_a", "team_b", "handicap", "w_ou" ]);
if (periods === 2 || periods === 4) {
_set.add("h1");
_set.add("h2");
if (!isWnba) {
_set.add("h1_team_a");
_set.add("h1_team_b");
}
}
if (periods === 4) {
_set.add("hq");
_set.add("lq");
[ "q1", "q2", "q3", "q4" ].forEach(function(q) {
_set.add(q);
});
_set.add("q1_team_a");
_set.add("q1_team_b");
}
MoreMarkets.allowed(periods).forEach(function(mk) { _set.add(mk); });
return _set;
}
function bbResolveMarketLineForDisplay(pick, finalLines) {
var p = pick && typeof pick === "object" ? pick : {};
var mk = String(p.marketKey || "").toLowerCase();
var map = {
ft: finalLines && finalLines.ftLine,
h1: finalLines && finalLines.h1Line,
h2: finalLines && finalLines.h2Line,
team_a: finalLines && finalLines.aLine,
team_b: finalLines && finalLines.bLine,
h1_team_a: finalLines && finalLines.h1aLine,
h1_team_b: finalLines && finalLines.h1bLine,
q1: finalLines && finalLines.q1Line,
q2: finalLines && finalLines.q2Line,
q3: finalLines && finalLines.q3Line,
q4: finalLines && finalLines.q4Line,
hq: finalLines && finalLines.hqLine,
lq: finalLines && finalLines.lqLine,
q1_team_a: finalLines && finalLines.q1aLine,
q1_team_b: finalLines && finalLines.q1bLine
};
var candidates = [ p.displayLineUsed, p.line, p.lineAtPick, map[mk], p.trackerLine ];
for (var i = 0; i < candidates.length; i++) {
if (candidates[i] == null || candidates[i] === "") continue;
var n = bbStrictFinite(candidates[i]) ? Number(candidates[i]) : NaN;
if (Number.isFinite(n) && (n > 0 || mk === "handicap" || MoreMarkets.has(mk) && MoreMarkets.def(mk).kind === "hcp")) return n;
}
return null;
}
