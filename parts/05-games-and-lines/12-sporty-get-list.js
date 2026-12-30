/* PART of index.html. */
/* LOCKED INPUT bbSportyGetList: owner order, do not change. */
async function bbSportyGetList(base, maxPages, force, stopWhen) {
maxPages = Math.max(1, Math.min(40, Number(maxPages || BB_SP_LOOKUP_PAGES) || 40));
if (!force && _bbSpListCache && bbYounger(_bbSpListCache.at, BB_SP_LIST_TTL) && (_bbSpListCache.complete || Number(_bbSpListCache.pages) >= maxPages)) return _bbSpListCache;
var _earlyHit = false;
try {
_earlyHit = !!(typeof stopWhen === "function" && _bbSpListCache && _bbSpListCache.early && stopWhen(_bbSpListCache.events || []));
} catch (_earlyE) {}
if (!force && _bbSpListCache && _bbSpListCache.early && _earlyHit && bbYounger(_bbSpListCache.at, BB_SP_LIST_TTL)) {
bbLinesLog("FETCH", "fixture list served from early-stop cache — this game is already in it", {pages: Number(_bbSpListCache.pages) || 0, events: (_bbSpListCache.events || []).length, ageSec: Math.round((Date.now() - Number(_bbSpListCache.at || 0)) / 1000)});
return _bbSpListCache;
}
if (_bbSpListInflight) {
/* a wish for a fresh list does not fail with the fault of an older question */
var _joined = await (force ? _bbSpListInflight.catch(function() { return null; }) : _bbSpListInflight);
if (!force && _joined && (_joined.early ? typeof stopWhen === "function" && stopWhen(_joined.events) : _joined.complete || Number(_joined.pages) >= maxPages)) return _joined;
}
var _mine = async function() {
var startedAt = Date.now(), all = [], total = 0, got = 0, complete = false, partial = false, failedPages = [], early = false, staleAny = false, staleMaxMs = 0;
var ahead = Object.create(null);
var askPage = function(n) {
return bbSportyJson(base + "/sporty/list?page=" + n + (force && n === 1 ? "&fresh=1" : ""), {
needData: false,
tries: 1,
timeout: BB_SP_LIST_TIMEOUT_MS,
callSite: "bbSportyFetchList"
});
};
for (var page = 1; page <= maxPages; page++) {
var js;
try {
/* Design: page 1 says how many games exist, so every later page is asked for at the same moment instead of one after another. */
js = await (ahead[page] || askPage(page));
} catch (ePage) {
js = null;
if (!(ePage && (ePage.bbRateLimited || ePage.bbEventUnavailable || ePage.bbUpstreamUnrecognized || ePage.bbMarketsUnavailable || ePage.bbRequestSuperseded))) try { js = await bbSportyJson(base + "/sporty/list?page=" + page, { needData: false, tries: 1, timeout: BB_SP_LIST_TIMEOUT_MS, callSite: "bbSportyFetchList-retry" }); } catch (_eRetry) { js = null; }
if (!js) {
failedPages.push(page);
bbLinesLog("WARN","fixture list page "+page+" failed",{url:base+"/sporty/list?page="+page,error:String(ePage && ePage.message || ePage).slice(0,250),failedPages:failedPages.slice()});
if (page === 1) throw ePage;
/* the pages behind it were asked for already and are kept */
if (ahead[page + 1]) continue;
break;
}
}
if (js && js.stale === true) {
staleAny = true;
staleMaxMs = Math.max(staleMaxMs, Number(js.staleAgeMs) || 0);
}
var pageEvents = bbSportyFlattenEvents(js);
all = all.concat(pageEvents);
got++;
var _wPartial = !!(js && js.partial === true), _wHasMore = !!(js && js.hasMore === true), _wEnd = !!(js && js.endOfData === true);
if (_wPartial) partial = true;
if (!pageEvents.length && _wHasMore && !_wEnd) {
failedPages.push(page);
if (ahead[page + 1]) continue;
break;
}
var reportedTotal = Number(js && (js.totalNum != null ? js.totalNum : js.data && js.data.totalNum));
if (Number.isFinite(reportedTotal) && reportedTotal > 0) total = reportedTotal;
var uniqueIds = Object.create(null), uniqueCount = 0;
all.forEach(function(event) {
var eventId = event && event.eventId != null ? String(event.eventId).trim() : "";
if (eventId && !uniqueIds[eventId]) {
uniqueIds[eventId] = 1;
uniqueCount++;
}
});
if (!pageEvents.length) {
complete = !partial;
break;
}
if (typeof stopWhen === "function") {
var _hit = false;
try {
_hit = !!stopWhen(all);
} catch (_sw) {}
if (_hit) {
early = true;
break;
}
}
if (_wEnd) {
complete = !partial;
break;
}
if (total > 0 && uniqueCount >= total) {
complete = !partial;
break;
}
if (page === 1 && total > 0) {
var _perPage = Number(js && js.pageSize) > 0 ? Number(js.pageSize) : pageEvents.length;
var _lastPage = Math.min(maxPages, Math.ceil(total / Math.max(1, _perPage)));
for (var _ap = 2; _ap <= _lastPage; _ap++) {
ahead[_ap] = askPage(_ap);
ahead[_ap].catch(function() {});
}
}
}
var seen = Object.create(null), events = [];
all.forEach(function(event) {
var eventId = event && event.eventId != null ? String(event.eventId).trim() : "";
if (!eventId) return;
if (seen[eventId]) return;
if (eventId) seen[eventId] = 1;
events.push(event);
});
var result = {
at: Date.now(),
events: events,
total: total,
pages: got,
complete: complete && !failedPages.length,
partial: partial,
totalPages: got,
failedPages: failedPages,
early: early,
stale: staleAny,
staleAgeMs: staleMaxMs,
capped: failedPages.length === 0 && !complete && !early && got >= maxPages,
ms: Date.now() - startedAt
};
bbLinesLog(complete && failedPages.length === 0 ? "FETCH" : "WARN","fixture list "+(complete?"complete":"incomplete"),{pages:got,maxPages:maxPages,failedPages:failedPages.slice(),early:early,uniqueEvents:events.length,totalNum:total,ms:Date.now()-startedAt});
return bbSpListStore(result);
}();
_bbSpListInflight = _mine;
try {
return await _mine;
} finally {
if (_bbSpListInflight === _mine) _bbSpListInflight = null;
}
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbSportyGetListFast: owner order, do not change. */
async function bbSportyGetListFast(base, force, maxPages) {
return bbSportyGetList(base, maxPages || BB_SP_LOOKUP_PAGES || 8, !!force);
}
/* END LOCKED INPUT */
function bbIsWomensCompetitionLabel(text) {
var s = String(text || "").toLowerCase();
if (!s) return false;
s = s.replace(/(^|[^a-z])wnba(?![a-z])/g, " ").replace(/ncaa\s*women(?:'?s)?|women(?:'?s)?\s*ncaa|ncaaw/g, " ");
s = s.replace(/\b(?:group|pool|grupo|gruppe|groupe|girone|grup|skupina)\s+w\b/g, " ");
return /(women|woman|women's|womens|girls|ladies|female|femenil|femenino|femenina|feminina|feminine|\bwcba\b|\bwwcba\b|\bwkbl\b|\bwbl\b|\bewbl\b|\beewbl\b|\bwaba\b|\bwuba\b|dameligaen|kvindebasket|kvinneliga|\bdamen\b|\bdames\b|\bdamligan\b|\bdamenliga\b|\bw\b|\(w\)|-w\b|_w\b)/.test(s);
}
var BB_WOMEN_ALLOWED_KEYS = {
wnba: 1,
wnba_pre: 1,
ncaaw: 1,
usa_wnba_commissioners_cup: 1,
usa_ncaa_division_i_national_championship_women: 1
};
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
reason: "Skipped — match not found in the Cloudbet fixture list (lines may appear closer to kickoff — retry shortly)",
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
return {
ok: false,
notListed: false,
incomplete: true,
reason: "Line feed list is incomplete — the match identity cannot yet be confirmed. No event lookup was made."
};
}
var result = await bbSportyFetchEvent(match.event, match.memKey);
result.matchedBy = match.how || "";
try {
result.swapped = bbSportyEngineSidesReversed(result.data.homeTeamName || match.event.homeTeamName, result.data.awayTeamName || match.event.awayTeamName, firstPair[0], firstPair[1], match.swapped);
} catch (_sideE) {
result.swapped = !!match.swapped;
}
return result;
}
/* END LOCKED INPUT */
