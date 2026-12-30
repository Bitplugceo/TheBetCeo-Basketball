/* PART of index.html. */
async function refreshTrackerInBackground(forceHydrate = false) {
if (g_trackerDeleteInFlight || g_manualSettleInFlight) {
queueTrackerFollowupRefresh(400);
return;
}
if (g_refreshTrackedPicksInFlight && Date.now() - (window.__bbRefreshStartedAt || 0) > 300000) g_refreshTrackedPicksInFlight = false;
if (g_refreshTrackedPicksInFlight || window.__engineRunInProgress) {
if (forceHydrate) queueTrackerFollowupRefresh(2e3);
return;
}
g_refreshTrackedPicksInFlight = true;
window.__bbRefreshStartedAt = Date.now();
const _bbRunId = window.__bbRefreshRunId = (window.__bbRefreshRunId || 0) + 1;
const _late = []; /* work that took too long but still runs: the next refresh waits for it (5 minutes at most) */
const _bbLimit = (p, ms) => { let done = false; const q = Promise.resolve(p).finally(() => { done = true; }); return Promise.race([ q, new Promise(r => setTimeout(r, ms)) ]).then(v => { if (!done) _late.push(q.catch(() => {})); return v; }); };
try {
try {
await _bbLimit(hydrateTrackedPicks(forceHydrate), 25e3);
} catch (_hy) {
console.error("[BB Engine] hydrate failed; settling from local state", _hy);
}
const _settled = refreshTrackedPickResults();
if (!g_bbHydrateGood) TableView.answered(false); else TableView.answeredAfter(true, _settled);
await _bbLimit(_settled, 9e4);
const _activeEids = new Set((g_trackerState.activePicks || []).filter(p => String(p?.resultStatus || "pending").toLowerCase() === "pending" && p?.eventId).map(p => String(p.eventId)));
[ ...g_liveGameStatus.keys() ].forEach(eid => {
if (!_activeEids.has(String(eid))) g_liveGameStatus.delete(eid);
});
try {
await _bbLimit(forceTrackerSaveNow(), 3e4);
} catch (_sv) {
console.error("[BB Engine] tracker save failed", _sv);
}
engineDebug("Watchdog: Settle/Sync cycle complete.", "engine");
scheduleLiveClockPoll();
renderTrackedPicks();
} catch (err) {
console.error("[BB Engine] refresh failed", err);
} finally {
const free = () => { if (_bbRunId === window.__bbRefreshRunId) g_refreshTrackedPicksInFlight = false; };
if (_late.length) Promise.all(_late).then(free); else free();
}
}
let _liveClockPollTimer = null;
let _liveTickTimer = null;
function parseClockToSeconds(clockStr) {
if (!clockStr || clockStr === "HALF") return null;
const t = String(clockStr).trim(), two = /^(\d+):([0-5]?\d(?:\.\d+)?)$/.exec(t);
if (two) return Number(two[1]) * 60 + Math.floor(Number(two[2]));
return /^\d+(?:\.\d+)?$/.test(t) ? Number(t) : null;
}
function secondsToClock(secs) {
const safe = Number.isFinite(Number(secs)) ? Math.max(0, Math.floor(Number(secs))) : 0;
const m = Math.floor(safe / 60);
const s = safe % 60;
return `${m}:${String(s).padStart(2, "0")}`;
}
const g_bbLiveQ = new Map;
function bbLiveRemember(eid, comp) {
try {
const cs = comp && comp.competitors || [];
const nh = cs.find(c => c.homeAway === "home"), na = cs.find(c => c.homeAway === "away");
if (!!nh !== !!na) return;
const h = nh || cs[0], a = na || cs[1];
const v = x => {
const n = parseFloat(x && typeof x === "object" ? x.value ?? x.displayValue : x);
return Number.isFinite(n) ? n : null;
};
const qh = (h && h.linescores || []).map(v), qa = (a && a.linescores || []).map(v);
const old = g_bbLiveQ.get(String(eid)) || {}, keep = (now, was) => Array.from({ length: Math.max(now.length, (was || []).length) }, (_x, i) => now[i] != null ? now[i] : was && was[i] != null ? was[i] : null);
if (qh.length || qa.length) g_bbLiveQ.set(String(eid), {
home: keep(qh, old.home),
away: keep(qa, old.away)
});
} catch (_e) {}
}
function bbLiveEffectivePeriod(info) {
const regP = getLeagueRegulationPeriods(info && info.league || "");
if (regP !== 2 && regP !== 4) return 0;
const raw = Number(info && info.period || 0);
if (Number.isInteger(raw) && raw > 0 && raw <= regP + 10) return raw;
const qs = g_bbLiveQ.get(String(info && info.eventId || "")) || info && info.qScores || {};
const h = Array.isArray(qs.home) ? qs.home : [], a = Array.isArray(qs.away) ? qs.away : [];
const n = Math.max(h.length, a.length);
if (n <= 0 || n > regP + 10) return 0;
if (n <= regP) return n;
const hs = Number(info && info.homeScore), as = Number(info && info.awayScore);
if (!Number.isFinite(hs) || !Number.isFinite(as)) return 0;
const sumH = h.reduce((s, v) => s + (bbStrictFinite(Number(v)) ? Number(v) : 0), 0);
const sumA = a.reduce((s, v) => s + (bbStrictFinite(Number(v)) ? Number(v) : 0), 0);
return Math.round(sumH) === Math.round(hs) && Math.round(sumA) === Math.round(as) ? n : 0;
}
function bbLiveNormalizeInfo(info) {
if (!info || typeof info !== "object") return info;
const league = normalizeLeagueKey(info.league || "");
return league === info.league ? info : {
...info,
league: league
};
}
/* the live score is kept home team first; true when Team A of this pick is the away team */
function bbLiveTeamAIsAway(p) {
const fm = p && p.snapshot && p.snapshot.fixtureMeta;
return !!fm && fm.homeAwayReversedWarning === true && !!p.homeId && String(p.homeId) === String(fm.awayId || "");
}
function bbLiveOvertimeLabel(overtimeNumber) {
const n = Number(overtimeNumber);
if (!Number.isInteger(n) || n < 1) return "";
return n === 1 ? "OT" : `${n}OT`;
}
function bbLivePeriodRowLabel(periodIndex, regulationPeriods) {
const i = Number(periodIndex), regP = Number(regulationPeriods);
if (!Number.isInteger(i) || i < 0 || !Number.isInteger(regP) || regP < 1) return "";
if (i < regP) return `${regP === 2 ? "H" : "Q"}${i + 1}`;
return bbLiveOvertimeLabel(i - regP + 1);
}
function bbLivePeriodTag(info) {
const liveInfo = bbLiveNormalizeInfo(info);
const regP = getLeagueRegulationPeriods(liveInfo && liveInfo.league || "");
if (regP !== 2 && regP !== 4) return liveInfo && liveInfo.clock === "HALF" ? "HT" : "LIVE";
const p = bbLiveEffectivePeriod(liveInfo);
if (liveInfo && liveInfo.clock === "HALF") return regP === 4 ? "2nd break" : "HT";
if (p <= 0) return "LIVE";
if (p > regP) return bbLiveOvertimeLabel(p - regP);
return regP === 2 ? "H" + p : "Q" + p;
}
function bbLiveClockText(info) {
if (!info) return "LIVE";
const tag = bbLivePeriodTag(info);
if (tag === "HT" || tag === "LIVE" || tag === "1st break" || tag === "2nd break" || tag === "3rd break" || tag === "Ended") return tag;
const regP = getLeagueRegulationPeriods(info.league || "");
if (regP !== 2 && regP !== 4) return tag;
const p = bbLiveEffectivePeriod(info);
const clk = String(info.clock || "").trim();
let secs = clk ? parseClockToSeconds(clk) : null;
const _tied = bbStrictFinite(info.homeScore) && bbStrictFinite(info.awayScore) && Math.round(Number(info.homeScore)) === Math.round(Number(info.awayScore));
if (secs === 0) {
if (p === regP) return _tied ? "Ended going to OT" : "Ended";
if (regP === 4 && p >= 1 && p < regP) return p === 1 ? "1st break" : p === 2 ? "2nd break" : "3rd break";
if (p < regP) return "HT";
if (p > regP) return _tied ? tag + " going to " + bbLiveOvertimeLabel(p - regP + 1) : "Ended";
return tag + " 0:00";
}
return clk && secs !== null ? tag + " " + (clk.includes(":") ? clk : secondsToClock(secs)) : tag;
}
function bbLiveInterpolatedInfo(info) {
try {
if (!info || info.clockFrozen === true || info.clock === "HALF" || info._expiredAt || info.clockSource === "last-play") return info;
const secs = parseClockToSeconds(info.clock);
const cap = Number(info.capturedAt);
if (secs == null || !Number.isFinite(cap) || secs <= 0) return info;
const elapsed = Math.floor((Date.now() - cap) / 1e3);
if (elapsed <= 0 || elapsed > 90) return info;
return Object.assign({}, info, {
clock: secondsToClock(Math.max(1, secs - elapsed))
});
} catch (_interpErr) {
return info;
}
}
function _tickLiveClocks() {
if (document.hidden) return;
if (g_liveGameStatus.size === 0) {
stopLiveClockTicker();
return;
}
const expiredEventIds = [];
document.querySelectorAll("[data-live-clk]").forEach(el => {
const eid = el.dataset.liveClk;
const info = g_liveGameStatus.get(eid);
if (!info) return;
const txt = " " + bbLiveClockText(bbLiveNormalizeInfo({
...bbLiveInterpolatedInfo(info),
eventId: eid
}));
if (el.textContent !== txt) el.textContent = txt;
const regP = getLeagueRegulationPeriods(info.league || "");
const secs = parseClockToSeconds(info.clock);
if ((regP === 2 || regP === 4) && Number(info.period || 0) >= regP && secs === 0 && !info._expiredAt) {
info._expiredAt = Date.now();
expiredEventIds.push(eid);
}
});
if (expiredEventIds.length && !g_refreshTrackedPicksInFlight) {
setTimeout(() => refreshTrackerInBackground(true), 2e3);
}
}
function startLiveClockTicker() {
stopLiveClockTicker();
if (g_liveGameStatus.size === 0) return;
_liveTickTimer = setInterval(_tickLiveClocks, 1e3);
}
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
function pollLiveGameClocks(stageCtx) {
if (_liveClockPollPromise) {
if (stageCtx && stageCtx.signal) {
const joined = _liveClockPollAbort;
const abortJoinedPoll = () => {
try {
if (joined) joined.abort();
} catch (_e) {}
};
if (stageCtx.signal.aborted) abortJoinedPoll(); else {
stageCtx.signal.addEventListener("abort", abortJoinedPoll, {
once: true
});
return _liveClockPollPromise.finally(() => {
try {
stageCtx.signal.removeEventListener("abort", abortJoinedPoll);
} catch (_e) {}
});
}
}
return _liveClockPollPromise;
}
const mine = _liveClockPollPromise = _pollLiveGameClocksImpl(stageCtx).finally(() => {
if (_liveClockPollPromise === mine) _liveClockPollPromise = null;
});
return mine;
}
