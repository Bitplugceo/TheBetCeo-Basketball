/* PART of index.html. */
function bbComputeModelHealthFromPicks(eligiblePicks) {
const allEvents = bbCollapsePicksToEventObservations(eligiblePicks).sort((a, b) => b.ts - a.ts || b.firstIndex - a.firstIndex);
if (allEvents.length < 20) return null;
const recentWindow = 5;
const recentEvents = allEvents.slice(0, recentWindow);
const baselineEvents = allEvents.slice(recentWindow);
if (baselineEvents.length < 15 || recentEvents.length !== 5) return null;
const allWR = bbMeanEventWinFraction(allEvents);
const recentWR = bbMeanEventWinFraction(recentEvents);
const baselineWR = bbMeanEventWinFraction(baselineEvents);
const drift = recentWR - baselineWR;
const recentSE = bbEventMeanStandardError(recentEvents);
const baselineSE = bbEventMeanStandardError(baselineEvents);
const se = Number.isFinite(recentSE) && Number.isFinite(baselineSE) ? Math.sqrt(recentSE * recentSE + baselineSE * baselineSE) : NaN;
const driftThreshold = Math.max(.15, Number.isFinite(se) ? se * 2 : .15);
const status = Math.abs(drift) > driftThreshold ? drift < 0 ? "degrading" : "improving" : "stable";
return {
allWinRate: allWR,
baselineWinRate: baselineWR,
recentWinRate: recentWR,
drift: drift,
status: status,
n: allEvents.length,
pickCount: eligiblePicks.length,
recentWindow: recentWindow,
recentPickCount: recentEvents.reduce((sum, event) => sum + event.pickCount, 0),
baselineWindow: baselineEvents.length,
baselinePickCount: baselineEvents.reduce((sum, event) => sum + event.pickCount, 0),
driftThreshold: Number(driftThreshold.toFixed(3))
};
}
function checkModelHealth(league) {
const eligiblePicks = getLearningTrackedPicks().filter(pick => (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(pick.league) : String(pick.league || "").toLowerCase().trim()) === (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league || "").toLowerCase().trim()) && [ "win", "loss" ].includes(bbTrackerPickOutcome(pick)) && Number.isFinite(Date.parse(pick.createdAt)));
return bbComputeModelHealthFromPicks(eligiblePicks);
}
function getTrackedInputSource(marketKey = "ft") {
const _mkSrc = String(marketKey || "").toLowerCase(), bucket = _mkSrc.startsWith("h1") ? "h1" : _mkSrc.startsWith("h2") && (AppState.fetchMeta.A?.h2 || AppState.fetchMeta.B?.h2) ? "h2" : "ft";
const aSource = String(AppState.fetchMeta.A?.[bucket]?.source || "").trim().toLowerCase();
const bSource = String(AppState.fetchMeta.B?.[bucket]?.source || "").trim().toLowerCase();
const rawSources = [ aSource, bSource ].filter(Boolean);
if (!rawSources.length) return "unknown";
const normalized = rawSources.map(src => {
if (src === "espn") return "auto";
if (src === "manual") return "manual";
return src;
});
const unique = [ ...new Set(normalized) ];
if (unique.length === 1) return unique[0];
if (unique.length > 1) return "mixed";
return "unknown";
}
let _trackedPickFallbackSeq = 0;
function bbChance(v) { return bbStrictFinite(v) && Number(v) >= 0 && Number(v) <= 1 ? Number(v) : null; }
/* the four chances of a pick for its record; an impossible one is left empty and marks the pick */
function bbPickChances(row) {
const win = bbChance(row.winProbability), push = bbChance(row.pushProbability), both = win != null && push != null && win + push <= 1 + 1e-9, odd = [ row.winProbability, row.pushProbability ].some(v => bbStrictFinite(v) && bbChance(v) == null) || win != null && push != null && !both, told = bbChance(row.decisiveWinProbability);
return Object.assign({
winProbability: odd ? null : win,
decisiveWinProbability: odd ? null : told != null ? told : both ? bbConditionalWinProbability(win, push) : null,
pushProbability: odd ? null : push,
lossProbability: odd ? null : both ? Math.max(0, 1 - win - push) : bbStrictFinite(row.winProbability) || bbStrictFinite(row.pushProbability) ? null : bbChance(row.lossProbability)
}, odd ? { marketInputInvalid: true, marketInputInvalidReason: "probability_out_of_range" } : {});
}
