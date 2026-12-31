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
