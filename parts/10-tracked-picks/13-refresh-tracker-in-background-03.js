/* PART of index.html. */
function stopLiveClockTicker() {
if (_liveTickTimer) {
clearInterval(_liveTickTimer);
_liveTickTimer = null;
}
}
function isEspnCompetitionLive(status) {
const t = status && status.type || status || {};
const state = String(t.state || "").toLowerCase();
const name = String(t.name || "").toUpperCase();
const desc = String(t.description || t.detail || t.shortDetail || "").toUpperCase();
const blob = name + " " + desc;
if (t.completed === true || state === "post" || name === "STATUS_FINAL" || state !== "in" && bbFinalWord(desc)) return {
live: false,
half: false
};
if (state === "pre" || name === "STATUS_SCHEDULED") return {
live: false,
half: false
};
const half = blob.includes("HALFTIME") || blob.includes("HALF TIME") || blob.includes("HALF-TIME") || /\bHT\b/.test(blob);
const breakish = half || blob.includes("END_PERIOD") || blob.includes("END OF") || blob.includes("END PERIOD") || blob.includes("INTERMISSION") || blob.includes("TIMEOUT") || blob.includes("BREAK");
const live = state === "in" || blob.includes("PROGRESS") || blob.includes("IN-PROGRESS") || breakish;
return {
live: !!live,
half: !!half
};
}
function pendingTrackedEventIdsByLeague() {
/* Design: The live clock follows only games that are on now, and only while Tracked Picks is open. */
const byLeague = new Map, now = Date.now();
const active = Array.isArray(g_trackerState?.activePicks) ? g_trackerState.activePicks : [];
active.forEach(p => {
if (!p?.eventId) return;
/* a pick settled while the game runs is followed until the final */
if (String(p.resultStatus || "pending").toLowerCase() !== "pending" && !bbEarlySettled(p)) return;
const ts = safeParseDate(p.eventDate);
if (!ts || now < ts - 5 * 6e4 || now > ts + 5 * 36e5) return;
const lg = p.league || "";
if (!byLeague.has(lg)) byLeague.set(lg, new Set);
byLeague.get(lg).add(String(p.eventId));
});
return byLeague;
}
function bbLivePollDelayMs() {
try {
if (g_liveGameStatus && g_liveGameStatus.size > 0) return 6e4;
const now = Date.now();
const active = Array.isArray(g_trackerState && g_trackerState.activePicks) ? g_trackerState.activePicks : [];
let earliest = Infinity, anyPending = false;
for (const p of active) {
if (!p || !p.eventId) continue;
if (String(p.resultStatus || "pending").toLowerCase() !== "pending") continue;
anyPending = true;
const ts = safeParseDate(p.eventDate);
if (!ts || now > ts + 5 * 36e5) continue;
if (ts < earliest) earliest = ts;
}
if (!anyPending) return 3e5;
const untilWindow = earliest - 15 * 6e4 - now;
if (untilWindow <= 0) return 6e4;
return Math.min(3e5, Math.max(6e4, untilWindow));
} catch (_e) {
return 6e4;
}
}
function scheduleLiveClockPoll(delayMs) {
clearTimeout(_liveClockPollTimer);
_liveClockPollTimer = null;
const explicit = Number.isFinite(delayMs);
if (!explicit && typeof document !== "undefined" && document.hidden) return;
const wait = explicit ? Math.max(0, delayMs) : Math.max(window.Decided.wait(bbLivePollDelayMs()), (typeof bbRate429RemainingMs === "function" ? bbRate429RemainingMs() : 0) + 1000);
_liveClockPollTimer = setTimeout(async () => {
_liveClockPollTimer = null;
if (typeof document !== "undefined" && (document.hidden || !document.getElementById("trackerModal")?.classList.contains("open"))) return;
await pollLiveGameClocks();
if (!_liveClockPollTimer) scheduleLiveClockPoll();
}, wait);
}
let _liveClockPollInFlight = false;
let _liveClockPollAbort = null;
let _liveClockPollPromise = null;
