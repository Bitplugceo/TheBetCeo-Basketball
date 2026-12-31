/* PART of index.html. Inside , piece 5 of 15. */
function allEnsureList(force) {
var tok = ++_allTok;
_allErr = "";
_allLoading = true;
_allT0 = Date.now();
_allLastTry = Date.now();
if (_allRetryTimer) {
try {
clearTimeout(_allRetryTimer);
} catch (e) {}
_allRetryTimer = null;
}
allStopTimer();
_allTimer = setInterval(function() {
if (document.hidden) return;
var el = $("apLeagueCount");
if (_allLoading && el) el.textContent = "Loading… " + Math.round((Date.now() - _allT0) / 1e3) + "s";
}, 1e3);
drawLeagues(allSearchText());
var done = function(err) {
if (tok !== _allTok) return;
_allLoading = false;
_allErr = err ? String(err && err.message || err) : "";
if (err) bbApLog("ERROR", "List of games could not be loaded", { error: _allErr.slice(0, 140) });
allStopTimer();
drawLeagues(allSearchText());
};
try {
bbSportyGetListFast(spBase(), !!force).then(function() {
done(null);
}, function(e) {
var c = spCache();
if (c && Array.isArray(c.events) && c.events.length) {
done(null);
return;
}
done(e || "SportyBet list failed");
});
} catch (e) {
done(e);
}
}
function allPrefetch() {
try {
if (typeof bbSportyGetListFast === "function" && !spFresh()) {
var q = bbSportyGetListFast(spBase(), false);
if (q && q.catch) q.catch(function() {});
}
} catch (e) {}
}

