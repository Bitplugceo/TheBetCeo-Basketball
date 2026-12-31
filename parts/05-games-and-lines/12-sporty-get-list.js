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
