/* PART of index.html. */
function getPendingActivePickCount(state) {
const active = Array.isArray(state?.activePicks) ? state.activePicks : [];
const now = Date.now();
return active.filter(p => {
const statusCategory = typeof bbTrackerStatusCategory === "function" ? bbTrackerStatusCategory(p) : !p?.resultStatus || String(p.resultStatus).toLowerCase() === "pending" ? "pending" : "unknown";
const gameTs = safeParseDate(p?.eventDate || p?.createdAt);
const isTooOld = gameTs > 0 && now - gameTs > 48 * 60 * 60 * 1e3;
return statusCategory === "pending" && !isTooOld;
}).length;
}
/* an open pick that became NO PLAY waits for nothing */
function bbOpenPickCount() {
return (Array.isArray(g_trackerState?.activePicks) ? g_trackerState.activePicks : []).filter(p => p && p.nowOff !== true).length;
}
function getTrackerActivePickCount(state) {
return Array.isArray(state?.activePicks) ? state.activePicks.length : 0;
}
function getTrackerArchivedPickCount(state) {
return Array.isArray(state?.archivedPicks) ? state.archivedPicks.length : 0;
}
function getTrackerPickStamp(pick) {
  return safeParseDate(pick?.settledAt) || safeParseDate(pick?.createdAt) || safeParseDate(pick?.eventDate) || 0;
}
/* a pick keeps its name when it moves with the bookmaker's line: the first line names it */
function trackedLineSegment(pick) {
  const l = pick == null ? null : bbStrictFinite(pick.openLine) ? pick.openLine : pick.line; /* an empty line is no line, not line 0 */
  if (bbStrictFinite(l)) return String(Number(l));
  return "noline";
}
/* Design: The merge key is worked out once per set of identity fields. */
const g_bbMergeKeyMemo = new Map;
function makeTrackerActiveMergeKey(pick) {
const p = pick || {};
const stamp = [ p.league, p.eventId, p.gameId, p.fixtureId, p.sportyEventId, p.homeTeam, p.teamAName, p.teamA, p.awayTeam, p.teamBName, p.teamB, p.eventDate, p.startTime, p.kickoffTime, p.scheduledAt, p.id, p.pickId, p.signature, p.createdAt, p.createdAt ? "" : p.updatedAt, p.marketKey, p.side, trackedLineSegment(p) ].join("\u0001");
const known = p.createdAt ? g_bbMergeKeyMemo.get(stamp) : undefined;
if (known !== undefined) return known;
const key = bbTrackerBuildMergeKey(p);
if (g_bbMergeKeyMemo.size > 12e3) g_bbMergeKeyMemo.clear();
if (p.createdAt) g_bbMergeKeyMemo.set(stamp, key);
return key;
}
function bbTrackerBuildMergeKey(pick = {}) {
const safe = ensureTrackedPickKeys(pick);
return [ typeof normalizeLeagueKey === "function" ? normalizeLeagueKey(safe.league || "") : String(safe.league || "").toLowerCase().trim(), String(String(safe.eventId || "").replace(/^sr:match:(?=\d+$)/, "") || function() {
const named = (...l) => l.find(v => v && v !== "—") || "";
const names = [ named(safe.homeTeam, safe.teamAName, safe.teamA), named(safe.awayTeam, safe.teamBName, safe.teamB) ].map(v => typeof bbNormTeam === "function" ? bbNormTeam(v).join(" ") : String(v).toLowerCase().trim()).filter(Boolean).sort();
const when = safe.eventDate || safe.startTime || safe.kickoffTime || safe.scheduledAt || "";
const whenText = String(when || "").trim();
const hasKickoffPrecision = /^(?:19|20)\d{2}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(whenText) || /^\d{10,13}$/.test(whenText);
const parsed = hasKickoffPrecision ? typeof bbParseEventTimeMs === "function" ? bbParseEventTimeMs(when) : Date.parse(whenText) : NaN;
if (names.length === 2 && Number.isFinite(parsed)) return "nf:" + names.join("~") + ":" + parsed;
const hasNamedFixture = names.length === 2;
const generatedSignature = makeTrackedSignature(safe);
const suppliedIdentity = safe.id || (safe.pickId && safe.pickId !== generatedSignature ? safe.pickId : null) || (safe.signature && safe.signature !== generatedSignature ? safe.signature : null);
let fallbackIdentity = suppliedIdentity;
if (!fallbackIdentity && hasNamedFixture) {
fallbackIdentity = generatedSignature + ":created:" + String(safe.createdAt || safe.updatedAt || "unknown");
}
if (!fallbackIdentity) {
fallbackIdentity = "unidentified-created:" + String(safe.createdAt || safe.updatedAt || "unknown") + ":" + String(safe.marketKey || "") + ":" + String(safe.side || "") + ":" + trackedLineSegment(safe);
}
return "nf-pick:" + String(fallbackIdentity);
}()), String(safe.marketKey || ""), String(safe.side || "").toLowerCase(), trackedLineSegment(safe) ].join("|");
}
function collectTrackedPickKeys(pick, extra) {
const keys = [];
const add = s => {
if (s) keys.push(String(s));
};
add(extra);
if (pick) {
add(typeof makeTrackedSignature === "function" ? makeTrackedSignature(pick) : "");
add(typeof makeTrackerActiveMergeKey === "function" ? makeTrackerActiveMergeKey(pick) : "");
add(pick.signature);
add(pick.pickId);
}
return [ ...new Set(keys) ];
}
function findTrackedPickBySignature(signature) {
const want = String(signature || "");
if (!want) return null;
const pools = [ AppState?.tracker?.state?.activePicks, AppState?.tracker?.state?.archivedPicks, typeof g_trackerState !== "undefined" ? g_trackerState.activePicks : null, typeof g_trackerState !== "undefined" ? g_trackerState.archivedPicks : null ];
for (const arr of pools) {
if (!Array.isArray(arr)) continue;
const hit = arr.find(p => collectTrackedPickKeys(p).includes(want));
if (hit) return hit;
}
return null;
}
