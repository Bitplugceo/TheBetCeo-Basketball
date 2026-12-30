/* PART of index.html. */
function bbCollapsePicksToEventObservations(picks) {
const groups = new Map;
(Array.isArray(picks) ? picks : []).forEach((pick, index) => {
const outcome = bbTrackerPickOutcome(pick);
if (outcome !== "win" && outcome !== "loss") return;
const directEventId = [ pick?.eventId, pick?.snapshot?.fixtureMeta?.eventId, pick?.fixtureMeta?.eventId, pick?.fixtureId, pick?.gameId, pick?.sportyEventId ].map(value => value == null ? "" : String(value).trim()).find(Boolean);
const noId = !directEventId || /^(?:unmatched|unknown|noevent|null|undefined)$/i.test(directEventId), startMs = bbParseEventTimeMs(pick?.eventDate || pick?.fixtureMeta?.eventDate || pick?.snapshot?.fixtureMeta?.eventDate);
const eventKey = noId ? "__independent_pick__" + String(pick?.pickId || pick?.id || index) : [ typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(pick?.league || "") : String(pick?.league || ""), Number.isFinite(startMs) ? new Date(startMs).toISOString().slice(0, 10) : "", directEventId ].join("|");
const ts = Date.parse(pick?.createdAt || "");
if (!groups.has(eventKey)) {
groups.set(eventKey, {
eventKey: eventKey,
wins: 0,
pickCount: 0,
firstTs: Number.isFinite(ts) ? ts : 0,
lastTs: Number.isFinite(ts) ? ts : 0,
firstIndex: index
});
}
const event = groups.get(eventKey);
event.wins += outcome === "win" ? 1 : 0;
event.pickCount++;
if (Number.isFinite(ts)) {
event.firstTs = event.firstTs ? Math.min(event.firstTs, ts) : ts;
event.lastTs = Math.max(event.lastTs, ts);
}
});
return Array.from(groups.values()).filter(event => event.pickCount > 0).map(event => ({
...event,
winFraction: event.wins / event.pickCount,
ts: event.lastTs || event.firstTs || 0
})).sort((a, b) => a.ts - b.ts || a.firstIndex - b.firstIndex);
}
function bbMeanEventWinFraction(events) {
if (!Array.isArray(events) || !events.length) return NaN;
return events.reduce((sum, event) => sum + Number(event.winFraction), 0) / events.length;
}
function bbEventMeanStandardError(events) {
if (!Array.isArray(events) || events.length < 2) return NaN;
const mean = bbMeanEventWinFraction(events);
const variance = events.reduce((sum, event) => sum + Math.pow(Number(event.winFraction) - mean, 2), 0) / (events.length - 1);
return Math.sqrt(Math.max(0, variance) / events.length);
}
function runOutOfSampleValidation(league) {
const eligiblePicks = getLearningTrackedPicks().filter(pick => (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(pick.league) : String(pick.league || "").toLowerCase().trim()) === (typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(league) : String(league || "").toLowerCase().trim()) && [ "win", "loss" ].includes(bbTrackerPickOutcome(pick)) && Number.isFinite(Date.parse(pick.createdAt)));
const allEvents = bbCollapsePicksToEventObservations(eligiblePicks);
if (allEvents.length < 20) return null;
let splitIdx = Math.floor(allEvents.length * .8);
splitIdx = Math.max(15, Math.min(allEvents.length - 8, splitIdx));
const trainEvents = allEvents.slice(0, splitIdx);
const testEvents = allEvents.slice(splitIdx);
if (trainEvents.length < 15 || testEvents.length < 8) return null;
const trainPickCount = trainEvents.reduce((sum, event) => sum + event.pickCount, 0);
const testPickCount = testEvents.reduce((sum, event) => sum + event.pickCount, 0);
return {
trainSize: trainEvents.length,
trainPickCount: trainPickCount,
trainWinRate: bbMeanEventWinFraction(trainEvents),
testSize: testEvents.length,
testPickCount: testPickCount,
winRate: bbMeanEventWinFraction(testEvents),
splitIndex: splitIdx
};
}
function persistOutOfSampleValidationResult(league, result) {
if (!result || typeof result !== "object") return false;
try {
const loadedStore = safeLocalStorageJSON("BB_OOS_VALIDATION_RESULTS", {});
const store = loadedStore && typeof loadedStore === "object" && !Array.isArray(loadedStore) ? loadedStore : {};
store[String(league || "unknown")] = {
...result,
league: String(league || "unknown"),
computedAt: (new Date).toISOString()
};
localStorage.setItem("BB_OOS_VALIDATION_RESULTS", JSON.stringify(store));
return true;
} catch (error) {
engineDebug("persistOutOfSampleValidationResult failed", {
league: league,
error: error?.message || String(error)
});
return false;
}
}
