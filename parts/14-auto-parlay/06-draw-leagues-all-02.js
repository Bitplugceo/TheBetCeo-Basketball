/* PART of index.html. Inside , piece 5 of 15. */
function bbAllLeaguesForDay(dayKey) {
var c = spCache(), res = {
leagues: {},
unmatched: [],
total: 0,
failedPages: [],
at: c ? c.at : null
};
if (!c || !Array.isArray(c.events)) return res;
res.failedPages = Array.isArray(c.failedPages) ? c.failedPages.slice() : [];
if (_spMemo.at !== c.at || _spMemo.events !== c.events) {
_spMemo = {
at: c.at,
events: c.events,
map: new Map
};
}
var opts = leagueOptions(), now = Date.now(), groups = new Map, all = new Map;
c.events.forEach(function(e) {
if (!e) return;
var gk = String(e.__tid || e.__tn || ""), g0 = all.get(gk) || {
name: String(e.__tn || ""),
id: e.__tid || "",
category: String(e.__tcat || ""),
count: 0
};
g0.count++;
all.set(gk, g0);
var st = Number(e.estimateStartTime);
if (!(st > now) || spDayKeyOfMs(st) !== String(dayKey)) return;
var g = groups.get(gk) || {
name: g0.name,
id: g0.id,
category: g0.category,
count: 0
};
g.count++;
groups.set(gk, g);
});
groups.forEach(function(g, gk) {
var key;
if (_spMemo.map.has(gk)) key = _spMemo.map.get(gk); else {
key = bbMatchBookTournamentToLeague(g, opts);
_spMemo.map.set(gk, key);
}
res.total += g.count;
if (key) res.leagues[key] = (res.leagues[key] || 0) + g.count; else res.unmatched.push({
name: g.name,
count: g.count
});
});
res.unmatched.sort(function(a, b) {
return b.count - a.count || (a.name < b.name ? -1 : 1);
});
return res;
}
var _allTok = 0, _allLoading = false, _allErr = "", _allT0 = 0, _allTimer = null, _allLastTry = 0, _allRetryTimer = null;
function allStopTimer() {
if (_allTimer) {
try {
clearInterval(_allTimer);
} catch (e) {}
_allTimer = null;
}
}
function allSearchText() {
var s = $("apLeagueSearch");
return s && s.value || "";
}
