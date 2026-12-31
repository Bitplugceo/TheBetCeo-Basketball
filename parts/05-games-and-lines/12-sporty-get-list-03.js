/* PART of index.html. */
function bbWomensLeagueAllowed(leagueKey) {
var k = String(leagueKey || "").toLowerCase().trim();
return Object.prototype.hasOwnProperty.call(BB_WOMEN_ALLOWED_KEYS, k);
}
/* LOCKED INPUT bbSportyLookup: owner order, do not change. */
async function bbSportyLookup(home, away, startMs, lookupOpts) {
lookupOpts = lookupOpts || {};
var base = bbWorkerBase();
var pairs = Array.isArray(home) ? home : [ [ home, away ] ], match = null;
if (!pairs.length || !pairs[0] || !pairs[0][0] || !pairs[0][1]) return {
ok: false,
reason: "Both team names are required for market-line matching"
};
var _srId = "";
try {
var _fs = document.getElementById("fixtureSelect"), _fo = _fs && _fs.options[_fs.selectedIndex];
_srId = _fo && _fo.dataset && (_fo.dataset.srMatchId || _fo.dataset.sportyEventId || "") || "";
} catch (_eId) {}
if (lookupOpts.srMatchId != null) _srId = String(lookupOpts.srMatchId);
var _stopLeague = lookupOpts.league != null ? String(lookupOpts.league).toLowerCase().trim() : String(document.getElementById("leagueSelect")?.value || "").toLowerCase().trim();
var _stop = function(evs) {
var pool = startMs ? evs : evs.filter(bbTodayTomorrow), hit = false;
pairs.forEach(function(pr) {
var c = bbSportyMatchEvent(pool, pr[0], pr[1], startMs, {
srMatchId: _srId,
league: _stopLeague
});
if (c && !c.ambiguous && c.score >= .9) hit = true;
});
return hit;
};
var _lst = await bbSportyGetList(base, BB_SP_LOOKUP_PAGES, !!lookupOpts.forceRefresh, _stop);
var all = startMs ? _lst.events.slice() : _lst.events.filter(bbTodayTomorrow);
var _selectedLeague = lookupOpts.league != null ? String(lookupOpts.league).toLowerCase().trim() : String(document.getElementById("leagueSelect")?.value || "").toLowerCase().trim();
pairs.forEach(function(pr) {
var candidate = bbSportyMatchEvent(all, pr[0], pr[1], startMs, {
srMatchId: _srId,
league: _selectedLeague
});
if (candidate && (!match || candidate.score > match.score)) match = candidate;
});
var firstPair = pairs[0];
if (!match && !_lst.complete) {
return {
ok: false,
notListed: false,
incomplete: true,
reason: "Line feed fixture list incomplete — this match could not be verified. No event lookup was made."
};
}
if (!match && !lookupOpts.forceRefresh && Date.now() - Number(window.__bbSpFreshListAt || 0) > 6e4) {
window.__bbSpFreshListAt = Date.now();
var _freshLst = await bbSportyGetList(base, BB_SP_LOOKUP_PAGES, true, _stop);
var _freshAll = startMs ? _freshLst.events.slice() : _freshLst.events.filter(bbTodayTomorrow);
pairs.forEach(function(pr) {
var _fc = bbSportyMatchEvent(_freshAll, pr[0], pr[1], startMs, {
srMatchId: _srId,
league: _selectedLeague
});
if (_fc && (!match || _fc.score > match.score)) match = _fc;
});
_lst = _freshLst;
if (!match && !_lst.complete) return {
ok: false,
notListed: false,
incomplete: true,
reason: "Line feed fixture list incomplete — this match could not be verified. No event lookup was made."
};
}
if (!match) {
var _staleAgeMs = Number(_lst.staleAgeMs) || 0;
if (_staleAgeMs > BB_SP_LIST_MAX_VERIFY_AGE) return {
ok: false,
notListed: false,
incomplete: true,
staleList: true,
reason: "Line feed snapshot is " + Math.round(_staleAgeMs / 6e4) + " min old — this match could not be verified against live listings. No event lookup was made."
};
return {
ok: false,
notListed: true,
reason: "Skipped — match not found in the bookmakers' game list (lines may appear closer to kickoff — retry shortly)",
diag: {
scanned: (_lst.events || []).length,
total: _lst.total,
pages: _lst.pages,
complete: _lst.complete,
startMs: startMs || 0
}
};
}
if (match.ambiguous) return {
ok: false,
ambiguous: match.top.map(function(x) {
return x.event;
}),
memKey: match.memKey,
reason: "Several feed games match these teams — choose the correct fixture."
};
if (!_lst.complete && !_lst.early && !match.exactFixtureId && !startMs) {
