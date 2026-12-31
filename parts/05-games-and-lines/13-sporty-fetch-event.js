/* PART of index.html. */
var _bbSpLiveCheckCache = {}, _bbSpLiveCheckInflight = {};
var BB_SP_LIVE_CHECK_TTL = 30 * 1e3;
/* LOCKED INPUT bbSportyLiveCheckEvent: owner order, do not change. */
async function bbSportyLiveCheckEvent(baseUrl, eventId, opts) {
var eventKey = String(eventId || "").trim();
if (!eventKey) throw new Error("Line feed event identity is missing; no detail request was sent");
var key = String(baseUrl || "") + "|" + eventKey;
var hit = _bbSpLiveCheckCache[key];
if (hit && bbYounger(hit.at, BB_SP_LIVE_CHECK_TTL) && hit.js) return hit.js; /* a copy from the future is old */
var running = _bbSpLiveCheckInflight[key];
if (running) return running;
var task = bbSportyJson(String(baseUrl || "") + "/sporty/event?id=" + encodeURIComponent(eventKey), opts).then(function(js) {
_bbSpLiveCheckCache[key] = { at: Date.now(), js: js };
return js;
});
_bbSpLiveCheckInflight[key] = task;
var _done = function() { if (_bbSpLiveCheckInflight[key] === task) delete _bbSpLiveCheckInflight[key]; };
task.then(_done, _done);
return task;
}
/* END LOCKED INPUT */
var BB_SLATE_PREFETCH_BATCH = 15, BB_SLATE_PREFETCH_MIN_GAP_MS = 55e3, BB_SLATE_PREFETCH_HORIZON_MS = 48 * 36e5, BB_SLATE_PREFETCH_DAILY_CAP = 300;
/* LOCKED INPUT bbSlatePrefetchBudget: owner order, do not change. */
let bbSlateUsed = { day: "", used: 0 };
function bbSlatePrefetchBudget(add) {
/* Design: the count is kept in the page too, so the limit holds when the phone's storage is full or damaged. */
var day = new Date().toISOString().slice(0, 10), k = "BB_SLATE_PREFETCH_BUDGET", o = {};
try {
o = JSON.parse(localStorage.getItem(k) || "{}") || {};
} catch (_b) {}
var used = Math.max(o.day === day ? Number(o.used) || 0 : 0, bbSlateUsed.day === day ? bbSlateUsed.used : 0) + (Number(add) || 0);
bbSlateUsed = { day: day, used: used };
try {
localStorage.setItem(k, JSON.stringify(bbSlateUsed));
} catch (_w) { if (o.day !== day) return 0; }
return BB_SLATE_PREFETCH_DAILY_CAP - used;
}
/* END LOCKED INPUT */
/* LOCKED INPUT bbSportySlateIds: owner order, do not change. */
function bbSportySlateIds(sel) {
var out = [], seen = {}, now = Date.now();
Array.prototype.forEach.call(sel && sel.options || [], function(o) {
if (!o || !o.value || !o.dataset) return;
var raw = String(o.dataset.cloudbetEventId || o.dataset.srMatchId || o.dataset.sportyEventId || ""), m = /^(?:sr:match:)?0*(\d{1,12})$/.exec(raw);
if (!m || seen[m[1]]) return;
var ts0 = Number(o.dataset.eventTimestamp), ts = (ts0 > 1e11 ? ts0 : ts0 * 1e3) || Date.parse(o.dataset.eventDate || "");
if (Number.isFinite(ts) && (ts < now - 3e5 || ts - now > BB_SLATE_PREFETCH_HORIZON_MS)) return;
seen[m[1]] = 1;
out.push("sr:match:" + m[1]);
});
return out;
}
/* END LOCKED INPUT */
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
/* LOCKED INPUT bbSportyFetchEvent: owner order, do not change. */
async function bbSportyFetchEvent(ev, memKey, fetchOpts) {
var base = bbWorkerBase();
var eventKey = String(ev && ev.eventId || "").trim();
if (!eventKey) throw new Error("Line feed event identity is missing; no detail request was sent");
var _fresh = !!(fetchOpts && fetchOpts.fresh);
var cached = _bbSpEventCache[eventKey], inflight = _bbSpEventInflight[eventKey], task;
if (inflight && !_fresh) {
task = inflight;
} else if (!_fresh && cached && Date.now() - Number(cached.at || 0) < BB_SP_EVENT_TTL && cached.js) {
task = Promise.resolve(cached.js);
} else {
var _order = window.__bbSpEventOrder = (Number(window.__bbSpEventOrder) || 0) + 1;
task = async function() {
var envelope = await bbSportyJson(base + "/sporty/event?id=" + encodeURIComponent(eventKey) + (_fresh ? "&fresh=1" : ""), {
tries: 1,
timeout: 15e3,
callSite: "bbSportyFetchEvent"
});
var _evFlags = bbSportyEventFlags(envelope);
if (_evFlags.unavailable) {
var _uaErr = new Error(BB_SPORTY_RATE_LIMIT_MSG);
_uaErr.bbMarketsUnavailable = true;
throw _uaErr;
}
if (!envelope || !envelope.data || typeof envelope.data !== "object") {
throw new Error("Line feed event detail did not contain a readable data object; no retry was made");
}
if (!Array.isArray(envelope.data.markets)) {
throw new Error("Line feed event detail was read, but its markets array was missing or invalid; no retry was made");
}
var fetchedAt = Date.now();
if (!(_bbSpEventCache[eventKey] && Number(_bbSpEventCache[eventKey].order) > _order)) bbSpEventStore(eventKey, {
at: fetchedAt,
js: envelope,
order: _order
});
return envelope;
}();
_bbSpEventInflight[eventKey] = task;
}
try {
var envelopeResult = await task;
try {
var mem = {}; try { mem = JSON.parse(localStorage.getItem("BB_SPORTY_MATCHES") || "{}"); } catch (_m) {}
if (!mem || typeof mem !== "object" || Array.isArray(mem)) mem = {};
mem[memKey] = {
home: ev.homeTeamId,
away: ev.awayTeamId,
eventId: eventKey,
at: Date.now()
};
var _mk = Object.keys(mem);
if (_mk.length > 500) _mk.sort(function(a, b) { return (Number(mem[a] && mem[a].at) || 0) - (Number(mem[b] && mem[b].at) || 0); }).slice(0, _mk.length - 500).forEach(function(k) { delete mem[k]; });
localStorage.setItem("BB_SPORTY_MATCHES", JSON.stringify(mem));
} catch (_e) {}
var cachedResult = _bbSpEventCache[eventKey];
var fetchedAt = Number(cachedResult && cachedResult.at) || Date.now();
var markets = envelopeResult.data.markets.filter(function(m) {
return !bbSportyIsEstimatedMarket(m);
}).map(function(m) {
return {
id: m && m.id,
specifier: m && m.specifier,
status: m && m.status,
desc: m && (m.desc || m.name || m.description) || "",
book: m && m.book || "",
at: Number(m && m.at) || 0,
outcomes: bbSportyCompactOutcomes(m)
};
});
var _okFlags = bbSportyEventFlags(envelopeResult);
var _qaRaw = envelopeResult.quoteAgeMs;
var _qa = _qaRaw == null || _qaRaw === "" ? NaN : Number(_qaRaw);
var _quoteAgeKnown = Number.isFinite(_qa) && _qa >= 0 ? _qa : null;
return {
ok: true,
event: ev,
quoteAgeMs: _quoteAgeKnown,
stale: _okFlags.stale,
marketsPartial: _okFlags.partial,
source: _okFlags.source,
marketsUnavailable: false,
marketCount: markets.length,
data: {
homeTeamName: envelopeResult.data.homeTeamName || ev.homeTeamName || "",
awayTeamName: envelopeResult.data.awayTeamName || ev.awayTeamName || "",
estimateStartTime: envelopeResult.data.estimateStartTime || ev.estimateStartTime || null,
status: envelopeResult.data.status || envelopeResult.data.matchStatus || envelopeResult.data.statusName || "",
markets: markets,
/* the markets without a box of their own: their lines and prices, as the server sends them */
more: Array.isArray(envelopeResult.data.more) ? envelopeResult.data.more : [],
_bbFetchedAt: fetchedAt,
_quoteStale: _okFlags.stale === true,
_quoteAgeMs: _quoteAgeKnown,
_bbProvider: String(envelopeResult.provider || ""),
_bbLead: String(envelopeResult.lead || ""),
_bbConfirm: envelopeResult.confirm || null
}
};
} finally {
if (_bbSpEventInflight[eventKey] === task) delete _bbSpEventInflight[eventKey];
}
}
/* END LOCKED INPUT */
