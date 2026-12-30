/* PART of index.html. */
function safeParseDate(val) {
if (!val) return 0;
if (typeof val === "number" || /^\d{9,13}$/.test(String(val).trim())) {
const n = Number(val);
return Number.isFinite(n) && n > 0 ? n < 1e11 ? n * 1e3 : n : 0;
}
const _ymd = /^\s*(\d{4})-(\d{2})-(\d{2})(?!\d)/.exec(String(val)); /* 31 February is no day, also not 3 March */
if (_ymd) { const _c = new Date(Date.UTC(+_ymd[1], _ymd[2] - 1, +_ymd[3])); if (_c.getUTCMonth() !== _ymd[2] - 1 || _c.getUTCDate() !== +_ymd[3]) return 0; }
let ms = Date.parse(String(val));
if (Number.isFinite(ms) && ms > 0) return ms;
ms = Date.parse(String(val).replace(/-/g, "/").replace("T", " "));
if (Number.isFinite(ms) && ms > 0) return ms;
return 0;
}
function makeTrackedSignature(pick) {
if (!pick) return "";
const _lineSegment = trackedLineSegment(pick);
return [ pick.eventId || "", pick.eventDate || "", pick.league || "", normalizeTeamName(pick.homeTeam || ""), normalizeTeamName(pick.awayTeam || ""), pick.marketKey || "", _lineSegment, pick.side || "" ].map(v => String(v).replace(/\|/g, "¦")).join("|");
}
function getTrackedPickTimeMs(pick) {
if (!pick) return 0;
const candidates = [ pick.eventDate, pick.createdAt, pick.settledAt ];
for (const raw of candidates) {
if (!raw) continue;
const ms = safeParseDate(raw);
if (ms > 0) return ms;
}
return 0;
}
function isTrackedPickLiveOnPage(pick) {
if (!pick) return false;
if (String(pick.resultStatus || "pending").toLowerCase() !== "pending") return false;
const eid = pick.eventId;
return !!(eid && typeof g_liveGameStatus !== "undefined" && g_liveGameStatus.has(eid));
}
function getTrackedPickListGroup(pick) {
const pending = String(pick?.resultStatus || "pending").toLowerCase() === "pending";
if (!pending) return 2;
if (isTrackedPickLiveOnPage(pick)) return 1;
return 0;
}
function bbScheduledFixtureStartMs(pick) {
const candidates = [ pick?.startTimestamp, pick?.startTime, pick?.commenceTime, pick?.commence_time, pick?.tipoff, pick?.eventTimestamp, pick?.snapshot?.fixtureMeta?.startTimestamp, pick?.snapshot?.fixtureMeta?.startTime, pick?.snapshot?.fixtureMeta?.commenceTime, pick?.fixtureMeta?.startTimestamp, pick?.fixtureMeta?.startTime, pick?.fixtureMeta?.commenceTime, pick?.eventDate, pick?.snapshot?.fixtureMeta?.eventDate, pick?.fixtureMeta?.eventDate ];
for (const value of candidates) {
if (value == null || value === "") continue;
const ms = typeof bbParseEventTimeMs === "function" ? bbParseEventTimeMs(value) : safeParseDate(value);
if (Number.isFinite(ms) && ms > 0) return ms;
}
return NaN;
}
function bbIsFutureFixtureDate(value) {
const ms = typeof bbParseEventTimeMs === "function" ? bbParseEventTimeMs(value) : safeParseDate(value);
return Number.isFinite(ms) && ms > Date.now();
}
function bbSortTrackedPicksByStatusAndStartTime(picks) {
return (Array.isArray(picks) ? picks : []).map((pick, index) => ({
pick: pick,
index: index,
group: getTrackedPickListGroup(pick),
start: bbScheduledFixtureStartMs(pick),
game: [
String(pick && pick.league || "").toLowerCase(),
String(pick && ([ pick.matchupKey, [ pick.homeTeamKey, pick.awayTeamKey ].every(k => k && k !== "—" && k !== "NaN") ? pick.homeTeamKey + " vs " + pick.awayTeamKey : "" ].find(k => k && !/^(?:—|NaN) vs (?:—|NaN)$/.test(k)) || pick.eventId) || "").toLowerCase()
].join("|")
})).sort((a, b) => {
/* Design: Sections run pending, live, then settled. */
if (a.group !== b.group) return a.group - b.group;
const aValid = Number.isFinite(a.start), bValid = Number.isFinite(b.start);
if (aValid !== bValid) return aValid ? -1 : 1;
if (aValid && bValid && a.start !== b.start) return b.start - a.start;
if (a.game !== b.game) return a.game < b.game ? -1 : 1;
const am = String(a.pick && a.pick.marketKey || ""), bm = String(b.pick && b.pick.marketKey || "");
if (am !== bm) return am < bm ? -1 : 1;
return a.index - b.index;
}).map(entry => entry.pick);
}
function isTrackedPickVisibleOnPage(pick) {
if (!pick) return false;
const now = Date.now();
const gameTs = safeParseDate(pick.eventDate) || safeParseDate(pick.createdAt) || safeParseDate(pick.settledAt);
if (!gameTs) return false;
if ((now - gameTs) / (1e3 * 60 * 60 * 24) > 7) return false;
return bbTrackerPickOnPage(pick, now);
}
