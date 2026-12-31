/* PART of index.html. */
/* LOCKED INPUT bbSportyPrefetchSlate: owner order, do not change. */
async function bbSportyPrefetchSlate(reason) {
var mine = false;
try {
if (typeof document !== "undefined" && document.visibilityState === "hidden") return {
skipped: "hidden"
};
if (window.__bbSlatePrefetchBusy) return {
skipped: "busy"
};
if (Date.now() - Number(window.__bbSlatePrefetchAt || 0) < BB_SLATE_PREFETCH_MIN_GAP_MS) return {
skipped: "recent"
};
var sel = document.getElementById("fixtureSelect");
var ids = bbSportySlateIds(sel).filter(function(k) {
var c = _bbSpEventCache[k];
return !(c && Date.now() - Number(c.at || 0) < 5e4) && !_bbSpEventInflight[k];
});
if (!ids.length) return {
skipped: "nothing-to-load"
};
var _left = bbSlatePrefetchBudget(0);
if (_left <= 0) return {
skipped: "daily-cap"
};
ids = ids.slice(0, _left * BB_SLATE_PREFETCH_BATCH);
window.__bbSlatePrefetchBusy = mine = true;
window.__bbSlatePrefetchAt = Date.now();
var base = bbWorkerBase(), t0 = Date.now(), stored = 0, failed = 0, chunks = [];
for (var i = 0; i < ids.length; i += BB_SLATE_PREFETCH_BATCH) chunks.push(ids.slice(i, i + BB_SLATE_PREFETCH_BATCH));
bbSlatePrefetchBudget(chunks.length);
var runChunk = async function(chunk) {
var _order = window.__bbSpEventOrder = (Number(window.__bbSpEventOrder) || 0) + 1;
var ac = typeof AbortController === "function" ? new AbortController() : null, tm = setTimeout(function() {
try {
ac && ac.abort();
} catch (_a) {}
}, 25e3);
try {
var res = await fetch(base + "/sporty/events?fresh=1&ids=" + encodeURIComponent(chunk.join(",")), {
signal: ac ? ac.signal : undefined,
cache: "no-store"
});
if (!res.ok) {
failed += chunk.length;
return;
}
var js = await res.json(), evs = js && js.events || {};
chunk.forEach(function(k) {
var env = evs[k];
if (!env || !env.data || !Array.isArray(env.data.markets) || bbSportyEventFlags(env).unavailable) { failed++; return; }
/* what another question is fetching, or has fetched later, is not stored here and is not counted as stored */
if (_bbSpEventInflight[k] || _bbSpEventCache[k] && Number(_bbSpEventCache[k].order) > _order) { failed++; return; }
stored++;
bbSpEventStore(k, {
at: Date.now(),
js: env,
order: _order
});
});
} catch (_c) {
failed += chunk.length;
} finally {
clearTimeout(tm);
}
};
var next = 0, lanes = [];
for (var l = 0; l < 3; l++) lanes.push(async function() {
while (next < chunks.length) await runChunk(chunks[next++]);
}());
await Promise.all(lanes);
try {
engineDebug("slate lines prefetched", {
reason: String(reason || ""),
games: ids.length,
stored: stored,
failed: failed,
workerRequests: chunks.length,
ms: Date.now() - t0
});
} catch (_d) {}
return {
games: ids.length,
stored: stored,
failed: failed,
requests: chunks.length
};
} catch (_e) {
return {
error: String(_e && _e.message || _e)
};
} finally {
if (mine) window.__bbSlatePrefetchBusy = false;
}
}
/* END LOCKED INPUT */
