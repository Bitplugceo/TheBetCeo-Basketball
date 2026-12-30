/* PART of index.html. */
function bbLiveEspnDateKeys(league, eventIds) {
const keys = new Set;
const addTs = ts => {
if (!ts || !isFinite(ts)) return;
const d = new Date(ts);
try {
const parts = new Intl.DateTimeFormat("en-CA", {
timeZone: "America/New_York",
year: "numeric",
month: "2-digit",
day: "2-digit"
}).formatToParts(d);
const g = t => (parts.find(x => x.type === t) || {}).value || "";
keys.add(g("year") + g("month") + g("day"));
} catch (_e) { keys.add(getDateKeyLocal(d)); }
};
const active = Array.isArray(g_trackerState && g_trackerState.activePicks) ? g_trackerState.activePicks : [];
active.forEach(p => {
if (!p || !p.eventId || !eventIds.has(String(p.eventId))) return;
if (normalizeLeagueKey(p.league || "") !== normalizeLeagueKey(league || "")) return;
addTs(safeParseDate(p.eventDate));
});
if (!keys.size) addTs(Date.now());
return [ ...keys ].filter(Boolean).slice(0, 5);
}
/* LOCKED INPUT bbLiveFetchJson: owner order, do not change. */
async function bbLiveFetchJson(url, signal, timeoutMs) {
if (signal && signal.aborted) return null;
const ctrl = new AbortController;
const timer = setTimeout(() => ctrl.abort(), timeoutMs || 8e3);
let _onAbort = null;
if (signal) {
try {
_onAbort = () => ctrl.abort();
signal.addEventListener("abort", _onAbort, {
once: true
});
} catch (_e) {
_onAbort = null;
}
}
try {
const res = await fetch(url + (url.includes("?") ? "&" : "?") + "_=" + Date.now(), {
cache: "no-store",
signal: ctrl.signal
});
if (res.ok) return await res.json();
if (signal && signal.aborted) return null;
return await proxyFetch(url, 6e3).catch(() => null);
} catch (_e) {
if (signal && signal.aborted) return null;
return await proxyFetch(url, 6e3).catch(() => null);
} finally {
clearTimeout(timer);
if (signal && _onAbort) {
try {
signal.removeEventListener("abort", _onAbort);
} catch (_rlr) {}
}
}
}
/* END LOCKED INPUT */
