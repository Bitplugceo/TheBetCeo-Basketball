/* PART of index.html. */
/* LOCKED INPUT loadEuroleagueGamesForStats: owner order, do not change. */
async function loadEuroleagueGamesForStats(league) {
const meta = getEuroleagueSeasonCodes(league);
const competition = meta.competition;
const codes = (Array.isArray(meta.seasons) && meta.seasons.length ? meta.seasons : [ meta.primary, meta.previous ]).filter(Boolean);
const report = {
loaded: {},
failed: {},
primary: meta.primary,
previous: meta.previous,
competition: competition
};
const _isDefinitiveFeedError = e => /\bHTTP 4(?!08|25|29)\d\d\b/i.test(String(e && e.message || e)) || /unexpected response shape/i.test(String(e && e.message || e));
const loadOne = async code => {
const _gateRelevant = code === meta.primary || code === meta.previous;
const _attempts = _gateRelevant ? 3 : 1;
const _deadlineMs = _gateRelevant ? 45e3 : 12e3;
let lastErr = null;
for (let attempt = 0; attempt < _attempts; attempt++) {
try {
const _load = fetchEuroleagueSeasonGames(code, competition, attempt > 0 ? {
maxAgeMs: 0
} : undefined);
const games = await Promise.race([ _load, new Promise((_, reject) => setTimeout(() => reject(new Error("incrowd-euro:" + String(competition).toUpperCase() + " season " + code + " feed deadline exceeded")), _deadlineMs)) ]);
report.loaded[code] = (games || []).length;
return (games || []).map(g => Object.assign({}, g, {
__bbSeasonCode: String(code),
__bbSourceProvider: "incrowd-euro:" + String(competition).toUpperCase(),
__bbFeedCompetitionCode: String(competition).toUpperCase()
}));
} catch (e) {
lastErr = e;
if (window.__abortSignal && window.__abortSignal.aborted) break;
if (_isDefinitiveFeedError(e)) break;
await new Promise(r => setTimeout(r, 350 * (attempt + 1)));
}
}
report.failed[code] = String(lastErr && lastErr.message || lastErr || "failed");
return [];
};
const batches = await Promise.all(codes.map(code => loadOne(code)));
const seen = new Set;
const merged = [];
batches.forEach(games => {
(games || []).forEach(g => {
const id = String(g?.id || g?.identifier || "");
if (!id || seen.has(id)) return;
seen.add(id);
merged.push(g);
});
});
try {
Object.defineProperty(merged, "__report", {
value: report,
enumerable: false
});
Object.defineProperty(merged, "__bbSourceProvider", {
value: "incrowd-euro:" + String(competition).toUpperCase(),
enumerable: false
});
Object.defineProperty(merged, "__bbFeedCompetitionCode", {
value: String(competition).toUpperCase(),
enumerable: false
});
} catch (_e) {}
return merged;
}
/* END LOCKED INPUT */
/* Design: once a box of this game was typed by hand, the late refill with box scores leaves the boxes alone. */
document.addEventListener("input", e => {
if (!window.__abortSignal && /^[ab](?:FT|1H|2H)(?:Scored|Allowed)$/.test(e.target && e.target.id || "")) window.__bbTypedHistoryGen = window.__espnCoreFetchGen;
});
