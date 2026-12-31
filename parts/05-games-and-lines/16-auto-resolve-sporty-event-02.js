/* PART of index.html. */
function bbWarmStatsFeeds() {
try {
const league = String(document.getElementById("leagueSelect")?.value || "");
if (!league) return;
const route = typeof bbResolveHistoryProvider === "function" ? bbResolveHistoryProvider(league) : null;
if (!route || route.provider === "none") return;
if ((window.__bbFetchBusy || 0) > 0) return;
/* a chosen game whose saved inputs stand needs no statistics fetched for it */
if (window.__bbFastApplied && window.bbFastRepredict && window.bbFastRepredict.pinned && window.bbFastRepredict.pinned()) return;
const now = Date.now();
const st = window.__bbStatsWarm = window.__bbStatsWarm || {};
const warmKey = route.provider + ":" + league;
if (st[warmKey] && now - st[warmKey] < BB_STATS_WARM_TTL_MS) return;
st[warmKey] = now;
if (route.provider === "incrowd") {
try {
const meta = getEuroleagueSeasonCodes(league);
loadEuroleagueGamesForStats(league).catch(function() {});
fetchEuroleagueClubs(meta.primary, meta.competition).catch(function() {});
} catch (_e) {}
} else if (route.provider === "sportradar" && typeof srSeasonIds === "function" && typeof srGet === "function") {
(async () => {
try {
const ids = await srSeasonIds(league);
await Promise.all((ids || []).slice(0, 2).map(sid => srGet("stats_season_fixtures2/" + String(sid), 6e4).catch(function() {})));
} catch (_e) {}
})();
}
} catch (_e) {}
}
try {
setTimeout(bbWarmStatsFeeds, 6000);
} catch (_e) {}
/* LOCKED INPUT bbAutoResolveSportyEvent: owner order, do not change. */
async function bbAutoResolveSportyEvent(o) {
const now = Date.now();
const _selection = bbSportySelectionSnapshot();
const _stillSelected = () => bbSportySelectionStillCurrent(_selection);
const _superseded = () => ({ ok: false, superseded: true, reason: "A newer fixture was selected before this line request was sent" });
if (!_stillSelected()) return _superseded();
if (o.startMs && o.startMs <= now) return {
ok: false,
reason: "match already started — no pre-match lines"
};
const verify = (res, how, eid) => {
const d = res && res.data;
if (!d) return null;
const sh = String(d.homeTeamName || ""), sa = String(d.awayTeamName || "");
if (!sh || !sa) return null;
const ts = Number(d.estimateStartTime) || 0;
const sides = bbGameSides(o.engA, o.engB, o.startMs, sh, sa, ts);
if (!sides) return null;
if (!(ts > now)) return null;
if (o.startMs && Math.abs(ts - o.startMs) > 2 * 36e5) return null;
return {
ok: true,
data: d,
stale: !!(res && res.stale === true) || d._quoteStale === true,
quoteAgeMs: res && res.quoteAgeMs != null ? res.quoteAgeMs : d._quoteAgeMs,
swapped: sides === "reverse",
how: how,
eventId: String(eid || res && res.event && res.event.eventId || "")
};
};
const ids = [];
const sr = String(o.srId || "").replace(/^sr:match:/, "").trim();
const sp = String(o.sportyId || "").trim();
/* Design: the bookmakers list the fixture, so its own event id is asked first: one request, no fixture list. */
const cbId = String(o.bookGameId || "").replace(/^(?:sr:match:|cb:)/, "").trim();
if (/^\d{1,12}$/.test(cbId)) ids.push("sr:match:" + cbId);
if (/^sr:match:\d{1,12}$/.test(sp) && ids.indexOf(sp) < 0) ids.push(sp);
if (/^\d{1,12}$/.test(sr) && ids.indexOf("sr:match:" + sr) < 0) ids.push("sr:match:" + sr);
let lastReason = "";
for (let i = 0; i < ids.length; i++) {
if (!_stillSelected()) return _superseded();
try {
const res = await bbSportyFetchEvent({
eventId: ids[i],
homeTeamName: "",
awayTeamName: "",
estimateStartTime: null
}, "auto|" + ids[i]);
if (!_stillSelected()) return _superseded();
const v = verify(res, "id", ids[i]);
if (v) return v;
lastReason = "Line feed event " + ids[i] + " does not match these teams";
} catch (e) {
if (e && e.bbRequestSuperseded || !_stillSelected()) return _superseded();
if (e && (e.bbRateLimited || e.bbMarketsUnavailable)) return {
ok: false,
reason: String(e.message || "line fetch failed").slice(0, 140)
};
lastReason = String(e && e.message || e).slice(0, 140);
}
}
try {
const c = typeof _bbSpListCache !== "undefined" ? _bbSpListCache : null;
if (c && Array.isArray(c.events) && c.events.length && now - Number(c.at || 0) < BB_SP_LIST_MAX_VERIFY_AGE) {
if (!_stillSelected()) return _superseded();
const pool = o.startMs ? c.events : c.events.filter(bbTodayTomorrow);
